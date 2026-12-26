/* Sharing, as a prototype: log in, share a view, export, and the account. The owner and the friend are two tabs of one browser. */
import { browser, url, errs, ok, checkAxe, finish, out } from './helpers.mjs';

const EVENTS = [
  { name: 'Ulang Tahun Ibu', date: '2027-01-12' },
  { name: 'Rahasia', date: '2027-02-14' },
  { name: 'Arisan', date: '2027-06-02' },
];
const mk = async ({ width = 1280, height = 800, events = EVENTS, more = {}, ...rest } = {}) => {
  const c = await browser.newContext({ viewport: { width, height }, permissions: ['clipboard-read', 'clipboard-write'], ...rest });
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
    { 'moment-lang': { lang: 'id' }, 'moment-design': { events, month: 0 }, ...more },
  );
  const open = async (to = url) => {
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message));
    p.on('request', r => r.url().startsWith(url) || r.url().startsWith('blob:') || errs.push('request to ' + r.url()));
    await p.goto(to);
    return p;
  };
  return { c, open };
};
const store = p => p.evaluate(() => JSON.parse(localStorage['moment-share'] || '{}'));
const design = p => p.evaluate(() => JSON.parse(localStorage['moment-design'] || '{}'));
const title = p => p.innerText('#sharetitle');
const press = (p, text) => p.click(`#sharebody button:text-is("${text}")`);
/* The link for anyone is one of two ways to let others look. */
const anyone = async p => {
  if (await p.locator('#sharebody :is(button:text-is("Link untuk siapa saja"),button:text-is("Link for anyone"),.row.wide)').count())
    await p.click(
      '#sharebody :is(button:text-is("Link untuk siapa saja"),button:text-is("Link for anyone"),.row.wide:has-text("siapa saja"),.row.wide:has-text("anyone"))',
    );
};
const go = p => p.click('#sharebody [type=submit]');
const hold = async (p, text) => {
  await p.hover(`#sharebody .hold:has-text("${text}")`);
  await p.mouse.down();
  await p.waitForTimeout(2150);
  await p.mouse.up();
};
const logIn = async (p, mail = 'rani@contoh.id', name = 'Rani') => {
  await p.fill('#mail', mail);
  await go(p);
  await p.fill('#code', await p.innerText('.proto b'));
  await go(p);
  if (name) {
    await p.fill('#myname', name);
    await go(p);
  }
};
const owner = async () => {
  const { c, open } = await mk();
  const p = await open();
  ok('the invitation row is there with three events', await p.isVisible('#invite'));
  await p.keyboard.press('s');
  ok('S opens sharing, which starts with logging in', (await title(p)) === 'Login' && (await p.locator('[data-step]').count()) === 0);
  ok('the title has the focus', (await p.evaluate(() => document.activeElement.id)) === 'sharetitle');
  ok('it says why', (await p.innerText('#sharebody')).includes('membagikan kalender atau mengajak teman'));
  await p.fill('#mail', 'rani');
  await go(p);
  ok('a wrong address is explained', /nama@contoh\.com/.test(await p.innerText('#mail-e')) && (await p.inputValue('#mail')) === 'rani');
  await checkAxe(p, 'axe login with an error');
  await p.fill('#mail', 'rani@contoh.id');
  await go(p);
  const code = await p.innerText('.proto b'),
    wrong = code === '111111' ? '222222' : '111111';
  ok('one field for the code, filled in by the system', (await p.getAttribute('#code', 'autocomplete')) === 'one-time-code');
  ok('a new code has to wait', await p.isDisabled('#sharebody .quiet'));
  await p.fill('#code', wrong);
  await go(p);
  ok('a wrong code keeps the text and counts', /Sisa 4/.test(await p.innerText('#code-e')) && (await p.inputValue('#code')) === wrong);
  for (let i = 0; i < 4; i++) await go(p);
  await p.fill('#code', code);
  await go(p);
  ok('after five wrong codes the right one is refused', /5 kali salah/.test(await p.innerText('#code-e')));
  ok('nothing is kept before logging in', !(await store(p)).accounts);
  await p.click('#shareback');
  await logIn(p);
  ok('then the choices are there', (await title(p)) === 'Share' && (await p.locator('[data-step]').count()) === 2);
  await checkAxe(p, 'axe share');
  await p.click('[data-step=look]');
  await anyone(p);
  const s = await store(p);
  ok('the events are in the account', s.accounts['rani@contoh.id'].events.length === 3);

  /* The view link holds every event, now and later. */
  ok('nothing to choose: everyone sees all events', (await p.locator('#sharebody input').count()) === 0);
  ok(
    'it says so before there is a link',
    /semua acara dan foto di kalender ini, termasuk yang ditambahkan nanti \(sekarang 3 acara\)/.test(await p.innerText('#sharebody')),
  );
  await checkAxe(p, 'axe before the link');
  await press(p, 'Buat link');
  await p.waitForSelector('#sharelink');
  const look = await p.inputValue('#sharelink');
  ok(
    'what the link does, and the same last day as before it was made',
    /Siapa saja yang punya link[\s\S]+Hanya melihat[\s\S]+sekarang 3 acara[\s\S]+Sampai 31 Januari 2028/.test(await p.innerText('.facts')),
  );
  ok('the link has 128 random bits', /#lihat=[\w-]{22}$/.test(look));
  await p.waitForFunction(() => document.querySelector('#toast').innerText.includes('Link disalin'));
  ok('and is copied', (await p.evaluate(() => window.copied)) === look);
  const v = await open(look);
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
  await v.waitForSelector('#print[open]');
  await v.keyboard.press('Escape');
  await v.keyboard.press('s');
  ok('the shortcuts work there too', await v.isVisible('#sharesheet[open] [data-step=open]'));
  await v.keyboard.press('Escape');

  /* A new event is there without doing anything. */
  await v.keyboard.press('/');
  await v.fill('#q', 'arisan');
  ok('looking for an event works there too', /Arisan/.test(await v.innerText('#hits')));
  await v.keyboard.press('Escape');
  ok(
    'no account button there, but the language',
    (await v.isHidden('#me')) && (await v.locator('.tools [data-lang]:visible').count()) === 2,
  );
  await p.bringToFront();
  await p.keyboard.press('Escape');
  await p.click('#yearbox [data-date="2027-10-05"]');
  await p.fill('#ename', 'Piknik');
  await p.click('#savenote');
  await v.waitForFunction(() => document.querySelector('#datelist').innerText.includes('Piknik'));
  ok('the link follows the calendar', true);
  await p.click('#share');
  await p.click('[data-step=look]');
  await anyone(p);
  ok('and stays the same link', (await p.inputValue('#sharelink')) === look);

  /* Off is off. */
  const p2 = p.locator('#sharebody .hold');
  await p2.hover();
  await p.mouse.down();
  await p.waitForTimeout(400);
  await p.mouse.up();
  ok('a short press does not turn the link off', !!(await store(p)).accounts['rani@contoh.id'].view);
  ok('turning it off says what stays with others', /tetap punya salinannya/.test(await p.innerText('#why')));
  await hold(p, 'Matikan');
  await v.waitForSelector('#gone:not([hidden])');
  ok('the open page closes at once', !(await v.innerText('body')).includes('Ulang Tahun Ibu'));
  const dead = await open(url + '#titip=nonsense'),
    text = await dead.innerText('main');
  ok('a dead and a wrong link look the same', text === (await v.innerText('main')) && /sudah tidak aktif/.test(text));
  await checkAxe(dead, 'axe dead link');
  await dead.click('#gonemine');
  await logIn(dead, 'rani@contoh.id', null);
  await dead.waitForFunction(() => location.hash === '#2027' && !document.documentElement.dataset.guest);
  ok('and leads to the own calendar', (await dead.innerText('#datelist')).includes('Rahasia'));
  await c.close();
};

const accountTest = async () => {
  const { c, open } = await mk();
  const p = await open();
  await p.click('#me');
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
  await p.click('#printout');
  await p.waitForSelector('[data-format=device]');
  ok(
    'nobody is logged in: a person instead of initials',
    (await p.getAttribute('#me', 'aria-label')) === 'Akun dan bahasa' && !(await p.innerText('#me')),
  );
  await p.click('[data-format=mini]');
  ok(
    'a choice in export asks to log in first',
    (await title(p)) === 'Login' && /export langsung berjalan/.test(await p.innerText('#sharebody')),
  );
  ok('and only then', (await p.isHidden('#print')) && !(await store(p)).session);
  await checkAxe(p, 'axe login for export');
  await p.click('#shareback');
  await p.waitForSelector('[data-format=device]');
  ok('back leads to the choices', await p.isHidden('#sharesheet'));
  await p.click('[data-format=device]');
  const [file] = await Promise.all([p.waitForEvent('download'), logIn(p, 'rani@contoh.id', 'Rani Puspa')]);
  ok(
    'after logging in the choice runs by itself',
    /\.ics$/.test(file.suggestedFilename()) && (await store(p)).session.email === 'rani@contoh.id',
  );
  ok('and its result is there', (await p.isVisible('#done')) && /diunduh/.test(await p.innerText('#donetitle')));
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
  await checkAxe(p, 'axe account');
  await p.fill('#myname', 'Rani P');
  await go(p);
  ok('the name can be changed', (await store(p)).accounts['rani@contoh.id'].name === 'Rani P');
  ok('and the initials follow', (await p.innerText('#me')) === 'RP');
  await press(p, 'Keluar');
  ok('leaving keeps the calendar unless told otherwise', await p.isChecked('.tick input >> nth=0'));
  await p.click('.tick >> nth=1');
  ok('not said until asked for', !/3 acara dihapus/.test(await p.innerText('#sharebody')) && (await p.isHidden('#why')));
  await p.hover('#sharebody .hold');
  await p.waitForSelector('#why:popover-open');
  ok('deleting says how much', /3 acara dihapus dari browser ini/.test(await p.innerText('#why')));
  await checkAxe(p, 'axe logging out');
  await hold(p, 'Keluar dan hapus');
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  ok('the initials are gone too', !(await p.innerText('#me')));
  ok('gone from this browser', (await design(p)).events.length === 0 && !(await store(p)).session);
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
  const joined = (await design(p)).events.map(e => e.name).sort();
  ok('logging in again joins both, without doubles', joined.join() === 'Arisan,Baru,Rahasia,Ulang Tahun Ibu', joined.join());
  await p.keyboard.press('Escape');
  await p.click('#me');
  ok('nothing about it below the button', !/yang hilang/.test(await p.innerText('#sharebody')));
  await p.hover('#sharebody .hold');
  await p.waitForSelector('#why:popover-open');
  ok('deleting names what is lost', /4 acara dan 0 link/.test(await p.innerText('#why')));
  await hold(p, 'Hapus akun');
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  ok('the account is gone, the calendar stays', !Object.keys((await store(p)).accounts).length && (await design(p)).events.length === 4);

  /* Nothing can be kept: the choice stays and says so. */
  await p.click('#share');
  await logIn(p);
  await p.click('[data-step=look]');
  await anyone(p);
  await p.evaluate(
    () =>
      (Storage.prototype.setItem = () => {
        throw new Error('full');
      }),
  );
  await press(p, 'Buat link');
  ok('a failed link says so', /belum bisa dibuat/.test(await p.innerText('#sharenote')) && (await p.locator('#sharelink').count()) === 0);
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
    const { c, open } = await mk({ width, height, colorScheme: scheme, hasTouch: true, reducedMotion: 'reduce' });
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
    await anyone(p);
    await fits(p, 'before the link');
    await press(p, 'Buat link');
    await p.waitForSelector('#sharelink');
    await fits(p, 'link');
    const g = await open(await p.inputValue('#sharelink'));
    await fits(g, 'view');
    if (width === 375) await checkAxe(g, 'axe view page, phone and dark');
    await p.bringToFront();
    await p.keyboard.press('Escape');
    await fits(p, 'year, logged in');
    await p.click('#me');
    await fits(p, 'account');
    await c.close();
  }
  ok('every step fits, from 320 to 700px', !states.length, states.join('\n'));
};

