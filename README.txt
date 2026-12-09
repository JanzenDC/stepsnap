StepSnap - click-by-click guides with screenshots. No AI, no account, nothing uploaded.

DEVELOP
Needs Node.js 22.12 or newer.
1. In this folder run: npm install
2. npm run dev
   Builds StepSnap with Extension.js and opens a browser with it loaded.
3. npm run build
   Writes the installable extension to dist/chromium.

INSTALL (Chrome or Edge)
1. Run npm run build, or use a dist/chromium folder you were given.
2. Open chrome://extensions  (Edge: edge://extensions)
3. Turn on "Developer mode".
4. Click "Load unpacked" and choose the dist/chromium folder.
5. Pin StepSnap to the toolbar.

USE
1. Click the icon. StepSnap opens in the side panel.
2. Start recording, then do your task. Each click is one step. Pause about half a second between clicks.
   Pause holds the recording. Play continues it.
3. Stop ends the recording and opens the guide.
4. Edit text, reorder or delete steps, then Download HTML or Print / Save PDF.

ZOOM
- "Zoom" on a step: whether that picture starts zoomed in.
- "Zoom all steps": same, for every step at once.
- "Press picture to zoom": on = pressing a picture switches zoomed / full view.
  The downloaded HTML has this switch too. PDF prints what you see.

LIMITS
- Does not capture clicks inside embedded frames, browser pages (chrome://),
  the Chrome Web Store, or desktop apps.
- Screenshots show whatever is on screen. Check for private data before sharing.
- Only one guide is kept. Download it before starting a new one.
