/* Colour and mark of every date, in the year and in each month. */
import { browser, url, out, errs, ok, openMonth, finish } from './helpers.mjs';

const c = await browser.newContext({ viewport: { width: 1200, height: 900 } });
await c.addInitScript(() => {
  localStorage['moment-design'] = JSON.stringify({
    events: [
      { name: 'Kumpul Keluarga', date: '2027-03-21' },
      { name: 'Paskah di rumah', date: '2027-03-28' },
    ],
    month: 2,
  });
});
const p = await c.newPage();
p.on('pageerror', e => errs.push(e.message));
await p.goto(url);
const check = (p, sel) =>
  p.evaluate(sel => {
    const ink = 'rgb(28, 28, 30)',
      bad = [];
    let sun = 0;
    document.querySelectorAll(sel + ' [data-date]').forEach(b => {
      const cell = b.closest('td') || b,
        cs = getComputedStyle(b.querySelector('.num')),
        isSun = new Date(b.dataset.date + 'T00:00').getDay() === 0,
        hol = cell.classList.contains('hol'),
        joint = cell.classList.contains('joint');
      if (isSun) sun++;
      const own = !!b.closest('.own') || !!b.querySelector('.own'),
        off = hol || joint;
      if ((cs.backgroundColor === ink) !== own) bad.push('circle ' + b.dataset.date);
      if (cs.color !== (own ? 'rgb(255, 255, 255)' : off ? ink : 'rgb(92, 92, 99)')) bad.push('ink ' + b.dataset.date);
      if (!own && +cs.fontWeight !== (off ? 700 : 400)) bad.push('weight ' + b.dataset.date);
    });
    return { sun, bad };
  }, sel);
const year = await check(p, '#yearbox');
ok(
  'year: ordinary dates quiet, days off bold, own dates in a filled circle',
  year.sun === 52 && !year.bad.length,
  JSON.stringify(year).slice(0, 300),
);
const tall = [];
for (const width of [1440, 1200, 800, 375]) {
  await p.setViewportSize({ width, height: 900 });
  await p.waitForFunction(small => !document.querySelector('#yearbox [data-date]') === small, width < 600);
  tall.push(
    ...(await p.evaluate(() =>
      [...document.querySelectorAll('#yearbox .own')]
        .map(e => [innerWidth, e.querySelector('.num').getBoundingClientRect().height, e.getBoundingClientRect().height])
        .filter(([, ring, row]) => ring > row + 0.5),
    )),
  );
}
await p.setViewportSize({ width: 1200, height: 900 });
ok('a circle fits its row', !tall.length, JSON.stringify(tall));
let sun = 0;
const bad = [];
for (let m = 0; m < 12; m++) {
  await openMonth(p, m);
  const r = await check(p, '#stage');
  sun += r.sun;
  bad.push(...r.bad);
}
ok('months: the same', sun === 52 && !bad.length, bad.join());
await openMonth(p, 2);
await p.locator('#stage').screenshot({ path: out + '/month.png' });
await finish();
