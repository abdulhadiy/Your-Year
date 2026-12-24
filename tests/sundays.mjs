/* Colour of every date in every format, with holidays on and off. */
import { browser, url, out, errs, ok, finish } from './helpers.mjs';

const c = await browser.newContext({ viewport: { width: 1200, height: 900 } });
await c.addInitScript(() => {
  localStorage['moment-design'] = JSON.stringify({
    events: [
      { name: 'Kumpul Keluarga', date: '2027-03-21' },
      { name: 'Paskah di rumah', date: '2027-03-28' },
    ],
    qty: { wall: 1 },
    month: 2,
  });
});
const p = await c.newPage();
p.on('pageerror', e => errs.push(e.message));
await p.goto(url + '#design');
const r = await p.evaluate(() => {
  const R = 'rgb(163, 34, 24)',
    bad = [];
  let sun = 0;
  for (const o of [true, false]) {
    const h = document.querySelector('#opt-holidays');
    if (h.checked !== o) h.click();
    for (const f of document.querySelectorAll('[data-preview]')) {
      f.click();
      const yr = document.querySelector('#monthbar').hidden;
      for (let m = 0; m < (yr ? 1 : 12); m++) {
        if (!yr) {
          const s = document.querySelector('#month');
          s.value = m;
          s.onchange({ target: s });
        }
        document.querySelectorAll('#stage .cal').forEach((cal, ci) => {
          const mm = yr ? ci : m;
          [...cal.children].forEach((x, i) => {
            if (!x.textContent) return;
            const d = +x.textContent,
              isSun = i < 7 ? i === 0 : new Date(2027, mm, d).getDay() === 0,
              cs = getComputedStyle(x),
              hol = x.classList.contains('hol');
            if (isSun) sun++;
            if ((cs.color === R) !== (isSun || hol)) bad.push([f.dataset.preview, mm, x.textContent]);
            if (i >= 7 && (cs.textDecorationLine === 'underline') !== hol) bad.push(['line', mm, d]);
          });
        });
      }
    }
  }
  document.querySelector('#opt-holidays').click();
  return { sun, bad };
});
ok('Sundays and holidays coloured, underline on holidays only', r.sun > 0 && !r.bad.length, JSON.stringify(r).slice(0, 300));
await p.click('[data-preview=wall]');
await p.selectOption('#month', '2');
await p.locator('#stage').screenshot({ path: out + '/month.png' });
await p.click('[data-preview=poster]');
await p.click('#enlarge');
await p.screenshot({ path: out + '/year.png' });
await finish();
