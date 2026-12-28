/* The interface itself: the note, year and month views, phone layout, focus, zoom and blocked storage. */
import {
  browser,
  url,
  errs,
  ok,
  checkAxe,
  openMonth,
  finish,
  noteDate,
  pickDate,
  addPhotos,
  landed,
  holdDelete,
  addFour,
} from './helpers.mjs';

const mk = async (width, height, options = {}, before) => {
  const c = await browser.newContext({ viewport: { width, height }, ...options });
  if (before) await c.addInitScript(before);
  const p = await c.newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  return p;
};
const act = p =>
  p.evaluate(() => {
    const a = document.activeElement;
    return a.id || a.dataset.date || a.getAttribute('aria-label') || a.tagName;
  });
const day = d => `[data-date="${d}"]`;

async function note() {
  const p = await mk(1440, 900);
  await openMonth(p, 7);
  await p.click(day('2027-08-17'));
  ok(
    'a click on a date asks for the event name',
    (await p.innerText('#notetitle')) === 'Selasa, 17 Agustus' &&
      (await act(p)) === 'ename' &&
      (await p.innerText('#datevalue')) === '17 Agu 2027',
    await p.innerText('#note'),
  );
  ok(
    'and says what the date is',
    /^Proklamasi Kemerdekaan[^]*Hari libur\s+Libur panjang 4 hari\s+14-17 Agustus, cuti tanggal 16$/.test(await p.innerText('#noteday')),
  );
  await checkAxe(p, 'axe note for a date');
  await p.keyboard.press('Escape');
  ok('leaving returns to the chosen date', (await act(p)) === '2027-08-17');
  await p.click('#add');
  const b = await p.locator('#note').boundingBox();
  ok('sheet in the middle', Math.abs(b.x + b.width / 2 - 720) < 2 && b.y > 0 && b.y + b.height < 900, JSON.stringify(b));
  ok('no delete for a new event', await p.isHidden('#deletenote'));
  await p.mouse.click(5, 5);
  ok('click outside closes an untouched sheet', (await p.isHidden('#note')) && (await act(p)) === 'add', await act(p));
  await p.click('#add');
  await p.fill('#ename', 'Lomba');
  await p.keyboard.press('Escape');
  ok('leaving with changes asks first', (await p.isVisible('#ask')) && (await p.isVisible('#note')) && (await act(p)) === 'askno');
  await checkAxe(p, 'axe question');
  await p.keyboard.press('Escape');
  ok('Escape keeps editing', (await p.isHidden('#ask')) && (await p.inputValue('#ename')) === 'Lomba');
  await p.click('#cancelnote');
  await p.click('#askyes');
  ok('discard closes the sheet', (await p.isHidden('#note')) && (await p.locator('#stage .ev').count()) === 0);
  await p.click(day('2027-08-17'));
  ok('abandoned text is gone', (await p.inputValue('#ename')) === '' && (await noteDate(p)) === '2027-08-17');
  await p.fill('#ename', 'Lomba');
  await p.keyboard.press('Enter');
  ok('saving returns to the date', (await p.isHidden('#note')) && (await act(p)) === '2027-08-17', await act(p));
  await p.waitForTimeout(80);
  ok('saving is announced', (await p.textContent('#live')) === '17 Agustus ditandai: Lomba.', await p.textContent('#live'));
  await p.keyboard.press('Enter');
  await p.click('#notelist button');
  ok('tapping an event opens it', (await p.inputValue('#ename')) === 'Lomba' && (await p.innerText('#notetitle')) === 'Ubah acara');
  await checkAxe(p, 'axe event sheet');
  for (let i = 0; i < 9; i++) await p.keyboard.press('Tab');
  ok(
    'focus stays in the sheet',
    await p.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('#note')),
  );
  await p.fill('#ename', 'Lomba Sekolah');
  await pickDate(p, '2027-09-03');
  await p.click('#savenote');
  ok(
    'the month follows an event to its new date',
    (await p.innerText('#pvmonth')) === 'September 2027' &&
      (await act(p)) === '2027-09-03' &&
      (await p.innerText('#stage .ev')) === 'Lomba Sekolah' &&
      (await p.evaluate(() => JSON.parse(localStorage['moment-design']).events.length)) === 1,
    await act(p),
  );
  await p.keyboard.press('Enter');
  await p.click('#notelist button');
  await p.evaluate(() => document.querySelector('#deletenote').click());
  await p.click('#askno');
  ok('delete can be cancelled', (await p.isVisible('#note')) && (await p.locator('#stage .ev').count()) === 1);
  await holdDelete(p);
  ok(
    'delete returns to the date',
    (await p.isHidden('#note')) && (await act(p)) === '2027-09-03' && !(await p.locator('#stage .ev').count()),
  );
}

