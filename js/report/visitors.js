// 來客：人數、每小時分布
import { $, diff, ymText } from '../core/ui.js';
import { columns, head, kpi, legend, monthBox, numbers, seg, stamp, vsText } from './chart.js';

export const title = '來客';
export function draw(el, d, st, reload) {
  const day = st.range === 'day', hrs = day ? d.todayHours : d.monthHours, prev = day ? null : d.prevHours, u = n => `${n.toLocaleString()} 位`;
  const top = hrs.reduce((a, b) => b.n > a.n ? b : a, hrs[0]);
  el.innerHTML = head(title, stamp(d) + monthBox(d.ym)) + `<section class="kpis k3">
    ${kpi('今日來客', `${d.today}<small>位</small>`, '同一位客人一天算一次')}
    ${kpi(d.isNow ? '本月來客' : `${ymText(d.ym)}來客`, `${d.month.toLocaleString()}<small>位</small>`, `比${vsText('上月', d)} ${diff(d.month, d.prevMonth)}`)}
    ${kpi(day ? '今日最多的時段' : '整月最多的時段', top.n ? `${top.h}–${top.h + 1}<small>點</small>` : '—', top.n ? `${top.n} 位客人` : '還沒有客人')}</section>
   <div class="card"><div class="ch"><h2>來客時間分布</h2>${seg('rg', [['month', '整月'], ['day', '今日']], day ? 'day' : 'month')}<div class="r">${legend(day ? '今日' : `${+d.ym.slice(5)} 月`, prev ? vsText('上月', d) : '')}</div></div><div class="chart" id="ch"></div>
   <p class="hint">時間是開單時間，沒開單的客人不在內。${!day && d.noTime ? `另有 ${d.noTime} 位時間不明。` : ''}</p>
   ${numbers(['時段', '來客', ...(prev ? [vsText('上月', d)] : [])], hrs.map((x, i) => [`${x.h}–${x.h + 1} 點`, u(x.n), ...(prev ? [u(prev[i].n)] : [])]))}</div>`;
  columns($('ch'), { labels: hrs.map(x => `${x.h}–${x.h + 1} 點`), axis: hrs.map(x => x.h + '點'), cur: hrs.map(x => x.n), prev: prev && prev.map(x => x.n), fmt: u, names: ['來客', d.isNow ? '上月同期' : '上月'], label: '每小時來客數' });
  $('rg').onclick = e => { const b = e.target.closest('button'); if (b) { st.range = b.dataset.k; draw(el, d, st, reload); } };
  $('ym').onchange = e => { if (e.target.value) { st.ym = e.target.value; st.range = 'month'; reload(); } };
}
