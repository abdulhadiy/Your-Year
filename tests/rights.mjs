/* The server on its own: who may do what, whatever a page or a script sends. Every no of the table in the specification is here. */
import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { newWorld, googleSays, ok, finish } from './helpers.mjs';
import { askGoogle, makeHandler } from '../account.mjs';
import { invitation, resend } from '../mail.mjs';

const HOME = 'http://test';
const w = newWorld();
/* Someone with their own cookies. */
const person = (home = HOME, at = w) => {
  let jar = '';
  const ask = async (method, path, { link, body, headers, raw, ...more } = {}) => {
    const q = new URLSearchParams({ ...(link && { link }), ...more }),
      r = await at.handle(
        new Request(`${home}/api/${path}?${q}`, {
          method,
          headers: { origin: home, ...(jar && { cookie: jar }), ...(body && { 'content-type': 'application/json' }), ...headers },
          body: raw ?? (body && JSON.stringify(body)),
        }),
      ),
      set = r.headers.get('set-cookie');
    if (set) jar = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
    const type = r.headers.get('content-type');
    return {
      status: r.status,
      set,
      data: type === 'application/json' ? await r.json() : r.status === 204 ? null : await r.arrayBuffer(),
      headers: r.headers,
    };
  };
  return {
    ask,
    login: (mail, name) => ask('POST', 'login', { body: { pass: `${mail}|${name}` } }),
    act: (what, more = {}, link) => ask('POST', 'do', { link, body: { what, ...more } }),
    state: link => ask('GET', 'state', { link }).then(r => r.data),
    cookie: () => jar,
  };
};
const E1 = { name: 'Arisan', date: '2027-06-02' },
  E2 = { name: 'Rahasia', date: '2027-02-14' };
const rani = person(),
  dimas = person(),
  sari = person(),
  other = person(),
  nobody = person();

/* Logging in. */
const first = await rani.login('rani@contoh.id', 'Rani');
ok('logging in makes an account', first.status === 200 && first.data.fresh && first.data.me.name === 'Rani' && first.data.role === 'owner');
ok('the cookie is out of reach of scripts and other sites', /HttpOnly/.test(first.set) && /SameSite=Lax/.test(first.set));
const safe = await person('https://test').login('aman@contoh.id', 'Aman');
ok('on https it is a secure one, for this host only', /^__Host-yoryer=[\w-]{43}; Path=\/;.*; Secure$/.test(safe.set), safe.set);
ok('the account itself is not in the answer', !JSON.stringify(first.data).includes('sub') && !JSON.stringify(first.data).includes('hash'));
{
  const { rows } = await w.db.query('select hash from sessions');
  ok(
    'the session is only kept as a hash',
    rows.every(r => /^[\da-f]{64}$/.test(r.hash) && !rani.cookie().includes(r.hash)),
  );
}
ok('a pass Google does not know is refused', (await nobody.ask('POST', 'login', { body: { pass: 'x' } })).status === 401);
ok('something else than a pass too', (await nobody.ask('POST', 'login', { body: { pass: 5 } })).status === 400);
ok(
  'a made-up session is nobody',
  (await nobody.ask('GET', 'state', { headers: { cookie: 'yoryer=' + 'a'.repeat(43) } })).data.role === 'none',
);

/* Only this site may change something. */
for (const [name, headers] of [
  ['another site', { origin: 'https://jahat.example' }],
  ['a site without a name', { origin: 'null' }],
])
  ok(`${name} cannot change anything`, (await rani.ask('POST', 'do', { body: { what: 'events', add: [E1] }, headers })).status === 403);
ok('nor a form', (await rani.ask('POST', 'do', { raw: '{"what":"events"}', headers: { 'content-type': 'text/plain' } })).status === 415);
ok('unknown things do not exist', (await rani.act('constructor')).status === 400 && (await rani.ask('GET', 'nope')).status === 404);

/* The own calendar. */
await rani.act('events', { add: [E1, E2] });
ok('events are kept', (await rani.state()).calendar.events.map(e => e.name).join() === 'Rahasia,Arisan');
for (const bad of [
  { name: '', date: '2027-01-01' },
  { name: 'x', date: '2028-01-01' },
  { name: 'x', date: '2027-02-30' },
  { name: 5, date: '2027-01-01' },
  null,
])
  ok('refused: ' + JSON.stringify(bad), (await rani.act('events', { add: [bad] })).status === 400);