/* The same from the year: add, see, change and delete without leaving it. */
async function yearDates() {
  const p = await mk(1280, 800);
  const inYear = async () => (await p.isVisible('#yearbox')) && (await p.isHidden('#note'));
  await p.click(day('2027-08-20'));
  await p.fill('#ename', 'Reuni');
  await p.keyboard.press('Enter');
  ok(
    'a date in the year is marked in place',
    (await inYear()) && (await act(p)) === '2027-08-20' && (await p.locator('#yearbox .own').count()) === 1,
  );
  await p.keyboard.press('Enter');
  ok(
    'its events are listed when clicked again',
    /^Reuni\s+Acara Anda\s+Ubah$/.test(await p.locator('#notelist button').innerText()) && (await p.inputValue('#ename')) === '',
  );
  await checkAxe(p, 'axe date with an event');
  await p.fill('#ename', 'Draf');
  await p.click('#notelist button');
  ok('opening one asks before dropping a draft', await p.isVisible('#ask'));
  await p.click('#askyes');
  ok(
    'then the event can be changed',
    (await p.inputValue('#ename')) === 'Reuni' && (await noteDate(p)) === '2027-08-20' && (await p.isVisible('#datefield')),
  );
  await pickDate(p, '2027-10-05');
  await p.click('#savenote');
  ok('focus follows it to the new date', (await inYear()) && (await act(p)) === '2027-10-05', await act(p));
  await p.keyboard.press('Enter');
  await p.click('#notelist button');
  await holdDelete(p);
  ok(
    'deleted, back on the date',
    (await inYear()) && (await act(p)) === '2027-10-05' && !(await p.locator('#yearbox .own').count()),
    await act(p),
  );
  await p.click('#add');
  ok(
    '+ still asks for the date',
    (await p.innerText('#notetitle')) === 'Acara baru' && (await p.isVisible('#datefield')) && (await p.isHidden('#notelist')),
  );
}

async function views() {
  const p = await mk(1200, 850);
  const title = () => p.innerText('#pvmonth');
  ok('opens on the year', (await p.isVisible('#yearbox')) && (await p.isHidden('#month')) && (await p.isHidden('#back')));
  ok(
    'no tabs for the views',
    (await p.locator('header button:visible').allInnerTexts()).filter(t => t && t !== 'Hari ini').join() === 'Cari acara\n/,Export,Share',
  );
  const level = await p.evaluate(() =>
    Math.abs(yearbox.getBoundingClientRect().top - document.querySelector('.mine.card').getBoundingClientRect().top),
  );
  ok('the list starts level with the calendar', level < 1, String(level));
  const seen = await p.evaluate(
    () => [...document.querySelectorAll('#year h1,#dcount')].filter(e => e.getBoundingClientRect().width > 1).length,
  );
  ok('no headings above the two cards, only for screen readers', seen === 0 && (await p.locator('#year h1,#dcount').count()) === 2);
  await p.click('#yearbox [data-month="4"]');
  await p.waitForSelector('#month', { state: 'visible' });
  ok('a month name opens its month', (await title()) === 'Mei 2027' && (await act(p)) === 'pvmonth');
  ok('adding photos is the only tool', (await p.isVisible('#photoempty')) && (await p.isHidden('#side')));
  const near = await p.evaluate(() => {
    const [b, t] = [back, pvmonth].map(e => e.getBoundingClientRect());
    return t.left - b.right >= 0 && t.left - b.right < 16 && Math.abs(b.top + b.height / 2 - t.top - t.height / 2) < 2;
  });
  ok('the way back is an icon next to the month', near && (await p.getAttribute('#back', 'aria-label')) === 'Kembali ke tampilan tahun');
  await checkAxe(p, 'axe month with the way back');
  await p.click('#back');
  await p.waitForSelector('#yearbox', { state: 'visible' });
  ok('back to the year, focus on the month', (await p.evaluate(() => document.activeElement.dataset.month)) === '4');
  await p.click('#yearbox [data-month="4"]');
  await p.waitForSelector('#month', { state: 'visible' });

  // dates: one tab stop, arrows run on into the next month and stop at the end of the year
  ok('one tab stop in the month', (await p.locator('#stage [data-date][tabindex="0"]').count()) === 1);
  await p.focus(day('2027-05-31'));
  await p.keyboard.press('ArrowRight');
  ok('arrow continues into June', (await act(p)) === '2027-06-01' && (await title()) === 'Juni 2027', await act(p));
  await p.keyboard.press('ArrowUp');
  ok('and back a week into May', (await act(p)) === '2027-05-25' && (await title()) === 'Mei 2027', await act(p));
  ok('the chosen date follows the keyboard', (await p.getAttribute('#stage [data-date][tabindex="0"]', 'data-date')) === '2027-05-25');
  await p.click('#add');
  await p.fill('#ename', 'Reuni');
  await p.keyboard.press('Enter');
  ok(
    'a date is marked in the month itself',
    (await p.innerText('#stage .ev')) === 'Reuni' && (await act(p)) === '2027-05-25',
    await act(p),
  );
  await openMonth(p, 11);
  await p.focus(day('2027-12-31'));
  await p.keyboard.press('ArrowRight');
  ok('stops at 31 December', (await act(p)) === '2027-12-31');
  await p.reload();
  ok('refresh stays on the month', (await title()) === 'Desember 2027');
  for (const old of ['dates', 'calendar', 'design', 'order', 'done', '2027-13']) {
    await p.goto(url + '#' + old);
    await p.reload();
    ok(`old link #${old} opens the year`, (await p.isVisible('#yearbox')) && (await p.locator('#yearbox .own').count()) === 1);
  }
}