const words = async () => {
  /* Someone without a calendar, whose browser is set to English. */
  const { c, open } = await mk({ events: [], locale: 'en-US' });
  const p = await open();
  await p.click('#share');
  await press(p, 'Lanjutkan dengan Google');
  ok('Google fills in the name of an example account', (await p.inputValue('#myname')) === 'Rani');
  await go(p);
  await p.click('[data-step=look]');
  await anyone(p);
  await press(p, 'Buat link');
  await p.waitForSelector('#sharelink');
  const link = await p.inputValue('#sharelink');
  await p.keyboard.press('Escape');
  await p.click('#yearbox [data-date="2027-03-19"]');
  await p.fill('#ename', '<img src=x onerror=alert(1)>');
  await p.click('#savenote');
  await p.evaluate(() => localStorage.removeItem('moment-lang'));
  const g = await open(link);
  ok(
    'the page follows the language of the browser',
    (await g.title()) === "Rani's calendar 2027" && (await g.innerText('#add')) === 'Request to edit',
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
      await anyone(p);
      text += await p.innerText('#sharesheet');
      await p.click('#shareback');
    }
    await p.click('#shareback');
  }
  await p.keyboard.press('Escape');
  await p.click('#me');
  text += await p.innerText('#sharesheet');
  await press(p, 'Log out');
  text += await p.innerText('#sharesheet');
  const left = text.match(/\b(teman|titipan|kalender|acara|tanggal|akun|dari|hari|belum|bagikan|matikan|salin|keluar|hapus)\b/gi);
  ok('sharing is all in English', !left, String(left));
  await c.close();
};

/* Apart from each other, so they can run at the same time. */
await Promise.all(
  [owner(), accountTest(), small(), words()].map((x, i) =>
    x.catch(e => ok(['owner', 'account', 'small', 'words'][i] + ' ran to the end', false, e.message.slice(0, 600))),
  ),
);
await finish();
