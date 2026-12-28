/* The same calendar for everyone: the owner, an invited friend, and someone with a link who can only look. Also photos behind a link, a calendar of one's own, and asking to edit. */
import { crowd, logIn, soon, errs, ok, checkAxe, addPhotos, finish, out, openMore } from './helpers.mjs';

const EVENTS = [
  { name: 'Ulang Tahun Ibu', date: '2027-01-12' },
  { name: 'Rahasia', date: '2027-02-14' },
  { name: 'Arisan', date: '2027-06-02' },
];
const RANI = 'rani@contoh.id',
  DIMAS = 'dimas@contoh.id',
  SARI = 'sari@contoh.id',
  LOOK = 'lihat'.padEnd(22, 'x'),
  LOOK2 = 'lihat2'.padEnd(22, 'x'),
  EDIT = 'edit'.padEnd(22, 'x');
const member = { id: 'd', email: DIMAS, name: 'Dimas', token: EDIT, until: Date.now() + 1e9, joined: Date.now() - 1e6 };
const looks = (id, email, name, token) => ({ id, email, name, token, until: Date.now() + 1e9, joined: Date.now() - 1e6 });
const mk = ({ width = 1280, height = 800, lang = 'id', account = {}, ...rest } = {}) =>
  crowd({
    accounts: {
      [RANI]: { name: 'Rani', events: EVENTS, viewers: [looks('s', SARI, 'Sari', LOOK), looks('t', DIMAS, 'Dimas', LOOK2)], ...account },
      [SARI]: { name: 'Sari' },
      [DIMAS]: { name: 'Dimas' },
    },
    owner: RANI,
    people: { ['#bareng=' + EDIT]: DIMAS, ['#lihat=' + LOOK]: SARI, ['#lihat=' + LOOK2]: DIMAS },
    seeds: { 'moment-lang': { lang }, 'moment-seen': { begin: true, move: true } },
    errs,
    viewport: { width, height },
    reducedMotion: 'reduce',
    ...rest,
  });
const shot = (p, name) => p.waitForTimeout(350).then(() => p.screenshot({ path: `${out}/${name}.png` }));
const rani = async w => (await w.accounts())[RANI];
const who = p => p.evaluate(() => JSON.parse(localStorage['moment-account'] ?? '{}').session?.email);
const design = p => p.evaluate(() => JSON.parse(localStorage['moment-design']));
const body = p => p.innerText('#sharebody');
const press = (p, text) => p.click(`#sharebody button:text-is("${text}"), #etc button:has(> span:text-is("${text}"))`);
const go = p => p.click('#sharebody [type=submit]');
const own = p =>
  p.waitForFunction(
    () => location.hash === '#2027' && !document.documentElement.dataset.guest && document.querySelector('#yearbox .month'),
  );
const picture = async (p, colour, w = 1600, h = 1200) => ({
  name: 'p.jpg',
  mimeType: 'image/jpeg',
  buffer: Buffer.from(
    await p.evaluate(
      ([colour, w, h]) => {
        const k = Object.assign(document.createElement('canvas'), { width: w, height: h }),
          g = k.getContext('2d');
        g.fillStyle = colour;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#f3c98b';
        g.fillRect(0, h * 0.6, w, h * 0.4);
        return k.toDataURL('image/jpeg').split(',')[1];
      },
      [colour, w, h],
    ),
    'base64',
  ),
});
const month = async (p, base, m = '02') => {
  await p.evaluate(h => (location.hash = h), `${base}/2027-${m}`);
  await p.waitForSelector(`#stage [data-date^="2027-${m}"]`);
};
const toYear = async (p, base) => {
  await p.evaluate(h => (location.hash = h), base);
  await p.waitForSelector('#yearbox .month,#yearbox .tiny');
};
/* The dates as they are drawn: every class and name. */
const drawn = p =>
  p.evaluate(() =>
    [...document.querySelectorAll('.page [data-date]')]
      .map(b => b.dataset.date + '|' + b.className.replace(/\s*\b(now)\b/g, '') + '|' + b.getAttribute('aria-label'))
      .join('\n'),
  );
