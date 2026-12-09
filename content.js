// Watches clicks and typing while recording. Typed text itself is never read.
export default function main() {
  if (window.__stepsnap || window !== window.top) return;
  window.__stepsnap = true;

  let recording = false;
  let paused = false;
  let typed = null; // field the user is currently typing in
  const live = () => recording && !paused;
  const onStorage = (c) => {
    if (c.recording) recording = !!c.recording.newValue;
    if (c.paused) paused = !!c.paused.newValue;
    if (c.recording || c.paused) typed = null;
  };
  chrome.storage.local.get(['recording', 'paused']).then((d) => {
    recording = !!d.recording;
    paused = !!d.paused;
  });
  chrome.storage.onChanged.addListener(onStorage);

  const clean = (t) => (t || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const isField = (el) =>
    el.isContentEditable ||
    el.matches('textarea,select') ||
    (el.matches('input') && !/^(button|submit|reset|checkbox|radio|range|color|file|image)$/.test(el.type));

  function nameOf(el) {
    const field = isField(el);
    return clean(
      el.getAttribute('aria-label') ||
        el.labels?.[0]?.innerText ||
        (!field && el.innerText) ||
        (/^(button|submit|reset)$/.test(el.type) && el.matches('input') && el.value) ||
        el.getAttribute('placeholder') ||
        el.getAttribute('title') ||
        el.getAttribute('alt') ||
        el.querySelector?.('img[alt]')?.alt ||
        el.getAttribute('name')
    );
  }

  function step(el, verb) {
    const r = el.getBoundingClientRect();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const name = nameOf(el);
    return {
      text: name ? `${verb} "${name}"` : `${verb} the highlighted area`,
      url: location.origin + location.pathname,
      ratio: w / h,
      box: { x: r.left / w, y: r.top / h, w: r.width / w, h: r.height / h },
    };
  }

  function takeTyped() {
    if (!typed) return [];
    const el = typed;
    typed = null;
    return [step(el, el.matches('select') ? 'Choose an option in' : 'Type in')];
  }

  function send(steps) {
    if (steps.length) chrome.runtime.sendMessage({ type: 'steps', steps }).catch(() => {});
  }

  function onPointerDown(e) {
    if (!live() || !e.isTrusted || e.button !== 0) return;
    const raw = e.composedPath()[0];
    if (!(raw instanceof Element)) return;
    const el =
      raw.closest('button,a,input,select,textarea,label,summary,[role=button],[role=link],[role=menuitem],[role=tab]') || raw;
    const before = typed && typed !== el ? takeTyped() : [];
    send([...before, step(el, 'Click')]);
  }

  function onInput(e) {
    const el = e.composedPath()[0];
    if (live() && el instanceof Element && isField(el)) typed = el;
  }

  function onChange() {
    if (live()) send(takeTyped());
  }

  function onKeyDown(e) {
    if (live() && e.key === 'Enter') send(takeTyped());
  }

  addEventListener('pointerdown', onPointerDown, true);
  addEventListener('input', onInput, true);
  addEventListener('change', onChange, true);
  addEventListener('keydown', onKeyDown, true);

  return () => {
    removeEventListener('pointerdown', onPointerDown, true);
    removeEventListener('input', onInput, true);
    removeEventListener('change', onChange, true);
    removeEventListener('keydown', onKeyDown, true);
    chrome.storage.onChanged.removeListener(onStorage);
    delete window.__stepsnap;
  };
}
