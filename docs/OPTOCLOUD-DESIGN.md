# Vigil for Optocloud

[Seven designs with N5 status](optocloud-n5.html) · [N5 viewer](optocloud-n5.html#n5) · [Production dashboard](https://status.optocloud.no/)

## Starting point

Preserve the production dashboard's familiar order, lowercase wordmark, horizontal destinations, light and dark themes and six thermal traces. Give the hardware actual locations. The upper screen answers “What changed?” and the lower screen answers “Where is it?” The captured state is from 17 December 2026 at 20:22 UTC. The study runs offline. Each scenario resets to this capture before applying its own changes.

## Layout decisions

Use neutral grey surfaces, one-pixel separators, quiet labels and tabular figures. Keep temperature series colours stable. Use status words alongside colour. On wide screens place six equal temperature panels above three summaries. Pair the drive locations with fan speeds and events. On phones wrap temperatures into pairs and stack the groups. A slot number is its configured position in the list. The arrangement on screen makes no claim about the physical orientation of the enclosure.

| View | What this host needs |
| --- | --- |
| Dashboard | Six temperature summaries from 19 sensors, including the hotter of two DIMMs and the hottest reporting disk. Keep the load, pools and APC summary directly underneath. |
| Drives | Eight SAS positions, four SATA positions and two other ports. Switch between locations and individual drives. The fourth SATA position is empty in the capture. |
| Drive detail | Open any occupied slot. Separate SMART pass, latest self-test and sector counts. The scratch disk passed both checks and reported 1,048 reallocated sectors. The captured alert list was empty. |
| Storage | void uses eight RAIDZ2 members and two available spares. scratch occupies 4-bay slot 1. rpool mirrors ATA 1 and 2. Keep raw allocation distinct from health. |
| Cooling | Preserve independent front and rear CPU cooler readings, both intakes, LSI cooling and the drive cage. Compare duty with RPM. A missing tachometer reading alone cannot establish a stall. |
| System | Show 32 logical CPUs, memory use, ARC, cache and I/O pressure. Avoid adding overlapping memory figures together. |
| Power | Show the APC Smart-UPS 1000, estimated runtime, 30% or 10-minute trigger, 84-second host shutdown allowance and monitor coverage. |
| Insights | Compare seven UTC dates using captured CPU readings. Missing cells have no measured value. The final date is partial. |
| Events | Preserve chronology. The sample includes the December 8 power interruption and restoration ten seconds later. |

## Scenario review

Use the selector to enter a scenario. It opens the affected view. Follow the page navigation to inspect the same condition elsewhere. Captured state clears the simulation. No selector writes to the host.

1. **Trust.** Compare startup, missing snapshot, stream or daemon loss, stale telemetry, loop failure, concurrent alerts and recovery. Last-known data must remain visibly dated.
2. **History.** Compare unavailable history, no samples, a past interval, sparse coverage and gaps. Temperature plots use captured samples even when an incident changes the displayed current value. No historical outage is fabricated in those plots.
3. **Disks.** Compare missing temperature, vacant bay, swapped spares, missing SMART, failed checks, pending sectors and a removed disk. Follow an occupant after swapping the spares.
4. **Storage.** Review degraded state, scrub, resilver, permanent errors, missing spare, missing polls and unavailable or empty pool lists.
5. **Cooling and system.** Review stalled, unreadable, uncontrolled and missing channels, a hotter or unavailable HBA, load reporting loss, reboot and I/O pressure.
6. **Power.** Review mains loss through low battery and forced shutdown, missing guard, failed read, bypass, overload, replacement, charging, overtemperature, output off, insufficient reserve, disabled monitoring, unknown flags and power loss combined with stream failure.
7. **Events.** Compare empty log, no matches, failed older-page request and recovery.

These are selected screen states for visual review. The study omits full histories, exports, all-source analytics and live incident playback. The real dashboard remains unchanged.
