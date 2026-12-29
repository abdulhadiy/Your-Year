/* Sharing: log in, share a view, export, and the account. Whoever opens a link has a browser of their own. */
import { addPhotos, newWorld, visit, soon, settled, logIn, url, errs, ok, checkAxe, finish, out, openMore } from './helpers.mjs';

const EVENTS = [
  { name: 'Ulang Tahun Ibu', date: '2027-01-12' },
  { name: 'Rahasia', date: '2027-02-14' },
  { name: 'Arisan', date: '2027-06-02' },
];
const mk = async ({ width = 1280, height = 800, events = EVENTS, w = newWorld(), lang = { lang: 'id' }, ...rest } = {}) => {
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
    { 'moment-lang': lang, 'moment-design': { events, month: 0 } },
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
  /* Someone else, with an empty browser. */
  const other = async (to, more = {}) => (await mk({ width, height, events: [], w, ...rest, ...more })).open(to);
  return { c, open, other, w };
};
const session = p => p.evaluate(() => JSON.parse(localStorage['moment-account'] || '{}').session?.email);
const design = p => p.evaluate(() => JSON.parse(localStorage['moment-design'] || '{}'));
const title = p => p.innerText('#sharetitle');
const press = (p, text) => p.click(`#sharebody button:text-is("${text}"), #etc button:has(> span:text-is("${text}"))`);
/* Invites one address to look, and gives its link. */
const SARI = 'sari@contoh.id';
const invite = async (p, mail = SARI) => {
  await p.fill('#mate', mail);
  await go(p);
  await p.waitForSelector('#sharelink');
  return p.inputValue('#sharelink');
};
const go = p => p.click('#sharebody [type=submit]');
const hold = async (p, text) => {
  await p.hover(`#sharebody .hold:has-text("${text}")`);
  await p.mouse.down();
  await p.waitForTimeout(2150);
  await p.mouse.up();
};
const owner = async () => {
  const { c, open, other, w } = await mk();
  const p = await open();
  ok('the invitation row is there with three events', await p.isVisible('#invite'));
  await p.keyboard.press('s');
  ok(
    'S opens sharing, which starts with logging in',
    (await title(p)) === 'Login untuk Share' && (await p.locator('[data-step]').count()) === 0,
  );
  ok('the title has the focus', (await p.evaluate(() => document.activeElement.id)) === 'sharetitle');
  ok(
    'it shows what sharing gives, as three points above the button',
    (await p.locator('#sharebody > .facts:first-child li').allInnerTexts()).map(t => t.split('\n')[0]).join() ===
      'Plan bareng teman,Bagikan untuk dilihat,Hanya yang Anda undang',
  );
  await checkAxe(p, 'axe login');
  await p.screenshot({ path: out + '/login.png' });
  await p.evaluate(() => void (window.googleAs = ''));
  await p.click('#google');
  await p.waitForSelector('#sharenote:not([hidden])');
  ok('closing the window of Google says so, and it can be tried again', /dibatalkan/.test(await p.innerText('#sharenote')));
  await p.evaluate(() => void (window.googleAs = 'nobody'));
  await p.click('#google');
  await p.waitForFunction(() => /tidak mengenali/.test(document.querySelector('#sharenote').innerText));
  ok('a pass that Google does not know is refused', (await title(p)) === 'Login untuk Share');
  ok(
    'there is no field for an address and nothing about a test',
    !(await p.locator('#sharebody input').count()) && !/prototipe|contoh/i.test(await p.innerText('#sharebody')),
  );
  ok('nothing is kept before logging in', !Object.keys(await w.accounts()).length && !(await session(p)));
  await logIn(p);
  await p.waitForSelector('[data-step=look]');
  ok('then the choices are there', (await title(p)) === 'Share' && (await p.locator('[data-step]').count()) === 2);
  await checkAxe(p, 'axe share');
  await p.click('[data-step=look]');
  ok(
    'the invitation to look marks what is allowed and what is not',
    /Bisa melihat\s+Semua acara dan foto\s+Tidak bisa mengubah\s+Teman bisa meminta akses edit/.test(await p.innerText('.facts')) &&
      (await p.locator('.facts .can').count()) === 2 &&
      (await p.locator('.facts .not').count()) === 1,
  );
  ok('the events are in the account', await soon(async () => (await w.accounts())['rani@contoh.id'].events.length === 3));

  /* Only people who were invited, and only logged in. */
  ok('there is no link for anyone', !/siapa saja/i.test(await p.innerText('#sharebody')));
  const look = await invite(p);
  ok('the link has 128 random bits', /#lihat=[\w-]{22}$/.test(look));
  await p.waitForFunction(() => document.querySelector('#toast').innerText.includes('Link disalin'));
  ok('and is copied', (await p.evaluate(() => window.copied)) === look);
  const v = await other(look);
  ok(
    'without logging in it shows nothing',
    (await v.isVisible('#join')) &&
      !/Arisan/.test(await v.evaluate(() => document.querySelector('#datelist').textContent + document.body.innerText)),
  );
  ok(
    'no account button there, but the language',
    (await v.isHidden('#me')) && (await v.locator('.tools [data-lang]:visible').count()) === 2,
  );
  await logIn(v, SARI, 'Sari', '#joingo');
  await v.waitForSelector('#sharesheet', { state: 'hidden' });
  const seen = await v.innerText('body');
  ok('the view page names the owner', (await v.title()) === 'Kalender Rani 2027');
  ok(
    'it shows every event',
    EVENTS.every(e => seen.includes(e.name)),
  );
  ok('and the long breaks', (await v.locator('.off').count()) > 20 && (await v.locator('.hol').count()) > 10);
  ok('changing it starts with asking', (await v.innerText('#add')) === 'Minta akses edit');
  await v.click('#yearbox [data-date="2027-01-12"]');
  ok(
    'a date opens for reading',
    /Ulang Tahun Ibu/.test(await v.innerText('#sharebody')) && (await v.locator('#sharebody :is(input,.hold)').count()) === 0,
  );
  await checkAxe(v, 'axe view page');
  await v.click('#closeshare');
  await v.keyboard.press('e');
  await v.waitForSelector('#printsheet[open], dialog[open] [data-format=device]');
  await v.keyboard.press('Escape');
  await v.keyboard.press('s');
  ok('the shortcuts work there too', (await v.innerText('#sharetitle')) === 'Minta akses edit');
  await v.keyboard.press('Escape');

  /* A new event is there without doing anything. */
  await v.keyboard.press('/');
  await v.fill('#q', 'arisan');
  ok('looking for an event works there too', /Arisan/.test(await v.innerText('#hits')));
  await v.keyboard.press('Escape');
  await p.bringToFront();
  await p.keyboard.press('Escape');
  await p.click('#yearbox [data-date="2027-10-05"]');
  await p.fill('#ename', 'Piknik');
  await p.click('#savenote');
  await v.waitForFunction(() => document.querySelector('#datelist').innerText.includes('Piknik'));
  ok('the link follows the calendar', true);
  await p.click('#share');
  await p.click('[data-step=look]');
  await p.click('#sharebody .row.wide:has-text("Sari")');
  ok('and stays the same link', (await p.inputValue('#sharelink')) === look);

  /* Off is off. */
  await p.hover('#sharebody .hold');
  await p.mouse.down();
  await p.waitForTimeout(400);
  await p.mouse.up();
  ok('a short press takes nobody out', (await w.accounts())['rani@contoh.id'].viewers.length === 1);
  await hold(p, 'Keluarkan');
  await v.waitForSelector('#gone:not([hidden])');
  ok('the open page closes at once', !(await v.innerText('body')).includes('Ulang Tahun Ibu'));
  const dead = await other(url + '#titip=nonsense'),
    text = await dead.innerText('main');
  ok('a dead and a wrong link look the same', text === (await v.innerText('main')) && /sudah tidak aktif/.test(text));
  await checkAxe(dead, 'axe dead link');
  await dead.click('#gonemine');
  await logIn(dead, 'rani@contoh.id', null);
  await dead.waitForFunction(() => location.hash === '#2027' && !document.documentElement.dataset.guest);
  ok('and leads to the own calendar', await soon(async () => (await dead.innerText('#datelist')).includes('Rahasia')));
  await c.close();
};

const accountTest = async () => {
  const { c, open, w } = await mk();
  const p = await open();
  await p.click('#me');
  await openMore(p);
  ok(
    'the account button leads straight to logging in, with the language',
    (await title(p)) === 'Login' && (await p.isHidden('#shareback')) && (await p.locator('#sharebody [data-lang]').count()) === 2,
    await p.innerText('#sharesheet'),
  );
  await checkAxe(p, 'axe login from the account button');
  await p.screenshot({ path: out + '/login-account.png' });
  await p.keyboard.press('Escape');
  await p.click('#share');
  ok('logging in to share has no language row', !(await p.locator('#sharebody [data-lang]').count()));
  await p.keyboard.press('Escape');
  ok(
    'nobody is logged in: a person instead of initials',
    (await p.getAttribute('#me', 'aria-label')) === 'Akun dan lainnya' && !(await p.innerText('#me')),
  );
  await p.click('#printout');
  ok(
    'export asks to log in first',
    (await title(p)) === 'Login untuk export' &&
      (await p.locator('#sharebody > .facts:first-child li').count()) === 3 &&
      /Kalender Apple[^]*kalender dinding atau meja[^]*saran libur panjang/.test(await p.innerText('#sharebody .facts')),
  );
  ok('and only then', (await p.isHidden('#print')) && !(await session(p)));
  await checkAxe(p, 'axe login for export');
  await p.click('#closeshare');
  ok('closing it leaves everything as it was', (await p.isHidden('#print')) && (await p.isHidden('#sharesheet')));
  await p.click('#printout');
  await logIn(p, 'rani@contoh.id', 'Rani Puspa');
  await p.waitForSelector('[data-format=device]');
  ok('after logging in the choices open by themselves', (await p.isHidden('#sharesheet')) && (await session(p)) === 'rani@contoh.id');
  await p.click('[data-format=device]');
  await p.waitForSelector('#done[open]');
  ok('and a choice runs at once', /^webcal:.*\/api\/kalender\.ics\?link=[\w-]{22}$/.test(await p.getAttribute('#opensub', 'href')));
  ok('and its result is there', (await p.isVisible('#done')) && /Satu langkah lagi/.test(await p.innerText('#donetitle')));
  await p.click('#donesave');
  const [pdf] = await Promise.all([p.waitForEvent('download'), p.click('[data-format=mini]')]);
  ok('the next one asks nothing', /\.pdf$/.test(pdf.suggestedFilename()));
  await p.click('#donesave');
  await p.click('#closeprint');
  ok(
    'initials in the corner',
    (await p.innerText('#me')) === 'RP' && (await p.getAttribute('#me', 'aria-label')) === 'RP, akun Rani Puspa',
  );
  const [a, b] = [await p.locator('#share').boundingBox(), await p.locator('#me').boundingBox()];
  ok('in line with it', b.x > a.x + a.width && b.y === a.y && b.height === a.height && b.width === b.height, JSON.stringify([a, b]));
  await p.click('#share');
  ok('the account is no longer in the share sheet', !(await p.innerText('#sharebody')).includes('rani@contoh.id'));
  await p.keyboard.press('Escape');
  await p.click('#me');
  await openMore(p);
  await checkAxe(p, 'axe account');
  await p.fill('#myname', 'Rani P');
  await go(p);
  ok('the name can be changed', await soon(async () => (await w.accounts())['rani@contoh.id'].name === 'Rani P'));
  ok('and the initials follow', (await p.innerText('#me')) === 'RP');
  await press(p, 'Keluar');
  ok(
    'logging out is asked once, with nothing to choose about this browser',
    /Apakah Anda yakin mau keluar\?/.test(await p.innerText('#sharebody')) && (await p.locator('#sharebody input').count()) === 0,
  );
  await checkAxe(p, 'axe log out');
  await p.screenshot({ path: out + '/log-out.png' });
  await press(p, 'Batal');
  ok('no leads back to the account', !!(await session(p)) && (await title(p)) === 'Akun');
  await openMore(p);
  await press(p, 'Keluar');
  await press(p, 'Keluar');
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  ok('the initials are gone too', !(await p.innerText('#me')));
  ok(
    'logging out empties this browser, and the account keeps everything',
    (await design(p)).events.length === 0 &&
      !(await p.innerText('#datelist')).trim() &&
      !(await session(p)) &&
      (await w.accounts())['rani@contoh.id'].events.length === 3,
  );
  await p.evaluate(() => {
    const d = {
      events: [
        { name: 'Arisan', date: '2027-06-02' },
        { name: 'Baru', date: '2027-09-09' },
      ],
      month: 0,
    };
    localStorage['moment-design'] = JSON.stringify(d);
  });
  await p.reload();
  await p.click('#share');
  await logIn(p, 'rani@contoh.id', null);
  await p.waitForSelector('[data-step=look]');
  const joined = (await design(p)).events.map(e => e.name).sort();
  ok('in the account too', await soon(async () => (await w.accounts())['rani@contoh.id'].events.length === 4));
  ok('logging in again joins both, without doubles', joined.join() === 'Arisan,Baru,Rahasia,Ulang Tahun Ibu', joined.join());
  await p.keyboard.press('Escape');
  await p.click('#me');
  await openMore(p);
  ok('nothing about it below the button', !/yang hilang/.test(await p.innerText('#sharebody')));
  await p.hover('#sharebody .hold');
  await p.waitForSelector('#why:popover-open');
  ok('deleting names what is lost', /4 acara dan 0 link[^]*browser ini ikut terhapus/.test(await p.innerText('#why')));
  await hold(p, 'Hapus akun');
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  ok('the account is gone, and the calendar with it', !Object.keys(await w.accounts()).length && !(await design(p)).events.length);
  await p.click('#yearbox [data-date="2027-01-12"]');
  await p.fill('#ename', 'Ulang Tahun Ibu');
  await p.click('#savenote');

  /* Closing the sheet while the server still answers loses nothing. */
  await p.click('#share');
  await p.route('**/api/login*', async r => {
    await new Promise(next => setTimeout(next, 700));
    await r.continue();
  });
  await logIn(p, 'rani@contoh.id', null);
  await p.waitForTimeout(250);
  await p.keyboard.press('Escape');
  await p.waitForSelector('#myname');
  ok('a sheet closed too early comes back for the name', (await title(p)) === 'Nama yang dilihat teman');
  await p.route('**/api/name*', async r => {
    await new Promise(next => setTimeout(next, 700));
    await r.continue();
  });
  await p.fill('#myname', 'Rani');
  await go(p);
  await p.waitForTimeout(250);
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => document.querySelector('#toast').innerText.includes('disimpan ke akun'));
  ok(
    'closed while the name is saved: logged in, nothing opens, the event is in the account',
    (await p.locator('dialog[open]').count()) === 0 && (await soon(async () => (await w.accounts())['rani@contoh.id'].events.length === 1)),
  );

  /* The server cannot do it: the choice stays and says so. */
  await p.click('#share');
  await p.click('[data-step=look]');
  await p.route('**/api/do*', r => r.abort());
  await p.fill('#mate', SARI);
  await go(p);
  await p.waitForSelector('#sharenote:not([hidden])');
  ok(
    'a failed link says so',
    /Undangannya belum jadi/.test(await p.innerText('#sharenote')) && (await p.locator('#sharelink').count()) === 0,
  );
  await c.close();
};

