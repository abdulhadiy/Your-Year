/* Shortcuts: arrows between months, letters for the main actions, and each action naming its key on hover. */
import { browser, url, errs, ok, checkAxe, openMonth, addPhotos, loggedIn, finish, out, openMore } from './helpers.mjs';

const events = [{ name: 'Kumpul Keluarga', date: '2027-04-21' }];
const mk = async (width = 1200, height = 850, now) => {
  const c = await browser.newContext({ viewport: { width, height } });
  await c.addInitScript(s => (localStorage['moment-design'] ??= JSON.stringify(s)), { events, month: 0 });
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  if (now) await p.clock.setFixedTime(new Date(now));
  await p.goto(url);
  return p;
};
const title = p => p.innerText('#pvmonth');
const press = async (p, ...keys) => {
  for (const k of keys) await p.keyboard.press(k);
};
const focused = p =>
  p.evaluate(
    () =>
      document.activeElement.id ||
      document.activeElement.dataset.month ||
      document.activeElement.dataset.date ||
      document.activeElement.tagName,
  );

async function account() {
  const p = await mk();
  await press(p, 'a');
  ok(
    'a: opens the account, with the rest closed',
    (await p.isVisible('#sharebody .etc > button')) && (await p.isHidden('#sharebody .langrow')),
  );
  await press(p, 'Escape', 't');
  await p.waitForSelector('#note[open]');
  await p.fill('#ename', '');
  await press(p, 'a');
  ok('not while typing a name', (await p.inputValue('#ename')) === 'a' && !(await p.isVisible('#sharesheet')));
  await press(p, 'Backspace', 'Escape');
  await p.hover('#me');
  await p.waitForSelector('#tip kbd', { state: 'visible' });
  ok('its button names the key', /Akun dan lainnya\s*A$/.test(await p.innerText('#tip')), await p.innerText('#tip'));
  await p.screenshot({ path: `${out}/account.png`, clip: { x: 850, y: 0, width: 350, height: 140 } });
  await p.context().close();
}

async function months() {
  const p = await mk();
  await openMonth(p, 4);
  await press(p, 'ArrowRight');
  ok('right: the next month', (await title(p)) === 'Juni 2027');
  await press(p, 'ArrowLeft', 'ArrowLeft');
  ok('left: the month before', (await title(p)) === 'April 2027');
  await p.click('#stage [data-date="2027-04-21"]');
  await p.waitForSelector('#note', { state: 'visible' });
  await press(p, 'ArrowRight');
  ok('not behind an open sheet', (await title(p)) === 'April 2027');
  await press(p, 'Escape');
  ok('Escape closes the sheet only', (await p.isHidden('#note')) && (await title(p)) === 'April 2027');
  await press(p, 'ArrowRight');
  ok('after a click on a date the arrows still change the month', (await title(p)) === 'Mei 2027', await title(p));
  await p.focus('#stage [data-date][tabindex="0"]');
  await press(p, 'ArrowRight');
  ok(
    'a date reached by keyboard is walked by day',
    (await title(p)) === 'Mei 2027' && (await focused(p)).startsWith('2027-05-'),
    await focused(p),
  );
  await p.evaluate(() => document.activeElement.blur());
  await openMonth(p, 0);
  await press(p, 'ArrowLeft');
  ok('stops at January', (await title(p)) === 'Januari 2027');
  await p.evaluate(() => document.activeElement.blur());
  await press(p, 'ArrowRight');
  ok('no ring appears for whoever had no focus', (await title(p)) === 'Februari 2027' && (await focused(p)) === 'BODY', await focused(p));
  await press(p, 'm');
  await p.waitForSelector('#pvmonth[aria-expanded=true]');
  await press(p, 'ArrowRight', 'Enter');
  await p.waitForFunction(() => document.querySelector('#pvname').textContent.startsWith('Maret')).catch(() => {});
  ok('M opens the list of months, arrows stay in it', (await title(p)) === 'Maret 2027', await title(p));
  await press(p, 'm');
  await p.waitForSelector('#pvmonth[aria-expanded=true]');
  await press(p, 'Escape');
  ok('Escape closes the list only', (await p.isHidden('#monthmenu')) && (await p.isVisible('#month')));
  await press(p, 'Escape');
  await p.waitForSelector('#year', { state: 'visible' });
  ok('Escape leads back to the year, on the month', (await focused(p)) === '2');
  await press(p, 'ArrowRight');
  ok('arrows do nothing in the year', (await focused(p)) === '2' && (await p.isVisible('#year')), await focused(p));
}

