// 我的帳號：登出；改密碼只有老闆有（主機也會擋）
import { $, ask, esc, ic, toast } from '../core/ui.js';
import { AUTH, call, renew, showGate } from '../core/auth.js';
import { DEMO } from '../core/api.js';

export function drawAccount(el) {
  const m = AUTH.me;
  const boss = m.role === '老闆';
  const until = new Date(m.exp).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  el.innerHTML = `<div class="hd"><h1>我的帳號</h1></div><div class="two">
   <div class="card"><div class="ch"><h2>${esc(m.name)}</h2><span class="sub">帳號 ${esc(m.user)}</span><div class="r"><span class="tag">${esc(m.role)}</span></div></div>
    <div class="pad"><p>這台會保持登入到 <span class="num nowrap">${esc(until)}</span>。離開店裡或借別人用之前，請按登出。</p><button class="btn" type="button" id="meOut">${ic('x')}登出</button></div></div>
   ${boss ? `<div class="card"><div class="ch"><h2>改密碼</h2></div><form class="nadd" id="pwForm" autocomplete="off"><div class="fgrid">
     <label class="full">目前的密碼<input name="old" type="password" autocomplete="current-password"></label>
     <label>新密碼（至少 6 個字）<input name="pass" type="password" autocomplete="new-password"></label>
     <label>再輸入一次<input name="pass2" type="password" autocomplete="new-password"></label></div>
     <div class="s" id="pwMsg">改好後，其他裝置要用新密碼重新登入。</div><div class="facts"><button class="btn sm pri" type="submit">改密碼</button></div></form></div>` : ''}</div>`;
  $('meOut').onclick = async () => {
    if (DEMO) return toast('這是預覽，不會真的登出');
    if (!await ask(`${m.name} 要登出嗎？`, '下次使用要重新輸入密碼。', '登出')) return;
    call('logout').catch(() => {}); showGate('已登出');
  };
  if (boss) $('pwForm').onsubmit = async e => {
    e.preventDefault();
    const f = e.target.elements, say = t => { $('pwMsg').textContent = t; $('pwMsg').className = 's err'; };
    if (DEMO) return toast('這是預覽，不會真的改密碼');
    const bad = !f.old.value ? '請輸入目前的密碼' : f.pass.value.length < 6 ? '新密碼至少 6 個字' : f.pass.value !== f.pass2.value ? '兩次輸入的新密碼不一樣' : '';
    if (bad) return say(bad);
    try { renew(await call('password', { old: f.old.value, pass: f.pass.value })); drawAccount(el); toast('密碼已改好'); }
    catch (err) { if (AUTH.on) say(err.message); }
  };
}
