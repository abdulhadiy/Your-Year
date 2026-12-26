/* Showing only the events of some people, in a calendar several people fill in. And who can only look has to ask its owner before anything can be changed. */
import { browser, url, errs, ok, checkAxe, finish, out } from './helpers.mjs';

const EVENTS = [
  { name: 'Ulang Tahun Ibu', date: '2027-01-12' },
  { name: 'Futsal', date: '2027-01-12', from: 'Dimas', by: 'm:d' },
  { name: 'Piknik', date: '2027-02-20', from: 'Budi', by: 'm:b' },
  { name: 'Reuni', date: '2027-03-06', from: 'Lina', by: 'm:gone' },
  { name: 'Arisan', date: '2027-06-02' },
];
const RANI = 'rani@contoh.id',
  LOOK = 'lihat'.padEnd(22, 'x'),
  EDIT = 'edit'.padEnd(22, 'x');
const friend = (id, name, token) => ({
  id,
  email: `${name.toLowerCase()}@contoh.id`,
  name,
  token,
  until: Date.now() + 1e9,
  joined: Date.now() - 1e6,
});
const TEAM = [friend('d', 'Dimas', EDIT), friend('b', 'Budi', 'budi'.padEnd(22, 'x'))];
const mk = async ({ width = 1280, height = 800, team = TEAM, events = EVENTS, ...rest } = {}) => {
  const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...rest });
  await c.addInitScript(
    s => {
      if (localStorage.seeded) return;
      localStorage.seeded = 1;
      for (const k in s) localStorage[k] = JSON.stringify(s[k]);
    },
    {
      'moment-lang': { lang: 'id' },
      'moment-seen': { begin: true, move: true },
      'moment-design': { events, month: 0 },
      'moment-share': {
        session: { email: RANI, at: Date.now() },
        accounts: {
          [RANI]: { name: 'Rani', events, view: { token: LOOK, made: Date.now(), until: Date.now() + 1e9 }, team, log: [], asks: [] },
          ...Object.fromEntries(TEAM.map(m => [m.email, { name: m.name, events: [], view: null }])),
        },
      },
    },
  );
  const open = async (hash = '') => {
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + hash);
    return p;
  };
  return { c, open };
};
const shot = (p, name) => p.waitForTimeout(300).then(() => p.screenshot({ path: `${out}/${name}.png` }));
const names = p => p.evaluate(() => [...document.querySelectorAll('#datelist .n')].map(e => e.textContent).join());
/* Which chip is on, and what the one with the menu says. */
const label = p =>
  p.evaluate(() => {
    const all = document.querySelector('#allgo'),
      some = document.querySelector('#makergo'),
      on = all.matches('.on');
    if (on === some.matches('.on') || on !== (all.getAttribute('aria-pressed') === 'true')) return 'both or neither';
    return on ? all.innerText.trim() : some.innerText.trim();
  });
const pick = (p, name) => p.click(`#makermenu label:has-text("${name}")`);
const ticked = p =>
  p.evaluate(() =>
    [...document.querySelectorAll('#makermenu input:checked')]
      .map(i => i.closest('label').querySelector('span:not(.face)').textContent)
      .join(),
  );
const rani = p => p.evaluate(mail => JSON.parse(localStorage['moment-share']).accounts[mail], RANI);
const body = p => p.innerText('#sharebody');
const press = (p, text) => p.click(`#sharebody button:text-is("${text}")`);

