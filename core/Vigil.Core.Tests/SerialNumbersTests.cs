using Vigil.Core.Protocol;
using Xunit;

namespace Vigil.Core.Tests;

public sealed class SerialNumbersTests
{
    [Theory]
    [InlineData("ZL2ABCDE", "[REDACTED]BCDE")]
    [InlineData("  WD-WCC4N1234567 ", "[REDACTED]4567")]
    // Too short to show a tail without showing all of it.
    [InlineData("AB12", "[REDACTED]")]
    [InlineData("", "[REDACTED]")]
    public void KeepsOnlyTheTail(string serial, string expected)
    {
        Assert.Equal(expected, SerialNumbers.Mask(serial));
    }

    [Fact]
    public void MaskingTwiceChangesNothingAndNoSerialStaysNone()
    {
        // The database comes to hold masked serials, and they are masked again on the way out.
        Assert.Equal("[REDACTED]BCDE", SerialNumbers.Mask(SerialNumbers.Mask("ZL2ABCDE")));
        Assert.Equal("[REDACTED]", SerialNumbers.Mask("[REDACTED]"));
        Assert.Null(SerialNumbers.Mask((string?)null));
    }

    [Theory]
    [InlineData("…BCDE", "[REDACTED]BCDE")]
    [InlineData("…", "[REDACTED]")]
    public void ASerialTheDatabaseHoldsFromTheEllipsisReleasesReadsAsRedacted(string stored, string expected)
    {
        Assert.Equal(expected, SerialNumbers.Mask(stored));
    }

    [Theory]
    // rpool's and scratch's shape: the serial is the end of the by-id name. Where the model ends
    // cannot be told, so its words after the first go with the serial.
    [InlineData("ata-Samsung_SSD_870_EVO_500GB_S6PXNX0T123456T-part3", "ata-Samsung_[REDACTED]456T-part3")]
    [InlineData("/dev/disk/by-id/ata-ST4000DM004-2CV104_ZFN0ABCD-part1", "/dev/disk/by-id/ata-ST4000DM004-2CV104_[REDACTED]ABCD-part1")]
    [InlineData("ata-ST4000DM004-2CV104_ZFN0ABCD", "ata-ST4000DM004-2CV104_[REDACTED]ABCD")]
    [InlineData("scsi-SATA_ST4000VN008-2DR1_ZA1B2C3D", "scsi-SATA_[REDACTED]2C3D")]
    // udev writes a serial's space as an underscore: "2EK 7K7GH" must not leave "2EK_" showing.
    [InlineData("ata-HGST_HUH_2EK_7K7GH", "ata-HGST_[REDACTED]K7GH")]
    // An NVMe link may end in its namespace, which is not the serial.
    [InlineData("nvme-Samsung_SSD_980_PRO_1TB_S5GXNF0R123456_1-part2", "nvme-Samsung_[REDACTED]3456_1-part2")]
    // No serial in these: a WWN is the page's own name for a disk, and the rest are not disks.
    [InlineData("wwn-0x5000c500e5f60718-part1", "wwn-0x5000c500e5f60718-part1")]
    [InlineData("/dev/disk/by-id/nvme-eui.0025385b11b2c3d4-part1", "/dev/disk/by-id/nvme-eui.0025385b11b2c3d4-part1")]
    [InlineData("raidz2-0", "raidz2-0")]
    [InlineData("mirror-0", "mirror-0")]
    [InlineData("sda1", "sda1")]
    public void AByIdNameLosesTheSerialInItEvenWhenSmartNeverNamedTheDisk(string link, string expected)
    {
        Assert.Equal(expected, SerialNumbers.MaskLink(link, []));
        Assert.Equal(expected, SerialNumbers.MaskLink(expected, []));
    }

    [Fact]
    public void AKnownSerialIsCutOutOfALinkWhateverItsShape()
    {
        // Not the shape of an ata link, so only knowing the serial finds it.
        Assert.Equal("usb-WD_Elements_25A2_[REDACTED]X999-0:0", SerialNumbers.MaskLink("usb-WD_Elements_25A2_WX11AB2CX999-0:0", ["WX11AB2CX999"]));

        // udev writes the space in a serial as an underscore, which would otherwise split it.
        Assert.Equal("ata-HGST_HUH_[REDACTED]K7GH", SerialNumbers.MaskLink("ata-HGST_HUH_2EK_7K7GH", ["2EK 7K7GH"]));
    }

