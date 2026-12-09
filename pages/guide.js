import { makeShot } from './view.js';

const $ = (id) => document.getElementById(id);
let steps = [];
let press = true;

const save = () => chrome.storage.local.set({
  steps,
  title: $('title').value,
  header: $('header').value,
  footer: $('footer').value,
  press,
});

function cssQuote(value) {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\n\r]/g, ' ').replace(/</g, '\\3c ');
}

function printMarginCss() {
  const header = $('header').value.trim();
  const footer = $('footer').value.trim();
  const top = header
    ? `content: "${cssQuote(header)}";`
    : 'content: none;';
  const bottom = footer
    ? `content: "${cssQuote(footer)}";`
    : 'content: "\\a0";';
  return `@page {
  size: 8.5in 13in;
  margin: 0.26in 0.5in;
  @top-center {
    ${top}
    font-family: system-ui, "Segoe UI", sans-serif;
    font-size: 10pt;
    font-weight: 500;
    color: #333;
    vertical-align: middle;
  }
  @bottom-left {
    ${bottom}
    font-family: system-ui, "Segoe UI", sans-serif;
    font-size: 9pt;
    color: #444;
    vertical-align: middle;
  }
  @bottom-right {
    content: counter(page) "/" counter(pages);
    font-family: system-ui, "Segoe UI", sans-serif;
    font-size: 9pt;
    color: #444;
    vertical-align: middle;
  }
}`;
}

function applyPrintMargin() {
  let tag = document.getElementById('print-margin');
  if (!tag) {
    tag = document.createElement('style');
    tag.id = 'print-margin';
    document.head.append(tag);
  }
  tag.textContent = printMarginCss();
}
const el = (tag, props) => Object.assign(document.createElement(tag), props);

function toggle(text, checked, onchange) {
  const label = el('label', { className: 'toggle' });
  const box = el('input', { type: 'checkbox', checked });
  box.onchange = () => onchange(box.checked);
  label.append(box, text);
  return label;
}

const ICON_UP = '<path d="M8 13V3M4.5 6.5 8 3l3.5 3.5"/>';
const ICON_DOWN = '<path d="M8 3v10M4.5 9.5 8 13l3.5-3.5"/>';
const ICON_DELETE = '<path d="M3.5 4.5h9M6.2 4.5V3.2h3.6v1.3M5.2 4.5l.5 8.3h4.6l.5-8.3"/>';

function iconButton(svg, title, onclick, disabled = false, extra = '') {
  const b = el('button', {
    type: 'button',
    className: extra ? `iconbtn ${extra}` : 'iconbtn',
    title,
    onclick,
    disabled,
  });
  b.setAttribute('aria-label', title);
  b.innerHTML = `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg}</svg>`;
  return b;
}

function emptyState() {
  const empty = el('div', { className: 'empty' });
  empty.append(
    el('strong', { textContent: 'No steps yet' }),
    el('p', { textContent: 'Open StepSnap from the toolbar and start a recording. Each click becomes a step with a screenshot.' })
  );
  return empty;
}

function move(i, to) {
  [steps[i], steps[to]] = [steps[to], steps[i]];
  save();
  render();
}

function render() {
  $('all').checked = steps.length > 0 && steps.every((s) => s.zoom);
  const count = $('count');
  count.hidden = !steps.length;
  count.textContent = steps.length === 1 ? '1 step' : `${steps.length} steps`;
  if (!steps.length) {
    $('steps').replaceChildren(emptyState());
    return;
  }
  $('steps').replaceChildren(...steps.map((s, i) => {
    const row = el('div', { className: 'step' });
    const head = el('div', { className: 'head' });
    const copy = el('div', { className: 'step-copy' });
    const text = el('input', { className: 'text', value: s.text });
    text.oninput = () => { s.text = text.value; save(); };
    copy.append(text);
    if (s.url) copy.append(el('div', { className: 'url', title: s.url, textContent: s.url }));
    const tools = el('div', { className: 'tools' });
    const icons = el('div', { className: 'iconbar' });
    icons.append(
      iconButton(ICON_UP, 'Move up', () => move(i, i - 1), i === 0),
      iconButton(ICON_DOWN, 'Move down', () => move(i, i + 1), i === steps.length - 1),
      iconButton(ICON_DELETE, 'Delete step', () => { steps.splice(i, 1); save(); render(); }, false, 'danger')
    );
    tools.append(toggle('Zoom', s.zoom, (on) => { s.zoom = on; save(); render(); }), icons);
    head.append(el('span', { className: 'num', textContent: i + 1 }), copy, tools);
    row.append(head);
    if (s.image) row.append(makeShot(s, () => press));
    else row.append(el('p', { textContent: 'No screenshot for this step.' }));
    return row;
  }));
}

async function exportHtml() {
  const css = await (await fetch(chrome.runtime.getURL('shot.css'))).text();
  const title = $('title').value || 'My guide';
  const header = $('header').value.trim();
  const footer = $('footer').value.trim();
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const data = JSON.stringify(steps).replace(/</g, '\\u003c');
  const page = `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${esc(title)}</title>
<style>${css}</style>
<style>${printMarginCss()}</style>
${header ? `<div class="doc-head">${esc(header)}</div>` : ''}
<h1>${esc(title)}</h1>
<p class="tools"><label class="toggle"><input type="checkbox" id="press" ${press ? 'checked' : ''}> Press picture to zoom</label></p>
<div id="steps"></div>
${footer ? `<div class="doc-foot">${esc(footer)}</div>` : ''}
<script>
${makeShot.toString()}
const box = document.getElementById('press');
const shots = [];
${data}.forEach((s, i) => {
  const row = document.createElement('div');
  row.className = 'step';
  const head = document.createElement('div');
  head.className = 'head';
  const num = document.createElement('span');
  num.className = 'num';
  num.textContent = i + 1;
  const text = document.createElement('span');
  text.className = 'text';
  text.textContent = s.text;
  head.append(num, text);
  row.append(head);
  if (s.image) {
    const shot = makeShot(s, () => box.checked);
    shots.push(shot);
    row.append(shot);
  }
  document.getElementById('steps').append(row);
});
box.onchange = () => shots.forEach((s) => s.redraw());
<\/script>`;
  const url = URL.createObjectURL(new Blob([page], { type: 'text/html' }));
  const name = title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'guide';
  el('a', { href: url, download: name + '.html' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

(async () => {
  if (!globalThis.chrome?.storage) return;
  const data = await chrome.storage.local.get(['steps', 'title', 'header', 'footer', 'press']);
  steps = data.steps || [];
  press = data.press !== false;
  $('title').value = data.title || 'My guide';
  $('header').value = data.header || '';
  $('footer').value = data.footer || '';
  $('press').checked = press;
  $('title').oninput = save;
  $('header').oninput = () => { save(); applyPrintMargin(); };
  $('footer').oninput = () => { save(); applyPrintMargin(); };
  applyPrintMargin();
  document.title = $('title').value.trim() || 'StepSnap guide';
  window.addEventListener('beforeprint', () => {
    applyPrintMargin();
    document.title = '\u00a0';
  });
  window.addEventListener('afterprint', () => {
    document.title = $('title').value.trim() || 'StepSnap guide';
  });
  $('press').onchange = () => { press = $('press').checked; save(); render(); };
  $('all').onchange = () => { steps.forEach((s) => (s.zoom = $('all').checked)); save(); render(); };
  $('html').onclick = exportHtml;
  $('pdf').onclick = () => print();
  render();
})();
