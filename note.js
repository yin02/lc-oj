/* 复习本公用：精简 Markdown 笔记 + 复习本条目（存本机 + 走 api/sync，键名 nb:<条目 id>）。
   oj.html（做题页的「笔记」tab、提交时自动记一条）和 notebook.html（复习本）共用。 */
const NB_LS = 'lc.nb';
const NB_STATIC = /\.github\.io$/.test(location.hostname);
const NB_DAY = 864e5;
const nbToday = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
const nbCN = u => (u || '').replace(/^https?:\/\/(www\.)?leetcode\.com\//, 'https://leetcode.cn/');
let NB = (() => { try { return JSON.parse(localStorage.getItem(NB_LS)) || {} } catch (e) { return {} } })();

// 界面语言：和刷题站 / 翻页卡 / 复习卡共用 oj.lang
const NB_EN = () => localStorage.getItem('oj.lang') === 'en';
const NBT = (zh, en) => NB_EN() ? en : zh;
/* ---------- 笔记：题号 + 一句话 + 代码。own = { one, code }：自己写的那份，没写就用题解的精简代码 ---------- */
function noteMD(d, own) {
  const E = NB_EN() && d.en, H = (E && d.en.hint) || d.hint || {}, url = NB_EN() ? d.url : nbCN(d.url);
  const meta = [url ? `[${/leetcode/.test(url) ? NBT('力扣', 'LeetCode') : NBT('原题', 'Source')}](${url})` : '', (d.nm && d.nm.ref ? (NB_EN() ? d.nm.ref[1] || d.nm.ref[0] : d.nm.ref.join(' / ')) : (H.algo || []).join(' / ')), (H.cx || '').split(/；|\n/)[0]].filter(Boolean).join(' · ');
  const one = own ? own.one : H.one, code = own ? own.code : d.nc || d.ref;
  return `### ${E ? d.en.title || d.title : d.title}\n${meta ? meta + '\n' : ''}${one ? '\n> ' + one.replace(/\s*\n\s*/g, ' ') + '\n' : ''}${(code || '').trim() ? `\n\`\`\`python\n${code.replace(/^\n+|\s+$/g, '')}\n\`\`\`\n` : ''}`;
}
// 没有对应题目的代码笔记（自己起的标题）
const codeMD = (t, own) => `### ${t}\n${own.one ? '\n> ' + own.one.replace(/\s*\n\s*/g, ' ') + '\n' : ''}${own.code.trim() ? `\n\`\`\`python\n${own.code.replace(/^\n+|\s+$/g, '')}\n\`\`\`\n` : ''}`;
// Markdown → 代码笔记：第一段引用当一句话，python 代码块当代码，其余文字变成代码顶上的注释（一个字都不丢）
function mdToOwn(md) {
  const L = String(md || '').split('\n'), code = [], rest = []; let one = '', inCode = false, first = true;
  for (const l of L) {
    if (/^```/.test(l)) { if (!inCode && code.length) code.push(''); inCode = !inCode; continue }
    if (inCode) { code.push(l); continue }
    if (first && /^#{1,4}\s/.test(l)) { first = false; continue }   // 标题另外存
    const q = l.match(/^>\s?(.*)/); if (q && !one) { one = q[1].trim(); continue }
    if (/^\[(力扣|原题|LeetCode|Source)\]\(/.test(l)) continue;      // 链接那行会自动重新生成
    if (l.trim()) rest.push('# ' + l.trim());
  }
  return { one, code: (rest.length ? rest.join('\n') + '\n\n' : '') + code.join('\n').replace(/^\n+|\s+$/g, '') };
}
const mdPure = md => { const o = mdToOwn(md); return !!o.code && !/^# /.test(o.code) };   // 只有一句话 + 代码的 Markdown，直接用代码笔记打开

/* ---------- Follow-up：每题自动列出来，勾上的才放进笔记（NB[id].fu = [键]）----------
   fut = 题解里带代码的 Follow-up，judge = 能写代码的追问题，talk = 口头追问；ex = 例子 */
const NB_FUALL = 'nb.fuall';   // 1 = 没动过勾选的题默认全勾
function nbFus(d) {
  const out = [], sec = {}, ref = d.ref || '', H = /^#\s*=+\s*Follow-?up\s*(\d*).*?=+\s*$/gim; let m, n = 0, last = null;
  while ((m = H.exec(ref))) { if (last) sec[last.k] = ref.slice(last.at, m.index); n++; last = { k: n, at: H.lastIndex } }
  if (last) sec[last.k] = ref.slice(last.at);
  (d.fut || []).forEach(x => {
    const v = x.mock && x.mock.view && x.mock.view[0];
    out.push({ k: 'f' + x.k, kind: x.mock ? 'fut' : 'text', t: x.name, te: x.name_en, q: x.q || '', qe: x.q_en, code: (sec[x.k] || '').trim(), ex: v ? { in: v.in, out: v.exp, why: x.why, why_en: x.why_en } : null });
  });
  const fu = d.fu || {};
  (fu.judge || []).forEach(x => out.push({ k: 'j:' + x.id, kind: 'judge', id: x.id, t: x.t, te: x.te, ex: x.ex }));
  (fu.talk || []).forEach(x => out.push({ k: 't:' + x.q.replace(/\s+/g, '').slice(0, 24), kind: 'talk', t: x.q, te: x.q_en, a: x.a, ae: x.a_en, ex: x.ex }));
  return out;
}
const nbFuSel = (it, list) => { const on = it && Array.isArray(it.fu) ? it.fu : localStorage.getItem(NB_FUALL) === '1' ? list.map(x => x.k) : []; return list.filter(x => on.includes(x.k)) };
const NBFC = {}, nbFuProb = id => NBFC[id] = NBFC[id] || fetch('oj/p/' + encodeURIComponent(id) + '.json').then(r => r.ok ? r.json() : null).catch(() => { delete NBFC[id]; return null });
function nbExMD(x) {
  if (!x || !x.in) return ''; const e = NB_EN(), pick = k => e && x[k + '_en'] || x[k] || '';
  const two = (h, t) => /\n/.test(t) ? h + '\n' + t : h + ' ' + t;
  return `\n**${NBT('例子', 'Example')}**\n\`\`\`\n${two(NBT('输入：', 'Input:'), pick('in'))}${pick('out') ? '\n' + two(NBT('输出：', 'Output:'), pick('out')) : ''}\n\`\`\`\n${pick('why') ? pick('why').replace(/\s*\n\s*/g, ' ') + '\n' : ''}`;
}
async function nbFuMD(x) {   // 一条 Follow-up 的完整内容：问什么、例子、答案（代码或一段话）
  const e = NB_EN(); let q = e && x.qe || x.q || '', code = x.code || '', ans = e && x.ae || x.a || '', ex = x.ex;
  if (x.kind === 'judge') { const c = await nbFuProb(x.id); if (c) { q = e && c.en && c.en.q || c.q; code = c.nc || c.ref; ans = (e ? c.en && c.en.one : (c.hint || {}).one) || ''; ex = ex || (c.ex_in ? { in: c.ex_in, out: c.ex_out } : null) } else ans = NBT('（没加载出来，刷新再试）', '(Could not load; refresh to retry)') }
  return `#### Follow-up · ${(e && x.te || x.t).trim()}\n${q ? q.trim() + '\n' : ''}${nbExMD(ex)}${ans ? `\n${NBT('**答**：', '**Answer**: ')}${ans.trim()}\n` : ''}${code ? `\n\`\`\`python\n${code.trim()}\n\`\`\`\n` : ''}`;
}
// 做题页「题目」里每条追问下面的小例子
function nbExHTML(x) {
  if (!x || !x.in) return ''; const e = NB_EN(), p = k => nbEsc(e && x[k + '_en'] || x[k] || '');
  return `<div class="fu-ex"><div class="io"><b>${NBT('例：', 'e.g. ')}</b>${p('in')}${x.out ? `\n<b>→ </b>${p('out')}` : ''}</div>${x.why ? `<div class="wy">${p('why')}</div>` : ''}</div>`;
}
// 一条题目笔记的全文 = 自己写的 / 自动的 + 勾上的 Follow-up
async function nbFullMD(d, it) {
  const base = (it && it.md) || noteMD(d), fs = await Promise.all(nbFuSel(it, nbFus(d)).map(nbFuMD));
  return [base.trim(), ...fs.map(x => x.trim())].join('\n\n') + '\n';
}

/* ---------- 界面：Follow-up 勾选区、笔记编辑器（复习本和做题页共用）---------- */
const NB_CSS = `
.nbfu { margin-top: 14px; border: 1px solid var(--line); border-radius: 8px; overflow: hidden }
.nbfu .hd { display: flex; gap: 6px 12px; align-items: center; flex-wrap: wrap; padding: 8px 12px; border-bottom: 1px solid var(--line); font-size: 13px } .nbfu .hd span { color: var(--sub) } .nbfu .hd i { flex: 1 } .nbfu .hd a { cursor: pointer; font-size: 12.5px } .nbfu .hd label { color: var(--sub); font-size: 12.5px; display: flex; gap: 4px; align-items: center; cursor: pointer }
.nbfu .fr + .fr { border-top: 1px solid var(--line) } .nbfu .fl { display: flex; align-items: flex-start; gap: 8px; padding: 7px 12px } .nbfu .fl input { margin: 4px 0 0; flex: none; width: 15px; height: 15px; cursor: pointer }
.nbfu .fl b { font-weight: 400; flex: 1; min-width: 0; cursor: pointer } .nbfu .fr.on .fl b { font-weight: 600 } .nbfu .tg { font-size: 11px; color: var(--sub); border: 1px solid var(--line); border-radius: 9px; padding: 0 7px; white-space: nowrap; margin-top: 2px } .nbfu .ar { color: var(--sub); font-size: 15px; line-height: 1; padding: 4px; margin: 0 -4px; cursor: pointer }
.nbfu .fb { padding: 0 14px 10px 35px } .nbfu .fb h5 { display: none } .nbfu .fb p { white-space: pre-wrap }
.nbed { border: 1px solid var(--line); border-radius: 10px; padding: 12px; margin: 10px 0; background: var(--panel) } .nbed input.one, .nbed textarea { width: 100%; border: 1px solid var(--line); border-radius: 7px; padding: 7px 10px; font: inherit; margin: 0 0 8px; background: var(--panel); color: inherit; box-sizing: border-box } .nbed textarea { font: 13px/1.55 var(--mono, ui-monospace, Menlo, monospace); min-height: 240px; resize: vertical }
.nbed .CodeMirror { height: auto; border: 1px solid var(--line); border-radius: 7px; font: 13px/1.55 var(--mono, ui-monospace, Menlo, monospace); margin-bottom: 8px } .nbed .CodeMirror-scroll { min-height: 200px; max-height: 60vh }
.nbed .br { display: flex; gap: 8px; align-items: center; flex-wrap: wrap } .nbed .br i { flex: 1 } .nbed .sg { display: inline-flex; border: 1px solid var(--line); border-radius: 7px; overflow: hidden; margin-bottom: 8px } .nbed .sg button { border: 0; background: none; color: var(--sub); padding: 4px 12px; cursor: pointer; font: inherit } .nbed .sg button.on { background: var(--blue-bg); color: var(--blue); font-weight: 600 }
.nbed .tp { color: var(--faint, var(--sub)); font-size: 12px }`;
function nbCSS() { if (document.getElementById('nbcss')) return; const s = document.createElement('style'); s.id = 'nbcss'; s.textContent = NB_CSS; document.head.append(s) }
const nbEsc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* sel()：现在勾了哪些；set(keys)：存下来 */
function nbFuBox(box, d, sel, set) {
  nbCSS(); const list = nbFus(d); if (!list.length) { box.innerHTML = ''; return }
  const all = localStorage.getItem(NB_FUALL) === '1', TG = { fut: NBT('代码', 'code'), text: NBT('思路', 'idea'), judge: NBT('代码', 'code'), talk: NBT('口头', 'oral') };
  box.innerHTML = `<div class="nbfu"><div class="hd"><b>Follow-up</b><span data-n></span><i></i><a data-a="all">${NBT('全选', 'All')}</a><a data-a="none">${NBT('全不选', 'None')}</a><label title="${NBT('没动过勾选的题都自动带上全部 Follow-up', 'Problems you have not touched include every follow-up')}"><input type="checkbox" data-a="auto"${all ? ' checked' : ''}>${NBT('每题都自动全选', 'Always select all')}</label></div>${list.map((x, i) => `<div class="fr" data-i="${i}"><div class="fl"><input type="checkbox" aria-label="${NBT('放进笔记', 'Add to note')}"><b>${nbEsc(NB_EN() && x.te || x.t)}</b><span class="tg">${TG[x.kind]}</span><span class="ar">▸</span></div><div class="fb md" hidden></div></div>`).join('')}</div>`;
  const rows = [...box.querySelectorAll('.fr')];
  const show = async (r, open) => {
    const fb = r.querySelector('.fb'); fb.hidden = !open; r.querySelector('.ar').textContent = open ? '▾' : '▸';
    if (open && !fb.firstChild) { fb.innerHTML = `<p>${NBT('加载中…', 'Loading…')}</p>`; const x = list[+r.dataset.i], md = await nbFuMD(x); fb.innerHTML = mdHTML(md) + (x.id ? `<p><a href="oj.html#/p/${encodeURIComponent(x.id)}">${NBT('💻 去写这道追问', '💻 Solve this follow-up')}</a></p>` : '') }
  };
  const paint = () => { const on = sel(); rows.forEach(r => { const y = on.includes(list[+r.dataset.i].k); r.classList.toggle('on', y); r.querySelector('input').checked = y; if (y) show(r, true) }); box.querySelector('[data-n]').textContent = NBT(`勾上的会放进笔记 · ${on.length}/${list.length}`, `ticked ones go into the note · ${on.length}/${list.length}`) };
  rows.forEach(r => {
    const x = list[+r.dataset.i], fb = r.querySelector('.fb');
    r.querySelector('input').onchange = e => { const on = new Set(sel()); e.target.checked ? on.add(x.k) : on.delete(x.k); set(list.map(y => y.k).filter(k => on.has(k))); if (!e.target.checked) show(r, false); paint() };
    r.querySelector('b').onclick = r.querySelector('.ar').onclick = () => show(r, fb.hidden);
  });
  box.querySelector('[data-a=all]').onclick = () => { set(list.map(x => x.k)); paint() };
  box.querySelector('[data-a=none]').onclick = () => { set([]); rows.forEach(r => show(r, false)); paint() };
  box.querySelector('[data-a=auto]').onchange = e => { localStorage.setItem(NB_FUALL, e.target.checked ? '1' : '0'); rows.forEach(r => show(r, false)); paint() };
  paint();
}
/* 笔记编辑器。o = { key 草稿键, own, md, mode: 'code' | 'md', toMD(own), save({ own, md }), cancel(), extra: 左下角的说明 }。默认代码笔记 */
async function nbEditor(box, o) {
  nbCSS(); const DK = 'nb.draft.' + o.key; let dr = null; try { dr = JSON.parse(localStorage.getItem(DK)) } catch (e) { }
  let mode = dr ? dr.mode : o.mode || 'code', own = Object.assign({ one: '', code: '' }, dr ? dr.own : o.own), md = dr ? dr.md : o.md || '', ed = null, dead = false;
  box.innerHTML = `<div class="nbed"><div class="sg"><button data-m="code">${NBT('代码笔记', 'Code note')}</button><button data-m="md">Markdown</button></div><div data-c></div><div class="br"><button class="btn pri" data-a="ok">${NBT('保存', 'Save')}</button><button class="btn" data-a="no">${NBT('取消', 'Cancel')}</button><i></i><span class="tp">${dr ? NBT('接着上次没保存的写', 'Restored your unsaved draft') : NBT('⌘S 保存', '⌘S to save')}</span></div></div>`;
  const root = box.firstChild, C = root.querySelector('[data-c]');
  const read = () => { if (mode === 'code') { const i = C.querySelector('.one'), t = C.querySelector('textarea.raw'); own = { one: i ? i.value.trim() : own.one, code: ed ? ed.getValue() : t ? t.value : own.code } } else { const t = C.querySelector('textarea'); if (t) md = t.value } };
  let dt; const draft = () => { clearTimeout(dt); dt = setTimeout(() => { if (dead) return; read(); try { localStorage.setItem(DK, JSON.stringify({ mode, own, md })) } catch (e) { } }, 400) };
  const end = () => { dead = true; clearTimeout(dt); localStorage.removeItem(DK) };
  const save = () => { read(); const r = mode === 'code' ? { own, md: o.toMD(own) } : { own: null, md: md.trim() + '\n' }; if (!(mode === 'code' ? own.code.trim() || own.one : md.trim())) return o.empty && o.empty(); if (o.save(r) !== false) end() };
  const paint = async () => {
    root.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === mode)); ed = null;
    if (mode === 'md') { C.innerHTML = `<textarea spellcheck="false" placeholder="${NBT('Markdown 笔记，越短越好：一句话 + 代码', 'Markdown note, the shorter the better: one line + code')}"></textarea>`; const t = C.firstChild; t.value = md; t.oninput = draft; return }
    C.innerHTML = `<input class="one" maxlength="300" placeholder="${NBT('一句话思路（可以不写）', 'One-line idea (optional)')}"><textarea class="raw" spellcheck="false"></textarea>`;
    const i = C.querySelector('.one'), t = C.querySelector('textarea'); i.value = own.one; t.value = own.code; i.oninput = t.oninput = draft;
    try { await PyRun.loadCM() } catch (e) { return }                    // 编辑器没下下来就用普通输入框
    if (dead || mode !== 'code' || !t.isConnected) return;
    const v = t.value, dark = document.body.classList.contains('dark');
    ed = CodeMirror(el => t.replaceWith(el), Object.assign(PyRun.editorOpts(), { value: v, lineWrapping: false, viewportMargin: Infinity, theme: dark ? 'material-darker' : 'default' }));
    PyRun.attach(ed); ed.on('change', draft); setTimeout(() => ed && ed.refresh(), 30); root.cm = ed;
  };
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (b.dataset.m === mode) return; read(); if (mode === 'code') md = o.toMD(own); else own = mdToOwn(md); mode = b.dataset.m; paint(); draft() });
  root.querySelector('[data-a=ok]').onclick = save; root.querySelector('[data-a=no]').onclick = () => { end(); o.cancel() };
  root.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); e.stopPropagation(); save() } }, true);
  root.setCode = (c, one) => { own = { one: one || '', code: c }; if (mode === 'code') { C.querySelector('.one').value = own.one; const t = C.querySelector('textarea.raw'); ed ? ed.setValue(c) : t && (t.value = c) } else { md = o.toMD(own); C.querySelector('textarea').value = md } };
  root.isEmpty = () => { read(); return mode === 'code' ? !own.code.trim() && !own.one : !md.trim() };
  await paint(); return root;
}
// 打开「写笔记」：自己写过的接着写，没写过的先放题解的精简代码
function nbEditProblem(box, d, it, done) {
  const H = (NB_EN() && d.en && d.en.hint) || d.hint || {}, own = it && it.own || (it && it.md ? mdToOwn(it.md) : { one: H.one || '', code: (d.nc || d.ref || '').trim() });
  return nbEditor(box, { key: 'p:' + d.id, own, md: it && it.md || noteMD(d, own), mode: it && it.md && !it.own && !mdPure(it.md) ? 'md' : 'code', toMD: o => noteMD(d, o),
    save: r => { const e = NB['p:' + d.id] && !NB['p:' + d.id].del ? NB['p:' + d.id] : nbTouchProblem(d, 'view'); e.md = r.md; if (r.own) e.own = r.own; else delete e.own; e.last = Date.now(); nbSave(); done(true) }, cancel: () => done(false), empty: () => done('empty') });
}
function nbResetProblem(d) { const e = NB['p:' + d.id]; if (e) { delete e.md; delete e.own; e.last = Date.now(); nbSave() } }
function nbSetFu(d, keys) { const e = NB['p:' + d.id] && !NB['p:' + d.id].del ? NB['p:' + d.id] : nbTouchProblem(d, 'view'); e.fu = keys; e.last = Date.now(); nbSave() }
// 只渲染笔记里会出现的几种 Markdown：标题、引用、代码块、链接、行内代码、加粗、列表
function mdHTML(md) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const inline = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (m, t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`);
  const out = []; const L = md.split('\n'); let i = 0, list = null, deep = 0;
  const flush = () => { if (list) { out.push('<ul>' + list.map(x => '<li>' + inline(x) + '</li>').join('') + '</ul>'); list = null } };
  while (i < L.length) {
    const l = L[i];
    if (/^```/.test(l)) {
      flush(); const lang = l.slice(3).trim(); const buf = []; i++;
      while (i < L.length && !/^```/.test(L[i])) buf.push(L[i++]);
      i++; const src = buf.join('\n');
      out.push(`<pre class="code">${lang === 'python' && typeof pyHL === 'function' ? pyHL(src).join('\n') : esc(src)}</pre>`); continue;
    }
    let m;
    // 折叠块（12-31）：<details> / <summary>标题</summary> / </details> 各占一行，别的 HTML 一律照样转义
    if ((m = l.match(/^<details( open)?>\s*$/))) { flush(); deep++; out.push(`<details${m[1] || ''} class="fold">`) }
    else if ((m = l.match(/^<summary>(.*)<\/summary>\s*$/)) && deep) { flush(); out.push(`<summary style="cursor:pointer;font-weight:600;padding:6px 0">${inline(m[1])}</summary>`) }
    else if (/^<\/details>\s*$/.test(l) && deep) { flush(); deep--; out.push('</details>') }
    else if ((m = l.match(/^(#{1,4})\s+(.*)/))) { flush(); out.push(`<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`) }
    else if ((m = l.match(/^>\s?(.*)/))) { flush(); out.push(`<blockquote>${inline(m[1])}</blockquote>`) }
    else if ((m = l.match(/^\s*[-*]\s+(.*)/))) { (list = list || []).push(m[1]) }
    else if (l.trim()) { flush(); out.push(`<p>${inline(l)}</p>`) }
    else flush();
    i++;
  }
  flush(); while (deep-- > 0) out.push('</details>'); return out.join('');
}
async function nbCopy(text) {
  try { await navigator.clipboard.writeText(text); return true } catch (e) {
    const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy') } catch (e2) { } t.remove(); return ok;
  }
}

/* ---------- 条目 ----------
   { kind: 'p'（题）| 'c'（知识点）, pid, t, src, url, md 自己写的全文, own: { one, code } 代码笔记（md 由它生成）, fu: [勾上的 Follow-up], day: 'YYYY-MM-DD' 第一次学的那天,
     m: 0 新学 / 1 不会 / 2 模糊 / 3 会了, due, streak, n 复习次数, del, last } */
function nbSave() { localStorage.setItem(NB_LS, JSON.stringify(NB)); nbPushSoon() }
function nbTouchProblem(d, how) {   // 做题页提交时调用：没记过就记进今天
  const id = 'p:' + d.id, old = NB[id], now = Date.now();
  if (old && !old.del) { old.seen = now; old.how = how || old.how; old.last = now }
  else NB[id] = { kind: 'p', pid: d.id, t: d.title, te: d.en && d.en.title || undefined, src: '刷题站', url: nbCN(d.url), day: nbToday(), m: 0, due: now + NB_DAY, streak: 0, n: 0, how, seen: now, last: now };
  nbSave(); return NB[id];
}
/* ---------- 错题本（12-27）：NB['w:<题号>'] = { kind: 'w', pid, t, url, day, n 错过几次, fails: 最近 3 次没过的 [{ t, v, pass, total, input, got, exp, why, code }],
   why: 自己写的「为什么错」, md: mock 回放里找到的错（脚本写）, ok: 1 已掌握, okt: 后来做对的时间, due, last } ----------
   提交没过自动进；已掌握的再错一次会自动回到「没掌握」。 */
function nbWrong(d, sub, bad) {
  const id = 'w:' + d.id, old = NB[id] && !NB[id].del ? NB[id] : null, now = Date.now(), cut = (s, n) => s == null ? undefined : String(s).slice(0, n);
  const f = { t: sub.t, v: sub.v, pass: sub.pass, total: sub.total, code: (sub.code || '').length < 6000 ? sub.code : '' };
  if (bad) Object.assign(f, { input: cut(bad.input, 800), got: cut(bad.got, 400), exp: cut(bad.exp, 400), why: cut(bad.why, 400) });
  const e = typeof BYID !== 'undefined' && BYID[d.id], pe = e && e.p && BYID[e.p];   // 追问题带上母题名字
  const te = e && e.te || d.en && d.en.title;
  NB[id] = Object.assign({ kind: 'w', pid: d.id, day: nbToday(), n: 0, fails: [] }, old, { t: (pe ? pe.t + ' › ' : '') + d.title, te: te ? (pe ? (pe.te || pe.t) + ' › ' : '') + te : undefined, url: nbCN(d.url), ok: 0, due: now + NB_DAY, last: now });
  NB[id].n++; NB[id].fails = (NB[id].fails || []).concat([f]).slice(-3); nbSave();
}
function nbRight(pid) { const w = NB['w:' + pid]; if (w && !w.del && !(w.okt > ((w.fails || []).slice(-1)[0] || {}).t)) { w.okt = w.last = Date.now(); nbSave() } }   // 做对了只记一笔，掌没掌握自己说了算
function nbMaster(id, yes) { const w = NB[id]; if (!w) return; const now = Date.now(); w.ok = yes ? 1 : 0; w.due = yes ? 0 : now + NB_DAY; w.last = now; nbSave() }
// 以前的提交记录里没过的也补进来（有了错题本之前的那些）。progress = { 题号: { s, subs } }；返回补了几条
function nbBackfill(progress, titleOf) {
  let k = 0;
  for (const [pid, p] of Object.entries(progress || {})) {
    const id = 'w:' + pid, bad = ((p && p.subs) || []).filter(s => s && s.ok === false); if (!bad.length || NB[id]) continue;
    const e = titleOf(pid); if (!e) continue;
    const l = bad[bad.length - 1], good = (p.subs || []).filter(s => s.ok && s.t > l.t)[0];
    NB[id] = { kind: 'w', pid, t: e.t, te: e.te, url: nbCN(e.u), day: nbToday(l.t), n: bad.length, ok: 0, due: l.t + NB_DAY, last: l.t, ...(good ? { okt: good.t } : {}),
      fails: bad.slice(-3).map(s => ({ t: s.t, v: s.v, pass: s.pass, total: s.total, code: (s.code || '').length < 6000 ? s.code : '' })) };
    k++;
  }
  if (k) nbSave(); return k;
}
function wrongMD(w) {
  const L = [`### ${w.t}`]; if (w.url) L.push(`[${/leetcode/.test(w.url) ? '力扣' : '原题'}](${w.url})`);
  if (w.why) L.push('', '**为什么错**', w.why);
  if (w.md) L.push('', w.md.replace(/^#{1,4} .*\n+/, ''));
  if (w.ai && w.ai.md) L.push('', '**AI 分析**', '', w.ai.md);
  const f = (w.fails || []).slice(-1)[0];
  if (f) {
    L.push('', `**最近一次没过**：${f.v || ''}${f.total ? `（过了 ${f.pass}/${f.total}）` : ''}`);
    if (f.input) L.push('```', '输入：' + f.input, ...(f.exp ? ['预期：' + f.exp] : []), ...(f.got ? ['我的：' + f.got] : []), '```'); if (f.why && !/^答案不对/.test(f.why)) L.push(f.why);
    if (f.code) L.push('```python', f.code.trim(), '```');
  }
  return L.join('\n') + '\n';
}
const NB_LEVELS = [, { k: 1, name: '不会', en: 'Lost', icon: '😵' }, { k: 2, name: '模糊', en: 'Fuzzy', icon: '🤔' }, { k: 3, name: '会了', en: 'Got it', icon: '✅' }];
function nbMark(id, m) {   // 不会→明天，模糊→2 天后，会了→3/7/14/30/60 天递增
  const it = NB[id]; if (!it) return; const now = Date.now();
  it.m = m; it.n = (it.n || 0) + 1; it.last = now; it.marked = now;
  if (m === 3) { it.streak = (it.streak || 0) + 1; it.due = now + [3, 7, 14, 30, 60][Math.min(it.streak - 1, 4)] * NB_DAY }
  else { it.streak = 0; it.due = now + (m === 1 ? 1 : 2) * NB_DAY }
  nbSave();
}
function nbNextLabel(it) {
  if (!it.due) return ''; const d = Math.round((it.due - Date.now()) / NB_DAY);
  return d <= 0 ? NBT('该复习了', 'Due now') : d === 1 ? NBT('明天复习', 'Due tomorrow') : NBT(d + ' 天后复习', 'Due in ' + d + ' days');
}

/* ---------- 同步：只推/收 nb: 开头的键 ---------- */
let nbT = null, nbBusy = false, nbOnChange = null, nbCards = null;   // nbCards：服务器上的全部记录，错题本补旧记录用
function nbPushSoon() { if (NB_STATIC) return; clearTimeout(nbT); nbT = setTimeout(nbSync, 1200) }
async function nbSync() {
  if (NB_STATIC) return 'local';
  if (nbBusy) return nbPushSoon(); nbBusy = true;
  try {
    const cfg = (() => { try { return JSON.parse(localStorage.getItem('lc.cfg')) || {} } catch (e) { return {} } })();
    const bases = ['']; if (cfg.fallback && location.href.indexOf(cfg.fallback) !== 0) bases.push(cfg.fallback);
    const cards = {}; for (const [k, v] of Object.entries(NB)) cards['nb:' + k] = v;
    let r = null;
    for (const b of bases) {
      try {
        const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
        r = await fetch(b + 'api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cards, days: {} }), signal: ac.signal, cache: 'no-store' });
        clearTimeout(tm); if (r.status === 401 || (r.ok && !r.headers.get('x-railway-fallback'))) break;   // 没登录不要退到 Mac 兜底（那边是站长的进度）
      } catch (e) { r = null }
    }
    if (!r || !r.ok) throw new Error('sync');
    const o = await r.json(); let changed = false; nbCards = o.cards || {};
    for (const [k, v] of Object.entries(o.cards || {})) {
      if (!k.startsWith('nb:')) continue; const id = k.slice(3);
      if (!NB[id] || (v.last || 0) > (NB[id].last || 0)) { NB[id] = v; changed = true }
    }
    if (changed) { localStorage.setItem(NB_LS, JSON.stringify(NB)); nbOnChange && nbOnChange() }
    return 'ok';
  } catch (e) { return 'fail' } finally { nbBusy = false }
}