async function photo() {
  const p = await mk();
  await openMonth(p, 0);
  /* The browser needs a moment before it reports file pickers. */
  const waiting = p.waitForEvent('filechooser');
  await p.waitForTimeout(400);
  await press(p, 'f');
  const chooser = await waiting;
  ok('F chooses a photo', chooser.isMultiple());
  const picture = await p.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 600, height: 900 });
    c.getContext('2d').fillRect(0, 0, 600, 900);
    return c.toDataURL('image/png').split(',')[1];
  });
  await addPhotos(p, [{ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(picture, 'base64') }]);
  await p.focus('#stage .photos img');
  await press(p, 'ArrowLeft');
  ok('arrows on a photo move the photo', (await title(p)) === 'Januari 2027');
  await p.click('#stage .more');
  await p.keyboard.press('Escape');
  await press(p, 'm');
  ok('a message on screen does not stop the shortcuts', await p.isVisible('#monthmenu'));
}

async function letters() {
  const p = await mk();
  await press(p, 't');
  ok('T opens a new event, without typing a t', (await p.isVisible('#note')) && (await p.inputValue('#ename')) === '');
  await p.keyboard.type('tes b?');
  ok('letters in a field are just letters', (await p.inputValue('#ename')) === 'tes b?' && (await p.isHidden('#keys')));
  await p.fill('#ename', '');
  await press(p, 'Escape');
  await loggedIn(p);
  await press(p, 'e');
  await p.waitForSelector('#print', { state: 'visible' });
  ok('E opens Export', true);
  await press(p, 'Escape', 'Control+e', 'Meta+t');
  ok('with Control or Command they are left to the browser', (await p.isHidden('#print')) && (await p.isHidden('#note')));
  await press(p, 'h');
  ok('H does nothing while it is not 2027', await p.isVisible('#year'));
  const settled = () => p.waitForFunction(() => !('loading' in document.documentElement.dataset));
  await press(p, 'b');
  await p.waitForTimeout(150);
  ok(
    'B no longer changes the language',
    (await p.getAttribute('html', 'lang')) === 'id' && !(await p.evaluate(() => 'loading' in document.documentElement.dataset)),
  );
  await press(p, 'r');
  ok('R refreshes', await p.evaluate(() => 'loading' in document.documentElement.dataset));
  await press(p, 'e');
  await p.waitForFunction(() => !('loading' in document.documentElement.dataset));
  ok('no other shortcut meanwhile', (await p.locator('dialog[open]').count()) === 0);
  await press(p, 'Shift+?');
  ok('there is no list of shortcuts', (await p.locator('dialog[open]').count()) === 0 && (await p.locator('#keys,#keysbtn').count()) === 0);

  const now = await mk(1200, 850, '2027-08-09T09:00:00');
  /* Saved photos are read first; that redraws the page. */
  await now.waitForTimeout(400);
  await press(now, 'h');
  await now.waitForSelector('#month', { state: 'visible' });
  ok(
    'in 2027 H opens today',
    (await title(now)) === 'Agustus 2027' && (await focused(now)) === '2027-08-09',
    (await title(now)) + (await focused(now)),
  );
}

