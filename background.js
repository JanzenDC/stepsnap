// Takes the screenshots and saves the steps. Everything stays in local storage.
// A newer release is the latest GitHub release. The guide is not sent.
const RELEASE_API = "https://api.github.com/repos/JanzenDC/stepsnap/releases/latest";
chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
let queue = Promise.resolve();
const get = (keys) => chrome.storage.local.get(keys);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function badge() {
  const { recording, paused, steps = [] } = await get(['recording', 'paused', 'steps']);
  chrome.action.setBadgeBackgroundColor({ color: paused ? '#8b8b94' : '#d93025' });
  chrome.action.setBadgeText({
    text: recording ? String(steps.length || (paused ? 'II' : 'REC')) : '',
  });
}

async function shoot(windowId) {
  // Chrome allows about 2 screenshots per second, so retry when clicks come fast.
  for (let i = 0; i < 4; i++) {
    try {
      return await chrome.tabs.captureVisibleTab(windowId, { format: 'jpeg', quality: 90 });
    } catch (e) {
      await sleep(350);
    }
  }
  return null;
}

async function addSteps(msg, tab) {
  const { recording, paused } = await get(['recording', 'paused']);
  if (!recording || paused) return;
  const image = await shoot(tab.windowId);
  const { steps = [] } = await get('steps');
  for (const s of msg.steps) {
    steps.push({ ...s, id: crypto.randomUUID(), image, zoom: true });
  }
  await chrome.storage.local.set({ steps });
  await badge();
}

function versionParts(value) {
  return String(value || "").replace(/^v/, "").split(".").map((part) => Number(part) || 0);
}

function newerThan(latest, current) {
  const a = versionParts(latest);
  const b = versionParts(current);
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}

function httpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

async function checkRelease() {
  try {
    const res = await fetch(RELEASE_API, {
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "StepSnap",
      },
    });
    if (!res.ok) return;
    const latest = await res.json();
    const asset = (latest.assets || []).find((item) => item.name === "stepsnap.zip");
    const download = httpsUrl(asset?.browser_download_url);
    const version = String(latest.tag_name || "").replace(/^v/, "");
    const current = chrome.runtime.getManifest().version;
    if (download && newerThan(version, current)) {
      await chrome.storage.local.set({
        update: { version, download },
      });
    } else {
      await chrome.storage.local.remove("update");
    }
  } catch {
    // Offline, or the release file is not published yet. The saved guide stays.
  }
}

// Closing the browser ends a live recording. The steps stay in local storage.
chrome.runtime.onStartup.addListener(async () => {
  await chrome.storage.local.set({ recording: false, paused: false });
  await badge();
  await checkRelease();
});

chrome.runtime.onInstalled.addListener(() => {
  checkRelease();
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === 'steps' && sender.tab?.active) {
    queue = queue.then(() => addSteps(msg, sender.tab)).catch(console.error);
  }
  if (msg.type === 'start') {
    (async () => {
      if (msg.fresh) await chrome.storage.local.set({ steps: [], title: 'My guide' });
      await chrome.storage.local.set({ recording: true, paused: false });
      // Tabs opened before the extension was installed need the script injected.
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        await chrome.scripting
          .executeScript({ target: { tabId: tab.id }, files: ['content.js'] })
          .catch(() => {});
      }
      await badge();
      reply(true);
    })();
    return true;
  }
  if (msg.type === 'pause' || msg.type === 'play') {
    (async () => {
      await chrome.storage.local.set({ paused: msg.type === 'pause' });
      await badge();
      reply(true);
    })();
    return true;
  }
  if (msg.type === 'check-release') {
    checkRelease().then(() => reply(true));
    return true;
  }
  if (msg.type === 'stop') {
    (async () => {
      await queue;
      await chrome.storage.local.set({ recording: false, paused: false });
      await badge();
      await chrome.tabs.create({ url: chrome.runtime.getURL('pages/guide.html') });
      reply(true);
    })();
    return true;
  }
});
