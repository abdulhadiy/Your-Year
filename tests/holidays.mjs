/* Holiday dates against the decree, and page fit in one language: node tests/holidays.mjs id|en */
import { browser, url, out, errs, ok, checkAxe, finish } from './helpers.mjs';

const lang = process.argv[2] === 'en' ? 'en' : 'id';
const mk = async (seed, w = 1200) => {
  const c = await browser.newContext({ viewport: { width: w, height: 900 } });
  await c.addInitScript(
    s => {
      if (!localStorage['moment-design']) localStorage['moment-design'] = JSON.stringify(s.seed);
      localStorage['moment-lang'] = JSON.stringify(s.lang);
    },
    { seed, lang },
  );
  const p = await c.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + '#design');
  return p;
};
if (lang === 'id') {
  // typed separately from the decree table, with weekdays
  const A =
      '1/1 Jumat,5/1 Selasa,6/2 Sabtu,8/3 Senin,10/3 Rabu,11/3 Kamis,26/3 Jumat,28/3 Minggu,1/5 Sabtu,6/5 Kamis,17/5 Senin,20/5 Kamis,1/6 Selasa,6/6 Minggu,15/8 Minggu,17/8 Selasa,25/12 Sabtu,26/12 Minggu'.split(
        ',',
      ),
    B = '5/2 Jumat,9/3 Selasa,12/3 Jumat,15/3 Senin,25/3 Kamis,18/5 Selasa,19/5 Rabu,24/12 Jumat'.split(',');
  const p = await mk({ qty: { wall: 1 } });
  const grab = sel =>
    p.evaluate(sel => {
      const o = [],
        D = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      document.querySelector('[data-preview=wall]').click();
      for (let m = 0; m < 12; m++) {
        const s = document.querySelector('#month');
        s.value = m;
        s.onchange({ target: s });
        [...document.querySelectorAll('#stage .cal span')].forEach((x, i) => {
          if (x.matches(sel) || x.querySelector(sel)) o.push(x.textContent + '/' + (m + 1) + ' ' + D[i % 7]);
        });
      }
      return o;
    }, sel);
  let g = await grab('.hol');
  ok('18 holidays match decree incl. weekday', g.join() === A.join(), g.length);
  ok('leave off by default', (await grab('em')).length === 0);
  await p.check('#opt-leave');
  g = await grab('em');
  ok('8 leave days match', g.join() === B.join(), g.length);
  await p.uncheck('#opt-holidays');
  ok('holidays off', (await grab('.hol')).length === 0);
  await p.reload();
  ok('choice survives refresh', !(await p.isChecked('#opt-holidays')) && (await p.isChecked('#opt-leave')));
  await p.check('#opt-holidays');
  await p.selectOption('#month', '2');
  const a = await p.getAttribute('#stage .product', 'aria-label');
  ok('screen reader text', a.includes('10-11 Idul Fitri') && a.includes('Cuti bersama 9, 12, 15, 25'), a);
  await checkAxe(p, 'axe');
  await p.click('.steps [data-go=order]');
  await p.waitForSelector('#summary', { state: 'visible' });
  ok('summary', (await p.innerText('#summary')).includes('Hari libur nasional, Cuti bersama'));
}
// worst case fit: heavy events, both lists, with and without photo
const heavy = [];
for (let m = 1; m < 13; m++)
  for (let d = 1; d < 9; d++) heavy.push({ name: 'W'.repeat(28), date: `2027-${String(m).padStart(2, 0)}-0${d}` });
for (const w of [1200, 320])
  for (const ev of [heavy, []]) {
    const q = await mk({ events: ev, qty: { wall: 1 }, holidays: true, leave: true }, w);
    for (const ph of [0, 1, 4]) {
      if (ph) {
        const u = Buffer.from(
          await q.evaluate(() => {
            const k = document.createElement('canvas');
            k.width = 900;
            k.height = 700;
            return k.toDataURL('image/jpeg').split(',')[1];
          }),
          'base64',
        );
        const missing = ph - (await q.locator('#stage .photos img').count());
        await q.setInputFiles('#photofile', Array(missing).fill({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: u }));
        await q.waitForFunction(n => document.querySelectorAll('#stage .photos img').length === n, ph);
      }
      const x = await q.evaluate(() => {
        const o = [],
          min = {};
        for (const f of document.querySelectorAll('[data-preview]')) {
          f.click();
          for (let m = 0; m < 12; m++) {
            const s = document.querySelector('#month');
            s.value = m;
            s.onchange({ target: s });
            const h = document.querySelector('#stage .sheet').getBoundingClientRect(),
              a = document.querySelector('#stage .art').getBoundingClientRect(),
              W = document.querySelector('#stage .product').getBoundingClientRect().width;
            const k = f.dataset.preview;
            min[k] = Math.min(min[k] ?? 999, Math.round((a.height / W) * 100));
            if (
              [...document.querySelectorAll('#stage .pad')].some(
                e => e.scrollHeight > e.clientHeight + 1 || e.getBoundingClientRect().bottom > h.bottom + 1,
              )
            )
              o.push(k + m);
          }
        }
        return { o, min };
      });
      ok(`fit w${w} events${ev.length} photo${ph}`, !x.o.length && Object.values(x.min).every(v => v >= 9), JSON.stringify(x));
    }
  }
// shots
if (lang === 'id') {
  const z = await mk({
    events: [
      { name: 'Ulang Tahun Ibu', date: '2027-03-10' },
      { name: 'Kumpul Keluarga', date: '2027-03-21' },
    ],
    qty: { wall: 1 },
    holidays: true,
    leave: true,
    month: 2,
  });
  for (const [k, t] of [
    ['wall', 'minimal'],
    ['desk', 'travel'],
  ]) {
    await z.click(`[data-preview=${k}]`);
    await z.check(`input[value=${t}]`);
    await z.locator('#stage').screenshot({ path: `${out}/p-${k}.png` });
  }
  await z.click('#enlarge');
  await z.locator('#zoombody .product').screenshot({ path: out + '/zoom.png' });
  await z.keyboard.press('Escape');
  await z.locator('#holidaybox').screenshot({ path: out + '/box.png' });
}
await finish();