ok(
  'at most 1000 events',
  (await rani.act('events', { add: Array.from({ length: 1001 }, (_, i) => ({ name: 'n' + i, date: '2027-01-01' })) })).status === 400,
);
ok(
  'nobody can put in a friend who does not exist',
  !(await rani.act('events', { add: [{ name: 'P', date: '2027-01-02', by: 'm:palsu' }] })).data.calendar.events.some(e => e.by),
);
await rani.act('events', { cut: [{ name: 'P', date: '2027-01-02' }] });

/* Without a link or an account there is nothing. */
ok('nobody sees nothing', (await nobody.state()).calendar === null);
for (const what of ['events', 'invite', 'remove', 'read']) ok(`nobody: ${what} is refused`, (await nobody.act(what)).status === 401);
await other.login('orang@lain.id', 'Orang');
ok('another account sees only its own', (await other.state()).calendar.events.length === 0);

/* The link to look. */
const invited = await rani.act('invite', { kind: 'team', email: 'Dimas@Contoh.id ' }),
  edit = invited.data.calendar.team[0].token;
const look = (await rani.act('invite', { kind: 'viewers', email: 'sari@contoh.id' })).data.calendar.viewers[0].token,
  view = (await rani.act('invite', { kind: 'viewers', email: 'orang@lain.id' })).data.calendar.viewers[1].token;
ok('the link has 128 random bits', /^[\w-]{22}$/.test(view));
for (const [name, email, status] of [
  ['the own address', 'rani@contoh.id', 400],
  ['no address', 'rani', 400],
  ['the same one twice', 'dimas@contoh.id', 409],
])
  ok(`not invited: ${name}`, (await rani.act('invite', { kind: 'team', email })).status === status);

ok('the link alone opens nothing', (await nobody.state(view)).role === 'out' && !(await nobody.state(view)).calendar.events);
/* There used to be a link for anyone. */
const OLD = 'umum'.padEnd(22, 'x');
await w.change('rani@contoh.id', a => void (a.view = { token: OLD, made: 1, until: Date.now() + 1e9 }));
ok('an old link for anyone opens nothing', (await nobody.state(OLD)).role === 'gone' && (await other.state(OLD)).role === 'gone');
ok('and cannot be made', (await rani.act('view', { on: true })).status >= 400);
await other.act('join', {}, view);
const seen = await other.state(view);
ok('who is invited sees the events', seen.role === 'view' && seen.calendar.events.length === 2);
{
  const all = JSON.stringify(seen);
  ok(
    'no addresses, no changes and no other links',
    !/(rani|sari|dimas)@/.test(all) && !seen.calendar.log && !all.includes(edit) && !all.includes(look),
    all,
  );
}
const CHANGES = {
  events: { add: [E1] },
  edit: { now: { name: 'X', date: '2027-01-01' } },
  back: { id: 'x' },
  read: {},
  invite: { kind: 'team', email: 'x@y.id' },
  extend: { id: 'x' },
  remove: { id: 'x' },
  answer: { id: 'x', yes: true },
  leave: {},
  photos: { month: 0, list: [], was: [] },
};
for (const what in CHANGES) {
  ok(`who looks cannot: ${what}`, (await nobody.act(what, CHANGES[what], view)).status === 401);
  ok(`nor with an account: ${what}`, (await other.act(what, CHANGES[what], view)).status === 403);
}

/* The invitation is for one address. */
const before = await other.state(edit);
ok(
  'another account sees only that there is an invitation',
  before.role === 'out' && !before.calendar.events && before.calendar.team[0].email === 'd•••@contoh.id',
);
ok('and nothing about whom', !/dimas/i.test(JSON.stringify(before)));
for (const what in { join: 0, ...CHANGES }) ok(`it cannot: ${what}`, (await other.act(what, CHANGES[what], edit)).status === 403);
ok('nor see a photo', (await other.ask('GET', 'photo', { link: edit, id: randomUUID() })).status === 404);
await dimas.login('dimas@contoh.id', 'Dimas');
ok('the right one gets in', (await dimas.act('join', {}, edit)).data.role === 'edit');
const inside = await dimas.state(edit);
ok('and sees no address of others', !/sari@|rani@/.test(JSON.stringify(inside)) && !JSON.stringify(inside).includes(look));
await dimas.act('edit', { now: { name: 'Futsal', date: '2027-04-07' } }, edit);
{
  const e = (await rani.state()).calendar.events.find(e => e.name === 'Futsal');
  ok('what they add has their name', e?.from === 'Dimas' && e.by === 'm:' + inside.calendar.team[0].id);
}
for (const what of ['events', 'read', 'invite', 'extend', 'remove', 'answer', 'ask'])
  ok(`who edits cannot: ${what}`, (await dimas.act(what, CHANGES[what] ?? {}, edit)).status === 403);