const list = p => p.innerText('#datelist');
const marks = p => p.locator('#yearbox .off').count();

const same = async () => {
  const { c, open, w: all } = await mk({ account: { team: [member], log: [] } });
  const p = await open();
  await p.click('#yearbox [data-month="1"]');
  await p.waitForSelector('#photoempty');
  ok('the empty place says that others can see a photo', /Terlihat oleh semua/.test(await p.innerText('#photoempty')));
  await addPhotos(p, [await picture(p, '#d9603b'), await picture(p, '#24506b', 900, 1400)]);
  await toYear(p, '#2027');
  const g = await open('#bareng=' + EDIT);
  await g.waitForSelector('#yearbox .month');
  const v = await open('#lihat=' + LOOK);
  await v.waitForSelector('#yearbox .minis img');
  await g.waitForSelector('#yearbox .minis img');
  /* A date under the pointer shows the break an event there would make. */
  await p.mouse.move(2, 400);
  await p.waitForSelector('#tip', { state: 'hidden' });
  const a = await drawn(p);
  ok('the year of a friend is the year of the owner', a === (await drawn(g)) && a.length > 5000);
  ok('and so is the year of someone who only looks', a === (await drawn(v)));
  ok('with the same long breaks', (await marks(p)) > 20 && (await marks(v)) === (await marks(p)) && (await marks(g)) === (await marks(p)));
  ok('the list is the same too', (await list(p)) === (await list(g)) && (await list(p)) === (await list(v)));
  const tools = x =>
    x.evaluate(() =>
      [...document.querySelectorAll('#search,.tools>*,#mine #add')]
        .filter(e => e.offsetWidth)
        .map(e => e.id + ':' + Math.round(e.offsetWidth))
        .join(),
    );
  ok('a friend has the header of the owner', (await tools(p)) === (await tools(g)), `${await tools(p)} / ${await tools(g)}`);
  const box = x =>
    x.evaluate(() =>
      ['#yearbox', '#mine', '#datelist']
        .map(s => {
          const r = document.querySelector(s).getBoundingClientRect();
          return [r.x, r.y, r.width].map(Math.round);
        })
        .join(),
    );
  ok('and everything at the same place', (await box(p)) === (await box(g)), `${await box(p)} / ${await box(g)}`);
  ok('and so has who only looks', (await box(p)) === (await box(v)), `${await box(p)} / ${await box(v)}`);
  ok('whose calendar it is stands in the title', (await g.title()) === 'Kalender Rani 2027' && (await v.title()) === 'Kalender Rani 2027');
  await checkAxe(g, 'axe friend');
  await checkAxe(v, 'axe view only, with photos');
  await Promise.all([shot(p, 'owner'), shot(g, 'friend'), shot(v, 'view')]);

  /* Photos in a month. */
  await month(v, '#lihat=' + LOOK);
  await month(g, '#bareng=' + EDIT);
  ok('photos are there for who only looks', (await v.locator('#stage .photos img').count()) === 2);
  await v.locator('#stage .more').first().click();
  ok('changing one starts with asking', (await v.innerText('#sharetitle')) === 'Minta akses edit' && (await v.isHidden('#photomenu')));
  await v.keyboard.press('Escape');
  const pos = () => v.evaluate(() => document.querySelector('#stage .photos img').style.objectPosition),
    before = await pos(),
    r = await v.locator('#stage .photos img').first().boundingBox();
  await v.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await v.mouse.down();
  await v.mouse.move(r.x + 20, r.y + 20, { steps: 4 });
  await v.mouse.up();
  ok('not by dragging either', (await pos()) === before);
  await checkAxe(v, 'axe view only, a month with photos');
  await Promise.all([shot(v, 'view-month'), shot(g, 'friend-month')]);
  await month(v, '#lihat=' + LOOK, '03');
  await v.click('#photoempty');
  ok('a month without photos looks the same, and adding one starts with asking', (await v.innerText('#sharetitle')) === 'Minta akses edit');
  await v.keyboard.press('Escape');
  await shot(v, 'view-month-empty');
  await month(v, '#lihat=' + LOOK);

  /* A friend changes photos, and everyone sees it. */
  await addPhotos(g, [await picture(g, '#6b4bb0')]);
  await v.waitForFunction(() => document.querySelectorAll('#stage .photos img').length === 3);
  ok('a photo from a friend reaches the others at once', true);
  await g.click('.more >> nth=2');
  await g.hover('#photodelete');
  await g.mouse.down();
  await g.waitForTimeout(2150);
  await g.mouse.up();
  await v.waitForFunction(() => document.querySelectorAll('#stage .photos img').length === 2);
  ok('and so does deleting one', true);

  /* Export and Share for a friend. */
  await toYear(g, '#bareng=' + EDIT);
  await g.keyboard.press('e');
  await g.waitForSelector('[data-format=device]');
  const [file] = await Promise.all([g.waitForEvent('download'), g.click('[data-format=mini]')]);
  ok('a friend exports without logging in again', /\.pdf$/.test(file.suggestedFilename()));
  await g.click('#donesave');
  await g.click('#closeprint');
  await g.keyboard.press('s');
  ok(
    'who is in, without inviting or removing',
    /Rani\s+Pemilik kalender\s+[\s\S]*Dimas\s+Anda/.test(await body(g)) &&
      /Hanya Rani/.test(await body(g)) &&
      (await g.locator('#sharebody .dark,#sharebody .hold').count()) === 0,
    await body(g),
  );
  await checkAxe(g, 'axe share for a friend');
  await shot(g, 'friend-team');
  ok('no link to pass on', !(await g.locator('#sharelink').count()) && (await g.isHidden('#shareback')));
  await g.keyboard.press('Escape');

  /* Without the link there are no photos either. */
  await p.evaluate(() =>
    fetch('/api/do', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"what":"remove","kind":"viewers","id":"s"}',
    }),
  );
  await v.waitForSelector('#gone:not([hidden])');
  ok('a link that ended shows no photo', (await v.locator('.page img').count()) === 0);
  await c.close();
};

