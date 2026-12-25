// 啟動：登入 → 讀選單 → 依網址顯示畫面
import { $, ask, esc, toast } from './core/ui.js';
import { DEMO, DEMO_ROLE } from './core/api.js';
import { AUTH, isBoss, startAuth } from './core/auth.js';
import { MENU, catOf, drawMenu, firstReport, loadMenu, startMenu } from './modules/menu.js';
import { drawAccount } from './modules/account.js';
import { drawMenuAdmin, dropMenuDraft, menuDirty } from './modules/menu-admin.js';
import { drawPermAdmin, dropPermDraft, permDirty } from './modules/perm-admin.js';
import { isReport, leaveReport, openReport } from './report/index.js';

const allowed = k => MENU.cats.some(c => c.items.some(i => i.report === k));

function route() {
  if (!AUTH.on) return;
  const [, page, key] = location.hash.split('/'), el = $('page');
  MENU.view = '';
  if (page === 'me') { leaveReport(); drawAccount(el); }
  else if (page === 'admin' && isBoss()) {
    leaveReport();
    const staff = key === 'staff', tab = (href, name, on) => `<a href="${href}"${on ? ' class="on" aria-current="page"' : ''}>${name}</a>`;
    el.innerHTML = `<div class="hd"><h1>後台</h1><nav class="seg" aria-label="後台">${tab('#/admin', '分類設定', !staff)}${tab('#/admin/staff', '員工帳號', staff)}</nav></div><div></div>`;
    if (staff) drawPermAdmin(el.lastElementChild);
    else drawMenuAdmin(el.lastElementChild, async () => { await loadMenu(); drawMenu(); });
  } else {
    const k = isReport(key) && allowed(key) ? key : firstReport();
    if (k) { MENU.view = k; openReport(el, k); }
    else { leaveReport(); el.innerHTML = `<div class="card"><div class="empty">${MENU.cats.length ? '點上方的項目，會開新分頁' : '還沒開放功能，請找老闆'}</div></div>`; }
  }
  $('navAdmin').classList.toggle('on', page === 'admin' && isBoss());
  drawMenu();
}

function drawMe() {
  $('meName').textContent = AUTH.me.name; $('meAv').textContent = AUTH.me.name.slice(0, 1);
  $('navAdmin').hidden = !isBoss();
}

if (DEMO) {
  const staff = DEMO_ROLE === 'staff';
  $('demoBar').hidden = false;
  $('demoBar').innerHTML = `<b>預覽</b><span>報表數字是範例；上方的外部按鈕會打開真的系統。現在看的是${staff ? '員工' : '老闆'}畫面。</span><a href="?demo${staff ? '' : '=staff'}">${staff ? '換成老闆畫面' : '換成員工畫面'}</a>`;
}
startMenu(cat => {
  const r = cat.items.find(i => i.report);
  if (r && !(MENU.view && cat.items.some(i => i.report === MENU.view))) {
    if (location.hash === '#/report/' + r.report) route(); else location.hash = '#/report/' + r.report;
  } else drawMenu();
});
$('meBtn').addEventListener('click', () => { location.hash = '#/me'; });
// 員工權限改到一半按到別的地方：先問，不要默默丟掉
let here = location.hash, stay = false;
addEventListener('hashchange', async () => {
  if (stay) { stay = false; return; }
  if (AUTH.on && permDirty()) {
    const to = location.hash; stay = true; location.hash = here || '#/';
    if (!await ask('離開不儲存？', '這位員工的修改還沒儲存，離開就不會留下。', '離開')) return;
    dropPermDraft(); here = to; location.hash = to; return;
  }
  here = location.hash; route();
});
addEventListener('beforeunload', e => { if (AUTH.on && (menuDirty() || permDirty())) e.preventDefault(); });   // 後台改到一半就關掉，先問一聲
addEventListener('offline', () => toast('網路斷了'));
addEventListener('online', () => toast('網路恢復了'));

// 店腦整天開著：隔天清晨 5 點後、10 分鐘沒人用，就自動重新整理，拿到最新版本
const openedDay = new Date().toDateString(); let lastUse = Date.now();
['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { lastUse = Date.now(); }, { passive: true }));
setInterval(() => { const n = new Date(); if (n.toDateString() !== openedDay && n.getHours() >= 5 && Date.now() - lastUse > 600000 && navigator.onLine && !menuDirty() && !permDirty()) location.reload(); }, 60 * 1000);

async function refreshMenu() {
  try { await loadMenu(); } catch (e) {
    if (!AUTH.on) return false;
    $('page').innerHTML = `<div class="card"><div class="empty">讀不到選單：${esc(e.message)}<br><br><button class="btn" type="button">重試</button></div></div>`;
    $('page').querySelector('button').onclick = async () => { if (await refreshMenu()) route(); };
    return false;
  }
  return true;
}
await startAuth({
  enter: async () => { dropMenuDraft(); dropPermDraft(); drawMe(); if (await refreshMenu()) route(); },
  me: async () => { drawMe(); const v = MENU.view; await loadMenu(); if (v && !allowed(v)) route(); else drawMenu(); },
});