ok(
  'a change from an old version is refused',
  (await dimas.act('edit', { was: { name: 'Lama', date: '2027-06-02' }, now: E1 }, edit)).status === 409,
);
ok('and so is a double', (await dimas.act('edit', { now: E1 }, edit)).status === 409);

/* Two at the same moment: both are kept. */
await Promise.all([
  dimas.act('edit', { now: { name: 'Satu', date: '2027-05-01' } }, edit),
  rani.act('events', { add: [{ name: 'Dua', date: '2027-05-01' }] }),
  dimas.act('edit', { now: { name: 'Tiga', date: '2027-05-01' } }, edit),
]);
ok('three changes at once are all kept', (await rani.state()).calendar.events.filter(e => e.date === '2027-05-01').length === 3);
{
  const trip = { name: 'Mudik', date: '2027-05-10', to: '2027-05-14' },
    one = { name: 'Mudik', date: '2027-05-10' },
    mine = async () => (await rani.state()).calendar.events.find(e => e.name === 'Mudik');
  await dimas.act('edit', { now: trip }, edit);
  ok('an event of several dates is kept whole', (await mine()).to === '2027-05-14');
  ok('the same name on the same first date is a double', (await dimas.act('edit', { now: one }, edit)).status === 409);
  ok('it is found only as it is now', (await dimas.act('edit', { was: one, now: E1 }, edit)).status === 409);
  await dimas.act('edit', { was: trip, now: one }, edit);
  ok('it can become one date', !('to' in (await mine())));
  ok(
    'a last date before the first is refused',
    (await dimas.act('edit', { was: one, now: { ...one, to: '2027-05-01' } }, edit)).status === 400,
  );
  const routine = { ...one, repeat: 'week', note: 'Bawa bekal' };
  await dimas.act('edit', { was: one, now: routine }, edit);
  ok('it can repeat and have a note', (await mine()).repeat === 'week' && (await mine()).note === 'Bawa bekal');
  for (const [name, more] of [
    ['another way to repeat', { repeat: 'year' }],
    ['a note that is no text', { note: 5 }],
    ['repeating over several dates', { to: '2027-05-14' }],
  ])
    ok(name + ' is refused', (await dimas.act('edit', { was: routine, now: { ...routine, ...more } }, edit)).status === 400);
  await dimas.act('edit', { was: routine, now: { ...one, note: 'x'.repeat(900) } }, edit);
  ok('a note has an end', (await mine()).note.length === 500 && !('repeat' in (await mine())));
  await dimas.act('edit', { was: { ...one, note: 'x'.repeat(500) }, now: one }, edit);
  ok('and can go', !('note' in (await mine())));
  await dimas.act('edit', { was: one }, edit);
}
await dimas.act('edit', { was: E2 }, edit);
const log = (await rani.state()).calendar.log;
ok('the owner reads who deleted what', log.at(-1).what === 'cut' && log.at(-1).who === 'Dimas' && log.at(-1).event.name === 'Rahasia');
ok(
  'and can take it back',
  (await rani.act('back', { id: log.at(-1).id })).data.calendar.events.some(e => e.name === 'Rahasia'),
);

/* Photos. */
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(2000)]),
  send = (who, id, raw, link, type = 'image/jpeg') => who.ask('POST', 'photo', { link, id, raw, headers: { 'content-type': type } }),
  photo = { id: randomUUID(), w: 800, h: 600, pos: { x: 50, y: 50 } };
ok('who looks cannot send a photo', (await send(other, photo.id, jpeg, view)).status === 403);
ok('something else than a photo is refused', (await send(rani, photo.id, Buffer.from('<script>'))).status === 400);
ok('and too large a one', (await send(rani, photo.id, Buffer.concat([jpeg, Buffer.alloc(4_000_001)]))).status === 413);
await send(rani, photo.id, jpeg);
await rani.act('photos', { month: 3, was: [], list: [photo] });
ok(
  'a photo is there for who has the link',
  (await other.ask('GET', 'photo', { link: view, id: photo.id })).data.byteLength === jpeg.length &&
    (await nobody.ask('GET', 'photo', { link: view, id: photo.id })).status === 404,
);
{
  const r = await other.ask('GET', 'photo', { link: view, id: photo.id });
  ok('and is not kept in between', /no-store/.test(r.headers.get('cache-control')) && r.headers.get('content-type') === 'image/jpeg');
}
ok(
  'without it there is no photo',
  (await nobody.ask('GET', 'photo', { id: photo.id })).status === 404 && (await other.ask('GET', 'photo', { id: photo.id })).status === 404,
);
ok(
  'a photo of someone else cannot be put in the own calendar',
  (await other.act('photos', { month: 0, was: [], list: [photo] })).status === 409,
);
ok('at most four in a month', (await rani.act('photos', { month: 3, was: [], list: Array(5).fill(photo) })).status === 400);

