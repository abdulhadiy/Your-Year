/* Marking dates in the year and in a month */
import { browser, url, out, errs, ok, checkAxe, typeDate, pickDate, noteDate, openMonth, finish, holdDelete, addFour } from './helpers.mjs';

const T = { name: 'nama', twice: 'sudah', example: 'Ulang Tahun Ibu' };

const mk = async (w, h, seed) => {
  const c = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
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
  ok('empty state', (await p.isVisible('#guide')) && (await p.isHidden('#dempty')));
  await checkAxe(p, 'axe year empty');
  await p.click('#add');
  await checkAxe(p, 'axe note, typed date');
  await p.click('#savenote');
  ok('empty name is explained', (await t('#ename-e')).includes(T.name) && (await act(p)) === 'ename', await act(p));
  const x = '<img src=x onerror=__x=1>';
  await checkAxe(p, 'axe note, error');
  await p.fill('#ename', x);
  await pickDate(p, '2027-03-05');
  await p.click('#savenote');
  await p.waitForTimeout(200);
  ok('html is text', (await t('#datelist .n')) === x && !(await p.evaluate(() => window.__x)));
  await typeDate(p, x, '2027-03-05');
  ok('duplicate rejected', (await t('#ename-e')).includes(T.twice) && (await p.locator('#datelist li').count()) === 1);
  await p.keyboard.press('Escape');
  await p.click('#askyes');
  await p.click('#datelist button');
  await holdDelete(p);
  ok('no second welcome after deleting everything', (await p.innerText('#guidecount')).includes('2') && (await p.isVisible('#nodates')));
  ok(
    'the empty list says what is missing and what to do, in the middle of its card',
    /Belum ada acara\s+Pilih tanggal|No events yet\s+Choose a date/.test(await p.innerText('#nodates')) &&
      (await p.locator('#nodates .blankart[aria-hidden=true]').count()) === 1 &&
      (await p.evaluate(() => {
        const a = document.querySelector('#nodates').getBoundingClientRect(),
          b = document.querySelector('#mine').getBoundingClientRect();
        return Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < 1 && a.bottom < document.querySelector('#add').getBoundingClientRect().top;
      })),
  );
  ok('delete + focus', (await p.isVisible('#dempty')) && (await act(p)) === 'add', await act(p));
  await addFour(p);
  ok('four events', (await p.locator('#datelist li').count()) === 4);
  ok(
    'year shows 365 dates, one tab stop',
    (await p.locator('#yearbox [data-date]').count()) === 365 && (await p.locator('#yearbox [data-date][tabindex="0"]').count()) === 1,
  );
  await p.focus('[data-date="2027-08-17"]');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#note', { state: 'visible' });
  ok('a new event starts on the chosen date', (await noteDate(p)) === '2027-08-25' && (await act(p)) === 'ename');
  await p.fill('#ename', 'Reuni');
  await p.keyboard.press('Enter');
  await openMonth(p, null);
  ok('new date is circled in the year', (await p.getAttribute('[data-date="2027-08-25"]', 'class')).includes('own'));
  await checkAxe(p, 'axe year filled');
  await p.locator('#datelist button').last().click();
  await holdDelete(p);
  await p.evaluate(() => scrollTo(0, 9999));
  await p.evaluate(() => document.querySelector('#yearbox [data-month="0"]').click());
  await p.waitForTimeout(150);
  ok('scroll top, focus on the title', await p.evaluate(() => scrollY === 0 && document.activeElement.matches('h1 button')));
  ok('marked name in the calendar', (await t('#stage .grid')).includes(T.example));
  for (let i = 0; i < 11; i++) await p.click('#next');
  ok(
    'next to Dec, focus kept',
    (await t('#pvmonth')) === 'Desember 2027' && (await p.isDisabled('#next')) && (await act(p)) === 'prev',
    await act(p),
  );
  await checkAxe(p, 'axe month');
  ok(
    'one screen: no steps, tabs, choices about holidays, prices or order form',
    (await p.locator('.steps,[data-step],[role=tab],input[type=checkbox],[name=theme],.art,.qty,form[id=orderform]').count()) === 0 &&
      !/Rp ?\d/.test(await p.evaluate(() => document.body.textContent)),
  );
  await p.reload();
  ok('refresh keeps the month', (await p.isVisible('#stage')) && (await p.innerText('#pvmonth')).startsWith('Des'));
  await p.goBack();
  await p.waitForTimeout(150);
  ok('browser back leads to the year in one step', (await p.isVisible('#yearbox')) && (await p.locator('#datelist li').count()) === 4);
}
async function months() {
  const p = await mk(1200, 900, {});
  // the small months of the year, then the large ones
  const small = await p.evaluate(() =>
    [...document.querySelectorAll('#yearbox .days')].every((box, m) => {
      const c = [...box.children].map(x => x.textContent);
      return c.filter(Boolean).length === new Date(2027, m + 1, 0).getDate() && c.indexOf('1') === new Date(2027, m, 1).getDay();
    }),
  );
  ok('weekdays correct in the year', small);
  for (const [w, h] of [
    [1200, 900],
    [1100, 560],
    [900, 600],
    [700, 900],
    [375, 780],
    [320, 640],
  ]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(150);
    const bad = await p.evaluate(() => {
      const wrong = [];
      document.querySelectorAll('#yearbox .dows').forEach((row, m) => {
        const box = row.nextElementSibling,
          mid = e => {
            const r = e.getBoundingClientRect();
            return r.left + r.width / 2;
          };
        if ([...row.children].map(x => x.textContent).join('') !== 'MSSRKJS') wrong.push(m + ' letters');
        if ([...row.children].some((x, i) => Math.abs(mid(x) - mid(box.children[i])) > 1)) wrong.push(m + ' columns');
        if (row.getBoundingClientRect().bottom > box.getBoundingClientRect().top + 1) wrong.push(m + ' overlap');
      });
      const size = parseFloat(getComputedStyle(document.querySelector('#yearbox .num')).fontSize);
      if (size < 9) wrong.push('size ' + size);
      return document.querySelectorAll('#yearbox .dows').length === 12 ? wrong : ['missing'];
    });
    ok(`${w}x${h}: every month of the year names its weekdays above the right dates`, !bad.length, bad.slice(0, 4).join());
  }
  await p.setViewportSize({ width: 1200, height: 900 });
  await openMonth(p, 0);
  const cal = await p.evaluate(() => {
    for (let m = 0; m < 12; m++) {
      if (m) document.querySelector('#next').click();
      const c = [...document.querySelectorAll('#stage .grid td')].map(x => x.firstChild?.textContent);
      const last = new Date(2027, m + 1, 0).getDate();
      for (let d = 1; d <= last; d++) if (c.indexOf(String(d)) % 7 !== new Date(2027, m, d).getDay()) return m + '/' + d;
      if (c.filter(Boolean).length !== last) return 'count' + m;
    }
    return 'ok';
  });
  ok('weekdays correct', cal === 'ok', cal);
}
// a calendar saved by the print version, and a broken one
async function oldSaved() {
  const old = { events: ev, qty: { wall: 1, desk: 2 }, active: 'desk', theme: 'kawung', month: 5, holidays: true, leave: false };
  const p = await mk(1200, 850, old);
  ok('print version still opens, on the year', (await p.locator('#datelist li').count()) === 4 && (await p.isVisible('#yearbox')));
  const q = await mk(1200, 850, { events: 'x', skip: [1, null], layouts: 5, month: 99 });
  await openMonth(q, 0);
  ok('broken saved data still opens', await q.isVisible('.grid'));
  // the two-step version could turn holidays, collective leave and suggestions off
  const s = await mk(1200, 850, { events: [], holidays: false, leave: false, skip: ['2027-03-06/2027-03-15'] });
  ok(
    'choices of the two-step version are ignored',
    (await s.locator('#yearbox .hol').count()) === 18 &&
      (await s.locator('#yearbox .joint').count()) === 8 &&
      (await s.locator('#yearbox .off').count()) > 40,
  );
}
async function shots(w, h, tag) {
  const p = await mk(w, h, { events: ev });
  for (const [s, m] of [
    ['year', null],
    ['month', 0],
  ]) {
    await openMonth(p, m);
    await p.waitForTimeout(150);
    const o = await p.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: innerWidth,
      small: [...document.querySelectorAll('button,select,input:not([type=radio]):not([type=checkbox]),textarea,label.radio')]
        // dates in the year grid may be 24px on wide screens, 44px on phones
        .filter(
          e =>
            e.offsetParent &&
            (c => [c.offsetHeight, c.offsetWidth])(e.closest('td') || e).some(
              x => x < (innerWidth > 600 && e.closest('#yearbox') ? 24 : 44),
            ),
        )
        .map(e => e.textContent.trim() || e.id),
    }));
    ok(`${tag} ${s} overflow/targets`, o.sw <= o.iw && !o.small.length, JSON.stringify(o));
    await p.screenshot({ path: `${out}/${tag}-${s}.png`, fullPage: true });
  }
}
/* The calendar in the sheet: only 2027, usable with the keyboard, large enough for a thumb. */
async function picker() {
  const p = await mk(375, 812);
  await p.click('#add');
  const state = () => p.evaluate(() => [pickprev.disabled, picknext.disabled, document.activeElement.dataset.pick].join());
  ok('open for a new event, starts in January 2027', (await p.isVisible('#picker')) && (await state()).startsWith('true,false'));
  await pickDate(p, '2027-12-31');
  ok('ends in December 2027', (await state()) === 'false,true,2027-12-31', await state());
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowUp');
  ok('arrows move without choosing', (await state()).endsWith('2027-12-24') && (await noteDate(p)) === '2027-12-31', await state());
  for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowUp');
  ok('and run into the month before', (await state()).endsWith('2027-11-26'), await state());
  await p.keyboard.press('Enter');
  ok('Enter chooses', (await noteDate(p)) === '2027-11-26' && /26 Nov 2027/.test(await p.innerText('#edate')), await p.innerText('#edate'));
  const wrong = await p.evaluate(() => {
    for (;;) {
      const [y, m] = document.querySelector('[data-pick]').dataset.pick.split('-');
      const cells = [...document.querySelectorAll('#pickdays > *')].slice(7);
      if (
        cells.findIndex(c => c.dataset.pick) !== new Date(y, m - 1, 1).getDay() ||
        cells.filter(c => c.dataset.pick).length !== new Date(y, m, 0).getDate()
      )
        return m;
      if (pickprev.disabled) return '';
      pickprev.click();
    }
  });
  ok('weekdays correct in the picker', !wrong, wrong);
  await checkAxe(p, 'axe picker on a phone');
  await p.screenshot({ path: out + '/picker.png' });
  await p.click('#edate');
  ok('the row closes it again', (await p.isHidden('#picker')) && (await p.getAttribute('#edate', 'aria-expanded')) === 'false');
  for (const width of [375, 320]) {
    await p.setViewportSize({ width, height: 640 });
    if (await p.isHidden('#picker')) await p.click('#edate');
    const small = await p
      .locator('#note button')
      .evaluateAll(l => l.filter(b => b.offsetParent && (b.offsetWidth < 43.5 || b.offsetHeight < 44)).map(b => b.id || b.textContent));
    ok(`targets in the sheet at ${width}px`, !small.length, small.join());
  }
  await p.fill('#ename', 'x'.repeat(28));
  await p.press('#ename', 'End');
  await p.locator('#ename').evaluate(e => e.dispatchEvent(new Event('input')));
  ok('the limit is told when it is reached', (await p.innerText('#ename-h')).includes('28'));
}
await Promise.all(
  [flow(), picker(), months(), oldSaved(), shots(1200, 850, 'd'), shots(375, 812, 'm'), shots(320, 640, 'xs')].map(q =>
    q.catch(e => ok('suite finished', false, e.message.slice(0, 600))),
  ),
);
await finish();