const small = async () => {
  const states = [];
  for (const [width, height, scheme] of [
    [375, 812, 'dark'],
    [320, 700, 'light'],
    [360, 640, 'light'],
    [700, 900, 'dark'],
  ]) {
    const { c, open, other } = await mk({ width, height, colorScheme: scheme, hasTouch: true, reducedMotion: 'reduce' });
    const p = await open();
    const fits = async (page, name) => {
      const bad = await page.evaluate(() => {
        const box = document.querySelector('dialog[open]') || document,
          out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push('page too wide');
        if (box !== document && box.scrollWidth > box.clientWidth) out.push('sheet too wide');
        for (const b of box.querySelectorAll('button,a[href],label.tick,.top button')) {
          const r = b.getBoundingClientRect();
          if (!r.width || b.matches('.skip,[tabindex="-1"]')) continue;
          if (r.height < 43.5 && !b.matches('.days button,.addphoto,h2 button')) out.push('low ' + b.innerText);
          if (r.right > innerWidth + 1 || r.left < -1) out.push('outside ' + b.innerText);
        }
        const tools = [document.querySelector('.brand'), ...document.querySelectorAll('#search,.tools>*')]
          .filter(e => e.offsetWidth && getComputedStyle(e).position !== 'fixed')
          .map(e => e.getBoundingClientRect());
        for (let i = 1; i < tools.length; i++) if (tools[i].left < tools[i - 1].right) out.push('header overlaps');
        return out;
      });
      if (bad.length) states.push(`${width} ${name}: ${bad}`);
    };
    await fits(p, 'year');
    await p.click('#share');
    await fits(p, 'login');
    await logIn(p);
    await fits(p, 'share');
    await p.click('[data-step=look]');
    await fits(p, 'before the link');
    const link = await invite(p);
    await fits(p, 'link');
    const g = await other(link);
    await fits(g, 'invited');
    await logIn(g, SARI, 'Sari', '#joingo');
    await g.waitForSelector('#sharesheet', { state: 'hidden' });
    await fits(g, 'view');
    if (width === 375) await checkAxe(g, 'axe view page, phone and dark');
    await p.bringToFront();
    await p.click('#shareback');
    await p.click('#shareback');
    await p.click('#closeshare');
    await fits(p, 'year, logged in');
    await p.click('#me');
    await fits(p, 'account');
    await c.close();
  }
  ok('every step fits, from 320 to 700px', !states.length, states.join('\n'));
};

