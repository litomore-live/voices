import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {copyFile, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {promisify} from 'node:util';

const execute = promisify(execFile);

test('CLI export refreshes only the local snapshot and leaves the website catalog intact', async t => {
  const root = await mkdtemp(join(tmpdir(), 'voices-export-'));
  t.after(() => rm(root, {recursive: true, force: true}));
  await mkdir(join(root, 'bin'));
  await mkdir(join(root, 'src'));
  for (const file of ['bin/voices.mjs', 'src/picker-names.js', 'package.json', 'voice-names.json']) {
    await copyFile(new URL('../' + file, import.meta.url), join(root, file));
  }
  await writeFile(join(root, 'src/index.js'), `
    export function say() {}
    export function killRunningSay() {}
    export async function getVoices({source}) {
      return [{name: source === 'edge' ? 'edge:zh-CN-XiaoxiaoNeural' : 'Installed voice'}];
    }
  `);
  const website = join(root, 'voices.json');
  const snapshot = join(root, '.build/voices.json');
  await writeFile(website, 'website data');
  const run = (...args) => execute(process.execPath, [join(root, 'bin/voices.mjs'), '--voices', ...args], {cwd: root});
  await run('--json');
  await assert.rejects(readFile(snapshot), {code: 'ENOENT'});
  await run('--export');
  assert.deepEqual(JSON.parse(await readFile(snapshot, 'utf8')), [{name: 'Installed voice', displayName: 'Installed voice'}]);
  await run('--export', '--edge');
  assert.deepEqual(JSON.parse(await readFile(snapshot, 'utf8')), [{name: 'edge:zh-CN-XiaoxiaoNeural', displayName: '晓晓'}]);
  assert.equal(await readFile(website, 'utf8'), 'website data');
});
