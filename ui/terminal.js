// Terminal sessions for one site: each has its own xterm and its own pty on
// lerd. Lerd keeps one you typed into while a dashboard is open, so leaving the
// tab and coming back picks every one of them up again.
const $ = (id) => document.getElementById(id);
const list = $('tabs');
const toggle = document.querySelectorAll('.toggle button');
const terms = $('terms');
const query = 'site=' + encodeURIComponent(lerd.context.site) + '&branch=' + encodeURIComponent(lerd.context.branch)
  + '&instance=' + encodeURIComponent(lerd.context.instance);
const KIND = { container: 'Container', host: 'Host' };
// Each tab carries its kind's icon, as VS Code's terminal tabs do: a box for
// the container, a screen for this machine.
const ICON = {
  container: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  host: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>'
};
function icon(kind) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICON[kind];
  return svg;
}
// The kind + opens; the current tab's own kind whenever there is one.
let kind = 'container';

// Prompts such as starship's draw icons few machines have a font for, so the
// plugin ships one. It covers only those icons; text uses the fonts after it.
const FONT = '"Lerd Symbols", ui-monospace, "JetBrains Mono", Menlo, monospace';
// xterm measures a character once, so the icons must be in before it draws any.
const drawn = document.fonts.load('13px "Lerd Symbols"', '\uE0A0\uE718').catch(() => {});

const sessions = [];
let current = null;
let who = { container: 'root@php', host: 'shell', dir: '' };
const ready = lerd.api('info?' + query).then((w) => {
  who = typeof w === 'string' ? JSON.parse(w) : w;
  if (who.container) return;
  // PHP runs on this machine, so there is no container to switch to.
  document.querySelector('.toggle').hidden = true;
  $('add').title = 'New tab';
}).catch(() => {});

// Text size, kept through the plugin's settings endpoint for every site.
const SIZE = { min: 9, max: 28, base: 13 };
let size = SIZE.base;
const settled = lerd
  .api('settings')
  .then((t) => {
    const n = Number(JSON.parse(t).fontSize);
    if (n >= SIZE.min && n <= SIZE.max) size = n;
  })
  .catch(() => {})
  .finally(() => ($('size').textContent = size));
function resize(n) {
  size = Math.min(SIZE.max, Math.max(SIZE.min, n));
  $('size').textContent = size;
  for (const s of sessions) s.term.options.fontSize = size;
  current?.fit.fit();
  lerd.api('settings', { method: 'POST', body: { fontSize: size } }).catch(() => {});
}

// Konsole's keys, where the browser lets a page have them: Shift+arrows move
// between tabs, Ctrl with =, - and 0 sizes the text.
function keys(e) {
  if (e.type !== 'keydown') return true;
  if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const i = sessions.indexOf(current) + (e.key === 'ArrowLeft' ? -1 : 1);
    if (sessions[i]) select(sessions[i]);
    return false;
  }
  if (e.ctrlKey && !e.altKey && ['=', '+', '-', '0'].includes(e.key)) {
    e.preventDefault();
    resize(e.key === '0' ? SIZE.base : size + (e.key === '-' ? -1 : 1));
    return false;
  }
  return true;
}

// xterm reads only hex and rgb colours, and the dashboard's palette is oklch,
// so each one is painted on a pixel and read back.
const ink = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function rgb(name) {
  ink.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#000';
  ink.fillRect(0, 0, 1, 1);
  const [r, g, b] = ink.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}
