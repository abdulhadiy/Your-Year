/* Runs every suite, two at a time: more in parallel makes slow steps time out. */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const queue = [
  ['dates'],
  ['breaks'],
  ['photos'],
  ['print'],
  ['drag'],
  ['holidays'],
  ['sundays'],
  ['layout'],
  ['dark'],
  ['calendar'],
  ['keys'],
  ['range'],
  ['fingers'],
  ['routine'],
  ['jam'],
  ['move'],
  ['languages'],
  ['first'],
  ['depth'],
  ['hold'],
  ['toast'],
  ['share'],
  ['login'],
  ['guest'],
  ['search'],
  ['together'],
  ['makers'],
  ['why'],
  ['header'],
  ['refresh'],
  ['server'],
  ['rights'],
  ['flows'],
  ['phone'],
  ['track'],
];
let total = 0,
  broken = 0;

const run = ([name, ...args]) =>
  new Promise(done => {
    const child = spawn(process.execPath, [fileURLToPath(new URL(name + '.mjs', import.meta.url)), ...args]);
    let log = '';
    child.stdout.on('data', d => (log += d));
    child.stderr.on('data', d => (log += d));
    child.on('close', code => {
      const count = +(log.match(/^(\d+) passed/m)?.[1] ?? 0);
      total += count;
      if (code) broken++;
      console.log(`${code ? 'FAIL' : 'PASS'}  ${[name, ...args].join(' ')}  (${count} checks passed)`);
      if (code)
        console.log(
          log
            .split('\n')
            .filter(line => !line.startsWith('PASS'))
            .join('\n'),
        );
      done();
    });
  });
const worker = async () => {
  while (queue.length) await run(queue.shift());
};
await Promise.all([worker(), worker()]);

console.log(`\n${total} checks passed, ${broken} suites failed`);
process.exitCode = broken ? 1 : 0;
