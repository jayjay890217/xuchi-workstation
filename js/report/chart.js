// 直條圖：本期＝藍色直條，比較期＝灰線（同一個刻度）；滑過或點一下看數字
import { esc } from '../core/ui.js';

/** 刻度間隔：只用 1、2、5 的倍數，看起來才是整數 */
const stepOf = v => { const p = 10 ** Math.floor(Math.log10(Math.max(1, v))); return [1, 2, 5, 10].map(k => k * p).find(k => k >= v); };
const short = v => v >= 10000 ? Math.round(v / 1000) / 10 + '萬' : v.toLocaleString();

/** labels 每欄名稱；cur／prev 數值（null＝還沒到、沒資料）；fmt 數字格式；names [本期, 比較期]；label 圖的說明 */
export function columns(el, { labels, axis, cur, prev, fmt, names, label }) {
  const small = el.clientWidth < 560, W = small ? 420 : 1000, H = small ? 240 : 300, L = 48, R = 6, T = 12, B = 28;
  const all = [...cur, ...(prev || [])].filter(v => v != null);
  const top = Math.max(1, ...all), gap = stepOf(top / 4), ticks = Math.ceil(top / gap), mx = gap * ticks;
  const n = labels.length, cw = (W - L - R) / n, y = v => T + (H - T - B) * (1 - v / mx), x = i => L + cw * (i + .5);
  let g = '';
  for (let k = 0; k <= ticks; k++) { const v = gap * k, yy = y(v); g += `<line class="g" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 8}" y="${yy + 4}" text-anchor="end">${short(v)}</text>`; }
  const step = Math.ceil(n / (small ? 7 : 16));
  (axis || labels).forEach((t, i) => { if (i % step === 0) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(t)}</text>`; });
  const bw = Math.min(24, cw * .66);
  cur.forEach((v, i) => {
    if (!v) return;
    const x0 = x(i) - bw / 2, y1 = y(v), y0 = y(0), r = Math.min(4, bw / 2, y0 - y1);
    g += `<path class="b1" d="M${x0},${y0}V${y1 + r}Q${x0},${y1} ${x0 + r},${y1}H${x0 + bw - r}Q${x0 + bw},${y1} ${x0 + bw},${y1 + r}V${y0}Z"/>`;
  });
  if (prev) g += `<polyline class="l0" points="${prev.map((v, i) => v == null ? '' : `${x(i)},${y(v)}`).filter(Boolean).join(' ')}"/>`;
  const line = i => [labels[i], ...(cur[i] == null ? [] : [`${names[0]} ${fmt(cur[i])}`]), ...(prev && prev[i] != null ? [`${names[1]} ${fmt(prev[i])}`] : [])];
  labels.forEach((t, i) => { g += `<rect class="hit" data-i="${i}" tabindex="-1" x="${L + cw * i}" y="${T}" width="${cw}" height="${H - T - B}"/>`; });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${g}</svg><div class="tip" hidden></div>`;
  const tip = el.querySelector('.tip');
  const show = e => {
    const h = e.target.closest('.hit'); if (!h) { tip.hidden = true; return; }
    tip.innerHTML = line(+h.dataset.i).map((t, k) => k ? esc(t) : `<b>${esc(t)}</b>`).join('<br>'); tip.hidden = false;
    const a = h.getBoundingClientRect(), b = el.getBoundingClientRect(), mid = a.left - b.left + a.width / 2;
    tip.style.left = Math.max(4, Math.min(b.width - tip.offsetWidth - 4, mid - tip.offsetWidth / 2)) + 'px'; tip.style.top = '4px';
  };
  el.onpointermove = show; el.onpointerdown = show; // 手指放開也算離開，所以觸控時留著，點別處才換
  el.onpointerleave = e => { if (e.pointerType !== 'touch') tip.hidden = true; };
}

export const legend = (a, b) => `<div class="lg"><span><i></i>${esc(a)}</span>${b ? `<span><i class="ln"></i>${esc(b)}</span>` : ''}</div>`;
/** 圖表下面的「看數字」表格 */
export const numbers = (heads, rows) => `<details class="nums"><summary>看數字</summary><div class="scroll"><table><thead><tr>${heads.map((h, i) => `<th${i ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="num${i ? ' n' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
export const kpi = (name, value, note) => `<div class="card kpi"><div class="h">${esc(name)}</div><b class="num">${value}</b><div class="d">${note}</div></div>`;
export const head = (title, right) => `<div class="hd"><h1>${esc(title)}</h1><div class="r">${right || ''}</div></div>`;
/** 比較的說明：本月還沒過完＝比到同一天 */
export const vsText = (name, d) => d.cut > 0 ? `${name}同期（1–${d.cut} 日）` : d.isNow ? `${name}同期` : name;
export const stamp = d => `<span class="s at">資料時間 ${esc(String(d.at || '').slice(11, 16))}</span>`;
export const monthBox = ym => `<label class="fld">月份<input type="month" id="ym" value="${esc(ym)}" max="${new Date().toLocaleDateString('sv').slice(0, 7)}" required></label>`;
export const seg = (id, list, on) => `<div class="seg" id="${id}">${list.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === on}"${k === on ? ' class="on"' : ''}>${esc(t)}</button>`).join('')}</div>`;
