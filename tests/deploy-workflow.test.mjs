// 發布流程的守門檢查：發布一定要排在測試之後，而且只有 main 會發布。
// 執行：node --test（在 repo 根目錄）。只讀檔，不連外。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const wf = readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');

function jobBlock(name) {
  const m = wf.match(new RegExp(`\\n  ${name}:\\n([\\s\\S]*?)(?=\\n  [a-z][\\w-]*:\\n|$)`));
  assert.ok(m, `找不到 ${name} 這個工作`);
  return m[1];
}

test('測試工作會跑 node --test', () => {
  assert.match(jobBlock('test'), /run:\s*node --test\s*$/m);
});

test('發布工作必須等測試通過', () => {
  assert.match(jobBlock('deploy'), /^\s{4}needs:\s*test\s*$/m);
});

test('只有 main 會發布，PR 只跑測試', () => {
  const deploy = jobBlock('deploy');
  assert.match(deploy, /github\.ref == 'refs\/heads\/main'/);
  assert.match(deploy, /github\.event_name != 'pull_request'/);
});

test('發布權限只開在發布工作，全域只給讀取', () => {
  assert.match(wf, /^permissions:\n\s+contents: read\s*$/m);
  assert.doesNotMatch(jobBlock('test'), /pages:\s*write/);
  assert.match(jobBlock('deploy'), /pages:\s*write/);
});
