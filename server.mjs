/* yoryer 27 on this computer: npm start. Serves the page and, on a Mac, writes its dates straight into Calendar.
   Only this computer can reach it, and only the page itself may ask it to write. */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { askGoogle, GOOGLE_CLIENT_ID, makeHandler } from './account.mjs';
import { local } from './db.mjs';

const file = name => fileURLToPath(new URL(name, import.meta.url));
const LIMIT = 2_000_000;
const ICONS = {
  '/favicon.ico': 'image/x-icon',
  '/icon.svg': 'image/svg+xml',
  '/apple-touch-icon.png': 'image/png',
  '/email-logo.png': 'image/png',
  '/og.jpg': 'image/jpeg',
};

const run = (command, args) =>
  new Promise((done, fail) =>
    execFile(command, args, { timeout: 180_000 }, (error, out, err) => (error ? fail(Object.assign(error, { err })) : done(out))),
  );

/* macOS shows its question about the calendars only for an app that says why. So calendar.js is packed as one, on this computer,
   and only again when it changes, because the answer belongs to that exact app. */
const HOME = path.join(os.homedir(), 'Library/Application Support/yoryer 27');
const WHY = 'yoryer 27 menyimpan tanggal Anda di kalender bernama yoryer 27.';
const INFO = {
  CFBundleIdentifier: 'id.yoryer.kalender',
  CFBundleName: 'yoryer 27',
  NSCalendarsFullAccessUsageDescription: WHY,
  NSCalendarsUsageDescription: WHY,
};
export async function makeApp(folder = HOME) {
  const app = path.join(folder, 'yoryer 27.app'),
    note = path.join(folder, 'version'),
    version = createHash('sha256')
      .update(fs.readFileSync(file('calendar.js')))
      .update(JSON.stringify(INFO))
      .digest('hex');
  if (fs.existsSync(app) && fs.existsSync(note) && fs.readFileSync(note, 'utf8') === version) return app;
  fs.mkdirSync(folder, { recursive: true });
  fs.rmSync(app, { recursive: true, force: true });
  await run('/usr/bin/osacompile', ['-l', 'JavaScript', '-o', app, file('calendar.js')]);
  const plist = path.join(app, 'Contents/Info.plist');
  for (const [key, value] of Object.entries(INFO)) await run('/usr/bin/plutil', ['-replace', key, '-string', value, plist]);
  await run('/usr/bin/plutil', ['-replace', 'LSUIElement', '-bool', 'true', plist]);
  await run('/usr/bin/codesign', ['--force', '--sign', '-', app]);
  fs.writeFileSync(note, version);
  return app;
}
let made;
const appReady = () => (made ??= makeApp().catch(error => ((made = undefined), Promise.reject(error))));