const owner = async () => {
  const { open } = await mk();
  const p = await open();
  ok('starts with everyone', (await label(p)) === 'Semua orang' && (await names(p)).split(',').length === 5);
  ok('two chips', (await p.innerText('#allgo')) === 'Semua orang' && (await p.innerText('#makername')) === 'Orang');
  await shot(p, 'all');
  await p.click('#makergo');
  const rows = await p.evaluate(() =>
    [...document.querySelectorAll('#makermenu label')].map(l => l.innerText.replace(/\s+/g, ' ').trim()).join(' | '),
  );
  ok(
    'me first, then the friends, also one who left',
    /^R Saya 2 acara \| D Dimas 1 acara \| B Budi 1 acara \| L Lina 1 acara$/.test(rows),
    rows,
  );
  const fill = await p.evaluate(() => {
    const [bar, a, b] = ['#makers', '#allgo', '#makergo'].map(q => document.querySelector(q).getBoundingClientRect()),
      list = document.querySelector('#makers').parentElement,
      pad = parseFloat(getComputedStyle(document.querySelector('#makers')).paddingLeft);
    return { left: a.left - bar.left - pad, right: bar.right - pad - b.right, spare: list.clientWidth - bar.width };
  });
  ok(
    'the chips fill the panel',
    Math.abs(fill.left) < 1.5 && Math.abs(fill.right) < 1.5 && Math.abs(fill.spare) < 48,
    JSON.stringify(fill),
  );
  await checkAxe(p, 'axe the menu');
  await p.click('.addperson');
  ok(
    'adding a person opens Share',
    (await p.isHidden('#makermenu')) && (await p.innerText('#sharetitle')) === 'Undang untuk mengedit' && (await p.isVisible('#mate')),
  );
  await shot(p, 'add-person');
  await p.keyboard.press('Escape');
  ok('and leads back to the chip', (await p.evaluate(() => document.activeElement.id)) === 'makergo');
  await p.click('#makergo');
  await pick(p, 'Saya');
  ok('only mine', (await names(p)) === 'Ulang Tahun Ibu,Arisan' && (await label(p)) === 'Saya' && (await ticked(p)) === 'Saya');
  await pick(p, 'Budi');
  ok(
    'several at once',
    (await names(p)) === 'Ulang Tahun Ibu,Piknik,Arisan' &&
      /^(Saya, Budi|2 orang)$/.test(await label(p)) &&
      (await ticked(p)) === 'Saya,Budi',
  );
  await pick(p, 'Dimas');
  ok('three are counted', (await label(p)) === '3 orang');
  ok('the words fit', await p.evaluate(() => (e => e.scrollWidth <= e.clientWidth)(document.querySelector('#makername'))));
  await shot(p, 'menu');
  await pick(p, 'Saya');
  await pick(p, 'Budi');
  ok('one friend', (await names(p)) === 'Futsal' && (await label(p)) === 'Dimas');
  await p.keyboard.press('Escape');
  ok(
    'Escape closes and gives the focus back',
    (await p.isHidden('#makermenu')) && (await p.evaluate(() => document.activeElement.id)) === 'makergo',
  );
  ok(
    'the calendar follows',
    (await p
      .locator('#yearbox [data-date="2027-06-02"]')
      .evaluate(b => !b.closest('.own') && !b.querySelector('.own') && !b.matches('.own'))) &&
      (await p
        .locator('#yearbox [data-date="2027-01-12"]')
        .evaluate(b => b.matches('.own') || !!b.closest('.own') || !!b.querySelector('.own'))),
  );
  await checkAxe(p, 'axe one friend');
  await shot(p, 'one');
  await p.click('#yearbox [data-date="2027-01-12"]');
  const day = await p.innerText('#noteday');
  ok('and so does the date', /Futsal/.test(day) && !/Ulang Tahun Ibu/.test(day), day);
  await p.fill('#ename', 'Makan siang');
  await p.click('#savenote');
  ok('what I add is never hidden', /Makan siang/.test(await names(p)) && /^(Saya, Dimas|2 orang)$/.test(await label(p)), await label(p));
  await p.keyboard.press('/');
  await p.fill('#q', 'Piknik');
  ok('search still finds everything', /Piknik/.test(await p.innerText('#hits')));
  await p.keyboard.press('Enter');
  await p.waitForSelector('#note[open]');
  ok('and shows what it found', /Piknik/.test(await names(p)));
  await p.keyboard.press('Escape');
  await p.evaluate(() => (location.hash = '#2027-02'));
  await p.waitForSelector('#stage [data-date]');
  await p.click('#allgo');
  ok('one press leads back to everyone, in a month too', (await label(p)) === 'Semua orang' && /Piknik/.test(await p.innerText('#stage')));
  await p.click('#makergo');
  await pick(p, 'Lina');
  ok('in a month too', !/Piknik/.test(await p.innerText('#stage')) && (await p.isVisible('.viewhead #makergo')));
  await p.keyboard.press('Escape');
  await shot(p, 'month');
  await p.evaluate(() => (location.hash = '#2027'));
  await p.waitForSelector('#datelist li');
  ok('and it stays for the year', (await names(p)) === 'Reuni');
  const kept = (await rani(p)).events.length;
  ok('nothing was removed', kept === 6, String(kept));
  await p.reload();
  ok('a refresh shows everyone again', (await label(p)) === 'Semua orang');
};

