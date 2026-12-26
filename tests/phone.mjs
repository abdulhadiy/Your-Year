/* The whole app with a finger: every flow on a phone, sheets that are pulled down, a phone on its side, and nothing left behind by a hover that is not there. */
import { browser, newWorld, visit, url, errs, ok, checkAxe, finish } from './helpers.mjs';

const EVENTS = [
  { name: 'Arisan', date: '2027-01-12' },
  { name: 'Kumpul Keluarga', date: '2027-04-21' },
];
const mk = async (width = 390, height = 664, { hash = '', events = EVENTS, login = true, more = {} } = {}) => {
  const w = newWorld(),
    c = await visit(w, { viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', ...more });
  await c.addInitScript(
    ([events]) => {
      localStorage['moment-lang'] ??= '{"lang":"id"}';
      localStorage['moment-design'] ??= JSON.stringify({ events, month: 0 });
    },
    [events],
  );
  if (login) {
    await w.seed({ 'tes@contoh.id': { name: 'Tes', events } });
    await w.enter(c, 'tes@contoh.id');
  }
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + hash);
  const cdp = await c.newCDPSession(p),
    send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
  /* One finger from one place to another. With a rest at the end it is a slow pull and not a flick. */
  p.swipe = async (x, y, dx, dy, rest = 0, steps = 8) => {
    /* Sent in one go, so a busy computer does not turn a flick into a slow pull. */
    const sent = [send('touchStart', x, y)];
    for (let i = 1; i <= steps; i++) sent.push(send('touchMove', x + (dx * i) / steps, y + (dy * i) / steps));
    if (rest) await p.waitForTimeout(rest);
    await Promise.all([...sent, send('touchEnd')]);
  };
  p.press = async (selector, ms) => {
    const b = await p.locator(selector).boundingBox();
    await send('touchStart', b.x + b.width / 2, b.y + b.height / 2);
    await p.waitForTimeout(ms);
    await send('touchEnd');
  };
  p.cdp = cdp;
  return p;
};
const top = (p, id) => p.evaluate(id => document.querySelector(id).getBoundingClientRect().top, id);
const box = (p, id) => p.evaluate(id => document.querySelector(id).getBoundingClientRect().toJSON(), id);
const isOpen = (p, id) => p.evaluate(id => document.querySelector(id).open, id);
const saved = p =>
  p.evaluate(() =>
    JSON.parse(localStorage['moment-design'])
      .events.map(e => e.name + ' ' + e.date)
      .join(),
  );
const shut = (p, id) => p.waitForSelector(id + ':not([open])', { state: 'attached', timeout: 2000 }).catch(() => null);

const add = async () => {
  const p = await mk(390, 664, { events: [], login: false });
  ok('the first step says how it goes on a phone', /Buka bulannya, pilih tanggal/.test(await p.innerText('#guide')));
  await p.tap('[data-month="3"]');
  await p.waitForSelector('[data-date="2027-04-21"]');
  ok('no tooltip after a tap', await p.isHidden('#tip'));
  await p.tap('[data-date="2027-04-21"]');
  ok(
    'the page behind a sheet does not scroll',
    (await p.evaluate(() => getComputedStyle(document.documentElement).overflowY)) === 'hidden',
  );
  await p.fill('#ename', 'Arisan');
  await p.tap('#savenote');
  await shut(p, '#note');
  ok('an event is added by touch', (await saved(p)) === 'Arisan 2027-04-21', await saved(p));
  ok('and the page scrolls again', (await p.evaluate(() => getComputedStyle(document.documentElement).overflowY)) !== 'hidden');
  await p.tap('[data-date="2027-04-21"]');
  await p.tap('#notelist button');
  await p.fill('#ename', 'Makan malam');
  await p.tap('#savenote');
  await shut(p, '#note');
  ok('and renamed', (await saved(p)) === 'Makan malam 2027-04-21', await saved(p));
  await p.tap('[data-date="2027-04-21"]');
  await p.tap('#notelist button');
  await p.press('#deletenote', 500);
  ok('a short press deletes nothing', (await saved(p)) !== '');
  await p.press('#deletenote', 2300);
  await shut(p, '#note');
  ok('holding deletes', (await saved(p)) === '', await saved(p));
  await p.context().close();
};

const pull = async () => {
  const p = await mk();
  for (const [name, button, id] of [
    ['event', '#add', '#note'],
    ['export', '#printout', '#print'],
    ['share', '#share', '#sharesheet'],
    ['account', '#me', '#sharesheet'],
  ]) {
    await p.tap(button);
    if (id === '#print') await p.waitForSelector('[data-format=mini]');
    const y = await top(p, id);
    await p.swipe(195, y + 20, 0, 40, 400);
    await p.waitForTimeout(100);
    ok(`${name}: a small pull springs back`, (await isOpen(p, id)) && Math.abs((await top(p, id)) - y) < 1);
    await p.swipe(195, y + 20, 0, 260);
    ok(`${name}: pulled down it closes`, await shut(p, id));
    ok(`${name}: and nothing of the pull stays`, (await p.evaluate(id => document.querySelector(id).style.transform, id)) === '');
  }
  await p.tap('#add');
  await p.swipe(195, (await top(p, '#note')) + 20, 0, 130, 0, 3);
  ok('a quick flick closes it too', await shut(p, '#note'));
  await p.tap('#add');
  await p.fill('#ename', 'Belum disimpan');
  await p.swipe(195, (await top(p, '#note')) + 20, 0, 260);
  await p.waitForSelector('#ask[open]');
  await p.tap('#askno');
  ok('what was typed is asked about first', (await isOpen(p, '#note')) && (await p.inputValue('#ename')) === 'Belum disimpan');
  await p.swipe(195, (await top(p, '#note')) + 20, 0, 260);
  await p.tap('#askyes');
  ok('and dropped when that is the answer', await shut(p, '#note'));
  await p.setViewportSize({ width: 390, height: 420 });
  await p.tap('#printout');
  await p.waitForSelector('[data-format=mini]');
  await p.evaluate(() => (document.querySelector('#print').scrollTop = 200));
  await p.swipe(195, 150, 0, 120, 100);
  await p.waitForTimeout(200);
  ok(
    'a sheet that is scrolled scrolls back and stays',
    (await isOpen(p, '#print')) && (await p.evaluate(() => document.querySelector('#print').scrollTop)) < 200,
  );
  await p.context().close();
};

const month = async () => {
  const p = await mk(390, 664, { hash: '#2027-04' });
  const seen = await p.evaluate(() => {
    const foot = document.querySelector('#add').getBoundingClientRect().top;
    return [...document.querySelectorAll('.grid tbody tr')].filter(
      r => r.querySelector('.num') && r.querySelector('.num').getBoundingClientRect().bottom < foot,
    ).length;
  });
  ok('four weeks show without scrolling', seen >= 4, seen);
  const small = await p.evaluate(() => {
    const wrong = [];
    for (const b of document.querySelectorAll('.grid [data-date]')) {
      const r = b.closest('td').getBoundingClientRect();
      if (r.width < 44 || r.height < 44) wrong.push(b.dataset.date + ' ' + r.width + 'x' + r.height);
      for (const [x, y] of [
        [r.left + 2, (r.top + r.bottom) / 2],
        [(r.left + r.right) / 2, r.bottom - 2],
      ]) {
        const hit = document.elementFromPoint(x, y);
        if (y < innerHeight - 100 && y > 180 && hit?.closest('[data-date]') !== b) wrong.push(b.dataset.date);
      }
    }
    return wrong;
  });
  ok('a date answers in its whole square of 44px', !small.length, small.join());
  const box = await p.locator('.grid').boundingBox();
  await p.swipe(300, box.y + 80, -200, 5);
  ok('a swipe to the left opens the next month', /Mei/.test(await p.innerText('#pvname')));
  await p.swipe(100, box.y + 80, 200, 5);
  ok('and to the right the one before', /April/.test(await p.innerText('#pvname')));
  ok('and opens no date', !(await isOpen(p, '#note')));
  await p.tap('#pvmonth');
  await p.tap('#monthmenu button >> nth=11');
  await p.waitForFunction(() => location.hash === '#2027-12');
  ok('a month is chosen from the list', /Desember/.test(await p.innerText('#pvname')));
  await p.tap('#back');
  await p.waitForSelector('.tiny');
  ok('and back to the year', await p.isVisible('#yearbox'));
  const png = Buffer.from(
    await p.evaluate(() => {
      const c = Object.assign(document.createElement('canvas'), { width: 600, height: 1200 });
      c.getContext('2d').fillRect(0, 0, 600, 1200);
      return c.toDataURL('image/png').split(',')[1];
    }),
    'base64',
  );
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.tap('[data-photo="0"]')]);
  await chooser.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
  await p.waitForSelector('#stage .shot, .minis img', { state: 'attached' });
  ok('a photo is added from the year', true);
  if (await p.isVisible('#yearbox')) await p.tap('[data-month="0"]');
  await p.waitForSelector('#stage .more');
  await p.tap('#stage .more');
  await p.press('#photodelete', 2300);
  await p.waitForSelector('#photoempty');
  ok('and deleted by holding', true);
  await p.context().close();
};

