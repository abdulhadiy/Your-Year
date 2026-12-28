/* Google Analytics: only on the live site, and never a word of what is in the calendar. Google itself is replaced by an empty script. */
import { visit, url, errs, ok, soon, settled, logIn, finish, newWorld } from './helpers.mjs';

const mk = async (path, { gpc = false, hash = '', design } = {}) => {
  const w = newWorld(),
    c = await visit(w, { viewport: { width: 1200, height: 850 }, acceptDownloads: true });
  const asked = [];
  await c.route(
    'https://www.googletagmanager.com/**',
    r => (asked.push(r.request().url()), r.fulfill({ contentType: 'text/javascript', body: '' })),
  );
  if (gpc) await c.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }));
  if (design) await c.addInitScript(d => (localStorage['moment-design'] ??= JSON.stringify(d)), design);
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + path + hash);
  await settled(p);
  return { p, asked, w, c };
};
const sent = p => p.evaluate(() => (window.dataLayer ?? []).map(a => [...a].map(x => (x instanceof Date ? 'now' : x))));
const names = async p => (await sent(p)).filter(a => a[0] === 'event').map(a => a[1]);

async function silent() {
  const local = await mk('');
  ok('nothing is asked for or kept outside the live site', !local.asked.length && (await local.p.evaluate(() => !('dataLayer' in window))));
  const gpc = await mk('live', { gpc: true });
  ok('nor for a browser that says no', !gpc.asked.length && (await gpc.p.evaluate(() => !('dataLayer' in window))));
}
async function live() {
  const { p, asked } = await mk('live', { design: { events: [{ name: 'Rahasia', date: '2027-02-14' }], month: 0 } });
  ok(
    'the script is asked for once, with the ID of the property',
    asked.length === 1 && /gtag\/js\?id=G-FPVYT5N191$/.test(asked[0]),
    asked.join(),
  );
  const first = await sent(p),
    consent = first.filter(a => a[0] === 'consent');
  ok(
    'what is allowed is told before anything else',
    first[0][0] === 'consent' && first[1][0] === 'consent' && first[2][0] === 'set' && first[3][0] === 'js',
  );
  ok(
    'Google counts no visit by itself, and does not read the title',
    first[2][1].send_page_view === false && first[2][1].page_title === 'yoryer27' && !/#/.test(first[2][1].page_location),
  );
  ok(
    'advertising is off everywhere',
    consent.every(a => a[2].ad_storage === 'denied' && a[2].ad_user_data === 'denied' && a[2].ad_personalization === 'denied'),
  );
  ok(
    'no cookies in Europe',
    consent[1][2].analytics_storage === 'denied' && ['DE', 'FR', 'GB', 'CH'].every(x => consent[1][2].region.includes(x)),
  );
  ok('one visit is counted', (await names(p)).join() === 'page_view', (await names(p)).join());
  await p.click('#yearbox [data-month="3"]');
  ok('opening a month is another page', await soon(async () => (await names(p)).join() === 'page_view,page_view'));
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(300);
  ok('the next month is not', (await names(p)).length === 2);
  await p.click('#add');
  await p.fill('#ename', 'Operasi Bapak');
  await p.click('#savenote');
  ok('an added event is counted', await soon(async () => (await names(p)).at(-1) === 'add_event'));
  await p.click('#printout');
  await logIn(p, 'rani@contoh.id', 'Rani Puspa');
  await p.waitForSelector('[data-format=mini]');
  await Promise.all([p.waitForEvent('download'), p.click('[data-format=mini]')]);
  ok(
    'so are a new account and an export',
    await soon(async () => /sign_up,export$/.test((await names(p)).join())),
    (await names(p)).join(),
  );
  await p.click('#donesave');
  await p.click('#closeprint');
  await p.click('#share');
  await p.click('[data-step=team]');
  await p.fill('#mate', 'dimas@contoh.id');
  await p.click('#sharebody [type=submit]');
  ok('and an invitation', await soon(async () => (await names(p)).at(-1) === 'invite'));
  const all = JSON.stringify(await sent(p));
  ok('no event, date, name or address is in it', !/Rahasia|Operasi|2027-|Rani|Puspa|contoh|@|bareng=|lihat=|#/i.test(all), all.slice(-900));
}
/* The address behind an invitation opens a calendar, so it is a secret. */
async function invited() {
  const { p } = await mk('live', { hash: '#bareng=' + 'rahasia'.padEnd(22, 'x') });
  await soon(async () => (await names(p)).length > 0);
  const all = await sent(p),
    view = all.findIndex(a => a[1] === 'page_view');
  ok(
    'an invitation counts as a visit without its secret',
    view > 0 && !/rahasia|#/.test(JSON.stringify(all)) && all[view - 1][1].page_location.endsWith('/plan/'),
    JSON.stringify(all),
  );
}
await Promise.all([silent(), live(), invited()].map(q => q.catch(e => ok('suite finished', false, e.message.slice(0, 600)))));
await finish();