const others = async () => {
  const { open } = await mk({ events: EVENTS.filter(e => e.by !== 'm:b') });
  const g = await open('#bareng=' + EDIT);
  await g.click('#makergo');
  ok('only the owner adds people', (await g.locator('.addperson').count()) === 0);
  await pick(g, 'Saya');
  ok('for a friend, mine are the ones they added', (await names(g)) === 'Futsal', await names(g));
  await pick(g, 'Saya');
  await pick(g, 'Rani');
  ok('and the owner has a name', (await names(g)) === 'Ulang Tahun Ibu,Arisan');
  await pick(g, 'Rani');
  await pick(g, 'Budi');
  await g.keyboard.press('Escape');
  ok(
    'nobody added anything: it says so',
    (await names(g)) === '' && /Belum ada acara dari yang dipilih/.test(await g.innerText('#dempty')),
  );
  await shot(g, 'nothing');
  await g.click('#showall');
  ok('and leads back to all', (await names(g)).split(',').length === 4 && (await g.isHidden('#dempty')));
  await g.click('#me');
  ok('a friend who edits is not offered a calendar of their own', !/kalenderku/i.test(await body(g)));
  const v = await open('#lihat=' + LOOK);
  await v.click('#makergo');
  await pick(v, 'Dimas');
  ok('who only looks chooses people too', (await names(v)) === 'Futsal' && !/Saya/.test(await v.innerText('#makermenu')), await names(v));
  await v.keyboard.press('Escape');
  const alone = await mk({ team: [], events: EVENTS.filter(e => !e.by) });
  ok('not there in a calendar of one person', await (await alone.open()).isHidden('#makers'));
};

const small = async () => {
  for (const [width, colorScheme] of [
    [375, 'dark'],
    [320, 'light'],
    [800, 'light'],
  ]) {
    const { open } = await mk({ width, colorScheme });
    const p = await open();
    const r = await p.evaluate(() => {
      const b = document.querySelector('#makergo').getBoundingClientRect(),
        a = document.querySelector('#allgo').getBoundingClientRect();
      return {
        above: b.bottom < document.querySelector('#yearbox').getBoundingClientRect().top,
        tall: b.height >= 44 && a.height >= 44 && a.right < b.left && a.top === b.top && b.right <= innerWidth,
        wide: document.documentElement.scrollWidth <= innerWidth,
      };
    });
    ok(`${width}px: above the calendar`, r.above && r.tall && r.wide, JSON.stringify(r));
    await p.click('#makergo');
    await pick(p, 'Saya');
    await pick(p, 'Dimas');
    const box = await p.locator('#makermenu').boundingBox();
    ok(
      `${width}px: adding a person is in sight in the menu`,
      await p.evaluate(() => {
        const a = document.querySelector('.addperson').getBoundingClientRect(),
          b = document.querySelector('#makermenu').getBoundingClientRect();
        return a.height >= 44 && a.bottom <= b.bottom + 1 && a.bottom <= innerHeight;
      }),
    );
    if (width < 600)
      ok(
        `${width}px: the chips fill the width`,
        await p.evaluate(() => {
          const [a, b] = ['#allgo', '#makergo'].map(q => document.querySelector(q).getBoundingClientRect());
          return b.right - a.left > innerWidth - 50;
        }),
      );
    ok(`${width}px: the menu fits and stays open`, box.x >= 0 && box.x + box.width <= width && (await p.isVisible('#makermenu')));
    await shot(p, `${width}`);
    if (width === 375) await checkAxe(p, 'axe phone and dark');
    await p.keyboard.press('Escape');
    await p.evaluate(() => (location.hash = '#2027-01'));
    await p.waitForSelector('#stage [data-date]');
    ok(
      `${width}px: above the month`,
      (await p.isVisible('#makergo')) && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)),
    );
    await shot(p, `${width}-month`);
  }
};

