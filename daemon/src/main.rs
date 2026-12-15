//! vigild: vigil's hardware daemon. Reads the host's temperatures and drive health, and drives its fans.
//!
//! Deliberately holds as little state as it can: the latest snapshot, plus what the control
//! algorithm itself needs from one poll to the next (hysteresis anchors, stall counters).
//! History, trends and alerting belong to whatever consumes the status API.

// A panic in a test IS the failure report; the lint is aimed at production paths.
#![cfg_attr(test, allow(clippy::unwrap_used, clippy::expect_used))]
// The daemon only runs on Linux but is developed and unit-tested on Windows, where the
// socket server and the HBA ioctl are compiled out and their pure helpers look unused.
#![cfg_attr(not(target_os = "linux"), allow(dead_code))]

mod cli;
mod conditions;
mod config;
#[cfg(unix)]
mod connections;
mod control;
mod curve;
mod disks;
mod fans;
mod gpu;
mod hba;
mod host;
mod instance;
mod logging;
#[cfg(test)]
mod mangle;
mod mpt3;
mod notify;
mod process;
mod protocol;
mod sensors;
mod server;
mod smart;
mod status;
mod sysfs;
mod zfs;

use config::Config;
use control::ControlLoop;
use curve::{FanCurve, Member};
use fans::{FanSafetyGuard, SysfsFanController};
use protocol::Bay;
use sensors::{DEFAULT_WHITELIST, HwmonResolver, SensorCategory, SensorReading};
use status::{Snapshot, StatusHub};
use std::process::ExitCode;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use sysfs::{LinuxSysFs, SysFs};
use tracing::{error, info, warn};
use zfs::PoolChange;

/// Overridden by RUST_LOG. Info is the right default: the control loop logs transitions,
/// not every poll, so this stays quiet on a healthy host.
const DEFAULT_LOG_FILTER: &str = "info";

/// Set by SIGTERM/SIGINT. Everything that waits does so in short slices and checks this.
static SHUTDOWN: AtomicBool = AtomicBool::new(false);

#[allow(clippy::print_stdout, reason = "--help/--check report to stdout for a human; log lines go to stderr via log!()")]
fn main() -> ExitCode {
    // First, before anything can want to log: tracing drops every record silently until a
    // subscriber is installed.
    logging::init(DEFAULT_LOG_FILTER);

    let (config_path, check_only) = match cli::parse(std::env::args().skip(1)) {
        Ok(cli::Command::Run { config }) => (config, false),
        Ok(cli::Command::Check { config }) => (config, true),
        Ok(cli::Command::Help) => {
            println!("{}", cli::USAGE);
            return ExitCode::SUCCESS;
        }
        Ok(cli::Command::Version) => {
            println!("vigild {}", cli::VERSION);
            return ExitCode::SUCCESS;
        }
        Err(problem) => {
            error!("{problem}\n{}", cli::USAGE);
            return ExitCode::from(2);
        }
    };

    // Any failure here exits non-zero, so under systemd it counts as a failure and
    // Restart=on-failure applies (the usual cause, nct6775 not loaded yet at boot, is
    // exactly what a restart a few seconds later fixes).
    match run(&config_path, check_only) {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            error!("{error}");
            ExitCode::FAILURE
        }
    }
}