/* Asking to edit. */
ok('asking needs an account', (await nobody.act('ask', {}, view)).status === 401);
await sari.login('sari@contoh.id', 'Sari');
await sari.act('join', {}, look);
const asked = await sari.act('ask', {}, look);
ok('a request is there', asked.data.calendar.asks.length === 1 && asked.data.role === 'view');
ok('others who look do not see it', (await other.state(view)).calendar.asks.length === 0);
ok('nor the link of someone else', !JSON.stringify(asked.data).includes(view));
const id = (await rani.state()).calendar.asks[0].id;
ok('nobody can accept their own', (await sari.act('answer', { id, yes: true }, look)).status === 403);
await rani.act('answer', { id, yes: false });
await sari.act('unask', {}, look);
await sari.act('ask', {}, look);
ok('a no stays a no', (await rani.state()).calendar.asks.length === 1 && (await rani.state()).calendar.asks[0].no === true);

/* Ending it. */
ok(
  'removed is out at once',
  (await rani.act('remove', { kind: 'viewers', id: (await rani.state()).calendar.viewers[0].id })).status === 200 &&
    (await sari.state(look)).role === 'gone',
);
await rani.act('remove', { kind: 'viewers', id: (await rani.state()).calendar.viewers[0].id });
ok(
  'a link that is off opens nothing',
  (await other.state(view)).role === 'gone' && (await other.ask('GET', 'photo', { link: view, id: photo.id })).status === 404,
);
await w.change('rani@contoh.id', a => {
  a.team.push({ id: 'lama', email: 'sari@contoh.id', name: '', token: 'lama'.padEnd(22, 'x'), until: Date.now() - 1, joined: null });
});
await w.db.query(`insert into links select $1, id from accounts where email = 'rani@contoh.id'`, ['lama'.padEnd(22, 'x')]);
ok('an invitation that is too old opens nothing', (await sari.state('lama'.padEnd(22, 'x'))).role === 'gone');
ok('leaving ends it', (await dimas.act('leave', {}, edit)).status === 200 && (await dimas.state(edit)).role === 'gone');
ok(
  'a wrong link looks like one that ended',
  (await nobody.state('nonsense')).role === 'gone' && (await nobody.state('z'.repeat(22))).role === 'gone',
);

