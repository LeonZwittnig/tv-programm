// Zwei Browser hinter derselben kleinen Schnittstelle: js, klick, tippe, ziehe, bild, neu, ende.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

export async function chromium(url) {
  const { chromium: c, devices } = createRequire(import.meta.url)('playwright');
  const b = await c.launch(), k = await b.newContext({ ...devices['Pixel 7'] }), p = await k.newPage(), fehler = [];
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load|net::/.test(m.text())) fehler.push(m.text()); });
  await p.goto(url);
  return { name: 'chromium', fehler, js: (f, ...a) => p.evaluate(`(${f})(...${JSON.stringify(a)})`), klick: (s) => p.locator(s).first().tap({ timeout: 8000 }), bei: (x, y) => p.touchscreen.tap(x, y), tippe: (s, t) => p.fill(s, t), neu: () => p.reload(), zurueck: () => p.goBack(),
    ziehe: async (s, dy) => { const r = await p.locator(s).first().boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(x, y + dy * i / 8); await warte(30); } await p.mouse.up(); },
    bild: (f) => p.screenshot({ path: f }), ende: () => b.close() };
}

export async function webkit(url) {
  const nr = process.pid % 5000, anz = ':' + (100 + nr), port = 20000 + nr; // eigener Bildschirm je Lauf, sonst reißt ein beendeter Lauf den anderen mit
  const x = spawn('Xvfb', [anz, '-screen', '0', '500x1000x24'], { stdio: 'ignore' }); await warte(700);
  const d = spawn('WebKitWebDriver', ['--port=' + port], { env: { ...process.env, DISPLAY: anz, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', LIBGL_ALWAYS_SOFTWARE: '1' }, stdio: 'ignore' }); await warte(900);
  const ruf = async (m, w, k) => { const r = await fetch(`http://127.0.0.1:${port}${w}`, { method: m, body: k ? JSON.stringify(k) : undefined }), j = await r.json(); if (j.value?.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
  const s = await ruf('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: process.env.MINIBROWSER || '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
  const w = '/session/' + s.sessionId, version = s.capabilities.browserVersion;
  await ruf('POST', w + '/window/rect', { width: 390, height: 860 }).catch(() => {});
  await ruf('POST', w + '/url', { url }); const fehler = [];
  const js = (f, ...a) => ruf('POST', w + '/execute/sync', { script: `return (${f})(...arguments)`, args: a });
  const mitte = async (q) => js((q) => { const e = document.querySelector(q); if (!e) throw new Error('fehlt: ' + q); const r = e.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }, q);
  const zeiger = (akt) => ruf('POST', w + '/actions', { actions: [{ type: 'pointer', id: 'm', parameters: { pointerType: 'mouse' }, actions: akt }] });
  const zu = (x, y, duration = 0) => ({ type: 'pointerMove', duration, x, y, origin: 'viewport' });
  return { name: 'webkit ' + version, fehler, js, neu: () => ruf('POST', w + '/refresh', {}), zurueck: () => ruf('POST', w + '/back', {}),
    klick: async (q) => { await js((q) => document.querySelector(q)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }), q); const m = await mitte(q); await zeiger([zu(m.x, m.y), { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }]); },
    bei: (x, y) => zeiger([zu(x, y), { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }]),
    tippe: (q, t) => js((q, t) => { const e = document.querySelector(q); e.focus(); e.value = t; e.dispatchEvent(new Event('input', { bubbles: true })); }, q, t),
    ziehe: async (q, dy) => { const m = await mitte(q); await zeiger([zu(m.x, m.y), { type: 'pointerDown', button: 0 }, ...Array.from({ length: 8 }, (_, i) => zu(m.x, Math.round(m.y + dy * (i + 1) / 8), 40)), { type: 'pointerUp', button: 0 }]); },
    bild: async (f) => fs.writeFileSync(f, Buffer.from(await ruf('GET', w + '/screenshot'), 'base64')),
    ende: async () => { await ruf('DELETE', w).catch(() => {}); d.kill(); x.kill(); } };
}