    [Fact]
    public void ASnapshotsVdevsLoseTheSerialsTheirNamesAndPathsCarry()
    {
        var onSerialLink = PoolSamples.Disk("ata-ST4000DM004-2CV104_ZFN0ABCD", "1") with { Path = "/dev/disk/by-id/ata-ST4000DM004-2CV104_ZFN0ABCD-part1" };
        var snapshot = new Snapshot
        {
            TimestampUtc = PoolSamples.AsOf,
            Sensors = [],
            Fans = [],
            DriveHealth = [],
            Zfs = PoolSamples.Zfs(PoolSamples.Pool(vdevs: [onSerialLink, PoolSamples.Disk("0x5000c500e5f60718", "2")])),
            ControlLoopHealthy = true,
        };

        var vdevs = Assert.Single(SerialNumbers.Mask(snapshot, []).Zfs!.Pools).Vdevs;

        Assert.Equal("ata-ST4000DM004-2CV104_[REDACTED]ABCD", vdevs[0].Name);
        Assert.Equal("/dev/disk/by-id/ata-ST4000DM004-2CV104_[REDACTED]ABCD-part1", vdevs[0].Path);
        Assert.Equal("0x5000c500e5f60718", vdevs[1].Name);
        Assert.Equal("/dev/disk/by-id/wwn-0x5000c500e5f60718-part1", vdevs[1].Path);
    }

    /// <summary>A SATA disk with no WWN, as sysfs spells its wwid: vendor, model and serial, space-padded.</summary>
    private const string T10 = "t10.ATA     WDC WD40EFRX-68N32N0                    WD-WCC7K1234567";

    private static Snapshot Named(string deviceName, string? serial, IReadOnlyList<VdevStatus> vdevs) => new()
    {
        TimestampUtc = PoolSamples.AsOf,
        Sensors =
        [
            new SensorReading
            {
                Id = $"drive:{deviceName}",
                Category = SensorCategory.Drive,
                Label = deviceName,
                CelsiusOrNull = 30,
                SourcePath = "/sys/class/hwmon/hwmon3/temp1_input",
                IsAvailable = true,
            },
        ],
        Fans = [],
        DriveHealth =
        [
            new DriveHealth
            {
                DeviceName = deviceName,
                Passed = serial is null ? null : true,
                ReallocatedSectorCount = null,
                PendingSectorCount = null,
                PowerOnHours = null,
                SerialNumber = serial,
                SourcePath = "/dev/sda",
                IsAvailable = serial is not null,
                AsOf = PoolSamples.AsOf,
            },
        ],
        Zfs = PoolSamples.Zfs(PoolSamples.Pool(vdevs: vdevs)),
        Host = new HostStatus
        {
            AsOf = PoolSamples.AsOf,
            UptimeSeconds = null,
            Memory = null,
            Cpu = null,
            Load = null,
            Pressure = null,
            Disks = [new DiskCounters { DeviceName = deviceName, Port = null, ReadBytes = 0, WrittenBytes = 0, BusyMillis = 0 }],
            Interfaces = [],
        },
        ControlLoopHealthy = true,
    };

    [Fact]
    public void ADiskNamedByItsT10WwidIsMaskedEverywhereItIsNamedAndTheSameWayEachTime()
    {
        var vdev = PoolSamples.Disk("ata-WDC_WD40EFRX-68N32N0_WD-WCC7K1234567", "1") with { DeviceName = T10 };

        var awake = SerialNumbers.Mask(Named(T10, "WD-WCC7K1234567", [vdev]), []);
        var asleep = SerialNumbers.Mask(Named(T10, null, [vdev]), []);

        const string Masked = "t10.[REDACTED]4567";
        foreach (var snapshot in new[] { awake, asleep })
        {
            Assert.Equal($"drive:{Masked}", Assert.Single(snapshot.Sensors).Id);
            Assert.Equal(Masked, Assert.Single(snapshot.Sensors).Label);
            Assert.Equal(Masked, Assert.Single(snapshot.DriveHealth).DeviceName);
            Assert.Equal(Masked, Assert.Single(snapshot.Host!.Disks).DeviceName);
            Assert.Equal(Masked, Assert.Single(Assert.Single(snapshot.Zfs!.Pools).Vdevs).DeviceName);
        }
    }