const jar = rani.cookie();
/* A calendar app follows an address of its own. */
{
  const owner = person(),
    friend = person(),
    items = [
      ['holiday-2027-01-01', '2027-01-01', '2027-01-01', 'Tahun Baru'],
      ['break-2027-01-01-x', '2027-01-01', '2027-01-03', 'Libur panjang; 3 hari', 'Tahun Baru'],
    ];
  await owner.login('langganan@contoh.id', 'Langganan');
  await friend.login('ikut@contoh.id', 'Ikut');
  await owner.act('events', { add: [E1] });
  const make = (who, link, list = items) => who.ask('POST', 'feed', { link, body: { items: list } }),
    read = async token => {
      const r = await nobody.ask('GET', 'kalender.ics', { link: token });
      return { status: r.status, text: r.status === 200 ? Buffer.from(r.data).toString() : '', type: r.headers.get('content-type') };
    };
  ok('not logged in: no address', (await make(nobody)).status === 401);
  ok(
    'only holidays and breaks are taken from the page',
    (
      await Promise.all(
        [
          ['date-x', '2027-01-01', '2027-01-01', 'x'],
          ['holiday-1', '2027-01-02', '2027-01-01', 'x'],
          ['holiday-1', 'x', 'x', 'x'],
          null,
        ].map(x => make(owner, undefined, [x])),
      )
    ).every(r => r.status === 400),
  );
  const { feed } = (await make(owner)).data,
    first = await read(feed);
  ok('the app reads it without logging in', first.status === 200 && /^text\/calendar/.test(first.type), JSON.stringify(first));
  ok('events, holidays and breaks', /SUMMARY:Arisan/.test(first.text) && /Tahun Baru/.test(first.text) && /panjang\\; 3/.test(first.text));
  ok('all day, up to and including the last', /DTSTART;VALUE=DATE:20270101\r\nDTEND;VALUE=DATE:20270104/.test(first.text));
  await owner.act('events', { add: [E2], cut: [E1] });
  const later = (await read(feed)).text;
  await owner.act('events', { add: [{ name: 'Liburan', date: '2027-07-05', to: '2027-07-09' }] });
  ok(
    'an event of several dates is one',
    /DTSTART;VALUE=DATE:20270705\r\nDTEND;VALUE=DATE:20270710\r\nSUMMARY:Liburan/.test((await read(feed)).text),
  );
  await owner.act('events', { add: [{ name: 'Kos', date: '2027-08-31', repeat: 'month', note: 'Transfer;\nsimpan bukti' }] });
  await owner.act('events', { add: [{ name: 'Rapat', date: '2027-02-13', at: '09:00' }] });
  const at = async (zone, moment) => {
    const { status } = await owner.ask('POST', 'feed', { body: { items, zone } });
    return status === 200 && (await read(feed)).text.includes(moment);
  };
  ok(
    'a time is there as the moment it is, in Jakarta',
    (await read(feed)).text.includes('DTSTART:20270213T020000Z\r\nDTEND:20270213T030000Z'),
  );
  ok('or in the zone of the one who follows', await at('Asia/Jayapura', 'DTSTART:20270213T000000Z\r\nDTEND:20270213T010000Z'));
  ok('a zone that does not exist is refused', (await owner.ask('POST', 'feed', { body: { items, zone: 'Bulan/Kawah' } })).status === 400);
  ok(
    'and a time that cannot be',
    (
      await Promise.all(['24:00', '9:00', 900, ''].map(x => owner.act('events', { add: [{ name: 'X', date: '2027-02-13', at: x }] })))
    ).every(r => r.status === 400),
  );
  const routine = (await read(feed)).text;
  ok(
    'a routine is there on each of its dates, with its note',
    ['0831', '1031', '1231'].every(d => routine.includes('DTSTART;VALUE=DATE:2027' + d)) &&
      routine.match(/SUMMARY:Kos/g).length === 3 &&
      routine.includes('DESCRIPTION:Transfer\\;\\nsimpan bukti'),
    routine,
  );
  ok('a change is there at the next reading', /Rahasia/.test(later) && !/Arisan/.test(later));
  ok('asking again keeps the address', (await make(owner)).data.feed === feed && (await owner.state()).feed === true);
  ok('the address opens nothing else', (await nobody.state(feed)).role === 'gone');
  await owner.act('invite', { kind: 'viewers', email: 'ikut@contoh.id' });
  const { id, token: view } = (await owner.state()).calendar.viewers[0],
    theirs = (await make(friend, view)).data.feed;
  ok('who looks gets an address of their own', theirs !== feed && /Rahasia/.test((await read(theirs)).text));
  await owner.act('remove', { kind: 'viewers', id });
  ok('it ends with the link', (await read(theirs)).status === 404 && (await read(feed)).status === 200);
  await owner.ask('DELETE', 'account');
  ok('and all end with the account', (await read(feed)).status === 404);
}
/* What friends did is told while they are in. */
{
  const owner = person(),
    friend = person();
  await owner.login('pemilik@contoh.id', 'Pemilik');
  await friend.login('teman@contoh.id', 'Teman');
  await owner.act('events', { add: [E1] });
  const told = async () => (await owner.state()).calendar.log.map(x => x.what).join(),
    team = async () => (await owner.state()).calendar.team[0],
    invite = async () => {
      await owner.act('invite', { kind: 'team', email: 'teman@contoh.id' });
      const { id, token } = await team(),
        link = 'bareng=' + token;
      return { id, link };
    };
  ok('nobody invited: nothing to tell', (await told()) === '');
  let m = await invite();
  ok('an invitation alone tells nothing', (await told()) === '');
  const join = l => friend.act('join', {}, l.link);
  let r = await join(m);
  if (r.status !== 200) r = await friend.act('join', {}, (m.link = m.link.split('=')[1]));
  ok('the friend is in', r.status === 200, String(r.status));
  await friend.act('edit', { now: { name: 'test', date: '2027-01-08' } }, m.link);
  ok('while they are in it is told', (await told()) === 'join,add', await told());
  await owner.act('remove', { kind: 'team', id: m.id });
  ok('once they are taken out it is not', (await told()) === '', await told());
  const bare = m.link.length === 22;
  m = await invite();
  if (bare) m.link = m.link.split('=')[1];
  ok('and does not come back with a new invitation', (await told()) === '', await told());
  await join(m);
  await friend.act('edit', { was: E1 }, m.link);
  await owner.act('remove', { kind: 'team', id: m.id });
  ok('what they deleted can still be brought back', (await told()) === 'cut', await told());
  await owner.act('back', { id: (await owner.state()).calendar.log[0].id });
  ok('and after that it is gone too', (await told()) === '' && (await owner.state()).calendar.events.some(e => e.name === 'Arisan'));
  m = await invite();
  if (bare) m.link = m.link.split('=')[1];
  await join(m);
  await friend.act('leave', {}, m.link);
  ok('leaving by themselves is told', (await told()) === 'left', await told());
  await owner.act('read');
  ok('until it is read', (await told()) === '', await told());
}
await rani.ask('POST', 'logout');
ok('logged out, also with the old cookie', (await nobody.ask('GET', 'state', { headers: { cookie: jar } })).data.role === 'none');
await rani.login('rani@contoh.id', 'Nama Google');
ok('logging in again keeps the name that was chosen', (await rani.state()).me.name === 'Rani');
ok('nobody can delete an account without being logged in', (await nobody.ask('DELETE', 'account')).status === 401);
await rani.act('invite', { kind: 'viewers', email: 'sari@contoh.id' });
await sari.ask('DELETE', 'account');
ok('deleting an account takes the address out of the calendars of others', !JSON.stringify(await w.accounts()).includes('sari@contoh.id'));
await rani.ask('DELETE', 'account');
for (const [table, left] of [
  ['photos', 0],
  ['links', 0],
])
  ok(`nothing is left of it in ${table}`, (await w.db.query(`select * from ${table}`)).rows.length === left);
