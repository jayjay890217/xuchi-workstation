// 店內報表：依子分類載入對應的報表
import { call, AUTH } from '../core/auth.js';
import { esc, thisMonth } from '../core/ui.js';
import * as sales from './sales.js';
import * as visitors from './visitors.js';
import * as mix from './mix.js';
import * as cash from './cash.js';

const REPORTS = { sales, visitors, mix, cash };
const st = {};            // 每個報表記住自己選的月份、切換
let seq = 0, last = null; // seq：切太快時，只畫最後點的那個
export const isReport = k => Object.hasOwn(REPORTS, k);

/** quiet＝背景更新：畫面先留著，讀不到也不換掉（看「資料時間」就知道是幾點的） */
export async function openReport(el, key, quiet) {
  const me = ++seq, R = REPORTS[key], s = st[key] ||= { ym: thisMonth() }, reload = () => openReport(el, key);
  if (!quiet && (!last || last.key !== key)) el.innerHTML = `<div class="hd"><h1>${esc(R.title)}</h1></div><div class="card"><div class="empty">讀取中…</div></div>`;
  if (!quiet) last = null;
  try {
    const d = await call('report', { name: key, ym: s.ym });
    if (me !== seq) return;
    last = { el, key, at: Date.now(), draw: () => R.draw(el, d, s, reload) }; last.draw();
  } catch (e) {
    if (me !== seq || !AUTH.on || (quiet && e.code !== 'PERM')) return;
    last = null;
    el.innerHTML = `<div class="hd"><h1>${esc(R.title)}</h1></div><div class="card"><div class="empty">讀不到資料：${esc(e.message)}<br><br><button class="btn" type="button">重試</button></div></div>`;
    el.querySelector('button').onclick = reload;
  }
}
export function leaveReport() { seq++; last = null; }
// 收銀機每分鐘更新一次；切回這個分頁時，超過一分鐘的報表也更新。正在看數字表或選月份時不打斷
const refresh = () => {
  if (!last || !AUTH.on || document.hidden || !navigator.onLine || Date.now() - last.at < 55000) return;
  if (last.el.querySelector('details[open]') || last.el.contains(document.activeElement) && document.activeElement.id === 'ym') return;
  openReport(last.el, last.key, true);
};
setInterval(() => { if (last && last.key === 'cash') refresh(); }, 60 * 1000);
document.addEventListener('visibilitychange', refresh);
// 轉向或改視窗大小時重畫，圖才會剛好
let t = 0, w = innerWidth;
addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (last && innerWidth !== w) { w = innerWidth; last.draw(); } }, 150); });
