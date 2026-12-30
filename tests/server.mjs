/* The helper on this computer: who may ask it to write, and the page writing into Calendar with one press. Calendar itself is replaced by a stand-in. */
import fs from 'node:fs';
import http from 'node:http';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { createServer, makeApp } from '../server.mjs';
import { browser, errs, ok, checkAxe, openPrint, finish, addFour, world } from './helpers.mjs';

let answer = 'yes',
  wait = 150,
  result = { added: 12, removed: 0 };
const written = [];
const page = () =>
  fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/GOOGLE_CLIENT_ID = '[^']*'/, "GOOGLE_CLIENT_ID = ''");
let shown = 0;
const show = async () => shown++;
const write = async input => {
  written.push(JSON.parse(input));
  await new Promise(done => setTimeout(done, wait));
  if (answer !== 'yes') throw Object.assign(new Error('stand-in: ' + answer), { denied: answer === 'denied' && 'Kalender' });
  return result;
};
const start = async options => {
  const server = createServer({ write, show, page, mac: true, accounts: world().handle, ...options });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  return server;
};
const server = await start(),
  port = server.address().port,
  own = `http://127.0.0.1:${port}`;
const ask = (path, { method = 'GET', body, ...headers } = {}) =>
  new Promise((done, fail) => {
    const r = http.request({ host: '127.0.0.1', port, path, method, headers }, a => a.resume().on('end', () => done(a.statusCode)));
    r.on('error', fail).end(body);
  });
const event = { id: 'date-1', from: '2027-01-12', to: '2027-01-12', name: 'Ibu', about: '' };
const post = (events, headers = {}) =>
  ask('/calendar', {
    method: 'POST',
    body: JSON.stringify({ browser: 'b1', events }),
    'content-type': 'application/json',
    origin: own,
    ...headers,
  });

ok(
  'serves the page and nothing else from the folder',
  (await ask('/')) === 200 && (await ask('/server.mjs')) === 404 && (await ask('/../package.json')) === 404,
);
const icons = ['/favicon.ico', '/icon.svg', '/apple-touch-icon.png', '/og.jpg'].map(path => ask(path));
ok('the icons and the link picture are served', (await Promise.all(icons)).join() === '200,200,200,200');
ok('another site cannot write', (await post([event], { origin: 'https://example.com' })) === 403);
ok('nor a request without an origin', (await ask('/calendar', { method: 'POST', body: '{}', 'content-type': 'application/json' })) === 403);
ok(
  'nor a site that borrows this address',
  (await post([event], { host: `example.com:${port}`, origin: `http://example.com:${port}` })) === 403,
);
ok('nor a plain form', (await post([event], { 'content-type': 'text/plain' })) === 415);
ok('nor open the calendar app', (await ask('/open', { method: 'POST', origin: 'https://example.com' })) === 403 && !shown);
const bad = [
  [],
  [{ ...event, from: '2026-01-01' }],
  [{ ...event, to: '2027-01-11' }],
  [{ ...event, name: 5 }],
  [null],
  Array(5001).fill(event),
];
ok('wrong events are refused', (await Promise.all(bad.map(b => post(b)))).join() === bad.map(() => 400).join());
ok('nothing was written so far', !written.length);

const p = await (await browser.newContext({ viewport: { width: 1200, height: 850 }, acceptDownloads: true })).newPage();
p.on('pageerror', e => errs.push(e.message));
p.setDefaultTimeout(15000);
let downloads = 0;
p.on('download', () => downloads++);
await p.goto(own);
await addFour(p);
await openPrint(p);
ok(
  'the row names the app of this system',
  /Langsung masuk ke Kalender Apple/.test(await p.innerText('[data-format=device]')) && !/\bMac\b/.test(await p.innerText('#print')),
);
await p.click('[data-format=device]');
ok(
  'says what it is doing, and cannot be pressed twice',
  /^Memasukkan ke kalender\s+\d+ acara$/.test(await p.innerText('#printnote')) &&
    (await p.getAttribute('[data-format=device]', 'aria-busy')) === 'true' &&
    (await p.isDisabled('[data-format=device]')),
);
await p.waitForSelector('#done[open]');
const [{ name, events, browser: sender }] = written;
ok('one press puts everything in a calendar of its own', written.length === 1 && name === 'yoryer 27' && !!sender && !downloads);
ok(
  'marked dates, holidays and breaks',
  events.some(e => e.name === 'Ulang Tahun Ibu' && e.from === '2027-01-12' && e.to === '2027-01-12') &&
    events.some(e => e.name.startsWith('Idul Fitri') && e.from === '2027-03-10' && e.to === '2027-03-11') &&
    events.some(e => e.name.startsWith('Libur panjang')) &&
    new Set(events.map(e => e.id)).size === events.length,
);
ok(
  'and says how many and where',
  (await p.innerText('#donetext')).startsWith('12 acara ditambahkan. Semuanya ada di kalender bernama yoryer 27.') &&
    (await p.isHidden('#opengoogle')),
);
await checkAxe(p, 'axe added');
await p.click('#opencal');
await p.waitForTimeout(300);
ok('the pop-up opens the calendar app', shown === 1);
const [other27] = await Promise.all([p.waitForEvent('download'), p.click('#otherdevice')]);
ok('the same dates as a file for another device', other27.suggestedFilename() === 'yoryer-27.ics');
downloads = 0;
await p.click('#donesave');
await p.click('#closeprint');

