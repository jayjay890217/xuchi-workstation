// 業績：當日、當月、月份框
import { $, diff, esc, money, ymText } from '../core/ui.js';
import { columns, head, kpi, legend, monthBox, numbers, stamp, vsText } from './chart.js';

export const title = '業績';
export function draw(el, d, st, reload) {
  const sum = d.isNow ? '本月業績' : `${ymText(d.ym)}業績`, m = +d.ym.slice(5);
  el.innerHTML = head(title, stamp(d) + monthBox(d.ym)) + `<section class="kpis k3">
    ${kpi('今日業績', money(d.today.amt), `${d.today.count} 張工單`)}
    ${kpi(sum, money(d.amt), `${d.count} 張工單 · 比${vsText('上月', d)} ${diff(d.amt, d.prevAmt)}`)}
    ${kpi(d.isNow ? '本月未收款' : '該月未收款', money(d.unpaid.amt), `${d.unpaid.count} 張未結清（已含在業績裡）`)}</section>
   <div class="card"><div class="ch"><h2>每日業績</h2><div class="r">${legend(`${m} 月`, '上月同日')}</div></div><div class="chart" id="ch"></div>
   ${numbers(['日期', '業績', '上月同日'], d.days.map(x => [`${m}/${x.d}`, x.amt == null ? '—' : money(x.amt), x.prev == null ? '—' : money(x.prev)]))}</div>`;
  columns($('ch'), { labels: d.days.map(x => `${m}/${x.d}`), axis: d.days.map(x => x.d), cur: d.days.map(x => x.amt), prev: d.days.map(x => x.prev), fmt: money, names: ['業績', '上月同日'], label: `${ymText(d.ym)}每日業績` });
  $('ym').onchange = e => { if (e.target.value) { st.ym = e.target.value; reload(); } };
}
