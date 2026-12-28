import { chromium } from 'playwright-core';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { makeHandler } from '../account.mjs';
import { local } from '../db.mjs';
import { passOn } from '../server.mjs';

export const source = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

/* Served over HTTP because Chrome sometimes drops localStorage on file:// pages after a reload. */
/* The page asks for news more often here, so nobody waits for it. */
const server = http.createServer((request, response) => {
  if (request.url.startsWith('/api/')) return passOn(world(request.headers['x-world']).handle, request, response);
  response.setHeader('content-type', 'text/html; charset=utf-8');
  /* The second address is the same page with a Google client ID filled in. Google itself is always replaced by a stand-in. */
  /* The real client ID stays out of the tests, so nothing here ever reaches Google. */
  const withGoogle = id => source.replace(/GOOGLE_CLIENT_ID = '[^']*'/, `GOOGLE_CLIENT_ID = '${id}'`).replace('LOOK = 4e3', 'LOOK = 500');
  const pages = {
    '/': withGoogle(''),
    '/google': withGoogle('test'),
    '/live': withGoogle('').replace("LIVE = 'yoryer27.abdulhadiy.com'", "LIVE = '127.0.0.1'"),
  };
  response.end(pages[request.url] ?? '');
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
export const url = `http://127.0.0.1:${server.address().port}/`;

/* The real account server with a database in memory. Every world has tables of its own, so tests side by side do not meet.
   Google is replaced: a pass is an address and a name with | between them. */
let database;
const worlds = new Map();
export const googleSays = async pass => {
  const [mail, name = ''] = pass.split('|');
  return mail.includes('@') ? { sub: mail, email: mail, name } : null;
};
export function world(id = 'main', post = false) {
  if (worlds.has(id)) return worlds.get(id);
  const schema = 'w_' + id.replace(/\W/g, '_');
  const transaction = async run => {
    const db = await (database ??= local());
    return db.transaction(async q => {
      await q(`create schema if not exists ${schema}`);
      await q(`set local search_path to ${schema}`);
      return run(q);
    });
  };
  const db = { transaction, query: (sql, values) => transaction(q => q(sql, values)) },
    mails = [],
    /* post: this world sends email. What was sent is in mails, and fail makes the next one go wrong. */
    mail = post && (async m => (w.fail ? false : !!mails.push(m))),
    handle = makeHandler({ db, google: googleSays, mail });
  const ready = () => handle(new Request('http://test/api/state'));
  const w = {
    id,
    db,
    handle,
    mails,
    /* Accounts as they are after some use, by address. */
    async seed(accounts) {
      await ready();
      for (const [mail, { name, ...doc }] of Object.entries(accounts)) {
        const own = randomUUID(),
          whole = { events: [], team: [], viewers: [], asks: [], log: [], view: null, photos: {}, ...doc };
        await db.query('insert into accounts (id, sub, email, name, doc) values ($1, $2, $2, $3, $4)', [
          own,
          mail,
          name,
          JSON.stringify(whole),
        ]);
        for (const l of [whole.view, ...whole.team, ...whole.viewers].filter(Boolean))
          await db.query('insert into links (token, account) values ($1, $2)', [l.token, own]);
      }
    },
    /* What the server has, by address. */
    async accounts() {
      await ready();
      const { rows } = await db.query('select * from accounts');
      return Object.fromEntries(rows.map(a => [a.email, { ...a.doc, name: a.name, here: a.here }]));
    },
    async change(mail, run) {
      const doc = (await w.accounts())[mail];
      run(doc);
      await db.query('update accounts set doc = $2, here = $3, rev = rev + 1 where email = $1', [
        mail,
        JSON.stringify({ ...doc, here: undefined, name: undefined }),
        JSON.stringify(doc.here),
      ]);
    },
    /* A browser that is logged in from the start, and has its own calendar already. */
    async enter(context, mail) {
      const pass = randomUUID(),
        a = (await w.accounts())[mail];
      await db.query(`insert into sessions select $1, id, now() + interval '1 day' from accounts where email = $2`, [
        createHash('sha256').update(pass).digest('hex'),
        mail,
      ]);
      await context.addCookies([{ name: 'yoryer', value: pass, url, httpOnly: true, sameSite: 'Lax' }]);
      await context.addInitScript(
        ([mail, a]) => {
          if (localStorage.entered) return;
          localStorage.entered = 1;
          localStorage['moment-account'] = JSON.stringify({ session: { email: mail }, accounts: { [mail]: a }, rev: '', at: Date.now() });
          localStorage['moment-synced'] = JSON.stringify({ mail, events: a.events, photos: a.photos });
        },
        [mail, a],
      );
    },
  };
  worlds.set(id, w);
  return w;
}
/* A calendar that is in use: the owner's browser, and for each link the browser of whoever would open it.
   people: who logs in where, by the start of the link. Without one it is somebody who is not logged in. */
export async function crowd({ accounts, owner, people = {}, seeds = {}, errs, script, post, ...options }) {
  const w = newWorld(post),
    contexts = new Map();
  await w.seed(accounts);
  const context = async key => {
    const c = await visit(w, options),
      mail = key === '' ? owner : people[key];
    if (mail) await w.enter(c, mail);
    await c.addInitScript(
      s => {
        if (localStorage.seeded) return;
        localStorage.seeded = 1;
        for (const k in s) localStorage[k] = JSON.stringify(s[k]);
      },
      { ...seeds, 'moment-design': { events: key === '' ? accounts[owner].events : [], month: 0 } },
    );
    if (script) await c.addInitScript(script);
    return c;
  };
  /* as: a name for one more browser on the same link. */
  const open = async (hash = '', as = '', before) => {
    const key = hash.split('/')[0],
      id = key + as;
    if (!contexts.has(id)) contexts.set(id, context(as ? as : key));
    const p = await (await contexts.get(id)).newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message));
    await before?.(p);
    await p.goto(url + hash);
    await settled(p);
    return p;
  };
  return { w, open, c: { close: async () => void (await Promise.all([...contexts.values()].map(async c => (await c).close()))) } };
}
/* A page behind a link asks the server before it draws. */
export const settled = p =>
  p.waitForFunction(
    () =>
      !('opening' in document.documentElement.dataset) &&
      document.querySelector('#yearbox,#gone:not([hidden]),#join:not([hidden])')?.isConnected,
  );
