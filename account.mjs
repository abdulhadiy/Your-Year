/* Accounts, calendars and sharing: every right is checked here, at every request. The page only shows what this lets through.
   handle() takes a web Request and gives a Response, so the same code runs on Vercel (api/index.mjs), on this computer (server.mjs) and in the tests. */
import { createHash, createPublicKey, randomBytes, randomUUID, verify } from 'node:crypto';
import { prepare } from './db.mjs';
import { bugReport, invitation } from './mail.mjs';

/* Public by nature: the page has the same one. */
export const GOOGLE_CLIENT_ID = '666931964448-b1u9q6jdb5jf4acr66mo52ea6t32cdpj.apps.googleusercontent.com';

const DAY = 864e5,
  SESSION = 90 * DAY,
  INVITE = 7 * DAY;
const MAX = { team: 10, log: 50, asks: 20, events: 1000, photos: 4, json: 800_000, photo: 4_000_000 };
/* Invitations by email in one day: from one person, to one address, and from everyone, which is just below what Resend sends for free. */
const MAILS = { from: 20, to: 3, all: 90 };
/* Reports of a bug in one day: from one person, from everyone who is not logged in, and in all, so that invitations keep their room. */
const BUGS = { from: 5, out: 10, all: 20 };
const LISTS = ['team', 'viewers', 'asks'];

export const SCHEMA = [
  `create table if not exists accounts (id uuid primary key, sub text unique not null, email text not null, name text not null, doc jsonb not null, here jsonb not null default '{}', rev bigint not null default 1)`,
  `create index if not exists accounts_email on accounts (email)`,
  `create table if not exists sessions (hash text primary key, account uuid not null references accounts on delete cascade, until timestamptz not null)`,
  `create table if not exists links (token text primary key, account uuid not null references accounts on delete cascade)`,
  `create table if not exists photos (id uuid primary key, account uuid not null references accounts on delete cascade, data bytea not null, made timestamptz not null default now())`,
  `create table if not exists mails (id uuid primary key, sender text not null, receiver text not null, at timestamptz not null default now())`,
  /* A calendar app that follows a calendar: whose, for whom, and through which link that person got in. */
  `create table if not exists feeds (token text primary key, account uuid not null references accounts on delete cascade, person uuid not null references accounts on delete cascade, via text, items jsonb not null, unique (account, person))`,
  /* Where that calendar is read, because an event has the time on the clock there. */
  `alter table feeds add column if not exists zone text`,
  /* How often logging in went wrong, by day and reason. Nothing about who it was. */
  `create table if not exists slips (day date not null, why text not null, count int not null, primary key (day, why))`,
];
const SLIPS = ['blocked', 'script', 'google', 'busy', 'broken', 'other'];
const blank = () => ({ events: [], team: [], viewers: [], asks: [], log: [], photos: {} });

const token = () => randomBytes(16).toString('base64url');
const hash = text => createHash('sha256').update(text).digest('hex');
const alive = link => (link && link.until > Date.now() ? link : null);
const open = m => m.joined || alive(m);
/* An event is on one date, or on every date from date to to. */
/* at: the time it starts. */
/* repeat: every week or every month from that date to the end of the year. note: a text of its own. Both are part of what an event is, so a change of them is a change. */
const keyOf = e =>
  e.date +
  (e.to ? '/' + e.to : '') +
  e.name +
  (e.at ? '\n@' + e.at : '') +
  (e.repeat ? '\n' + e.repeat : '') +
  (e.note ? '\n\n' + e.note : '');
const plainEvent = ({ name, date, to, at, repeat, note }) => ({
  name,
  date,
  ...(to && { to }),
  ...(at && { at }),
  ...(repeat && { repeat }),
  ...(note && { note }),
});
const datesOf = e => {
  if (!e.repeat) return [e.date];
  const all = [];
  for (let at = Date.parse(e.date); new Date(at).getUTCFullYear() === 2027; at += (e.repeat === 'week' ? 7 : 1) * 864e5) {
    const date = new Date(at).toISOString().slice(0, 10);
    if (e.repeat === 'week' || date.slice(8) === e.date.slice(8)) all.push(date);
  }
  return all;
};
const byDate = (a, b) => a.date.localeCompare(b.date) || (a.at ?? '').localeCompare(b.at ?? '');
const isTime = t => t === undefined || (typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t));
const masked = mail => mail[0] + '•••' + mail.slice(mail.indexOf('@'));
const isUuid = x => typeof x === 'string' && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(x);
const isMail = x => typeof x === 'string' && x.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
/* At most 28 long, or 500 for a note, and never in the middle of a character such as an emoji. The page has the same rule. */
const fit = (text, most = 28) => {
  let out = '';
  for (const c of String(text).trim()) {
    if (out.length + c.length > most) break;
    out += c;
  }
  return out.trim();
};
const isDate = d => typeof d === 'string' && /^2027-\d\d-\d\d$/.test(d) && new Date(d + 'T00:00:00Z').toJSON()?.slice(0, 10) === d;
const eventOf = e => {
  const name = typeof e?.name === 'string' ? fit(e.name) : '';
  if (!name || !isDate(e.date)) return null;
  if ((e.note !== undefined && typeof e.note !== 'string') || ![undefined, 'week', 'month'].includes(e.repeat)) return null;
  if (!isTime(e.at)) return null;
  const { at } = e,
    note = fit(e.note ?? '', 500);
  if (e.to === undefined || e.to === e.date) return plainEvent({ name, date: e.date, at, repeat: e.repeat, note });
  return isDate(e.to) && e.to > e.date && !e.repeat ? plainEvent({ name, date: e.date, to: e.to, at, note }) : null;
};