/* The chips stay in sight while the list scrolls, and the names of the months stop below them. */
const sticky = async (width, height) => {
  const many = Array.from({ length: 60 }, (_, i) => ({
    name: `Acara ${i}`,
    date: `2027-${String(1 + Math.floor(i / 5)).padStart(2, '0')}-${String(1 + (i % 5) * 4).padStart(2, '0')}`,
    ...(i % 2 && { from: 'Dimas', by: 'm:d' }),
  }));
  const { c, open } = await mk({ width, height, events: many });
  const p = await open(),
    at = `${width}x${height}`;
  await p.evaluate(() => {
    const box = document.querySelector('.mine .group');
    if (box.scrollHeight > box.clientHeight + 4 && getComputedStyle(box).overflowY === 'auto') box.scrollTop = 900;
    else scrollTo(0, document.querySelector('.mine').getBoundingClientRect().top + scrollY + 700);
  });
  await p.waitForTimeout(150);
  const r = await p.evaluate(() => {
    const seen = q => {
      const b = document.querySelector(q),
        a = b.getBoundingClientRect(),
        top = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
      return a.top >= 0 && a.bottom <= innerHeight && b.contains(top);
    };
    const bar = document.querySelector('#makers').getBoundingClientRect(),
      heads = [...document.querySelectorAll('.datelist h3')].map(h => h.getBoundingClientRect()),
      stuck = heads.filter(h => h.top < bar.bottom + 1 && h.bottom > bar.bottom + 8);
    return { all: seen('#allgo'), some: seen('#makergo'), gap: stuck.map(h => h.top - bar.bottom), bar: bar.bottom };
  });
  ok(`${at}: the chips stay at the top`, r.all && r.some, JSON.stringify(r));
  ok(`${at}: a month name sticks right below them`, r.gap.length === 1 && Math.abs(r.gap[0]) <= 1.5, JSON.stringify(r));
  await p.click('#makergo');
  await pick(p, 'Budi');
  await pick(p, 'Dimas');
  await p.waitForTimeout(150);
  const m = await p.evaluate(() => {
    const a = document.querySelector('#makergo').getBoundingClientRect(),
      b = document.querySelector('#makermenu').getBoundingClientRect();
    return { open: document.querySelector('#makermenu').matches(':popover-open'), gap: b.top - a.bottom };
  });
  ok(`${at}: the menu stays with its chip while people are chosen`, m.open && Math.abs(m.gap - 8) < 1, JSON.stringify(m));
  await shot(p, `sticky-${width}`);
  await c.close();
};
const stays = () => Promise.all([sticky(1280, 800), sticky(1440, 500), sticky(800, 900), sticky(375, 700), sticky(320, 600)]);

