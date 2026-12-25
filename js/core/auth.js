// 登入：帳號密碼、保持登入、時間到自動登出
import { api, DEMO } from './api.js';
import { $, store } from './ui.js';

export const AUTH = { on: false, token: '', me: null };
export const isBoss = () => !!AUTH.me && AUTH.me.role === '老闆';
let mode = '', onEnter = () => {}, onMe = () => {};

/** 帶登入憑證呼叫；登入過期就回登入畫面 */
export async function call(name, body) {
  try { return await api(name, { ...(body || {}), token: AUTH.token }); }
  catch (e) { if (e.code === 'LOGIN') showGate(e.message); throw e; }
}

const msg = (t, info) => { $('gMsg').textContent = t || ''; $('gMsg').className = 'gmsg' + (info ? ' info' : ''); };
function setMode(m) {
  mode = m;
  const setup = m === 'setup', retry = m === 'retry';
  $('gTitle').textContent = setup ? '建立老闆帳號' : retry ? '連不上登入系統' : '請登入';
  $('gHint').textContent = setup ? '第一次使用：先建立老闆自己的帳號。' : retry ? '請確認網路正常，再按「重試」。' : '輸入你的帳號密碼才能使用工作台。';
  ['gName', 'gNameL', 'gPass2', 'gPass2L'].forEach(id => { $(id).hidden = !setup; });
  ['gUser', 'gUserL', 'gPass', 'gPassL'].forEach(id => { $(id).hidden = retry; });
  $('gBtn').textContent = setup ? '建立並登入' : retry ? '重試' : '登入';
}

export function showGate(text) {
  Object.assign(AUTH, { on: false, token: '', me: null });
  if (!DEMO) store.set('xc_session', '');
  $('app').hidden = true; $('gate').hidden = false; $('page').textContent = '';
  $('gPass').value = ''; $('gPass2').value = '';
  setMode('login'); msg(text || '');
}

async function enter(j) {
  Object.assign(AUTH, { on: true, token: j.token, me: j });
  if (!DEMO) store.set('xc_session', j.token);
  $('gPass').value = ''; $('gPass2').value = ''; msg('');
  $('gate').hidden = true; $('app').hidden = false;
  await onEnter();
}
export function renew(j) { AUTH.token = j.token || AUTH.token; AUTH.me = j; if (!DEMO) store.set('xc_session', AUTH.token); }

/** 每 10 分鐘和切回畫面時確認帳號還有效，順便更新選單 */
async function recheck() {
  if (!AUTH.on || !navigator.onLine) return;
  try { AUTH.me = await call('me'); await onMe(); } catch (e) { /* 過期已經回登入畫面；其他錯誤下次再試 */ }
}

export async function startAuth(hooks) {
  onEnter = hooks.enter; onMe = hooks.me;
  $('gateForm').addEventListener('submit', submit);
  setInterval(recheck, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck(); });
  setInterval(() => { if (AUTH.on && AUTH.me.exp < Date.now()) showGate('已到每天的登出時間，請重新登入'); }, 60 * 1000);
  await boot();
}
async function boot() {
  const t = DEMO ? 'demo' : store.get('xc_session', '');
  let session = null;
  try {
    if (t) {
      try { session = { ...(await api('me', { token: t })), token: t }; }
      catch (e) { if (e.code !== 'LOGIN') throw e; store.set('xc_session', ''); }
    }
    if (!session) { $('gate').hidden = false; const s = await api('status'); setMode(s.hasUsers ? 'login' : 'setup'); return msg(''); }
  } catch (e) { $('gate').hidden = false; setMode('retry'); return msg(e.message); }
  await enter(session);
}
async function submit(e) {
  e.preventDefault();
  if (mode === 'retry') return boot();
  const user = $('gUser').value.trim(), pass = $('gPass').value, setup = mode === 'setup', name = $('gName').value.trim();
  const bad = setup && !name ? '請輸入你的名字' : !user ? '請輸入帳號' : !pass ? '請輸入密碼'
    : setup && pass.length < 6 ? '密碼至少 6 個字' : setup && pass !== $('gPass2').value ? '兩次輸入的密碼不一樣' : '';
  if (bad) return msg(bad);
  const btn = $('gBtn'), txt = btn.textContent; let j = null;
  btn.disabled = true; btn.textContent = '登入中…'; msg('');
  try { j = await api(setup ? 'setup' : 'login', { user, pass, name }); }
  catch (err) { msg(err.message); $('gPass').value = ''; $('gPass2').value = ''; $('gPass').focus(); }
  finally { btn.disabled = false; btn.textContent = txt; }
  if (j) await enter(j);
}
