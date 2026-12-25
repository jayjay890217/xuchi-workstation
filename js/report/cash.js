// 收銀機實況：只能看
import { $, esc, money } from '../core/ui.js';
import { head, kpi, stamp } from './chart.js';

const when = t => { const m = /^\d{4}\D(\d{1,2})\D(\d{1,2})\s+(\d{1,2}:\d{2})/.exec(t || ''); return m ? `${+m[1]}/${+m[2]} ${m[3]}` : t; };

export const title = '收銀機實況';
export function draw(el, d, st, reload) {
  el.innerHTML = head(title, `${stamp(d)}<span class="pill ${d.online ? 'ok' : 'bad'}">${d.online ? '錢箱已連線' : '錢箱沒有連線'}</span><button class="btn sm" type="button" id="re">重新整理</button>`) + `<section class="kpis k3">
    ${kpi('抽屜應有現金', money(d.expected), `上次關帳留下 ${money(d.opening)}`)}
    ${kpi('收入', money(d.income), '上次關帳之後')}
    ${kpi('支出', money(d.expense), '上次關帳之後')}</section>
   <div class="card"><div class="ch"><h2>上次關帳後的收支</h2><span class="sub">${d.closedAt ? `上次關帳 ${esc(when(d.closedAt))}（${esc(d.closedBy)}）` : '還沒有關過帳'}</span></div>
   <div class="scroll"><table class="stack"><thead><tr><th>時間</th><th>項目</th><th>經手人</th><th class="n">金額</th></tr></thead><tbody>${d.txs.map(t => `<tr><td data-l="時間" class="num nowrap">${esc(when(t.time))}</td><td data-l="項目"><div><div class="t">${esc(t.category)}</div>${t.note ? `<div class="s">${esc(t.note)}</div>` : ''}</div></td><td data-l="經手人">${esc(t.staff)}</td><td data-l="金額" class="n num">${t.void ? `<span class="tag">作廢</span> <s>${money(t.amount)}</s>` : (t.type === '支出' ? '−' : '+') + money(t.amount)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">上次關帳後還沒有收支</td></tr>'}</tbody></table></div>
   <p class="hint" style="padding-top:12px">只算有記進錢箱的現金，所以不會等於業績。這裡只能看，不能開錢箱或改帳。</p></div>`;
  $('re').onclick = reload;
}