const search = async () => {
  const p = await mk();
  await p.tap('#search');
  await p.fill('#q', 'kumpul');
  await p.tap('#hits [role=option]');
  await p.waitForSelector('#note[open]');
  ok('a found event opens', (await p.inputValue('#ename')) === 'Kumpul Keluarga');
  await p.tap('#cancelnote');
  await p.tap('#search');
  await p.tap('#closefind');
  ok('and the search closes', !(await isOpen(p, '#find')));
  /* A screen reader or a rotated tablet aside, a finger has no hover: a rule for it would stay on whatever was tapped last. */
  const loose = await p.evaluate(() => {
    const found = [],
      walk = (rules, safe) => {
        for (const r of rules) {
          if (r.media) walk(r.cssRules, safe || /hover: ?hover/.test(r.conditionText));
          else if (r.cssRules?.length) walk(r.cssRules, safe);
          if (!safe && /(^|[^(]):hover/.test(r.selectorText ?? '') && !/:active|:disabled|aria-/.test(r.selectorText))
            found.push(r.selectorText);
        }
      };
    for (const s of document.styleSheets) walk(s.cssRules, false);
    return found;
  });
  ok('hover colours are only for a pointer that hovers', !loose.length, loose.join(' ; '));
  await p.context().close();
};

const side = async () => {
  for (const hash of ['', '#2027-04']) {
    const p = await mk(844, 390, { hash }),
      name = hash ? 'month' : 'year';
    ok(`on its side, ${name}: nothing sticks out`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (hash) {
      const [photo, grid] = await p.evaluate(() =>
        ['.photos,.placeholder', '.grid'].map(s =>
          document
            .querySelector('#stage ' + s.replace(',', ',#stage '))
            .getBoundingClientRect()
            .toJSON(),
        ),
      );
      ok('on its side the photos stand beside the dates', photo.right <= grid.left && Math.abs(photo.top - grid.top) < 12);
      ok('on its side dates show at once', grid.top < 300);
    } else
      ok(
        'on its side a whole month is the target',
        (await p.locator('.tiny').count()) === 12 && !(await p.locator('.days [data-date]').count()),
      );
    ok(`on its side, ${name}: no key is named without a keyboard`, await p.isHidden('#search kbd'));
    await p.evaluate(() => scrollTo(0, 300));
    ok(`on its side, ${name}: the top bar scrolls away`, (await top(p, '.top')) < -60);
    await p.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 59, right: 59, bottom: 21 } });
    await p.evaluate(() => scrollTo(0, 0));
    const r = await p.evaluate(() => ['#home', '#me', '#add'].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
    ok(
      `on its side, ${name}: clear of the notch and the home bar`,
      r[0].left >= 50 && r[1].right <= 789 && r[2].right <= 789 && r[2].bottom <= 390 - 21,
      JSON.stringify(r.map(x => [x.left, x.right, x.bottom])),
    );
    await p.context().close();
  }
};