async function throughApp(input) {
  const app = await appReady(),
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'yoryer-')),
    job = path.join(folder, 'job.json');
  try {
    fs.writeFileSync(job, input, { mode: 0o600 });
    await run('/usr/bin/open', ['-g', '-W', '-n', '--env', `YORYER_JOB=${job}`, app]);
    return JSON.parse(fs.readFileSync(job + '.out', 'utf8'));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

/* A no from the user is final. Only when the app itself cannot do it is Calendar asked, event by event. */
async function calendar(input) {
  const answer = await throughApp(input).catch(error => ({ error: error.message }));
  if (answer.denied) throw Object.assign(new Error('No permission for the calendars'), { denied: 'Kalender' });
  if (!answer.error) return answer;
  console.error(`The quick way failed (${answer.error}), asking Calendar itself.`);
  return run('/usr/bin/osascript', ['-l', 'JavaScript', file('calendar.js'), input]).then(JSON.parse, error => {
    throw Object.assign(error, { denied: /-1743|-10004/.test(error.err) && 'Otomasi' });
  });
}

const day = text => /^202[78]-\d\d-\d\d$/.test(text) && !isNaN(Date.parse(text));
const minute = text => text === undefined || (/^202[78]-\d\d-\d\dT\d\d:\d\d$/.test(text) && !isNaN(Date.parse(text)));
const text = (value, max) => typeof value === 'string' && value.length <= max;
const valid = list =>
  Array.isArray(list) &&
  list.length > 0 &&
  list.length <= 5000 &&
  list.every(
    e =>
      e &&
      text(e.id, 400) &&
      text(e.name, 200) &&
      text(e.about, 2000) &&
      day(e.from) &&
      day(e.to) &&
      e.from <= e.to &&
      minute(e.start) &&
      minute(e.end) &&
      !e.start === !e.end,
  );

/* The same accounts as on the live site, with a database of this computer's own in .data. */
let kept;
const ownAccounts = async request => {
  kept ??= local(file('.data')).then(db => makeHandler({ db, google: askGoogle(GOOGLE_CLIENT_ID) }));
  return (await kept)(request);
};
/* Node's own request, as the web Request that account.mjs reads, and its Response back again. */
export async function passOn(handle, request, response) {
  const parts = [];
  let size = 0;
  for await (const part of request) if ((size += part.length) <= 5_000_000) parts.push(part);
  const answer = await handle(
    new Request(`http://${request.headers.host}${request.url}`, {
      method: request.method,
      headers: request.headers,
      ...(!['GET', 'HEAD'].includes(request.method) && { body: Buffer.concat(parts) }),
    }),
  );
  response.writeHead(size > 5_000_000 ? 413 : answer.status, Object.fromEntries(answer.headers));
  response.end(Buffer.from(await answer.arrayBuffer()));
}

export function createServer({
  accounts = ownAccounts,
  write = calendar,
  show = () => run('/usr/bin/open', ['-b', 'com.apple.iCal']),
  mac = process.platform === 'darwin',
  page = () => fs.readFileSync(file('index.html')),
} = {}) {
  let busy = false;
  return http.createServer(async (request, response) => {
    const port = request.socket.localPort,
      hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
    const send = (status, body, type = 'application/json') => {
      response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      response.end(body);
    };
    /* Another site that points its own name at this address is turned away here. */
    if (!hosts.includes(request.headers.host)) return send(403, '{}');
    const url = request.url.split('?')[0];
    if (request.method === 'GET' && (url === '/' || url === '/index.html')) return send(200, page(), 'text/html; charset=utf-8');
    if (request.method === 'GET' && Object.hasOwn(ICONS, url)) return send(200, fs.readFileSync(file('.' + url)), ICONS[url]);
    if (request.method === 'GET' && url === '/privasi') return send(200, fs.readFileSync(file('privasi.html')), 'text/html; charset=utf-8');
    if (url.startsWith('/api/')) return passOn(accounts, request, response);
    /* Brings the calendar app to the front, nothing else. */
    if (url === '/open') {
      if (request.method !== 'POST') return send(405, '{}');
      if (!mac || request.headers.origin !== `http://${request.headers.host}`) return send(403, '{}');
      return show().then(
        () => send(200, '{}'),
        () => send(500, '{}'),
      );
    }
    if (url !== '/calendar') return send(404, '{}');
    if (request.method === 'GET') return send(200, JSON.stringify({ ready: mac }));
    if (request.method !== 'POST') return send(405, '{}');
    if (!mac || request.headers.origin !== `http://${request.headers.host}`) return send(403, '{}');
    if (!request.headers['content-type']?.startsWith('application/json')) return send(415, '{}');
    let body = '';
    request.setEncoding('utf8');
    for await (const part of request) if ((body += part).length > LIMIT) return send(413, '{}');
    let events, browser;
    try {
      ({ events, browser } = JSON.parse(body));
    } catch {
      return send(400, '{}');
    }
    if (!valid(events) || !/^[\w-]{1,64}$/.test(browser)) return send(400, '{}');
    if (busy) return send(409, '{}');
    busy = true;
    try {
      const input = events.map(({ id, from, to, name, about, start, end }) => ({ id, from, to, name, about, start, end }));
      const { added, removed } = await write(
        JSON.stringify({ name: 'yoryer 27', was: ['2027 yoryer', 'Yoryer 2027', 'Your Year 2027'], browser, events: input }),
      );
      send(200, JSON.stringify({ added, removed }));
    } catch (error) {
      console.error(error.message);
      send(error.denied ? 403 : 500, JSON.stringify({ where: error.denied || undefined }));
    } finally {
      busy = false;
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4327;
  /* Made now, so the first press does not wait for it. */
  if (process.platform === 'darwin') appReady().catch(error => console.error(error.message));
  createServer().listen(port, '127.0.0.1', () => console.log(`yoryer 27: http://127.0.0.1:${port}/`));
}