/* Logs in through the page. With a name: the first time, when the name is asked too. */
export async function logIn(p, mail = 'rani@contoh.id', name = 'Rani', at = '#google') {
  await p.evaluate(who => void (window.googleAs = who), `${mail}|${name ?? ''}`);
  await p.click(at);
  if (!name) return;
  await p.fill('#myname', name);
  await p.click('#sharebody [type=submit]');
}
let counted = 0;
export const newWorld = post => world('n' + ++counted, post);
/* A browser of its own in that world, with a stand-in for Google's window. The page's googleAs says who presses there. */
export async function visit(w, options = {}, who = 'tes@contoh.id|Tes') {
  const c = await browser.newContext({ ...options, extraHTTPHeaders: { 'x-world': w.id } });
  await fakeGoogle(c, who);
  return c;
}
export const fakeGoogle = (c, who = 'tes@contoh.id|Tes') =>
  c.route('https://accounts.google.com/**', r =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `window.google = { accounts: { id: { initialize: o => { window.tapped = 0; window.pick = who => o.callback({ credential: who }); }, prompt: () => window.tapped++, cancel: () => { window.tapped = 0; } }, oauth2: { initTokenClient: o => ({ requestAccessToken: () => setTimeout(() =>
        window.googleAs === '' ? o.error_callback({ type: 'popup_closed' }) : o.callback({ access_token: window.googleAs ?? ${JSON.stringify(who)}, scope: o.scope })) }) } } };`,
    }),
  );
/* Waits until something is so, because the server answers a moment later. */
export async function soon(check, ms = 6000) {
  for (const end = Date.now() + ms; ;) {
    const answer = await check();
    if (answer || Date.now() > end) return answer;
    await new Promise(next => setTimeout(next, 60));
  }
}

/* Screenshots for a visual check. The folder is ignored by git. */
export const out =
  fileURLToPath(new URL('../test-output/', import.meta.url)) +
  path.basename(process.argv[1], '.mjs') +
  (process.argv[2] ? '-' + process.argv[2] : '');