/* Making a calendar of one's own from the page of someone else. */
const mine = async () => {
  const { c, open, w: all } = await mk();
  const p = await open(),
    v = await open('#lihat=' + LOOK);
  await p.click('#yearbox [data-month="1"]');
  await addPhotos(p, [await picture(p, '#d9603b')]);
  ok('who looks has an account', (await v.innerText('#me')) === 'S' && (await v.isHidden('#headlang')));
  await v.click('#me');
  await openMore(v);
  await v.click('#sharebody [data-lang=en]');
  await v.waitForFunction(() => document.documentElement.lang === 'en' && !('loading' in document.documentElement.dataset));
  ok('the language changes the page', (await v.innerText('#add')) === 'Request to edit');
  await checkAxe(v, 'axe view only, English');
  await v.click('#me');
  await openMore(v);
  await v.click('#sharebody [data-lang=id]');
  await v.waitForFunction(() => document.documentElement.lang === 'id' && !('loading' in document.documentElement.dataset));
  ok('the main button is to ask', (await v.innerText('#add')) === 'Minta akses edit' && !/kalenderku/.test(await v.innerText('body')));
  await v.click('#add');
  ok('it says first what the owner will see', /Rani akan melihat nama dan email/.test(await body(v)));
  await checkAxe(v, 'axe asking');
  await shot(v, 'request');
  await press(v, 'Kirim permintaan');
  await v.waitForFunction(() => document.querySelector('#add').innerText === 'Permintaan terkirim');
  ok(
    'it is sent at once, and the button says so',
    /Permintaan terkirim/.test(await body(v)) && (await v.innerText('#add')) === 'Permintaan terkirim',
  );
  await v.click('#closeshare');
  await v.click('#add');
  await press(v, 'Batalkan permintaan');
  await v.waitForFunction(() => document.querySelector('#add').innerText === 'Minta akses edit');
  ok('and can be taken back there', (await v.innerText('#add')) === 'Minta akses edit' && !(await rani(all)).asks.length);
  await v.click('#closeshare');
  await v.click('#me');
  await checkAxe(v, 'axe account of who looks');
  await shot(v, 'account-own');
  ok('no calendar of their own is offered', !/kalenderku/i.test(await body(v)));
  await v.click('#closeshare');
  /* The own calendar of whoever came with a link. */
  await v.evaluate(() => {
    localStorage['moment-seen'] = '{}';
    location.hash = '#2027';
  });
  await own(v);
  await v.waitForFunction(() => document.querySelector('#me').innerText === 'S');
  ok(
    'then it is empty, and nothing of Rani is in it',
    (await list(v)) === '' && (await v.isVisible('#guide')) && (await v.innerText('#me')) === 'S',
  );
  ok('the calendar in this browser is untouched', (await design(p)).events.length === 3 && (await who(p)) === RANI);
  await v.click('#yearbox [data-date="2027-05-04"]');
  await v.fill('#ename', 'Wisuda');
  await v.click('#savenote');
  await v.evaluate(() => (location.hash = '#2027-02'));
  await v.waitForSelector('#photoempty');
  ok('nor are its photos there', true);
  await addPhotos(v, [await picture(v, '#4a7')]);
  await v.reload();
  await v.waitForSelector('#stage .photos img');
  ok('events and photos stay after a reload', (await list(v)).includes('Wisuda') || /Wisuda/.test(JSON.stringify(await design(v))));
  await p.reload();
  await p.waitForSelector('#stage .photos img');
  ok(
    'Rani still has her own',
    (await p.locator('#stage .photos img').count()) === 1 && (await design(p)).events.every(e => e.name !== 'Wisuda'),
  );
  await v.click('#share');
  await v.click('[data-step=look]');
  ok(
    'the photo and the event are in the account',
    await soon(async () => {
      const a = (await all.accounts())['sari@contoh.id'];
      return a.events.map(e => e.name).join() === 'Wisuda' && a.photos[1]?.length === 1;
    }),
  );
  await v.fill('#mate', DIMAS);
  await go(v);
  const link = await v.inputValue('#sharelink'),
    w = await open(link.slice(link.indexOf('#')));
  await logIn(w, DIMAS, null, '#joingo');
  await w.waitForSelector('#yearbox .minis img');
  ok('its link shows its own events and photos', /Wisuda/.test(await list(w)) && !/Arisan/.test(await list(w)));
  await v.keyboard.press('Escape');
  await v.click('#me');
  await openMore(v);
  await shot(v, 'account-delete');
  await v.hover('#sharebody .hold');
  await v.mouse.down();
  await v.waitForTimeout(2150);
  await v.mouse.up();
  await v.waitForFunction(() => !document.querySelector('#me').innerText);
  const left = await v.evaluate(
    () =>
      new Promise(done => {
        const q = indexedDB.open('moment', 1);
        q.onsuccess = () =>
          (q.result.transaction('photos').objectStore('photos').getAllKeys().onsuccess = e => done(e.target.result.join()));
      }),
  );
  ok(
    'deleting that account takes its photos out of this browser and off the server',
    left === '' && !(await all.accounts())['sari@contoh.id'] && (await all.db.query('select * from photos')).rows.length === 1,
    left,
  );
  await w.waitForSelector('#gone:not([hidden])');

  await c.close();
};

