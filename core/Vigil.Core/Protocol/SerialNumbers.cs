using System.Text.RegularExpressions;

namespace Vigil.Core.Protocol;

/// <summary>
/// Drive serial numbers as vigil-core holds them: the last few characters only, wherever a
/// snapshot carries one.
/// </summary>
/// <remarks>
/// The dashboard is public (ADR-023), and a full serial is what a manufacturer's warranty form
/// asks for: published next to the model and the drive's health, it lets a stranger check the
/// warranty and open a claim against the disk. Its job on the page is to say which disk to pull,
/// and the tail printed on the label does that, with the bay. Masked where a serial enters the
/// process (vigild's snapshot, the database), as <see cref="Clients.NutProtocol"/> masks
/// credentials, so the live stream, the event log and a notification cannot carry a whole one.
/// The full serial stays where it is needed: on the host, from <c>smartctl</c>.
/// <para>
/// A serial arrives in two places. SMART reports it as a field; and a pool built on
/// <c>/dev/disk/by-id/ata-MODEL_SERIAL</c> links carries it inside every vdev's name and path,
/// which is how rpool and scratch published theirs after the field was masked. A third is the
/// name vigild gives a disk: its sysfs wwid, which for a disk with no WWN is a <c>t10.</c>
/// identifier spelling out vendor, model and serial. That name is a sensor's id and label, a
/// drive's key, and the name of its I/O series, so it is masked in all of them, deterministically,
/// since a key that changed from one snapshot to the next would split the disk's history.
/// </para>
/// <para>
/// What older releases wrote to the database is read back through the same masks: a drive's
/// key, a series id, and the kind and message of an event, which quote vdev and drive names.
/// </para>
/// </remarks>
public static partial class SerialNumbers
{
    /// <summary>Enough to tell thirteen disks apart on their labels; far too little to file a claim.</summary>
    public const int Shown = 4;

    /// <summary>What the database holds from the releases that elided with an ellipsis; read as already cut.</summary>
    private const char LegacyElided = '…';

    /// <summary>
    /// A by-id link's name, split into what may hold a serial and what follows one: an NVMe
    /// namespace (<c>_1</c>) and a partition (<c>-part3</c>). udev builds the name as
    /// <c>bus-MODEL_SERIAL</c>, so the serial is whatever follows the stem's last underscore;
    /// <c>wwn-0x…</c>, <c>nvme-eui.…</c> and <c>raidz2-0</c> have none and are left alone.
    /// </summary>
    [GeneratedRegex(@"^(?<stem>[A-Za-z0-9]+-.+?)(?<rest>(_\d{1,2})?(-part\d+)?)$", RegexOptions.CultureInvariant)]
    private static partial Regex LinkName();

    /// <summary>
    /// A <c>t10.</c> wwid wherever it sits in a string. Its fields are space-padded, so it runs
    /// to whatever cannot be part of one in the places vigil quotes it: a quote, a parenthesis,
    /// a colon or the end of a line.
    /// </summary>
    [GeneratedRegex(@"t10\.[^()':\r\n]*[^()':\s]", RegexOptions.CultureInvariant)]
    private static partial Regex T10Name();

    /// <summary>
    /// A by-id name quoted in free text: one of the buses whose links udev names
    /// <c>MODEL_SERIAL</c>, at the start of a word or a path's last part.
    /// </summary>
    [GeneratedRegex(@"(?<=^|[\s'(/])(?:ata|nvme|scsi|usb|mmc|virtio|ieee1394|memstick)-[^\s'()]+", RegexOptions.CultureInvariant)]
    private static partial Regex ByIdInText();

    /// <summary>How many serials <see cref="Mask(Snapshot, HashSet{string})"/> remembers: far more disks than a host has.</summary>
    public const int MaxRemembered = 256;

    /// <summary>The tail of <paramref name="serial"/>. Masking twice changes nothing.</summary>
    public static string? Mask(string? serial)
    {
        if (serial is null)
        {
            return null;
        }

        var trimmed = serial.Trim();
        if (trimmed.StartsWith(Redaction.Marker, StringComparison.Ordinal))
        {
            return trimmed;
        }

        if (trimmed.StartsWith(LegacyElided))
        {
            // Already a tail: cutting it again would leave nothing to tell the disks apart by.
            return $"{Redaction.Marker}{trimmed.TrimStart(LegacyElided)}";
        }

        return trimmed.Length > Shown ? $"{Redaction.Marker}{trimmed[^Shown..]}" : Redaction.Marker;
    }