#[allow(clippy::print_stdout, reason = "--help/--check report to stdout for a human; log lines go to stderr via log!()")]
fn run(config_path: &str, check_only: bool) -> Result<(), String> {
    let config_text = std::fs::read_to_string(config_path).map_err(|e| format!("Cannot read config file {config_path}: {e}"))?;
    let config = Config::parse(&config_text).map_err(|e| format!("Cannot parse config file {config_path}: {e}"))?;

    // Refuse to start on a bad config, before any fan has been touched.
    let errors = config.validate();
    if !errors.is_empty() {
        return Err(format!("Invalid configuration in {config_path}:\n  - {}", errors.join("\n  - ")));
    }

    if check_only {
        println!("{config_path}: OK ({} fan channel(s), {} curve(s))", config.channels.len(), config.curves.len());
        report_curve_inputs(&config, &LinuxSysFs);
        return Ok(());
    }

    // Before the first PWM write or the socket: a second instance must stop here.
    let _instance = instance::claim(std::path::Path::new(&config.instance_lock_path))?;

    install_signal_handlers();

    let sysfs: Arc<dyn SysFs> = Arc::new(LinuxSysFs);
    let controller = Arc::new(SysfsFanController::new(Arc::clone(&sysfs)));
    let mut control = ControlLoop::new(&config, Arc::clone(&sysfs), controller.clone())?;

    // From here on every exit path, a panic included, unwinds through this guard's Drop,
    // which hands every channel back to automatic control.
    let guard = FanSafetyGuard::new(controller, control.channels(), config.deadman_timeout()).map_err(|e| e.to_string())?;

    let hub = Arc::new(StatusHub::new());
    let drive_health = Arc::new(Mutex::new(Vec::new()));
    let pools = Arc::new(Mutex::new(None));
    let host = Arc::new(Mutex::new(None));

    start_status_api(&config, &hub)?;
    if config.drive_health.enabled {
        spawn_drive_health_poller(&config, Arc::clone(&sysfs), Arc::clone(&drive_health));
    } else {
        info!("Drive health polling disabled via config.");
    }
    if config.zfs.enabled {
        spawn_zfs_poller(&config, Arc::clone(&sysfs), Arc::clone(&pools));
    } else {
        info!("ZFS pool polling disabled via config.");
    }
    if config.host.enabled {
        spawn_host_poller(&config, Arc::clone(&sysfs), Arc::clone(&host));
    } else {
        info!("Host load reading disabled via config.");
    }

    let mut gpu = gpu::GpuTemperatureProvider::new(config.gpu.clone());
    let mut hba = hba::HbaTemperatureProvider::new(config.hba.clone());

    info!("Control loop starting: {} fan channel(s), poll every {:?}.", config.channels.len(), config.poll_interval());
    notify::ready();

    let bays: Vec<Bay> = config.bays.iter().map(|bay| Bay { port: bay.port.clone(), cage: bay.cage.clone(), slot: bay.slot }).collect();
    let mut next_poll = Instant::now();
    while !SHUTDOWN.load(Ordering::Relaxed) {
        let result = control.poll(vec![gpu.read(), hba.read()]);

        // Kicked even if an individual channel failed: that channel was handed back to
        // automatic control on its own, and the loop itself is demonstrably alive. Not
        // kicking would make the deadman release the healthy channels too.
        guard.kick(config.deadman_timeout());
        notify::watchdog();

        hub.publish(Snapshot {
            timestamp_utc: status::now_rfc3339(),
            sensors: result.readings,
            fans: result.fans,
            drive_health: drive_health.lock().unwrap_or_else(|e| e.into_inner()).clone(),
            zfs: pools.lock().unwrap_or_else(|e| e.into_inner()).clone(),
            bays: bays.clone(),
            host: host.lock().unwrap_or_else(|e| e.into_inner()).clone(),
            control_loop_healthy: result.healthy,
        });

        // Fixed cadence; after an overrun the next poll runs right away rather than bunching up.
        next_poll = (next_poll + config.poll_interval()).max(Instant::now());
        sleep_until(next_poll);
    }

    info!("Shutting down: releasing every fan channel back to automatic control.");
    notify::stopping();
    drop(guard);

    if config.api.enabled {
        let _ = std::fs::remove_file(&config.api.socket_path);
    }

    Ok(())
}

#[cfg(unix)]
fn start_status_api(config: &Config, hub: &Arc<StatusHub>) -> Result<(), String> {
    if !config.api.enabled {
        info!("Status API disabled via config.");
        return Ok(());
    }

    // A snapshot older than the deadman timeout means the loop has hung.
    server::spawn(&config.api, Arc::clone(hub), config.deadman_timeout(), &SHUTDOWN)
        .map_err(|e| format!("Cannot listen on unix socket {}: {e}", config.api.socket_path))
}

#[cfg(not(unix))]
fn start_status_api(_config: &Config, _hub: &Arc<StatusHub>) -> Result<(), String> {
    warn!("The status API needs unix sockets and is unavailable on this platform.");
    Ok(())
}

