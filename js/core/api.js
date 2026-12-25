// 跟主機要資料。網址後面加 ?demo 時改用範例資料（js/demo/，只在本機，不會上線）
const params = new URLSearchParams(location.search);
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
export const DEMO = LOCAL && params.has('demo');
// 本機測主機程式：網址加 ?local，改連這台電腦的測試主機
const AUTH_API = LOCAL && params.has('local') ? 'http://127.0.0.1:8772/auth/' : 'https://key.xuchi-moto.com/auth/';
export const DEMO_ROLE = params.get('demo') === 'staff' ? 'staff' : 'boss';
const demo = DEMO ? await import('../demo/sample.js') : null;

export async function api(name, body) {
  if (DEMO) return demo.api(name, body || {}, DEMO_ROLE);
  let r, j;
  try { r = await fetch(AUTH_API, { method: 'POST', body: JSON.stringify({ ...(body || {}), api: name }) }); }
  catch (e) { throw new Error(navigator.onLine ? '主機沒有回應，請稍後再試' : '網路斷了，請檢查網路'); }
  try { j = await r.json(); } catch (e) { throw new Error('主機沒有回應，請稍後再試'); }
  if (!j.ok) { const e = new Error(j.error || '發生錯誤'); e.code = j.code; throw e; }
  return j;
}
