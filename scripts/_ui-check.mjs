import puppeteer from 'file:///C:/Users/Lautaro.Sarni/AppData/Local/Temp/polis-auth-check/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', 'dist');
const out = here;
const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const file = path.normalize(path.join(root, urlPath));
  if (!file.startsWith(path.normalize(root))) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('no'); }
    const ext = path.extname(file);
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
    res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise(r => server.listen(3458, '127.0.0.1', r));

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
  args: ['--no-sandbox']
});
const page = await browser.newPage();
page.on('pageerror', e => console.log('PAGEERROR', e.message));

async function place(label) {
  const info = await page.evaluate(() => {
    const box = document.querySelector('#home-prof');
    const r = box.getBoundingClientRect();
    const fr = document.querySelector('#frame').getBoundingClientRect();
    const acts = [...document.querySelectorAll('#home-out .btn')].map(b => b.textContent.trim());
    return {
      hidden: box.hidden,
      out: document.querySelector('#home-out').hidden,
      inn: document.querySelector('#home-in').hidden,
      text: box.innerText.replace(/\s+/g, ' ').trim(),
      acts,
      inFrame: r.top >= fr.top - 2 && r.bottom <= fr.bottom + 2 && r.left >= fr.left - 2 && r.right <= fr.right + 2 && r.height > 40,
      menuAuth: !!document.querySelector('#b-auth')
    };
  });
  console.log(label, JSON.stringify(info));
}

await page.setViewport({ width: 1400, height: 860 });
await page.goto('http://127.0.0.1:3458/', { waitUntil: 'networkidle0', timeout: 30000 });
await place('DESK_OUT');
await page.screenshot({ path: path.join(out, '_desk-out.png') });
await page.click('[data-auth="register"]');
await page.waitForSelector('#net-user');
console.log('REG_MODAL', await page.evaluate(() => document.querySelector('#acct-box h2')?.textContent + ' | ' + [...document.querySelectorAll('#acct-box label')].map(l => l.innerText.replace(/\s+/g, ' ').trim()).join(' / ')));
await page.click('[data-net="close"]');
await page.click('[data-auth="login"]');
await page.waitForSelector('#net-ident');
console.log('LOGIN_MODAL', await page.evaluate(() => document.querySelector('#acct-box h2')?.textContent + ' | ' + [...document.querySelectorAll('#acct-box label')].map(l => l.innerText.replace(/\s+/g, ' ').trim()).join(' / ')));
await page.click('[data-net="close"]');

await page.evaluate(() => {
  const box = document.querySelector('#home-prof');
  box.classList.add('in');
  document.querySelector('#home-out').hidden = true;
  document.querySelector('#home-in').hidden = false;
  document.querySelector('#home-name').textContent = 'Votante';
  document.querySelector('#home-sub').textContent = 'voto@correo.com · en el ranking y en la nube';
});
await page.screenshot({ path: path.join(out, '_desk-in.png') });
await place('DESK_IN_FORCED');

await page.setViewport({ width: 390, height: 844 });
await page.goto('http://127.0.0.1:3458/', { waitUntil: 'networkidle0', timeout: 30000 });
await place('MOB_OUT');
await page.screenshot({ path: path.join(out, '_mob-out.png') });

await browser.close();
server.close();
