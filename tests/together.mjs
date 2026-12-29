/* Editing together: the owner invites an address, the friend logs in and changes the same calendar. Owner and friends each have a browser of their own. */
import { newWorld, visit, settled, soon, logIn, url, errs, ok, checkAxe, finish, out, openMore } from './helpers.mjs';

const EVENTS = [
  { name: 'Ulang Tahun Ibu', date: '2027-01-12' },
  { name: 'Rahasia', date: '2027-02-14' },
  { name: 'Arisan', date: '2027-06-02' },
];
const RANI = 'rani@contoh.id',
  DIMAS = 'dimas@contoh.id';
/* Rani is logged in already; login itself is tested in share.mjs. */
const mk = async ({ width = 1280, height = 800, lang = 'id', events = EVENTS, account = {}, post, ...rest } = {}) => {
  const w = newWorld(post);
  await w.seed({ [RANI]: { name: 'Rani', events, ...account } });
  const mine = await browserOf(w, { width, height, lang, events, ...rest });
  await w.enter(mine.c, RANI);
  return { ...mine, w, other: async to => (await browserOf(w, { width, height, lang, events: [], ...rest })).open(to) };
};
const browserOf = async (w, { width, height, lang, events, ...rest }) => {
  const c = await visit(w, { viewport: { width, height }, permissions: ['clipboard-read', 'clipboard-write'], ...rest });
  /* The clipboard is one for the whole computer, and suites run side by side: what was written is kept per page, once writing it worked. */
  await c.addInitScript(() => {
    const write = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = text => write(text).then(() => void (window.copied = text));
  });
  await c.addInitScript(
    s => {
      if (localStorage.seeded) return;
      localStorage.seeded = 1;
      for (const k in s) localStorage[k] = JSON.stringify(s[k]);
    },
    {
      'moment-lang': { lang },
      'moment-design': { events, month: 0 },
    },
  );
  const open = async (to = url) => {
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message));
    p.on(
      'request',
      r =>
        r.url().startsWith(url) ||
        r.url().startsWith('blob:') ||
        r.url().startsWith('https://accounts.google.com/') ||
        errs.push('request to ' + r.url()),
    );
    await p.goto(to);
    await settled(p);
    return p;
  };
  return { c, open };
};
const shot = (p, name) => p.waitForTimeout(450).then(() => p.screenshot({ path: `${out}/${name}.png` }));
const rani = async w => (await w.accounts())[RANI];
const design = p => p.evaluate(() => JSON.parse(localStorage['moment-design']));
const list = p => p.innerText('#datelist');
const body = p => p.innerText('#sharebody');
const press = (p, text) => p.click(`#sharebody button:text-is("${text}"), #etc button:has(> span:text-is("${text}"))`);
const go = p => p.click('#sharebody [type=submit]');
const until = (p, id, text, there = true) =>
  p.waitForFunction(([id, text, there]) => document.querySelector(id).innerText.includes(text) === there, [id, text, there]);
const holdOn = async (p, target) => {
  await p.hover(target);
  await p.mouse.down();
  await p.waitForTimeout(2150);
  await p.mouse.up();
};
const invite = async (p, mail = DIMAS) => {
  await p.click('#share');
  await p.click('[data-step=team]');
  if (!(await p.isVisible('#mate'))) await press(p, 'Undang teman');
  await p.fill('#mate', mail);
  await go(p);
  return p.inputValue('#sharelink');
};
const enter = async (p, mail = DIMAS, name = 'Dimas') => {
  await logIn(p, mail, name, '#joingo');
  await p.waitForSelector('#yearbox');
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
};
const add = async (p, name, date) => {
  await p.click(`#yearbox [data-date="${date}"]`);
  await p.fill('#ename', name);
  await p.click('#savenote');
};
const row = (p, name) => p.click(`#datelist button:has-text("${name}")`);