fs.mkdirSync(out, { recursive: true });

export const browser = await chromium.launch({ channel: 'chrome' });
/* The calendar app of this computer stays closed: the address it would get is kept in the page instead. */
const newContext = browser.newContext.bind(browser);
browser.newContext = async options => {
  const c = await newContext(options);
  await c.addInitScript(() =>
    addEventListener(
      'click',
      e => {
        const a = e.target.closest?.('#opensub');
        if (!a) return;
        e.preventDefault();
        (window.apps ??= []).push(a.href);
      },
      true,
    ),
  );
  return c;
};
export const errs = [];

let passed = 0,
  failed = 0;
export const ok = (name, condition, detail = '') => {
  if (condition) {
    passed++;
    console.log('PASS', name);
  } else {
    failed++;
    console.log('FAIL', name, detail);
  }
};

/* Waits until the parts that move between the year and a month have arrived. */
export const landed = p => p.waitForFunction(() => !document.getAnimations().some(a => a.id === 'fly'));

/* Opens one month (0 to 11), or the year when m is null, and waits until it is drawn. */
export async function openMonth(p, m) {
  const hash = m === null ? '#2027' : '#2027-' + String(m + 1).padStart(2, '0');
  await p.evaluate(h => (location.hash = h), hash);
  await p.waitForFunction(
    ([m, h]) =>
      location.hash === h &&
      document.querySelector('#page').dataset.view === (m === null ? 'year' : 'month') &&
      (m === null || document.querySelector('#stage [data-date]')?.dataset.date.startsWith(h.slice(1))),
    [m, hash],
  );
  await landed(p);
}

/* Export needs an account. Logging in itself is tested in share.mjs, so here it happens behind the page. Everyone is somebody else. */
let people = 0;
export const loggedIn = p =>
  p.evaluate(async mail => {
    const had = key => {
      try {
        return JSON.parse(localStorage[key] ?? '{}');
      } catch {
        return {};
      }
    };
    if (had('moment-account').session) return;
    const headers = { 'content-type': 'application/json' };
    await fetch('/api/login', { method: 'POST', headers, body: JSON.stringify({ pass: mail + '|Tes' }) });
    try {
      localStorage['moment-account'] = JSON.stringify({ session: { email: mail }, accounts: { [mail]: { name: 'Tes' } } });
    } catch {
      return; /* Storage is blocked in this test. */
    }
    dispatchEvent(new StorageEvent('storage', { key: 'moment-account' }));
    dispatchEvent(new Event('online'));
    for (let i = 0; i < 200 && had('moment-synced').mail !== mail; i++) await new Promise(next => setTimeout(next, 25));
  }, `tes${++people}@contoh.id`);

/* What is seldom needed is closed in the account sheet: the language, the maker, a bug, logging out, deleting. */
export async function openMore(p) {
  if ((await p.getAttribute('#sharebody .etc > button', 'aria-expanded')) === 'false') await p.click('#sharebody .etc > button');
  await p.waitForFunction(() => {
    const e = document.querySelector('#etc');
    return !e.hidden && !e.getAnimations().length;
  });
}
/* The language is in the sheet behind the button in the corner. */
export async function setLang(p, to) {
  await p.click('#me');
  await openMore(p);
  await p.click(`[data-lang=${to}]`);
  await p.waitForFunction(x => document.documentElement.lang === x && !('loading' in document.documentElement.dataset), to);
}

/* Opens the save sheet and waits for its four choices. */
export async function openPrint(p) {
  await loggedIn(p);
  await p.click('#printout');
  await p.waitForSelector('[data-format=device]');
}

/* What the calendar app reads at the address it is given. */
export const feedText = p =>
  p.evaluate(() => fetch(document.querySelector('#opensub').href.replace('webcal:', location.protocol)).then(r => r.text()));
/* Asks for the dates in the calendar app, and closes the sheet again. */
export async function calendarFile(p) {
  await openPrint(p);
  await p.click('[data-format=device]');
  await p.waitForSelector('#opensub');
  const note = await p.innerText('#donetext'),
    text = await feedText(p);
  await p.click('#donesave');
  await p.click('#closeprint');
  return { text, note };
}

