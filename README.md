# <img src="assets/icon.svg" width="30" alt=""> Tattoo Hub

Tattoo Hub is a responsive web app for trying out tattoo designs on a customisable 3D body. You can take the same sketch from the inside of your forearm to the outside, move it closer to your wrist and rotate the model to see how it looks from different angles.

I built the app with **HTML, CSS and vanilla JavaScript**. The 3D viewer runs entirely in the browser using the **Canvas API**, with support for mouse, touch and keyboard controls.

## Design your tattoo

- **Body** — Choose a masculine or feminine model, pick a skin tone and adjust height, build and individual proportions.
- **Design** — Start with a flash design, type your own lettering or load a PNG, JPG or WebP image up to 10 MB.
- **Placement** — Choose a body area, resize and rotate the artwork, then drag it into position. Drag elsewhere to turn the model, or scroll or pinch to zoom.

For finer adjustments, focus the viewer and hold **Shift** while using the arrow keys. **Undo** reverses the last move, and **View** brings the tattoo back into frame.

## Other features

- **Filterable gallery** — Browse tattoos by style. Select **Try this placement** to open the designer with a sample design on the same part of the body.
- **Interactive piercing guide** — Select a spot on the ear illustration and explore jewellery options.
- **Image and text exports** — Save the placement as a PNG and download an editable summary of the design, dimensions and placement as a text file.
- **Offline support** — The standalone HTML file includes the 3D model, artwork and fonts. Artwork you load stays on your device.

## How the tattoo stays in place

The [3D viewer](js/viewer.js) draws the body as a mesh of triangles. When you place a tattoo, the viewer stores the triangle beneath the centre of the artwork and its exact position within that triangle using *barycentric coordinates*.

Try changing the model’s arm size after placing a design on the forearm. As the mesh changes shape, the viewer recalculates that point so the tattoo follows the skin.

## Run locally

For a quick look, download [Tattoo-Hub.html](dist/Tattoo-Hub.html) using **Download raw file** on GitHub and open it in Chrome or Edge.

To run the project from source, use **Node.js 18 or later**. The local preview server has no external dependencies.

```sh
git clone https://github.com/JamesTheEliteCoder/TattooHub_Site.git
cd TattooHub_Site
npm start
```

Open the address printed in the terminal.

| Command | Purpose |
| --- | --- |
| `npm run build` | Rebuild the standalone HTML file. |
| `npm test` | Check the offline build and local server. |
| `npm run test:browser` | Test desktop and mobile layouts locally and offline. Build first. Requires Playwright and Chrome. |

## Assets and credits

The 3D model uses the [MakeHuman hm08 mesh and adult morph targets](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) under CC0. The Anton typeface is included under the [SIL Open Font License](assets/anton-license.txt).

Gallery images are from Tattoo Hub Braam’s Instagram portfolio. The cover image is AI-generated.