/* Inviting an address, for looking and for editing: the same steps. */
const invited = async () => {
  const { c, open, w: all } = await mk({ account: { viewers: [] } });
  const p = await open(),
    sheets = {};
  for (const [step, kind, mail] of [
    ['look', 'lihat', 'sari.dewi@contoh.id'],
    ['team', 'bareng', 'budi@contoh.id'],
  ]) {
    await p.click('#share');
    await p.click(`[data-step=${step}]`);
    if (!(await p.isVisible('#mate'))) await press(p, 'Undang teman');
    await p.fill('#mate', 'salah');
    await go(p);
    ok(kind + ': a wrong address is refused', /nama@contoh/.test(await p.innerText('#mate-e')));
    await checkAxe(p, `axe invite, ${kind}`);
    await shot(p, `invite-${kind}`);
    await p.fill('#mate', mail);
    await go(p);
    const link = await p.inputValue('#sharelink');
    ok(kind + ': the link is its own', new RegExp(`#${kind}=[\\w-]{22}$`).test(link) && (await p.innerText('#sharetitle')) === mail);
    {
      const says = await p.locator('.facts li').allInnerTexts();
      ok(
        kind + ': what the link does, a fact per row',
        says.length === 3 &&
          says[0].startsWith(kind === 'lihat' ? 'Hanya melihat' : 'Melihat dan mengubah') &&
          says[1].includes('Login dengan akun Google') &&
          says[1].includes(mail) &&
          /^Berlaku 7 hari lagi\s+Sampai \d/.test(says[2]),
        says.join(' | '),
      );
    }
    sheets[kind] = await p.locator('#sharebody .step > *').evaluateAll(l => l.map(b => b.innerText.split('\n')[0] + b.offsetHeight).join());
    await checkAxe(p, `axe invitation, ${kind}`);
    await shot(p, `invitation-${kind}`);
    const g = await open(link.slice(link.indexOf('#')));
    ok(kind + ': nothing to see before logging in', (await g.isVisible('#join')) && !/Rahasia/.test(await g.content()));
    await logIn(g, mail, kind === 'lihat' ? 'Sari Dewi' : 'Budi', '#joingo');
    await g.waitForSelector('#sharesheet', { state: 'hidden' });
    ok(kind + ': and after it there is', (await g.isHidden('#join')) && /Arisan/.test(await list(g)));
    ok(kind + ': as that person', (await g.getAttribute('#me', 'aria-label')).endsWith(kind === 'lihat' ? 'akun Sari Dewi' : 'akun Budi'));
    ok(kind + ': the owner stays who they are', (await who(p)) === RANI);
    await shot(g, `landing-${kind}`);
    await g.click('#yearbox [data-date="2027-04-13"]');
    if (kind === 'lihat') {
      await press(g, 'Minta akses edit');
      await g.waitForFunction(() => /Permintaan terkirim/.test(document.querySelector('#sharebody').innerText));
      ok('asking to edit needs no login again', /Permintaan terkirim/.test(await body(g)) && (await rani(all)).asks[0].email === mail);
      await g.click('#closeshare');
    } else {
      await g.fill('#ename', 'Futsal');
      await g.click('#savenote');
      ok('and they can edit', await soon(async () => (await rani(all)).events.some(e => e.name === 'Futsal' && e.from === 'Budi')));
    }
    await g.click('#me');
    await openMore(g);
    ok(
      kind + ': the language is in the account',
      (await g.isHidden('#headlang')) && (await g.locator('#sharebody [data-lang]').count()) === 2,
    );
    await checkAxe(g, `axe account, ${kind}`);
    await shot(g, `account-${kind}`);
    await g.fill('#myname', 'Nama Baru');
    await go(g);
    ok(
      kind + ': the name can be changed',
      await soon(async () => (await all.accounts())[mail].name === 'Nama Baru' && (await g.innerText('#me')) === 'NB'),
    );
    await press(g, 'Keluar');
    ok(kind + ': logging out asks first', /Apakah Anda yakin mau keluar\?/.test(await body(g)) && /akun yang sama/.test(await body(g)));
    await checkAxe(g, `axe log out, ${kind}`);
    await press(g, 'Keluar');
    await g.waitForSelector('#join:not([hidden])');
    ok(
      kind + ': logged out there is nothing to see',
      (await g.isVisible('#join')) && !/Arisan/.test(await g.innerText('body')) && (await g.locator('.page img').count()) === 0,
    );
    await checkAxe(g, `axe logged out, ${kind}`);
    await g.reload();
    await g.waitForSelector('#join:not([hidden])');
    ok(kind + ': and it stays so', await g.isVisible('#join'));
    await logIn(g, 'orang@lain.id', null, '#joingo');
    await g.waitForSelector('#joinwrong:not(:empty)');
    ok(kind + ': nobody else gets in', /undangan ini untuk/.test(await g.innerText('#joinwrong')) && !/Rahasia/.test(await g.content()));
    await logIn(g, mail, null, '#joingo');
    await g.waitForSelector('#yearbox');
    ok(kind + ': the person does', (await g.isVisible('#yearbox')) && (await g.isHidden('#sharesheet')));
    const again = await open(link.slice(link.indexOf('#')));
    ok(kind + ': the link works again, now without logging in', await again.isVisible('#yearbox'));
    await p.click('#shareback');
    await p.click('#sharebody .row.wide:has-text("Nama Baru")');
    ok(
      kind + ': once in, since when',
      /Bergabung \d+ \S+/.test(await p.innerText('.facts')) && /Aksesnya langsung berhenti/.test(await p.locator('#why').textContent()),
    );
    await checkAxe(p, `axe member, ${kind}`);
    await shot(p, `member-${kind}`);
    await p.hover('#sharebody .hold');
    await p.mouse.down();
    await p.waitForTimeout(2150);
    await p.mouse.up();
    await g.waitForSelector('#gone:not([hidden])');
    ok(kind + ': turned off is off at once', !/Arisan/.test(await g.innerText('body')));
    await p.click(kind === 'lihat' ? '#closeshare' : '#shareback').catch(() => {});
    await p.keyboard.press('Escape');
  }
  ok(
    'both sheets have the same buttons in the same places',
    sheets.lihat === sheets.bareng && /Salin link/.test(sheets.lihat),
    JSON.stringify(sheets),
  );
  await c.close();
};

