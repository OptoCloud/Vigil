# N5 status model

[Interactive study](../optocloud-n5.html#n5) · [GLB](../jonsbo-n5.glb) · [Manufacturer references](https://www.jonsbo.com/en/products/N5Black.html)

The mesh is an original visual reconstruction. It uses millimetres internally and metres in glTF. The front faces +Z. The case proportions follow the nominal 355 × 403 × 350 mm envelope. Hardware details are approximate. This asset is unsuitable for fabrication or clearance checks.

The GLB has all twelve drive assemblies and the removable grille. The viewer builds the same geometry directly, hides unoccupied slots, colours the indicators and exposes the selected drive. The UI, tray order and simulated faults live in template.html. The WebGL renderer uses a single canvas and reuses the mesh across navigation. The HTML has no runtime network dependencies.

The [N5 installation manual](https://www.jonsbo.com/Upfiles/down/N5%20Installation%20Manual.pdf), printed pages 5 and 13, shows six screws and a single wraparound cover. Explode withdraws those screws before raising the shell. Inside hides it for inspection. Orion's hardware inventory and storage notes establish the component families, bay order and cooling zones. Card geometry, heatsinks, PSU depth, fan dimensions and mounting points are approximations. The viewer represents the captured 5950X configuration.

## Hardware references

The viewer switches between Gigabyte [Eagle OC](https://www.gigabyte.com/Graphics-Card/GV-N3060EAGLE-OC-12GD-rev-10/SP/sp) and [Gaming OC](https://www.gigabyte.com/eu/Graphics-Card/GV-N3060GAMING-OC-12GD-rev-10/sp) reference shapes. The viewer and GLB default to Orion's confirmed Gigabyte GeForce RTX 3060 Gaming OC with three fans. Eagle OC remains available for comparison. The Noctua fans use the classic beige and brown finish. The Corsair PSU is a generic ATX representation. Select GPU, PSU or Rear I/O to inspect each part separately.

Reference photos are stored separately from the model. The board is the [ASRock B550 Pro4](https://www.asrock.com/mb/AMD/B550%20Pro4/index.asp).

- [b550-pro4-io.png](references/b550-pro4-io.png) · [Image source](https://www.motherboarddb.com/media/images/Asrock/B550%20Pro4/B550_Pro4-4.png)
- [eagle-angle.jpg](references/eagle-angle.jpg) · [Image source](https://images.hind.ee/5665/91/gigabyte-geforce-rtx-3060-eagle-oc-12gb-ddr6-3.jpg)
- [eagle-ports.jpg](references/eagle-ports.jpg) · [Image source](https://unixnetworkbd.com/image/cache/catalog/GIGABYTE-GeForce-RTX-3060-EAGLE-OC-12G-GDDR6-Graphics-Card-3-1024x1024.jpg)
- [gaming-oc.jpg](references/gaming-oc.jpg) · [Image source](https://c1.neweggimages.com/ProductImage/14-932-433-01.jpg)

## Build

To rebuild both assets from this directory with Node.js, run the following commands.

```sh
npm install --no-save --package-lock=false three@0.180.0 esbuild@0.25.12
node build.mjs
```

The generator overwrites the two linked artifacts. Edit the template and modules here before rebuilding. The generated viewer includes the Three.js license.