const words = async () => {
  /* Someone without a calendar, whose browser is set to English. */
  const { c, open, other } = await mk({ events: [], locale: 'en-US' });
  const p = await open();
  await p.click('#share');
  await p.evaluate(() => void (window.googleAs = 'rani@contoh.id|Rani'));
  await p.click('#google');
  await p.waitForSelector('#myname');
  ok('Google fills in the name', (await p.inputValue('#myname')) === 'Rani');
  await go(p);
  await p.click('[data-step=look]');
  const link = await invite(p);
  await p.keyboard.press('Escape');
  await p.click('#yearbox [data-date="2027-03-19"]');
  await p.fill('#ename', '<img src=x onerror=alert(1)>');
  await p.click('#savenote');
  const g = await other(link, { lang: {} });
  await logIn(g, SARI, 'Sari', '#joingo');
  await g.waitForSelector('#sharesheet', { state: 'hidden' });
  ok(
    'the page follows the language of the browser',
    (await g.title()) === "Rani's calendar 2027" && (await g.innerText('#add')) === 'Request to edit',
    (await g.title()) + (await g.innerText('#add')),
  );
  ok('names stay plain text', (await g.locator('img[src=x]').count()) === 0 && (await g.innerText('#datelist')).includes('<img src=x'));

  await p.evaluate(() => (localStorage['moment-lang'] = '{"lang":"en"}'));
  await p.reload();
  /* Every step in English, without a word of Indonesian left. */
  let text = await p.innerText('.top');
  await p.click('#share');
  text += await p.innerText('#sharesheet');
  for (const step of ['look', 'team']) {
    await p.click(`[data-step=${step}]`);
    text += await p.innerText('#sharesheet');
    if (step === 'look') {
      await p.click('#sharebody .row.wide');
      text += await p.innerText('#sharesheet');
      await p.click('#shareback');
    }
    await p.click('#shareback');
  }
  await p.keyboard.press('Escape');
  await p.click('#me');
  await openMore(p);
  text += await p.innerText('#sharesheet');
  await p.keyboard.press('Escape');
  await c.setOffline(true);
  await p.click('#yearbox [data-date="2027-11-07"]');
  await p.fill('#ename', 'Offline');
  await p.click('#savenote');
  await p.click('#me');
  await openMore(p);
  await press(p, 'Log out');
  text += await p.innerText('#sharesheet');
  await press(p, 'Log out');
  await p.waitForSelector('#sharebody .hold:has-text("Log out without saving")');
  text += (await p.innerText('#sharesheet')) + (await p.locator('#why').textContent());
  await press(p, 'Try saving again');
  await p.waitForSelector('#sharenote:not([hidden])');
  text += await p.innerText('#sharenote');
  const left = text.match(/\b(teman|titipan|kalender|acara|tanggal|akun|dari|hari|belum|bagikan|matikan|salin|keluar|hapus)\b/gi);
  ok('sharing is all in English', !left, String(left));
  await c.close();
};