result = { added: 0, removed: 0 };
wait = 2600;
await openPrint(p);
await Promise.all([p.waitForEvent('download'), p.click('[data-format=mini]')]);
await p.waitForSelector('#done[open]');
await p.click('#donesave');
await p.click('[data-format=device]');
await p.waitForFunction(() => document.querySelector('#printnote').textContent.includes('permintaan izin'));
ok('a long wait explains the permission', true);
await p.waitForSelector('#done[open]');
wait = 150;
ok('nothing new is said to be nothing new', (await p.innerText('#donetitle')) === 'Tidak ada yang berubah');
ok('after a print file the device can still be chosen, and adds straight away', written.length === 2 && downloads === 1);
{
  /* A routine is written on each of its dates, with its note. */
  const q = await (await browser.newContext()).newPage();
  await q.addInitScript(
    () =>
      (localStorage['moment-design'] ??= JSON.stringify({
        events: [
          { name: 'Senam', date: '2027-12-03', repeat: 'week', note: 'Bawa\nmatras' },
          { name: 'Senam', date: '2027-12-10' },
        ],
      })),
  );
  await q.goto(own);
  await q.waitForSelector('html:not([data-loading])');
  await openPrint(q);
  await q.click('[data-format=device]');
  for (let i = 0; i < 100 && written.length < 3; i++) await q.waitForTimeout(50);
  const mine = written.pop().events.filter(e => e.name === 'Senam');
  ok(
    'a routine is written on each of its dates, once',
    mine.map(e => e.from.slice(8)).join() === '03,10,17,24,31' &&
      mine[0].about === 'Bawa\nmatras' &&
      new Set(mine.map(e => e.id)).size === 5,
    JSON.stringify(mine),
  );
  await q.close();
}
await p.click('#donesave');
await p.click('#closeprint');

for (const [how, text] of [
  ['denied', 'Izin kalender belum diberikan. Buka Pengaturan Sistem, Privasi & Keamanan, Kalender,'],
  ['broken', 'Kalender di perangkat ini belum terisi.'],
]) {
  answer = how;
  await openPrint(p);
  await p.click('[data-format=device]');
  await p.waitForFunction(
    t =>
      [...document.querySelectorAll('.state :is(b,small)')]
        .map(x => x.textContent)
        .join('. ')
        .startsWith(t),
    text,
  );
  ok(`${how}: explained, and can be tried again`, (await p.isEnabled('[data-format=device]')) && (await p.isHidden('#done')));
  await p.click('#closeprint');
}

/* calendar.js itself, against a stand-in for the Calendar app that ends whole days a second early, as the real one does. */
const script = fs.readFileSync(new URL('../calendar.js', import.meta.url), 'utf8');
const stored = [];
let nextId = 1;
const props = ['url', 'uid', 'summary', 'startDate', 'endDate', 'alldayEvent'];
const list = Object.assign(
  { push: e => stored.push({ ...e, uid: 'u' + nextId++, endDate: new Date(e.endDate - 1000) }), byId: id => id },
  Object.fromEntries(props.map(k => [k, () => stored.map(e => e[k])])),
);
const calendars = Object.assign([], {
  name: () => calendars.map(c => c.name),
  push: c => Array.prototype.push.call(calendars, { ...c, events: list }),
  whose: w => () => calendars.filter(c => c.name === w.name),
});
const app = {
  calendars,
  Calendar: c => c,
  Event: e => e,
  delete: id =>
    stored.splice(
      stored.findIndex(e => e.uid === id),
      1,
    ),
};
const run = vm.runInNewContext(script + ';run', { Application: () => app });
const save = (events, browser = 'b1') => run([JSON.stringify({ name: 'yoryer 27', browser, events })]);
const names = () =>
  stored
    .map(e => e.summary)
    .sort()
    .join();
