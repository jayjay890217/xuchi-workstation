// 後台「分類設定」：新增、改名、改網址、排序、刪除。先改在草稿，按「儲存」才生效
import { $, ask, esc, ic, toast } from '../core/ui.js';
import { AUTH, call } from '../core/auth.js';

// saved＝主機上的、draft＝正在改的、edit＝打開中的表單 {c 第幾個分類, i 第幾個子分類（-1＝改分類本身）, isNew}
let S = null, box = null, onSaved = () => {};
const clone = o => JSON.parse(JSON.stringify(o));
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
export const menuDirty = () => !!S && (!!S.edit || JSON.stringify(S.draft) !== JSON.stringify(S.saved));
export function dropMenuDraft() { S = null; }

export async function drawMenuAdmin(el, saved) {
  box = el; onSaved = saved;
  if (S && S.user === AUTH.me.user && menuDirty()) return draw();   // 改到一半去看別頁，回來還在
  S = null; el.innerHTML = '<div class="card"><div class="empty">讀取中…</div></div>';
  try { take(await call('menu-cfg')); }
  catch (e) {
    if (!AUTH.on || !el.isConnected) return;
    el.innerHTML = `<div class="card"><div class="empty">讀不到分類設定：${esc(e.message)}<br><br><button class="btn" type="button">重試</button></div></div>`;
    el.querySelector('button').onclick = () => drawMenuAdmin(el, saved);
    return;
  }
  draw();
}
function take(j) { S = { user: AUTH.me.user, saved: j.cats, draft: clone(j.cats), icons: j.icons, meta: j.meta || {}, hasPrev: j.hasPrev, rev: j.rev, edit: null, err: '', busy: false }; }

const arrows = (c, i, first, last, name) => `<button class="btn sm sq" type="button" data-a="up" data-c="${c}" data-i="${i}" aria-label="${esc(name)} 往上"${first ? ' disabled' : ''}>↑</button><button class="btn sm sq" type="button" data-a="down" data-c="${c}" data-i="${i}" aria-label="${esc(name)} 往下"${last ? ' disabled' : ''}>↓</button>`;

