/* Logging in when something goes wrong: the reason is told, a short fault mends itself, and every reason is only counted. */
import { askGoogle } from '../account.mjs';
import { visit, url, errs, ok, soon, settled, checkAxe, finish, newWorld, out } from './helpers.mjs';

const GSI = 'https://accounts.google.com/gsi/client';
const mk = async (more = {}) => {
  const w = newWorld(),
    c = await visit(w, { viewport: { width: 1200, height: 850 }, ...more });
  await c.addInitScript(() => (localStorage['moment-seen'] ??= '{"begin":true}'));
  const open = async () => {
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message));
    p.logins = 0;
    p.on('request', r => /\/api\/login/.test(r.url()) && p.logins++);
    await p.goto(url);
    await settled(p);
    return p;
  };
  const slips = async () => (await w.db.query('select why, count from slips order by why')).rows.map(r => `${r.why} ${r.count}`).join();
  return { w, c, open, slips };
};
const start = async p => {
  await p.keyboard.press('s');
  await p.waitForSelector('#google');
};
const says = (p, words) => soon(async () => words.test(await p.innerText('#sharenote')));
const inside = p => soon(() => p.evaluate(() => !!JSON.parse(localStorage['moment-account'] || '{}').session?.email));

async function script() {
  const { c, open, slips } = await mk();
  let empty = true,
    asked = 0;
  await c.route(GSI, r => (asked++, empty ? r.fulfill({ contentType: 'text/javascript', body: '' }) : r.fallback()));
  const p = await open();
  await start(p);
  await soon(() => asked === 2);
  ok('an empty script from Google is asked for once more', asked === 2, asked);
  await p.click('#google');
  ok('a blocked script is told as that', await says(p, /tidak bisa dimuat. Matikan pemblokir iklan/), await p.innerText('#sharenote'));
  await checkAxe(p, 'login that failed');
  await p.screenshot({ path: out + '/script.png' });
  ok('it is counted', await soon(async () => (await slips()) === 'script 1'), await slips());
  ok('nothing went to the server', p.logins === 0);
  empty = false;
  await p.click('#google');
  ok('trying again works without loading the page again', await inside(p));
}
async function failedScript() {
  const { c, open, slips } = await mk();
  await c.route(GSI, r => r.abort());
  const p = await open();
  await start(p);
  await p.click('#google');
  ok('a script that does not come is told the same', await says(p, /pemblokir iklan/));
  await c.setOffline(true);
  await p.click('#google');
  ok('without a connection that is what it says', await says(p, /butuh koneksi internet/), await p.innerText('#sharenote'));
  ok('and that is not counted', (await slips()) === 'script 1', await slips());
}
async function server() {
  const { c, open, slips } = await mk(),
    fail = { why: 'busy', left: 1 };
  await c.route('**/api/login*', r =>
    fail.left-- > 0 ? r.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ why: fail.why }) }) : r.fallback(),
  );
  const p = await open();
  await start(p);
  for (const [why, words] of [
    ['busy', /Google sedang tidak menjawab/],
    ['broken', /Server yoryer 27 sedang bermasalah/],
  ]) {
    Object.assign(fail, { why, left: 2 });
    p.logins = 0;
    await p.click('#google');
    ok(`${why}: told after two tries`, (await says(p, words)) && p.logins === 2, `${p.logins} ${await p.innerText('#sharenote')}`);
  }
  ok('both are counted', await soon(async () => (await slips()) === 'broken 1,busy 1'), await slips());
  Object.assign(fail, { why: 'busy', left: 1 });
  p.logins = 0;
  await p.click('#google');
  ok('a short fault mends itself', (await inside(p)) && p.logins === 2, p.logins);
  ok('and is not counted', (await slips()) === 'broken 1,busy 1', await slips());
}
async function refused() {
  const { open, slips } = await mk();
  const p = await open();
  await start(p);
  await p.evaluate(() => void (window.googleAs = ''));
  await p.click('#google');
  ok('cancelling is not a fault', (await says(p, /dibatalkan/)) && (await slips()) === '');
  await p.evaluate(() => void (window.googleAs = 'nobody'));
  await p.click('#google');
  ok('a pass that Google refuses is not tried twice', (await says(p, /tidak mengenali/)) && p.logins === 1, p.logins);
  ok('and is counted', await soon(async () => (await slips()) === 'google 1'), await slips());
}
async function english() {
  const { c, open } = await mk();
  await c.addInitScript(() => (localStorage['moment-lang'] = '{"lang":"en"}'));
  await c.route(GSI, r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  const p = await open();
  await start(p);
  await p.click('#google');
  ok('in English too', await says(p, /Turn off your ad blocker/), await p.innerText('#sharenote'));
}
/* What the server believes, without a page. */
async function counting() {
  const w = newWorld(),
    ask = body =>
      w.handle(
        new Request('http://test/api/slip', {
          method: 'POST',
          headers: { origin: 'http://test', 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      );
  ok('only known reasons are counted', (await ask({ why: 'rani@contoh.id' })).status === 400 && (await ask({})).status === 400);
  await ask({ why: 'busy' });
  await w.db.query(`insert into slips values (current_date - 91, 'busy', 4)`);
  await ask({ why: 'busy' });
  const { rows } = await w.db.query('select * from slips');
  ok('one row for each day and reason, gone after 90 days', rows.length === 1 && rows[0].count === 2, JSON.stringify(rows));
  ok('and nothing else is kept', Object.keys(rows[0]).join() === 'day,why,count');
}
async function google() {
  const real = globalThis.fetch,
    log = console.error;
  console.error = () => {};
  const why = async answer => {
    globalThis.fetch = answer;
    return askGoogle('kita')('pass').then(
      who => who,
      e => `${e.status} ${e.message}`,
    );
  };
  try {
    ok('Google that cannot be reached is busy', (await why(() => Promise.reject(new Error('down')))) === '502 busy');
    ok('and so is Google with a fault', (await why(async () => new Response('', { status: 503 }))) === '502 busy');
    ok('and Google that is asked too often', (await why(async () => new Response('', { status: 429 }))) === '502 busy');
    ok('Google that says no is not', (await why(async () => new Response('{}', { status: 400 }))) === null);
  } finally {
    globalThis.fetch = real;
    console.error = log;
  }
}
await google();
await Promise.all([script(), failedScript(), server(), refused(), english(), counting()]);
await finish();
