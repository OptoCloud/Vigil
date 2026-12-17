# Vigil · Instrument panel

Direction 01 of 07 · [Compare all seven designs](VIGIL-DESIGN-DIRECTIONS.md) · [Open the Optocloud N5 explorer](optocloud-n5.html)

Visual design specification · Proposal 01 · December 2026

[Open the screen studies](vigil-instrument-panel.html) · [Foundations](#foundations) · [Live states](#live-states) · [Charts](#charts) · [Pages](#pages) · [Review](#review)

## Design intent

A quick visit should answer three questions in order. Can I trust these readings? What needs attention? What changed around the time it happened?

Give the first answer a permanent place in the header, the second a strip directly below it, and the third the largest uninterrupted area of the page. In a quiet hour the dashboard is mostly graphite, crisp pale figures and fine traces. During an incident a single line of plain language should be the first thing the eye finds. Keep the instruments in place so someone who knows where to look can still read them.

**Scope.** This is a proposed presentation for the existing public, read-only SvelteKit dashboard. The companion studies use fictional snapshots and show selected viewport regions. The sections below specify the complete pages. Dimensions, navigation, chart inspection and layouts are design decisions. Current data definitions and verdicts remain authoritative. No settings, hardware actions, acknowledgement, login, fan overrides or new telemetry are assumed.

### Reading paths

- **Routine check.** Read status and age, scan the thermal profile, then check the compact resource strip. Leave without scrolling on a typical laptop.
- **A hot drive.** Follow the hottest drive’s identity to its own page. Compare temperature with throughput and busy time, then check the latest SMART answer and pool membership. Preserve the chart window.
- **A fan incident.** Read the alert, open Cooling, match the fan name across duty and RPM, then compare the timing with the temperature plot. Keep other channels visible.
- **A power cut.** Reach Power from the global notice. Read estimated runtime, shutdown conditions and monitor coverage before electrical details. A disconnected stream must immediately qualify those estimates.
- **A recurring problem.** Find a time in Events, inspect the same period in the relevant charts and check source gaps in Insights. Events and Insights have independent time controls.

## Foundations

### Composition

Use a narrow horizontal navigation bar. Eight destinations fit at desktop width and the charts benefit from every horizontal pixel. Order them Dashboard, Drives, Storage, Cooling, System, Power, Insights, Events. A small waveform beside the lowercase vigil wordmark is the only branding. Draw it as a 24 × 16 open path with a 2 px stroke, a flat baseline and one asymmetric pulse. The wordmark links home.

| Viewport | Shell | Content |
| --- | --- | --- |
| 1280 px and wider | Centered, 1440 px maximum content, 32 px outer clearance, 64 px header | 12 equal columns, 20 px gutters. Hero 8 + 4, summaries 4 + 4 + 4, paired charts 6 + 6 |
| 960–1279 | 24 px edges, 56 px brand and status row, 44 px nav below | 12 columns, 16 px gutters. Two summaries per row, odd last panel spans both |
| 640–959 | 20 px edges, title and Menu, status remains visible | 8 columns, 16 px gutters. Hero full width with a two-column legend below. Pair secondary panels only with 340 px each |
| 320–639 | 16 px edges, 52 px minimum header, long verdict wraps below | Single column, 12 px gaps. Charts fill available width, values form two columns where space permits |

Use content fit as the final test. At large text sizes switch to Menu before labels collide. No horizontal page scroll. Only a labelled table or heatmap may scroll sideways. Keep header in flow on short screens. On tall screens pin only the compact status and navigation row. Offset anchor and focus targets by its measured height.

**Navigation.** Active link has a 2 px cyan underline and stronger text. Drive detail retains Drives as current. Under 960 px use a disclosure labelled Menu with the current destination alongside. Open a full-width list below the header including theme choices. Escape closes it and returns focus. Selecting a page closes it, focuses its heading and keeps the shared range. Browser Back restores list position and grouping where possible. Place a skip link before the brand.

**Page rhythm.** Start 24 px below the shell. Stack exceptional notices, title and scope controls, then content. Give the hero 20 px padding and supporting groups 16 px. Use 8 px corners on major surfaces, 5 px on controls and 3 px on meter tracks. One enclosing border per group. Inside use hairlines, alignment and 12–16 px spacing. Shadows belong to overlays. Avoid repeating headings when a section label already names a chart.

### Colour tokens

These are target values for semantic roles in the dashboard stylesheet. Apply each column as a complete theme. Auto follows the system and retains the existing pre-paint resolution. Keep explicit Light and Dark choices. Use the page colour behind the shell and the raised colour only for menus, tooltips and hovered rows.

| Role | Dark | Light | Use |
| --- | --- | --- | --- |
| Page | #0C1115 | #F1F5F7 | Canvas |
| Surface | #131B21 | #FFFFFF | Instruments |
| Raised | #1C2932 | #E5EEF3 | Selection background and overlays |
| Primary | #EFF5F7 | #11212B | Values and titles |
| Secondary | #B7C7D0 | #394F5C | Body and labels |
| Muted | #95AAB6 | #536875 | Axes and timestamps |
| Rule | #2A3943 | #D4DFE5 | Decorative dividers and grid |
| Control edge | #637F90 | #728998 | Essential boundaries |
| Accent | #73DDF2 | #006A80 | Navigation, focus, meter fill |
| Good | #7FE2AA | #14663C | Check and label |
| Warning | #FFD277 | #825300 | Triangle and label |
| Serious | #FFAA80 | #923900 | Existing intermediate meter emphasis only |
| Critical | #FF868E | #AA2038 | Octagon and label |
| Unknown | #95AAB6 | #536875 | Question mark and label |

Keep status ink on a neutral surface. Use a 3 px leading rule for exceptional notices. Avoid a full red background. A selected row has an accent edge and subtle raised fill. Severity remains visible inside it. Never use a green line to imply a healthy measurement.

| Thermal series | Dark | Light | Marker |
| --- | --- | --- | --- |
| CPU | #73DDF2 | #006A80 | Circle |
| GPU | #B9A5FF | #6242B2 | Diamond |
| HBA | #91B6FF | #2857A8 | Square |
| Hottest drive | #F0A6DD | #963B82 | Triangle |
| Board | #D1DCE2 | #475866 | Cross |
| Hottest DIMM | #65CFC4 | #006F67 | Ring |

Keep the slot when a sensor disappears. Use markers at inspection points and in the legend. Allow a focused trace to stand out by dimming the others. Check cyan and teal together in particular. For fan duty and speed use the same slot per channel across both charts. Verify the whole palette with colour-vision simulation and real traces before shipping.

### Type, spacing and movement

Proposed typefaces are locally served Geist Sans and Geist Mono. Until available, use system UI and the platform monospace stack. No remote font requests. Use tabular numerals for all changing values and reserve width for signs and units.

| Role | Size / line height | Weight and treatment |
| --- | --- | --- |
| Page heading | 26 / 32, phone 22 / 28 | 600, tight spacing |
| Primary reading | 36 / 42, phone 28 / 34 | 500 mono, unit 16 / 22 |
| Supporting reading | 22 / 28 | 500 mono, unit 13 / 18 |
| Panel heading | 16 / 22 | 600, sentence case |
| Body and controls | 14 / 20 | 400 or 500 |
| Table values | 13 / 20 | Mono, numeric columns aligned right |
| Axis and metadata | 12 / 16 | Regular, uppercase only for short group labels |

Use 4, 8, 12, 16, 20, 24 and 32 px intervals. Keep units beside figures with nonbreaking space. Use the existing formatters for precision, bytes, duration and local time. Show an em dash with an accessible reason for unavailable values. Zero is a measured value. A blank chart has no fabricated baseline.

Hover and selection may fade over 120 ms. Replace numbers in place. Never tween measured values, blink warnings or spin a fan when its speed is unknown. Use static fan symbols and duty meters by default. With reduced motion remove transitions. At 200% zoom reflow controls and allow long strings to wrap.

## Live states

### Header and notices

The header shows the verdict plus snapshot age. Place the sensor and fan counts in the dashboard subtitle. Use the existing connection and alert helpers in status.ts. Evaluate connection rows below in order, then compare the result with the worst raised alert. Higher severity wins, connection wins ties. Keep the connection explanation visible even when a worse alert wins. UPS notices have their own source and remain visible independently.

| Situation | Header and visible response | Recovery |
| --- | --- | --- |
| Opening stream | Connecting. Show labelled static placeholders only where values are unknown | Replace each region as its source answers |
| Stream lost | Critical, vigil-core unreachable. Say “Reconnecting automatically. Last update 14:32:08.” Mark retained readings Last known | Open stream re-evaluates daemon and snapshot before clearing |
| Daemon link down | Critical, Daemon unreachable. Explain the failed link. BIOS control is conditional on the daemon having stopped | Wait for the link and a fresh snapshot |
| Stream open, no snapshot | Waiting for data. Keep available independent history and UPS information | First snapshot populates instruments |
| Snapshot older than 15 seconds | Stale with increasing age. Suppress live labels and stop extending traces | Fresh timestamp prompts full re-evaluation |
| Unhealthy control loop | Critical, Control loop unhealthy. Show Cooling link and the reported reason when known | Clear only after a healthy report, retain recorded events |
| Fresh and no raised alerts | Check + Live, age alongside. No success banner | Re-evaluate on time, snapshot, stream or alert change |
| One raised alert | Warning or Critical with message, entity and age | Remove when cleared, preserve event history |
| Several raised alerts | If alerts win, show count and worst severity. List critical first, then warnings, stable within severity | Recompute count and verdict without resetting focus |

**Concurrent faults.** Group notices under one heading. Start with loss of trust, then immediate power danger, then active conditions. Preserve distinct messages and group only known duplicates. Always expose the affected component and severity. Never hide a critical item behind a summary. On a narrow screen allow wrapping. Keep alerts in document flow so the page remains reachable. A green stream indicator beside a separate UPS warning must be explicitly labelled as connection status.

**Example.** At 14:32 a pool degrades. The header says Warning and the pool row says Degraded. At 14:33 the stream drops. The header switches to vigil-core unreachable, and the pool warning remains under Last known. The stream returns with a snapshot 22 seconds old. Show Stale until a fresh snapshot arrives. If the pool is still degraded, restore Warning. A subsequent clear leaves the entry in Events.

### Data availability

| Condition | Treatment |
| --- | --- |
| First request in flight | Match final geometry with static neutral blocks. Give the region one loading label and aria-busy |
| Background refresh | Retain the current view and focus. No skeletons or repeated announcements |
| Source disabled | Short explanation in its destination. Omit its optional dashboard summary and redistribute space |
| Reporting unsupported or still starting | State both possibilities when telemetry cannot distinguish them |
| Available, empty | Name the empty collection, such as “No pools imported” |
| One missing field | Keep the row and give a reason when known. Hide wholly optional unsupported sections |
| Request failed | Scope the error to that region. Keep independent data. A Retry action repeats the same read where implemented |
| Data retained after failure | Label its original timestamp and scope. Never relabel an earlier window as the newly selected one |
| Recovery or late response | Apply only responses for the active entity and range. Clear only the recovered error |
| Public redaction | Preserve Withheld segments inline, announce “withheld”, keep an explanatory label available on focus. Never reveal hidden content in titles, exports or accessible names |
| Unknown route or page failure | Keep navigation if available. Show “Page unavailable”, Dashboard link and reload. A missing drive has its own state |

## Charts

### Time and inspection

Dashboard, Drives, drive detail, Storage, Cooling, System and configured Power share one range. Default 1h. Offer 1h, 6h, 24h, 7d, 30d and 1y with full accessible names. Put Earlier, Later and Now adjacent. Earlier shifts one span. Later rejoins the moving window at the present. Disable Later and Now while following. Keep the selection across navigation. On phones wrap into two rows with no clipped labels.

**Past window.** Place a persistent date interval and “Historical · Return to now” above the plots. Include year and time zone when needed. Separate the Current or Last known readings visually from the chart legend. No live point in an earlier plot. Drive sparklines also use that earlier span. SMART changes, active alerts and recent events keep their own scope. Never imply a historical snapshot of a current device list.

**Chart anatomy.** Title and unit left, Table and CSV right. Put series toggles below, then the plot, then a fixed-height inspection line when space allows. Target 280 px plot height for the hero, 190 px paired, 160 px mobile minimum. Show 4–6 horizontal rules and 3–7 time ticks. Use 2 px traces without smoothing and no decorative fill. Preserve existing domains, including fixed 0–100% where defined. Distinct units get separate plots.

- Hover, tap or focus and use Left/Right to inspect the nearest sample. Show timestamp, series name, marker, value and unit. Clamp overlays to the plot. On touch use a readout below. Escape clears inspection. Do not capture vertical scrolling.
- Proposed linked inspection shares the timestamp across plots with the same window. Each chart reports its own available sample or a gap. Never merge points across an outage or infer a causal relationship.
- Legend buttons expose pressed state. Muted toggles retain readable labels. If all are hidden offer Show all. Keep this distinct from no samples. Disable CSV when nothing is exportable. Table view offers equivalent timestamped values.
- A single point is a dot. Flat data gets a readable padded domain. Missing intervals break the line. Long windows disclose aggregation where known. Sparse or expired history says “No samples in this window” and offers another range.
- If history fails while current data works, retain current readings and show “History unavailable” beside the range. If the feed fails while history works, keep plots inspectable with their real end time. Never fill a missing series with zeros.

## Pages

### 01 · Dashboard — /

**Question.** Is the machine behaving normally right now?

1. **Title row.** Dashboard with sensor count, fan count and selected range. Reserve the space above it for exceptions.
2. **Thermals, 8 + 4.** One shared surface. Put the temperature history on the left. On the right align current CPU, GPU, HBA, hottest drive, board and hottest DIMM with their series markers. Use the actual sensor set. The hottest drive links by WWN. For a historical window label the right column Current and put cursor values under the plot.
3. **Resource strip.** Three cells with one rule between each. CPU busy with one-minute load, memory used with bytes of total, fullest pool with its name. Keep the three compact trends on the selected range. Link the first two to System and the third to Storage.
4. **Subsystems.** Storage shows pool names, state and capacity. Drives shows health counts and the hottest available identity. Power shows supply, battery and runtime when configured. Each heading leads to its destination. Below, pair the full fan list with up to eight recent events.
5. **Phone.** Put current readings just above the plot in a compact grid, then resource strip, affected summaries, fans and events. Keep a consistent order across updates. An alert links to its affected section without moving panels.

**Exceptions.** No temperatures yet leaves a labelled empty plot while load continues. A sensor present only in history retains a legend entry with a missing current value. No UPS yields two equal summaries. Missing ZFS does not imply an empty pool. Avoid a repeated hottest value when the drive identity is unknown. Health counts distinguish unknown checks from passes.

### 02 · Drives — /drives

**Question.** Which disk or physical location warrants inspection?

**By drive** is the default. Put the grouping switch beside the heading and a compact count line above a full-width table. Sort by current temperature descending, unknown last, WWN as tie-breaker. Keep row keys stable and defer disruptive reorder while a row has focus. Pin the identity column in horizontal scroll. Use a 44 px minimum row and a 96 × 24 px trend with the selected time span.

| Group | Content |
| --- | --- |
| Identity | Linked short WWN, full identifier available, bay or port |
| Thermal | Current °C and drive-specific sparkline |
| Condition | SMART verdict, ZFS state and error count |
| Counters | Reallocated, pending, powered-on duration, time since last check |

**By bay.** Group labelled cages in configured order, slots ascending. Use compact rectangular cells with slot, occupant, temperature and a named health indicator. Keep a detailed list with bay, masked serial or WWN, pool state, errors, current temperature, port trend and combined health. Include configured empty slots. Append unconfigured observed ports in numeric order under Other ports. Without mapping show a port list and avoid inferring chassis geometry. A missing port keeps the disk accessible under By drive.

**Identity rule.** A replacement changes the occupied cell link. A bay sparkline follows the port through replacements. A drive sparkline follows its WWN through moves. An empty bay may retain a historical trace labelled Bay history. Never attach it to the new drive’s own history.

**Exceptions.** Distinguish temperature-only, SMART-only, asleep or unreadable, no SMART result, no reported disks, no mapped bays and filtered time with no samples. Preserve separate SMART and ZFS verdicts. Combined bay health uses the existing worse applicable verdict. A good pool cannot certify an unchecked drive.

**Phone.** Use two lines per disk with WWN, location, temperature and both verdicts. A Details disclosure holds the trend, counters and check age. Give the identity link and disclosure different targets. Use two bay columns where they fit.

### 03 · Drive detail — /drives/[wwn]

**Question.** Is the issue on this drive, its link or its pool?

Start with All drives, full wrapping WWN, device name and current bay. Pair Health and ZFS. Lead Health with temperature, SMART verdict and last answer. Follow with masked serial, reallocated, pending, reported uncorrectable (187), command timeout (188), CRC (199), last self-test result and age, powered-on duration. Explain that CRC errors can indicate a cable or backplane issue. Avoid diagnosing a failed disk from one counter.

Show every ZFS membership with pool, masked vdev, state and read, write and checksum counts. Link to Storage. Below, place Temperature full width, Throughput and Busy side by side, then SMART changes. The change ledger has its own time scope. Include when, SMART, reallocated, pending and powered-on duration. Explain that hours alone do not generate a record.

| Situation | Response |
| --- | --- |
| No answer or incomplete SMART | No data yet. Preserve independent temperature and membership |
| Failed SMART or failed self-test | Critical with specific reason, before lesser counters |
| Pending or reallocated sectors | Warning with named counter. Show both values if both exist |
| No test or test age unavailable | Distinguish None logged and Age unknown |
| ZFS absent versus no membership | “Pool membership unknown” versus “Not in an imported pool” |
| Removed drive or unknown WWN | Keep identifier, back link and any retained history. Say “Drive not currently reported” after snapshot |
| Changing drives quickly | Clear previous drive records immediately, discard responses for prior WWNs |
| Ledger loading, empty or failed | Local placeholder, “No SMART changes recorded”, or local error and retry. Keep charts usable |

**Phone.** Stack identity, health, memberships, charts and ledger. Wrap WWN anywhere without changing copy text. Keep abnormal counters visible when details are collapsed.

### 04 · Storage — /storage

**Question.** Are the pools intact and which device explains an error?

Show the ZFS poll age independently of the header. Stack one full-width section per pool. Give name and status the strongest weight, then allocated of total raw bytes, parity included, with a thin capacity bar. Separate capacity from integrity. Follow with current scan, last completed scrub and permanent errors. Group vdevs by parent with an indented device name, bay, state, read, write and checksum columns. Link only known drive identities. End with full-width Pool fill and paired Pool reads and Pool writes.

- Waiting for snapshot, ZFS disabled or awaiting first poll, unreadable zpool and zero imported pools each have distinct copy. Retain available historical charts even during a current poll failure.
- Online with device errors gets a warning. Permanent errors on an online pool are critical. Degraded has its own warning. Preserve other source state names and reasons. Distinguish Spare available from Spare in use.
- Scrub or resilver in progress gets a named meter, start age, progress and ETA only when supplied or supported. Unknown progress uses text. Paused, cancelled and completed scans retain their actual state and available times. Keep repaired or found counts separate from permanent errors.
- No known size means no percentage bar. Long vdev names wrap or expand with redaction intact. On phones keep pool state, scan and permanent errors first. Put the three labelled error counters under each device.

### 05 · Cooling — /cooling

**Question.** Did the fans respond when the machine warmed up?

Place Temperatures across the page, then aligned Fan duty and Fan speed charts. Duty uses 0–100%, speed uses RPM. Keep time ticks matched. Underneath, every channel gets a fixed row with name, passive duty meter, numeric percentage, RPM and state. Use the same ordering and identifying marks across views. On narrow screens stack the plots with matching left axes. For an active fault provide a direct jump to the affected row above the plots.

| Condition | Presentation |
| --- | --- |
| Normal manual mode | Check + Controlled. Manual describes daemon control |
| Stall reported | Critical Stalled takes priority over mode. Keep actual duty and RPM |
| Other mode | Warning, Not controlled with the reported mode |
| Missing mode | Warning, Mode unreadable |
| Missing tachometer | RPM unavailable. Do not infer a stall or draw a moving fan |
| More than six channels | Name the six plotted channels and say how many are omitted. Show every row including any omitted fault |
| No channels | Distinguish waiting for daemon from a received empty list. Keep temperature data |
| Loop unhealthy | Global critical notice and a local explanation above rows. Never render an actionable slider |

### 06 · System — /system

**Question.** Is the host busy, short of memory or waiting on resources?

Lead with RAM total, logical CPU count and uptime. Hide absent facts without dangling punctuation. Memory receives the widest plot with its existing capacity domain. Pair CPU busy with load averages. Pair pressure “Some tasks stalled” with “All tasks stalled”. Give Network a full row when series exist. Preserve byte units, load as a number, pressure and CPU as percentages, and network rates in MB/s. Explain that pressure measures time spent waiting. Keep averages and percentages on separate axes.

**Exceptions.** A snapshot with no host data explains that reporting may be off or unsupported. Keep retained history. Missing CPU, memory, pressure or network does not erase other sections. A reboot resets uptime. A rate without a valid sample pair is a gap. Do not extend a counter through a reset. On phones use the same reading order and stack paired plots.

### 07 · Power — /power

**Question.** What is supplying power, and how much time is available?

Use a supply heading and reading age. In the left two-thirds show charge and load as labelled horizontal meters, real watts when reported, and estimated runtime. In the right third show shutdown conditions, estimated time until shutdown, shutdown margin against configured host shutdown duration, and monitor count. During a battery event put runtime and shutdown conditions first, including on phones. Runtime is an estimate at the reported load. Avoid a continuously ticking countdown.

Below, list mains voltage with selected-window min/max, output details, last transfer reason, battery voltage, temperature and configured warning point, and installation date where present. Keep the raw upsd variables in a disclosure with count, sample age and redacted values. Provide Battery and load, Mains voltage, Battery temperature, Output frequency and Output current charts as data permits.

| Priority or state | Visible treatment |
| --- | --- |
| Disabled | “No UPS configured” on Power, no dashboard summary or empty charts |
| Connecting or failed read | Connecting to upsd or Unreadable with reason. Dashboard visibility alone cannot establish monitor coverage |
| Forced shutdown | Critical global notice, lead with imminent power loss |
| Low battery | Critical global notice with charge where known and shutdown condition |
| On battery | Global warning, charge and estimated runtime where available |
| Zero monitors | Critical No shutdown guard. During a higher priority power event retain this fact in the guard row |
| Off, bypass, overload, replace battery | Distinct warning labels with underlying flags available |
| Online or charging | Check and specific label. Keep latest transfer information |
| Unknown flags or monitor count | Preserve reported flags or Status unknown. Unknown monitor count is distinct from zero |
| Missing limits or runtime | Omit unsupported calculations. Never assume a shutdown time |
| Negative margin | Emphasize estimated shortfall, show the inputs alongside. Use existing margin verdict |
| Mains returns | Replace battery notice with reported supply state, preserve earlier event and last transfer |

Follow ups.ts precedence from forced shutdown through online. Keep power notices independent of the main verdict. During stream loss clearly date the last UPS reading. Never promise a successful shutdown from a percentage alone.

### 08 · Insights — /insights

**Question.** Which patterns repeat and how complete is the evidence?

Label the page Historical analysis. Use its own 7 days and 30 days selector, default 30 days. Do not alter the shared range. Put Fan response and Daily rhythm side by side where both remain readable. Follow with Capacity forecast and Data gaps. Stack in that order on phones.

- **Fan response.** One small scatter plot per fan. Label the closest tracked temperature, plot duty against degrees and overlay mean duty per degree. Describe the observed relationship without claiming it is the configured curve. Give unchanged duty and missing fan history separate explanations.
- **Daily rhythm.** Days across, local time down. Use hourly slots over 7 days and two-hour slots over 30. Select CPU temperature, hottest drive, CPU busy or I/O stall. Use a labelled single-hue ramp and a hatched missing cell. Expose day, time, metric and value on focus and tap. Handle daylight saving boundaries without inventing measurements.
- **Capacity forecast.** Columns for pool, fill, median daily percentage-point change and estimated dates at 80% and 90%. State “At this rate”. Separate already reached, flat or falling, insufficient history and no pools. Require three daily changes for an estimate. Give exceptional jumps a dated note with their magnitude.
- **Data gaps.** One labelled time strip per source, solid for recorded periods and hatched for gaps. Include coverage and earliest available time. Provide equivalent text intervals. Separate no history from a recorded outage.
- **Loading and failure.** Keep the selected analysis window visible. Never place previous results under a new range. A failed history request gets one scoped error. A missing metric only affects its panel.

### 09 · Events — /events

**Question.** What happened, and in what order?

Show the loaded count and live connection context. Use All, Warnings and worse, Critical. The middle filter includes critical entries. Use a flat newest-first ledger with severity icon and word, full masked message and relative age. Expose exact local date and time on focus or tap. A clear is a separate recorded entry. Preserve the server’s wording and severity. The active alerts above the page refer to current conditions.

**Incoming entries.** At the top insert new rows without moving focus. When the reader has scrolled down preserve the visible anchor and offer “3 new events” to return to the top. Count only matching new entries. Deduplicate by event ID. Never announce the whole log again.

**Pagination.** Load older appends under the same filter, shows progress and prevents duplicate requests. Switching filter clears older pages, exhaustion and errors. Ignore stale responses. Retain loaded entries on failure and offer retry. At the end say “Beginning of recorded events”. Distinguish “No events recorded” from “Nothing at this severity”. Keep the older action reachable when earlier matching records may exist.

**Phone.** Severity and timestamp share a line. The message gets the entire next line. Break long device strings safely. A disconnected feed replaces live wording with Last received and keeps the log readable.

## Review

### Interaction and accessibility contract

Use native links for destinations and buttons for changes within a view. Selected, hover, keyboard focus, pressed, disabled and busy states must remain distinct. Focus uses a 2 px accent outline with 3 px offset. Disabled controls retain a readable explanation. Target 44 × 44 px for touch. Provide a visible label for icon-only actions on focus and touch. Preserve semantic headings, table captions, scoped row and column headers, native disclosures and named regions.

Target WCAG 2.2 AA. Check 4.5:1 for normal text, 3:1 for large text and essential graphical boundaries. Verify light, dark, forced colours, keyboard-only use, screen readers and reduced motion. Announce connection changes once, reserve urgent announcements for newly critical conditions and keep routine numeric updates silent. Provide a table or text alternative for every nontrivial graphic. The mockups illustrate layout and do not certify accessibility.

### Acceptance scenarios

| Exercise | Pass condition |
| --- | --- |
| 320, 390, 768, 1024, 1440 and 1920 px, plus 200% zoom | All destinations reachable, no page overflow, no clipped units or alerts |
| Cold entry on each route with delayed API | No false success, no zero-filled measurements, no misleading disabled source |
| Disconnect during low battery and a degraded pool | Last known status, power risk and pool issue all visible. Estimates stop advancing |
| Recover with stale then fresh data | Stale persists until fresh. Outstanding alerts remain |
| Change ranges rapidly, step back, navigate, return to Now | Correct window throughout. No historical trace extended with current data |
| Hide every series, restore, inspect with arrows, switch to table, export | Matching visible series, time and units. No hidden information leaks |
| Swap two disks, leave a bay empty, open a removed WWN | Bay trend follows location, drive history follows identity, missing drive remains intelligible |
| Seven fans, last one stalled, one missing RPM | All rows visible. Omitted fault remains discoverable. Unknown RPM stays unknown |
| Scrub while degraded, missing ETA, permanent errors | Scan, integrity, error counts and capacity remain distinct |
| Mains loss, low battery, forced shutdown, restoration | Correct precedence, guard state and recorded transfer survive transitions |
| Sparse history, repeated local hour, falling pool use | Gaps remain visible, timestamps distinguishable, no invented forecast |
| Change event filter during pagination, receive live entries | No duplicate or wrong-filter rows, focus and reading position maintained |
| Long masked identifiers across tables, events, UPS and exports | Redaction survives every representation and theme |

### Implementation sequence

1. Establish tokens, typography, focus, shell and notice stack in the shared layout. Keep the existing theme bootstrap and single live connection.
2. Build one complete Dashboard and Cooling slice. Validate the hero, chart legend, table alternative, time controls and stale states before reusing them.
3. Apply the table and identity patterns to Drives, drive detail and Storage. Test a swap and redacted device labels.
4. Complete System and Power, then Insights and Events. Exercise partial sources and concurrent failures in both themes.
5. Add proposed enhancements separately where needed. Linked cursors, bay diagram, deferred row reorder, new-event anchor, inline retries and expanded text alternatives require interaction work. The visual system can ship independently of those enhancements.

Keep presentation in Svelte components, data shaping in the existing library modules and colour roles in app.css. Wrap vendored UI primitives. Review the current status, UPS, drive, ZFS, series and insights helpers before changing any verdict or calculation. The visual redesign does not redefine those contracts.
