/* Dark mode: follows the device, readable in every state, glass over any photo, and light print files. */
import { readFile } from 'node:fs/promises';
import { browser, url, out, errs, ok, checkAxe, openMonth, openPrint, openMore, addPhotos, finish } from './helpers.mjs';

const events = [
  { name: 'Ulang Tahun Ibu', date: '2027-01-12' },
  { name: 'Kumpul Keluarga', date: '2027-04-21' },
];
const open = async (w, h, colorScheme, seed = { events }) => {
  const c = await browser.newContext({ viewport: { width: w, height: h }, colorScheme, acceptDownloads: true });
  await c.addInitScript(s => (localStorage['moment-design'] ??= JSON.stringify(s)), seed);
  const p = await c.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  return p;
};
const page = p => p.evaluate(() => getComputedStyle(document.body).backgroundColor);

async function states(w, h) {
  const tag = 'dark ' + w;
  const empty = await open(w, h, 'dark', { events: [] });
  await checkAxe(empty, `${tag}: axe empty`);
  await empty.click('#add');
  await empty.click('#savenote');
  await checkAxe(empty, `${tag}: axe errors`);
  const p = await open(w, h, 'dark');
  await checkAxe(p, `${tag}: axe year`);
  await p.screenshot({ path: `${out}/${w}-year.png` });
  await openPrint(p);
  await checkAxe(p, `${tag}: axe print sheet`);
  await p.screenshot({ path: `${out}/${w}-print.png` });
  await Promise.all([p.waitForEvent('download'), p.click('[data-format=mini]')]);
  await p.waitForSelector('#done[open]');
  await checkAxe(p, `${tag}: axe after saving`);
  await p.screenshot({ path: `${out}/${w}-saved.png` });
  await p.click('#donesave');
  await p.click('#closeprint');
  await openMonth(p, 3);
  const jpg = await p.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 900, height: 900 }),
      g = c.getContext('2d');
    g.fillStyle = '#d9a03b';
    g.fillRect(0, 0, 900, 900);
    return c.toDataURL('image/jpeg').split(',')[1];
  });
  const file = { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpg, 'base64') };
  await checkAxe(p, `${tag}: axe placeholder`);
  await addPhotos(p, [file, file, file]);
  await p.waitForFunction(() => document.querySelectorAll('#stage .photos img').length === 3);
  await checkAxe(p, `${tag}: axe month with photos`);
  await p.screenshot({ path: `${out}/${w}-month.png`, fullPage: true });
  await p.click('#stage [data-date="2027-04-21"]');
  await checkAxe(p, `${tag}: axe note for a date`);
  await p.screenshot({ path: `${out}/${w}-date.png` });
  await p.click('#cancelnote');
  await checkAxe(p, `${tag}: axe chosen date`);
  await p.click('#stage [data-date="2027-04-21"]');
  await p.click('#notelist button');
  await checkAxe(p, `${tag}: axe note`);
  await p.screenshot({ path: `${out}/${w}-note.png` });
  await p.evaluate(() => document.querySelector('#deletenote').click());
  await checkAxe(p, `${tag}: axe question`);
}