async function phone() {
  /* After the first event; before that the welcome is above the year (first.mjs). */
  const p = await mk(375, 812, { hasTouch: true, isMobile: true }, () => (localStorage['moment-seen'] ??= '{"begin":true}'));
  const box = await p.locator('#yearbox').boundingBox();
  ok(
    'two months in a row, each month one button and one for photos',
    box.width === 343 &&
      box.height < 1400 &&
      (await p.locator('#yearbox button.month').count()) === 12 &&
      (await p.locator('#yearbox button').count()) === 24 &&
      (await p.locator('#yearbox [data-date]').count()) === 0,
    JSON.stringify(box),
  );
  await checkAxe(p, 'axe year phone');
  await p.tap('#yearbox [data-month="1"]');
  await p.waitForSelector('#month', { state: 'visible' });
  ok('a tap opens the month', (await p.innerText('#pvmonth')) === 'Februari 2027');
  const small = await p.locator('#stage td:has(button)').evaluateAll(l => l.filter(e => e.offsetWidth < 44 || e.offsetHeight < 44).length);
  ok('dates are 44px', !small, String(small));
  await p.tap('#stage td:has([data-date="2027-02-14"])');
  ok('a tap on a date asks for the event name', (await p.innerText('#notetitle')) === 'Minggu, 14 Februari');
  await p.tap('#cancelnote');
  ok('and chooses it', (await p.getAttribute('#stage [data-date][tabindex="0"]', 'data-date')) === '2027-02-14');
  await p.tap('#add');
  const b = await p.locator('#note').boundingBox();
  ok('note is a sheet at the bottom', b.x === 0 && b.width === 375 && Math.abs(b.y + b.height - 812) < 1, JSON.stringify(b));
  await checkAxe(p, 'axe note on a phone');
  await p.fill('#ename', 'Hari Jadi');
  await p.tap('#savenote');
  ok('month stays after marking', (await p.innerText('#pvmonth')) === 'Februari 2027' && (await act(p)) === '2027-02-14');
  ok(
    'names listed under the month, not inside the dates',
    (await p.locator('#stage .own').count()) === 1 && (await p.isHidden('.grid .ev >> nth=0')),
  );
  await checkAxe(p, 'axe month phone');
  for (let i = 0; i < 10; i++) await p.tap('#next');
  ok(
    'months by arrow, focus kept at the end',
    (await p.innerText('#pvmonth')) === 'Desember 2027' && (await act(p)) === 'prev',
    await act(p),
  );
  await p.goBack();
  await p.waitForSelector('#yearbox', { state: 'visible' });
  ok(
    'the Back button leads to the year',
    (await p.getAttribute('#yearbox [data-month="1"]', 'aria-label')) === 'Februari, buka bulan ini, Hari Jadi',
  );
  await p.tap('#add');
  await p.fill('#ename', 'Reuni');
  await pickDate(p, '2027-08-20');
  await p.tap('#savenote');
  ok('a typed date appears in the year', (await p.locator('#yearbox .own').count()) === 2 && (await act(p)) === 'add', await act(p));
  // on its side a phone keeps one button per month; only a tablet has room for separate dates
  await p.setViewportSize({ width: 812, height: 375 });
  await p.waitForFunction(() => innerWidth === 812);
  ok('on its side a month stays one button', (await p.locator('#yearbox button.month').count()) === 12);
  await p.setViewportSize({ width: 820, height: 1100 });
  await p.waitForSelector('#yearbox [data-date]');
  ok('wide enough: every date is a button', (await p.locator('#yearbox [data-date]').count()) === 365);
  await p.setViewportSize({ width: 320, height: 640 });
  await openMonth(p, 0);
  const [v, d] = [await p.locator('.pager').boundingBox(), await p.locator('#printout').boundingBox()];
  ok('floating controls stay apart at 320', v.x >= 0 && v.x + v.width + 8 <= d.x && d.x + d.width <= 320, JSON.stringify([v, d]));
  const tiny = await p.locator('#stage td:has(button)').evaluateAll(l => Math.min(...l.map(e => e.getBoundingClientRect().width)));
  ok('dates are 44px at 320', tiny >= 44, String(tiny));
}

