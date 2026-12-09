# StepSnap

Click through a task and keep a guide with a screenshot on every step. No account, no AI, and nothing is uploaded. Everything stays on this computer.

## Give someone the extension

Run `npm run release`. That builds StepSnap and writes `stepsnap.zip`. Publish that zip on the GitHub release for this repository. The site’s download button serves the latest release there.

After you publish the website, an older install notices the new version in the side panel. The person downloads it, unzips it over the same StepSnap folder, and clicks Reload on the extensions page. The guide they already recorded stays. Chrome only updates an extension by itself when it came from the Chrome Web Store, so this reload is the update.

## Install

Chrome or Edge. Building it yourself needs Node.js 22.12 or newer. Everyone else downloads the zip from the website, unzips it, and loads the StepSnap folder.

1. In this folder, run `npm install`.
2. Run `npm run build`. That writes the extension to `dist/chromium`.
   `npm run dev` rebuilds while you work.
3. Open `chrome://extensions` (Edge: `edge://extensions`).
4. Turn on Developer mode.
5. Click Load unpacked and choose the `dist/chromium` folder.
6. Pin StepSnap to the toolbar.
7. After each build, reload the extension on that page.

## Record

1. Click the icon. StepSnap opens in the side panel.
2. Start recording, then do the task. Each click is one step.
3. Pause about half a second between clicks so the screenshot can settle.
4. Pause holds the recording and does not add steps. Play continues it.
5. Stop ends the recording and opens the guide.

The toolbar badge is the step count. It is red while recording and gray while paused.

Only one guide is kept. It stays after you close the browser. Download it before you start another, because a new recording replaces it. Search in the side panel filters that guide’s title and step text.

## Edit the guide

Configuration sits to the left of the page and stays there while you scroll. It does not print.

- **Header** prints at the top center of every page, in place of the browser title.
- **Footer** prints at the bottom left of every page, in place of the page address. The page number stays at the bottom right.
- **Zoom** on a step chooses whether that picture starts zoomed in.
- **Zoom all steps** does that for every step at once.
- **Press picture to zoom** switches a picture between zoomed and full. The downloaded HTML has this switch too. A PDF prints the view you have open.

You can edit step text, reorder steps, or delete them. Then use Download HTML or Print / Save PDF.

Print uses long bond paper, 8.5 by 13 inches. Two steps share a page when they fit. If the browser title or address still shows, open More settings in the print dialog and turn off Headers and footers.

## What it will not capture

- Clicks inside embedded frames, browser pages such as `chrome://`, the Chrome Web Store, or other desktop apps.
- Anything off this computer. Screenshots show whatever is on screen, so check for private details before you share a guide.