    [Fact]
    public void ASleepingDisksVdevIsNamedAsItWasAwakeOnceSmartHasReportedItsSerial()
    {
        var vdev = PoolSamples.Disk("ata-WDC_WD40EFRX-68N32N0_WD-WCC7K1234567", "1");
        var remembered = new HashSet<string>();

        var awake = SerialNumbers.Mask(Named("naa.1", "WD-WCC7K1234567", [vdev]), remembered);
        var asleep = SerialNumbers.Mask(Named("naa.1", null, [vdev]), remembered);

        Assert.Equal("ata-WDC_WD40EFRX-68N32N0_[REDACTED]4567", Assert.Single(Assert.Single(awake.Zfs!.Pools).Vdevs).Name);
        Assert.Equal("ata-WDC_WD40EFRX-68N32N0_[REDACTED]4567", Assert.Single(Assert.Single(asleep.Zfs!.Pools).Vdevs).Name);
    }

    [Fact]
    public void NoMoreSerialsAreRememberedThanTheCap()
    {
        var remembered = new HashSet<string>();
        for (var disk = 0; disk < SerialNumbers.MaxRemembered + 10; disk++)
        {
            SerialNumbers.Mask(Named("naa.1", $"SERIAL{disk:D4}", []), remembered);
        }

        Assert.Equal(SerialNumbers.MaxRemembered, remembered.Count);
    }

    [Theory]
    // What older releases recorded, before vdev and drive names were masked.
    [InlineData(
        "ata-WDC_WD40EFRX-68N32N0_WD-WCC7K1234567 (bay 3) in pool tank is FAULTED.",
        "ata-WDC_[REDACTED]4567 (bay 3) in pool tank is FAULTED.")]
    [InlineData(
        "/dev/disk/by-id/ata-ST4000DM004-2CV104_ZFN0ABCD-part1 in pool tank has new errors: 2 read.",
        "/dev/disk/by-id/ata-ST4000DM004-2CV104_[REDACTED]ABCD-part1 in pool tank has new errors: 2 read.")]
    [InlineData("Sensor 'x' quotes ata-ST4000DM004-2CV104_ZFN0ABCD.", "Sensor 'x' quotes ata-ST4000DM004-2CV104_[REDACTED]ABCD.")]
    [InlineData(
        "Drive " + T10 + " (/dev/sda): reallocated sector count grew from 0 to 8.",
        "Drive t10.[REDACTED]4567 (/dev/sda): reallocated sector count grew from 0 to 8.")]
    [InlineData("drive-pending:" + T10, "drive-pending:t10.[REDACTED]4567")]
    [InlineData("Sensor 'drive:" + T10 + "' (" + T10 + ") is unreadable.", "Sensor 'drive:t10.[REDACTED]4567' (t10.[REDACTED]4567) is unreadable.")]
    // Nothing else is touched: a port, a WWN, a pool.
    [InlineData("drive:pci-0000:01:00.1-ata-3", "drive:pci-0000:01:00.1-ata-3")]
    [InlineData("drive-pending:naa.5000c500a1b2c3d4", "drive-pending:naa.5000c500a1b2c3d4")]
    [InlineData("Pool tank is 85 % full (past 80 % ZFS slows down).", "Pool tank is 85 % full (past 80 % ZFS slows down).")]
    public void TextVigilWroteLosesTheSerialsInTheDiskNamesItQuotes(string text, string expected)
    {
        Assert.Equal(expected, SerialNumbers.MaskText(text));
        Assert.Equal(expected, SerialNumbers.MaskText(expected));
    }
}