/* The whole calendar fits the window next to the other column, and stays there while that column scrolls. */
async function oneScreen() {
  const p = await mk(1280, 720);
  await addFour(p);
  const off = [];
  const check = async tag => {
    for (const [w, h] of [
      [1100, 700],
      [1280, 720],
      [1366, 640],
      [1440, 900],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width: w, height: h });
      for (let m = -1; m < 12; m++) {
        await openMonth(p, m < 0 ? null : m);
        const r = await p.evaluate(async () => {
          const last = () =>
            Math.max(...[...document.querySelectorAll('#yearbox [data-date],#stage td')].map(e => e.getBoundingClientRect().bottom));
          const top = () => document.querySelector('.view').getBoundingClientRect().top;
          scrollTo(0, 0);
          const a = [last(), top()];
          scrollTo(0, 9999);
          await new Promise(requestAnimationFrame);
          const b = [last(), top()];
          scrollTo(0, 0);
          return { fits: a[0] <= innerHeight, still: Math.abs(a[0] - b[0]) < 1 && Math.abs(a[1] - b[1]) < 1, a, b };
        });
        if (!r.fits || !r.still) off.push(`${tag} ${w}x${h} ${m}: ${JSON.stringify(r)}`);
      }
    }
  };
  await check('without photos');
  await openMonth(p, 0);
  const jpg = await p.evaluate(
    () => Object.assign(document.createElement('canvas'), { width: 900, height: 700 }).toDataURL('image/jpeg').split(',')[1],
  );
  const file = { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpg, 'base64') };
  await addPhotos(p, [file, file, file, file]);
  await p.waitForFunction(() => document.querySelectorAll('#stage .photos img').length === 4);
  await check('with photos');
  ok('year and every month fit one screen and stay in place', !off.length, off.slice(0, 5).join(' | '));
  ok(
    'hints, back link, footer and sliders are gone',
    (await p.locator('footer,#toyear,.viewhead .hint,.layouts,input[type=range]').count()) === 0,
  );
}

