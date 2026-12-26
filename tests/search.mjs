/* Looking for an event: the button, the keys, what is found, and where a result leads. */
import { browser, url, errs, ok, checkAxe, finish, setLang } from './helpers.mjs';

const events = [
  { name: 'Ulang Tahun Ibu', date: '2027-01-12' },
  { name: 'Kafé Zoë', date: '2027-06-01', from: 'Dimas' },
  { name: 'Arisan', date: '2027-06-12' },
  { name: '<b>x</b>', date: '2027-08-21' },
];
const mk = async (w, h, more = {}, list = events) => {
  const c = await browser.newContext({ viewport: { width: w, height: h }, ...more });
  await c.addInitScript(e => (localStorage['moment-design'] ??= JSON.stringify({ events: e, month: 0 })), list);
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  return p;
};
const names = p => p.locator('.hit b').allInnerTexts();
const find = async (p, text) => {
  await p.fill('#q', text);
  return (await names(p)).join('|');
};

const desk = async () => {
  const p = await mk(1280, 800);
  const box = q => p.locator(q).boundingBox();
  const [s, e, h, m] = [await box('#search'), await box('#printout'), await box('#share'), await box('#me')];
  ok('search, export, share, account, in this order', s.x + s.width < e.x && e.x + e.width < h.x && h.x + h.width < m.x);
  ok('export and share show an icon and a word', (await p.locator('#printout svg:visible,#share svg:visible').count()) === 2);
  await p.keyboard.press('/');
  ok(
    '/ opens it, ready to type, without the slash',
    (await p.evaluate(() => document.activeElement.id)) === 'q' && !(await p.inputValue('#q')),
  );
  ok('before typing: what comes next', (await names(p)).length === 4 && /Acara terdekat/.test(await p.innerText('#hits')));
  await checkAxe(p, 'axe search');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Control+k');
  ok('so does Ctrl+K', await p.isVisible('#find'));
  ok('part of a name', (await find(p, 'risa')) === 'Arisan');
  ok('accents and capitals do not matter', (await find(p, 'KAFE zoe')) === 'Kafé Zoë');
  ok('the friend who added it', (await find(p, 'dimas')) === 'Kafé Zoë');
  ok('a month: events first, then holidays', /^Kafé Zoë\|Arisan\|Hari Lahir Pancasila\|/.test(await find(p, 'juni')));
  ok('a date is exact', (await find(p, '12 juni')) === 'Arisan', await find(p, '12 juni'));
  ok('holidays', (await find(p, 'idul fitri')) === 'Idul Fitri 1448 Hijriah' && /10 Maret - 11 Maret/.test(await p.innerText('#hits')));
  ok('leave', (await find(p, 'cuti')).split('|').length === 8);
  ok('names stay plain text', (await find(p, '<b>x')) === '<b>x</b>');
  await p.fill('#q', 'juni');
  await checkAxe(p, 'axe results');
  ok('how many is said', /^\d+ hasil$/.test(await p.textContent('#hitsay')));
  const chosen = () => p.innerText('.hit[aria-selected=true] b');
  ok('the first is chosen', (await chosen()) === 'Kafé Zoë');
  await p.keyboard.press('ArrowDown');
  ok(
    'arrows choose, the field keeps the focus',
    (await chosen()) === 'Arisan' &&
      (await p.getAttribute('#q', 'aria-activedescendant')) === 'hit-1' &&
      (await p.evaluate(() => document.activeElement.id)) === 'q',
  );
  await p.keyboard.press('ArrowUp');
  await p.keyboard.press('ArrowUp');
  ok('and go round', (await p.getAttribute('.hit >> nth=-1', 'aria-selected')) === 'true');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  ok(
    'Enter opens the event over the year',
    (await p.isHidden('#find')) &&
      (await p.isVisible('#yearbox')) &&
      (await p.innerText('#notetitle')) === 'Ubah acara' &&
      (await p.inputValue('#ename')) === 'Arisan',
  );
  ok('its date is marked for a moment', await p.evaluate(() => document.getAnimations().some(a => a.id === 'found')));
  await p.keyboard.press('Escape');
  ok('closing it leads to the date', (await p.evaluate(() => document.activeElement.dataset.date)) === '2027-06-12');
  await p.click('#yearbox [data-month="2"]');
  await p.waitForSelector('#stage .grid');
  await p.click('#search');
  await p.fill('#q', 'zoe');
  await p.click('.hit');
  await p.waitForSelector('#note[open]');
  ok(
    'from a month it goes back to the year first',
    (await p.isVisible('#yearbox')) &&
      (await p.inputValue('#ename')) === 'Kafé Zoë' &&
      !/2027-/.test(await p.evaluate(() => location.hash)),
  );
  await p.keyboard.press('Escape');
  await p.click('#search');
  await p.fill('#q', 'pancasila');
  await p.click('.hit');
  ok('a holiday opens its date', /1 Juni/.test(await p.innerText('#notetitle')) && /Pancasila/.test(await p.innerText('#noteday')));
  await p.keyboard.press('Escape');
  await p.click('#search');
  await p.fill('#q', 'tidakada');
  ok(
    'nothing found says what to try',
    /Tidak ada yang cocok dengan tidakada\s+Coba nama lain atau nama bulan/.test(await p.innerText('#nohit')) &&
      /^tidakada\s+Tambah acara baru$/.test(await p.innerText('.hit')),
  );
  await checkAxe(p, 'axe nothing found');
  await p.keyboard.press('Enter');
  ok(
    'Enter starts that event, with its name and the calendar open',
    (await p.isHidden('#find')) && (await p.inputValue('#ename')) === 'tidakada' && (await p.isVisible('#pickdays')),
  );
  await p.keyboard.press('Escape');
  ok('closing it asks nothing, as nothing was typed there', (await p.locator('dialog[open]').count()) === 0);
  await p.click('#search');
  await p.fill('#q', '  Sebuah nama acara yang sangat panjang sekali  ');
  await p.click('.hit.new');
  ok(
    'a long name is cut to what fits, and it says so',
    (await p.inputValue('#ename')).length <= 28 && /28/.test(await p.innerText('#ename-h')),
  );
  await p.fill('#ename', 'Sasa');
  await p.locator('#pickdays button:not([disabled])').nth(9).click();
  await p.click('#savenote');
  ok(
    'and it can be saved',
    (await p.evaluate(() => JSON.parse(localStorage['moment-design']).events)).some(e => e.name === 'Sasa'),
  );
  await p.click('#search');
  ok('then it is found', (await find(p, 'sasa')) === 'Sasa' && (await p.locator('.hit.new').count()) === 0);
  await p.fill('#q', '!!!');
  ok('signs alone suggest nothing', (await p.locator('.hit.new').count()) === 0);
  await p.mouse.click(5, 700);
  ok('a click beside it closes', await p.isHidden('#find'));
  await p.click('#add');
  await p.keyboard.type('/');
  ok('/ in a field is just text', (await p.inputValue('#ename')) === '/' && (await p.isHidden('#find')));
  await p.fill('#ename', '');
  await p.keyboard.press('Escape');
  await setLang(p, 'en');
  await p.keyboard.press('/');
  ok(
    'in English',
    (await find(p, 'june')).startsWith('Kafé Zoë') &&
      /Public holidays?|Holiday/.test(await p.innerText('#hits')) &&
      (await p.getAttribute('#q', 'placeholder')) === 'Event, holiday or month',
  );
};