ok('nor of the account', !JSON.stringify(await w.accounts()).includes('rani@'));

/* What Google says. Google is replaced, so this is about what is asked and what is believed. */
{
  const real = globalThis.fetch;
  const says = async (info, who) => {
    globalThis.fetch = async url =>
      String(url).includes('tokeninfo') ? Response.json(info, { status: info ? 200 : 400 }) : Response.json(who);
    try {
      return await askGoogle('kita')('pass');
    } finally {
      globalThis.fetch = real;
    }
  };
  const good = { aud: 'kita', sub: '1', expires_in: '3599' },
    who = { sub: '1', email: 'Rani@Contoh.id', email_verified: true, given_name: 'Rani' };
  ok('a real pass gives the person', JSON.stringify(await says(good, who)) === '{"sub":"1","email":"rani@contoh.id","name":"Rani"}');
  ok('a pass made for another site is refused', (await says({ ...good, aud: 'lain' }, who)) === null);
  ok('and an old one', (await says({ ...good, expires_in: '0' }, who)) === null && (await says(null, who)) === null);
  ok('and an address that Google did not check', (await says(good, { ...who, email_verified: false })) === null);
  ok('and a pass of someone else', (await says(good, { ...who, sub: '2' })) === null);
}

/* The signed letter from Google's list of accounts. */
{
  const real = globalThis.fetch,
    mine = generateKeyPairSync('rsa', { modulusLength: 2048 }),
    theirs = generateKeyPairSync('rsa', { modulusLength: 2048 }),
    code = x => Buffer.from(JSON.stringify(x)).toString('base64url'),
    letter = (who, { alg = 'RS256', kid = 'k1', by = mine } = {}) => {
      const text = `${code({ alg, kid })}.${code(who)}`;
      return `${text}.${sign('RSA-SHA256', Buffer.from(text), by.privateKey).toString('base64url')}`;
    },
    good = {
      iss: 'https://accounts.google.com',
      aud: 'kita',
      sub: '1',
      exp: Date.now() / 1000 + 600,
      email: 'Rani@Contoh.id',
      email_verified: true,
      given_name: 'Rani',
    };
  let asked = 0;
  globalThis.fetch = async () => (
    asked++,
    Response.json(
      { keys: [{ ...mine.publicKey.export({ format: 'jwk' }), kid: 'k1' }] },
      { headers: { 'cache-control': 'public, max-age=900' } },
    )
  );
  const says = (...a) => askGoogle('kita')(letter(...a));
  ok('a signed letter gives the person', JSON.stringify(await says(good)) === '{"sub":"1","email":"rani@contoh.id","name":"Rani"}');
  ok('signed by someone else it is refused', (await says(good, { by: theirs })) === null);
  ok('and with another way of signing', (await says(good, { alg: 'none' })) === null && (await says(good, { alg: 'HS256' })) === null);
  ok('and for another site', (await says({ ...good, aud: 'lain' })) === null);
  ok('and from another sender', (await says({ ...good, iss: 'https://evil.test' })) === null);
  ok('and when it is old', (await says({ ...good, exp: 1 })) === null && (await says({ ...good, exp: undefined })) === null);
  ok('and without a checked address', (await says({ ...good, email_verified: false })) === null);
  ok('and when it says nothing', (await says(null)) === null && (await askGoogle('kita')('eyJ.x.x')) === null);
  const changed = letter(good).split('.');
  changed[1] = code({ ...good, email: 'lain@contoh.id' });
  ok('and when it was changed', (await askGoogle('kita')(changed.join('.'))) === null);
  ok('the keys are asked for once', asked === 1, asked);
  ok('an unknown key is looked up, then refused', (await says(good, { kid: 'k2' })) === null && asked === 2);
  globalThis.fetch = real;
}