/* No sideways scroll at any width, and no focused control hidden behind the sticky bars. */
async function fit() {
  const p = await mk(1280, 800);
  await addFour(p);
  const wide = [];
  {
    for (const step of [null, 4])
      for (let w = 320; w <= 1600; w += 64) {
        await p.setViewportSize({ width: w, height: 800 });
        await openMonth(p, step);
        const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (over > 0) wide.push(`${step ?? 'year'} ${w}: ${over}`);
      }
  }
  const crossed = [];
  await openMonth(p, null);
  for (const w of [320, 375, 430, 599, 600, 800, 1100, 1440]) {
    await p.setViewportSize({ width: w, height: 800 });
    await p.waitForFunction(small => !document.querySelector('#yearbox [data-date]') === small, w < 600);
    /* Right after a resize the days still have their old size for a moment. */
    await p.waitForTimeout(150);
    const n = await p.locator('.month').evaluateAll(l => l.filter(m => m.scrollWidth > m.clientWidth + 1).length);
    if (n) crossed.push(w);
  }
  ok('small months never run into each other', !crossed.length, crossed.join());
  ok('no sideways scroll from 320 to 1600', !wide.length, wide.join());
  const hidden = [];
  for (const [w, h] of [
    [1440, 900],
    [820, 1100],
    [640, 450],
    [375, 700],
    [320, 568],
  ])
    for (const step of ['#2027', '#2027-05']) {
      await p.setViewportSize({ width: w, height: h });
      await p.goto(url + step);
      await p.reload();
      for (let i = 0; i < 34; i++) {
        await p.keyboard.press('Tab');
        const x = await p.evaluate(() => {
          const a = document.activeElement;
          if (a === document.body) return '';
          const r = a.getBoundingClientRect(),
            points = [0.1, 0.5, 0.9].flatMap(x => [0.1, 0.5, 0.9].map(y => [r.left + r.width * x, r.top + r.height * y]));
          const seen = points.some(([x, y]) => {
            const e = document.elementFromPoint(x, y);
            return e && (a.contains(e) || e.contains(a) || a.closest('label')?.contains(e));
          });
          return seen ? '' : a.id || a.textContent.slice(0, 20) || a.name;
        });
        if (x) hidden.push(`${w}x${h} ${step}: ${x}`);
      }
    }
  ok('focused controls are never covered', !hidden.length, hidden.join(' | '));
}

const seeded = (design, more = '') => ({ content: `localStorage['moment-design'] ??= ${JSON.stringify(JSON.stringify(design))}; ${more}` });

/* The heading of the list stays while a long list scrolls, beside the calendar and below it. */
async function heading() {
  const events = Array.from({ length: 40 }, (_, i) => ({
    name: 'Acara ' + i,
    date: `2027-${String((i % 12) + 1).padStart(2, 0)}-${10 + (i % 18)}`,
  }));
  for (const [w, h] of [
    [1440, 900],
    [1100, 600],
    [820, 1000],
    [640, 450],
    [375, 700],
  ]) {
    const p = await mk(w, h, {}, seeded({ events, month: 0 }));
    /* Halfway: the month of the top row is named at the top, right below the heading. */
    const group = await p.evaluate(async () => {
      const box = document.querySelector('.mine .group'),
        inside = getComputedStyle(box).overflowY === 'auto',
        bad = [];
      for (const m of [2, 5, 7]) {
        const row = document.querySelectorAll('#datelist section')[m].querySelectorAll('button')[1],
          head = row.closest('section').querySelector('h3');
        const line = () =>
          inside
            ? box.getBoundingClientRect().top
            : parseFloat(getComputedStyle(document.querySelector('.mine')).getPropertyValue('--listtop'));
        /* The first scroll makes the heading stick, which moves the line. */
        for (let i = 0; i < 3; i++) (inside ? box : window).scrollBy(0, row.getBoundingClientRect().top - line() - 10);
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
        const h = head.getBoundingClientRect(),
          at = document.elementFromPoint(h.left + 20, h.top + h.height / 2);
        /* At the very end of the page a month can stop lower: there is nothing left to scroll. */
        const end = !inside && scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
        if ((end ? h.top < line() - 2 : Math.abs(h.top - line()) > 2) || at !== head)
          bad.push(`${m}: ${h.top} ${line()} ${at?.tagName} ${end}`);
      }
      return bad;
    });
    ok(`each month stays until the next at ${w}x${h}`, !group.length, group.join(' | '));
    const last = p.locator('#datelist button').last();
    await last.scrollIntoViewIfNeeded();
    await last.focus();
    const r = await p.evaluate(() => {
      const head = document.activeElement.closest('section').querySelector('h3'),
        box = head.getBoundingClientRect(),
        at = document.elementFromPoint(box.left + 20, box.top + box.height / 2),
        row = document.activeElement.getBoundingClientRect();
      return { shown: at === head && box.top >= 0, clear: row.top >= box.bottom - 1 && row.bottom <= innerHeight };
    });
    ok(`the month is named above the focused row at ${w}x${h}`, r.shown && r.clear, JSON.stringify(r));
  }
}

/* Deleting is quiet, but on hover as large as the button above it. */
async function deleteSize() {
  const bad = [];
  for (const [w, h] of [
    [1200, 850],
    [375, 812],
  ]) {
    const p = await mk(w, h, {}, seeded({ events: [{ name: 'Satu', date: '2027-04-21' }], month: 0 }));
    await p.click('#datelist button');
    await p.waitForSelector('#deletenote', { state: 'visible' });
    await p.hover('#deletenote');
    const [a, b] = [await p.locator('#savenote').boundingBox(), await p.locator('#deletenote').boundingBox()];
    if (a.x !== b.x || a.width !== b.width || a.height !== b.height || b.y - a.y - a.height < 8) bad.push(w + JSON.stringify([a, b]));
    await p.context().close();
  }
  ok('Hapus acara is as large as the button above it', !bad.length, bad.join());
}