const together = async () => {
  const { c, open, other, w } = await mk();
  const p = await open();
  await p.click('#share');
  ok('editing together is one of two choices', (await p.locator('[data-step]').count()) === 2);
  await shot(p, 'home');
  await p.click('[data-step=team]');
  ok(
    'it says that nothing is approved first',
    /Bisa melihat\s+Semua acara dan foto\s+Bisa mengubah\s+Tambah, ubah, dan hapus tanpa persetujuan Anda/.test(await body(p)) &&
      (await p.locator('.facts .can').count()) === 2 &&
      !(await p.locator('.facts .not').count()),
  );
  await checkAxe(p, 'axe invite');
  await shot(p, 'invite');
  for (const [mail, why] of [
    ['dimas', /nama@contoh\.com/],
    [RANI, /email Anda sendiri/],
  ]) {
    await p.fill('#mate', mail);
    await go(p);
    ok('refused: ' + mail, why.test(await p.innerText('#mate-e')) && !(await rani(w)).team.length);
  }
  await p.fill('#mate', DIMAS);
  ok('there is nothing to choose about the events', (await p.locator('#sharebody .row.wide').count()) === 0);
  await go(p);
  const link = await p.inputValue('#sharelink');
  ok('the link has 128 random bits', /#bareng=[\w-]{22}$/.test(link));
  await until(p, '#toast', 'Link disalin');
  ok('and is copied', (await p.evaluate(() => window.copied)) === link);
  await checkAxe(p, 'axe invitation');
  await shot(p, 'invitation');
  await p.click('#shareback');
  await press(p, 'Undang teman');
  await p.fill('#mate', DIMAS.toUpperCase());
  await go(p);
  ok('one address is invited once', /sudah diundang/.test(await p.innerText('#mate-e')) && (await rani(w)).team.length === 1);
  await p.click('#shareback');
  await p.click('#shareback');
  await p.click('#closeshare');

  /* Before logging in there is nothing to see. */
  const g = await other(link),
    raw = await g.innerText('body');
  ok(
    'the invitation says who asks and hides the address',
    /Rani mengajak/.test(raw) && raw.includes('d•••@contoh.id') && !raw.includes(DIMAS),
  );
  ok(
    'no event before logging in',
    !EVENTS.some(e => raw.includes(e.name)) && !(await g.isVisible('#page')) && !(await g.isVisible('#add')),
  );
  await checkAxe(g, 'axe invited');
  await shot(g, 'invited');
  await g.keyboard.press('t');
  ok('and no way around it', !(await g.isVisible('dialog[open]')));
  await logIn(g, 'orang@lain.id', null, '#joingo');
  await g.waitForSelector('#joinwrong:not(:empty)');
  ok('another account is refused', /orang@lain\.id, sedangkan undangan ini untuk d•••@contoh\.id/.test(await g.innerText('#joinwrong')));
  ok('and sees nothing either', !/Rahasia/.test(await g.content()));
  /* The message is on screen for a moment only, so it is awaited from here on. */
  const joined = until(p, '#toast', 'Dimas bergabung');
  joined.catch(() => {});
  await enter(g);
  const seen = await g.innerText('body');
  ok('inside: the calendar of Rani', /Kalender Rani/.test(await g.title()) && /Arisan/.test(seen) && /Ulang Tahun Ibu/.test(seen));
  ok('and every event in it', (await list(g)).includes('Rahasia'));
  await checkAxe(g, 'axe shared calendar');
  await shot(g, 'shared');
  await joined;

  /* Adding, changing and deleting, without approval. */
  await add(g, 'Ultah Dimas', '2027-03-19');
  await until(p, '#datelist', 'Ultah Dimas');
  ok(
    'a new event is in the calendar of the owner',
    (await design(p)).events.some(e => e.name === 'Ultah Dimas' && e.from === 'Dimas'),
  );
  await until(p, '#toast', 'Dimas menambah Ultah Dimas');
  await row(g, 'Arisan');
  await g.fill('#ename', 'Arisan RT');
  await g.click('#savenote');
  await until(p, '#datelist', 'Arisan RT');
  ok('an event of the owner can be changed', !(await design(p)).events.some(e => e.name === 'Arisan'));
  await row(g, 'Ulang Tahun Ibu');
  await holdOn(g, '#deletenote');
  await until(p, '#datelist', 'Ulang Tahun Ibu', false);
  await p.click('#yearbox [data-date="2027-03-19"]');
  ok('the owner sees who added it', /Dari Dimas/.test(await p.innerText('#noteday')));
  await p.click('#cancelnote');
  await g.click('#yearbox [data-date="2027-03-19"]');
  ok('for the friend it is their own', /Acara Anda/.test(await g.innerText('#noteday')));
  await g.click('#cancelnote');
  await g.click('#yearbox [data-date="2027-06-02"]');
  ok('and the rest is from Rani', /Dari Rani/.test(await g.innerText('#noteday')));
  await g.fill('#ename', 'Arisan RT');
  await g.click('#savenote');
  ok('no doubles', /sudah dipakai di tanggal itu/.test(await g.innerText('#ename-e')));
  await g.fill('#ename', '');
  await g.click('#cancelnote');

  /* The other way round, and at the same time. */
  await add(p, 'Rapat', '2027-09-08');
  await until(g, '#datelist', 'Rapat');
  ok('what the owner adds reaches the friend', true);
  await row(g, 'Rapat');
  await g.fill('#ename', 'Rapat RT');
  await row(p, 'Rapat');
  await p.fill('#ename', 'Rapat besar');
  await p.click('#savenote');
  await until(g, '#datelist', 'Rapat besar');
  ok('an open sheet keeps its text', (await g.isVisible('#note')) && (await g.inputValue('#ename')) === 'Rapat RT');
  await g.click('#savenote');
  ok(
    'a change from both sides is not overwritten',
    /baru saja diubah/.test(await g.innerText('#ename-e')) && (await list(p)).includes('Rapat besar'),
  );
  await g.fill('#ename', 'Rapat');
  await g.click('#cancelnote');
  await row(p, 'Arisan RT');
  await row(g, 'Arisan RT');
  await holdOn(g, '#deletenote');
  await until(p, '#datelist', 'Arisan RT', false);
  await p.fill('#ename', 'Arisan baru');
  await p.click('#savenote');
  ok(
    'the owner is told in the same way',
    /baru saja diubah/.test(await p.innerText('#ename-e')) && !(await rani(w)).events.some(e => /Arisan/.test(e.name)),
  );
  await p.fill('#ename', 'Arisan RT');
  await p.click('#cancelnote');

  /* What happened while the owner was away. */
  await p.goto(url + 'empty');
  await add(g, 'Larut malam', '2027-11-05');
  await p.goto(url);
  await until(p, '#datelist', 'Larut malam');
  await p.waitForSelector('#newgifts:not([hidden])');
  ok(
    'changes made while the owner was away are kept',
    /Larut malam/.test(await list(p)) && (await rani(w)).events.some(e => e.name === 'Larut malam'),
  );
  ok('the badge counts them, in words too', (await p.getAttribute('#share', 'aria-label')) === 'Share, 6 perubahan baru');
  await p.click('#share');
  ok('and so does the sheet', /6 perubahan baru/.test(await body(p)));
  await p.click('[data-step=team]');
  await checkAxe(p, 'axe friends');
  await shot(p, 'team');
  await p.click('#sharebody .row.wide:has-text("Perubahan teman")');
  const log = await body(p);
  ok(
    'who did what',
    /Dimas menghapus acara\s+Baru\s+\d\d:\d\d\s+\w+\s+\d+\s+Ulang Tahun Ibu/.test(log) &&
      /Dimas mengubah acara\s+(Baru\s+)?\d\d:\d\d\s+\w+\s+\d+\s+Arisan RT/.test(log) &&
      /Sebelumnya Arisan, 2 Juni/.test(log),
  );
  await p.waitForSelector('#newgifts', { state: 'hidden' });
  ok('reading them clears the badge', true);
  await checkAxe(p, 'axe changes');
  await shot(p, 'changes');
  await p.click('[aria-label="Kembalikan Ulang Tahun Ibu"]');
  await until(g, '#datelist', 'Ulang Tahun Ibu');
  ok('a deleted event can be restored, once', (await p.locator('[aria-label="Kembalikan Ulang Tahun Ibu"]').count()) === 0);

  await p.click('#shareback');

  /* Removed is removed, also with a sheet open. */
  await g.click('#yearbox [data-date="2027-12-01"]');
  await g.fill('#ename', 'Terlambat');
  await p.click('#sharebody .row.wide:has-text("Dimas")');
  await checkAxe(p, 'axe one friend');
  await shot(p, 'friend');
  await holdOn(p, '#sharebody .hold');
  await g.waitForSelector('#gone:not([hidden])');
  ok('a removed friend is out at once', !(await g.isVisible('#note')) && !(await g.innerText('main')).includes('Larut'));
  await g.reload();
  await g.waitForFunction(() => {
    if (document.body.innerText.includes('Larut')) window.leaked = true;
    return !document.querySelector('#gone').hidden;
  });
  const leaked = await g.evaluate(() => !!window.leaked);
  ok('and stays out', await g.isVisible('#gone'));
  ok('without seeing the calendar while the server is asked', !leaked);
  ok(
    'what they added stays',
    (await design(p)).events.some(e => e.name === 'Larut malam' && e.from === 'Dimas'),
  );
  await c.close();
};

const people = async () => {
  /* Two friends, the own calendar of the friend, and leaving. */
  const { c, open, other, w } = await mk();
  const p = await open(),
    one = await invite(p);
  await p.click('#shareback');
  await press(p, 'Undang teman');
  await p.fill('#mate', 'sari@contoh.id');
  await go(p);
  await p.waitForSelector('#sharetitle:text-is("sari@contoh.id")');
  const two = await p.inputValue('#sharelink');
  await p.keyboard.press('Escape');
  const g = await other(one),
    h = await other(two);
  await enter(g);
  await enter(h, 'sari@contoh.id', 'Sari');
  await add(g, 'Futsal', '2027-04-07');
  await until(h, '#datelist', 'Futsal');
  await h.click('#yearbox [data-date="2027-04-07"]');
  ok('friends see each other by name', /Dari Dimas/.test(await h.innerText('#noteday')));
  await h.click('#cancelnote');
  ok('the account of a friend stays empty', (await w.accounts())[DIMAS].events.length === 0);
  await g.reload();
  await until(g, '#datelist', 'Futsal');
  ok('still inside after a reload', /Futsal/.test(await list(g)));
  await g.click('#home');
  await until(g, '#toast', 'dimuat ulang');
  ok('and after a refresh', /Futsal/.test(await list(g)));
  await g.click('#yearbox [data-month="3"]');
  await g.click('#stage [data-date="2027-04-20"]');
  await g.fill('#ename', 'Piknik');
  await g.click('#savenote');
  await until(g, '#stage', 'Piknik');
  ok('it works in a month too', /Piknik/.test(await g.innerText('#stage')) && /#bareng=[\w-]{22}\/2027-04$/.test(g.url()));
  await g.goBack();
  await g.click('#me');
  await openMore(g);
  await checkAxe(g, 'axe me');
  await shot(g, 'me');
  await press(g, 'Keluar');
  await press(g, 'Keluar');
  await g.waitForSelector('#join:not([hidden])');
  ok('logged out: nothing to see', (await g.isVisible('#join')) && !(await g.innerText('body')).includes('Futsal'));
  await enter(g, DIMAS, null);
  await g.click('#me');
  await openMore(g);
  await holdOn(g, '#sharebody .hold');
  await g.waitForSelector('#gone:not([hidden])');
  ok('leaving takes one friend out', (await rani(w)).team.map(m => m.name).join() === 'Sari' && (await list(p)).includes('Futsal'));
  await g.click('#gonemine');
  await g.waitForFunction(() => location.hash === '#2027' && !document.documentElement.dataset.guest);

  /* A server that cannot be reached: the text stays. */
  await h.click('#yearbox [data-date="2027-08-03"]');
  await h.fill('#ename', 'Gagal');
  await h.route('**/api/do*', r => r.abort());
  await h.click('#savenote');
  await h.waitForFunction(() => document.querySelector('#ename-e').innerText);
  ok(
    'a change that fails says so and keeps the text',
    /Belum tersimpan/.test(await h.innerText('#ename-e')) && (await h.inputValue('#ename')) === 'Gagal',
  );

  /* No account, no shared calendar. */
  await p.click('#me');
  await openMore(p);
  await holdOn(p, '#sharebody .hold');
  await h.waitForSelector('#gone:not([hidden])');
  ok('without the account of the owner it is over', true);
  await c.close();
};

const expired = async () => {
  const member = (id, more) => ({
    id,
    email: id + '@contoh.id',
    name: '',
    token: id.padEnd(22, 'x'),
    until: Date.now() - 1,
    joined: null,
    ...more,
  });
  const { c, open, other, w } = await mk({ account: { team: [member('lama'), member('ikut', { name: 'Ikut', joined: 1 })], log: [] } });
  const p = await open(),
    g = await other(url + '#bareng=' + 'lama'.padEnd(22, 'x')),
    h = await other(url + '#bareng=' + 'ikut'.padEnd(22, 'x'));
  ok('an invitation that was not accepted in time is dead', await g.isVisible('#gone'));
  ok('one that was accepted keeps working', await h.isVisible('#join'));
  await p.click('#share');
  await p.click('[data-step=team]');
  ok('the owner sees which is which', /Kedaluwarsa/.test(await body(p)) && /Bisa mengedit/.test(await body(p)));
  await p.click('#sharebody .row.wide:has-text("lama@")');
  await press(p, 'Perpanjang');
  await g.waitForSelector('#join:not([hidden])');
  ok('extending wakes it up', true);
  await holdOn(p, '#sharebody .hold');
  await g.waitForSelector('#gone:not([hidden])');
  ok('cancelling ends it', (await rani(w)).team.length === 1);
  await c.close();
};

const small = async () => {
  const bad = [];
  await Promise.all(
    [
      [375, 812, 'dark'],
      [320, 640, 'light'],
      [700, 900, 'dark'],
    ].map(async ([width, height, colorScheme]) => {
      const { c, open, other } = await mk({ width, height, colorScheme, hasTouch: true, reducedMotion: 'reduce' });
      const fits = async (p, name) => {
        const found = await p.evaluate(() => {
          const box = document.querySelector('dialog[open]') || document,
            out = [];
          if (document.documentElement.scrollWidth > innerWidth || (box !== document && box.scrollWidth > box.clientWidth))
            out.push('too wide');
          for (const b of box.querySelectorAll('button,a[href],label.tick')) {
            const r = b.getBoundingClientRect();
            if (!r.width || b.matches('.skip,[tabindex="-1"],.days button,h2 button')) continue;
            if (r.height < 43.5) out.push('low ' + b.innerText);
            if (r.right > innerWidth + 1 || r.left < -1) out.push('outside ' + b.innerText);
          }
          return out;
        });
        if (found.length) bad.push(`${width} ${name}: ${found}`);
        if (width === 375) await shot(p, 'phone-' + name.replace(/ /g, '-'));
      };
      const p = await open();
      await p.click('#share');
      await fits(p, 'home');
      await p.click('[data-step=team]');
      await fits(p, 'invite');
      await p.fill('#mate', 'nama.yang.panjang.sekali@perusahaan-contoh.co.id');
      await go(p);
      await fits(p, 'invitation');
      const g = await other(await p.inputValue('#sharelink'));
      await fits(g, 'invited');
      await enter(g, 'nama.yang.panjang.sekali@perusahaan-contoh.co.id', 'Maria Magdalena Kusumaningtyas');
      await fits(g, 'shared');
      if (width === 375) await checkAxe(g, 'axe shared calendar, phone and dark');
      await g.click('#add');
      await g.fill('#ename', 'Pernikahan Bayu dan Maharani');
      await g.click('#savenote');
      await g.waitForSelector('#note', { state: 'hidden' });
      await g.evaluate(() => scrollTo(0, 0));
      await g.click('#me');
      await fits(g, 'me');
      await p.bringToFront();
      await p.click('#shareback');
      await fits(p, 'team');
      await p.click('#sharebody .row.wide:has-text("Maria")');
      await fits(p, 'friend');
      await p.click('#shareback');
      await p.click('#sharebody .row.wide:has-text("Perubahan teman")');
      await fits(p, 'changes');
      if (width === 375) await checkAxe(p, 'axe changes, phone and dark');
      await c.close();
    }),
  );
  ok('every step fits, from 320 to 700px', !bad.length, bad.join('\n'));
};

const words = async () => {
  const { c, open, other } = await mk({ lang: 'en', events: [{ name: 'Lunch', date: '2027-06-02' }] });
  const p = await open();
  await p.click('#share');
  let text = await body(p);
  await p.click('[data-step=team]');
  text += await body(p);
  await p.fill('#mate', DIMAS);
  await go(p);
  text += await body(p);
  const g = await other(await p.inputValue('#sharelink'));
  text += await g.innerText('body');
  await g.evaluate(() => void (window.googleAs = 'dimas@contoh.id|Dimas'));
  await g.click('#joingo');
  await g.waitForSelector('#myname');
  text += await body(g);
  await go(g);
  await g.waitForSelector('#sharesheet', { state: 'hidden' });
  await row(g, 'Lunch');
  await g.fill('#ename', 'Dinner');
  await g.click('#savenote');
  await g.waitForSelector('#note', { state: 'hidden' });
  await until(p, '#datelist', 'Dinner');
  await g.click('#me');
  text += await g.innerText('#sharesheet');
  await p.click('#shareback');
  text += await body(p);
  await p.click('#sharebody .row.wide:has-text("Changes by friends")');
  text += await body(p);
  ok(
    'the changes are in English',
    /Dimas changed an event\s+New\s+\d\d:\d\d\s+\w+\s+\d+\s+Dinner/.test(text) && /Was Lunch, 2 June/.test(text),
    text.slice(-300),
  );
  const left = text.match(/\b(teman|kalender|acara|undangan|akun|dari|hari|belum|perubahan|keluar|anda|bareng|mengedit)\b/gi);
  ok('editing together is all in English', !left, String(left));
  await c.close();
};

/* Who is changing the calendar right now, seen from both sides. */
const presence = async () => {
  const { c, open, other, w } = await mk();
  const p = await open(),
    link = await invite(p);
  await p.keyboard.press('Escape');
  const g = await other(link);
  await enter(g);
  ok('only looking does not count', (await p.isHidden('#here')) && (await g.isHidden('#here')));
  await g.click('#yearbox [data-date="2027-03-19"]');
  await g.type('#ename', 'Ult');
  await p.waitForSelector('#here:not([hidden])');
  ok(
    'typing does: the friend stands beside the own initials',
    (await p.innerText('#here')) === 'D' && (await p.getAttribute('#here', 'aria-label')) === 'Dimas sedang mengubah',
  );
  const [a, b] = [await p.locator('#here').boundingBox(), await p.locator('#me').boundingBox()];
  ok('left of them, as large', a.x + a.width < b.x && a.height === b.height, JSON.stringify([a, b]));
  await checkAxe(p, 'axe a friend is active');
  await shot(p, 'active');
  await p.hover('#here');
  await p.waitForSelector('#tip:not([hidden])');
  ok('the hint says it in words', (await p.innerText('#tip')) === 'Dimas sedang mengubah');
  await p.click('#here');
  ok('the sheet names who it is', /Dimas/.test(await body(p)));
  await checkAxe(p, 'axe who is active');
  await p.click('#closeshare');
  ok('not themselves', await g.isHidden('#here'));
  await add(p, 'Rapat', '2027-09-08');
  await g.waitForSelector('#here:not([hidden])');
  ok('the friend sees the owner too', (await g.innerText('#here')) === 'R');
  /* Two minutes without a change. */
  await w.change(RANI, a => {
    for (const k in a.here) if (k !== 'owner') a.here[k] -= 121000;
  });
  await p.waitForSelector('#here', { state: 'hidden' });
  ok('after two quiet minutes they are gone', true);
  await g.waitForTimeout(5100);
  await g.type('#ename', 'ah');
  await p.waitForSelector('#here:not([hidden])');
  await g.close({ runBeforeUnload: true });
  await p.waitForSelector('#here', { state: 'hidden' });
  ok('and at once when their page is closed', true);
  await c.close();
};

/* The invitation goes by email, and its link opens on Google's list of accounts. */
const mailed = async () => {
  const { c, open, other, w } = await mk({ post: true });
  const p = await open();
  await p.click('#share');
  await p.click('[data-step=team]');
  ok('says that it goes by email', /Undangan dikirim ke email ini/.test(await body(p)) && !/Kirim linknya/.test(await body(p)));
  await p.fill('#mate', DIMAS);
  await go(p);
  await until(p, '#toast', 'Undangan dikirim ke ' + DIMAS);
  const [m] = w.mails,
    link = await p.inputValue('#sharelink');
  ok(
    'one email, to that address, with that link',
    w.mails.length === 1 && m.to === DIMAS && m.text.includes(link) && m.html.includes(link),
  );
  ok('says who invites', m.subject === 'Rani mengajak Anda mengisi kalender 2027 bersama');
  ok('and the sheet that it was sent', /Email terkirim/.test(await body(p)));
  await checkAxe(p, 'axe mailed');
  await shot(p, 'mailed');
  w.fail = true;
  await press(p, 'Kirim email lagi');
  await p.waitForSelector('#sharenote:not(:empty)');
  ok(
    'a failure is told, and the link is still there',
    /belum terkirim/.test(await p.innerText('#sharenote')) && (await p.inputValue('#sharelink')) === link,
  );
  await shot(p, 'mailfailed');
  ok('and nothing covers it', await p.isHidden('#why'));
  w.fail = false;
  await press(p, 'Kirim email lagi');
  await until(p, '#toast', 'Undangan dikirim');
  ok('sending again works', w.mails.length === 2);
  await press(p, 'Kirim email lagi');
  await soon(() => w.mails.length === 3);
  await until(p, '#sharenote', '', true);
  await p.waitForFunction(() => /Kirim email lagi/.test(document.querySelector('#sharebody').innerText));
  await press(p, 'Kirim email lagi');
  await p.waitForFunction(() => /Batas kirim/.test(document.querySelector('#sharenote').innerText));
  ok('until the limit of that day', w.mails.length === 3);

  const g = await other(link);
  await g.waitForFunction(() => window.tapped === 1);
  ok('the list of accounts shows by itself', (await g.isVisible('#joingo')) && !(await g.isVisible('dialog[open]')));
  await checkAxe(g, 'axe landing');
  await shot(g, 'landing');
  await g.evaluate(() => window.pick('orang@lain.id|Orang'));
  await g.waitForSelector('#joinwrong:not(:empty)');
  ok(
    'another account from it is refused',
    /orang@lain\.id, sedangkan/.test(await g.innerText('#joinwrong')) && !/Rahasia/.test(await g.content()),
  );
  await shot(g, 'landingwrong');
  await g.evaluate(() => window.pick('dimas@contoh.id|Dimas'));
  await g.waitForSelector('#myname');
  await go(g);
  await g.waitForSelector('#yearbox');
  ok('the right one is in', await soon(async () => !!(await rani(w)).team[0].joined));
  const own = await open();
  await own.waitForTimeout(300);
  ok('nowhere else does it show by itself', (await own.evaluate(() => window.tapped)) === undefined);
  await c.close();
};

/* A friend from before, also from before changes carried an id: nothing of theirs is shown as news. */
const past = async () => {
  const at = Date.now() - 1e6,
    event = { name: 'test', date: '2027-01-08' },
    log = [
      { id: 'a', at, who: 'abdul2', what: 'join' },
      { id: 'b', at: at + 1, who: 'abdul2', what: 'add', event },
    ];
  const { c, open } = await mk({ account: { team: [], log } });
  const p = await open();
  await p.waitForTimeout(600);
  ok('nobody invited: no news on Share', await p.isHidden('#newgifts'));
  await p.click('#share');
  await p.click('[data-step=team]');
  await p.waitForFunction(() => document.querySelector('#sharesheet input'));
  ok('and Plan together starts with inviting', !/Perubahan teman/.test(await p.innerText('#sharesheet')), await p.innerText('#sharesheet'));
  await c.close();
};

const parts = { past, mailed, together, people, expired, small, words, presence };
await Promise.all(
  Object.entries(parts).map(([name, run]) => run().catch(e => ok(name + ' ran to the end', false, (e.stack ?? e.message).slice(0, 900)))),
);
await finish();