function form() {
  const e = S.edit, isCat = e.i < 0, cat = S.draft[e.c], x = e.isNew ? (isCat ? { name: '', icon: 'ext' } : { name: '', url: '' }) : isCat ? cat : cat.items[e.i];
  const fixed = isCat ? x.id === 'report' : !!x.report, v = e.val || x;
  const what = isCat ? '分類' : '子分類';
  return `<form class="nadd" id="mForm" autocomplete="off"><b>${e.isNew ? '新增' : '修改'}${what}</b><div class="fgrid">
    <label${isCat || fixed ? ' class="full"' : ''}>名稱<input name="name" maxlength="${isCat ? 10 : 16}" value="${esc(v.name)}"></label>
    ${isCat || fixed ? '' : `<label>放在哪個分類<select name="cat">${S.draft.map((c, k) => c.id === 'report' ? '' : `<option value="${k}"${k === +(v.cat ?? e.c) ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="full">網址（可以先空著，按鈕會是灰色）<input name="url" value="${esc(v.url)}" placeholder="https://…" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false"></label>`}
    ${isCat ? `<fieldset class="full icons"><legend>圖示</legend>${S.icons.map((n, k) => `<label title="圖示 ${k + 1}"><input type="radio" name="icon" value="${esc(n)}" aria-label="圖示 ${k + 1}"${n === v.icon ? ' checked' : ''}>${ic(n)}</label>`).join('')}</fieldset>` : ''}</div>
    <div class="s${S.err ? ' err' : ''}" role="alert">${esc(S.err)}</div>
    <div class="facts"><button class="btn sm pri" type="submit">完成</button><button class="btn sm" type="button" data-a="cancel">取消</button>${e.isNew || fixed ? '' : `<button class="btn sm del" type="button" data-a="del">刪除這個${what}</button>`}</div></form>`;
}

function draw() {
  const D = S.draft, e = S.edit, changed = JSON.stringify(D) !== JSON.stringify(S.saved), at = (c, i) => e && !e.isNew && e.c === c && e.i === i;
  const note = e ? '先按「完成」或「取消」，才能儲存' : changed ? '有修改還沒儲存' : S.meta.at ? `上次修改 ${S.meta.at}（${S.meta.by}）` : '目前是預設的分類';
  box.innerHTML = `<div class="card mset"><div class="ch"><h2>分類設定</h2><span class="sub">${esc(note)}</span><div class="r">
     ${S.hasPrev && !changed && !e ? '<button class="btn sm" type="button" data-a="undo">還原上一版</button>' : ''}${changed && !e ? '<button class="btn sm" type="button" data-a="reset">放棄修改</button>' : ''}
     <button class="btn sm" type="button" data-a="newcat">${ic('plus')}新增分類</button><button class="btn sm pri" type="button" data-a="save"${changed && !e && !S.busy ? '' : ' disabled'}>${S.busy ? '儲存中…' : '儲存'}</button></div></div>
   ${e && e.isNew && e.i < 0 ? form() : ''}
   ${D.map((c, ci) => { const rep = c.id === 'report'; return `<section class="mcat"><div class="mrow mhead"><span class="mic">${ic(c.icon)}</span><div class="mt"><b>${esc(c.name)}</b>${rep ? '<span class="s">固定在最上方</span>' : c.items.length ? '' : '<span class="s">沒有子分類，左側不會顯示</span>'}</div>
      <div class="mact">${rep ? '' : `<button class="btn sm" type="button" data-a="newitem" data-c="${ci}">${ic('plus')}子分類</button>${arrows(ci, -1, ci === 1, ci === D.length - 1, c.name)}`}<button class="btn sm" type="button" data-a="edit" data-c="${ci}" data-i="-1">修改</button></div></div>
     ${at(ci, -1) ? form() : ''}
     ${c.items.map((x, i) => `<div class="mrow"><span class="mic"></span><div class="mt"><span>${esc(x.name)}</span><span class="s">${x.report ? '工作台內的報表' : x.url ? esc(host(x.url)) : '尚未設定網址'}</span></div><div class="mact">${arrows(ci, i, !i, i === c.items.length - 1, x.name)}<button class="btn sm" type="button" data-a="edit" data-c="${ci}" data-i="${i}">修改</button></div></div>${at(ci, i) ? form() : ''}`).join('')}
     ${e && e.isNew && e.i >= 0 && e.c === ci ? form() : ''}</section>`; }).join('')}</div>`;
  const f = $('mForm');
  if (f) { f.onsubmit = done; f.scrollIntoView({ block: 'nearest' }); if (!S.err || e.focus) { f.elements.name.focus({ preventScroll: true }); } }
  box.firstElementChild.onclick = click;
}

const read = f => ({ name: f.elements.name.value.trim(), url: f.elements.url ? f.elements.url.value.trim() : '', icon: f.elements.icon ? f.elements.icon.value : '', cat: f.elements.cat ? +f.elements.cat.value : S.edit.c });
function done(ev) {
  ev.preventDefault();
  const e = S.edit, v = read(ev.target), isCat = e.i < 0;
  if (v.url && !/^[a-z][a-z0-9+.-]*:/i.test(v.url)) v.url = 'https://' + v.url;   // 只打 www.… 就幫忙補
  const same = isCat ? S.draft.some((c, k) => c.name === v.name && (e.isNew || k !== e.c))
    : S.draft[v.cat].items.some((x, k) => x.name === v.name && (e.isNew || v.cat !== e.c || k !== e.i));
  S.err = !v.name ? '請填名稱' : same ? `已經有「${v.name}」了，請換一個名稱` : v.url && !/^(https?|shortcuts):\/\/[^\s/]\S*$/i.test(v.url) ? '網址要以 https:// 開頭，中間不能有空白' : '';
  if (S.err) { e.val = v; return draw(); }
  if (isCat) { if (e.isNew) S.draft.push({ name: v.name, icon: v.icon, items: [] }); else Object.assign(S.draft[e.c], { name: v.name, icon: v.icon }); }
  else {
    const x = e.isNew ? { name: v.name, url: v.url } : S.draft[e.c].items[e.i];
    x.name = v.name; if (!x.report) x.url = v.url;
    if (e.isNew) S.draft[v.cat].items.push(x);
    else if (v.cat !== e.c) { S.draft[e.c].items.splice(e.i, 1); S.draft[v.cat].items.push(x); }
  }
  S.edit = null; draw();
}

async function click(ev) {
  const b = ev.target.closest('[data-a]'); if (!b || S.busy) return;
  const a = b.dataset.a, c = +b.dataset.c, i = +b.dataset.i, D = S.draft;
  if (S.edit && !['cancel', 'del'].includes(a)) return toast('先按「完成」或「取消」');
  if (a === 'cancel') { S.edit = null; S.err = ''; return draw(); }
  if (a === 'newcat') { S.edit = { c: -1, i: -1, isNew: true }; S.err = ''; return draw(); }
  if (a === 'newitem') { S.edit = { c, i: 0, isNew: true }; S.err = ''; return draw(); }
  if (a === 'edit') { S.edit = { c, i }; S.err = ''; return draw(); }
  if (a === 'up' || a === 'down') {
    const list = i < 0 ? D : D[c].items, from = i < 0 ? c : i, to = from + (a === 'up' ? -1 : 1);
    [list[from], list[to]] = [list[to], list[from]]; draw();
    const again = box.querySelector(`[data-a=${a}][data-c="${i < 0 ? to : c}"][data-i="${i < 0 ? -1 : to}"]`);
    if (again && !again.disabled) again.focus();
    return;
  }
  if (a === 'del') {
    const e = S.edit, cat = D[e.c], x = e.i < 0 ? cat : cat.items[e.i];
    const n = e.i < 0 && cat.items.length ? `裡面 ${cat.items.length} 個子分類（${cat.items.map(k => k.name).join('、')}）會一起刪掉。` : '';
    if (!await ask(`刪除「${x.name}」？`, n + '只是從工作台拿掉按鈕，那個系統和資料都不會動。按「儲存」才會生效。', '刪除')) return;
    if (e.i < 0) D.splice(e.c, 1); else cat.items.splice(e.i, 1);
    S.edit = null; S.err = ''; return draw();
  }
  if (a === 'reset') { if (await ask('放棄剛剛的修改？', '會回到上次儲存的樣子。', '放棄修改')) { S.draft = clone(S.saved); draw(); } return; }
  if (a === 'undo' && !await ask('還原上一版？', '會換回上一次儲存前的分類，馬上生效。再按一次可以換回來。', '還原')) return;
  if (a !== 'save' && a !== 'undo') return;
  S.busy = true; draw();
  try {
    take(await call(a === 'save' ? 'menu-save' : 'menu-undo', { rev: S.rev, ...(a === 'save' ? { cats: S.draft } : {}) }));
    if (box.isConnected) draw();
    await onSaved(); toast(a === 'save' ? '已儲存，其他裝置最晚 10 分鐘內更新' : '已還原上一版');
  } catch (e) {
    if (!AUTH.on || !S) return;
    S.busy = false; if (box.isConnected) draw();
    if (e.code !== 'CONFLICT') return toast(e.message);
    if (await ask('別台剛改過分類設定', '要重新載入最新的嗎？你剛剛的修改會不見，要重做一次。', '重新載入')) { S = null; drawMenuAdmin(box, onSaved); }
  }
}
