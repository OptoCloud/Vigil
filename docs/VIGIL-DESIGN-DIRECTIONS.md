# Vigil / Seven visual directions

[Compare all seven on Optocloud](optocloud-n5.html) · [Open the N5 viewer](optocloud-n5.html#n5) · [Captured hardware](OPTOCLOUD-DESIGN.md)

## Decision to make

What should occupy the first half of the screen when you open Vigil? A temperature trace gives context for a spike. One large reading gives a quick answer at a distance. A list makes it easy to find the odd drive. A layout of bays makes it easy to locate that drive. These lead to different designs even with the same palette.

The explorer uses the same Optocloud capture for every direction. Select a scenario, then switch designs while keeping the current page, camera, tray and status. Use View scenario to open the affected page from the dashboard. The snapshot, one-hour temperature traces and seven-day CPU series are from the production dashboard on 17 December 2026. Simulations change displayed conditions locally. Historical samples remain as recorded. The [full specification](VIGIL-DESIGN.md) describes intended interactions beyond the prototype.

## Shared N5 status view

The model follows the proportions of the [Jonsbo N5 Black](https://www.jonsbo.com/en/products/N5Black.html) and its two front drive groups. Use the grille button to switch between the wood front and exposed bays. Drag or use arrow keys to rotate. Select Front for the most legible temperatures. Zoom with plus and minus. Choose a tray to read its slot, pool and SMART status, then follow Disk details. The two rpool SSDs are separate from the front cages.

Orion's storage inventory confirms top-to-bottom numbering for the four horizontal trays and left-to-right numbering for the eight upright trays. Reverse either group in the slot-order disclosure. Verify labels before servicing a drive. Cooling is a telemetry overlay. Explode lifts the roof and upper side panels together. Inside hides the shell and lets you select components. Mounting geometry is illustrative.

Instrument panel pairs the chassis with measured history. Swiss gives the lead number priority. Nordic presents a short summary. Braun puts the meter bank first. Midnight groups load and power beside the case. Terminal gives the ledger priority. Blueprint carries the model into drive, pool and cooling views. These are design proposals sharing a read-only data model.

| Direction | First thing you see | Especially suited to | Main compromise |
| --- | --- | --- | --- |
| 01 Instrument panel | Trace beside live values | Investigating thermal changes | Needs width for the legend |
| 02 Swiss industrial | One large figure | Wall display or glance from a distance | Secondary problems can disappear below the fold |
| 03 Nordic minimal | Plain-language status | Short checks on a personal device | Less simultaneous comparison |
| 04 Braun inspired | Numeric display and meter bank | Monitoring fans, batteries and load | Meters need meaningful scales |
| 05 Midnight | Small groups of related values | Touch and mobile use | Cards can separate facts that belong together |
| 06 Terminal refined | Dense, aligned records | Many drives or frequent incident review | Smaller hierarchy takes more effort to scan casually |
| 07 Blueprint | Labelled equipment groups | Mapping a fault to its location | Hardware relationships must be known |

## 01 / Instrument panel

**Design thesis.** The graph and the latest reading should be readable together. A rise to 53 °C looks different after an hour at 35 °C than after an hour at 52 °C.

Graphite #0C1115, raised charcoal #131B21, ice #73DDF2. Geist Sans for names, Geist Mono for values. Use horizontal navigation, a 12-column canvas, an 8-column plot and a 4-column register. Place the shared time control directly above the plot. Keep the legend in the same order as the lines across pages.

**Interaction.** Inspection reveals a dated sample underneath the plot. The right column keeps the latest readings and their age. On phones move the register above the plot in two columns. When history fails keep those values in place.

**Risk to test.** Ask someone to inspect yesterday while reporting the current temperature. If they quote the cursor value, separate the two time scopes more clearly.

## 02 / Swiss industrial

**Design thesis.** Make the dominant fact legible from a few metres away. Use large numbers, hard alignment and deliberate empty space.

White #FFFFFF, ink #121212 and cobalt #164CCC. Use a heavy grotesque with tabular figures, 72–112 px on desktop and 44–60 px on phones. Set a numbered index down the left, then a strong horizontal rule. Split the body 7/5. No elevated cards. Use a hairline between rows and a small chart under the headline.

**Interaction.** Each destination has a stable lead metric. An active exception can take its place only with an explicit new label. Keep the displaced metric in the supporting rows. On a phone turn the index into a compact contents control. A long text verdict switches to the heading scale.

**Risk to test.** Show two simultaneous problems. Both must appear above the fold even if the hero figure needs to shrink.

## 03 / Nordic minimal

**Design thesis.** Give a household member a useful answer without making them interpret a chart first.

Warm paper #F9F7EC, pine #203C32 and muted green #27705A. Use a 32–40 px serif for the summary, 15–16 px humanist sans for details, tabular numbers and a 32 px vertical rhythm. Keep the reading column narrow. Use a single fine trace and ruled lists. Group navigation into hardware and history in a compact menu.

**Interaction.** Generate the sentence from known conditions using deterministic templates. “Six fans are reporting” is safe when only a count is known. Reserve “All six fans are responding” for confirmed readings. On mobile put exceptions first and move diagnostic counters below a disclosure.

**Risk to test.** Remove one source during an otherwise normal check. The introduction must acknowledge the missing evidence.

## 04 / Braun inspired

**Design thesis.** Make the relationship between a reading, its scale and its label as clear as on a physical instrument.

Put a charcoal #292A26 display inside a warm grey #D7D6D0 surround. Use orange #FF914E for the active measurement inside the display. Use restrained 6 px corners, solid condensed labels and monospaced figures. A horizontal bank of segmented meters lives beside the numeric display. Navigation resembles labelled tabs above the enclosure.

**Interaction.** Use segments only for bounded values such as duty, load, charge and pool fill. Show the actual percentage alongside. Unbounded RPM uses digits and a trace. Missing data removes the fill and adds a reason. On phones stack the display above the meter bank. Avoid knobs, switches and handles on a read-only system.

**Risk to test.** Ask a new reader what they can operate. If anyone tries to drag a meter, remove the visual affordance.

## 05 / Midnight

**Design thesis.** Make groups easy to scan with a thumb, especially on a small display at night.

Indigo #101533, blue #283875 and lavender #BBADFF. Use a subtle wash behind the strongest group, 14 px corners, restrained borders and medium-weight sans numerals. Use a compact leading summary and a 2 × 2 matrix of related readings. Desktop can add a left navigation rail. On mobile expose Dashboard, Drives, Cooling and More in bottom navigation with safe-area spacing.

**Interaction.** Give each navigable group one clear destination. Static readings have no chevron. Keep the severity and affected device together within the same tile. A global warning spans the full width above all tiles. Collapse to single-column rows when units or translated text wrap.

**Risk to test.** Read charge, load and shutdown margin in one glance. If they feel disconnected, combine them into one larger power group.

## 06 / Terminal refined

**Design thesis.** Maximize the number of comparable records visible while preserving exact values and labels.

Near-black #141614, pale #D4E4CD, lime #B3EB88. Use a 13–14 px monospace, 32 px desktop rows and a 44 px touch target for interactive rows. Align numeric columns by unit. Use muted separators, a text navigation strip and a compact trend below or alongside the records. Let messages wrap in a wider proportional face if necessary.

**Interaction.** Preserve row focus during live updates, keep identifiers pinned and show full timestamps on demand. On phones use a two-line record with named details. Keep ordinary links, accessible tables and focus outlines. No command entry is implied.

**Risk to test.** Find a drive with pending sectors in a 24-drive list while values change. Check row stability and the contrast of warning labels.

## 07 / Blueprint

**Design thesis.** Show where a reading belongs, particularly when a disk, port and pool have different identities.

Marine #0C3252, white #F0F7FF and drafting cyan #94E7FF. Use a restrained 18 px grid behind open space, 1 px outlines and mono figure labels. Put the selected group's detail beside an annotated equipment map. Use a sheet index for navigation. Remove grid lines behind text and traces.

**Interaction.** Selecting a known bay highlights its occupant and matching detail. Selecting a disk tracks its WWN through a move. Use outlines for logical groups and connectors only for confirmed relationships. Without configured positions, draw a labelled port list. On phones replace the schematic with nested groups and retain selection.

**Risk to test.** Swap two drives and remove a third. The view must distinguish the empty bay, the historical occupant and the current drive without assuming chassis geometry.

## Page-by-page compositions

Read across each row to compare the same task. Each entry identifies the main visual device. All secondary records and chart alternatives remain reachable.

| Page | 01 Instrument | 02 Swiss | 03 Nordic | 04 Braun |
| --- | --- | --- | --- | --- |
| Dashboard | Thermal trace and current register | Oversized CPU temperature, numbered subsystem list | Host sentence, trend, exceptions | Temperature display and load meters |
| Drives | Temperature rows with sparklines | Largest temperature and ranked WWNs | Grouped health list by cage | Repeated slot displays with named indicators |
| Drive detail | Health and membership beside temperature | WWN heading and largest abnormal count | Health summary followed by dated changes | Temperature display beside SMART counters |
| Storage | Fill trace with vdev breakdown | Allocation percentage over a ruled device table | Pool summary, scrub note and device list | Segmented capacity and scan meters |
| Cooling | Matched duty and RPM traces | Selected fan RPM and adjacent duty list | Fan response summary with fault first | Tachometer digits paired with PWM segments |
| System | Synchronized pressure, CPU and memory plots | Memory percentage and numbered resource bands | Resource summary and one plot per topic | Memory and busy meters with load readout |
| Power | Runtime, thresholds and voltage history | Estimated runtime dominates during outage | Supply sentence with shutdown conditions | Charge and load bank beside runtime |
| Insights | Scatter, heatmap and forecast grid | Daily rate with large milestone dates | One finding and supporting evidence per section | Bounded fill scales with dated forecast labels |
| Events | Severity ledger with aligned ages | Oversized time and numbered chronology | Day headings with narrative entries | Annunciator list with timestamp and status word |

| Page | 05 Midnight | 06 Terminal | 07 Blueprint |
| --- | --- | --- | --- |
| Dashboard | Thermal lead with four subsystem tiles | One live line per subsystem | Host diagram with labelled sensor groups |
| Drives | Two-column disk tiles and expandable counters | Dense WWN, bay, SMART and ZFS columns | Cage and slot map linked to occupants |
| Drive detail | Health, pool and activity groups | Fixed identifiers over SMART change ledger | Disk, bay and pool membership sheet |
| Storage | Pool groups with nested devices | Indented vdev tree and error columns | Pool to parent to device diagram |
| Cooling | Channel tiles combining duty and speed | Fan, mode, duty, RPM and state in one line | Fan groups and measured channels |
| System | Resource groups with in-card trends | Counter rows with aligned rate traces | CPU, memory and network blocks |
| Power | Supply group above runtime and guard | UPS flags and variable-value list | Supply, UPS and monitored load diagram |
| Insights | Stacked findings with full-width heatmap | Forecast table and source coverage rows | Annotated time strips and correlation plots |
| Events | Severity and time above each message | Newest-first timestamped event log | Source-grouped timeline with chronological alternative |

## Situations and transitions

| Condition | Always communicate | Layout response |
| --- | --- | --- |
| Opening or waiting | Which source is pending | Keep the layout stable. Use empty digits, labelled placeholders or an unfilled diagram |
| Stream or daemon lost | Failed link and age of retained data | Replace status in place. End traces at the last sample. Date any retained estimate |
| Stale snapshot | Last trustworthy timestamp | Change current labels to Last known and keep the age visible |
| Control fault | Affected fan or loop, reported state | Elevate the message before charts. Keep the failing row identifiable |
| Multiple alerts | Worst severity and all critical conditions | Expand vertically. Never rotate through alerts |
| History failed | Which request failed | Keep live readings. Substitute a local retry for the chart |
| Empty history | No samples for this interval | Offer another interval. Leave the axis free of invented data |
| Earlier window | Exact historical scope and current scope | Visually partition current values from historical plots |
| Recovery | What resumed and what remains wrong | Clear only resolved conditions, leave an event record where available |
| Disabled or unsupported source | Configuration status when known | Omit optional summaries. Keep an explanation at the destination |
| Public identifiers | Which portions are withheld | Maintain the same redaction in every visual form |

**Exception placement by direction.** Instrument uses a leading rule and affected register row. Swiss allocates the headline to the problem. Nordic replaces the opening sentence. Braun names the fault in the display and marks the corresponding channel. Midnight adds a full-width tile. Terminal pins a status line above the affected records. Blueprint marks the component and repeats the message in the key. Use an icon and text in all seven.

## How to choose

1. Compare Dashboard in Captured readings at phone and laptop widths. Decide which first impression feels most like Vigil.
2. Compare Drives and Cooling with Pending sectors and Fan stalled. Check how quickly you can name the component and the reason.
3. Switch Power to Stream lost. Check whether the runtime could be mistaken for a live promise.
4. Compare Insights and Events. Make sure the chosen design can handle history and long text as comfortably as a single number.

My starting shortlist is **Instrument panel** for investigation, **Swiss industrial** for distance reading and **Blueprint** for hardware identity. If mixing elements, keep one shell and typography system. A practical combination is the instrument shell, Blueprint’s bay view and Terminal’s event ledger. The choice remains open.
