import { chromium } from 'playwright-core';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const source = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

/* Served over HTTP because Chrome sometimes drops localStorage on file:// pages after a reload. */
const server = http.createServer((request, response) => {
  response.setHeader('content-type', 'text/html; charset=utf-8');
  /* The second address is the same page with a Google client ID filled in. Google itself is always replaced by a stand-in. */
  /* The real client ID stays out of the tests, so nothing here ever reaches Google. */
  const withGoogle = id => source.replace(/GOOGLE_CLIENT_ID = '[^']*'/, `GOOGLE_CLIENT_ID = '${id}'`);
  const pages = { '/': withGoogle(''), '/google': withGoogle('test') };
  response.end(pages[request.url] ?? '');
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
export const url = `http://127.0.0.1:${server.address().port}/`;

/* Screenshots for a visual check. The folder is ignored by git. */
export const out =
  fileURLToPath(new URL('../test-output/', import.meta.url)) +
  path.basename(process.argv[1], '.mjs') +
  (process.argv[2] ? '-' + process.argv[2] : '');
fs.mkdirSync(out, { recursive: true });

export const browser = await chromium.launch({ channel: 'chrome' });
export const errs = [];

let passed = 0,
  failed = 0;
export const ok = (name, condition, detail = '') => {
  if (condition) {
    passed++;
    console.log('PASS', name);
  } else {
    failed++;
    console.log('FAIL', name, detail);
  }
};

/* Waits until the parts that move between the year and a month have arrived. */
export const landed = p => p.waitForFunction(() => !document.getAnimations().some(a => a.id === 'fly'));

/* Opens one month (0 to 11), or the year when m is null, and waits until it is drawn. */
export async function openMonth(p, m) {
  const hash = m === null ? '#2027' : '#2027-' + String(m + 1).padStart(2, '0');
  await p.evaluate(h => (location.hash = h), hash);
  await p.waitForFunction(
    ([m, h]) =>
      location.hash === h &&
      document.querySelector('#page').dataset.view === (m === null ? 'year' : 'month') &&
      (m === null || document.querySelector('#stage [data-date]')?.dataset.date.startsWith(h.slice(1))),
    [m, hash],
  );
  await landed(p);
}

/* Export needs an account. Logging in itself is tested in share.mjs, so here it is only written down. */
export const loggedIn = p =>
  p.evaluate(() => {
    try {
      if (JSON.parse(localStorage['moment-share'] ?? '{}').session) return;
      const mail = 'tes@contoh.id',
        { events = [] } = JSON.parse(localStorage['moment-design'] ?? '{}');
      const accounts = { [mail]: { name: 'Tes', digest: true, events, ask: null, view: null, inbox: [] } };
      localStorage['moment-share'] = JSON.stringify({ session: { email: mail, at: Date.now() }, accounts });
    } catch {
      /* Storage is blocked in this test. */
    }
  });

/* The language is in the sheet behind the button in the corner. */
export async function setLang(p, to) {
  await p.click('#me');
  await p.click(`[data-lang=${to}]`);
  await p.waitForFunction(x => document.documentElement.lang === x && !('loading' in document.documentElement.dataset), to);
}

/* Opens the save sheet and waits for its four choices. */
export async function openPrint(p) {
  await loggedIn(p);
  await p.click('#printout');
  await p.waitForSelector('[data-format=device]');
}

/* Asks for the dates as a calendar file, and closes the sheet again. */
export async function calendarFile(p) {
  await openPrint(p);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-format=device]')]);
  const note = await p.innerText('#donetext');
  await p.click('#donesave');
  await p.click('#closeprint');
  return { d, note };
}

/* The date in the open sheet, and choosing another one in its calendar. */
export const noteDate = p => p.evaluate(() => document.querySelector('#pickdays [aria-pressed=true]')?.dataset.pick);
export async function pickDate(p, date) {
  if (await p.isHidden('#picker')) await p.click('#edate');
  for (;;) {
    const by = +date.slice(5, 7) - +(await p.getAttribute('[data-pick]', 'data-pick')).slice(5, 7);
    if (!by) break;
    await p.click(by > 0 ? '#picknext' : '#pickprev');
  }
  await p.click(`[data-pick="${date}"]`);
}

/* Adds photos to the open month: through the placeholder, or through the menu of the first photo. */
export async function addPhotos(p, files) {
  const chooser = p.waitForEvent('filechooser');
  if (await p.isVisible('#photoempty')) await p.click('#photoempty');
  else {
    await p.click('.more >> nth=0');
    await p.click('#photoadd');
  }
  await (await chooser).setFiles(files);
  await p.waitForFunction(() => !document.querySelector('#photoempty:disabled,.more:disabled'));
}

/* Adds an event through the + button. */
export async function typeDate(p, name, date) {
  if (!(await p.isVisible('#note'))) await p.click('#add');
  await p.fill('#ename', name);
  await pickDate(p, date);
  await p.click('#savenote');
}

/* Four events, added by hand. The names are those the page itself knows in both languages. */
export async function addFour(p, lang = 'id') {
  for (const [id, en, date] of [
    ['Ulang Tahun Ibu', "Mom's Birthday", '2027-01-12'],
    ['Hari Jadi', 'Anniversary', '2027-02-14'],
    ['Kumpul Keluarga', 'Family Gathering', '2027-04-21'],
    ['Ulang Tahun Ayah', "Dad's Birthday", '2027-06-02'],
  ])
    await typeDate(p, lang === 'en' ? en : id, date);
}

const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
/* Presses for a moment and follows the fill until it is gone: how far it came, and where it was at the end. */
export async function shortPress(p, selector, ms) {
  await p.hover(selector);
  await p.evaluate(selector => {
    const full = document.querySelector(selector + ' .full'),
      from = performance.now();
    window.fill = [];
    const look = () => {
      fill.push(100 - parseFloat(getComputedStyle(full).clipPath.split(' ')[1] || 0));
      if (performance.now() - from < 1100) requestAnimationFrame(look);
      else window.filled = { most: Math.max(...fill), last: fill.at(-1) };
    };
    window.filled = null;
    look();
  }, selector);
  await p.mouse.down();
  if (ms) await p.waitForTimeout(ms);
  await p.mouse.up();
  return (await p.waitForFunction(() => window.filled)).jsonValue();
}
export async function checkAxe(p, name) {
  /* Halfway through a transition the colours are not the real ones yet. */
  await p.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(a => a.effect?.getComputedTiming().endTime < 2000)
        .map(a => a.finished.catch(() => {})),
    ),
  );
  await p.evaluate(axe);
  /* axe cannot judge text on a gradient, so the light is off while it looks. depth.mjs measures the contrast with the light on. */
  const dark = await p.addStyleTag({
    content: ':root{--face:none!important;--tile:none!important;--sheen:none!important;--dip:none!important;--groove:none!important}',
  });
  const found = await p.evaluate(async () => {
    const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] });
    return r.violations.map(
      v =>
        v.id +
        ': ' +
        v.nodes
          .slice(0, 3)
          .map(n => n.target + ' ' + (n.any[0]?.message || ''))
          .join(' | '),
    );
  });
  await dark.evaluate(e => e.remove());
  ok(name, !found.length, found.join('\n'));
}

/* Deleting is confirmed by holding the button for two seconds. */
export async function holdDelete(p) {
  await p.hover('#deletenote');
  await p.mouse.down();
  await p.waitForSelector('#note', { state: 'hidden' });
  await p.mouse.up();
}

export async function finish() {
  ok('no page errors', !errs.length, errs.join());
  await browser.close();
  server.close();
  console.log(`${passed} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
}
