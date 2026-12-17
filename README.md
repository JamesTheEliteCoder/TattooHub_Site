# Tattoo Hub Braam

Phase 3 · Private studio pitch · Braamfontein, Johannesburg

## Open the website

Open **index.html** in Chrome or Edge with the project folder intact. To send a single self-contained copy for a private review, use **dist/Tattoo-Hub.html**. Both work without a connection. Instagram and Google Maps require internet access.

In VS Code, open the **Tattoo-Hub** folder itself. Press **F5** and choose **Tattoo Hub · Open in browser**. Node.js 18 or later is needed for the preview server. The default browser opens on a free loopback port. Stop the debug session to stop the server. There is no browser debugger to attach.

You can also run `npm start` and open the printed URL. Use `npm start -- 8080` to prefer a specific port. The preview binds to 127.0.0.1 only and serves the website files. No installation is needed to view, run or build the site.

## Two-minute owner demonstration

1. Open **Our work**, select **View all 10 pieces** and choose **From sketch to skin**. The sketch and the finished outline are both visible in the studio image.
2. Choose **Try this placement**. Use the original cat sketch or your own artwork. Select **Placement**, choose the left forearm and switch between its inner and outer surfaces.
3. Drag the tattoo to move it across the skin. Drag elsewhere to rotate, pinch or scroll to zoom and choose **View** to find the tattoo again. Change the angle and size, then go back to **Body** and switch builds. The artwork follows its spot.
4. Choose **Review quote**, enter a preferred date and select **Preview request**. The wording is editable. The customer can download the placement and request separately.
5. Choose **Try the studio desk demo** to inspect the request as an artist. Update its status, close the desk and try a short piercing enquiry. Open **Studio desk** in the footer to compare the requests.
6. Ask the artist which details are missing and whether the 3D reference would save a follow-up message.

## Fine-tuning a placement

Select an area, then choose a side where applicable. The spine, sternum and front or back of the neck use the centre automatically. The feminine form has separate cups and bikini bottoms, with additional positions on the upper chest, between the breasts, on the hips and on the buttocks. Neck and ribcage options are available on both forms.

Use the four **Move tattoo** arrows for small adjustments. With the viewer focused, hold **Shift** and use the arrow keys to move the design. Left and right arrows alone rotate the body. Plus, minus and Home control the camera. **Undo** reverses the last placement or drag.

The centre of the artwork must be on exposed skin. A large design may extend beyond a clothing edge or around a curve. Rotate the view and reduce its size if needed. Switching to a form that covers the current placement moves the design to an available area. Check the placement label before sharing.

## Data and publishing

- The studio desk is a simulation in the current tab. Nothing is booked or sent. Refreshing clears requests, body settings and uploads. A visitor must deliberately copy or share their request. A saved image shows the chosen placement and may reveal nearby body features.
- The model is a visual estimate. A tattoo artist should confirm the dimensions, wrap and actual fit. The piercings illustration is a placement selector.
- The time picker collects preferences in South Africa. It does not check opening hours or a calendar. No payment, login, messaging API, analytics or storage service is connected.
- Before publication, obtain the studio's approved photos, wordmark, credits and contact channel. Confirm pricing, terms, services, opening hours and booking policies. The project intentionally omits unconfirmed phone numbers and expired offers.
- For a live booking system, agree on permissions, retention of personal information and artist access, then replace the local desk with an authenticated service. Remove the demo links and change the noindex metadata only after launch approval.

## Project structure

| File | Purpose |
| --- | --- |
| index.html | Studio sections, accessible controls, forms and social links |
| css/site.css and css/studio.css | Layout, type, colour and responsive design |
| js/gallery.js | Studio portfolio, filters, ear and piercing selection |
| js/viewer.js and assets/body.js | Reusable software-rendered 3D mesh, shape controls and surface anchoring |
| js/designer.js | Customisation, flash, lettering, image processing and placement controls |
| js/enquiries.js | Calendar checks, quote, device sharing and local file export |
| js/desk.js | In-memory owner demonstration |
| tools/preview.cjs | Loopback preview server |
| tools/export.cjs | Single-file build |

Edit the source, then run `npm run build` to refresh the portable site. Run `npm test` for asset and server checks. The optional `npm run test:browser` suite requires Playwright and Chrome on the development machine. It tests desktop and mobile layouts over localhost and offline, including a failed model download. Run the build before browser tests.

## Visual credits

The cover is AI-generated and illustrative. Ten gallery images are excerpts from the supplied Instagram recording for private review. Flash art and the interactive piercing illustration were made for the prototype. The 3D viewer uses adapted [MakeHuman hm08 core mesh and adult morph targets](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) under CC0. The Anton typeface is included with the SIL Open Font License in assets/anton-license.txt.

