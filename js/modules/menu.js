// 左側分類、上方子分類。內容由主機給（已經照帳號權限過濾），這裡只負責畫
import { $, esc, ic, store, toast } from '../core/ui.js';
import { call } from '../core/auth.js';
import { DEMO } from '../core/api.js';

export const MENU = { cats: [], cat: '', view: '' };
const okUrl = u => /^(https?|shortcuts):\/\//i.test(u || '');
export const catOf = id => MENU.cats.find(c => c.id === id);
export const firstReport = () => { const c = MENU.cats.find(x => x.items.some(i => i.report)); return c ? c.items.find(i => i.report).report : ''; };

export async function loadMenu() {
  MENU.cats = (await call('menu-get')).cats.filter(c => c.items.length);
  if (!catOf(MENU.cat)) MENU.cat = MENU.cats.length ? MENU.cats[0].id : '';
}

export function drawMenu() {
  $('cats').innerHTML = MENU.cats.map(c =>
    `<a href="#" data-cat="${esc(c.id)}" title="${esc(c.name)}"${c.id === MENU.cat ? ' class="on" aria-current="true"' : ''}>${ic(c.icon || 'ext')}<span class="lb">${esc(c.name)}</span></a>`).join('');
  const cat = catOf(MENU.cat);
  $('subs').innerHTML = !cat ? '' : cat.items.map(i => {
    if (i.report) { const on = i.report === MENU.view; return `<a class="sub${on ? ' on' : ''}" href="#/report/${esc(i.report)}"${on ? ' aria-current="page"' : ''}>${esc(i.name)}</a>`; }
    if (!okUrl(i.url)) return `<button class="sub off" type="button" data-nourl="${esc(i.name)}">${esc(i.name)}</button>`;
    return `<a class="sub link" href="${esc(i.url)}" target="xc_${esc(i.id)}" rel="noopener" data-item="${esc(i.id)}">${esc(i.name)}${ic('ext')}</a>`;
  }).join('');
  // 手機放不下時，把選到的那個捲到看得見的地方
  const box = $('subs'), on = box.querySelector('.on');
  box.scrollLeft = on ? on.offsetLeft - box.offsetLeft - 40 : 0;
}

/** 認工作台登入的系統：先開好分頁，再拿一次性通行證帶過去，不用重新登入 */
async function openSso(item) {
  const w = window.open('about:blank', 'xc_' + item.id);
  if (!w) return toast('分頁被擋住了，請允許這個網頁開新視窗');
  try { const { ticket } = await call('ticket', { app: item.id }); w.location.href = item.url + (item.url.includes('?') ? '&' : '?') + 'ticket=' + ticket; }
  catch (e) { w.close(); toast(e.message); }
}

export function startMenu(onCat) {
  const app = $('app'), narrow = matchMedia('(max-width:860px)');
  const open = v => app.classList.toggle('open', v);
  if (store.get('xc-mini', 0) === 1) app.classList.add('mini');
  $('hb').addEventListener('click', () => {
    if (narrow.matches) return open(!app.classList.contains('open'));
    store.set('xc-mini', app.classList.toggle('mini') ? 1 : 0);
  });
  $('close').addEventListener('click', () => open(false));
  $('shade').addEventListener('click', () => open(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  narrow.addEventListener('change', () => open(false));
  addEventListener('hashchange', () => open(false));
  $('cats').addEventListener('click', e => {
    const a = e.target.closest('[data-cat]'); if (!a) return;
    e.preventDefault(); MENU.cat = a.dataset.cat; open(false); onCat(catOf(MENU.cat));
  });
  $('subs').addEventListener('click', e => {
    const no = e.target.closest('[data-nourl]');
    if (no) return toast(`「${no.dataset.nourl}」尚未設定網址`);
    const a = e.target.closest('[data-item]'); if (!a) return;
    const item = catOf(MENU.cat).items.find(i => i.id === a.dataset.item);
    if (item.sso && !DEMO) { e.preventDefault(); openSso(item); }
  });
}