const keyboard = async () => {
  const p = await mk();
  const type = height =>
    p.evaluate(height => {
      Object.defineProperty(visualViewport, 'height', { get: () => height, configurable: true });
      visualViewport.dispatchEvent(new Event('resize'));
    }, height);
  for (const [name, button, field, id] of [
    ['event', '#add', '#ename', '#note'],
    ['account', '#me', '#sharebody input', '#sharesheet'],
  ]) {
    await p.tap(button);
    await p.tap(field);
    await type(364);
    const [sheet, input] = await p.evaluate(s => s.map(x => document.querySelector(x).getBoundingClientRect().toJSON()), [id, field]);
    ok(
      `${name}: the sheet stands on the keyboard`,
      Math.abs(sheet.bottom - 364) < 1 && sheet.top >= 0 && input.bottom < 364,
      JSON.stringify([sheet.top, sheet.bottom, input.bottom]),
    );
    /* Safari can keep the old size after the keyboard has gone. */
    await type(596);
    ok(`${name}: a size that is left behind leaves no gap`, Math.abs((await box(p, id)).bottom - 664) < 1);
    await type(364);
    await p.evaluate(() => document.activeElement.blur());
    await p.waitForTimeout(60);
    ok(`${name}: nor does a keyboard that went without a word`, Math.abs((await box(p, id)).bottom - 664) < 1);
    await type(664);
    ok(
      `${name}: and comes down with it`,
      Math.abs((await p.evaluate(id => document.querySelector(id).getBoundingClientRect().bottom, id)) - 664) < 1,
    );
    await p.evaluate(id => document.querySelector(id + ' .notehead button').click(), id);
    await shut(p, id);
  }
  await p.context().close();
};

