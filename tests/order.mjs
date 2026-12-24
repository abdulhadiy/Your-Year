/* The whole order flow in one language: node tests/order.mjs id|en */
import { browser, url, out, errs, ok, checkAxe, finish } from './helpers.mjs';

const lang = process.argv[2] === 'en' ? 'en' : 'id';
const T = {
  id: {
    name: 'nama',
    date: 'tanggal',
    year: 'Pilih tanggal di tahun 2027.',
    twice: 'sudah',
    example: 'Ulang Tahun Ibu',
    subtotal: 'Rp 447.000',
    total: 'Rp 472.000',
    place: 'Buat pesanan',
  },
  en: {
    name: 'name',
    date: 'date',
    year: 'Choose a date in 2027.',
    twice: 'already',
    example: "Mom's Birthday",
    subtotal: 'Rp 447,000',
    total: 'Rp 472,000',
    place: 'Place order',
  },
}[lang];

const mk = async (w, h, seed) => {
  const c = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
  await c.addInitScript(l => {
    localStorage['moment-lang'] = JSON.stringify(l);
  }, lang);
  if (seed)
    await c.addInitScript(s => {
      if (!localStorage['moment-design']) localStorage['moment-design'] = JSON.stringify(s);
    }, seed);
  const p = await c.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() == 'error' && errs.push(m.text()));
  p.on('dialog', d => {
    errs.push('alert');
    d.accept();
  });
  await p.goto(url);
  return p;
};
const ev = [
  ["Mom's Birthday", '01-12'],
  ['Anniversary', '02-14'],
  ['Family Gathering', '04-21'],
  ["Dad's Birthday", '06-02'],
].map(([name, d]) => ({ name, date: '2027-' + d }));
const act = p => p.evaluate(() => document.activeElement.id || document.activeElement.textContent.slice(0, 40));
async function flow() {
  const p = await mk(1200, 850);
  const t = async s => await p.locator(s).innerText();
  ok('empty state', await p.isVisible('#dempty'));
  await checkAxe(p, 'axe step1 empty');
  await p.click('#addform button');
  ok('empty errors', (await t('#ename-e')).includes(T.name) && (await t('#edate-e')).includes(T.date), await act(p));
  const x = '<img src=x onerror=__x=1>';
  await p.fill('#ename', x);
  await p.fill('#edate', '2030-03-05');
  await p.click('#addform button');
  ok('2030 rejected', (await t('#edate-e')) === T.year);
  await p.fill('#edate', '2027-03-05');
  await p.click('#addform button');
  await p.waitForTimeout(200);
  ok('html is text', (await t('#datelist .n')) === x && !(await p.evaluate(() => window.__x)));
  await p.fill('#ename', x);
  await p.fill('#edate', '2027-03-05');
  await p.click('#addform button');
  ok('duplicate rejected', (await t('#edate-e')).includes(T.twice));
  await p.click('#datelist button');
  ok('remove + focus', await p.isVisible('#dempty'), await act(p));
  await p.click('#examples');
  ok('examples', (await p.locator('#datelist li').count()) === 4);
  await p.evaluate(() => scrollTo(0, 9999));
  await p.click('.nav [data-go=design]:visible');
  await p.waitForTimeout(150);
  ok('scroll top + h1 focus', await p.evaluate(() => scrollY === 0 && document.activeElement.tagName === 'H1'));
  for (const f of ['desk', 'wall']) {
    await p.click(`[data-preview=${f}]`);
    const r = await p.evaluate(() => {
      const s = document.querySelector('#stage .sheet'),
        r = s.getBoundingClientRect(),
        q = s.querySelector('.pad');
      return {
        ratio: +(r.width / r.height).toFixed(3),
        clip: [...s.querySelectorAll('.pad')].some(
          e => e.scrollHeight > e.clientHeight + 1 || e.getBoundingClientRect().bottom > r.bottom + 1,
        ),
        art: s.querySelector('.art').getBoundingClientRect().height | 0,
        sel: document.querySelectorAll('#formats input:checked').length,
      };
    });
    const want = { desk: 1.4, wall: 0.707 }[f];
    ok('preview ' + f, Math.abs(r.ratio - want) < 0.01 && !r.clip && r.sel === 1 && r.art > 15, JSON.stringify(r));
  }
  ok('only wall and desk offered', (await p.locator('#formats li').count()) === 2);
  ok('name printed', (await t('#stage')).includes(T.example));
  for (let i = 0; i < 11; i++) await p.click('#next');
  ok('next to Dec, focus kept', (await p.inputValue('#month')) === '11' && (await p.isDisabled('#next')), await act(p));
  await p.click('#prev');
  await p.selectOption('#month', '4');
  await p.focus('input[name=theme]:checked');
  await p.keyboard.press('ArrowRight');
  ok('theme by keyboard keeps focus', (await p.evaluate(() => document.activeElement.value)) === 'botanical');
  await p.click('#enlarge');
  ok('dialog open', await p.isVisible('#zoom'));
  await checkAxe(p, 'axe dialog');
  await p.keyboard.press('Escape');
  ok('Esc closes, focus back', !(await p.isVisible('#zoom')), await act(p));
  await p.click('#enlarge');
  await p.click('#closezoom');
  await p.uncheck('#f-wall');
  await p.click('.nav [data-go=order]:visible');
  await p.waitForTimeout(100);
  ok('no format blocked inline', (await t('#format-e')).length > 0, await act(p));
  await p.check('#f-wall');
  await p.check('#f-desk');
  await p.click('#row-desk .qty button:last-child');
  ok('subtotal 189+2x129', (await t('#running')) === T.subtotal, await t('#running'));
  await checkAxe(p, 'axe step2');
  await p.click('.nav [data-go=order]:visible');
  await p.click('text=' + T.place);
  ok('6 errors', (await t('#errbox')).startsWith('6'), await act(p));
  await checkAxe(p, 'axe step3 errors');
  const v = { name: 'Budi "B" X', phone: 'abc', email: 'abc', address: 'Jl. A <b>', city: 'X', postal: 'abc' };
  for (const k in v) await p.fill('#' + k, v[k]);
  await p.click('text=' + T.place);
  ok('abc rejected', (await t('#errbox')).startsWith('3'));
  await p.fill('#phone', '0812 0000 0000');
  await p.fill('#email', 'a@example.com');
  await p.fill('#postal', '12345');
  await p.check('input[value=express]');
  await p.check('input[value=qris]');
  ok('quotes kept', (await p.inputValue('#name')) === v.name);
  await p.reload();
  ok(
    'refresh keeps all',
    (await p.inputValue('#name')) === v.name && (await t('#summary')).includes(T.total) && (await p.isVisible('#orderform')),
  );
  await p.goBack();
  await p.waitForTimeout(150);
  ok('browser back', await p.isVisible('#themes'));
  await p.goForward();
  await p.waitForTimeout(150);
  await p.click('text=' + T.place);
  await p.waitForTimeout(150);
  ok('confirmation', (await p.isVisible('#receipt')) && (await t('#receipt')).includes('QRIS'));
  await checkAxe(p, 'axe done');
  await p.screenshot({ path: out + '/done.png' });
  ok('contact cleared', await p.evaluate(() => !sessionStorage['moment-contact']));
  await p.click('#again');
  await p.waitForTimeout(150);
  ok('again resets', (await p.locator('#formats input:checked').count()) === 1 && (await p.locator('input[value=minimal]').isChecked()));
}
async function months() {
  // every month x format, heavy data, no clipping
  const heavy = [];
  for (let m = 1; m < 13; m++)
    for (let d = 1; d < 9; d++) heavy.push({ name: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWW', date: `2027-${String(m).padStart(2, 0)}-0${d}` });
  const p = await mk(1200, 900, { events: heavy, qty: { wall: 1 } });
  await p.click('.steps [data-go=design]');
  const bad = await p.evaluate(() => {
    const o = [];
    for (const f of document.querySelectorAll('[data-preview]')) {
      f.click();
      for (let m = 0; m < 12; m++) {
        const s = document.querySelector('#month');
        s.value = m;
        s.onchange({ target: s });
        const h = document.querySelector('#stage .sheet').getBoundingClientRect();
        if (
          [...document.querySelectorAll('#stage .pad')].some(
            e =>
              e.getBoundingClientRect().bottom > h.bottom + 1 ||
              e.getBoundingClientRect().right > h.right + 1 ||
              e.scrollWidth > e.clientWidth + 1,
          )
        )
          o.push(f.dataset.preview + m);
        const n = document.querySelectorAll('#stage .cal span').length;
      }
    }
    return o;
  });
  ok('24 heavy previews fit', !bad.length, bad.join());
  const cal = await p.evaluate(() => {
    document.querySelector('[data-preview=wall]').click();
    for (let m = 0; m < 12; m++) {
      const s = document.querySelector('#month');
      s.value = m;
      s.onchange({ target: s });
      const c = [...document.querySelectorAll('#stage .cal span')];
      for (let d = 1; d <= new Date(2027, m + 1, 0).getDate(); d++) {
        const i = c.findIndex(x => x.textContent == d);
        if (i % 7 !== new Date(2027, m, d).getDay()) return m + '/' + d;
      }
      if (c.filter(x => x.textContent).length !== new Date(2027, m + 1, 0).getDate()) return 'count' + m;
    }
    return 'ok';
  });
  ok('weekdays correct', cal === 'ok', cal);
}
// a design saved before the poster, book and magnet were removed
async function removedFormats() {
  const p = await mk(1200, 850, { events: ev, qty: { poster: 2, book: 1, desk: 1 }, active: 'poster' });
  await p.click('.steps [data-go=design]');
  ok(
    'removed formats dropped from a saved design',
    (await p.locator('#stage .wall').count()) === 1 && /129[.,]000/.test(await p.innerText('#running')),
    await p.innerText('#running'),
  );
}
async function shots(w, h, tag) {
  const p = await mk(w, h, { events: ev, qty: { wall: 1, desk: 2 }, theme: 'botanical' });
  for (const s of ['dates', 'design', 'order']) {
    await p.click(`.steps [data-go=${s}]`);
    await p.waitForTimeout(150);
    const o = await p.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: innerWidth,
      small: [...document.querySelectorAll('button,select,input:not([type=radio]):not([type=checkbox]),textarea,label.radio')]
        .filter(e => e.offsetParent && (e.offsetHeight < 44 || e.offsetWidth < 44))
        .map(e => e.textContent.trim() || e.id),
    }));
    ok(`${tag} ${s} overflow/targets`, o.sw <= o.iw && !o.small.length, JSON.stringify(o));
    await p.screenshot({ path: `${out}/${tag}-${s}.png`, fullPage: true });
  }
  if (tag == 'd') {
    await p.click('.steps [data-go=design]');
    for (const [f, t] of [
      ['wall', 'minimal'],
      ['desk', 'travel'],
    ]) {
      await p.click(`[data-preview=${f}]`);
      await p.check(`input[value=${t}]`);
      await p.locator('#stage').screenshot({ path: `${out}/p-${f}.png` });
    }
  }
}
await Promise.all(
  [flow(), months(), removedFormats(), shots(1200, 850, 'd'), shots(375, 812, 'm'), shots(320, 640, 'xs')].map(q =>
    q.catch(e => ok('suite finished', false, e.message.slice(0, 600))),
  ),
);
await finish();
