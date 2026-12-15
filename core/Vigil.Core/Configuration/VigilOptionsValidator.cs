using System.Net;
using System.Net.Sockets;
using Microsoft.Extensions.Options;

namespace Vigil.Core.Configuration;

/// <summary>
/// Validates the configuration before anything acts on it, as vigild validates its TOML before
/// touching a fan (docs/SECURITY.md §4.4). A bad value fails startup with every problem listed,
/// rather than surfacing as a poll that fails every few seconds.
/// </summary>
public sealed class VigilOptionsValidator : IValidateOptions<VigilOptions>
{
    public ValidateOptionsResult Validate(string? name, VigilOptions options)
    {
        var problems = new List<string>();

        foreach (var (field, value) in new[]
                 {
                     ("PERSIST_INTERVAL_SECONDS", options.PersistIntervalSeconds),
                     ("RAW_RETENTION_DAYS", options.RawRetentionDays),
                     ("NUT_POLL_SECONDS", options.NutPollSeconds),
                     ("DAEMON_LOST_AFTER_SECONDS", options.DaemonLostAfterSeconds),
                     ("ZFS_SCRUB_MAX_AGE_DAYS", options.ZfsScrubMaxAgeDays),
                 })
        {
            if (!double.IsFinite(value) || value <= 0)
            {
                problems.Add($"{field} must be a positive number, got '{value}'.");
            }
        }

        if (options.SmartSelfTestMaxAgeDays is { } selfTestDays && (!double.IsFinite(selfTestDays) || selfTestDays <= 0))
        {
            problems.Add($"SMART_SELF_TEST_MAX_AGE_DAYS must be a positive number of days when set, got '{selfTestDays}'.");
        }

        if (options.HostShutdownSeconds is { } shutdown && (!double.IsFinite(shutdown) || shutdown <= 0))
        {
            problems.Add($"HOST_SHUTDOWN_SECONDS must be a positive number of seconds when set, got '{shutdown}'.");
        }

        // A typo such as 400 would make the alert unreachable; 0 would raise it forever.
        if (!double.IsFinite(options.UpsBatteryTemperatureWarn) || options.UpsBatteryTemperatureWarn is < 20 or > 80)
        {
            problems.Add($"UPS_BATTERY_TEMPERATURE_WARN must be between 20 and 80 °C, got '{options.UpsBatteryTemperatureWarn}'.");
        }

        if (!SpareCounts.TryParse(options.ZfsExpectedSpares, out _, out var sparesProblem))
        {
            problems.Add($"ZFS_EXPECTED_SPARES {sparesProblem}");
        }

        if (options.NutPort is < 1 or > 65535)
        {
            problems.Add($"NUT_PORT must be a port number, got '{options.NutPort}'.");
        }

        if (options.CorePort is < 1 or > 65535)
        {
            problems.Add($"CORE_PORT must be a port number, got '{options.CorePort}'.");
        }

        if (string.IsNullOrWhiteSpace(options.DatabaseUrl))
        {
            problems.Add("DATABASE_URL must not be empty.");
        }

        // Checked here rather than left to the first request, which would 404 the dashboard with
        // nothing in the log to say why.
        if (options.WebRoot is { Length: > 0 } webRoot && !File.Exists(Path.Combine(webRoot, "index.html")))
        {
            problems.Add($"WEB_ROOT is '{webRoot}', which has no index.html. Point it at the dashboard's build output.");
        }

        // Neither value is repeated in a problem: the token is a secret, and the URL is the
        // gateway's address. Both or neither, so a half-configured channel cannot pass for one.
        var (hasSmsUrl, hasSmsToken) = (options.SmsUrl is { Length: > 0 }, options.SmsToken is { Length: > 0 });
        if (hasSmsUrl != hasSmsToken)
        {
            problems.Add("SMS_URL and SMS_TOKEN go together: set both to send texts, or neither.");
        }

        if (hasSmsUrl && (!Uri.TryCreate(options.SmsUrl, UriKind.Absolute, out var smsUri) || !MaySendSecretTo(smsUri)))
        {
            problems.Add($"SMS_URL {SecretUrlRule}, as the token goes with every text.");
        }

        problems.AddRange(EmailProblems(options));

        // A UPS's name goes into a line of upsd's protocol as it is, so it is held to what
        // ups.conf allows a section to be called: no spaces, no line breaks, nothing to quote.
        foreach (var (variable, upsName) in new[] { ("NUT_UPS", options.NutUps), ("NUT_UPS_FALLBACK", options.NutUpsFallback) })
        {
            if (upsName is { Length: > 0 } && !upsName.All(character => char.IsAsciiLetterOrDigit(character) || character is '-' or '_' or '.'))
            {
                problems.Add($"{variable} must be a UPS's name on upsd: letters, digits, '-', '_' and '.'.");
            }
        }

        if (options.NutUpsFallback is { Length: > 0 } && options.NutUpsFallback == options.NutUps)
        {
            problems.Add("NUT_UPS_FALLBACK is the same UPS as NUT_UPS; name its other entry in ups.conf, or leave it unset.");
        }

        if (options.HeartbeatUrl is { Length: > 0 } heartbeat
            && (!Uri.TryCreate(heartbeat, UriKind.Absolute, out var heartbeatUri) || !MaySendSecretTo(heartbeatUri)))
        {
            // The URL itself is not repeated: it is the check's only secret.
            problems.Add($"HEARTBEAT_URL {SecretUrlRule}, as whoever reads it can keep a dead host looking alive.");
        }

        // Faster than this is a load test of someone else's service; slower, and a dead host goes unnoticed for a day.
        if (!double.IsFinite(options.HeartbeatIntervalSeconds) || options.HeartbeatIntervalSeconds is < 10 or > 86_400)
        {
            problems.Add($"HEARTBEAT_INTERVAL_SECONDS must be between 10 and 86400, got '{options.HeartbeatIntervalSeconds}'.");
        }

        if (!Alerting.TemperatureLimits.TryParse(options.TemperatureLimits, out _, out var temperatureProblem))
        {
            problems.Add($"TEMPERATURE_LIMITS {temperatureProblem}");
        }

        if (!Api.TrustedProxies.TryParse(options.TrustedProxies, Clients.CloudflareRanges.BuiltIn, out _, out var proxyProblem))
        {
            problems.Add($"TRUSTED_PROXIES {proxyProblem}");
        }

        if (ListenAddress(options) is null)
        {
            problems.Add(
                $"CORE_HOST is '{options.CoreHost}', which is not an IP address. Use one (0.0.0.0 for every "
                + "interface, the default); a hostname here would silently bind every interface anyway.");
        }

        return problems.Count == 0 ? ValidateOptionsResult.Success : ValidateOptionsResult.Fail(problems);
    }

