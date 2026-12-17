// The terminal page in a browser, served with lerd's own sandbox header and a
// stand-in for the dashboard, to check what the shell prompt looks like.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const UI = path.join(__dirname, '..', 'ui');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
// Branch (Powerline), Node (Devicons) and package (Material Design), as
// starship prints them, then PHP's elephant.
const PROMPT = '\uE0A0\uE718\u{F03D7}\u{1F418}v8';

const STAND_IN = `window.lerd = {
  context: { site: 'shop', branch: '', instance: '' },
  api: (p) => p === 'settings' ? Promise.resolve('{"fontSize":13}')
    : p.startsWith('info') ? Promise.resolve('{"container":"root@php8.4","host":"me","dir":"/shop"}') : Promise.resolve('[]'),
  terminal: () => Promise.resolve(new MessageChannel().port1),
  maximize: () => Promise.resolve(false)
};`;

let server, browser, page;
test.before(async () => {
  server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname;
    const type = TYPES[path.extname(name)];
    const body = name === '/lerd.js' ? STAND_IN : type && fs.existsSync(UI + name) ? fs.readFileSync(UI + name) : null;
    if (body === null) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': type, 'Content-Security-Policy': 'sandbox allow-scripts allow-forms allow-popups allow-modals' });
    res.end(body);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  browser = await chromium.launch();
  page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/site.html`);
  await page.waitForFunction('sessions.length === 1 && sessions[0].port');
  await page.evaluate((text) => new Promise((done) => sessions[0].term.write(text, done)), PROMPT);
  await page.waitForFunction("document.querySelector('.xterm-rows')?.textContent.includes('v8')");
});
test.after(async () => {
  await browser?.close();
  server?.close();
});

test('prompt icons are drawn from the font the plugin ships', async () => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.xterm-rows > div' });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  const shipped = fonts.filter((f) => f.isCustomFont).reduce((n, f) => n + f.glyphCount, 0);
  assert.strictEqual(shipped, 3, JSON.stringify(fonts));
});

test('an emoji takes two cells, so the text after it is not drawn over it', async () => {
  const widths = await page.evaluate(() => {
    const line = sessions[0].term.buffer.active.getLine(0);
    return [0, 1, 2, 3, 5].map((i) => [line.getCell(i).getChars(), line.getCell(i).getWidth()]);
  });
  assert.deepStrictEqual(widths, [['\uE0A0', 1], ['\uE718', 1], ['\u{F03D7}', 1], ['\u{1F418}', 2], ['v', 1]]);
});