/* The month leads its dates, and a date with two events is written once. */
async function order() {
  const events = [
    ['Satu', '04-21'],
    ['Dua', '04-21'],
    ['Tiga', '06-02'],
  ].map(([name, d]) => ({ name, date: '2027-' + d }));
  const p = await mk(1200, 850, {}, seeded({ events, month: 0 }));
  const r = await p.evaluate(() => {
    const css = s => getComputedStyle(document.querySelector(s)),
      left = s => Math.round(document.querySelector(s).getBoundingClientRect().left);
    return {
      month: [parseFloat(css('#datelist h3').fontSize), +css('#datelist h3').fontWeight],
      name: [parseFloat(css('#datelist .n').fontSize), +css('#datelist .n').fontWeight],
      again: [...document.querySelectorAll('#datelist .when')].map(e => getComputedStyle(e).color === 'rgba(0, 0, 0, 0)').join(),
      edge: Math.abs(left('#datelist h3') + 24 - left('#datelist .when')),
    };
  });
  ok(
    'list: the month stands above its dates, on one edge',
    r.month[0] > r.name[0] && r.month[1] > r.name[1] && r.edge <= 1,
    JSON.stringify(r),
  );
  ok('list: a date with two events is written once', r.again === 'false,true,false', r.again);
  await p.hover('#datelist li:nth-child(2)');
  ok('and for the row in use', (await p.evaluate(() => getComputedStyle(document.querySelector('.again')).color)) !== 'rgba(0, 0, 0, 0)');
}

/* On a wide window only the list scrolls, however long it is. The page itself stays where it is. */
async function still() {
  const events = Array.from({ length: 60 }, (_, i) => ({
    name: 'Acara ' + i,
    date: `2027-${String((i % 12) + 1).padStart(2, 0)}-${10 + (i % 18)}`,
  }));
  const p = await mk(1440, 900, {}, seeded({ events, month: 0 }));
  const bad = [];
  for (const [w, h] of [
    [1100, 560],
    [1280, 720],
    [1440, 900],
    [2000, 1085],
  ])
    for (const m of [null, 7]) {
      await p.setViewportSize({ width: w, height: h });
      await openMonth(p, m);
      await p.mouse.move(w / 3, h / 2);
      await p.mouse.wheel(0, 2000);
      await p.waitForTimeout(60);
      const r = await p.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight]);
      if (r[0] || r[1] > 0) bad.push(`${w}x${h} ${m}: ${r}`);
    }
  ok('the page does not scroll next to a long list', !bad.length, bad.join(' | '));
  await openMonth(p, null);
  await p.hover('#datelist');
  await p.mouse.wheel(0, 600);
  await p.waitForTimeout(100);
  ok('the list itself does', await p.evaluate(() => document.querySelector('.mine .group').scrollTop > 300 && scrollY === 0));
}

/* One language and one name; four text sizes on the open screens. */
async function simple() {
  const p = await mk(
    1440,
    900,
    {},
    seeded(
      {
        month: 0,
        events: [
          { name: "Mom's Birthday", date: '2027-01-12' },
          { name: 'Anniversary', date: '2027-03-01' },
        ],
      },
      "localStorage['moment-lang'] = '\"en\"';",
    ),
  );
  ok(
    'Indonesian unless English was chosen',
    (await p.getAttribute('html', 'lang')) === 'id' && (await p.textContent('#dcount')) === '2 tanggal ditandai',
  );
  ok(
    'English example gets its name back, own words stay',
    (await p.locator('#datelist .n').allInnerTexts()).join() === 'Ulang Tahun Ibu,Anniversary',
  );
  ok(
    'the name is yoryer 27',
    (await p.getAttribute('.brand', 'aria-label')) === 'yoryer 27, muat ulang' &&
      (await p.title()).startsWith('yoryer27') &&
      !/Your Year|Yoryer|2027 yoryer/.test(await p.content()),
  );
  /* The number of events of a month shows for the month under the mouse or with the focus, and is always there for screen readers. */
  const counts = () =>
    p.evaluate(() => [...document.querySelectorAll('.count')].map(e => e.textContent + getComputedStyle(e).opacity).join());
  await p.mouse.move(5, 5);
  const rest = await counts();
  await p.hover('#datelist section:last-child li');
  const over = await counts();
  await p.mouse.move(5, 5);
  await p.focus('#datelist section:first-child button');
  ok(
    'hover and focus show how many events a month has',
    [rest, over, await counts()].join(' ') === '1 acara0,1 acara0 1 acara0,1 acara1 1 acara1,1 acara0',
    [rest, over].join(' '),
  );
  const sizes = () =>
    p.evaluate(() => [
      ...new Set(
        [...document.querySelectorAll('body *')]
          .filter(e => e.checkVisibility() && !e.closest('script,.sr') && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()))
          .map(e => getComputedStyle(e).fontSize),
      ),
    ]);
  const year = await sizes();
  await openMonth(p, 2);
  const month = await sizes();
  ok('at most four text sizes', new Set([...year, ...month]).size <= 4, [...year, '|', ...month].join());
}

