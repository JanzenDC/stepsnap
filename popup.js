const $ = (id) => document.getElementById(id);

let query = '';
let latest = { recording: false, paused: false, steps: [], title: '' };

function el(tag, props, children) {
  const node = Object.assign(document.createElement(tag), props);
  if (children) node.append(...children);
  return node;
}

function stepWord(n) {
  return n === 1 ? 'step' : 'steps';
}

function renderCapture(steps, paused) {
  const n = steps.length;
  $('cap-label').textContent = `${paused ? 'Paused' : 'Recording'} · ${n} ${stepWord(n)}`;
  $('cap-top').classList.toggle('paused', paused);
  $('play').disabled = !paused;
  $('play').classList.toggle('on', paused);
  $('pause').disabled = paused;
  $('pause').classList.toggle('on', !paused);
  const body = $('cap-body');
  if (!n) {
    body.replaceChildren(el('div', { className: 'cap-wait' }, [
      el('img', { src: '/icon.png', alt: '' }),
      el('strong', { textContent: paused ? 'Paused' : 'Ready to capture' }),
      el('p', { textContent: paused ? 'Press play to continue' : 'Click on the page to start' }),
    ]));
    return;
  }
  const list = el('div', { className: 'cap-steps' });
  steps.forEach((s, i) => {
    list.append(el('div', { className: 'cap-step' }, [
      el('span', { className: 'n', textContent: String(i + 1) }),
      el('p', { textContent: s.text || 'Step' }),
    ]));
  });
  body.replaceChildren(list);
  list.scrollTop = list.scrollHeight;
}

function paint() {
  const recording = !!latest.recording;
  const steps = latest.steps || [];
  const n = steps.length;
  const title = latest.title || 'My guide';

  $('home').hidden = recording;
  $('capture').hidden = !recording;
  if (recording) {
    renderCapture(steps, !!latest.paused);
    return;
  }

  $('conn').className = 'conn';
  $('conn-label').textContent = 'Ready';
  $('heading').textContent = 'What would you like to capture?';
  $('sub').textContent = 'Each click becomes a step with a screenshot.';
  $('foot').textContent = n
    ? 'Open the guide to edit, download, or print.'
    : 'Screenshots stay on this computer.';
  $('start-label').textContent = n ? 'Start new recording' : 'Start recording';
  $('resume').hidden = !n;
  $('warn').hidden = !n;

  const list = $('list');
  const hay = [title, ...steps.map((s) => s.text || '')].join('\n').toLowerCase();
  const match = !query || hay.includes(query);
  list.replaceChildren();

  if (!n) {
    list.append(el('div', { className: 'empty' }, [
      el('img', { src: '/icon.png', alt: '' }),
      el('strong', { textContent: query ? 'No matching guide' : 'No guide yet' }),
      el('p', { textContent: query ? 'Try a different search.' : 'Start a recording to create your first guide.' }),
    ]));
    return;
  }
  if (!match) {
    list.append(el('p', { className: 'none', textContent: 'No matching guide.' }));
    return;
  }

  const card = el('button', { type: 'button', className: 'guide' }, [
    el('img', { src: '/icon.png', alt: '' }),
    el('span', { className: 'gtext' }, [
      el('strong', { textContent: title }),
      el('span', { textContent: `${n} ${stepWord(n)}` }),
    ]),
  ]);
  card.append(el('span', { className: 'open', textContent: 'Open' }));
  card.onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('pages/guide.html') });
  list.append(card);
}

async function show() {
  const data = await chrome.storage.local.get(['recording', 'steps', 'title']);
  latest = {
    recording: !!data.recording,
    paused: !!data.paused,
    steps: data.steps || [],
    title: data.title || '',
  };
  paint();
}

async function start(fresh) {
  await chrome.runtime.sendMessage({ type: 'start', fresh });
}

$('start').onclick = () => start(true);
$('resume').onclick = () => start(false);
$('play').onclick = () => chrome.runtime.sendMessage({ type: 'play' });
$('pause').onclick = () => chrome.runtime.sendMessage({ type: 'pause' });
$('stop').onclick = () => chrome.runtime.sendMessage({ type: 'stop' });
$('query').oninput = () => {
  query = $('query').value.trim().toLowerCase();
  paint();
};

if (globalThis.chrome?.storage) {
  chrome.storage.onChanged.addListener(show);
  show();
}