/* The keyboard comes only when the field is tapped, and leaves with a tap beside it. */
const typing = async () => {
  const p = await mk(),
    has = () => p.evaluate(() => document.activeElement.id);
  await p.tap('#add');
  ok('a new event opens without the keyboard', (await has()) === 'notetitle', await has());
  await p.tap('#ename');
  ok('a tap on the field opens it', (await has()) === 'ename');
  await p.fill('#ename', 'Arisan RT');
  await p.tap('#notetitle');
  ok('a tap beside the field closes it, and the text stays', (await has()) !== 'ename' && (await p.inputValue('#ename')) === 'Arisan RT');
  await p.tap('#ename');
  await p.tap('#picknext');
  ok('so does choosing a date', (await has()) !== 'ename' && (await isOpen(p, '#note')));
  await p.tap('#ename');
  await p.tap('#savenote');
  await shut(p, '#note');
  ok('saving works right from the field', /Arisan RT/.test(await saved(p)), await saved(p));
  await p.tap('#add');
  await p.tap('#savenote');
  ok('a name that is missing brings the field back', (await has()) === 'ename' && (await p.isVisible('#ename-e')));
  await p.context().close();
};

/* The calendar has room, no text in it can be chosen, and the list is only there with something in it. */
const calm = async () => {
  for (const [w, h] of [
    [390, 664],
    [360, 740],
    [320, 568],
  ]) {
    const p = await mk(w, h);
    const r = await p.evaluate(() => {
      const nums = [...document.querySelectorAll('.tiny')].map(t =>
        [...t.querySelectorAll('.days .num')].map(n => {
          const range = document.createRange();
          range.selectNodeContents(n);
          return range.getBoundingClientRect();
        }),
      );
      let gap = 99;
      for (const list of nums)
        list.forEach((a, i) => {
          const b = list[i + 1];
          if (b && Math.abs(a.top - b.top) < 2) gap = Math.min(gap, b.left - a.right);
        });
      return {
        gap,
        columns: new Set([...document.querySelectorAll('.tiny')].map(t => Math.round(t.getBoundingClientRect().left))).size,
        size: parseFloat(getComputedStyle(document.querySelector('.days .num')).fontSize),
        wide: document.documentElement.scrollWidth <= innerWidth,
        choose: ['.days .num', '.mname', '#datelist li', '.brand']
          .map(q => getComputedStyle(document.querySelector(q)).webkitUserSelect)
          .join(),
      };
    });
    ok(
      `${w}px: two months in a row, and room between the numbers`,
      r.columns === 2 && r.gap >= (w < 360 ? 2 : 5) && r.size >= 12 && r.wide,
      JSON.stringify(r),
    );
    ok(`${w}px: no text of the calendar can be chosen`, /^(none,?)+$/.test(r.choose), r.choose);
    await p.context().close();
  }
  const e = await mk(390, 664, { events: [], login: false, more: {} });
  await e.evaluate(() => localStorage.setItem('moment-seen', '{"begin":true}'));
  await e.reload();
  ok(
    'without events there is no list and no empty card',
    (await e.isHidden('#side')) && (await e.isHidden('#nodates')) && (await e.isVisible('#add')),
  );
  await e.tap('#add');
  await e.fill('#ename', 'Pertama');
  await e.tap('#savenote');
  await e.waitForSelector('#datelist li');
  ok('the list comes with the first event', await e.isVisible('#side'));
  await e.context().close();
};