/* Invitations by email. */
{
  const m = newWorld(true),
    rani = person(HOME, m),
    dimas = person(HOME, m),
    nobody = person(HOME, m);
  await rani.login('rani@contoh.id', 'Rani');
  await dimas.login('dimas@contoh.id', 'Dimas');
  const send = (who, body, more) => who.ask('POST', 'mail', { body: { lang: 'id', ...body }, ...more });
  const invite = async (mail, kind = 'team', who = rani) =>
    (await who.act('invite', { kind, email: mail })).data.calendar[kind].find(x => x.email === mail);
  ok('the page knows that emails can go', (await rani.state()).mails === true && (await person().state()).mails === false);
  const a = await invite('a@contoh.id'),
    one = await send(rani, { kind: 'team', id: a.id });
  ok('sent, and written down', one.status === 200 && one.data.calendar.team[0].sent > 0 && m.mails.length === 1);
  ok('to the invited address, with their link', m.mails[0].to === 'a@contoh.id' && m.mails[0].text.includes(`${HOME}/#bareng=${a.token}`));
  const v = await invite('v@contoh.id', 'viewers');
  await send(rani, { kind: 'viewers', id: v.id, lang: 'en' });
  ok('to look: another link and language', m.mails[1].html.includes(`#lihat=${v.token}`) && /look at a 2027/.test(m.mails[1].subject));
  ok(
    'nobody sends for someone else',
    (await send(dimas, { kind: 'team', id: a.id })).status === 404 && (await send(nobody, { kind: 'team', id: a.id })).status === 401,
  );
  ok(
    'and not from another site',
    (await send(rani, { kind: 'team', id: a.id }, { headers: { origin: 'https://evil.test' } })).status === 403,
  );
  ok('nor through a link', (await send(rani, { kind: 'team', id: a.id }, { link: a.token })).status === 404);
  m.fail = true;
  ok('a failure is told', (await send(rani, { kind: 'team', id: a.id })).data.why === 'mail');
  m.fail = false;
  const many = await Promise.all([1, 2, 3, 4, 5].map(() => send(rani, { kind: 'team', id: a.id })));
  ok(
    'three a day for one address, also at once, and failures do not count',
    many.filter(r => r.status === 200).length === 2,
    many.map(r => r.status),
  );
  ok('the others are told why', many.filter(r => r.status === 429 && r.data.why === 'often').length === 3);
  const b = await invite('a@contoh.id', 'team', dimas);
  ok('someone else does not get around that', (await send(dimas, { kind: 'team', id: b.id })).status === 429);
  const sha = x => createHash('sha256').update(x).digest('hex');
  await m.db.query(`insert into mails (id, sender, receiver) select gen_random_uuid(), $1, i::text from generate_series(1, 16) i`, [
    sha('rani@contoh.id'),
  ]);
  const c = await invite('c@contoh.id');
  ok('twenty a day for one person', (await send(rani, { kind: 'team', id: c.id })).status === 429);
  await m.db.query(`update mails set at = now() - interval '25 hours'`);
  ok('a day later it goes again', (await send(rani, { kind: 'team', id: c.id })).status === 200);
  ok('and the old ones are gone', (await m.db.query('select * from mails')).rows.length === 1);
  await m.db.query(`insert into mails (id, sender, receiver) select gen_random_uuid(), i::text, i::text from generate_series(1, 89) i`);
  ok('and one limit for everyone', (await send(rani, { kind: 'team', id: c.id })).status === 429);
  /* A bug: with or without an account, and never so many that invitations have no room. */
  await m.db.query('delete from mails');
  const bug = (who, body, more) => who.ask('POST', 'bug', { body: { text: 'Tidak jalan', ...body }, ...more }),
    stranger = person(HOME, m),
    before = m.mails.length;
  ok(
    'a bug without words is refused',
    (await bug(rani, { text: ' \n ' })).status === 400 && (await bug(rani, { text: 'x'.repeat(2001) })).status === 400,
  );
  ok('and one from another site', (await bug(rani, {}, { headers: { origin: 'https://evil.test' } })).status === 403);
  ok('the server without email says no', (await person().ask('POST', 'bug', { body: { text: 'x' } })).status === 404);
  ok('a bug without an account goes', (await bug(stranger, { to: 'x@evil.test', screen: 'evil\nBcc: x' })).status === 200);
  const note = m.mails.at(-1);
  ok(
    'to the maker whatever is sent along',
    note.to === 'abdulhadiy8@gmail.com' && !note.reply_to && !/evil|Bcc/.test(JSON.stringify(note)),
  );
  const bugs = await Promise.all(Array.from({ length: 7 }, () => bug(rani)));
  ok(
    'five a day for one person, also at once',
    bugs.filter(r => r.status === 200).length === 5 && bugs.every(r => [200, 429].includes(r.status)),
  );
  const strangers = await Promise.all(Array.from({ length: 12 }, () => bug(person(HOME, m))));
  ok('ten a day from people without an account', strangers.filter(r => r.status === 200).length === 9, m.mails.length - before);
  await m.db.query(`update mails set receiver = $1`, [sha('bug')]);
  await m.db.query(`insert into mails (id, sender, receiver) select gen_random_uuid(), i::text, $1 from generate_series(1, 5) i`, [
    sha('bug'),
  ]);
  ok('and twenty in all, so invitations keep their room', (await bug(dimas)).status === 429);
  ok('no address in that table', !JSON.stringify((await m.db.query('select * from mails')).rows).includes('@'));
  await m.db.query('delete from mails');
  await m.change('rani@contoh.id', d => void (d.team[1].until = 1));
  ok('an invitation that ended is not sent', (await send(rani, { kind: 'team', id: c.id })).status === 409);
  await rani.ask('POST', 'name', { body: { name: 'evil.com/x <b>hai' } });
  await send(rani, { kind: 'team', id: a.id });
  const last = m.mails.at(-1);
  ok(
    'a name is no link and no HTML there',
    !/evil\.com/.test(last.subject + last.text + last.html) && !/<b>/.test(last.html),
    last.subject,
  );
  const plain = person(),
    old =
      (await plain.login('surat@contoh.id', 'Surat')) &&
      (await plain.act('invite', { kind: 'team', email: 'x@contoh.id' })).data.calendar.team[0];
  ok('without a sender there is no such thing', (await send(plain, { kind: 'team', id: old.id })).status === 404);
}

