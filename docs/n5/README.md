# N5 status model

[Interactive study](../optocloud-n5.html#n5) · [GLB](../jonsbo-n5.glb) · [Manufacturer references](https://www.jonsbo.com/en/products/N5Black.html)

The mesh is an original visual reconstruction. It uses millimetres internally and metres in glTF. The front faces +Z. The case proportions follow the nominal 355 × 403 × 350 mm envelope. Hardware details are approximate. This asset is unsuitable for fabrication or clearance checks.

The GLB has all twelve drive assemblies and the removable grille. The viewer builds the same geometry directly, hides unoccupied slots, colours the indicators and exposes the selected drive. The UI, tray order and simulated faults live in template.html. The WebGL renderer uses a single canvas and reuses the mesh across navigation. The HTML has no runtime network dependencies.

The [N5 installation manual](https://www.jonsbo.com/Upfiles/down/N5%20Installation%20Manual.pdf), printed pages 5 and 13, shows six screws and a single wraparound cover. Explode withdraws those screws before raising the shell. Inside hides it for inspection. Orion's hardware inventory and storage notes establish the component families, bay order and cooling zones. Card geometry, heatsinks, PSU depth, fan dimensions and mounting points are approximations. The viewer represents the captured 5950X configuration.

## Hardware references

The viewer and GLB use Orion's three-fan Gigabyte GeForce RTX 3060 [Gaming OC](https://www.gigabyte.com/eu/Graphics-Card/GV-N3060GAMING-OC-12GD-rev-10/sp). The Noctua fans use the classic beige and brown finish. The Corsair PSU is a generic ATX representation. Select GPU, PSU or Rear I/O to inspect each part separately.

Reference photos are stored separately from the model. The board is the [ASRock B550 Pro4](https://www.asrock.com/mb/AMD/B550%20Pro4/index.asp).

- [b550-pro4-io.png](references/b550-pro4-io.png) · [Image source](https://www.motherboarddb.com/media/images/Asrock/B550%20Pro4/B550_Pro4-4.png)
- [gaming-oc.jpg](references/gaming-oc.jpg) · [Image source](https://c1.neweggimages.com/ProductImage/14-932-433-01.jpg)

## Build

To rebuild both assets from this directory with Node.js, run the following commands.

```sh
npm install --no-save --package-lock=false three@0.180.0 esbuild@0.25.12
node build.mjs
```

The generator overwrites the two linked artifacts. Edit the template and modules here before rebuilding. The generated viewer includes the Three.js license.

In the standalone viewer, choose **Inside** and select a component to see its temperature. Select it again to dismiss the label. In **Bays**, only the selected tray gets a label. **Locate** points to a flagged tray. **Preview swap** rehearses a replacement using the captured WWN suffix and a simulated replacement ID. It cannot verify physical slot mapping, authorize removal, or change the host.

The viewer and GLB play at 1× captured RPM. GPU (1,050 RPM) and PSU (800 RPM) speeds are illustrative. Frame sampling can make fast blades appear slower or reversed. Missing tachometer readings and zero RPM stop the corresponding rotors. The exported GLB includes a looping fan animation independent of viewer scenarios.

## Reviewing the two Orion layouts

Open the [Summary](../optocloud-n5.html) or [Hardware](../optocloud-n5.html#hardware) study. Switch layouts on Overview or in the design selector beneath any page. Both use the same 17 December capture. Use the scenario selector to explore failure states. For an individual page, use a fragment such as `#cooling` or `#hardware/storage`.

| Area | Design decision |
| --- | --- |
| Overview | Summary keeps six temperatures above four host figures. Hardware pairs the chassis with a sensor or fan list and uses a side rail on wide screens. |
| Drives and Storage | Sort the drive table, switch to bay order or open a disk from a pool. SMART and ZFS are separate verdicts. |
| Cooling | Select a sensor to isolate it. Narrow the chart to 15 or 30 minutes. Duty, speed and channel faults share one row per fan. |
| System | Uptime, CPU, memory and load come first. Six historical charts show CPU, load, memory, network and pressure. |
| Power and Insights | Battery and output charts use recorded UPS readings. Workload, cooling, capacity changes and sample coverage use the seven or thirty day captures. |
| Events | Filter the three captured records by severity. Some scenarios add labelled simulation records. |
| 3D | The inspection panel follows the selected part or tray. The model, camera, controls and inventory stay separate. |

### Continuing the model

The generator uses Three.js, GLTFExporter and esbuild. Keep the reference images in `references/`. Edit geometry, materials, component names, rotor pivots and fan mapping in `model.mjs`. The WebGL camera, tray picking, projected marker, animation and shell movement live in `renderer.mjs`. The standalone GLB and its one-minute fan loop come from `export.mjs`. The viewer uses procedural geometry directly and can be rebuilt independently of the deployed Svelte app.

The page shell, scenario fixtures and shared interaction state are in `template.html`. The build inlines `study.js`, `study.css`, `inventory.js` `history.js`, `charts.js` and `readings.json`. With Chrome installed, include `playwright-core` in the npm install command above and run `node check.mjs` after building. This smoke test renders each page for every scenario in both Orion layouts, checks mobile and desktop widths, and exercises sensor selection, event filtering and the swap rehearsal.

## Historical charts

The offline fixture contains five windows from Orion’s public history endpoint ending at 17 Dec 2026 20:22 UTC. In each window, array index i corresponds to start + i × step in milliseconds. Null means no reading. Disk series use only the last six characters of the identifier, matched against the inventory. Pool fill has a one-minute cadence and is held only within that minute. The curves preserve sampled peaks. Isolated missed samples break the line. Hatching marks consecutive missing intervals and fades at a missing tail. Intervals include their start and exclude their end. Hover, tap or focus a band for its UTC bounds and duration. A snapshot and the last complete history bucket can differ. Simulated alerts do not change the captured history.

The UPS view separates battery and output diagnostics. The shared chart cursor compares readings from the same time bucket. The pool read and write panels share their vertical scale. These choices follow [Grafana’s dashboard practices](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/) and the [ONS small multiples guide](https://service-manual.ons.gov.uk/data-visualisation/chart-types/small-multiple-charts).