/* What went wrong, in one word that the page turns into a sentence. */
class No extends Error {
  constructor(status, why) {
    super(why);
    this.status = status;
  }
}
const no = (status, why) => {
  throw new No(status, why);
};

/* Google that does not answer, or not in time, is something else than Google that says no. */
async function fromGoogle(address, options) {
  const r = await fetch(address, { ...options, signal: AbortSignal.timeout(6000) }).catch(error => {
    console.error('Google did not answer:', error.message);
    no(502, 'busy');
  });
  if (r.status >= 500 || r.status === 429) {
    console.error('Google answered', r.status);
    no(502, 'busy');
  }
  return r;
}
/* Google's list of accounts gives a signed letter (a JWT), its window a pass that Google has to be asked about. */
let keys = { until: 0, list: [] };
async function googleKey(kid) {
  if (keys.until < Date.now() || !keys.list.some(k => k.kid === kid)) {
    const r = await fromGoogle('https://www.googleapis.com/oauth2/v3/certs');
    if (!r.ok) no(502, 'busy');
    const age = +(/max-age=(\d+)/.exec(r.headers.get('cache-control'))?.[1] ?? 0);
    keys = { until: Date.now() + age * 1000, list: (await r.json()).keys };
  }
  return keys.list.find(k => k.kid === kid);
}
async function readLetter(client, letter) {
  const [head, body, sign] = letter.split('.'),
    open = part => JSON.parse(Buffer.from(part, 'base64url'));
  let about, who;
  try {
    about = open(head);
    who = open(body);
  } catch {
    return null;
  }
  if (about?.alg !== 'RS256' || who?.aud !== client || !(who.exp * 1000 > Date.now())) return null;
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(who.iss)) return null;
  const jwk = await googleKey(about.kid);
  return jwk &&
    verify('RSA-SHA256', Buffer.from(`${head}.${body}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(sign, 'base64url'))
    ? who
    : null;
}
const personOf = who =>
  who?.sub && who.email && String(who.email_verified) === 'true'
    ? { sub: who.sub, email: who.email.toLowerCase(), name: who.given_name || who.name || '' }
    : null;

/* Google itself says whose pass this is, and that it was made for this page and not for another. */
export const askGoogle = client => async pass => {
  if (/^eyJ[\w-]*\.[\w-]+\.[\w-]+$/.test(pass)) return personOf(await readLetter(client, pass));
  const info = await fromGoogle('https://oauth2.googleapis.com/tokeninfo', {
    method: 'POST',
    body: new URLSearchParams({ access_token: pass }),
  });
  const about = info.ok ? await info.json() : {};
  if (about.aud !== client || !(about.expires_in > 0)) return null;
  const r = await fromGoogle('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${pass}` } });
  if (!r.ok) return null;
  const who = await r.json();
  return who.sub === about.sub ? personOf(who) : null;
};

const accountBy = async (q, id, lock) => (await q(`select * from accounts where id = $1${lock ? ' for update' : ''}`, [id])).rows[0];

async function sessionOf(q, request) {
  const pass = cookieOf(request);
  if (!pass) return null;
  return (
    (
      await q(`select a.id, a.email, a.name from sessions s join accounts a on a.id = s.account where s.hash = $1 and s.until > now()`, [
        hash(pass),
      ])
    ).rows[0] ?? null
  );
}
const secure = request => new URL(request.url).protocol === 'https:';
const cookieName = request => (secure(request) ? '__Host-yoryer' : 'yoryer');
const cookieOf = request =>
  request.headers
    .get('cookie')
    ?.split(/;\s*/)
    .find(c => c.startsWith(cookieName(request) + '='))
    ?.split('=')[1];
const cookie = (request, value, age) =>
  `${cookieName(request)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure(request) ? '; Secure' : ''}`;