/* One account on two devices, without internet for a while, and two people on one computer. */
const devices = async () => {
  const { c, open, other, w } = await mk();
  const p = await open(),
    has = (x, name, there = true) =>
      soon(async () => {
        await x.evaluate(() => dispatchEvent(new Event('online')));
        return (await x.innerText('#datelist')).includes(name) === there;
      });
  await p.click('#share');
  await logIn(p);
  await p.waitForSelector('[data-step=look]');
  await p.keyboard.press('Escape');
  await p.click('#yearbox [data-month="1"]');
  const picture = await p.evaluate(() => {
    const k = Object.assign(document.createElement('canvas'), { width: 3000, height: 2000 });
    k.getContext('2d').fillRect(0, 0, 3000, 2000);
    return k.toDataURL('image/jpeg').split(',')[1];
  });
  await addPhotos(p, [{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(picture, 'base64') }]);
  await p.goBack();
  ok('a photo goes to the account', await soon(async () => (await w.accounts())['rani@contoh.id'].photos[1]?.length === 1));
  const q = await other(url);
  await q.click('#me');
  await logIn(q, 'rani@contoh.id', null);
  await q.waitForSelector('#yearbox .minis img');
  ok('another device has the events and the photo', (await q.innerText('#datelist')).includes('Rahasia'));
  ok(
    'the photo there is at most 2000 pixels wide',
    await soon(() => q.evaluate(() => document.querySelector('.minis img').naturalWidth === 2000)),
  );
  await q.keyboard.press('Escape');
  await q.click('#yearbox [data-date="2027-10-05"]');
  await q.fill('#ename', 'Dari HP');
  await q.click('#savenote');
  ok('what is added there arrives here', await has(p, 'Dari HP'));

  /* Without internet: both change something, and nothing is lost. */
  await c.setOffline(true);
  await p.click('#yearbox [data-date="2027-11-05"]');
  await p.fill('#ename', 'Tanpa internet');
  await p.click('#savenote');
  await q.click('#yearbox [data-date="2027-11-08"]');
  await q.fill('#ename', 'Sementara itu');
  await q.click('#savenote');
  await soon(async () => (await w.accounts())['rani@contoh.id'].events.some(e => e.name === 'Sementara itu'));
  ok('without internet the calendar goes on', (await p.innerText('#datelist')).includes('Tanpa internet'));
  await p.click('#me');
  await openMore(p);
  await press(p, 'Keluar');
  await press(p, 'Keluar');
  await p.waitForFunction(() => document.querySelector('#sharetitle').textContent === 'Belum tersimpan di akun');
  await checkAxe(p, 'axe not saved yet');
  await p.screenshot({ path: out + '/not-saved.png' });
  await press(p, 'Coba simpan lagi');
  await p.waitForSelector('#sharenote:not([hidden])');
  ok(
    'logging out does not delete what is not in the account yet',
    (await design(p)).events.some(e => e.name === 'Tanpa internet'),
  );
  await p.click('#shareback');
  await p.click('#closeshare');
  await c.setOffline(false);
  ok('afterwards both have everything', (await has(p, 'Sementara itu')) && (await has(q, 'Tanpa internet')));

  /* The next person on this computer gets their own calendar, not Rani's. */
  await p.click('#me');
  await openMore(p);
  await press(p, 'Keluar');
  await press(p, 'Keluar');
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  ok(
    'logged out, nothing of it is left in this browser',
    !(await p.innerText('#datelist')).includes('Rahasia') && !(await design(p)).events.length,
  );
  await p.reload();
  await settled(p);
  ok('nor after loading the page again', !(await p.innerText('#datelist')).includes('Rahasia'));
  await p.click('#me');
  await logIn(p, 'dimas@contoh.id', 'Dimas');
  await p.waitForFunction(() => document.querySelector('#me').innerText === 'D');
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  ok('logging in from the account button ends at the calendar', await p.isVisible('#yearbox'));
  ok(
    'somebody else who logs in then starts with their own',
    !(await w.accounts())['dimas@contoh.id'].events.length && !(await p.innerText('#datelist')),
  );
  ok('and nothing of Rani is gone', (await w.accounts())['rani@contoh.id'].events.length === 6);

  /* The login of the other device ends on the server: its copy goes too, unless something is only there. */
  await q.context().clearCookies();
  await q.reload();
  await q.waitForFunction(() => !JSON.parse(localStorage['moment-design']).events.length);
  ok(
    'a login that ended elsewhere empties that browser',
    !(await session(q)) && (await w.accounts())['rani@contoh.id'].events.length === 6,
  );
  await c.close();
};