/// For --check: what every curve would read on this machine. Resolution only
/// lists hwmon and the by-path links: no temperature is read and no fan is touched, so a
/// zone config can be checked against the real drives before it goes live.
#[allow(clippy::print_stdout, reason = "--help/--check report to stdout for a human; log lines go to stderr via log!()")]
fn report_curve_inputs(config: &Config, sysfs: &dyn SysFs) {
    let resolved = HwmonResolver::new(sysfs, &config.sysfs_root).with_by_path_dir(&config.disk_by_path_dir).resolve(&DEFAULT_WHITELIST);
    if resolved.is_empty() {
        println!("No hwmon sensors under {}: not on the target machine, so curve inputs are not checked.", config.sysfs_root);
        return;
    }

    let mut present: Vec<SensorReading> = resolved
        .iter()
        .map(|sensor| {
            SensorReading::new(&sensor.id, sensor.category, &sensor.label, None, &sensor.temp_input_path).with_port(sensor.port.clone())
        })
        .collect();
    // These two come from nvidia-smi and the HBA ioctl rather than hwmon, and aren't probed here.
    if config.gpu.enabled {
        present.push(SensorReading::new("gpu", SensorCategory::Gpu, "GPU", None, "nvidia-smi"));
    }
    if config.hba.enabled {
        present.push(SensorReading::new("hba", SensorCategory::Hba, "LSI HBA", None, "mpt3ctl"));
    }

    for curve_config in &config.curves {
        let curve = FanCurve::from_config(curve_config, &config.zones);
        println!();
        report_input(&curve.fan_channel_id, &curve.members, &present);
    }
}

#[allow(clippy::print_stdout, reason = "--help/--check report to stdout for a human; log lines go to stderr via log!()")]
fn report_input(name: &str, members: &[Member], present: &[SensorReading]) {
    println!("{name}:");
    for reading in present.iter().filter(|reading| members.iter().any(|member| member.matches(reading))) {
        match &reading.port {
            Some(port) => println!("  {} on {port}", reading.id),
            None => println!("  {}", reading.id),
        }
    }

    for member in members.iter().filter(|member| !present.iter().any(|reading| member.matches(reading))) {
        match member {
            Member::Named(_) => println!("  WARNING: {member} matches nothing here; this input will run at its fail-safe duty."),
            Member::Wildcard { .. } => println!("  WARNING: {member} matches nothing here."),
        }
    }
}

/// SMART health on its own slow cycle, completely decoupled from the control loop. Drives
/// are re-resolved on every cycle, so this follows hot-swaps and sdX reshuffles on its own.
fn spawn_drive_health_poller(config: &Config, sysfs: Arc<dyn SysFs>, results: Arc<Mutex<Vec<smart::DriveHealth>>>) {
    let sysfs_root = config.sysfs_root.clone();
    let by_path_dir = config.disk_by_path_dir.clone();
    let config = config.drive_health.clone();
    info!("Drive health polling every {:?}.", Duration::from_secs_f64(config.poll_interval_secs));

    let spawned = std::thread::Builder::new().name("drive-health".to_owned()).spawn(move || {
        while !SHUTDOWN.load(Ordering::Relaxed) {
            let drives = HwmonResolver::new(&*sysfs, &sysfs_root).with_by_path_dir(&by_path_dir).resolve(&[sensors::DRIVE_SPEC]);
            let health = smart::poll_all(&config, &drives, &status::now_rfc3339());

            for drive in health.iter().filter(|drive| drive.passed == Some(false)) {
                warn!("Drive {} ({}) FAILED its SMART overall-health self-assessment.", drive.device_name, drive.source_path);
            }

            *results.lock().unwrap_or_else(|e| e.into_inner()) = health;
            sleep_until(Instant::now() + Duration::from_secs_f64(config.poll_interval_secs));
        }
    });

    if let Err(error) = spawned {
        error!("Cannot start the drive health poller; drive health will be unavailable: {error}");
    }
}