/* What someone is to a calendar: its owner, a friend who edits, someone who looks, or nobody yet, with an invitation for another address. */
function roleIn(a, link, me) {
  if (!link) return { is: 'owner' };
  for (const kind of ['team', 'viewers']) {
    const m = a.doc[kind].find(m => m.token === link && open(m));
    if (m) return { is: me?.email !== m.email ? 'out' : kind === 'team' ? 'edit' : 'view', m, kind };
  }
  return null;
}
/* What a calendar app reads (RFC 5545). The events are always those of now. The holidays and long breaks are worked out by the page, which sends them again when they change. */
const FEED = /^202[678]-\d\d-\d\d$/;
const feedItem = x =>
  Array.isArray(x) &&
  /^(holiday|joint|break)-[\w-]{1,60}$/.test(x[0]) &&
  FEED.test(x[1]) &&
  FEED.test(x[2]) &&
  !isNaN(Date.parse(x[1])) &&
  !isNaN(Date.parse(x[2])) &&
  x[1] <= x[2] &&
  typeof x[3] === 'string' &&
  x[3].length <= 200 &&
  (x[4] === undefined || (typeof x[4] === 'string' && x[4].length <= 2000));
/* A time on the clock in a time zone, as the moment it is. Twice, because the clock may have changed in between. */
function momentOf(clock, zone) {
  const wall = Date.parse(clock + ':00Z'),
    ahead = at => Date.parse(new Date(at).toLocaleString('sv-SE', { timeZone: zone }).replace(' ', 'T') + 'Z') - at;
  return new Date(wall - ahead(wall - ahead(wall))).toISOString().replace(/[-:]|\.\d+/g, '');
}
const isZone = zone => {
  try {
    return typeof zone === 'string' && zone.length <= 64 && !!new Intl.DateTimeFormat('en', { timeZone: zone });
  } catch {
    return false;
  }
};
/* The first and the last minute of an event on one of its dates: an hour, or up to the end of the last of several dates. The page has the same rule. */
function minutesOf(e, date) {
  const start = Date.parse(`${date}T${e.at}:00Z`);
  return [start, e.to ? Date.parse(e.to) + DAY : start + 36e5].map(t => new Date(t).toISOString().slice(0, 16));
}
function feedFile(events, items, zone) {
  const plain = date => date.replaceAll('-', ''),
    next = date => plain(new Date(Date.parse(date) + DAY).toISOString().slice(0, 10)),
    clean = s =>
      s
        .replace(/[\\;,]/g, '\\$&')
        .replace(/\s*\n\s*/g, '\\n')
        .replace(/\s+/g, ' '),
    stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  /* Lines are limited to 75 bytes; longer ones continue on a line that starts with a space. */
  const fold = line => {
    let out = '',
      size = 0;
    for (const c of line) {
      const n = Buffer.byteLength(c);
      if (size + n > 73) {
        out += '\r\n ';
        size = 1;
      }
      out += c;
      size += n;
    }
    return out;
  };
  /* An event that comes back is written on each of its dates. By id, because another one can have the same name on one of them. */
  const own = new Map(
    events.flatMap(e =>
      datesOf(e).map(date => {
        const id = 'date-' + date + (e.to ? '-' + e.to : '') + '-' + [...e.name].map(c => c.codePointAt(0).toString(16)).join('');
        return [id, [id, date, e.to ?? date, e.name, e.note, e.at && minutesOf(e, date).map(t => momentOf(t, zone))]];
      }),
    ),
  );
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//yoryer//27//ID',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:yoryer 27',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
    ...[...own.values(), ...items].flatMap(([id, from, to, name, about, time]) => [
      'BEGIN:VEVENT',
      `UID:${id}@your-year`,
      `DTSTAMP:${stamp}`,
      ...(time ? [`DTSTART:${time[0]}`, `DTEND:${time[1]}`] : [`DTSTART;VALUE=DATE:${plain(from)}`, `DTEND;VALUE=DATE:${next(to)}`]),
      `SUMMARY:${clean(name)}`,
      ...(about ? [`DESCRIPTION:${clean(about)}`] : []),
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
async function placeOf(q, link, me, lock) {
  if (!link) return me ? { a: await accountBy(q, me.id, lock), role: { is: 'owner' } } : null;
  const found = (await q(`select account from links where token = $1`, [link])).rows[0],
    a = found && (await accountBy(q, found.account, lock)),
    role = a && roleIn(a, link, me);
  return role ? { a, role } : null;
}
async function keep(q, a) {
  /* There used to be a link for anyone. It opens nothing any more. */
  delete a.doc.view;
  a.doc.log = a.doc.log.slice(-MAX.log);
  await q(`update accounts set doc = $2, rev = rev + 1 where id = $1`, [a.id, JSON.stringify(a.doc)]);
  const now = [...a.doc.team, ...a.doc.viewers].map(l => l.token);
  await q(`delete from links where account = $1 and not (token = any($2::text[]))`, [a.id, now]);
  for (const t of now) await q(`insert into links (token, account) values ($1, $2) on conflict do nothing`, [t, a.id]);
}

/* What friends did, as long as they are in. Of somebody who is out only two things stay: what they deleted, so it can still be brought back, and that they left, until that is read. */
const told = doc =>
  doc.log.filter(
    x =>
      doc.team.some(m => (x.by ? x.by === m.id : m.joined && m.name === x.who)) ||
      (x.what === 'cut' && !x.back) ||
      (x.what === 'left' && !x.seen),
  );
/* What someone may see of a calendar. Addresses of others and what they changed stay with those who edit it. */
async function seen(q, a, role, me) {
  const mails = [...new Set(LISTS.flatMap(k => a.doc[k].map(m => m.email)))],
    names = new Map((await q(`select email, name from accounts where email = any($1::text[])`, [mails])).rows.map(r => [r.email, r.name])),
    named = m => ({ ...m, name: names.get(m.email) ?? m.name }),
    { events, photos } = a.doc,
    log = told(a.doc),
    here = Object.fromEntries(Object.entries(a.here).map(([tag, at]) => [tag, Date.now() - at]));
  if (role.is === 'out') return { name: a.name, [role.kind]: [{ ...role.m, name: '', email: masked(role.m.email) }] };
  if (role.is === 'owner') return { ...a.doc, log, name: a.name, here, ...Object.fromEntries(LISTS.map(k => [k, a.doc[k].map(named)])) };
  const team = a.doc.team
    .map(named)
    .flatMap(m => (m.email === me?.email ? [m] : m.joined ? [{ id: m.id, name: m.name, joined: m.joined }] : []));
  if (role.is === 'edit') return { name: a.name, events, photos, log, team, here };
  return {
    name: a.name,
    events,
    photos,
    here,
    team,
    viewers: [named(role.m)],
    asks: a.doc.asks.filter(x => x.email === me?.email),
  };
}
/* The account of whoever is logged in, and the calendar behind the link. The page reads both under one roof. */
async function stateFor(q, link, me) {
  const place = await placeOf(q, link, me);
  if (me && !place?.a && !link) me = null;
  const feed = !!(me && place) && !!(await q(`select 1 from feeds where account = $1 and person = $2`, [place.a.id, me.id])).rows.length;
  return {
    me: me && { email: me.email, name: me.name },
    owner: !!place && place.a.id === me?.id,
    feed,
    role: place?.role.is ?? (link ? 'gone' : 'none'),
    calendar: place && (await seen(q, place.a, place.role, me)),
    rev: place ? `${place.a.rev}.${hash(JSON.stringify([place.a.here, place.role.is, me?.email, me?.name, feed])).slice(0, 12)}` : '',
  };
}

const note = (a, me, m, what, event, was) =>
  a.doc.log.push({ id: randomUUID(), at: Date.now(), who: me.name, by: m.id, what, ...(event && { event }), ...(was && { was }) });
const personIn = (a, list, id) => a.doc[list]?.find(m => m.id === id) ?? no(404, 'gone');
const kindOf = x => (x === 'viewers' ? 'viewers' : 'team');

/* Everything that can be done to a calendar, and who may do it. a is locked, and kept afterwards. */
const DO = {
  /* The own browser sends what was added and deleted there since the last time, also after being offline. */
  events: {
    may: ['owner'],
    do({ a, body }) {
      const cut = new Set(
          []
            .concat(body.cut ?? [])
            .filter(Boolean)
            .map(keyOf),
        ),
        left = a.doc.events.filter(e => !cut.has(keyOf(e))),
        there = new Set(left.map(keyOf));
      for (const raw of [].concat(body.add ?? [])) {
        const e = eventOf(raw);
        if (!e) no(400, 'wrong');
        if (there.has(keyOf(e))) continue;
        there.add(keyOf(e));
        const by = a.doc.team.some(m => 'm:' + m.id === raw.by) || a.doc.events.some(x => x.by && x.by === raw.by);
        left.push({ ...e, ...(typeof raw.from === 'string' && raw.from && { from: fit(raw.from) }), ...(by && { by: raw.by }) });
      }
      if (left.length > MAX.events) no(400, 'many');
      a.doc.events = left.sort(byDate);
    },
  },
  /* One event, by a friend: was is the event as they saw it, now as it should be. */
  edit: {
    may: ['edit'],
    do({ a, body, role, me }) {
      const all = a.doc.events,
        old = body.was && all.find(e => keyOf(e) === keyOf(body.was)),
        now = body.now && eventOf(body.now);
      if (body.was && !old) no(409, 'stale');
      if (body.now ? !now : !old) no(400, 'wrong');
      if (now && all.some(e => e !== old && e.date === now.date && e.name === now.name)) no(409, 'double');
      const plain = old && plainEvent(old);
      if (!now) {
        a.doc.events = all.filter(e => e !== old);
        note(a, me, role.m, 'cut', { ...old });
      } else if (old) {
        if (keyOf(old) === keyOf(now)) return;
        for (const k of ['to', 'at', 'repeat', 'note']) delete old[k];
        Object.assign(old, now);
        note(a, me, role.m, 'edit', now, plain);
      } else {
        if (all.length >= MAX.events) no(400, 'many');
        all.push({ ...now, from: me.name, by: 'm:' + role.m.id });
        note(a, me, role.m, 'add', now);
      }
      a.doc.events.sort(byDate);
    },
  },
  back: {
    may: ['owner', 'edit'],
    do({ a, body }) {
      const x = a.doc.log.find(x => x.id === body.id && x.what === 'cut') ?? no(404, 'gone');
      x.back = true;
      if (!a.doc.events.some(e => keyOf(e) === keyOf(x.event))) a.doc.events = [...a.doc.events, x.event].sort(byDate);
    },
  },
  read: {
    may: ['owner'],
    do({ a }) {
      for (const x of a.doc.log) x.seen = true;
    },
  },
  invite: {
    may: ['owner'],
    do({ a, body, me }) {
      const list = a.doc[kindOf(body.kind)],
        email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!isMail(email) || email === me.email) no(400, 'wrong');
      if (list.some(m => m.email === email)) no(409, 'double');
      if (list.length >= MAX.team) no(409, 'full');
      list.push({ id: randomUUID(), email, name: '', token: token(), until: Date.now() + INVITE, joined: null });
      if (list === a.doc.team) a.doc.asks = a.doc.asks.filter(x => x.email !== email);
    },
  },
  extend: {
    may: ['owner'],
    do({ a, body }) {
      const m = personIn(a, kindOf(body.kind), body.id);
      m.until = Date.now() + INVITE;
    },
  },
  remove: {
    may: ['owner'],
    do({ a, body }) {
      const kind = kindOf(body.kind),
        m = personIn(a, kind, body.id);
      a.doc[kind] = a.doc[kind].filter(x => x !== m);
    },
  },
  answer: {
    may: ['owner'],
    do({ a, body }) {
      const x = personIn(a, 'asks', body.id);
      if (!body.yes) {
        x.no = true;
        return;
      }
      if (a.doc.team.filter(m => m.email !== x.email).length >= MAX.team) no(409, 'full');
      a.doc.asks = a.doc.asks.filter(y => y !== x);
      a.doc.team = [
        ...a.doc.team.filter(m => m.email !== x.email),
        { id: randomUUID(), email: x.email, name: x.name, token: token(), until: Date.now() + INVITE, joined: Date.now() },
      ];
    },
  },
  /* An invitation is accepted by opening it while logged in with the invited address. */
  join: {
    may: ['edit', 'view'],
    do({ a, role, me }) {
      if (!role.m || role.m.joined) return;
      role.m.joined = Date.now();
      role.m.name = me.name;
      if (role.kind === 'team') note(a, me, role.m, 'join');
    },
  },
  leave: {
    may: ['edit'],
    do({ a, role, me }) {
      note(a, me, role.m, 'left');
      a.doc.team = a.doc.team.filter(m => m !== role.m);
    },
  },
  ask: {
    may: ['view'],
    do({ a, me }) {
      if (a.doc.team.some(m => m.email === me.email && open(m))) no(409, 'double');
      if (a.doc.asks.some(x => x.email === me.email)) return;
      if (a.doc.asks.length >= MAX.asks) no(409, 'full');
      a.doc.asks.push({ id: randomUUID(), email: me.email, name: me.name, at: Date.now() });
    },
  },
  unask: {
    may: ['view'],
    do({ a, me }) {
      /* A no stays, so nobody can ask again by taking it back. */
      a.doc.asks = a.doc.asks.filter(x => x.email !== me?.email || x.no);
    },
  },
  /* The photos of one month: was is what the page knew, list what it should be. A photo somebody else added meanwhile stays. */
  photos: {
    may: ['owner', 'edit'],
    async do({ q, a, body }) {
      const { month, list } = body,
        was = new Set([].concat(body.was ?? []));
      if (!Number.isInteger(month) || month < 0 || month > 11 || !Array.isArray(list) || list.length > MAX.photos) no(400, 'wrong');
      const size = n => Number.isInteger(n) && n > 0 && n < 50_000,
        at = n => (Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 50),
        now = list.map(p =>
          isUuid(p?.id) && size(p.w) && size(p.h)
            ? { id: p.id, w: p.w, h: p.h, pos: { x: at(p.pos?.x), y: at(p.pos?.y) } }
            : no(400, 'wrong'),
        );
      const ids = now.map(p => p.id),
        kept = (await q(`select id from photos where account = $1 and id = any($2::uuid[])`, [a.id, ids])).rows;
      if (kept.length !== new Set(ids).size || kept.length !== ids.length) no(409, 'photo');
      const others = (a.doc.photos[month] ?? []).filter(p => !was.has(p.id) && !ids.includes(p.id));
      a.doc.photos[month] = [...now, ...others].slice(0, MAX.photos);
      const used = Object.values(a.doc.photos).flatMap(l => l.map(p => p.id));
      /* A photo that was just sent waits an hour for its month. */
      await q(
        `delete from photos where account = $1 and not (id = any($2::uuid[])) and (id = any($3::uuid[]) or made < now() - interval '1 hour')`,
        [a.id, used, [...was].filter(isUuid)],
      );
    },
  },
};

async function readJson(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) no(415, 'wrong');
  const text = await request.text();
  if (text.length > MAX.json) no(413, 'wrong');
  try {
    const body = JSON.parse(text);
    if (body && typeof body === 'object') return body;
  } catch {
    /* Said below. */
  }
  return no(400, 'wrong');
}

/* db: query(sql, values) and transaction(run). google: a pass to a person, or null. mail: sends an email and says whether it went; without it the page gives a link to send. */
export function makeHandler({ db, google, mail }) {
  let ready;
  const tables = () =>
    (ready ??= prepare(db).catch(error => {
      ready = undefined;
      throw error;
    }));
  const json = (body, status = 200, headers = {}) =>
    new Response(JSON.stringify(body.role ? { ...body, mails: !!mail } : body), {
      status,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
    });

  const routes = {
    async 'POST login'(request, link) {
      const { pass } = await readJson(request);
      if (typeof pass !== 'string' || pass.length > 4096) no(400, 'wrong');
      const who = (await google(pass)) ?? no(401, 'google');
      return db.transaction(async q => {
        const name = fit(who.name || who.email.split('@')[0]) || 'Teman',
          { rows } = await q(
            `insert into accounts (id, sub, email, name, doc) values ($1, $2, $3, $4, $5)
             on conflict (sub) do update set email = excluded.email returning id, email, name, (xmax = 0) as fresh`,
            [randomUUID(), who.sub, who.email, name, JSON.stringify(blank())],
          ),
          me = rows[0],
          pass = randomBytes(32).toString('base64url');
        await q(`delete from sessions where until < now()`);
        await q(`insert into sessions (hash, account, until) values ($1, $2, $3)`, [hash(pass), me.id, new Date(Date.now() + SESSION)]);
        return json({ ...(await stateFor(q, link, me)), fresh: me.fresh }, 200, { 'set-cookie': cookie(request, pass, SESSION / 1000) });
      });
    },
    async 'POST slip'(request) {
      const { why } = await readJson(request);
      if (!SLIPS.includes(why)) no(400, 'wrong');
      await db.query(
        `insert into slips (day, why, count) values (current_date, $1, 1) on conflict (day, why) do update set count = slips.count + 1`,
        [why],
      );
      await db.query(`delete from slips where day < current_date - 90`);
      return json({});
    },
    async 'POST logout'(request) {
      const pass = cookieOf(request);
      if (pass) await db.query(`delete from sessions where hash = $1`, [hash(pass)]);
      return json({}, 200, { 'set-cookie': cookie(request, '', 0) });
    },
    async 'GET state'(request, link, url) {
      const q = db.query,
        state = await stateFor(q, link, await sessionOf(q, request));
      return url.searchParams.get('rev') === state.rev && state.rev
        ? new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
        : json(state);
    },
    async 'POST do'(request, link) {
      const body = await readJson(request),
        act = Object.hasOwn(DO, body.what) ? DO[body.what] : no(400, 'wrong');
      return db.transaction(async q => {
        const me = await sessionOf(q, request),
          place = await placeOf(q, link, me, true);
        if (!place) no(me || link ? 410 : 401, me || link ? 'gone' : 'login');
        if (!act.may.includes(place.role.is)) no(me ? 403 : 401, me ? 'refused' : 'login');
        await act.do({ q, body, me, ...place });
        await keep(q, place.a);
        return json(await stateFor(q, link, me));
      });
    },
    /* An address for a calendar app, one for each person and calendar. It opens without logging in, because such an app cannot. */
    async 'POST feed'(request, link) {
      const { items, zone } = await readJson(request);
      if (!Array.isArray(items) || items.length > 200 || !items.every(feedItem) || (zone !== undefined && !isZone(zone))) no(400, 'wrong');
      return db.transaction(async q => {
        const me = (await sessionOf(q, request)) ?? no(401, 'login'),
          place = (await placeOf(q, link, me)) ?? no(410, 'gone');
        if (place.role.is === 'out') no(403, 'refused');
        const { rows } = await q(
          `insert into feeds (token, account, person, via, items, zone) values ($1, $2, $3, $4, $5, $6)
           on conflict (account, person) do update set via = excluded.via, items = excluded.items, zone = excluded.zone returning token`,
          [token(), place.a.id, me.id, link, JSON.stringify(items), zone ?? null],
        );
        return json({ feed: rows[0].token });
      });
    },
    /* Ends as soon as that person may no longer see the calendar. */
    async 'GET kalender.ics'(request, link) {
      const q = db.query,
        feed = (await q(`select * from feeds where token = $1`, [link])).rows[0] ?? no(404, 'gone'),
        a = await accountBy(q, feed.account),
        role = feed.via ? roleIn(a, feed.via, await accountBy(q, feed.person)) : a.id === feed.person && { is: 'owner' };
      if (!role || role.is === 'out') no(404, 'gone');
      return new Response(feedFile(a.doc.events, feed.items, feed.zone ?? 'Asia/Jakarta'), {
        headers: {
          'content-type': 'text/calendar; charset=utf-8',
          'content-disposition': 'inline; filename="yoryer-27.ics"',
          'cache-control': 'private, no-store',
          'x-content-type-options': 'nosniff',
        },
      });
    },
    /* Sends an invitation by email. It is counted before it goes, so many at once cannot pass the limits. */
    async 'POST mail'(request, link, url) {
      if (!mail || link) no(404, 'gone');
      const body = await readJson(request),
        kind = kindOf(body.kind),
        id = randomUUID();
      const letter = await db.transaction(async q => {
        const me = (await sessionOf(q, request)) ?? no(401, 'login'),
          m = personIn(await accountBy(q, me.id), kind, body.id);
        if (m.joined || !alive(m)) no(409, 'gone');
        await q(`select pg_advisory_xact_lock(28)`);
        await q(`delete from mails where at < now() - interval '1 day'`);
        const sender = hash(me.email),
          receiver = hash(m.email),
          { rows } = await q(
            `select count(*)::int as all, count(*) filter (where sender = $1)::int as from, count(*) filter (where receiver = $2)::int as to from mails`,
            [sender, receiver],
          );
        if (rows[0].all >= MAILS.all || rows[0].from >= MAILS.from || rows[0].to >= MAILS.to) no(429, 'often');
        await q(`insert into mails (id, sender, receiver) values ($1, $2, $3)`, [id, sender, receiver]);
        const to = `${url.origin}/#${kind === 'team' ? 'bareng' : 'lihat'}=${m.token}`;
        return {
          to: m.email,
          ...invitation({ name: me.name, to: m.email, kind, link: to, site: url.origin, until: m.until, lang: body.lang }),
        };
      });
      if (!(await mail({ id, ...letter }))) {
        await db.query(`delete from mails where id = $1`, [id]);
        no(502, 'mail');
      }
      return db.transaction(async q => {
        const me = (await sessionOf(q, request)) ?? no(401, 'login'),
          a = await accountBy(q, me.id, true),
          m = a.doc[kind].find(m => m.id === body.id);
        if (m) {
          m.sent = Date.now();
          await keep(q, a);
        }
        return json(await stateFor(q, '', me));
      });
    },
    /* A bug, sent to the maker. Also without an account, because logging in can be what is broken. Nothing of it is kept here but the count. */
    async 'POST bug'(request) {
      if (!mail) no(404, 'gone');
      const body = await readJson(request),
        text = typeof body.text === 'string' ? body.text.replace(/[^\P{C}\n\t]/gu, '').trim() : '';
      if (!text || text.length > 2000) no(400, 'wrong');
      const id = randomUUID(),
        me = await db.transaction(async q => {
          const me = await sessionOf(q, request);
          await q(`select pg_advisory_xact_lock(28)`);
          await q(`delete from mails where at < now() - interval '1 day'`);
          const sender = hash('bug ' + (me?.email ?? '')),
            receiver = hash('bug'),
            { rows } = await q(
              `select count(*)::int as sent, count(*) filter (where receiver = $2)::int as all, count(*) filter (where sender = $1)::int as from from mails`,
              [sender, receiver],
            );
          if (rows[0].sent >= MAILS.all || rows[0].all >= BUGS.all || rows[0].from >= (me ? BUGS.from : BUGS.out)) no(429, 'often');
          await q(`insert into mails (id, sender, receiver) values ($1, $2, $3)`, [id, sender, receiver]);
          return me;
        });
      const letter = bugReport({
        text,
        me,
        screen: /^\d{1,5}x\d{1,5}$/.test(body.screen) ? body.screen : 'tidak diketahui',
        view: body.view === 'month' ? 'bulan' : 'tahun',
        lang: body.lang === 'en' ? 'Inggris' : 'Indonesia',
        browser: (request.headers.get('user-agent') ?? 'tidak diketahui').slice(0, 300),
      });
      if (!(await mail({ id, ...letter }))) {
        await db.query(`delete from mails where id = $1`, [id]);
        no(502, 'mail');
      }
      return json({ sent: true });
    },
    async 'POST name'(request, link) {
      const name = fit((await readJson(request)).name ?? '');
      if (!name) no(400, 'wrong');
      const q = db.query,
        me = (await sessionOf(q, request)) ?? no(401, 'login');
      await q(`update accounts set name = $2, rev = rev + 1 where id = $1`, [me.id, name]);
      /* Friends see the new name too. */
      await q(
        `update accounts set rev = rev + 1 where doc->'team' @> $1::jsonb or doc->'viewers' @> $1::jsonb or doc->'asks' @> $1::jsonb`,
        [JSON.stringify([{ email: me.email }])],
      );
      return json(await stateFor(q, link, { ...me, name }));
    },
    /* Everything goes: the calendar, its links and photos, and the person from the calendars of others. */
    async 'DELETE account'(request) {
      await db.transaction(async q => {
        const me = (await sessionOf(q, request)) ?? no(401, 'login'),
          has = JSON.stringify([{ email: me.email }]);
        const { rows } = await q(
          `select * from accounts where id <> $1 and (doc->'team' @> $2::jsonb or doc->'viewers' @> $2::jsonb or doc->'asks' @> $2::jsonb) order by id for update`,
          [me.id, has],
        );
        for (const a of rows) {
          for (const k of LISTS) a.doc[k] = a.doc[k].filter(m => m.email !== me.email);
          await keep(q, a);
        }
        await q(`delete from accounts where id = $1`, [me.id]);
      });
      return json({}, 200, { 'set-cookie': cookie(request, '', 0) });
    },
    /* Who is changing the calendar. on false: they closed the page. */
    async 'POST here'(request, link) {
      const { on } = await readJson(request),
        me = await sessionOf(db.query, request),
        place = await placeOf(db.query, link, me);
      if (!place || !['owner', 'edit'].includes(place.role.is)) no(403, 'refused');
      const tag = place.role.m ? 'm:' + place.role.m.id : 'owner';
      await db.query(
        on ? `update accounts set here = here || $2::jsonb where id = $1` : `update accounts set here = here - $2::text where id = $1`,
        [place.a.id, on ? JSON.stringify({ [tag]: Date.now() }) : tag],
      );
      return json({});
    },
    async 'POST photo'(request, link, url) {
      const id = url.searchParams.get('id'),
        me = await sessionOf(db.query, request),
        place = await placeOf(db.query, link, me);
      if (!place || !['owner', 'edit'].includes(place.role.is)) no(403, 'refused');
      if (!isUuid(id) || request.headers.get('content-type') !== 'image/jpeg') no(400, 'wrong');
      const data = Buffer.from(await request.arrayBuffer());
      if (data.length > MAX.photo) no(413, 'wrong');
      if (data[0] !== 0xff || data[1] !== 0xd8) no(400, 'wrong');
      const { count } = (await db.query(`select count(*)::int as count from photos where account = $1`, [place.a.id])).rows[0];
      if (count >= MAX.photos * 12 + 8) no(409, 'full');
      await db.query(`insert into photos (id, account, data) values ($1, $2, $3) on conflict do nothing`, [id, place.a.id, data]);
      return json({});
    },
    async 'GET photo'(request, link, url) {
      const id = url.searchParams.get('id'),
        place = await placeOf(db.query, link, await sessionOf(db.query, request));
      if (!place || place.role.is === 'out' || !isUuid(id)) no(404, 'gone');
      const found = (await db.query(`select data from photos where id = $1 and account = $2`, [id, place.a.id])).rows[0] ?? no(404, 'gone');
      return new Response(found.data, {
        headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' },
      });
    },
  };

  return async function handle(request, name) {
    const url = new URL(request.url),
      /* Something that cannot be a link is a link that ended, and nothing else. */
      given = url.searchParams.get('link'),
      link = given === null || /^[\w-]{22}$/.test(given) ? given : 'gone',
      route = routes[`${request.method} ${name ?? url.pathname.replace(/^\/api\//, '')}`];
    try {
      if (!route) no(404, 'wrong');
      /* Nothing is changed for another site. */
      if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) no(403, 'refused');
      await tables();
      return await route(request, link, url);
    } catch (error) {
      if (error instanceof No) return json({ why: error.message }, error.status);
      console.error(error);
      return json({ why: 'broken' }, 500);
    }
  };
}