async function blocked() {
  const p = await mk(1200, 850, {}, () => {
    Storage.prototype.setItem = () => {
      throw new DOMException('blocked', 'QuotaExceededError');
    };
  });
  ok('blocked storage is reported', await p.isVisible('#nosave'));
  await addFour(p);
  ok('page still works', (await p.locator('#datelist li').count()) === 4);
  await checkAxe(p, 'axe storage message');
  const q = await mk(1200, 850);
  ok('no message when saving works', await q.isHidden('#nosave'));
}

/* Text spacing from WCAG 1.4.12 must not cut or overlap controls. */
async function spacing() {
  const p = await mk(375, 812);
  await addFour(p);
  await p.addStyleTag({
    content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}',
  });
  const bad = [];
  for (const step of [null, 4]) {
    await openMonth(p, step);
    bad.push(
      ...(await p.evaluate(() =>
        [...document.querySelectorAll('button')]
          .filter(
            b => b.offsetParent && !b.closest('#yearbox') && (b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2),
          )
          .map(b => b.textContent),
      )),
      ...(await p.evaluate(() => (document.documentElement.scrollWidth > innerWidth ? ['page ' + location.hash] : []))),
    );
  }
  ok('wider text spacing still fits', !bad.length, bad.join());
}

/* The band of a long break is one even bar, whatever its dates hold and however much of it fits. */
{
  const days = [1, 3, 5, 12, 20, 20, 20, 20];
  const events = days.map((d, i) => ({ name: 'Acara keluarga besar ' + i, date: '2027-01-' + String(d).padStart(2, '0') }));
  const bad = [];
  let counted = 0;
  for (const [w, h] of [
    [1440, 900],
    [1100, 700],
    [820, 600],
    [700, 900],
    [375, 812],
    [320, 640],
  ]) {
    const p = await mk(w, h, {}, seeded({ events, month: 0 }));
    await p.click('#yearbox [data-month="0"]');
    await p.waitForSelector('#stage .off');
    await landed(p);
    await p.waitForTimeout(100);
    const r = await p.evaluate(() => {
      const wrong = [];
      for (const td of document.querySelectorAll('#stage td.off')) {
        const at = td.innerText.split('\n')[0],
          s = getComputedStyle(td, '::after'),
          box = td.getBoundingClientRect();
        const ends = td.classList.contains('to') || td === td.parentElement.lastElementChild;
        if (s.top !== '4px' || s.height !== '32px' || s.left !== '0px' || s.right !== (ends ? '0px' : '-1px')) wrong.push(at + ' band');
        const num = td.querySelector('.num').getBoundingClientRect();
        if (num.width !== 28 || num.height !== 28 || num.top < box.top + 3) wrong.push(at + ' circle');
        for (const x of td.querySelectorAll('.names small')) {
          const t = x.getBoundingClientRect(),
            room = td.querySelector('.names').getBoundingClientRect();
          if (t.height && t.bottom <= room.bottom + 1 && (t.top < num.bottom || t.bottom > box.bottom - 2)) wrong.push(at + ' name');
        }
      }
      return { wrong, counted: document.querySelectorAll('#stage td[data-more]').length };
    });
    counted += r.counted;
    bad.push(...r.wrong.map(x => `${w}x${h} ${x}`));
    await p.context().close();
  }
  /* Both views: a bar that runs on into the next month is rounded at the end of the month too. */
  const p = await mk(1440, 900, {}, seeded({ events: [], month: 5 }));
  const round = () =>
    p.evaluate(() => {
      const corner = (day, side) =>
        getComputedStyle(document.querySelector(`[data-date="2027-${day}"]`).closest('td.off,button.off'), '::after')[side];
      return corner('06-01', 'borderTopLeftRadius');
    });
  const year = await round();
  await p.click('#yearbox [data-month="5"]');
  await p.waitForSelector('#stage .off');
  await landed(p);
  if (year !== '12px' || (await round()) !== '16px') bad.push('month edge ' + year);
  await p.context().close();
  ok('a long break is an even bar around every date', !bad.length && counted > 0, `${counted} | ${bad.slice(0, 6).join(', ')}`);
}