    /// <summary>
    /// A vdev's name or path with the serial in it masked. <paramref name="knownSerials"/> are
    /// cut out wherever they appear; the shape of a by-id name covers a disk SMART could not
    /// name (asleep, or no smartctl), which is exactly when nothing else would.
    /// </summary>
    public static string MaskLink(string link, IReadOnlyCollection<string> knownSerials)
    {
        ArgumentNullException.ThrowIfNull(link);
        ArgumentNullException.ThrowIfNull(knownSerials);

        foreach (var serial in knownSerials)
        {
            // udev writes a serial's spaces as underscores.
            link = link.Replace(serial, Mask(serial), StringComparison.Ordinal)
                .Replace(serial.Replace(' ', '_'), Mask(serial), StringComparison.Ordinal);
        }

        // The name alone: a start offset would not move what the pattern's ^ means.
        var nameStart = link.LastIndexOf('/') + 1;
        var name = link[nameStart..];
        var match = LinkName().Match(name);
        if (name.Contains(Redaction.Marker, StringComparison.Ordinal) || !match.Success)
        {
            return link;
        }

        // udev writes a space as an underscore in the model and the serial alike, so where one
        // ends and the other begins cannot be read off the name: a serial with a space in it
        // would leave its first words showing after the last underscore. Everything after the
        // first is cut instead, the model's later words with it; a known serial, cut out above,
        // keeps them.
        var stem = match.Groups["stem"].Value;
        var serialStart = stem.IndexOf('_', StringComparison.Ordinal) + 1;
        return serialStart == 0 ? link : $"{link[..nameStart]}{stem[..serialStart]}{Mask(stem[serialStart..])}{match.Groups["rest"].Value}";
    }

    /// <summary>
    /// <paramref name="text"/> with every disk name in it masked: a <c>t10.</c> wwid, and the
    /// serial in a by-id name. For what vigil wrote itself (a drive's name, a series id, an
    /// event), never for anything a person typed. Masking twice changes nothing.
    /// </summary>
    public static string MaskText(string text)
    {
        ArgumentNullException.ThrowIfNull(text);

        text = T10Name().Replace(text, t10 => $"t10.{Mask(t10.Value["t10.".Length..])}");
        return ByIdInText().Replace(text, link =>
        {
            // The sentence's own punctuation is not part of the name.
            var name = link.Value.TrimEnd('.', ',', ';', ':');
            return $"{MaskLink(name, [])}{link.Value[name.Length..]}";
        });
    }

    /// <summary>
    /// <paramref name="snapshot"/> with every serial in it masked: each drive's, the one in a
    /// vdev's by-id name, and the one in a <c>t10.</c> disk name wherever that name is used.
    /// </summary>
    /// <param name="remembered">
    /// The serials SMART has reported before, added to here. A sleeping disk reports none, and
    /// without them its vdev's name would lose its model words while it slept and get them back
    /// when it woke. Holds at most <see cref="MaxRemembered"/>.
    /// </param>
    public static Snapshot Mask(Snapshot snapshot, HashSet<string> remembered)
    {
        ArgumentNullException.ThrowIfNull(snapshot);
        ArgumentNullException.ThrowIfNull(remembered);

        // Anything shorter than what is shown would match by accident, and is not a secret.
        foreach (var serial in snapshot.DriveHealth.Select(drive => drive.SerialNumber?.Trim()).OfType<string>())
        {
            if (remembered.Count < MaxRemembered && serial.Length > Shown && !serial.StartsWith(Redaction.Marker, StringComparison.Ordinal))
            {
                remembered.Add(serial);
            }
        }

        string[] known = [.. remembered];
        return snapshot with
        {
            Sensors = [.. snapshot.Sensors.Select(sensor => sensor with { Id = MaskText(sensor.Id), Label = MaskText(sensor.Label) })],
            DriveHealth = [.. snapshot.DriveHealth.Select(drive => drive with { DeviceName = MaskText(drive.DeviceName), SerialNumber = Mask(drive.SerialNumber) })],
            Zfs = snapshot.Zfs is { } zfs
                ? zfs with { Pools = [.. zfs.Pools.Select(pool => pool with { Vdevs = [.. pool.Vdevs.Select(vdev => Mask(vdev, known))] })] }
                : null,
            Host = snapshot.Host is { } host
                ? host with { Disks = [.. host.Disks.Select(disk => disk with { DeviceName = MaskText(disk.DeviceName) })] }
                : null,
        };
    }

    private static VdevStatus Mask(VdevStatus vdev, string[] known) => vdev with
    {
        Name = MaskLink(vdev.Name, known),
        Path = vdev.Path is { } path ? MaskLink(path, known) : null,
        DeviceName = vdev.DeviceName is { } deviceName ? MaskText(deviceName) : null,
    };
}