/* The logo and the buttons stay at the top, the main button fills its row, and the sheet with its dates is whole. */
const frame = async () => {
  for (const [w, h] of [
    [393, 658],
    [375, 553],
    [320, 568],
  ]) {
    const p = await mk(w, h, { hash: '#2027-01' });
    for (const at of ['month', 'year']) {
      if (at === 'year') await p.tap('#back');
      await p.waitForTimeout(100);
      await p.evaluate(() => scrollTo(0, 400));
      const [bar, add] = [await box(p, '.top'), await box(p, '#add')],
        left = at === 'month' ? (await box(p, '#next')).right + 8 : 16;
      ok(`${w}px, ${at}: the header stays at the top`, bar.top === 0 && bar.height === 66 && (await box(p, '#me')).top >= 0);
      ok(
        `${w}px, ${at}: the main button takes the rest of its row`,
        Math.abs(add.left - left) < 1 && Math.abs(add.right - (w - 16)) < 1,
        JSON.stringify([add.left, left, add.right]),
      );
    }
    await p.tap('#add');
    if (await p.isHidden('#picker')) await p.tap('#edate');
    await p.waitForTimeout(100);
    const [sheet, save] = [await box(p, '#note'), await box(p, '#savenote')];
    ok(
      `${w}px: with the dates open the sheet reaches the bottom and its button is whole`,
      Math.abs(sheet.bottom - h) < 1 && sheet.top >= 0 && save.bottom <= h - 8 && save.top > sheet.top,
      JSON.stringify([sheet.top, sheet.bottom, save.top, save.bottom]),
    );
    await p.context().close();
  }
};

const small = async () => {
  const p = await mk(320, 568);
  await p.tap('#share');
  await p.tap('[data-step=team]');
  await p.waitForFunction(() => document.querySelector('#sharesheet input'));
  const cut = await p.evaluate(() => {
    const t = document.querySelector('#sharetitle');
    return t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 2;
  });
  ok('the title of a sheet is never cut on the smallest phone', !cut, await p.innerText('#sharetitle'));
  await checkAxe(p, 'accessible on the smallest phone');
  await p.context().close();
};

await Promise.all(
  [add, pull, month, search, side, keyboard, typing, calm, frame, small].map(f => f().catch(e => ok(f.name, false, e.message))),
);
await finish();
