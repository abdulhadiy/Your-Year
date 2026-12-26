/* Holiday dates against the decree, and page fit */
import { browser, url, out, errs, ok, checkAxe, openMonth, finish } from './helpers.mjs';

const mk = async (seed, w = 1200) => {
  const c = await browser.newContext({ viewport: { width: w, height: 900 } });
  await c.addInitScript(
    s => {
      if (!localStorage['moment-design']) localStorage['moment-design'] = JSON.stringify(s.seed);
    },
    { seed },
  );
  const p = await c.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + '#2027-01');
  return p;
};
{
  // typed separately from the decree table, with weekdays
  const A =
      '1/1 Jumat,5/1 Selasa,6/2 Sabtu,8/3 Senin,10/3 Rabu,11/3 Kamis,26/3 Jumat,28/3 Minggu,1/5 Sabtu,6/5 Kamis,17/5 Senin,20/5 Kamis,1/6 Selasa,6/6 Minggu,15/8 Minggu,17/8 Selasa,25/12 Sabtu,26/12 Minggu'.split(
        ',',
      ),
    B = '5/2 Jumat,9/3 Selasa,12/3 Jumat,15/3 Senin,25/3 Kamis,18/5 Selasa,19/5 Rabu,24/12 Jumat'.split(',');
  const p = await mk({});
  const grab = async sel => {
    await openMonth(p, 0);
    return p.evaluate(sel => {
      const o = [],
        D = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      for (let m = 0; m < 12; m++) {
        if (m) document.querySelector('#next').click();
        [...document.querySelectorAll('#stage .grid td')].forEach((x, i) => {
          if (x.matches(sel)) o.push(x.firstChild.textContent + '/' + (m + 1) + ' ' + D[i % 7]);
        });
      }
      return o;
    }, sel);
  };
  let g = await grab('.hol');
  ok('18 holidays match decree incl. weekday', g.join() === A.join(), g.length);
  g = await grab('.joint');
  ok('8 leave days match', g.join() === B.join(), g.length);
  // the same dates in the year, by their labels
  await openMonth(p, null);
  const year = sel =>
    p.locator('#yearbox ' + sel).evaluateAll(l => l.map(b => +b.dataset.date.slice(8) + '/' + +b.dataset.date.slice(5, 7)).join());
  const days = list => list.map(x => x.split(' ')[0]).join();
  ok('the year marks the same dates', (await year('.hol')) === days(A) && (await year('.joint')) === days(B));
  ok(
    'and names them',
    (await p.getAttribute('[data-date="2027-03-10"]', 'aria-label')) === '10 Maret, Idul Fitri 1448 Hijriah, Libur panjang',
  );
  await openMonth(p, 2);
  const a = await p.innerText('#stage .grid');
  ok('names in the dates', a.includes('Idul Fitri') && a.split('Cuti bersama').length === 5, a);
  await checkAxe(p, 'axe');
}
// worst case: long names on many dates, with photos and both lists
const events = [];
for (let m = 1; m < 13; m++)
  for (let d = 1; d < 29; d += 3)
    events.push({ name: 'W'.repeat(28), date: `2027-${String(m).padStart(2, 0)}-${String(d).padStart(2, 0)}` });
for (const w of [1200, 800, 320]) {
  const q = await mk({ events }, w);
  const bad = [];
  for (let m = 0; m < 12; m++) {
    await openMonth(q, m);
    bad.push(
      ...(await q.evaluate(() =>
        [...document.querySelectorAll('#stage td *')]
          // inside the dates a name may be cut on wide screens: the list beside the calendar has all of it
          .filter(
            e => e.offsetParent && !e.closest('.names') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display === 'block',
          )
          .map(e => e.className + ' ' + e.textContent),
      )),
    );
  }
  ok(
    `long names fit w${w}`,
    !bad.length && (await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth)),
    bad.slice(0, 3).join(),
  );
  await q.screenshot({ path: `${out}/long-${w}.png`, fullPage: true });
}
const phone = await mk({ events: [{ name: 'Acara', date: '2027-01-11' }] }, 375);
await openMonth(phone, 0);
await phone.waitForTimeout(150);
ok('no count over the dates on a phone', (await phone.locator('#stage td[data-more]').count()) === 0);
const many = await mk({ events: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ name: 'Acara ' + i, date: '2027-04-14' })) }, 1200);
await openMonth(many, 3);
await many.waitForFunction(() => document.querySelector('#stage td[data-more]'));
const linesOf = page =>
  page.locator('#stage td:has([data-date="2027-04-14"])').evaluate(td => {
    const box = td.querySelector('.names').getBoundingClientRect(),
      seen = [...td.querySelectorAll('.names small')].filter(x => x.offsetHeight);
    return {
      words: seen.map(x => x.textContent),
      cut: seen.some(x => x.getBoundingClientRect().bottom > Math.min(box.bottom, td.getBoundingClientRect().bottom) + 1),
      rows: new Set(seen.map(x => Math.round(x.getBoundingClientRect().top))).size,
    };
  });
for (const [w, h, rows] of [
  [1200, 1000, 3],
  [1280, 720, 2],
  [900, 600, 1],
  [700, 900, 3],
]) {
  await many.setViewportSize({ width: w, height: h });
  await many.waitForTimeout(200);
  const { words, cut, rows: used } = await linesOf(many),
    names = words.slice(0, -1);
  ok(
    `${w}x${h}: at most three lines, and the last one counts the other events`,
    used === rows && !cut && names.length === Math.max(1, rows - 1) && words.at(-1) === `+${8 - names.length}`,
    `${used}: ${words}`,
  );
}
await finish();
