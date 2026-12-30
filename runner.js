// 三个页面（刷题站 / 翻页卡 / 复习卡）共用的 Python 运行环境 + 编辑器小功能。
// - 运行：同一个 oj-worker.js（浏览器里的 Pyodide，代码不上传）。超时就 terminate 再新建（防死循环）。
// - 编辑器：代码补全（pyHint）、行首缩进里按删除键一次退一整级（backspace）。
// - 翻页卡 / 复习卡：PyRun.open({ code, title, ojid }) 弹出一个小编辑器，能「直接运行」看 print，对应刷题站的题还能「运行示例」对答案。
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const EN = () => localStorage.getItem('oj.lang') === 'en';
  const T = (zh, en) => EN() ? en : zh;

  /* ---------- 共用 worker ---------- */
  let W = null, wReady = false, wSeq = 0, statusCb = null; const waiting = {};
  function status(s) { if (statusCb) statusCb(s) }
  function worker() {
    if (W) return W;
    W = new Worker('oj-worker.js'); wReady = false; status('loading');
    W.onmessage = e => {
      const m = e.data;
      if (m.type === 'ready') { wReady = true; status('ready') }
      else if (m.type === 'fail') { status('fail'); Object.values(waiting).forEach(w => w.resolve({ compile: '判题环境加载失败：' + m.error, error: 'Python environment failed to load: ' + m.error, results: [] })) }
      // 装第三方库时不算运行时间：先停表，装完再开始计
      else if (m.type === 'installing' && waiting[m.id]) { clearTimeout(waiting[m.id].t); waiting[m.id].inst = true; status('installing') }
      else if (m.type === 'installed' && waiting[m.id]) { waiting[m.id].inst = false; status('ready'); waiting[m.id].arm() }
      else if (m.type === 'progress' && waiting[m.id]) { waiting[m.id].last = { i: m.i, input: m.input } }
      else if (m.type === 'result' && waiting[m.id]) { waiting[m.id].resolve(m.result); clearTimeout(waiting[m.id].t); delete waiting[m.id] }
    };
    return W;
  }
  function judge(fn, args, ms) {
    worker();
    return new Promise(resolve => {
      const id = ++wSeq;
      // 环境没就绪时不算时间（Pyodide 下载可能比较慢）：就绪后才开始计时
      // 超时：带上 worker 最后报来的那个用例（「最后执行的输入」）
      const arm = () => { if (!waiting[id] || waiting[id].inst) return; clearTimeout(waiting[id].t); waiting[id].t = setTimeout(() => { const last = waiting[id].last; delete waiting[id]; W.terminate(); W = null; worker(); resolve({ compile: null, timeout: true, results: [], last }) }, ms) };
      waiting[id] = { resolve, arm };
      W.postMessage({ id, fn, args });
      if (wReady) arm(); else { const iv = setInterval(() => { if (!waiting[id]) return clearInterval(iv); if (wReady) { clearInterval(iv); arm() } }, 200) }
    });
  }

  /* ---------- 代码补全 ---------- */
  const KW = 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return self True try while with yield'.split(' ');
  const FN = 'abs all any bin bool chr dict divmod enumerate filter float frozenset getattr hasattr hash hex int isinstance iter len list map max min next object ord pow print range reversed round set setattr sorted str sum tuple type zip'.split(' ');
  const LIB = 'List Optional Dict Tuple Set deque defaultdict Counter OrderedDict heapq heappush heappop heapify heappushpop nlargest nsmallest bisect bisect_left bisect_right insort math inf gcd lcm comb sqrt isqrt ceil floor log2 SortedList SortedDict SortedSet ListNode TreeNode cache lru_cache accumulate permutations combinations product chain pairwise reduce cmp_to_key string ascii_lowercase random'.split(' ');
  const METHOD = 'append appendleft pop popleft extend extendleft insert remove index count sort reverse copy clear get keys values items setdefault update add discard union intersection difference issubset join split strip lstrip rstrip startswith endswith find replace lower upper isdigit isalpha isalnum format most_common elements bisect_left bisect_right val next left right'.split(' ');
  const COMMON = 'return range len self for while if else elif in not and or None True False append pop popleft appendleft add get items keys values sort sorted enumerate zip min max sum abs deque defaultdict Counter heappush heappop heapify list dict set int str break continue def class lambda print inf bisect_left bisect_right cache'.split(' ');
  const MOD = { heapq: 'heappush heappop heapify heappushpop heapreplace nlargest nsmallest', math: 'inf gcd lcm comb perm sqrt isqrt ceil floor log log2 log10 pow factorial', bisect: 'bisect_left bisect_right insort insort_left insort_right' };
  function hint(cm) {
    const cur = cm.getCursor(), line = cm.getLine(cur.line);
    let s = cur.ch; while (s > 0 && /\w/.test(line[s - 1])) s--;
    const word = line.slice(s, cur.ch), dot = line[s - 1] === '.';
    const seen = new Set(), out = [];
    const add = (w, kind) => { if (w === word || seen.has(w) || !w.startsWith(word)) return; seen.add(w); out.push({ text: w, kind }) };
    const mine = [...new Set(cm.getValue().match(/[A-Za-z_]\w{1,}/g) || [])].filter(w => !KW.includes(w));
    if (dot) {
      const obj = (line.slice(0, s - 1).match(/(\w+)$/) || [])[1];
      if (MOD[obj]) MOD[obj].split(' ').forEach(w => add(w, 'fn'));
      else { METHOD.forEach(w => add(w, 'method')); mine.forEach(w => add(w, 'var')) }
    } else { mine.forEach(w => add(w, 'var')); KW.forEach(w => add(w, 'kw')); FN.forEach(w => add(w, 'fn')); LIB.forEach(w => add(w, 'lib')) }
    if (!out.length) return null;
    const rank = dot ? { fn: 0, method: 1, var: 2 } : { var: 0, kw: 1, fn: 1, lib: 2 };
    const pri = w => { const i = COMMON.indexOf(w); return i < 0 ? 999 : i };
    out.sort((a, b) => rank[a.kind] - rank[b.kind] || pri(a.text) - pri(b.text) || a.text.length - b.text.length || (a.text < b.text ? -1 : 1));
    return { list: out.slice(0, 12).map(o => ({ text: o.text, render: el => { el.innerHTML = '<span>' + esc(o.text) + '</span><i>' + o.kind + '</i>' } })), from: CodeMirror.Pos(cur.line, s), to: CodeMirror.Pos(cur.line, cur.ch) };
  }
  // 单词已经自己打完了再按回车：要的是换行，不要被补全菜单吃掉
  const hintEnter = (cm, h) => {
    const w = cm.state.completionActive && cm.state.completionActive.widget, it = w && w.data.list[w.selectedHint], c = cm.getCursor(), word = (cm.getLine(c.line).slice(0, c.ch).match(/\w+$/) || [''])[0];
    if (it && it.text === word) { h.close(); cm.execCommand('newlineAndIndent') } else h.pick();
  };
  function showHint(cm) { if (cm.showHint) cm.showHint({ hint, completeSingle: false, extraKeys: { Enter: hintEnter } }) }
  function backspace(cm) {   // 光标在行首缩进里：一次退一整级（4 格），回到上一层缩进
    if (cm.somethingSelected()) return CodeMirror.Pass;
    const c = cm.getCursor(), before = cm.getLine(c.line).slice(0, c.ch);
    if (!c.ch || /[^ ]/.test(before)) return CodeMirror.Pass;
    cm.replaceRange('', CodeMirror.Pos(c.line, (Math.ceil(c.ch / 4) - 1) * 4), c, '+delete');
  }
  // 同名高亮：光标停在一个名字上（变量、函数、参数），代码里所有同名的地方都标出来，换到新名字时闪一下。
  // 只认整词，跳过字符串和注释里的；关键字（if / for / return …）不标。
  const OCC_KW = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self'.split(' '));
  (function css() {
    if (document.getElementById('occ-css')) return;
    const st = document.createElement('style'); st.id = 'occ-css';
    st.textContent = `.cm-occ { background: rgba(255, 196, 0, .28); border-radius: 2px }
.cm-occ-cur { background: rgba(255, 196, 0, .45); box-shadow: 0 0 0 1px rgba(214, 150, 0, .55) }
.cm-s-material-darker .cm-occ, body.dark .cm-occ { background: rgba(255, 210, 80, .22) }
.cm-s-material-darker .cm-occ-cur, body.dark .cm-occ-cur { background: rgba(255, 210, 80, .38); box-shadow: 0 0 0 1px rgba(255, 210, 80, .5) }
.occ-flash .cm-occ { animation: occflash .7s ease-out }
@keyframes occflash { 0% { background: rgba(255, 170, 0, .95); box-shadow: 0 0 0 2px rgba(255, 170, 0, .9) } 100% { } }`;
    document.head.appendChild(st);
  })();
  function occurrences(cm) {
    let marks = [], word = null, timer = null, flashT = null;
    const clear = () => { marks.forEach(m => m.clear()); marks = [] };
    const update = () => {
      if (cm.somethingSelected()) { clear(); word = null; return }
      const cur = cm.getCursor(), line = cm.getLine(cur.line) || '';
      let a = cur.ch, b = cur.ch;
      while (a > 0 && /\w/.test(line[a - 1])) a--;
      while (b < line.length && /\w/.test(line[b])) b++;
      const w = line.slice(a, b);
      const tk = cm.getTokenAt({ line: cur.line, ch: Math.max(a + 1, 1) });
      if (!/^[A-Za-z_]\w*$/.test(w) || OCC_KW.has(w) || /^(comment|string)/.test(tk.type || '')) { clear(); word = null; return }
      clear();
      const re = new RegExp('\\b' + w + '\\b', 'g');
      let n = 0;
      for (let i = 0, L = cm.lineCount(); i < L && n < 500; i++) {
        const t = cm.getLine(i); let m; re.lastIndex = 0;
        while ((m = re.exec(t)) && n < 500) {
          const ty = cm.getTokenTypeAt({ line: i, ch: m.index + 1 }) || '';
          if (/comment|string/.test(ty)) continue;
          const here = i === cur.line && m.index === a;
          marks.push(cm.markText({ line: i, ch: m.index }, { line: i, ch: m.index + w.length }, { className: here ? 'cm-occ cm-occ-cur' : 'cm-occ' }));
          n++;
        }
      }
      if (n < 2) { clear() }   // 只有它自己一处就不标
      else if (w !== word) {
        const wr = cm.getWrapperElement(); wr.classList.remove('occ-flash'); void wr.offsetWidth; wr.classList.add('occ-flash');
        clearTimeout(flashT); flashT = setTimeout(() => wr.classList.remove('occ-flash'), 750);
      }
      word = n < 2 ? null : w;
    };
    cm.on('cursorActivity', () => { clearTimeout(timer); timer = setTimeout(update, 60) });
    cm.on('change', () => { clearTimeout(timer); timer = setTimeout(update, 200) });
  }
  function attach(cm) {   // 打字时自动弹：标识符打到 2 个字母，或刚打了「.」
    occurrences(cm);
    cm.on('inputRead', (cm, ch) => {
      if (cm.state.completionActive || !ch.text || ch.text.length !== 1) return;
      const c = ch.text[0].slice(-1), tk = cm.getTokenAt(cm.getCursor());
      if (/^(comment|string)/.test(tk.type || '')) return;
      const pre = cm.getLine(cm.getCursor().line).slice(0, cm.getCursor().ch);
      if (c === '.' ? /[\w\])]\.$/.test(pre) : /(^|[^\w.])[A-Za-z_]\w$/.test(pre) || /\.[A-Za-z_]$/.test(pre)) showHint(cm);
    });
  }
  function editorKeys(extra) {
    return Object.assign({
      'Ctrl-Space': showHint, Backspace: backspace,
      Tab: cm => cm.somethingSelected() ? cm.indentSelection('add') : cm.replaceSelection('    ', 'end'),
      'Shift-Tab': cm => cm.indentSelection('subtract'),
      'Cmd-/': 'toggleComment', 'Ctrl-/': 'toggleComment',
    }, extra || {});
  }
  const editorOpts = extra => ({ mode: 'python', lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false, matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true, extraKeys: editorKeys(extra) });

  /* ---------- 翻页卡 / 复习卡：弹出运行器 ---------- */
  const CM_BASE = 'https://cdn.jsdelivr.net/npm/codemirror@5.65.16/';
  let cmLoading = null;
  function loadCM() {   // 刷题站已经加载过；另两个页面用到时再下
    if (window.CodeMirror && CodeMirror.showHint) return Promise.resolve();
    if (cmLoading) return cmLoading;
    const css = h => new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CM_BASE + h; l.onload = l.onerror = r; document.head.appendChild(l) });
    const js = h => new Promise((r, j) => { const s = document.createElement('script'); s.src = CM_BASE + h; s.onload = r; s.onerror = j; document.head.appendChild(s) });
    return cmLoading = (async () => {
      await Promise.all([css('lib/codemirror.min.css'), css('addon/hint/show-hint.min.css')]);
      if (!window.CodeMirror) await js('lib/codemirror.min.js');
      for (const h of ['mode/python/python.min.js', 'addon/edit/matchbrackets.min.js', 'addon/edit/closebrackets.min.js', 'addon/comment/comment.min.js', 'addon/selection/active-line.min.js', 'addon/hint/show-hint.min.js']) await js(h);
    })();
  }
  const STYLE = `
.pyr-mask{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:1000;display:flex;align-items:center;justify-content:center;padding:14px}
.pyr{background:#fff;border-radius:16px;width:min(860px,100%);max-height:calc(100vh - 28px);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.25);font:14px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;color:#1f2937}
.pyr-h{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid #eef0f3}
.pyr-h b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pyr-h button{border:none;background:#f3f4f6;border-radius:8px;padding:4px 10px;cursor:pointer;font:inherit}
.pyr-ed{flex:1 1 auto;min-height:200px;max-height:52vh;border-bottom:1px solid #eef0f3}
.pyr-ed .CodeMirror{height:100%;min-height:200px;max-height:52vh;font:13px/1.6 ui-monospace,"SF Mono",Menlo,monospace}
.pyr-bar{display:flex;gap:8px;align-items:center;padding:8px 14px;flex-wrap:wrap}
.pyr-bar button{border:none;border-radius:9px;padding:7px 14px;font:inherit;font-weight:700;cursor:pointer;background:#f3f4f6;color:#1f2937}
.pyr-bar button.go{background:#16a34a;color:#fff}
.pyr-bar button:disabled{opacity:.5;cursor:default}
.pyr-bar a{font-size:13px;color:#2563eb;text-decoration:none}
.pyr-bar .st{margin-left:auto;font-size:12px;color:#9ca3af}
.pyr-out{padding:4px 14px 14px;overflow:auto;max-height:30vh;font-size:13px}
.pyr-out .v{font-weight:800;margin:4px 0}
.pyr-out .v.ok{color:#16a34a}.pyr-out .v.bad{color:#dc2626}
.pyr-out .k{font-size:12px;color:#6b7280;margin-top:6px}
.pyr-out pre{margin:2px 0 0;background:#f6f7f9;border-radius:8px;padding:7px 10px;white-space:pre-wrap;word-break:break-all;font:12.5px/1.5 ui-monospace,"SF Mono",Menlo,monospace}
.pyr-out pre.bad{background:#fef2f2;color:#b91c1c}
.CodeMirror-hints{z-index:1100;font:13px/1.5 ui-monospace,"SF Mono",Menlo,monospace;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.12);border:1px solid #e5e7eb;padding:3px 0;max-height:16em}
.CodeMirror-hint{padding:2px 10px;display:flex;justify-content:space-between;gap:18px;color:#1f2937}
.CodeMirror-hint i{font-style:normal;font-size:11px;color:#9ca3af}
li.CodeMirror-hint-active{background:#2563eb;color:#fff}
li.CodeMirror-hint-active i{color:#dbeafe}
@media (max-width:600px){.pyr-mask{padding:0}.pyr{border-radius:0;max-height:100vh;height:100vh}}`;
  let styled = false;
  function kv(k, v, cls) { return v == null || v === '' ? '' : `<div class="k">${k}</div><pre class="${cls || ''}">${esc(v)}</pre>` }
  function renderRaw(r) {
    if (r.timeout) return `<div class="v bad">${T('跑了太久被停下了（死循环？）', 'Stopped: ran too long (infinite loop?)')}</div>`;
    return `<div class="v ${r.error ? 'bad' : 'ok'}">${r.error ? T('运行出错', 'Runtime error') : T('运行完成', 'Finished')}</div>` +
      kv(T('标准输出（print）', 'Stdout (print)'), r.stdout || (r.error ? '' : T('（没有输出：代码只定义了函数 / 类？在最下面加一行调用并 print 试试）', '(no output: the code only defines functions/classes? add a call with print at the bottom)'))) +
      kv(T('报错', 'Error'), r.error || r.compile, 'bad');
  }
  function renderCases(r) {
    if (r.timeout) return `<div class="v bad">${T('跑了太久被停下了（死循环或复杂度太高）', 'Stopped: ran too long (infinite loop or too slow)')}</div>`;
    if (r.compile) return `<div class="v bad">${T('编译 / 运行出错', 'Compile / runtime error')}</div>` + kv('', r.compile, 'bad') + kv(T('标准输出（print）', 'Stdout (print)'), r.stdout);
    const res = r.results || [], pass = res.filter(x => x.ok).length;
    let h = `<div class="v ${pass === res.length && res.length ? 'ok' : 'bad'}">${pass === res.length && res.length ? T('✓ 示例通过', '✓ Example passed') : T('✗ 示例没过', '✗ Example failed')} · ${pass} / ${res.length}</div>`;
    res.slice(0, 3).forEach((x, i) => {
      if (res.length > 1) h += `<div class="k" style="font-weight:700;color:#374151">${T('用例', 'Case')} ${i + 1}${x.ok ? ' ✓' : ' ✗'}</div>`;
      h += kv(T('输入', 'Input'), x.input && x.input.replace(/,\s*$/, '')) + kv(T('输出', 'Output'), x.got, x.ok ? '' : 'bad') + kv(T('预期结果', 'Expected'), x.exp) +
        kv(x.ok ? T('说明', 'Note') : T('哪里不对', 'What went wrong'), x.why, x.ok ? '' : 'bad') + kv(T('标准输出（print）', 'Stdout (print)'), x.stdout);
    });
    return h;
  }
  async function open(o) {
    if (!styled) { const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st); styled = true }
    const mask = document.createElement('div'); mask.className = 'pyr-mask';
    mask.innerHTML = `<div class="pyr" role="dialog"><div class="pyr-h"><b>▶ ${esc(o.title || T('运行代码', 'Run code'))}</b><button data-x>${T('关闭', 'Close')} ✕</button></div>
      <div class="pyr-ed"><textarea></textarea></div>
      <div class="pyr-bar">${o.ojid ? `<button class="go" data-a="case">${T('▶ 运行示例', '▶ Run example')}</button>` : ''}<button class="${o.ojid ? '' : 'go'}" data-a="raw">${T('▶ 直接运行（看 print）', '▶ Run as script (see print)')}</button>
        <button data-a="reset">${T('恢复原代码', 'Reset code')}</button>${o.ojid ? `<a href="oj.html#/p/${encodeURIComponent(o.ojid)}">${T('💻 去刷题站做这题', '💻 Solve it on Practice')}</a>` : ''}<span class="st"></span></div>
      <div class="pyr-out"><div class="k">${T('改代码后点运行；Esc 关闭。和刷题站用同一个 Python 环境（浏览器里跑，代码不上传）。', 'Edit, then run. Esc closes. Same Python environment as Practice (runs in your browser).')}</div></div></div>`;
    document.body.appendChild(mask);
    const $q = s => mask.querySelector(s), outEl = $q('.pyr-out'), stEl = $q('.st');
    const close = () => { mask.remove(); document.removeEventListener('keydown', onDocKey); statusCb = null };
    // 弹窗里的按键不冒泡到页面（翻页卡的空格 / 方向键快捷键）；Esc 关闭（补全菜单开着时先关菜单）
    mask.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && !e.defaultPrevented) close() });
    const onDocKey = e => { if (e.key === 'Escape') close() };   // 焦点不在弹窗里时
    document.addEventListener('keydown', onDocKey);
    mask.onclick = e => { if (e.target === mask) close() };
    $q('[data-x]').onclick = close;
    statusCb = s => { stEl.textContent = s === 'ready' ? T('Python：就绪', 'Python: ready') : s === 'installing' ? T('正在装依赖（requests / stripe 等）…', 'Installing packages (requests / stripe…)…') : s === 'fail' ? T('Python 加载失败（要联网）', 'Python failed to load (needs network)') : T('Python 加载中…（第一次约 10 秒）', 'Loading Python… (~10 s the first time)') };
    worker(); statusCb(wReady ? 'ready' : 'loading');
    let ed = null;
    try { await loadCM(); ed = CodeMirror.fromTextArea($q('textarea'), editorOpts({ 'Cmd-Enter': () => run(o.ojid ? 'case' : 'raw'), 'Ctrl-Enter': () => run(o.ojid ? 'case' : 'raw') })); attach(ed); ed.setValue(o.code || ''); setTimeout(() => { ed.refresh(); ed.focus() }, 30) }
    catch (e) { $q('.pyr-ed').innerHTML = '<p style="padding:14px">' + T('编辑器没加载出来（要联网）', 'Editor failed to load (needs network)') + '</p>'; return }
    let busy = false, D = null;
    async function run(kind) {
      if (busy) return; busy = true; mask.querySelectorAll('.pyr-bar button').forEach(b => b.disabled = true);
      outEl.innerHTML = `<div class="k">${wReady ? T('运行中…', 'Running…') : T('Python 加载中…（第一次约 10 秒，之后就快了）', 'Loading Python… (~10 s the first time)')}</div>`;
      const code = ed.getValue(); let html;
      try {
        if (kind === 'raw') html = renderRaw(await judge('raw', [code], 10000));
        else {
          D = D || await (await fetch('oj/p/' + encodeURIComponent(o.ojid) + '.json')).json();
          let r;
          if (D.judge === 'mock') { const M = D.mock; r = await judge('mock', [M.mod, M.provided_src, code, M.main, M.is_class === true || M.is_class === 'True', M.cases, 6, M.checker || '', 3], 12000) }
          else r = await judge('spec', [code, D.ref, D.tests.slice(0, 1), null], 15000);
          html = renderCases(r);
        }
      } catch (e) { html = `<div class="v bad">${esc(String(e))}</div>` }
      outEl.innerHTML = html; busy = false; mask.querySelectorAll('.pyr-bar button').forEach(b => b.disabled = false);
    }
    mask.querySelectorAll('[data-a]').forEach(b => b.onclick = () => b.dataset.a === 'reset' ? ed.setValue(o.code || '') : run(b.dataset.a));
  }

  window.PyRun = { worker, judge, ready: () => wReady, onStatus: f => { statusCb = f; if (W) f(wReady ? 'ready' : 'loading') }, hint, showHint, backspace, attach, editorKeys, editorOpts, loadCM, open };
})();