const asking = async () => {
  const { c, open, w: all } = await mk();
  const p = await open(),
    v = await open('#lihat=' + LOOK);
  await v.click('#yearbox [data-date="2027-04-13"]');
  ok(
    'a date offers to ask for more',
    /Rani akan melihat nama dan email/.test(await body(v)) && (await v.isVisible('#sharebody button:text-is("Minta akses edit")')),
  );
  await checkAxe(v, 'axe a date, with asking');
  await shot(v, 'ask');
  /* The message is there only for a moment, so it is awaited before it can come. */
  const heard = p.waitForFunction(() => /Sari minta akses edit/.test(document.querySelector('#toast').innerText));
  await press(v, 'Minta akses edit');
  await v.waitForFunction(() => /Permintaan terkirim/.test(document.querySelector('#sharebody').innerText));
  ok('it is sent at once', /Permintaan terkirim/.test(await body(v)) && /13 April/.test(await v.innerText('#sharetitle')));
  await heard;
  await shot(v, 'asked');
  ok(
    'the owner hears of it',
    (await p.getAttribute('#share', 'aria-label')) === 'Share, 1 permintaan akses' && (await p.innerText('#newgifts')) === '1',
  );
  await press(v, 'Batalkan permintaan');
  await p.waitForFunction(() => document.querySelector('#newgifts').hidden);
  ok('it can be taken back', !(await rani(all)).asks.length);
  await press(v, 'Minta akses edit');
  await p.waitForSelector('#newgifts:not([hidden])');
  await p.click('#share');
  ok('and is named in Share', /1 permintaan akses/.test(await body(p)));
  await p.click('[data-step=team]');
  ok('with name and email', /Sari minta akses edit\s+sari@contoh\.id/.test(await body(p)));
  await checkAxe(p, 'axe who asks');
  await shot(p, 'asks');
  await press(p, 'Tolak');
  await v.waitForFunction(() => /menolak/.test(document.querySelector('#sharebody').innerText));
  ok('after a no there is no main button', await v.isHidden('#add'));
  ok('declined: said once, and not asked again', (await v.locator('#sharebody button').count()) === 0 && (await p.isHidden('#newgifts')));
  await v.keyboard.press('Escape');

  const w = await open('#lihat=' + LOOK2);
  await w.click('#yearbox [data-date="2027-01-12"]');
  ok('asking is there on a date with an event too', /Ulang Tahun Ibu/.test(await body(w)));
  await press(w, 'Minta akses edit');
  await p.waitForSelector('.asking');
  await press(p, 'Terima');
  await p.waitForFunction(() => !document.querySelector('.asking'));
  ok('accepted: in the team at once', /Dimas\s+Bisa mengedit/.test(await body(p)) && (await p.locator('.asking').count()) === 0);
  await w.waitForFunction(() => /memberi Anda akses/.test(document.querySelector('#sharebody').innerText));
  await checkAxe(w, 'axe may edit');
  await w.click('#closeshare');
  ok('the main button now starts editing', (await w.innerText('#add')) === 'Edit kalender ini');
  await shot(w, 'may-edit');
  await w.click('#add');
  await w.waitForFunction(() => document.documentElement.dataset.guest === 'bareng' && document.querySelector('#yearbox .month'));
  ok('they are in without logging in again', (await w.isVisible('#share')) && (await w.innerText('#me')) === 'D');
  await w.click('#yearbox [data-date="2027-04-13"]');
  await w.fill('#ename', 'Futsal');
  await w.click('#savenote');
  await p.waitForFunction(() => document.querySelector('#datelist').innerText.includes('Futsal'));
  ok(
    'and their events reach the owner',
    (await design(p)).events.some(e => e.name === 'Futsal' && e.from === 'Dimas'),
  );

  await c.close();
};

