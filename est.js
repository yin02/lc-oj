/* 「看数据范围推算法」（12-28）：把数据范围代进复杂度算次数，再说从哪条范围想到这种算法。数据是 d.est，由 ~/lc-oj/add_est.py 算好；做题页和 mock 面试官栏共用。 */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sup = s => esc(s).replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>').replace(/\^\(([^()]+)\)/g, '<sup>$1</sup>').replace(/\^(-?[\w.]+)/g, '<sup>$1</sup>');
  const num = v => {
    if (v > 1e40) return '10<sup>40</sup>+';
    if (v < 1e4) return String(v < 10 ? Math.round(v * 10) / 10 : Math.round(v));
    const k = Math.floor(Math.log10(v) + 1e-9), m = Math.round(v / 10 ** k * 10) / 10;
    return m === 10 ? `10<sup>${k + 1}</sup>` : m === 1 ? `10<sup>${k}</sup>` : `${m}×10<sup>${k}</sup>`;
  };
  const V = { ok: ['✓ 能过', '✓ fits'], slow: ['⚠ Python 偏慢', '⚠ slow in Python'], no: ['✗ 会超时', '✗ too slow'], up: ['△ 最坏情况偏大，一般跑不满', '△ large worst case, rarely reached'] };
  const T = [['≤ 12', 'n!', '全排列、回溯', 'permutations, backtracking'], ['≤ 20', '2^n', '状态压缩、枚举子集', 'bitmask DP, subsets'], ['≤ 100', 'n^3', '三重循环、区间 DP、Floyd', 'triple loop, interval DP, Floyd'],
    ['≤ 5000', 'n^2', '两重循环、二维 DP', 'double loop, 2D DP'], ['≤ 10^5', 'n log n', '排序、堆、二分、线段树', 'sorting, heap, binary search, segment tree'],
    ['≤ 10^6', 'n', '双指针、滑动窗口、前缀和、哈希、单调栈', 'two pointers, sliding window, prefix sum, hashing, monotonic stack'], ['≥ 10^9', 'log n', '二分答案、快速幂、数学、数位 DP', 'binary search, fast power, math, digit DP']];
  function css() {
    if (document.getElementById('estcss')) return; const s = document.createElement('style'); s.id = 'estcss';
    s.textContent = `.est{margin:12px 0;border:1px solid var(--line,#ddd);border-radius:10px;padding:0 12px;font-size:13.5px;line-height:1.65}.est>summary{cursor:pointer;padding:9px 0;font-weight:600}.est>summary .es{font-weight:400;opacity:.75;margin-left:6px}
.est .en{margin:0 0 8px;opacity:.85}.est .tw{overflow-x:auto}.est table{border-collapse:collapse;width:100%;margin:0 0 8px}.est td,.est th{padding:5px 10px 5px 0;text-align:left;border-top:1px solid var(--line,#ddd);vertical-align:top;font-size:13px}.est th{border-top:0;font-weight:500;opacity:.65}
.est td.o,.est td.c{white-space:nowrap;font-variant-numeric:tabular-nums}.est .v{white-space:nowrap;font-weight:600}.est .v.ok{color:var(--green,#1a7f4b)}.est .v.slow,.est .v.up{color:var(--amber,#a86a00)}.est .v.no{color:var(--red,#c8372d)}.est .v.up{white-space:normal}
.est .why{margin:0 0 10px}.est .cheat{margin:0 0 10px}.est .cheat summary{cursor:pointer;opacity:.75;font-size:13px}.est sup{font-size:.72em;line-height:0}`;
    document.head.append(s);
  }
  function html(e, en, open) {
    if (!e || !e.r || (!e.r.length && !e.s)) return ''; css(); const L = (a, b) => en ? b : a, has = /[一-鿿]/;
    const best = e.r.find(r => r[4] === 'ok') || e.r.find(r => r[4] === 'up') || e.r[e.r.length - 1], bad = e.r.find(r => r !== best && (r[4] === 'no' || r[4] === 'slow'));
    const short = [bad && `O(${sup(bad[2])}) ${bad[4] === 'no' ? '✗' : '⚠'}`, best && `O(${sup(best[2])})${best[4] === 'ok' ? ' ✓' : ''}`].filter(Boolean).join(' → ');
    const ns = e.n.map(([k, z, x, v]) => { const d = en ? (has.test(x) ? '' : x) : z; return `<b>${esc(k)}</b>${d && d !== k ? L('（', ' (') + esc(d) + L('）', ')') : ''} ≤ ${num(v)}` }).join(L('，', ', '));
    const rows = e.r.map(r => `<tr><td>${esc(en ? r[1] : r[0])}</td><td class="o">O(${sup(en ? r[2].replace(/卡特兰数级?/, 'Catalan(n)').replace('字符集', 'alphabet').replace(/[一-鿿]+/g, 'count') : r[2])})</td><td class="c">≈ ${num(r[3])}${r[5] ? L(' / 每次调用', ' per call') + (e.q ? `<br>× ${num(e.q)} ${L('次调用', 'calls')} ≈ ${num(r[3] * e.q)}` : '') : ''}</td><td class="v ${r[4]}">${r[4] ? V[r[4]][en ? 1 : 0] : ''}</td></tr>`).join('');
    return `<details class="est"${open ? ' open' : ''}><summary>🧮 ${L('看数据范围推算法', 'From the constraints to the algorithm')}<span class="es">${short}</span></summary>${ns ? `<p class="en">${L('最大规模：', 'Largest input: ')}${ns}${e.p ? L('。这道追问没单独写范围的部分按原题算', '. Where this follow-up gives no limit, the original one is used') : ''}</p>` : ''}
${rows ? `<div class="tw"><table><thead><tr><th>${L('做法', 'Approach')}</th><th>${L('复杂度', 'Time')}</th><th>${L('大约几次', 'Steps')}</th><th>${L('行不行', 'Fits?')}</th></tr></thead><tbody>${rows}</tbody></table></div>` : ''}${e.s ? `<p class="why"><b>${L('怎么想到：', 'How to get there: ')}</b>${sup(e.s[en ? 1 : 0])}</p>` : ''}
<details class="cheat"><summary>${L('通用对照：n 多大用什么（Python 按每秒约一千万步估）', 'Cheat sheet: size of n → algorithm (about 10 million Python steps per second)')}</summary><div class="tw"><table><tbody>${T.map(t => `<tr><td class="o">n ${sup(t[0])}</td><td class="o">O(${sup(t[1])})</td><td>${esc(t[en ? 3 : 2])}</td></tr>`).join('')}</tbody></table></div></details></details>`;
  }
  window.EST = { html };
})();
