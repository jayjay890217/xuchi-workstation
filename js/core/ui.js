// 共用小工具
export const $ = id => document.getElementById(id);
export const ic = n => `<svg class="i" aria-hidden="true"><use href="#${esc(n)}"/></svg>`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 無痕模式存不了，不影響使用 */ } },
};
export const money = n => (n < 0 ? '−' : '') + '$' + Math.abs(Math.round(n || 0)).toLocaleString();
export const pad = n => String(n).padStart(2, '0');
export const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
export const ymText = ym => `${+ym.slice(0, 4)} 年 ${+ym.slice(5)} 月`;

/** 跟比較期差多少；沒有比較資料就寫「無資料」，不寫 0% */
export function diff(a, b) {
  if (!b) return '<span>無資料</span>';
  const p = Math.round((a - b) / Math.abs(b) * 1000) / 10;
  return p === 0 ? '<span>一樣</span>' : `<span class="${p > 0 ? 'up' : 'dn'}">${p > 0 ? '▲' : '▼'} ${Math.abs(p)}%</span>`;
}

let timer = 0;
export function toast(text) {
  const t = $('toast');
  t.textContent = text; t.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => { t.hidden = true; }, 2600);
}

/** 確認視窗（自己畫的，不會被瀏覽器擋掉）。按確定回 true */
export function ask(title, text, yes) {
  return new Promise(done => {
    const d = document.createElement('dialog');
    d.className = 'ask';
    d.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="facts"><button class="btn" type="button" value="no" autofocus>取消</button><button class="btn pri" type="button" value="yes">${esc(yes)}</button></div>`;
    d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); };
    d.onclose = () => { d.remove(); done(d.returnValue === 'yes'); };
    document.body.append(d); d.showModal();
  });
}