const phones = async () => {
  const bad = [];
  await Promise.all(
    [
      [320, 568, 'light'],
      [375, 700, 'dark'],
      [600, 800, 'light'],
      [960, 700, 'dark'],
    ].map(async ([w, h, colorScheme]) => {
      const p = await mk(w, h, { colorScheme, hasTouch: true, reducedMotion: 'reduce' });
      const head = await p.evaluate(() => {
        const all = ['.brand', '#search', '#printout', '#share', '#me'].map(q => document.querySelector(q).getBoundingClientRect());
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          all.at(-1).right <= innerWidth &&
          all.every((r, i) => (!i || r.left >= all[i - 1].right) && r.height >= 36) &&
          all.slice(1).every(r => r.width >= 44 && r.height >= 44)
        );
      });
      if (!head) bad.push(w + ' header');
      await p.click('#search');
      await p.fill('#q', 'a');
      const sheet = await p.evaluate(() => {
        const r = document.querySelector('#find').getBoundingClientRect(),
          q = document.querySelector('#q').getBoundingClientRect(),
          c = document.querySelector('#closefind').getBoundingClientRect(),
          l = document.querySelector('#hits');
        return (
          r.left >= 0 &&
          r.right <= innerWidth &&
          r.bottom <= innerHeight &&
          q.width > 120 &&
          c.height >= 44 &&
          l.scrollHeight > l.clientHeight &&
          l.scrollWidth <= l.clientWidth
        );
      });
      if (!sheet) bad.push(w + ' sheet');
      if (w === 375) await checkAxe(p, 'axe search, phone and dark');
      await p.click('#closefind');
    }),
  );
  ok('fits from 320 to 960px', !bad.length, bad.join());
  const p = await mk(375, 700, {}, []);
  const q = await mk(375, 700, { hasTouch: true });
  await q.click('#search');
  await q.fill('#q', '<b>x');
  await q.click('.hit');
  ok(
    'on a phone the event opens too, at its month',
    (await q.inputValue('#ename')) === '<b>x</b>' && (await q.evaluate(() => scrollY > 0)),
  );
  await q.close();
  await p.click('#search');
  ok('without events it says what can be found', /Cari di kalender ini\s+Misalnya Natal atau Agustus/.test(await p.innerText('#nohit')));
};

await Promise.all(
  [desk(), phones()].map((x, i) => x.catch(e => ok(['desk', 'phones'][i] + ' ran to the end', false, e.message.slice(0, 500)))),
);
await finish();