/* The date in the open sheet, and choosing another one in its calendar. */
export const noteDate = p => p.evaluate(() => document.querySelector('#pickdays [aria-pressed=true]')?.dataset.pick);
export async function pickDate(p, date) {
  if (await p.isHidden('#picker')) await p.click('#edate');
  for (;;) {
    const by = +date.slice(5, 7) - +(await p.getAttribute('[data-pick]', 'data-pick')).slice(5, 7);
    if (!by) break;
    await p.click(by > 0 ? '#picknext' : '#pickprev');
  }
  await p.click(`[data-pick="${date}"]`);
}

/* Adds photos to the open month: through the placeholder, or through the menu of the first photo. */
export async function addPhotos(p, files) {
  const chooser = p.waitForEvent('filechooser');
  if (await p.isVisible('#photoempty')) await p.click('#photoempty');
  else {
    await p.click('.more >> nth=0');
    await p.click('#photoadd');
  }
  await (await chooser).setFiles(files);
  await p.waitForFunction(() => !document.querySelector('#photoempty:disabled,.more:disabled'));
}

/* Adds an event through the + button. */
export async function typeDate(p, name, date) {
  if (!(await p.isVisible('#note'))) await p.click('#add');
  await p.fill('#ename', name);
  await pickDate(p, date);
  await p.click('#savenote');
}

/* Four events, added by hand. The names are those the page itself knows in both languages. */
export async function addFour(p, lang = 'id') {
  for (const [id, en, date] of [
    ['Ulang Tahun Ibu', "Mom's Birthday", '2027-01-12'],
    ['Hari Jadi', 'Anniversary', '2027-02-14'],
    ['Kumpul Keluarga', 'Family Gathering', '2027-04-21'],
    ['Ulang Tahun Ayah', "Dad's Birthday", '2027-06-02'],
  ])
    await typeDate(p, lang === 'en' ? en : id, date);
}

const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
/* Presses for a moment and follows the fill until it is gone: how far it came, and where it was at the end. */
export async function shortPress(p, selector, ms) {
  await p.hover(selector);
  await p.evaluate(selector => {
    const full = document.querySelector(selector + ' .full'),
      from = performance.now();
    window.fill = [];
    const look = () => {
      fill.push(100 - parseFloat(getComputedStyle(full).clipPath.split(' ')[1] || 0));
      if (performance.now() - from < 1100) requestAnimationFrame(look);
      else window.filled = { most: Math.max(...fill), last: fill.at(-1) };
    };
    window.filled = null;
    look();
  }, selector);
  await p.mouse.down();
  if (ms) await p.waitForTimeout(ms);
  await p.mouse.up();
  return (await p.waitForFunction(() => window.filled)).jsonValue();
}
export async function checkAxe(p, name) {
  /* Halfway through a transition the colours are not the real ones yet. */
  await p.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(a => a.effect?.getComputedTiming().endTime < 2000)
        .map(a => a.finished.catch(() => {})),
    ),
  );
  await p.evaluate(axe);
  /* axe cannot judge text on a gradient, so the light is off while it looks. depth.mjs measures the contrast with the light on. */
  const dark = await p.addStyleTag({
    content: ':root{--face:none!important;--tile:none!important;--sheen:none!important;--dip:none!important;--groove:none!important}',
  });
  const found = await p.evaluate(async () => {
    const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] });
    return r.violations.map(
      v =>
        v.id +
        ': ' +
        v.nodes
          .slice(0, 3)
          .map(n => n.target + ' ' + (n.any[0]?.message || ''))
          .join(' | '),
    );
  });
  await dark.evaluate(e => e.remove());
  ok(name, !found.length, found.join('\n'));
}

/* Deleting is confirmed by holding the button for two seconds. */
export async function holdDelete(p) {
  await p.hover('#deletenote');
  await p.mouse.down();
  await p.waitForSelector('#note', { state: 'hidden' });
  await p.mouse.up();
}

export async function finish() {
  ok('no page errors', !errs.length, errs.join());
  await browser.close();
  server.close();
  console.log(`${passed} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
}