/* What is seldom needed, and reporting a bug from there. */
/* A browser that lost its copy gets it back from the account. Only pressing Delete takes something out of the account. */
const lost = async () => {
  const { c, open, w } = await mk();
  const p = await open(),
    there = async () => (await w.accounts())['rani@contoh.id'],
    count = async () => (await there()).photos[1]?.length ?? 0,
    seen = n => p.waitForFunction(n => document.querySelectorAll('#stage .photos img').length === n, n),
    forget = ids =>
      p.evaluate(
        ids =>
          new Promise(done => {
            const q = indexedDB.open('moment', 1);
            q.onsuccess = () => {
              const t = q.result.transaction('photos', 'readwrite'),
                st = t.objectStore('photos');
              if (ids)
                st.get('1').onsuccess = e =>
                  st.put(
                    e.target.result.filter((_, i) => !ids.includes(i)),
                    '1',
                  );
              else st.clear();
              t.oncomplete = () => (q.result.close(), done());
            };
          }),
        ids,
      );
  await p.click('#me');
  await logIn(p);
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  await p.click('#yearbox [data-month="1"]');
  const file = Buffer.from(
    await p.evaluate(() => {
      const k = Object.assign(document.createElement('canvas'), { width: 300, height: 200 });
      k.getContext('2d').fillRect(0, 0, 300, 200);
      return k.toDataURL('image/jpeg').split(',')[1];
    }),
    'base64',
  );
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.click('#photoempty')]);
  await chooser.setFiles(['a.jpg', 'b.jpg'].map(name => ({ name, mimeType: 'image/jpeg', buffer: file })));
  ok('two photos are in the account', await soon(async () => (await count()) === 2));
  await p.waitForTimeout(500);
  for (const [name, ids] of [
    ['all photos', null],
    ['one of two photos', [0]],
  ]) {
    await forget(ids);
    await p.reload();
    await seen(2);
    await p.waitForTimeout(800);
    ok(`${name} lost by the browser: back from the account, where nothing is deleted`, (await count()) === 2, await count());
  }
  await p.evaluate(() => localStorage.removeItem('moment-design'));
  await p.reload();
  ok('events lost by the browser come back too', await soon(async () => (await design(p)).events.length === 3));
  await p.waitForTimeout(500);
  ok('and stay in the account', (await there()).events.length === 3);

  /* Deleted without internet, then closed: that is still a deletion. */
  await p.route('**/api/do*', r => r.abort());
  await p.click('#stage .more');
  await p.hover('#photodelete');
  await p.mouse.down();
  await p.waitForTimeout(2150);
  await p.mouse.up();
  await seen(1);
  await p.waitForTimeout(400);
  ok('not in the account yet', (await count()) === 2);
  await p.unroute('**/api/do*');
  await p.reload();
  ok('a photo deleted offline leaves the account later', await soon(async () => (await count()) === 1), await count());
  await p.waitForTimeout(500);
  ok('and stays away', (await p.locator('#stage .photos img').count()) === 1 && (await count()) === 1);
  await c.close();
};