    /// <summary>
    /// The URL Kestrel binds, or null if <see cref="VigilOptions.CoreHost"/> is not an address.
    /// </summary>
    /// <remarks>
    /// One listener (ADR-017). Validated before it reaches the bind because Kestrel
    /// treats any name but "localhost" as "every interface", so a typo would not fail, it would
    /// just listen somewhere other than intended.
    /// </remarks>
    /// <summary>
    /// The email channel is all of SMTP_HOST, EMAIL_FROM and EMAIL_TO, or none of them. No value
    /// is repeated in a problem: an address is private and the password is a secret.
    /// </summary>
    private const string SecretUrlRule =
        "must be an absolute https URL, or http to a loopback or private-network address (10/8, 172.16/12, 192.168/16, "
        + "169.254/16, fc00::/7, fe80::/10) written as an address: plain HTTP is readable on every network it crosses";

    /// <summary>
    /// Whether a URL that is itself a secret, or that a secret is sent to, may be used: over
    /// HTTPS anywhere, over plain HTTP only where it cannot reach the internet. A gateway beside
    /// the host is the case HTTP is kept for (ADR-027). A name is not enough for that, since it
    /// could resolve anywhere; <c>localhost</c> is the exception, as <see cref="Uri.IsLoopback"/> has it.
    /// </summary>
    internal static bool MaySendSecretTo(Uri uri) =>
        uri.Scheme == Uri.UriSchemeHttps
        || (uri.Scheme == Uri.UriSchemeHttp
            && (uri.IsLoopback || (IPAddress.TryParse(uri.DnsSafeHost, out var address) && IsPrivateNetwork(address))));

