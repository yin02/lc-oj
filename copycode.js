/* 代码块右上角的「复制」按钮（12-28）：所有页面共用。代码长、往下滚时按钮跟着停在右上角。
   后来才渲染出来的代码块也会自动加上；动画里的逐行代码（带行号）和编辑器本身不加。 */
(() => {
  const s = document.createElement('style');
  s.textContent = `.cpw{position:relative;min-width:0;max-width:100%}.cpw>.cpb{position:sticky;top:6px;height:0;z-index:3;display:flex;justify-content:flex-end;pointer-events:none}
.cpb button{pointer-events:auto;height:26px;margin:7px 7px 0 0;padding:0 9px;border-radius:7px;border:1px solid rgba(127,127,127,.35);background:#fff;color:#444;font:600 12px/24px system-ui,-apple-system,"PingFang SC",sans-serif;cursor:pointer;opacity:.85;flex:none}
.cpb button:hover,.cpb button:focus-visible{opacity:1;border-color:#2f6fea;color:#2f6fea}.cpb button.ok{color:#15803d;border-color:#15803d;opacity:1}
body.dark .cpb button,.cpw.dk .cpb button{background:#2b2f3a;color:#d5d9e4}body.dark .cpb button.ok,.cpw.dk .cpb button.ok{color:#6ee7a0;border-color:#6ee7a0}`;
  document.head.append(s);
  const en = () => localStorage.getItem('oj.lang') === 'en';
  const good = p => !p.closest('.CodeMirror,.cpw,.mi,.qo,.excalidraw') && !p.querySelector('[data-l]') && p.textContent.trim() &&
    (p.matches('.code,.pseudo') || p.closest('details.code') || p.querySelector('.kw,.fn,.bi'));
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true } catch (e) {
      const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
      let ok = false; try { ok = document.execCommand('copy') } catch (e2) { } a.remove(); return ok;
    }
  }
  // 模版 / 二分的代码是一行一个 .ln 色块，中间没有换行符，要自己接上
  const text = p => { const L = p.querySelectorAll('.ln'); return L.length ? [...L].map(x => x.textContent.trimEnd()).join('\n') : p.textContent };
  function add(p) {
    const w = document.createElement('div'), b = document.createElement('div'), k = document.createElement('button');
    w.className = 'cpw'; b.className = 'cpb'; k.type = 'button'; k.dataset.noI18n = ''; k.textContent = en() ? 'Copy' : '复制'; k.title = en() ? 'Copy this code' : '复制这段代码';
    const bg = (getComputedStyle(p).backgroundColor.match(/\d+/g) || []).map(Number); if (bg.length === 3 && bg[0] + bg[1] + bg[2] < 300) w.classList.add('dk');
    w.style.margin = getComputedStyle(p).margin; p.style.margin = 0;   // 外边距挪到外层，按钮才贴着代码框右上角
    p.replaceWith(w); b.append(k); w.append(b, p);
    k.onclick = async e => {
      e.stopPropagation(); e.preventDefault(); const ok = await copy(text(p).replace(/\s+$/, '') + '\n');
      k.textContent = ok ? (en() ? '✓ Copied' : '✓ 已复制') : (en() ? 'Copy failed' : '没复制成功'); k.classList.toggle('ok', ok);
      clearTimeout(k._t); k._t = setTimeout(() => { k.textContent = en() ? 'Copy' : '复制'; k.classList.remove('ok') }, 1500);
    };
  }
  const scan = r => { if (r.nodeType !== 1 || r.closest('.CodeMirror')) return; if (r.matches('pre')) { if (good(r)) add(r) } else r.querySelectorAll('pre').forEach(p => good(p) && add(p)) };
  addEventListener('click', e => { if (e.target.closest && e.target.closest('#lang')) setTimeout(() => document.querySelectorAll('.cpb button:not(.ok)').forEach(k => { k.textContent = en() ? 'Copy' : '复制'; k.title = en() ? 'Copy this code' : '复制这段代码' }), 60) });
  const go = () => { scan(document.body); new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.isConnected) scan(n) }).observe(document.body, { childList: true, subtree: true }) };
  document.body ? go() : addEventListener('DOMContentLoaded', go);
})();