const rest = async () => {
  const w = newWorld({ post: true }),
    { c, open } = await mk({ w });
  const p = await open(),
    head = '#sharebody .etc > button';
  await p.click('#share');
  await logIn(p, 'rani@contoh.id', 'Rani');
  await p.keyboard.press('Escape');
  await p.click('#me');
  ok('the rest of the account is closed at first', (await p.getAttribute(head, 'aria-expanded')) === 'false' && (await p.isHidden('#etc')));
  await p.focus(head);
  await p.keyboard.press('Enter');
  await openMore(p);
  ok(
    'opened, in this order',
    /^Bahasa\s+EN\s+ID\s+Tampilan\s+Lihat pembuat\s+abdulhadiy\.com[^]*Laporkan bug\s+Keluar\s+Hapus akun/.test(await p.innerText('#etc')),
    await p.innerText('#etc'),
  );
  const maker = await p.locator('#etc a').evaluate(a => [a.href, a.target, a.rel].join());
  ok('the maker opens in a tab of its own', maker === 'https://abdulhadiy.com/,_blank,noopener', maker);
  await checkAxe(p, 'axe account, opened');
  await p.click(head);
  await p.waitForSelector('#etc', { state: 'hidden' });
  ok('and closed again', (await p.getAttribute(head, 'aria-expanded')) === 'false');
  await openMore(p);
  await press(p, 'Laporkan bug');
  await go(p);
  ok('an empty report is not sent', (await p.innerText('#bugtext-e')) === 'Ceritakan sedikit dulu, ya.' && !w.mails.length);
  await checkAxe(p, 'axe report');
  await p.fill('#bugtext', 'Tombol <b>export</b> diam.\nSaya pakai Safari.');
  w.fail = true;
  await go(p);
  await p.waitForSelector('#sharenote:not([hidden])');
  ok(
    'a failure says where to write, and the text stays',
    /belum terkirim.*abdulhadiy8@gmail\.com/.test(await p.innerText('#sharenote')) && (await p.inputValue('#bugtext')).startsWith('Tombol'),
  );
  w.fail = false;
  await p.click('#shareback');
  ok('going back finds the rest still open', await p.isVisible('#etc'));
  await p.click('#etc button:has-text("Laporkan bug")');
  ok('and the text is kept', (await p.inputValue('#bugtext')).startsWith('Tombol'));
  await go(p);
  await p.waitForSelector('#toast:popover-open');
  const [m] = w.mails;
  ok('sent, and said so', w.mails.length === 1 && /Laporan terkirim/.test(await p.innerText('#toast')) && (await title(p)) === 'Akun');
  ok('to the maker, answered to the writer', m.to === 'abdulhadiy8@gmail.com' && m.reply_to === 'rani@contoh.id' && !m.html);
  ok('with the text and no events', m.text.startsWith('Tombol <b>export</b> diam.\nSaya pakai Safari.') && !/Arisan|Rahasia/.test(m.text));
  await p.keyboard.press('Escape');
  await p.click('#me');
  ok('closed again the next time', await p.isHidden('#etc'));
  await p.keyboard.press('Escape');

  /* The server takes no changes: what is only here stays through a login that ended, and goes only when that is chosen. */
  const broken = r => r.fulfill({ status: 500, contentType: 'application/json', body: '{"why":"broken"}' });
  await p.route('**/api/do*', broken);
  await p.click('#yearbox [data-date="2027-10-05"]');
  await p.fill('#ename', 'Hanya di sini');
  await p.click('#savenote');
  await p.waitForSelector('#note', { state: 'hidden' });
  await c.clearCookies();
  await p.unroute('**/api/do*', broken);
  await p.reload();
  await p.waitForFunction(() => !document.querySelector('#me').innerText);
  await p.waitForTimeout(500);
  ok(
    'a login that ended keeps what never reached the account',
    (await design(p)).events.some(e => e.name === 'Hanya di sini'),
  );
  await p.route('**/api/do*', broken);
  await p.click('#me');
  await logIn(p, 'rani@contoh.id', null);
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  await p.click('#me');
  await openMore(p);
  await press(p, 'Keluar');
  await press(p, 'Keluar');
  await p.waitForSelector('#sharebody .hold');
  await hold(p, 'Keluar tanpa menyimpan');
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  ok(
    'logging out without saving is possible, and loses only that',
    !(await session(p)) && !(await design(p)).events.length && (await w.accounts())['rani@contoh.id'].events.length === 3,
  );
  await c.close();
};

/* Apart from each other, so they can run at the same time. */
await Promise.all(
  [owner(), accountTest(), small(), words(), devices(), rest(), lost()].map((x, i) =>
    x.catch(e =>
      ok(
        ['owner', 'account', 'small', 'words', 'devices', 'rest', 'lost'][i] + ' ran to the end',
        false,
        (e.stack ?? e.message).slice(0, 1500),
      ),
    ),
  ),
);
await finish();