/// Pool state on its own cycle, like drive health: a hung zpool (a suspended pool) costs this
/// thread its timeout, never a fan poll. Disks are resolved afresh on each cycle, so a vdev
/// that moved bays carries its new port.
fn spawn_zfs_poller(config: &Config, sysfs: Arc<dyn SysFs>, results: Arc<Mutex<Option<zfs::ZfsStatus>>>) {
    let sysfs_root = config.sysfs_root.clone();
    let by_path_dir = config.disk_by_path_dir.clone();
    let config = config.zfs.clone();
    info!("ZFS pool polling every {:?}.", Duration::from_secs_f64(config.poll_interval_secs));

    let spawned = std::thread::Builder::new().name("zfs".to_owned()).spawn(move || {
        let mut log = zfs::PoolLog::default();
        while !SHUTDOWN.load(Ordering::Relaxed) {
            let disks = disks::DiskResolver::new(&*sysfs, &sysfs_root, &by_path_dir);
            let status = zfs::poll(&config, |path| disks.disk_of(path), &status::now_rfc3339());

            for change in log.update(&status) {
                match change {
                    PoolChange::Warning(message) => warn!("{message}"),
                    PoolChange::Cleared(message) => info!("{message}"),
                }
            }

            *results.lock().unwrap_or_else(|e| e.into_inner()) = Some(status);
            sleep_until(Instant::now() + Duration::from_secs_f64(config.poll_interval_secs));
        }
    });

    if let Err(error) = spawned {
        error!("Cannot start the ZFS poller; pool state will be unavailable: {error}");
    }
}

/// The host's load on its own thread. `/proc` reads do not block in practice, but the fan loop
/// is the one thing that must never wait on anything it does not need, so this is not in it.
fn spawn_host_poller(config: &Config, sysfs: Arc<dyn SysFs>, results: Arc<Mutex<Option<protocol::HostStatus>>>) {
    let sysfs_root = config.sysfs_root.clone();
    let by_path_dir = config.disk_by_path_dir.clone();
    let config = config.host.clone();
    info!(
        "Host load read every {:?}, with {} interface(s) published.",
        Duration::from_secs_f64(config.poll_interval_secs),
        config.interfaces.len()
    );

    let spawned = std::thread::Builder::new().name("host".to_owned()).spawn(move || {
        let mut log = conditions::ConditionLog::default();
        let mut next_read = Instant::now();
        while !SHUTDOWN.load(Ordering::Relaxed) {
            // Resolved on every read, so a disk that is hot-swapped or renamed carries its new name.
            let disks = disks::DiskResolver::new(&*sysfs, &sysfs_root, &by_path_dir);
            let status = host::read(&*sysfs, &disks, &config, &status::now_rfc3339());
            host::log_changes(&mut log, &status, &config);

            *results.lock().unwrap_or_else(|e| e.into_inner()) = Some(status);
            next_read = (next_read + Duration::from_secs_f64(config.poll_interval_secs)).max(Instant::now());
            sleep_until(next_read);
        }
    });

    if let Err(error) = spawned {
        error!("Cannot start the host load reader; host load will be unavailable: {error}");
    }
}

/// Sleeps in short slices so a shutdown signal is acted on promptly.
fn sleep_until(deadline: Instant) {
    while !SHUTDOWN.load(Ordering::Relaxed) {
        let remaining = deadline.saturating_duration_since(Instant::now());
        if remaining.is_zero() {
            return;
        }
        std::thread::sleep(remaining.min(Duration::from_millis(100)));
    }
}

#[cfg(unix)]
fn install_signal_handlers() {
    extern "C" fn request_shutdown(_signal: libc::c_int) {
        // Storing to an atomic is one of the few things that is safe inside a signal handler.
        SHUTDOWN.store(true, Ordering::Relaxed);
    }

    // SAFETY: the handler is async-signal-safe (a single atomic store) and lives for the whole program.
    #[allow(unsafe_code, reason = "audited: signal handler installation, SAFETY above")]
    unsafe {
        libc::signal(libc::SIGTERM, request_shutdown as *const () as libc::sighandler_t);
        libc::signal(libc::SIGINT, request_shutdown as *const () as libc::sighandler_t);
        // A consumer disconnecting mid-write must surface as a write error, not kill the daemon.
        libc::signal(libc::SIGPIPE, libc::SIG_IGN);
    }
}

#[cfg(not(unix))]
fn install_signal_handlers() {}
