// 上線天數計算（index.html 內嵌 script）的行為測試。
// 執行：node --test（在 repo 根目錄）
// 做法：把頁面上那段 <script> 原文抽出來，放進 vm 沙盒、換掉 Date 與 DOM，
// 不連外、不開瀏覽器、不改正式程式。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

const htmlPath = new URL('../index.html', import.meta.url);
const html = readFileSync(htmlPath, 'utf8');

function extractScript() {
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m, 'index.html 找不到內嵌 <script>');
  return m[1];
}

function staticText(id) {
  const m = html.match(new RegExp(`id="${id}">([^<]*)<`));
  assert.ok(m, `找不到 #${id}`);
  return m[1];
}

// 在沙盒裡以指定的「現在」執行頁面 script，回傳兩個欄位最後的文字
function runAt(nowArgs) {
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(...nowArgs);
      else super(...args);
    }
  }
  const nodes = {
    'uptime-days': { textContent: staticText('uptime-days') },
    'uptime-src': { textContent: staticText('uptime-src') },
  };
  const ctx = {
    Date: FakeDate,
    Math,
    document: { getElementById: (id) => nodes[id] || null },
  };
  vm.runInNewContext(extractScript(), ctx);
  return { days: nodes['uptime-days'].textContent, src: nodes['uptime-src'].textContent };
}

test('頁面寫死的快照值與起算日一致（關掉 JavaScript 時看到的數字要對）', () => {
  const days = staticText('uptime-days');
  const src = staticText('uptime-src');
  const m = src.match(/自 (\d{4})-(\d{2})-(\d{2}) 起算，截至 (\d{4})-(\d{2})-(\d{2}) 計 (\d+) 天/);
  assert.ok(m, `快照說明文字格式變了：${src}`);
  const start = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const until = Date.UTC(+m[4], +m[5] - 1, +m[6]);
  const expected = Math.round((until - start) / 86400000);
  assert.equal(+m[7], expected, '快照天數與兩個日期相減不符');
  assert.equal(days, `${expected}＋`, '大數字與說明文字的天數不一致');
});

test('script 的起算日與頁面寫的起算日一致', () => {
  const s = extractScript();
  const m = s.match(/new Date\((\d{4}),\s*(\d+),\s*(\d+)\)/);
  assert.ok(m);
  const iso = `${m[1]}-${String(+m[2] + 1).padStart(2, '0')}-${String(+m[3]).padStart(2, '0')}`;
  assert.ok(staticText('uptime-src').includes(iso), `script 起算日 ${iso} 與頁面文字不一致`);
  assert.ok(s.includes(`自 ${iso} 起算`), 'script 內輸出文字的起算日與 new Date 不一致');
});

test('2026-09-17 當天即時計算出 196 天，與快照相同', () => {
  const r = runAt([2026, 8, 17, 12, 0, 0]);
  assert.equal(r.days, '196＋');
  assert.equal(r.src, '自 2026-03-05 起算，今天即時計算為 196 天。');
});

test('剛過午夜也算整天：2026-03-06 00:00:01 是第 1 天', () => {
  assert.equal(runAt([2026, 2, 6, 0, 0, 1]).days, '1＋');
});

test('超過一千天會加千分位', () => {
  // 2026-03-05 + 1234 天 = 2029-07-21
  assert.equal(runAt([2029, 6, 21, 9, 0, 0]).days, '1,234＋');
});

test('電腦時鐘早於起算日：不覆蓋，維持快照值', () => {
  const before = staticText('uptime-days');
  const r = runAt([2025, 0, 1]);
  assert.equal(r.days, before);
  assert.equal(r.src, staticText('uptime-src'));
});

test('起算日當天（0 天）：不覆蓋，維持快照值', () => {
  assert.equal(runAt([2026, 2, 5, 18, 0, 0]).days, staticText('uptime-days'));
});

test('頁面元素不見時不會拋錯', () => {
  const ctx = { Date, Math, document: { getElementById: () => null } };
  assert.doesNotThrow(() => vm.runInNewContext(extractScript(), ctx));
});

// 訪客在有夏令時間的時區（例如美東），起算日到今天之間少了 1 小時，
// Math.floor 會在每天 00:00~01:00 少算一天。台灣沒有夏令時間不受影響。
// 這是已知小瑕疵，依任務規則只記錄不修，故標成 todo（不讓測試失敗）。
test('夏令時間時區午夜後一小時內天數正確', { todo: '已知瑕疵：美東等夏令時區每天 00:00~01:00 少算一天' }, () => {
  const code = `
    import vm from 'node:vm';
    import { readFileSync } from 'node:fs';
    const html = readFileSync(${JSON.stringify(htmlPath.pathname)}, 'utf8');
    const src = html.match(/<script>([\\s\\S]*?)<\\/script>/)[1];
    const R = Date;
    class D extends R { constructor(...a) { a.length ? super(...a) : super(2026, 8, 17, 0, 30); } }
    const n = { 'uptime-days': {}, 'uptime-src': {} };
    vm.runInNewContext(src, { Date: D, Math, document: { getElementById: (i) => n[i] } });
    process.stdout.write(String(n['uptime-days'].textContent));
  `;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', code], {
    env: { ...process.env, TZ: 'America/New_York' },
  }).toString();
  assert.equal(out, '196＋');
});
