import { chromium } from 'playwright-core';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const source = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

/* Served over HTTP because Chrome sometimes drops localStorage on file:// pages after a reload. */
const server = http.createServer((request, response) => {
  response.setHeader('content-type', 'text/html; charset=utf-8');
  response.end(request.url === '/' ? source : '');
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
export const url = `http://127.0.0.1:${server.address().port}/`;

/* Screenshots for a visual check. The folder is ignored by git. */
export const out =
  fileURLToPath(new URL('../test-output/', import.meta.url)) +
  path.basename(process.argv[1], '.mjs') +
  (process.argv[2] ? '-' + process.argv[2] : '');
fs.mkdirSync(out, { recursive: true });

export const browser = await chromium.launch({ channel: 'chrome' });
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

const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
export async function checkAxe(p, name) {
  await p.evaluate(axe);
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
  ok(name, !found.length, found.join('\n'));
}

export async function finish() {
  ok('no page errors', !errs.length, errs.join());
  await browser.close();
  server.close();
  console.log(`${passed} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
}