const trip = { id: 'break-1', from: '2027-03-06', to: '2027-03-15', name: 'Libur', about: 'x' };
ok(
  'a new calendar is made and filled',
  save([event, trip]) === '{"added":2,"removed":0}' && calendars.length === 1 && names() === 'Ibu,Libur',
  names(),
);
ok('a second time nothing is added', save([event, trip]) === '{"added":0,"removed":0}');
ok(
  'a renamed event is replaced',
  save([{ ...event, name: 'Mama' }, trip]) === '{"added":1,"removed":1}' && names() === 'Libur,Mama',
  names(),
);
ok('an event of another browser stays', save([trip], 'b2') === '{"added":0,"removed":0}' && names() === 'Libur,Mama');
ok('one deleted in the same browser goes', save([trip]) === '{"added":0,"removed":1}' && names() === 'Libur', names());
const timed = { id: 'date-9', from: '2027-05-01', to: '2027-05-01', name: 'Rapat', about: '' },
  hours = { start: '2027-05-01T09:00', end: '2027-05-01T10:30' },
  meeting = () => stored.find(e => e.summary === 'Rapat');
ok(
  'a time that is half there or cannot be is refused',
  (await post([{ ...timed, start: hours.start }])) === 400 && (await post([{ ...timed, start: 'x', end: 'y' }])) === 400,
);
ok(
  'an event that gets a time is written again',
  save([timed, trip]) === '{"added":1,"removed":0}' && save([{ ...timed, ...hours }, trip]) === '{"added":1,"removed":1}',
);
ok(
  'at its time, not for the whole day',
  !meeting().alldayEvent &&
    +meeting().startDate === +new Date(2027, 4, 1, 9) &&
    +meeting().endDate === +new Date(2027, 4, 1, 10, 30) - 1000,
  JSON.stringify(meeting()),
);
ok('and a second time nothing changes', save([{ ...timed, ...hours }, trip]) === '{"added":0,"removed":0}');
save([trip]);
for (const old of ['Your Year 2027', 'Yoryer 2027', '2027 yoryer']) {
  calendars[0].name = old;
  run([JSON.stringify({ name: 'yoryer 27', was: ['2027 yoryer', 'Yoryer 2027', 'Your Year 2027'], browser: 'b1', events: [trip] })]);
  ok(
    `the calendar called ${old} is renamed, not made twice`,
    calendars.length === 1 && calendars[0].name === 'yoryer 27' && names() === 'Libur',
  );
}
stored.push({
  uid: 'ics',
  url: null,
  summary: 'Libur',
  startDate: new Date(2027, 2, 6),
  endDate: new Date(2027, 2, 15, 23, 59, 59),
  alldayEvent: true,
});
ok(
  'a copy next to an imported event is removed, the import stays',
  save([trip]) === '{"added":0,"removed":1}' && stored.map(e => e.uid).join() === 'ics',
);
ok('and not added again', save([trip]) === '{"added":0,"removed":0}');

const other = await start({ mac: false });
await p.goto(`http://127.0.0.1:${other.address().port}`);
await openPrint(p);
await p.click('[data-format=device]');
await p.waitForSelector('#opensub');
ok('without the helper the calendar app opens at an address', /^webcal:/.test(await p.getAttribute('#opensub', 'href')));
other.close();
server.close();

if (process.platform === 'darwin') {
  /* Only made, never opened: opening it would write into the real calendars. */
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'yoryer-test-'));
  const app = await makeApp(folder),
    born = fs.statSync(app).birthtimeMs;
  execFileSync('/usr/bin/codesign', ['--verify', '--strict', app]);
  const why = execFileSync('/usr/bin/plutil', [
    '-extract',
    'NSCalendarsFullAccessUsageDescription',
    'raw',
    path.join(app, 'Contents/Info.plist'),
  ]);
  await makeApp(folder);
  ok(
    'the small app is signed, says why it asks, and is made once',
    String(why).includes('yoryer 27') && fs.statSync(app).birthtimeMs === born,
  );
  fs.rmSync(folder, { recursive: true });
}
await finish();