// The screen sits a shade below the dashboard's card, so it does not read as
// part of the sites column beside it; the open tab wears the same shade.
function screen() {
  const [r, g, b] = rgb('--lerd-card').match(/\d+/g).map(Number);
  const k = document.documentElement.classList.contains('dark') ? 0.55 : 0.96;
  const bg = `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;
  document.body.style.setProperty('--term-bg', bg);
  return bg;
}
const theme = () => ({ background: screen(), foreground: rgb('--lerd-text'), cursor: rgb('--lerd-accent'), cursorAccent: rgb('--lerd-card'), selectionBackground: 'rgba(128, 128, 128, .35)' });
new MutationObserver(() => sessions.forEach((s) => (s.term.options.theme = theme()))).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });

// A second shell of the same kind gets a number, so the list tells them apart.
function labelFor(kind, self) {
  const base = who[kind] || kind;
  const n = sessions.filter((s) => s.kind === kind && s !== self).length;
  return n ? `${base} (${n + 1})` : base;
}

async function open(kind, session) {
  await Promise.all([ready, settled, drawn]);
  if (!who.container) kind = 'host';
  const el = document.createElement('div');
  terms.appendChild(el);
  const term = new Terminal({ allowProposedApi: true, fontFamily: FONT, fontSize: size, cursorBlink: true, theme: theme() });
  const fit = new FitAddon.FitAddon();
  term.loadAddon(fit);
  // Shells count an emoji as two cells; xterm's own older table says one, and
  // the text after it lands on top. The unicode API is behind allowProposedApi.
  term.loadAddon(new Unicode11Addon.Unicode11Addon());
  term.unicode.activeVersion = '11';
  term.attachCustomKeyEventHandler(keys);
  term.open(el);
  const s = { kind, session, label: labelFor(kind, null), title: '', term, fit, el, port: null, row: null };
  sessions.push(s);
  term.onData((d) => (s.port ? s.port.postMessage(d) : connect(s)));
  term.onResize(({ cols, rows }) => s.port?.postMessage({ type: 'resize', cols, rows }));
  // A shell that names its window, as bash and zsh do, names its toolbar.
  term.onTitleChange((t) => {
    s.title = t;
    if (s === current) header();
  });
  draw();
  select(s);
  connect(s, session);
}

// connect goes back to session when given one, and otherwise ends the tab's
// shell, if it has one, for a new one.
async function connect(s, session) {
  s.port?.postMessage({ type: 'close' });
  s.port = null;
  s.session = session;
  s.term.reset();
  s.fit.fit();
  let port;
  try {
    const resume = session ? '&session=' + encodeURIComponent(session) : '';
    port = await lerd.terminal(s.kind + '?' + query + resume, { cols: s.term.cols, rows: s.term.rows });
  } catch (err) {
    s.term.write('\x1b[31m' + err.message + '\x1b[0m\r\n');
    return;
  }
  s.port = port;
  port.onmessage = (e) => {
    if (e.data instanceof ArrayBuffer) return s.term.write(new Uint8Array(e.data));
    if (e.data?.type === 'session') return (s.session = e.data.id);
    if (e.data?.type !== 'close' || s.port !== port) return;
    s.port = null;
    s.term.write('\r\n\x1b[2m[exited, press any key to start again]\x1b[0m\r\n');
    draw();
    if (s === current) header();
  };
  draw();
  if (s !== current) return;
  header();
  s.term.focus();
}

function close(s) {
  s.port?.postMessage({ type: 'close' });
  s.term.dispose();
  s.el.remove();
  const i = sessions.indexOf(s);
  sessions.splice(i, 1);
  if (current === s) current = null;
  draw();
  select(sessions[Math.min(i, sessions.length - 1)] || null);
}

function select(s) {
  current = s;
  for (const o of sessions) o.el.hidden = o !== s;
  $('empty').hidden = !!s;
  for (const o of sessions) {
    o.row?.classList.toggle('on', o === s);
    o.row?.firstChild.setAttribute('aria-selected', String(o === s));
  }
  header();
  if (!s) return;
  s.fit.fit();
  s.term.focus();
}

function header() {
  const s = current;
  if (s) kind = s.kind;
  for (const b of toggle) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  $('clear').disabled = $('restart').disabled = !s;
  if (s?.row) s.row.firstChild.title = s.title || `${s.label.replace(/ \(\d+\)$/, '')}:${who.dir}`;
}

function draw() {
  list.replaceChildren(
    ...sessions.map((s) => {
      const row = document.createElement('div');
      row.className = 'tab' + (s === current ? ' on' : '') + (s.port ? '' : ' exited');
      const name = document.createElement('button');
      name.type = 'button';
      name.className = 'name lerd-mono';
      name.setAttribute('role', 'tab');
      name.setAttribute('aria-selected', String(s === current));
      const label = document.createElement('span');
      label.textContent = s.label;
      name.append(icon(s.kind), label);
      name.addEventListener('click', () => select(s));
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'x';
      x.textContent = '×';
      x.title = 'Close tab';
      x.setAttribute('aria-label', 'Close ' + s.label);
      x.addEventListener('click', () => close(s));
      // Middle-click closes, as in Konsole.
      row.addEventListener('auxclick', (e) => e.button === 1 && close(s));
      row.append(name, x);
      s.row = row;
      return row;
    })
  );
  header();
}

$('add').addEventListener('click', () => open(kind));
// Double-clicking the empty end of the bar opens a tab, as in Konsole.
list.addEventListener('dblclick', (e) => e.target === list && open(kind));
$('smaller').addEventListener('click', () => resize(size - 1));
$('larger').addEventListener('click', () => resize(size + 1));
// Flipping the switch moves the current tab to the other side; with none open
// it only picks what + opens.
for (const b of toggle) {
  b.addEventListener('click', () => {
    kind = b.dataset.kind;
    const s = current;
    if (!s || s.kind === kind) return header();
    s.kind = kind;
    s.label = labelFor(kind, s);
    s.title = '';
    draw();
    connect(s);
  });
}
$('clear').addEventListener('click', () => {
  current?.term.clear();
  current?.term.focus();
});
$('restart').addEventListener('click', () => current && connect(current));
new ResizeObserver(() => current?.fit.fit()).observe(terms);

// Maximize covers the whole dashboard; a lerd that cannot simply loses the button.
let maximized = false;
$('maximize').addEventListener('click', async () => {
  try {
    maximized = await lerd.maximize(!maximized);
  } catch {
    $('maximize').hidden = true;
    return;
  }
  const b = $('maximize');
  b.setAttribute('aria-pressed', String(maximized));
  b.title = b.ariaLabel = maximized ? 'Restore' : 'Maximize';
  b.querySelector('.grow').hidden = maximized;
  b.querySelector('.shrink').hidden = !maximized;
  current?.term.focus();
});

// Picks up the shells lerd kept for this site, oldest first, or opens one.
(async () => {
  const kept = [];
  await ready;
  for (const k of Object.keys(KIND).filter((k) => who[k])) {
    try {
      const list = JSON.parse(await lerd.api(k + '?' + query));
      for (const t of list) kept.push({ kind: k, ...t });
    } catch {
      // An older lerd lists nothing: start afresh.
    }
  }
  kept.sort((a, b) => a.started.localeCompare(b.started));
  if (!kept.length) return open('container');
  for (const t of kept) await open(t.kind, t.id);
  select(sessions[sessions.length - 1]);
})();
