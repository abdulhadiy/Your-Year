/* The time of an event: turning the wheel, where it shows, the order on one date, and how it goes to other calendars. */
import fs from 'node:fs';
import { openPrint, visit, url, errs, ok, soon, settled, checkAxe, finish, newWorld, crowd, out, calendarFile } from './helpers.mjs';

const mk = async (events = [], options = {}, lang = 'id') => {
  const c = await visit(newWorld(), { viewport: { width: 1280, height: 800 }, timezoneId: 'Asia/Jakarta', ...options });
  await c.addInitScript(
    ({ events, lang }) => {
      localStorage['moment-design'] ??= JSON.stringify({ events });
      localStorage['moment-lang'] ??= JSON.stringify({ lang });
      localStorage['moment-seen'] ??= '{"begin":true}';
    },
    { events, lang },
  );
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await settled(p);
  return p;
};
const kept = p => p.evaluate(() => JSON.parse(localStorage['moment-design']).events);
const sum = p => p.innerText('#moresum');
const save = async p => (await p.click('#savenote'), await p.waitForSelector('#note', { state: 'hidden' }));
const more = async p => {
  await p.click('#morehead');
  await p.waitForFunction(() => !document.querySelector('#morebody').hidden && !document.querySelector('#morebody').getAnimations().length);
};
const rows = p => p.evaluate(() => [...document.querySelectorAll('#datelist button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));

const shown = p => p.innerText('#eattext');
/* A number in one of the wheels, once it has stopped in the middle. */
const turned = (p, id, v) =>
  p.waitForFunction(
    ([id, v]) => {
      const box = document.querySelector('#' + id),
        on = box.querySelector('[aria-selected=true]'),
        a = box.getBoundingClientRect(),
        b = on.getBoundingClientRect();
      return on.textContent === v && Math.abs((a.top + a.bottom - b.top - b.bottom) / 2) < 2;
    },
    [id, v],
  );
const pick = async (p, id, v) => (await p.click(`#${id} [role=option]:text-is("${v}")`), await turned(p, id, v));

async function make() {
  const p = await mk();
  await p.click('[data-date="2027-02-13"]');
  await p.click('#savenote');
  ok(
    'a missing name is asked for calmly: no red, and the field has the focus',
    (await p.innerText('#ename-e')) === 'Isi nama acaranya dulu, ya.' &&
      (await p.evaluate(() => {
        const [r, g, b] = getComputedStyle(document.querySelector('#ename-e'))
          .color.match(/[\d.]+/g)
          .map(Number);
        const scale = Math.max(r, g, b) > 1 ? 255 : 1;
        return document.activeElement.id === 'ename' && Math.max(r, g, b) - Math.min(r, g, b) < scale * 0.05;
      })),
  );
  await checkAxe(p, 'a missing name');
  await p.fill('#ename', 'Rapat');
  await more(p);
  ok('no time at first', (await shown(p)) === 'Pilih jam' && (await p.isHidden('#timeless')) && (await p.isHidden('#clock')));
  ok('there is one time, and no field of the browser', !(await p.locator('#note input[type=time]').count()));
  await p.click('#eat');
  await turned(p, 'hours', '09');
  ok('the wheel opens at nine', (await shown(p)) === '09.00' && (await p.getAttribute('#eat', 'aria-expanded')) === 'true');
  await checkAxe(p, 'the wheel');
  await p.screenshot({ path: out + '/jam.png' });
  ok(
    'the way to take it away is in the tile itself, right of the time',
    await p.evaluate(() => {
      const tile = document.querySelector('#eattext').getBoundingClientRect(),
        sign = document.querySelector('#timeless svg').getBoundingClientRect(),
        words = document.createRange();
      words.selectNodeContents(document.querySelector('#eattext'));
      return sign.right < tile.right && sign.left > words.getBoundingClientRect().right && sign.top > tile.top && sign.bottom < tile.bottom;
    }),
  );
  await p.evaluate(() => (document.querySelector('#hours').scrollTop = 0));
  await turned(p, 'hours', '09');
  ok('a wheel that moves by itself chooses nothing, and goes back', (await shown(p)) === '09.00', await shown(p));
  await pick(p, 'hours', '11');
  await pick(p, 'minutes', '05');
  ok('a click on a number chooses it', (await shown(p)) === '11.05');
  await p.hover('#hours');
  await p.mouse.wheel(0, 88);
  await turned(p, 'hours', '13');
  ok('turning it too', (await shown(p)) === '13.05', await shown(p));
  await p.focus('#hours');
  await p.keyboard.press('ArrowUp');
  await turned(p, 'hours', '12');
  await p.keyboard.press('Home');
  await turned(p, 'hours', '00');
  await p.keyboard.press('ArrowUp');
  ok('arrows and Home, up to the end', (await shown(p)) === '00.05', await shown(p));
  await p.keyboard.type('19');
  await turned(p, 'hours', '19');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.type('37');
  await turned(p, 'minutes', '37');
  ok('typed, also a minute that is not on the wheel', (await shown(p)) === '19.37', await shown(p));
  await p.keyboard.press('Enter');
  ok(
    'Enter closes the wheel, not the sheet',
    (await p.isHidden('#clock')) && (await p.isVisible('#note')) && (await p.evaluate(() => document.activeElement.id)) === 'eat',
  );
  await p.click('#eat');
  await turned(p, 'minutes', '37');
  await p.click('#edate');
  ok('the date and the time are not open together', (await p.isHidden('#clock')) && (await p.isVisible('#picker')));
  await p.click('#eat');
  ok('the other way round too', (await p.isVisible('#clock')) && (await p.isHidden('#picker')));
  await p.click('#timeless');
  ok(
    'taken away in one press',
    (await shown(p)) === 'Pilih jam' && (await p.isHidden('#clock')) && (await p.evaluate(() => document.activeElement.id)) === 'eat',
  );
  await p.click('#eat');
  await p.click('#morehead');
  await p.waitForSelector('#morebody', { state: 'hidden' });
  ok('closed, it says the time', (await sum(p)) === '09.00', await sum(p));
  await save(p);
  ok(
    'kept with the event',
    JSON.stringify(await kept(p)) === JSON.stringify([{ name: 'Rapat', date: '2027-02-13', at: '09:00' }]),
    JSON.stringify(await kept(p)),
  );
}
async function shows() {
  const p = await mk([
    { name: 'Makan malam', date: '2027-02-13', at: '19:00' },
    { name: 'Lari', date: '2027-02-13', at: '06:30' },
    { name: 'Libur kantor', date: '2027-02-13' },
    { name: 'Rusak', date: '2027-02-14', at: '25:00' },
  ]);
  const list = await rows(p);
  ok(
    'on one date: the whole day first, then by time',
    /Libur kantor/.test(list[0]) && /Lari .*06\.30/.test(list[1]) && /Makan malam .*19\.00/.test(list[2]),
    list.join('|'),
  );
  ok('a time that cannot be is left out', !/25/.test(list[3]), list[3]);
  await p.hover('[data-date="2027-02-13"]');
  await p.waitForSelector('#tip:not([hidden])');
  const tip = (await p.innerText('#tip')).replace(/\s+/g, ' ');
  ok('the tooltip has them in the same order, with the times', /Libur kantor Lari 06\.30 Makan malam 19\.00/.test(tip), tip);
  await p.mouse.move(5, 5);
  await p.keyboard.press('/');
  await p.fill('#q', 'lari');
  ok('a search says the time', await soon(async () => /06\.30/.test(await p.innerText('#hits'))));
  await p.keyboard.press('Escape');
  await p.click('#datelist button:has-text("Lari")');
  await more(p);
  ok('opening it again fills in the time', (await shown(p)) === '06.30');
  await p.click('#timeless');
  await save(p);
  ok('without a time it is for the whole day again', !('at' in (await kept(p)).find(e => e.name === 'Lari')));
}
async function files() {
  const events = [
    { name: 'Rapat', date: '2027-02-13', at: '09:00' },
    { name: 'Lari', date: '2027-02-15', at: '06:30' },
    { name: 'Konser', date: '2027-02-20', at: '20:00' },
    { name: 'Mudik', date: '2027-03-08', to: '2027-03-12', at: '19:00' },
    { name: 'Tutup', date: '2027-12-31', at: '23:30' },
    { name: 'Biasa', date: '2027-04-07' },
  ];
  const part = (text, name) => text.split('BEGIN:VEVENT').find(x => x.includes('SUMMARY:' + name + '\r\n')) ?? '';
  const is = (text, name, from, to) => part(text, name).includes(`DTSTART:${from}\r\nDTEND:${to}\r\n`);
  const p = await mk(events),
    { text } = await calendarFile(p);
  ok('in the file at the right moment', is(text, 'Rapat', '20270213T020000Z', '20270213T030000Z'), part(text, 'Rapat'));
  ok('it takes an hour', is(text, 'Lari', '20270214T233000Z', '20270215T003000Z'), part(text, 'Lari'));
  ok('in the evening', is(text, 'Konser', '20270220T130000Z', '20270220T140000Z'), part(text, 'Konser'));
  ok(
    'several dates: from the time on the first to the end of the last',
    is(text, 'Mudik', '20270308T120000Z', '20270312T170000Z'),
    part(text, 'Mudik'),
  );
  ok('the last hour of the year', is(text, 'Tutup', '20271231T163000Z', '20271231T173000Z'), part(text, 'Tutup'));
  ok('without a time still the whole day', part(text, 'Biasa').includes('DTSTART;VALUE=DATE:20270407\r\nDTEND;VALUE=DATE:20270408'));
  /* The file made in the page itself, for a system without a calendar app of its own. */
  const win = await mk(events, { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0.0.0 Safari/537.36' });
  await openPrint(win);
  await win.click('[data-format=device]');
  await win.waitForSelector('#otherdevice');
  const [saved] = await Promise.all([win.waitForEvent('download'), win.click('#otherdevice')]),
    here = fs.readFileSync(await saved.path(), 'utf8');
  const times = text =>
    ['Rapat', 'Lari', 'Konser', 'Mudik', 'Tutup', 'Biasa'].map(name => part(text, name).match(/DTSTART.*\r\nDTEND.*\r\n/)?.[0]);
  ok(
    'the file from the page has the same moments',
    times(here).join() === times(text).join() && times(here).every(Boolean),
    times(here).join(),
  );
}
async function small(lang) {
  const p = await mk([], { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }, lang);
  await p.tap('#add');
  await p.tap('#edate');
  await more(p);
  ok(`${lang}: what is still to fill in`, (await shown(p)) === (lang === 'en' ? 'Choose a time' : 'Pilih jam'));
  await p.tap('#eat');
  await turned(p, 'hours', '09');
  const fits = () =>
    p.evaluate(() => {
      const s = document.querySelector('#note');
      return s.scrollWidth <= s.clientWidth && document.documentElement.scrollWidth <= innerWidth;
    });
  ok(`320px, ${lang}: it fits, also while a time is chosen`, await fits());
  const box = await p.evaluate(() =>
    ['eat', 'timeless', 'hours09', 'minutes00']
      .map(id => document.getElementById(id).getBoundingClientRect())
      .map(r => Math.min(r.width, r.height)),
  );
  ok(
    `320px, ${lang}: big enough for a finger`,
    box.every(x => x >= 44),
    box.join(),
  );
  ok(`${lang}: the time as written there`, (await shown(p)) === (lang === 'en' ? '09:00' : '09.00'));
  await p.tap('#hours10');
  await turned(p, 'hours', '10');
  ok(`${lang}: a tap chooses`, /^10/.test(await shown(p)));
  await p.tap('#timeless');
  ok(`${lang}: taking it away closes the wheel`, await p.isHidden('#clock'));
  await checkAxe(p, `time on a phone, ${lang}`);
}
async function friends() {
  const EDIT = 'e'.repeat(22);
  const { w, open } = await crowd({
    accounts: {
      'rani@contoh.id': {
        name: 'Rani',
        events: [{ name: 'Senam', date: '2027-03-05', at: '06:00', note: 'Bawa matras' }],
        team: [{ id: 'd', email: 'dimas@contoh.id', name: 'Dimas', token: EDIT, until: Date.now() + 6048e5, joined: 1 }],
      },
      'dimas@contoh.id': { name: 'Dimas' },
    },
    owner: 'rani@contoh.id',
    people: { ['#bareng=' + EDIT]: 'dimas@contoh.id' },
    seeds: { 'moment-lang': { lang: 'id' }, 'moment-seen': { begin: true, move: true } },
    errs,
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const mine = async () => (await w.accounts())['rani@contoh.id'];
  const d = await open('#bareng=' + EDIT);
  await d.click('[data-date="2027-03-05"]');
  await d.click('#notelist button');
  await more(d);
  await d.click('#eat');
  await pick(d, 'hours', '07');
  await pick(d, 'minutes', '15');
  await save(d);
  const { events, log } = await mine();
  ok(
    'a friend changes the time, and the note stays',
    events.length === 1 && events[0].at === '07:15' && events[0].note === 'Bawa matras',
    JSON.stringify(events),
  );
  ok('what it was is written down', log.at(-1).was.at === '06:00' && log.at(-1).event.at === '07:15', JSON.stringify(log));
  await d.click('[data-date="2027-03-05"]');
  await d.click('#notelist button');
  await more(d);
  await d.click('#timeless');
  await save(d);
  const now = (await mine()).events[0];
  ok('and takes it away', !('at' in now), JSON.stringify(now));
}
await Promise.all([make(), shows(), files()]);
await Promise.all([small('id'), small('en'), friends()]);
await finish();