const small = async () => {
  const bad = [];
  await Promise.all(
    [
      [375, 812, 'dark'],
      [320, 640, 'light'],
      [700, 900, 'dark'],
      [900, 700, 'light'],
    ].map(async ([width, height, colorScheme]) => {
      const {
        c,
        open,
        w: all,
      } = await mk({
        width,
        height,
        colorScheme,
        hasTouch: true,
        account: {
          team: [member],
          log: [],
          asks: [{ id: 'q', email: 'maria.magdalena.kusumaningtyas@perusahaan-contoh.co.id', name: 'Maria Magdalena Kusuma', at: 1 }],
        },
      });
      const fits = async (p, name) => {
        const found = await p.evaluate(innerWidth => {
          const box = document.querySelector('dialog[open]') || document,
            out = [];
          if (document.documentElement.scrollWidth > innerWidth || (box !== document && box.scrollWidth > box.clientWidth))
            out.push('too wide');
          for (const b of box.querySelectorAll('button,a[href]')) {
            const r = b.getBoundingClientRect();
            if (!r.width || b.matches('.skip,[tabindex="-1"],.days button,h2 button,.addphoto,[data-date]')) continue;
            if (r.height < 43.5) out.push('low ' + b.innerText);
            if (r.right > innerWidth + 1 || r.left < -1) out.push('outside ' + b.innerText);
          }
          const tools = [document.querySelector('.brand'), ...document.querySelectorAll('#search,.tools>*')]
            .filter(e => e.offsetWidth && getComputedStyle(e).position !== 'fixed')
            .map(e => e.getBoundingClientRect());
          for (let i = 1; i < tools.length; i++) if (tools[i].left < tools[i - 1].right) out.push('header overlaps');
          return out;
        }, width);
        if (found.length) bad.push(`${width} ${name}: ${found}`);
        await shot(p, `${width}-${name}`);
      };
      const p = await open();
      await p.click('#share');
      await p.click('[data-step=team]');
      await fits(p, 'asks');
      const v = await open('#lihat=' + LOOK);
      await fits(v, 'view');
      if (width === 375) await checkAxe(v, 'axe view only, phone and dark');
      await v.evaluate(() => (location.hash += '/2027-04'));
      await v.waitForSelector('#stage [data-date="2027-04-13"]');
      await fits(v, 'view-month');
      await v.click('#stage [data-date="2027-04-13"]');
      await fits(v, 'ask');
      const g = await open('#bareng=' + EDIT);
      await fits(g, 'friend');
      await g.click('#share');
      await fits(g, 'friend-team');
      await g.click('#closeshare');
      await g.click('#me');
      await openMore(g);
      await fits(g, 'friend-account');
      await press(g, 'Keluar');
      await fits(g, 'log-out');
      await press(g, 'Keluar');
      await g.waitForSelector('#join:not([hidden])');
      await fits(g, 'invited');
      await p.bringToFront();
      await p.click('#shareback');
      await p.click('[data-step=look]');
      await fits(p, 'look');
      await press(p, 'Undang teman');
      await p.fill('#mate', 'maria.magdalena.kusumaningtyas@perusahaan-contoh.co.id');
      await go(p);
      await fits(p, 'invitation');
      await c.close();
    }),
  );
  ok('every page fits, from 320 to 900px', !bad.length, bad.join('\n'));
};

