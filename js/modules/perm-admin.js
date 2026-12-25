// 後台「員工帳號」：新增、停用、改密碼，和用勾選設定每個人能用什麼
import { $, ask, esc, ic, toast } from '../core/ui.js';
import { AUTH, call } from '../core/auth.js';

// d＝主機回來的帳號和勾選表；edit＝打開中的那位（{} ＝新增）；on＝表單裡勾了哪些
let d = null, edit = null, on = new Set(), first = '', box = null;
export const permDirty = () => !!edit && stamp() !== first;
export function dropPermDraft() { d = null; edit = null; }
const form = () => $('pForm');
const field = n => { const f = form(); return f && f.elements[n] ? f.elements[n].value.trim() : ''; };
const stamp = () => JSON.stringify([field('user'), field('name'), field('role'), field('status'), field('pass'), [...on].sort()]);

export async function drawPermAdmin(el) {
  box = el; edit = null;
  el.innerHTML = '<div class="card"><div class="empty">讀取中…</div></div>';
  try { d = await call('perm-list'); }
  catch (e) {
    if (!AUTH.on || !el.isConnected) return;
    el.innerHTML = `<div class="card"><div class="empty">讀不到帳號：${esc(e.message)}<br><br><button class="btn" type="button">重試</button></div></div>`;
    el.querySelector('button').onclick = () => drawPermAdmin(el);
    return;
  }
  if (el.isConnected) list();
}

const allItems = () => d.groups.flatMap(g => g.items);
function list() {
  edit = null;
  const can = u => {
    if (u.role === '老闆') return '全部';
    const names = [...new Map(allItems().filter(i => u.perms.includes(i.key)).map(i => [i.key, i.name])).values()];
    return names.length ? names.join('、') : '<span class="err">什麼都沒勾，登入後看不到東西</span>';
  };
  box.innerHTML = `${d.off ? '<div class="card pad" style="margin-bottom:14px"><b class="err">勾選權限目前是關閉的，現在登入就能用。</b></div>' : ''}<div class="card mset"><div class="ch"><h2>員工帳號</h2><span class="sub">每個人各自勾，互不影響</span><div class="r"><button class="btn sm" type="button" data-u="">${ic('plus')}新增帳號</button></div></div>
   <div class="scroll"><table class="stack"><thead><tr><th>名字</th><th>狀態</th><th>可以用</th><th>最後登入</th><th></th></tr></thead><tbody>${d.users.map(u => `<tr><td data-l="名字"><div><div class="t">${esc(u.name)} ${u.role === '老闆' ? '<span class="tag">老闆</span>' : ''}</div><div class="s">${esc(u.user)}</div></div></td>
    <td data-l="狀態"><span class="pill ${u.status === '停用' ? 'bad' : 'ok'}">${esc(u.status)}</span></td><td data-l="可以用" class="pcan">${u.role === '老闆' ? '全部' : can(u).startsWith('<') ? can(u) : esc(can(u))}</td>
    <td data-l="最後登入" class="nowrap num">${esc(u.last || '還沒登入過')}</td><td data-l="" class="n"><button class="btn sm" type="button" data-u="${esc(u.user)}">設定</button></td></tr>`).join('')}</tbody></table></div></div>`;
  box.onclick = e => { const b = e.target.closest('[data-u]'); if (b) open(d.users.find(u => u.user === b.dataset.u) || {}); };
}

