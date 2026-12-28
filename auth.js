/* 多人版：没登录就去登录页；左下角显示当前账号（管理员多一个「后台」）。
   登录记在 cookie 里（180 天），打开就认得出，不用每次登录。
   GitHub Pages（纯静态）和 Mac 兜底（没开账号功能）什么都不做。
   换了账号：清掉这台浏览器里上一个人的做题进度（偏好设置如语言、主题保留），再从服务器拉自己的。 */
(function () {
  const PROG = ['oj.v1', 'flip-v1', 'lccards.v1', 'lc.nb', 'oj.last', 'oj.tm', 'lc.cfg', 'oj.orkey'];   // oj.orkey = 自己填的 OpenRouter key，退出 / 换人就清
  const PROG_PREFIX = ['oj.mcase.', 'oj.cases.'];
  window.lcClearProgress = function () {
    for (const k of Object.keys(localStorage)) if (PROG.includes(k) || PROG_PREFIX.some(p => k.startsWith(p))) localStorage.removeItem(k);
  };
  // 这台浏览器上一次是谁：换人才清（第一次用账号时，站长本机原有的进度要留着）
  window.lcAdoptUser = function (me) {
    const prev = localStorage.getItem('lc.user');
    let cleared = false;
    if (prev !== me.u && (prev || !me.owner)) { window.lcClearProgress(); cleared = !!prev }
    localStorage.setItem('lc.user', me.u);
    return cleared;
  };
  window.lcLogout = async function () {
    try { await fetch('api/logout', { method: 'POST', cache: 'no-store' }) } catch (_) {}
    window.lcClearProgress(); localStorage.removeItem('lc.user');
    location.href = 'login.html';
  };
  if (/github\.io$/.test(location.hostname) || location.protocol === 'file:' || /(^|\/)login\.html$/.test(location.pathname)) { window.ME_READY = Promise.resolve(null); return }
  const en = () => localStorage.getItem('oj.lang') === 'en';
  const page = () => (location.pathname.split('/').pop() || 'index.html') + location.search + location.hash;
  window.ME_READY = fetch('api/me', { cache: 'no-store' }).then(async r => {
    if (r.status === 401) { location.replace('login.html?next=' + encodeURIComponent(page())); return new Promise(() => {}) }
    if (!r.ok) return null;
    const me = await r.json(); window.ME = me;
    if (me.noauth) return me;
    if (window.lcAdoptUser(me)) { location.reload(); return new Promise(() => {}) }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => chip(me)); else chip(me);
    return me;
  }).catch(() => null);

  function chip(me) {
    if (document.getElementById('lc-me') || /(^|\/)admin\.html$/.test(location.pathname)) return;   // 后台顶栏已经有账号和退出
    const d = document.createElement('div'); d.id = 'lc-me';
    const dark = document.body.classList.contains('dark');
    d.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:70;display:flex;gap:8px;align-items:center;font:12px/1.2 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;padding:5px 10px;border-radius:999px;'
      + (dark ? 'background:rgba(40,44,52,.92);color:#ddd;border:1px solid #3a3f4b' : 'background:rgba(255,255,255,.94);color:#444;border:1px solid #ddd') + ';box-shadow:0 2px 8px rgba(0,0,0,.08);opacity:.85';
    const a = 'color:inherit;text-decoration:none;cursor:pointer;border-bottom:1px dotted currentColor';
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    d.innerHTML = '<span>👤 ' + esc(me.u) + '</span>'
      + (me.role === 'admin' ? '<a href="admin.html" style="' + a + '">' + (en() ? 'Admin' : '后台') + '</a>' : '')
      + '<a id="lc-out" style="' + a + '">' + (en() ? 'Log out' : '退出') + '</a>';
    d.onmouseenter = () => d.style.opacity = '1'; d.onmouseleave = () => d.style.opacity = '.85';
    document.body.appendChild(d);
    document.getElementById('lc-out').onclick = window.lcLogout;
  }
})();