    /// <summary>RFC 1918 and link-local for IPv4; unique-local and link-local for IPv6.</summary>
    private static bool IsPrivateNetwork(IPAddress address)
    {
        if (address.IsIPv4MappedToIPv6)
        {
            address = address.MapToIPv4();
        }

        if (address.AddressFamily == AddressFamily.InterNetworkV6)
        {
            return address.IsIPv6UniqueLocal || address.IsIPv6LinkLocal;
        }

        var bytes = address.GetAddressBytes();
        return bytes[0] == 10 || (bytes[0] == 172 && (bytes[1] & 0xF0) == 16) || (bytes[0] == 192 && bytes[1] == 168) || (bytes[0] == 169 && bytes[1] == 254);
    }

    private static IEnumerable<string> EmailProblems(VigilOptions options)
    {
        var (hasHost, hasFrom, hasTo) = (options.SmtpHost is { Length: > 0 }, options.EmailFrom is { Length: > 0 }, options.EmailTo is { Length: > 0 });
        var (hasUsername, hasPassword) = (options.SmtpUsername is { Length: > 0 }, options.SmtpPassword is { Length: > 0 });

        if (hasHost != hasFrom || hasHost != hasTo)
        {
            yield return "SMTP_HOST, EMAIL_FROM and EMAIL_TO go together: set all three to send email, or none.";
        }

        if (hasUsername != hasPassword)
        {
            yield return "SMTP_USERNAME and SMTP_PASSWORD go together: set both to log in to the mail server, or neither.";
        }

        if ((hasUsername || hasPassword) && !hasHost)
        {
            yield return "SMTP_USERNAME and SMTP_PASSWORD need SMTP_HOST.";
        }

        if (hasHost && Uri.CheckHostName(options.SmtpHost) == UriHostNameType.Unknown)
        {
            yield return "SMTP_HOST must be a host name or an IP address, with no scheme and no port.";
        }

        if (options.SmtpPort is < 1 or > 65535)
        {
            yield return $"SMTP_PORT must be a port number, got '{options.SmtpPort}'.";
        }

        if (hasFrom && !System.Net.Mail.MailAddress.TryCreate(options.EmailFrom, out _))
        {
            yield return "EMAIL_FROM must be one email address.";
        }

        if (hasTo && !MailAddresses.TryParse(options.EmailTo, out _))
        {
            yield return $"EMAIL_TO must be one to {MailAddresses.MaximumRecipients} email addresses, separated by commas.";
        }

        // A password sent before the connection is encrypted is a password published.
        if (hasPassword && !options.SmtpStartTls)
        {
            yield return "SMTP_PASSWORD needs SMTP_STARTTLS: a login is never sent over an unencrypted connection.";
        }
    }

    public static string? ListenAddress(VigilOptions options)
    {
        var host = options.CoreHost.Trim().Trim('[', ']');
        if (string.Equals(host, "localhost", StringComparison.OrdinalIgnoreCase))
        {
            return $"http://localhost:{options.CorePort}";
        }

        if (!IPAddress.TryParse(host, out var address))
        {
            return null;
        }

        return address.AddressFamily == AddressFamily.InterNetworkV6
            ? $"http://[{address}]:{options.CorePort}"
            : $"http://{address}:{options.CorePort}";
    }
}