function open(u) {
  edit = u; on = new Set(u.perms || []); box.onclick = null;
  const isNew = !u.user, self = u.user === AUTH.me.user, opt = (list, v) => list.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
  box.innerHTML = `<form class="card mset" id="pForm" autocomplete="off"><div class="ch"><h2>${isNew ? '新增帳號' : esc(u.name)}</h2><span class="sub">${isNew ? '' : `帳號 ${esc(u.user)}`}</span><div class="r"><button class="btn sm" type="button" id="pNo">取消</button><button class="btn sm pri" type="submit">儲存</button></div></div>
   <div class="nadd"><div class="fgrid">
    ${isNew ? '<label>帳號（英文或數字）<input name="user" maxlength="20" autocapitalize="off" autocorrect="off" spellcheck="false"></label>' : ''}
    <label>名字<input name="name" maxlength="20" value="${esc(u.name || '')}"></label>
    ${self ? '' : `<label>身分<select name="role">${opt(d.roles, u.role || '員工')}</select></label><label>狀態<select name="status">${opt(['啟用', '停用'], u.status || '啟用')}</select></label>`}
    <label>${isNew ? '密碼（至少 6 個字）' : '重設密碼（不改就留空）'}<input name="pass" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div>
    <div class="s err" id="pErr" role="alert"></div></div>
   <div id="pBoss" class="pad" hidden><p>老闆身分全部都能用，不用勾。</p></div>
   <div id="pGrid"><div class="ptop"><b>能用什麼</b><span class="s">勾最左邊＝整排全選，再按一次＝整排取消</span></div>
    ${d.groups.map((g, k) => `<div class="prow"><label class="pg"><input type="checkbox" data-g="${k}"><span>${esc(g.name)}</span></label><div class="pi">${g.items.map(i => `<label><input type="checkbox" data-k="${esc(i.key)}"><span>${esc(i.name)}${i.kind === 'hide' ? '<sup>＊</sup>' : ''}</span></label>`).join('')}</div></div>`).join('')}
    <p class="hint" style="padding-top:12px">沒勾的，按鈕看不到，直接打網址也進不去。<br>有＊的是別人的網站，只能把按鈕藏起來；知道網址和密碼的人還是進得去。</p></div></form>`;
  const f = form(), role = () => (f.elements.role ? f.elements.role.value : u.role);
  const paint = () => {
    f.querySelectorAll('[data-k]').forEach(c => { c.checked = on.has(c.dataset.k); });
    f.querySelectorAll('[data-g]').forEach(c => { const it = d.groups[c.dataset.g].items, n = it.filter(i => on.has(i.key)).length; c.checked = n === it.length; c.indeterminate = n > 0 && n < it.length; });
    $('pGrid').hidden = role() === '老闆'; $('pBoss').hidden = role() !== '老闆';
  };
  paint(); first = stamp();
  f.onchange = async e => {
    const c = e.target;
    if (c.name === 'role') return paint();
    const items = c.dataset.k ? allItems().filter(i => i.key === c.dataset.k).slice(0, 1) : c.dataset.g ? d.groups[c.dataset.g].items : null;
    if (!items) return;
    // 整排：有任何一個沒勾就全選，否則全部取消（只勾一部分時按下去＝全選）
    const want = c.dataset.k ? c.checked : items.some(i => !on.has(i.key));
    for (const i of items) {
      if (!want) on.delete(i.key);
      else if (!on.has(i.key)) { if (i.warn) { paint(); if (!await ask(`真的要開放「${i.name}」？`, `勾了以後，這位員工${i.warn}`, '確定開放')) continue; } on.add(i.key); }
    }
    paint();
  };
  $('pNo').onclick = async () => { if (!permDirty() || await ask('放棄剛剛的修改？', '還沒儲存的都不會留下。', '放棄修改')) list(); };
  f.onsubmit = save;
  scrollTo(0, 0); (isNew ? f.elements.user : f.elements.name).focus({ preventScroll: true });
}

async function save(e) {
  e.preventDefault();
  const u = edit, isNew = !u.user, say = t => { $('pErr').textContent = t; if (t) scrollTo(0, 0); };
  const b = { user: isNew ? field('user').toLowerCase() : u.user, name: field('name'), role: field('role') || u.role, status: field('status') || u.status || '啟用', pass: field('pass'), perms: [...on], was: u.perms || [] };
  const bad = isNew && !/^[a-z0-9._-]{2,20}$/.test(b.user) ? '帳號請用 2～20 個英文字母或數字' : isNew && d.users.some(x => x.user === b.user) ? '這個帳號已經有人用了' : !b.name ? '請填名字'
    : isNew && !b.pass ? '新帳號要設密碼' : b.pass && b.pass.length < 6 ? '密碼至少 6 個字' : '';
  say(bad); if (bad) return;
  if (b.role === '老闆' && u.role !== '老闆' && !await ask('真的要給老闆身分？', `「${b.name}」會全部都能用，也能改其他人的帳號和權限。`, '確定')) return;
  const btn = form().querySelector('[type=submit]'); btn.disabled = true; btn.textContent = '儲存中…';
  try { d = await call('account-save', b); list(); toast(isNew ? '已新增帳號' : '已儲存，對方的按鈕最晚 10 分鐘內更新'); }
  catch (err) {
    if (!AUTH.on || !form()) return;
    btn.disabled = false; btn.textContent = '儲存'; say(err.message);
    if (err.code === 'CONFLICT' && await ask('別台剛改過這位員工的權限', '要重新載入最新的嗎？你剛剛的修改會不見。', '重新載入')) drawPermAdmin(box);
  }
}