/* No way around asking, and the request goes to the owner. */
const looking = async () => {
  const { open } = await mk();
  const p = await open(),
    v = await open('#lihat=' + LOOK);
  const before = JSON.stringify((await rani(v)).events);
  await v.keyboard.press('t');
  ok('T asks', !(await v.evaluate(() => document.querySelector('#note').open)) && /Rani akan melihat/.test(await body(v)));
  await v.keyboard.press('Escape');
  await v.keyboard.press('s');
  ok('Share is there, with asking to edit', /Edit bareng\s+Minta akses edit/.test(await body(v)));
  await v.click('[data-step=open]');
  ok(
    'the link they came with can be passed on, not turned off',
    (await v.inputValue('#sharelink')).endsWith('#lihat=' + LOOK) && (await v.locator('#sharebody .hold').count()) === 0,
  );
  await v.keyboard.press('Escape');
  await v.keyboard.press('/');
  await v.fill('#q', 'Zzz');
  await v.keyboard.press('Enter');
  ok(
    'a new event from the search asks too',
    !(await v.evaluate(() => document.querySelector('#note').open)) && /Rani akan melihat/.test(await body(v)),
  );
  await v.keyboard.press('Escape');
  await v.click('#yearbox [data-date="2027-04-13"]');
  ok(
    'a date only offers to ask',
    !(await v.evaluate(() => document.querySelector('#note').open)) && /Minta akses edit/.test(await body(v)),
  );
  await v.keyboard.press('Escape');
  await v.click('#datelist button');
  ok('so does an event', !(await v.evaluate(() => document.querySelector('#note').open)) && /Minta akses edit/.test(await body(v)));
  await v.keyboard.press('Escape');
  await v.click('.addphoto >> nth=1');
  ok('and adding a photo', /Rani akan melihat/.test(await body(v)));
  await v.keyboard.press('Escape');
  await v.click('#add');
  await press(v, 'Kirim permintaan');
  await v.fill('#mail', 'sari@contoh.id');
  await v.click('#sharebody [type=submit]');
  await v.fill('#code', await v.innerText('.proto b'));
  await v.click('#sharebody [type=submit]');
  await v.fill('#myname', 'Sari');
  await v.click('#sharebody [type=submit]');
  await v.waitForFunction(() => document.querySelector('#add').innerText === 'Permintaan terkirim');
  const asks = (await rani(v)).asks;
  ok(
    'the request is with the owner',
    asks.length === 1 && asks[0].email === 'sari@contoh.id' && !(await rani(v)).team.some(m => m.name === 'Sari'),
  );
  ok(
    'until then nothing can be edited',
    !/Edit kalender ini/.test(await v.innerText('body')) && JSON.stringify((await rani(v)).events) === before,
  );
  await v.keyboard.press('Escape');
  await p.bringToFront();
  await p.click('#share');
  await p.click('[data-step=team]');
  ok('only the owner decides', /Sari/.test(await body(p)));
  await p.click('#sharebody button:has-text("Terima")');
  await v.waitForFunction(() => document.querySelector('#add').innerText === 'Edit kalender ini');
  await v.bringToFront();
  await v.click('#add');
  await v.waitForFunction(() => document.documentElement.dataset.guest === 'bareng');
  await v.click('#yearbox [data-date="2027-04-13"]');
  await v.fill('#ename', 'Dari Sari');
  await v.click('#savenote');
  ok(
    'after a yes it can',
    (await rani(v)).events.some(e => e.name === 'Dari Sari' && e.from === 'Sari'),
  );
};

/* Export works for who only looks, after logging in. */
const exporting = async () => {
  const { open } = await mk();
  const v = await open('#lihat=' + LOOK);
  await v.keyboard.press('e');
  await v.click('[data-format=mini]');
  ok('export asks to log in', (await v.innerText('#sharetitle')) === 'Login' && /export/.test(await body(v)));
  await v.fill('#mail', 'sari@contoh.id');
  await v.click('#sharebody [type=submit]');
  await v.fill('#code', await v.innerText('.proto b'));
  await v.click('#sharebody [type=submit]');
  await v.fill('#myname', 'Sari');
  const [file] = await Promise.all([v.waitForEvent('download', { timeout: 20000 }), v.click('#sharebody [type=submit]')]);
  ok('and then runs, without sending a request', /\.pdf$/.test(file.suggestedFilename()) && !(await rani(v)).asks.length);
};

const parts = { stays, exporting, owner, others, small, looking };
await Promise.all(
  Object.entries(parts).map(([name, run]) => run().catch(e => ok(name + ' ran to the end', false, e.message.slice(0, 500)))),
);
await finish();
