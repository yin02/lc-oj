/* 「🧩 模版」（12-31）：每题的题解是从哪个模版改出来的。左边是改好的代码，改过的行标红，上方有「# 🔴 改动」；也能看原模版、先盖住自己默写。
   数据：oj/tpl/lib.json（模版库）+ oj/tpl/q/<题>.json，由 ~/lc-oj/tpl/build.py 生成（全部跑过用例才会出现）。追问题显示原题的模版。 */
(() => {
  const s = document.createElement('style');
  s.textContent = `.tpl{border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 0 14px}.tpl>summary{cursor:pointer;font-weight:600;line-height:1.6}.tpl .how{margin:8px 0;line-height:1.7}
.tpl .tb{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.tpl .tb button{border:1px solid var(--line);background:var(--panel);color:inherit;border-radius:14px;padding:3px 11px;font-size:13px;cursor:pointer}.tpl .tb button.on{border-color:var(--red);background:var(--red-bg);font-weight:600}
.tpl pre.code{margin:0;padding:10px 0}.tpl pre.code .ln{display:block;padding:0 14px;min-height:1.55em;width:max-content;min-width:100%;box-sizing:border-box}.tpl pre.code .ln.r{background:var(--red-bg);box-shadow:inset 3px 0 var(--red)}.tpl pre.code .ln.r .cm{color:var(--red);font-style:normal}
.tpl.hide pre.code .ln.r:not(.k){cursor:pointer}.tpl.hide pre.code .ln.r:not(.k)>*{visibility:hidden}.tpl.hide pre.code .ln.r:not(.k)::after{content:attr(data-h);color:var(--sub);float:left;position:absolute;left:18px}.tpl pre.code .ln{position:relative}
.tpl ul{margin:4px 0 8px;padding-left:20px;line-height:1.7}.tpl h5{margin:10px 0 2px;font-size:13px}.tpl .same a{display:inline-block;margin:3px 10px 3px 0;font-size:13px}`;
  s.textContent += `.tpl.bs pre.code .ln.r{background:rgba(64,128,255,.13);box-shadow:inset 3px 0 #4a86ff}.tpl.bs pre.code .ln.r .cm{color:inherit;opacity:.75}.tpl.bs .tb button.on{border-color:#4a86ff;background:rgba(64,128,255,.13)}`;
  document.head.append(s);
  let LIB = null; const Q = {};
  const get = u => fetch(u).then(r => r.ok ? r.json() : r.status === 404 ? null : Promise.reject());
  const code = (c, red) => { const R = new Set(red || []), src = c.split('\n'); return pyHL(c).map((h, i) => `<span class="ln${R.has(i) ? ' r' + (/🔴/.test(src[i]) ? ' k' : '') : ''}"${R.has(i) ? ` data-h="${LANG === 'en' ? 'fill this line, click to see' : '这行自己写，点一下看答案'}"` : ''}><span>${h || ' '}</span></span>`).join('') };
  // 二分三种写法（12-31）：红蓝边界 / bisect / helper 函数，和另一种写法不一样的行标底色。数据 oj/bs/，由 ~/lc-oj/bs/build.py 生成
  let BL = null; const BK = { rb: ['红蓝边界', 'Red-blue bounds'], bi: ['bisect 库', 'bisect'], fn: ['helper 函数', 'Helper function'] };
  window.bsInit = async (box, d) => {
    if (!box) return; const k = relKey(d), en = LANG === 'en' ? 1 : 0; let q;
    try { BL = BL || new Set(await get('oj/bs/list.json')); if (!BL.has(k)) return; q = await get('oj/bs/' + k + '.json') } catch (e) { return }
    if (!q || !box.isConnected) return;
    box.innerHTML = `<details class="tpl bs"><summary>🔎 ${en ? 'Binary search, ' + q.v.length + ' ways: ' : '二分的 ' + q.v.length + ' 种写法：'}${q.v.map(v => BK[v.k][en]).join(' / ')}</summary>${d.parent ? `<div class="faint">${en ? '(of the original problem)' : '（这是原题的）'}</div>` : ''}<div class="tb">${q.v.map((v, i) => `<button data-b="${i}">${BK[v.k][en]}</button>`).join('')}</div><div class="how"></div><div class="tv"></div></details>`;
    const show = i => { box.querySelectorAll('[data-b]').forEach((b, j) => b.classList.toggle('on', i === j)); const v = q.v[i]; box.querySelector('.how').textContent = v.how[en]; box.querySelector('.tv').innerHTML = `<pre class="code">${code(v.c[en], v.r)}</pre>`; box.querySelectorAll('.ln.r').forEach(l => l.classList.add('k')) };
    box.querySelectorAll('[data-b]').forEach(b => b.onclick = () => show(+b.dataset.b)); show(0);
  };
  window.tplInit = async (box, d) => {
    if (!box) return; const k = relKey(d), en = LANG === 'en' ? 1 : 0, L = (z, e) => en ? e : z;
    try { const [l, q] = await Promise.all([LIB || get('oj/tpl/lib.json'), k in Q ? Q[k] : get('oj/tpl/q/' + k + '.json')]); LIB = l; Q[k] = q } catch (e) { return }
    const q = Q[k]; if (!q || !LIB || !box.isConnected) return;
    const par = d.parent ? L('（这是原题的模版，追问在它上面再改）', ' (template of the original problem; the follow-up builds on it)') : '';
    if (!q.v.length) return;
    let open = localStorage.getItem('oj.tpl') === '1';   // 默认收着，只露一行标题；他展开过就记住
    // 去模版库看：这题用的模版 + 也能套的模版（eg = 典型题）
    const lk = (k, t) => { const me = [d.id, d.parent], al = Object.keys(LIB).filter(i => !t.includes(i) && (LIB[i].eg || []).some(x => me.includes(x) || (BYID[x] && BYID[d.parent || d.id] && BYID[x].u && !/google/.test(BYID[x].d) && BYID[d.parent || d.id].d !== 'google' && BYID[x].u === BYID[d.parent || d.id].u))), a = (i, s) => `<a href="tpls.html#${i}" target="_blank">${s}${esc(LIB[i].n[en])} ↗</a>`;
      return `<div class="same">${al.length ? `<h5>${L('也可以用这个模版', 'This template fits too')}</h5>${al.map(i => a(i, '🧩 ')).join('')}<br>` : ''}${t.filter(i => LIB[i]).map(i => a(i, L('在模版库里看：', 'In the template library: '))).join('') || `<a href="tpls.html" target="_blank">${L('打开模版库', 'Open the template library')} ↗</a>`}</div>` };
    const draw = vi => { const q = Q[k].v[vi], T = q.t.map(t => LIB[t]).filter(Boolean), sw = Object.entries(q.sw || {}), VS = Q[k].v, own = L('这题专门的模版', 'A template just for this one'), nm = x => x.t.length ? (LIB[x.t[0]] || { n: ['', ''] }).n[en] : own;
    const same = (T[0] ? T[0].q : []).filter(i => i !== d.id && i !== d.parent && BYID[i]), ul = a => '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
    box.innerHTML = `<details class="tpl"${open ? ' open' : ''}><summary>🧩 ${L('用的模版：', 'Template: ')}${T.length ? T.map(t => esc(t.n[en])).join(' + ') : own}</summary>${VS.length > 1 ? `<div class="tb">${VS.map((x, i) => `<button data-m="${i}"${i === vi ? ' class="on"' : ''}>${i ? L('也能用：', 'Also works: ') : L('⭐ 题解用的：', '⭐ Used by the solution: ')}${esc(nm(x))}</button>`).join('')}</div>` : ''}${par ? `<div class="faint">${par}</div>` : ''}
      <div class="how">${esc(q.how[en])}</div>${q.mem ? `<div class="how">💡 <b>${L('怎么记住：', 'How to remember: ')}</b>${esc(q.mem[en])}</div>` : ''}${sw.length ? `<div class="faint">${L('变量换名：', 'Renamed: ')}${sw.map(([a, b]) => `<code>${esc(a)}</code> → <code>${esc(b)}</code>`).join(L('，', ', '))}</div>` : ''}
      <div class="tb"><button data-v="q" class="on">${T.length ? '🔴 ' + L('改好的代码', 'Adapted code') : '📄 ' + L('代码', 'Code')}</button>${T.map((t, i) => `<button data-v="${i}">📄 ${L('原模版', 'Template')}${T.length > 1 ? ' ' + (i + 1) : ''}</button>`).join('')}${q.ps ? `<button data-v="p">✏️ ${L('伪代码', 'Pseudocode')}</button>` : ''}${T.length ? `<button data-v="n">📌 ${L('模版思路和必记', 'Steps & must-knows')}</button>` : ''}<button data-h="1">🙈 ${L('盖住改动，自己写', 'Hide the changes')}</button></div>
      <div class="tv"></div>${lk(k, q.t)}${same.length ? `<h5>${L(`同一个模版的题（${same.length}）`, `Same template (${same.length})`)}</h5><div class="same">${same.map((i, j) => `<a href="#/p/${encodeURIComponent(i)}"${j > 7 ? ' hidden' : ''}>${esc(en ? BYID[i].te || BYID[i].t : BYID[i].t)}</a>`).join('')}${same.length > 8 ? `<a href="#" class="more">${L('全部显示', 'Show all')}</a>` : ''}</div>` : ''}</details>`;
    const D = box.firstElementChild, V = D.querySelector('.tv'), hb = D.querySelector('[data-h="1"]');
    const show = v => { D.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v)); hb.hidden = v !== 'q' || !q.r.length;
      V.innerHTML = v === 'q' ? `<pre class="code">${code(q.c[en], q.r)}</pre>` : v === 'p' ? `<pre class="code pseudo" style="padding:10px 14px">${esc(q.ps[en])}</pre>` : v === 'n' ? T.map(t => `${T.length > 1 ? `<h5>${esc(t.n[en])}</h5>` : ''}<p class="how">${esc(t.one[en])}</p><h5>${L('看到什么就想到它', 'When to think of it')}</h5>${ul(t.when[en])}<h5>${L('步骤', 'Steps')}</h5>${ul(t.steps[en])}<h5>${L('必记', 'Must know')}</h5>${ul(t.must[en])}<p class="solcx">⏱ ${esc(t.cx[en])}</p>`).join('') : `<pre class="code">${code(T[+v].c[en])}</pre>`;
      V.querySelectorAll('.ln.r:not(.k)').forEach(l => l.onclick = () => l.classList.add('k')) };
    D.addEventListener('toggle', () => { open = D.open; try { localStorage.setItem('oj.tpl', open ? '1' : '0') } catch (e) {} });
    D.querySelectorAll('[data-m]').forEach(b => b.onclick = () => draw(+b.dataset.m));
    D.querySelectorAll('[data-v]').forEach(b => b.onclick = () => show(b.dataset.v));
    hb.onclick = () => { const on = D.classList.toggle('hide'); hb.classList.toggle('on', on); hb.textContent = on ? L('👀 全部显示', '👀 Show all') : L('🙈 盖住改动，自己写', '🙈 Hide the changes'); show('q') };
    const m = D.querySelector('.more'); if (m) m.onclick = e => { e.preventDefault(); D.querySelectorAll('.same [hidden]').forEach(a => a.hidden = false); m.remove() };
    show('q') };
    draw(0);
  };
})();
