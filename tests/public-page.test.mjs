// 對外公開頁的發布前檢查：這個 repo 一推上 main 就會公開在 GitHub Pages，
// 所以「零外部連線」「不夾帶個資與金鑰」「舊網址仍能導回首頁」是推送前就要守住的行為。
// 執行：node --test（在 repo 根目錄）。只讀檔，不連外。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const index = read('index.html');
const subpages = readdirSync(path.join(root, 'pages')).filter((f) => f.endsWith('.html'));
const publicFiles = ['index.html', ...subpages.map((f) => `pages/${f}`), 'assets/snapshot.json'];

test('首頁零外部連線：沒有外部資源載入', () => {
  // SVG 命名空間字串不是連線，排除
  const urls = [...index.matchAll(/(?:https?:)?\/\/[^\s"'()<>]+/g)]
    .map((m) => m[0])
    .filter((u) => !/^http:\/\/www\.w3\.org\/\d{4}\/(svg|xlink)/.test(u));
  assert.deepEqual(urls, [], `出現外部網址：${urls.join(', ')}`);
  assert.doesNotMatch(index, /<(link|iframe|embed|object)\b/i, '不該有 link/iframe/embed/object');
  assert.doesNotMatch(index, /<script\b[^>]*\bsrc=/i, '不該載入外部 script');
  assert.doesNotMatch(index, /@import/i, '不該有 CSS @import');
  assert.doesNotMatch(index, /\bfetch\s*\(|XMLHttpRequest|navigator\.sendBeacon|new\s+WebSocket/,
    '不該有任何連線用的 JavaScript');
});

test('首頁 JavaScript 只有一段且只做天數計算', () => {
  const scripts = [...index.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 1);
  assert.match(scripts[0][1], /uptime-days/);
  assert.doesNotMatch(index, /\son[a-z]+\s*=/i, '不該有 onclick 等行內事件');
});

test('公開檔案不夾帶 email、手機號碼、金鑰樣式字串', () => {
  const patterns = [
    ['email', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
    ['台灣手機', /09\d{2}[-\s]?\d{3}[-\s]?\d{3}/],
    ['市話', /\(0\d\)\s?\d{4}-?\d{4}/],
    ['Tailscale／內網 IP', /\b(100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])|192\.168|10)\.\d{1,3}\.\d{1,3}(\.\d{1,3})?\b/],
    ['API 金鑰樣式', /\b(sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|xox[abp]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,})\b/],
    ['Discord／LINE token 樣式', /\b[A-Za-z0-9_-]{24,}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27,}\b/],
  ];
  for (const f of publicFiles) {
    const text = read(f);
    for (const [name, re] of patterns) {
      const hit = text.match(re);
      assert.equal(hit, null, `${f} 出現疑似${name}：${hit && hit[0]}`);
    }
  }
});

test('舊子頁都導回首頁，且導向目標存在', () => {
  assert.ok(subpages.length > 0);
  for (const f of subpages) {
    const text = read(`pages/${f}`);
    const meta = text.match(/<meta http-equiv="refresh" content="0;\s*url=([^"]+)">/i);
    assert.ok(meta, `${f} 缺少自動轉址`);
    const link = text.match(/<a href="([^"]+)">/);
    assert.ok(link, `${f} 缺少手動點擊連結（關掉自動轉址時的備援）`);
    for (const target of [meta[1], link[1]]) {
      assert.ok(!/^[a-z]+:/i.test(target) && !target.startsWith('//'), `${f} 轉到外部網址 ${target}`);
      assert.ok(existsSync(path.resolve(root, 'pages', target)), `${f} 轉址目標 ${target} 不存在`);
      assert.equal(path.resolve(root, 'pages', target), path.join(root, 'index.html'));
    }
  }
});

test('首頁基本中繼資料：語系、字元編碼、手機版 viewport', () => {
  assert.match(index, /<html[^>]*lang="zh-Hant/);
  assert.match(index, /<meta charset="UTF-8">/i);
  assert.match(index, /<meta name="viewport"[^>]*width=device-width/);
});

test('快照日期全頁一致：首屏、數字卡、頁尾、上線天數寫的是同一天', () => {
  const badge = index.match(/本頁數字截至 (\d{4}-\d{2}-\d{2}) 實測/);
  assert.ok(badge, '首屏找不到「本頁數字截至 YYYY-MM-DD 實測」');
  const asof = badge[1];
  const cards = [...index.matchAll(/<div class="stat-src">(\d{4}-\d{2}-\d{2}) 實測/g)].map((m) => m[1]);
  assert.ok(cards.length >= 5, '數字卡的實測日期太少，格式可能變了');
  for (const d of cards) assert.equal(d, asof, `有數字卡寫 ${d} 實測，跟首屏 ${asof} 不同`);
  const [y, mo, d] = asof.split('-');
  assert.ok(index.includes(`本頁為 ${y} 年 ${mo} 月 ${d} 日快照`), '頁尾快照日期跟首屏不同');
  assert.ok(index.includes(`截至 ${asof} 計`), '上線天數的截止日跟首屏不同');
});

test('已停用的 Hermes（2026-10-16 停用）不再當成現役大腦出現', () => {
  assert.doesNotMatch(index, /Hermes/i);
  assert.doesNotMatch(index, /兩顆/);
});