/* The title of a month opens the list of months. */
async function pickMonth() {
  for (const [w, h] of [
    [1200, 850],
    [375, 812],
    [320, 640],
  ]) {
    const p = await mk(w, h);
    const at = `title at ${w}px`;
    const open = () => p.locator('#monthmenu').isVisible();
    await openMonth(p, 1);
    await p.click('#pvmonth');
    /* The browser reports an opened menu a moment later; the focus moves then. */
    await p.waitForSelector('#pvmonth[aria-expanded=true]');
    ok(
      `${at}: opens twelve months, on the open one`,
      (await open()) &&
        (await p.locator('#monthmenu button').count()) === 12 &&
        (await p.innerText('#monthmenu [aria-current]')) === 'Februari' &&
        (await p.evaluate(() => document.activeElement.textContent)) === 'Februari' &&
        (await p.getAttribute('#pvmonth', 'aria-expanded')) === 'true',
    );
    const r = await p.evaluate(() => {
      const m = monthmenu.getBoundingClientRect();
      return {
        inside: m.left >= 0 && m.right <= innerWidth && m.bottom <= innerHeight,
        cut: [...monthmenu.children].filter(b => b.scrollWidth > b.clientWidth || b.offsetHeight < 44).map(b => b.textContent),
      };
    });
    ok(`${at}: fits the screen`, r.inside && !r.cut.length, JSON.stringify(r));
    /* An older Safari makes a popover as tall as the screen by itself. Its rows must not follow. */
    const tall = await p.evaluate(() => {
      const heights = () => [...monthmenu.children].map(b => b.offsetHeight),
        own = [...document.styleSheets[0].cssRules].some(r => r.selectorText === '[popover]' && r.style.height === 'auto');
      const a = heights(),
        m = monthmenu.getBoundingClientRect(),
        left = m.left,
        right = document.documentElement.clientWidth - m.right;
      monthmenu.style.height = '100%';
      const b = heights();
      monthmenu.style.height = '';
      return { own, same: a.join() === b.join(), most: Math.max(...a), left, right };
    });
    ok(`${at}: rows stay as low as their name`, tall.own && tall.same && tall.most <= 48, JSON.stringify(tall));
    if (w < 760) ok(`${at}: as far from both edges`, Math.abs(tall.left - tall.right) < 1, JSON.stringify(tall));
    await checkAxe(p, `${at}: axe`);
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Enter');
    ok(
      `${at}: arrows and Enter choose a month`,
      !(await open()) && (await p.innerText('#pvmonth')) === 'Juni 2027' && (await act(p)) === 'pvmonth',
      await p.innerText('#pvmonth'),
    );
    await p.click('#pvmonth');
    await p.keyboard.press('Escape');
    ok(`${at}: Escape closes it`, !(await open()) && (await act(p)) === 'pvmonth' && (await p.innerText('#pvmonth')) === 'Juni 2027');
    await p.click('#pvmonth');
    await p.click('#monthmenu >> text=Desember');
    ok(`${at}: a click chooses a month`, (await p.innerText('#pvmonth')) === 'Desember 2027' && !(await open()));
    await p.click('#back');
    await p.waitForSelector('#yearbox', { state: 'visible' });
    ok(`${at}: one step back to the year`, (await p.evaluate(() => document.activeElement.dataset.month)) === '11');
  }
}

await Promise.all(
  [
    still(),
    pickMonth(),
    note(),
    yearDates(),
    views(),
    phone(),
    blocked(),
    spacing(),
    oneScreen(),
    heading(),
    order(),
    deleteSize(),
    simple(),
  ].map(q => q.catch(e => ok('suite finished', false, e.message.slice(0, 600)))),
);
await fit().catch(e => ok('suite finished', false, e.message.slice(0, 600)));
await finish();
