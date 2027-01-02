// 刷题站界面英文化：页面照常用中文渲染，英文模式下把「界面文字」按对照表换成英文，切回中文时还原。
// 只换已知的界面文字（精确匹配 + 少量带数字的句式）；题面、提示、题解、笔记、代码这些内容区不碰。
// 章节名 / 算法标签用翻页卡同一份词表 oj/dict_en.json。
(function () {
  const SKIP = '.CodeMirror, pre, textarea, input, .md, .hint .in, .ex, script, style, #keys td:first-child';
  const CJ = /[\u4e00-\u9fff]/;
  const UI = {
    // 顶栏 / 列表
    '刷题': 'Practice', '题库': 'Problems', '翻页卡': 'Flip cards', '复习卡': 'Review cards', '🧩 模版库': '🧩 Templates', '📒 复习本': '📒 Notebook', '❌ 错题本': '❌ Mistakes', '👥 一起 mock': '👥 Mock together', '👀 大家在刷': '👀 Everyone',
    '导出进度': 'Export progress', '导入进度': 'Import progress', '⌨️ 快捷键': '⌨️ Shortcuts', '快捷键': 'Shortcuts',
    '全部题目': 'All problems', '谷歌近期面经': 'Google (recent)', '灵茶山艾府': 'Lingcha', '灵': 'C', '题单补充': 'List extras', '补': 'X', '题单': 'Study lists',
    '全部状态': 'All statuses', '没做过': 'Not started', '尝试过': 'Attempted', '已通过': 'Solved', '★ 收藏': '★ Starred',
    '全部难度': 'All levels', '简单': 'Easy', '中等': 'Medium', '困难': 'Hard',
    '🎲 随机一题': '🎲 Random', '📅 每日一题': '📅 Daily', '继续上次': 'Resume',
    '状态': 'Status', '题目': 'Problem', '难度': 'Level', '章节': 'Chapter', '算法': 'Topics',
    '你写过': 'yours', '没有符合条件的题': 'No problems match', '加载中…': 'Loading…', '题库加载中…': 'Loading problems…', '✓ 已通过': '✓ Solved',
    '进度存在这台设备的浏览器里': 'Progress is saved in this browser', '本地保存（没连上同步）': 'Saved locally (sync offline)',
    // 快捷键面板
    '运行（示例 / 你的用例）': 'Run (examples / your cases)', '补全弹出时选中': 'Accept a completion', '手动弹出补全': 'Show completions',
    '关掉补全 / 退出全屏 / 关这个面板': 'Close completions / exit full screen / close this panel', '注释 / 取消注释': 'Toggle comment',
    '缩进 / 反缩进': 'Indent / outdent', '（行首）': '(at line start)', '一次退一整级缩进': 'Remove one indent level',
    '编辑器字号大 / 小（也可点 A+ A−）': 'Editor font larger / smaller (or A+ A−)', '上一题 / 下一题（不在编辑器里时）': 'Previous / next problem (outside the editor)',
    '打开 / 关掉这个面板': 'Open / close this panel',
    // 做题页
    '📄 题目描述': '📄 Description', '💡 提示': '💡 Hints', '🔑 题解': '🔑 Solution', '📝 笔记': '📝 Notes', '🕘 提交记录': '🕘 Submissions',
    'Python3': 'Python3', '判题环境：未加载': 'Judge: not loaded', '判题环境：就绪': 'Judge: ready',
    'Python 环境加载中…（第一次要下载约 6 MB，之后就快了）': 'Loading Python… (about 6 MB the first time, fast afterwards)',
    '判题环境加载失败（要联网下 Pyodide）': 'Judge failed to load (needs network for Pyodide)',
    '正在装依赖（requests / stripe 等，第一次约 2–5 秒）…': 'Installing packages (requests / stripe…, ~2–5 s the first time)…',
    '⏱ 计时': '⏱ Timer', '☆ 收藏': '☆ Star', '★ 已收藏': '★ Starred', '↺ 重置': '↺ Reset', '‹ 上一题': '‹ Prev', '下一题 ›': 'Next ›', '☰ 题库': '☰ List',
    '⛶ 全屏': '⛶ Full screen', '⛶ 退出全屏': '⛶ Exit full screen',
    '测试用例': 'Testcase', '测试结果': 'Test result', '▶ 运行': '▶ Run', '提交': 'Submit', '运行': 'Run',
    "⌘/Ctrl + ' 运行 · ⌘/Ctrl + Enter 提交": "⌘/Ctrl + ' run · ⌘/Ctrl + Enter submit",
    '示例': 'Examples', '判题': 'Judging', '力扣原题 ↗': 'LeetCode ↗', '相近力扣题（中文版）↗': 'Similar LeetCode problem ↗', '原题 ↗': 'Original ↗', '一亩三分地原题 ↗': '1point3acres post ↗',
    '📚 这题的翻页卡': '📚 Flip card', '📇 这题的复习卡': '📇 Review card', '题意拆解': 'Problem breakdown', '面试时先问清楚': 'Clarify first in the interview',
    '要写的签名': 'Signature to implement', '题面是按代码和样例写的白话转述，细节以力扣原题为准': 'This statement is paraphrased from the reference code and examples; check the original problem for exact details.',
    '卡住了再一层层点开，先只看最上面的。': 'Stuck? Open the layers one at a time, top first.', '这题还没有提示卡': 'No hint cards for this problem yet',
    '一句话思路': 'One-line idea', '三句话展开': 'Three-line version', '步骤': 'Steps', '伪代码': 'Pseudocode', '复杂度': 'Complexity', '代码': 'Code',
    '🔒 先自己写一会儿。': '🔒 Try it yourself first.', '我想好了，看题解': "I'm ready — show the solution", '🔒 笔记里有完整代码，先自己写一会儿。': '🔒 The notes contain full code — try it yourself first.',
    '我想好了，看笔记': "I'm ready — show the notes", '灵茶山艾府题解代码（原样）': "Lingcha's solution code (verbatim)", 'labuladong 讲题用的参考代码': "labuladong's reference code", '参考解': 'Reference solution',
    '复制到编辑器': 'Copy to editor', '📋 复制 Markdown': '📋 Copy Markdown', '＋ 记进今天的复习本': "＋ Add to today's notebook", '打开复习本 ›': 'Open notebook ›',
    '时间': 'Time', '结果': 'Result', '用例': 'Cases', '耗时': 'Runtime', '做题用时': 'Time spent', '载入代码': 'Load code', '还没提交过': 'No submissions yet',
    '恢复默认用例': 'Reset to default case', '恢复默认（第 1 个用例）': 'Reset (case 1)', '填到上面': 'Use above', '预期': 'Expected',
    '已填到上面的自定义用例，点「运行」就跑这组': 'Filled into the custom case above — press Run to try it', '已填到上面的输入框': 'Filled into the input above', '恢复默认（第 1 个隐藏用例）': 'Reset (hidden case 1)', '调用': 'Call', '说明': 'Note',
    '输入（可以改、可以加好几组；改过或多组时，「运行」会用参考解现场算期望答案来对拍）': 'Input (editable; add more cases — edited cases are checked against the reference solution on Run)',
    '先运行或提交': 'Run or submit first', '运行中…': 'Running…', '提交中…': 'Submitting…',
    // 判题结果
    '✓ 运行通过': '✓ Accepted', '通过': 'Accepted', '解答错误': 'Wrong Answer', '执行出错': 'Runtime Error', '编译出错': 'Compile Error', '超出时间限制': 'Time Limit Exceeded', '用例格式不对': 'Invalid testcase',
    '输入': 'Input', '输出': 'Output', '预期结果': 'Expected', '哪里不对': "What's wrong", '标准输出（print）': 'Stdout (print)', '答案不对': 'Wrong answer',
    '跑了太久被停下了：可能死循环，或者复杂度太高。': 'Stopped after running too long: an infinite loop, or the complexity is too high.',
    '全部隐藏用例都过了。': 'All hidden cases passed.', '本题答案不唯一：检查的是你的答案是否合法，不要求和参考答案一样': 'Multiple answers are valid: your answer is checked for validity, not compared to the reference.',
    '这条边界用例测的是': 'This edge case tests',
    '元素都对，但顺序不同（本题按顺序比；如果题目说「任意顺序」，这其实算对）': 'Right elements, different order (this problem compares order; if the problem says "any order", this is actually correct)',
    '随机题：只检查能跑通、返回格式对，数值本身没法逐个比': 'Randomized problem: only checks that it runs and the format is right',
    '原题': 'Original problems', '💬 追问题': '💬 Follow-ups', '原题 + 追问题': 'Originals + follow-ups', '追问题': 'Follow-ups',
    '追问题：每道题配的面试追问，能写代码判题': 'Follow-ups: interview follow-up questions for each problem, with code judging',
    '随机题：逐次检查每个结果是否合法；抽样次数多的用例还会看各结果出现的比例是否符合题意，不要求和参考答案一样': 'Randomized problem: every result is checked for validity, and cases with many draws also check that each outcome appears at the expected rate. Matching the reference output is not required.',
    '这道题的参数要经过转换，暂时不支持自定义用例。': "This problem's arguments need conversion; custom cases aren't supported yet.",
    // 提示条（toast）
    '已取消收藏': 'Unstarred', '已收藏：题库「状态」里选「★ 收藏」能看到': 'Starred — pick "★ Starred" in the Status filter to see it', '计时已清零': 'Timer reset',
    '会清掉你写的代码，再点一次确认': 'This clears your code — click again to confirm', '已经是第一题': 'Already at the first problem', '已经是最后一题': 'Already at the last problem',
    '已载入那次提交的代码': 'Loaded the code from that submission', '已复制': 'Copied', '🎉 通过！': '🎉 Accepted!',
    // 属性（title / placeholder）
    '题目切换中文 / 英文': 'Switch problems between Chinese / English', '切换暗色 / 亮色': 'Toggle dark / light', '快捷键（按 ? 也能打开）': 'Shortcuts (press ? too)',
    '搜索题号 / 题目 / 算法，比如 滑动窗口、239、二分': 'Search number / title / topic, e.g. sliding window, 239, binary search',
    '每天固定一道，所有设备同一道': 'One fixed problem per day, the same on every device', '计时：点一下开始 / 暂停': 'Timer: click to start / pause',
    '💾 保存': '💾 Save', '保存（⌘S）：存进这台浏览器，并马上同步到服务器': 'Save (⌘S): store in this browser and sync to the server now', '保存（存本机并马上同步到服务器；平时也会自动保存）': 'Save (local + sync to the server now; it also autosaves)', '点一下开始计时': 'Click to start the timer', '点一下暂停': 'Click to pause', '点一下继续': 'Click to resume', '计时清零': 'Reset timer', '收藏这题': 'Star this problem',
    '编辑器字号调小（⌘-）': 'Smaller editor font (⌘-)', '编辑器字号调大（⌘=）': 'Larger editor font (⌘=)', '编辑器全屏（藏掉题目栏），Esc 退出': 'Full-screen editor (hides the problem); Esc to exit',
    '恢复起手代码': 'Restore starter code', '上一题': 'Previous problem', '下一题': 'Next problem', '接下来的题（不离开这页）': 'Up next (stay on this page)', '回题库': 'Back to the list',
    '删掉这组': 'Delete this case', '加一组（复制当前这组，改成你想测的）': 'Add a case (copies the current one)', '已收藏': 'Starred',
    '题目切回中文': 'Switch problems back to Chinese',
  };
  const RX = [
    [/^💬 追问 (\d+)$/, '💬 $1 follow-up(s)'],
    [/^(\d+) \/ (\d+) 已通过$/, '$1 / $2 solved'], [/^已通过 (\d+) \/ (\d+)$/, 'Solved $1 / $2'],
    [/^(\d+) 个用例$/, '$1 cases'], [/^共 (\d+) 题$/, '$1 problems'], [/^再显示 (\d+) 题（共 (\d+)）$/, 'Show $1 more ($2 total)'],
    [/^全部章节（(\d+)）$/, 'All chapters ($1)'], [/^已同步 (\S+)$/, 'Synced $1'], [/^继续上次：(.*)$/, 'Resume: $1'],
    [/^(✓ |📅 )每日一题：(.*)$/, '$1Daily: $2'], [/^编辑器字号 ([\d.]+)$/, 'Editor font $1'], [/^⏱ (\S+)( ⏸)?$/, '⏱ $1$2'],
    [/^(运行|提交) · 通过 (\d+) \/ (\d+) 个用例(?: · 用时 (\d+) ms)?$/, (m, k, a, b, ms) => `${k === '运行' ? 'Run' : 'Submit'} · ${a} / ${b} cases passed${ms ? ' · ' + ms + ' ms' : ''}`],
    [/^(运行|提交)$/, m => m === '运行' ? 'Run' : 'Submit'],
    [/^用例 (\d+)$/, 'Case $1'], [/^第 (\d+) 个用例没过：$/, 'Case $1 failed:'], [/^最后执行的输入（第 (\d+) 个用例）$/, 'Last executed input (case $1)'],
    [/^(.*) 然后 (\d+) 次调用$/, '$1 then $2 calls'],
    [/^你返回 ([\s\S]*)，应该是 ([\s\S]*)$/, 'You returned $1, expected $2'],
    [/^报错 ([\s\S]*?)（应该返回 ([\s\S]*)）$/, 'Raised $1 (expected $2)'],
    [/^第 (\d+) 次调用 ([\s\S]*?) 返回 ([\s\S]*?)，应该是 ([\s\S]*?)(?:（前几步：([\s\S]*)）)?$/, (m, k, c, g, e, b) => `Call #${k} ${c} returned ${g}, expected ${e}` + (b ? ` (previous steps: ${b.replace(/；/g, '; ')})` : '')],
    [/^没找到 (函数|类) (\S+)：名字要和题目给的签名一样$/, (m, k, n) => `No ${k === '类' ? 'class' : 'function'} ${n} found: the name must match the given signature`],
    [/^([\s\S]*)（你的代码第 (\d+) 行）$/, '$1 (your code, line $2)'], [/^([\s\S]*)（第 (\d+) 行）$/, '$1 (line $2)'],
    [/^自定义用例写得不对（或参考解跑不了这组输入）：([\s\S]*)$/, 'The custom case is invalid (or the reference solution cannot run it): $1'],
    [/^这组输入参考解也跑不了（([\s\S]*)），检查一下输入格式$/, 'The reference solution cannot run this input either ($1); check the input format'],
    [/^自定义用例：一行一个调用，第一行先构造 (.*)$/, 'Custom case: one call per line; construct $1 on the first line'],
    [/^自定义用例：写 (.*) 括号里的参数，多个参数用逗号隔开$/, 'Custom case: the arguments inside $1, separated by commas'],
    [/^「提交」跑全部 (\d*) ?个隐藏用例。「运行」：没改下面的输入时跑前 3 个隐藏用例；改过就跑你写的这组，期望答案用参考解现场算。$/, 'Submit runs all $1 hidden cases. Run uses the first 3 hidden cases, or your edited case below (expected output computed from the reference solution).'],
    [/^「运行」跑上面的示例，「提交」跑示例 \+ (\d+) 条边界用例（空输入、重复、极端值这类）(?:，全部用例都列在右下「测试用例」里)?。([\s\S]*)$/, (m, n, rest) => `Run uses the example above; Submit runs it plus ${n} edge cases (empty input, duplicates, extremes…); every case is listed under "Test cases". Same environment as LeetCode: typing / collections / heapq / bisect / math / sortedcontainers are pre-imported; ListNode and TreeNode are defined.` + (/不唯一/.test(rest) ? ' Multiple answers are valid; any valid one is accepted.' : '')],
    [/^「运行」跑上面的示例，「提交」只跑示例。([\s\S]*)$/, 'Run and Submit both use the example above. Same environment as LeetCode: common modules are pre-imported.'],
    [/^「运行」跑上面的示例，「提交」跑示例，全部用例都列在右下「测试用例」里。([\s\S]*)$/, 'Run and Submit both use the example above (listed under "Test cases"). Same environment as LeetCode: common modules are pre-imported.'],
    [/^「提交」跑全部 (\d*) ?个用例。「运行」：没改下面的输入时跑前 3 个用例；改过就跑你写的这组，期望答案用参考解现场算。$/, 'Submit runs all $1 cases. Run uses the first 3 cases, or your edited case below (expected output computed from the reference solution).'],
    [/^全部用例（(\d+) 个，提交时都会跑；标 ▶ 的是「运行」会跑的）$/, 'All cases ($1, all run on Submit; ▶ = also run on Run)'],
    [/^(▶ )?用例 (\d+)(\s*·)?\s*$/, (m, a, n, c) => (a || '') + 'Case ' + n + (c ? ' ·' : '')],
    [/^用例 (\d+) · (通过|没过)$/, (m, n, k) => 'Case ' + n + (k === '通过' ? ' · passed' : ' · failed')],
    [/^提交会跑 (\d+) 个隐藏用例（面试写法：import 自己写）。$/, 'Submit runs $1 hidden cases (interview style: write your own imports).'],
    [/^已在复习本 · (.*)$/, (m, r) => 'In notebook · ' + r.replace(/^(\d+) 天后复习$/, 'review in $1 days').replace('明天复习', 'review tomorrow').replace('今天复习', 'review today')],
    [/^相近：(.*)$/, 'Similar: $1'], [/^用时 (.*)$/, 'Time $1'], [/^🎉 通过！用时 (.*)$/, '🎉 Accepted! Time $1'], [/^编辑器字号 (.*)$/, 'Editor font $1'],
  ];
  let CH = {}, TAG = {}, SUB = {}, CK = [], CKX = {};
  // 检查函数的报错是 Python 格式串（%d / %s / %r / f-string 的 {...}）：转成正则，按顺序把填进去的值搬到英文里
  const ckRx = (zh, en) => {
    const parts = zh.split(/%[dsr]|\{[^}]*\}/), esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('^' + parts.map(esc).join('([\\s\\S]*?)') + '$');
    let k = 0; const tpl = en.replace(/%[dsr]|\{[^}]*\}/g, () => '$' + (++k));
    return [re, tpl];
  };
  fetch('oj/dict_en.json').then(r => r.json()).then(d => {
    CH = d.chapters || {}; TAG = d.tags || {}; SUB = d.subs || {};
    CKX = Object.fromEntries(Object.entries(d.checker || {}).filter(([z]) => !/%[dsr]|\{/.test(z)));   // 不带占位符的整句：也用来翻填进占位符里的中文（如「reset 后第一次 flip」）
    CK = Object.entries(d.checker || {}).filter(([z]) => /[\u4e00-\u9fff]/.test(z)).sort((a, b) => b[0].length - a[0].length).map(([z, e]) => ckRx(z, e));
    if (on) apply(document.body);
  }).catch(() => {});
  // 谷歌题的「级别（身份说明） · 日期」：常见词逐个换，换完没有中文才用
  const PH = [['硕士全职', "Master's, full-time"], ['博士', 'PhD'], ['全职', 'full-time'], ['在职跳槽', 'switching jobs'], ['实习', 'intern'], ['应届', 'new grad'], ['校招', 'new grad'], ['社招', 'experienced hire'], ['（', ' ('], ['）', ')'], ['，', ', ']];
  const phrase = t => { let v = t; for (const [a, b] of PH) v = v.split(a).join(b); return CJ.test(v) ? null : v };
  function tr(s) {
    const t = s.trim(); if (!t || !CJ.test(t)) return null;
    let v = UI[t] ?? CH[t] ?? TAG[t] ?? SUB[t];
    if (v == null) { const m = t.match(/^(.+) (\d+)$/); if (m && TAG[m[1]]) v = TAG[m[1]] + ' ' + m[2] }
    if (v == null) for (const [re, rep] of RX) if (re.test(t)) { v = t.replace(re, rep); break }
    if (v == null) for (const [re, rep] of CK) if (re.test(t)) { const m = t.match(re); v = rep.replace(/\$(\d+)/g, (_, i) => CKX[m[+i]] ?? m[+i]); break }
    if (v == null && / · \d{4}-\d\d-\d\d$/.test(t)) v = phrase(t);
    return v == null ? null : s.replace(t, v);
  }
  let on = false, busy = false;
  const touched = new Set();
  function doNode(n) {
    const p = n.parentElement; if (!p || p.closest(SKIP)) return;
    if (n.__en !== undefined && n.nodeValue === n.__en) return;
    const v = tr(n.nodeValue); if (v == null) return;
    n.__zh = n.nodeValue; n.__en = v; n.nodeValue = v; touched.add(n);
  }
  function doAttrs(e) {
    for (const a of ['title', 'placeholder']) {
      const cur = e.getAttribute && e.getAttribute(a); if (!cur) continue;
      const k = '__' + a; if (e[k] && e[k].en === cur) continue;
      const v = tr(cur); if (v == null) continue;
      e[k] = { zh: cur, en: v }; e.setAttribute(a, v); touched.add(e);
    }
  }
  function apply(root) {
    if (!root) return; busy = true;
    if (root.nodeType === 3) doNode(root);
    else {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) doNode(n);
      doAttrs(root); root.querySelectorAll && root.querySelectorAll('[title],[placeholder]').forEach(doAttrs);
    }
    busy = false;
  }
  function restore() {
    busy = true;
    touched.forEach(x => {
      if (x.nodeType === 3) { if (x.nodeValue === x.__en) x.nodeValue = x.__zh; delete x.__en }
      else for (const a of ['title', 'placeholder']) { const k = '__' + a; if (x[k] && x.getAttribute(a) === x[k].en) x.setAttribute(a, x[k].zh); delete x[k] }
    });
    touched.clear(); busy = false;
  }
  const mo = new MutationObserver(ms => {
    if (!on || busy) return;
    for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach(x => apply(x));
      else if (m.type === 'characterData') apply(m.target);
      else if (m.type === 'attributes') apply(m.target);
    }
  });
  function set(lang) {
    const want = lang === 'en';
    if (want === on) { if (on) apply(document.body); return }
    on = want;
    if (on) { apply(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder'] }) }
    else { mo.disconnect(); restore() }
    document.documentElement.lang = on ? 'en' : 'zh-CN';
  }
  window.OJI18N = { set, tr };
})();