const words = async () => {
  const { c, open, w: all } = await mk({ lang: 'en', account: { team: [member], log: [], asks: [] } });
  const v = await open('#lihat=' + LOOK),
    p = await open(),
    g = await open('#bareng=' + EDIT);
  let text = '';
  await v.click('#add');
  text += await body(v);
  await v.click('#closeshare');
  await v.click('#yearbox [data-date="2027-04-13"]');
  text += await body(v);
  await press(v, 'Request to edit');
  await v.waitForFunction(() => /Request sent/.test(document.querySelector('#sharebody').innerText));
  await p.waitForSelector('#newgifts:not([hidden])');
  text += await body(v);
  await p.click('#share');
  text += await body(p);
  await p.click('[data-step=team]');
  text += await body(p);
  await press(p, 'Decline');
  await v.waitForFunction(() => /declined/.test(document.querySelector('#sharebody').innerText));
  text += await body(v);
  await g.click('#share');
  text += await body(g);
  const left = text.match(/\b(teman|kalender|acara|permintaan|akun|dari|hari|belum|akses|keluar|anda|tolak|terima|mengedit|hanya)\b/gi);
  ok('all of it is in English', !left && text.length > 600, String(left));
  await c.close();
};

/* Every month, and what a click opens, is the same in the three modes. */
const modes = async () => {
  const { c, open, w: all } = await mk({ account: { team: [member] } });
  const pages = await Promise.all(['', '#bareng=' + EDIT, '#lihat=' + LOOK].map(h => open(h))),
    grids = [],
    months = [];
  for (const p of pages) {
    const box = q =>
      p.evaluate(q => {
        const r = document.querySelector(q).getBoundingClientRect();
        return [r.left, r.top, r.width, r.height].map(Math.round).join();
      }, q);
    await p.bringToFront();
    grids.push(await box('#yearbox'));
    await p.locator('#datelist button').first().click();
    ok(
      'an event in the list opens a sheet, the year stays',
      (await p.locator('dialog[open]').count()) === 1 && (await p.isVisible('#yearbox')),
    );
    await p.keyboard.press('Escape');
    await p.click('#yearbox [data-month="8"]');
    await p.waitForSelector('#stage .photos');
    await p.waitForTimeout(1200);
    months.push((await box('#stage .grid')) + ' ' + (await box('#stage .photos')));
  }
  ok('the year lies in the same place', new Set(grids).size === 1, grids.join(' | '));
  ok('so does a month without photos', new Set(months).size === 1, months.join(' | '));
  await pages[1].click('#search');
  await pages[1].fill('#q', 'sasa');
  ok('a friend can add what was not found', (await pages[1].locator('.hit.new').count()) === 1);
  await pages[1].fill('#q', 'arisan');
  ok('and events are not all called theirs', /^Acara\n/.test(await pages[1].innerText('#hits')));
  await pages[2].bringToFront();
  await pages[2].click('#search');
  await pages[2].fill('#q', 'sasa');
  ok('and so can who only looks, after asking', (await pages[2].locator('.hit.new').count()) === 1);
  await c.close();
};

const parts = { same, mine, modes, invited, asking, small, words };
await Promise.all(
  Object.entries(parts).map(([name, run]) => run().catch(e => ok(name + ' ran to the end', false, (e.stack ?? e.message).slice(0, 900)))),
);
await finish();