/* Shortcuts draw no ring or line anywhere; Tab does. */
async function rings() {
  const p = await mk();
  const drawn = () =>
    p.evaluate(() =>
      [...document.querySelectorAll(':focus-visible')]
        .filter(e =>
          [null, '::before'].some(x => getComputedStyle(e, x).outlineStyle !== 'none' && parseFloat(getComputedStyle(e, x).outlineWidth)),
        )
        .map(e => e.id || e.className || e.tagName)
        .join(),
    );
  const seen = [];
  const look = async at => {
    const r = await drawn();
    if (r) seen.push(at + ': ' + r);
  };
  await p.mouse.click(600, 84);
  await press(p, 'ArrowRight');
  await look('year, after a click beside the calendar');
  await p.click('#yearbox [data-month="4"]');
  await p.waitForSelector('#month', { state: 'visible' });
  await p.mouse.click(600, 100);
  await press(p, 'ArrowRight');
  await look('month, after a click beside the title');
  await p.click('#next');
  await press(p, 'ArrowRight');
  await look('month, after its button');
  await p.click('#stage [data-date="2027-08-12"]');
  await press(p, 'Escape', 'ArrowLeft');
  await look('month, after a date');
  await press(p, 'm', 'Escape');
  await look('month list closed');
  await loggedIn(p);
  await press(p, 'e');
  await p.waitForSelector('#print[open]');
  await look('save');
  await press(p, 'Escape');
  await look('save closed');
  await press(p, 'Escape');
  await p.waitForSelector('#year', { state: 'visible' });
  await look('back in the year');
  await press(p, 't', 'Escape');
  await look('event sheet closed');
  ok('no highlight from a shortcut on any screen', !seen.length, seen.join(' | '));
  await press(p, 'Tab');
  ok('Tab still shows where you are', !!(await drawn()));
  await openMonth(p, 4);
  await p.focus('#stage [data-date][tabindex="0"]');
  await press(p, 'ArrowRight');
  ok('and so do the arrows between dates', (await drawn()) === 'day', await drawn());
}

/* Each action names its own key, on hover and on keyboard focus. */
async function hints() {
  const p = await mk();
  const tip = async s => {
    await p.mouse.move(400, 5);
    await p.waitForSelector('#tip', { state: 'hidden' });
    await p.hover(s);
    await p.waitForSelector('#tip kbd', { state: 'visible' });
    const over = await p.evaluate(() => {
      const t = document.querySelector('#tip').getBoundingClientRect();
      const hit = [...document.querySelectorAll('button')].filter(b => {
        const r = b.getBoundingClientRect();
        return !b.dataset.date && r.width && r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top;
      });
      return t.left < 0 || t.right > innerWidth || t.bottom > innerHeight || hit.some(b => b.closest('.top,.viewhead'));
    });
    return (await p.innerText('#tip')).replace(/\s+/g, ' ') + (over ? ' OVER' : '');
  };
  ok('add', (await tip('#add')) === 'Tambah acara T', await p.innerText('#tip'));
  ok('export', (await tip('#printout')) === 'Export kalender E', await p.innerText('#tip'));
  ok('refresh', (await tip('#home')) === 'Muat ulang R', await p.innerText('#tip'));
  ok('search', (await tip('#search')) === 'Cari acara /', await p.innerText('#tip'));
  ok('share', (await tip('#share')) === 'Share kalender S', await p.innerText('#tip'));
  await p.click('#me');
  await openMore(p);
  ok(
    'the language has no key',
    /Bahasa\s+EN\s+ID/.test(await p.innerText('#sharebody .langrow')) &&
      (await p.locator('#sharebody .langrow kbd,#sharebody .langrow [aria-keyshortcuts]').count()) === 0,
  );
  await press(p, 'Escape');
  await checkAxe(p, 'axe shortcut on hover');
  await p.click('#add');
  await p.waitForTimeout(450);
  ok('gone once the action runs', await p.isHidden('#tip'));
  await press(p, 'Escape');
  await openMonth(p, 4);
  const seen = [];
  for (const s of ['#back', '#pvmonth', '#prev', '#next', '#photoempty']) seen.push(await tip(s));
  ok(
    'every action of the month',
    seen.join() === 'Kembali ke tahun Esc,Ganti bulan M,Bulan sebelumnya ←,Bulan berikutnya →,Tambah foto F',
    seen.join(),
  );
  await p.mouse.move(400, 5);
  await p.waitForSelector('#tip', { state: 'hidden' });
  await p.focus('#prev');
  await press(p, 'Tab');
  await p.waitForSelector('#tip kbd', { state: 'visible' });
  ok('keyboard focus shows it too', (await p.innerText('#tip')).startsWith('Bulan berikutnya'));
  ok('no second tooltip of the browser', (await p.locator('.top [title],.viewhead [title]').count()) === 0);
}

await Promise.all(
  [account(), months(), photo(), letters(), hints(), rings()].map(q => q.catch(e => ok('ran to the end', false, e.message.slice(0, 300)))),
);
await finish();