/* Contrast from the tokens, with glass laid over pure black and pure white, the worst a photo can be. */
async function contrast(scheme) {
  const p = await open(1200, 850, scheme);
  const low = await p.evaluate(() => {
    const css = getComputedStyle(document.documentElement),
      g = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
    const mix = (...layers) => {
      g.clearRect(0, 0, 1, 1);
      for (const l of layers) {
        g.fillStyle = l.startsWith('--') ? css.getPropertyValue(l).trim() : l;
        g.fillRect(0, 0, 1, 1);
      }
      return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const light = rgb => {
      const [r, g, b] = rgb.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => {
      const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
      return (x + 0.05) / (y + 0.05);
    };
    const checks = [];
    for (const under of ['#000', '#fff']) {
      checks.push([4.5, '--ink', under, '--glass'], [4.5, '--tint-press', under, '--glass', '--press']);
      for (const t of ['--ink', '--muted', '--error']) checks.push([4.5, t, under, '--glass-text']);
      checks.push([4.5, '--error', under, '--glass-text', '--fill']);
    }
    for (const t of ['--ink', '--muted']) checks.push([4.5, t, '--break']);
    for (const b of ['--solid', '--solid-hover', '--solid-press']) checks.push([4.5, '--on-solid', b]);
    checks.push([4.5, '--on-solid', '--muted']);
    for (const b of ['--fill', '--fill-hover', '--fill-press'])
      checks.push([4.5, b === '--fill-press' ? '--tint-press' : '--tint', '--paper', b]);
    for (const b of ['--paper', '--bg']) checks.push([3, '--control', b], [3, '--tint', b], [3, '--solid', b]);
    return checks
      .map(([min, front, ...back]) => [min, ratio(mix(...back, front), mix(...back)), front, back.join('+')])
      .filter(([min, got]) => got < min)
      .map(c => c.join(' '));
  });
  ok(`${scheme}: contrast of text, controls and glass`, !low.length, low.join(' | '));
}

async function device() {
  const p = await open(1200, 850, 'light');
  const day = await page(p);
  await p.click('#add');
  await p.fill('#ename', 'draf');
  await p.emulateMedia({ colorScheme: 'dark' });
  ok('switches with the device', day === 'rgb(242, 242, 247)' && (await page(p)) === 'rgb(12, 12, 14)', day + ' ' + (await page(p)));
  ok('without losing what was typed', (await p.isVisible('#note')) && (await p.inputValue('#ename')) === 'draf');
  await p.keyboard.press('Escape');
  await p.click('#askyes');
  await openMonth(p, 3);
  const image = async () => {
    await openPrint(p);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-format=mini]')]);
    await p.waitForSelector('#done[open]');
    await p.click('#donesave');
    await p.click('#closeprint');
    return readFile(await d.path());
  };
  const dark = await image();
  await p.emulateMedia({ colorScheme: 'light' });
  ok('the print file is the same light one', dark.equals(await image()));
}
/* The choice under the language: at once, kept, and the same colours as the device would give. */
async function choice() {
  const p = await open(375, 812, 'light'),
    q = await open(375, 812, 'dark');
  const look = p =>
    p.evaluate(() =>
      [...getComputedStyle(document.documentElement)]
        .filter(k => k.startsWith('--') || k === 'color-scheme')
        .map(k => k + getComputedStyle(document.documentElement).getPropertyValue(k))
        .join(';'),
    );
  const bar = p =>
    p.evaluate(() =>
      [...document.querySelectorAll('meta[name=theme-color]')]
        .filter(m => matchMedia(m.media).matches)
        .map(m => m.content)
        .join(),
    );
  const pick = async (p, mode) => {
    if (await p.isHidden('#sharesheet')) {
      await p.click('#me');
      await openMore(p);
    }
    await p.click(`[data-mode=${mode}]:not(html)`);
  };
  const day = await page(p),
    night = await page(q);
  await p.click('#me');
  await openMore(p);
  ok('the look follows the device at first', (await p.getAttribute('button[data-mode=auto]', 'aria-pressed')) === 'true' && day !== night);
  ok(
    'it stands right under the language',
    await p.evaluate(() =>
      document.querySelector('button[data-lang]').closest('.row').nextElementSibling.contains(document.querySelector('button[data-mode]')),
    ),
  );
  await checkAxe(p, 'the look: axe light');
  await pick(p, 'dark');
  ok('dark at once, and the sheet stays open', (await page(p)) === night && (await p.isVisible('#sharesheet')));
  ok('all the colours are those of a dark device', (await bar(p)) === (await bar(q)) && (await bar(p)) === '#0c0c0e');
  await checkAxe(p, 'the look: axe dark');
  await p.screenshot({ path: `${out}/choice.png` });
  await p.reload();
  ok('kept after a reload', (await page(p)) === night);
  await p.emulateMedia({ colorScheme: 'dark' });
  await pick(p, 'light');
  ok('light on a dark device', (await page(p)) === day && (await bar(p)) === '#f2f2f7');
  await pick(p, 'auto');
  ok(
    'and back to the device',
    (await page(p)) === night && (await look(p)).replace(/color-scheme[^;]*/, '') === (await look(q)).replace(/color-scheme[^;]*/, ''),
  );
}
await Promise.all(
  [states(1200, 850), states(375, 812), contrast('light'), contrast('dark'), device(), choice()].map(q =>
    q.catch(e => ok('suite finished', false, e.message.slice(0, 600))),
  ),
);
await finish();
