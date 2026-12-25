// 業績分布：技師／商品類別／門市與店家叫貨，跟上月或去年比
import { $, diff, esc, money, ymText } from '../core/ui.js';
import { head, monthBox, numbers, seg, stamp, vsText } from './chart.js';

export const title = '業績分布';
const BY = [['tech', '技師'], ['cat', '商品類別'], ['src', '門市／店家叫貨']], TOP = 12;   // 類別很多，圖只畫前 12 名，其餘合成一條；「看數字」裡是全部
function shorten(all) {
  const rows = all.filter(r => !r.gap), gap = all.filter(r => r.gap), rest = rows.slice(TOP);
  if (rest.length < 2) return all;
  const add = k => rest.some(r => r[k] != null) ? rest.reduce((a, r) => a + (r[k] || 0), 0) : null;
  return [...rows.slice(0, TOP), { name: `其他 ${rest.length} 類`, amt: add('amt'), prev: add('prev'), year: add('year') }, ...gap];
}
export function draw(el, d, st, reload) {
  const VS = [['prev', d.isNow ? '上月同期' : '上月'], ['year', d.isNow ? '去年同期' : '去年同月']];
  const by = st.by || 'tech', vs = st.vs || 'prev', vsName = vs === 'prev' ? vsText('上月', d) : d.isNow ? vsText('去年', d) : '去年同月', full = d[by], rows = shorten(full);
  const has = rows.some(r => r[vs] != null), mx = Math.max(1, ...rows.flatMap(r => [r.amt, r[vs] || 0]));
  const total = d.total.amt, base = d.total[vs], w = v => Math.max(0, v / mx * 100).toFixed(1) + '%';
  el.innerHTML = head(title, stamp(d) + monthBox(d.ym)) + `<div class="card"><div class="ch">${seg('by', BY, by)}<div class="r">${seg('vs', VS, vs)}</div></div>
   <div class="ch"><h2 class="num">合計 ${money(total)}</h2><span class="sub">比${vsName} ${diff(total, base)}${base && !has ? `，${vs === 'year' ? '去年' : '上月'}的舊資料沒有分${BY.find(b => b[0] === by)[1]}` : ''}</span><div class="r"><div class="lg"><span><i></i>${esc(ymText(d.ym))}</span>${has ? `<span><i class="p"></i>${vsName}</span>` : ''}</div></div></div>
   <div class="mix">${rows.map(r => `<div class="mx"><span class="nm">${esc(r.name)}</span><span class="bars" aria-hidden="true"><i style="width:${w(r.amt)}"></i>${r[vs] != null ? `<i class="p" style="width:${w(r[vs])}"></i>` : ''}</span><span class="v num">${money(r.amt)}</span><span class="df num">${r[vs] === 0 && r.amt ? '新增' : diff(r.amt, r[vs])}</span></div>`).join('') || '<div class="empty">這個月還沒有工單</div>'}</div>
   ${numbers([BY.find(b => b[0] === by)[1], '業績', '佔比', vsName], full.map(r => [r.name, money(r.amt), (total ? r.amt / total * 100 : 0).toFixed(1) + '%', r[vs] == null ? '無資料' : money(r[vs])]))}</div>`;
  for (const k of ['by', 'vs']) $(k).onclick = e => { const b = e.target.closest('button'); if (b) { st[k] = b.dataset.k; draw(el, d, st, reload); } };
  $('ym').onchange = e => { if (e.target.value) { st.ym = e.target.value; reload(); } };
}
