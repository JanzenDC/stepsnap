// Takes the screenshots and saves the steps. Everything stays in local storage.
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