/* What goes to Resend. */
{
  const real = globalThis.fetch,
    quiet = console.error,
    said = [];
  let sent;
  console.error = (...a) => said.push(a.join(' '));
  globalThis.fetch = async (to, o) => ((sent = { to, ...o }), new Response('{}'));
  const text = invitation({
    name: 'Rani',
    to: 'd@contoh.id',
    kind: 'team',
    link: HOME + '/#bareng=x',
    site: HOME,
    until: Date.now(),
    lang: 'id',
  });
  ok('taken', (await resend('kunci')({ to: 'd@contoh.id', id: 'satu', ...text })) === true);
  const body = JSON.parse(sent.body);
  ok(
    'only what an email needs',
    sent.to === 'https://api.resend.com/emails' &&
      sent.headers.authorization === 'Bearer kunci' &&
      sent.headers['idempotency-key'] === 'satu' &&
      Object.keys(body).sort().join() === 'from,html,subject,text,to',
  );
  globalThis.fetch = async () => new Response('{}', { status: 422 });
  const no = await resend('kunci')({ to: 'd@contoh.id', id: 'dua', ...text });
  globalThis.fetch = async () => Promise.reject(new Error('down'));
  const down = await resend('kunci')({ to: 'd@contoh.id', id: 'tiga', ...text });
  globalThis.fetch = real;
  console.error = quiet;
  ok(
    'refused or down: false, and no address in the log',
    no === false && down === false && said.length === 2 && !said.join().includes('@'),
  );
}

/* A database that does not answer. */
{
  const quiet = console.error;
  console.error = () => {};
  const broken = makeHandler({ db: { transaction: () => Promise.reject(new Error('secret-host down')) }, google: googleSays });
  const r = await broken(new Request(HOME + '/api/state'));
  console.error = quiet;
  ok('says only that it is broken', r.status === 500 && (await r.text()) === '{"why":"broken"}');
}
await finish();
