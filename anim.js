/* 题解动画（12-27）：浏览器里真跑这份题解（oj/anim.py 逐行记录），这里只负责画。
   OjAnim.open(el, { prob, code, notes, en, judge })
   prob = { tests } 或 { mock }；notes = { 行号: [中文, English] }：经典解法的逐行讲解，走到那一行就显示。 */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = `.an{border:1px solid var(--line);border-radius:10px;margin:10px 0 14px;overflow:hidden;background:var(--card,transparent)}
.an .cap{min-height:46px;padding:9px 12px;border-bottom:1px solid var(--line);font-size:14px;line-height:1.55}.an .cap small{display:block;opacity:.7;font-size:12.5px}
.an .st{padding:10px 12px;overflow:auto;max-height:46vh;min-height:120px}
.an .code .st{padding:0;min-height:0;overflow:visible}
.an .bar{display:flex;gap:6px;align-items:center;padding:8px 10px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);flex-wrap:wrap}
.an .bar button,.an .bar select{border:1px solid var(--line);background:transparent;color:inherit;border-radius:7px;padding:4px 10px;font-size:13px;cursor:pointer;min-width:34px}
.an .bar button.pl{background:#2f6fed;color:#fff;border-color:#2f6fed}.an .bar input[type=range]{flex:1;min-width:90px;accent-color:#2f6fed}.an .bar .no{font-size:12px;opacity:.7;font-variant-numeric:tabular-nums;white-space:nowrap}
.an .code{margin:0;padding:8px 0;max-height:38vh;overflow:auto;font:12.5px/1.65 ui-monospace,Menlo,monospace;border:0;border-radius:0;white-space:pre}
.an .code div{padding:0 12px 0 0;min-width:max-content}.an .code i{display:inline-block;width:34px;text-align:right;margin-right:12px;opacity:.4;font-style:normal;user-select:none}
.an .code .on{background:rgba(47,111,237,.17);box-shadow:inset 3px 0 #2f6fed}
.an .vr{margin:0 0 12px}.an .vn{font:600 12px ui-monospace,Menlo,monospace;opacity:.75;margin-bottom:3px}
.an .row{display:flex;gap:3px;align-items:flex-start;flex-wrap:nowrap}
.an .c{min-width:32px;text-align:center;flex:none}.an .c b{display:block;border:1.5px solid var(--line);border-radius:6px;padding:4px 7px;font:500 13.5px ui-monospace,Menlo,monospace;min-height:17px;transition:background .25s,border-color .25s}
.an .c u{display:block;text-decoration:none;font-size:10px;opacity:.45;line-height:1.5}.an .c em{display:block;font:600 11.5px/1.3 ui-monospace,Menlo,monospace;color:#2f6fed;font-style:normal}
.an .neg b{color:#d9480f}.an .tch b{border-color:#f59f00;background:rgba(245,159,0,.14)}.an .chg b,.an .chip.chg{border-color:#2b9348;background:rgba(43,147,72,.2)}
.an .chips{display:flex;gap:6px;flex-wrap:wrap}.an .chip{border:1.5px solid var(--line);border-radius:7px;padding:2px 8px;font:13px ui-monospace,Menlo,monospace;transition:background .25s}.an .chip s{text-decoration:none;opacity:.6}
.an table{width:auto;border-collapse:separate;border-spacing:3px}.an td{border:1.5px solid var(--line);border-radius:5px;min-width:26px;height:26px;text-align:center;font:13px ui-monospace,Menlo,monospace;padding:0 4px}.an td.h{border:0;font-size:10px;opacity:.5}.an td.p{opacity:1;color:#2f6fed;font-weight:700}
.an td.tch{border-color:#f59f00;background:rgba(245,159,0,.14)}.an td.chg{border-color:#2b9348;background:rgba(43,147,72,.2)}
.an svg text{font:600 13px ui-monospace,Menlo,monospace;fill:currentColor}.an svg .pt{font-size:11.5px;fill:#2f6fed}
.an .edit{display:none;padding:8px 12px;border-bottom:1px solid var(--line)}.an .edit.show{display:block}.an .edit textarea{width:100%;box-sizing:border-box;min-height:64px;font:13px ui-monospace,Menlo,monospace;background:transparent;color:inherit;border:1px solid var(--line);border-radius:7px;padding:7px}
.an .trie{font:14px/1.6 ui-monospace,Menlo,monospace;white-space:pre}.an .trie b{border:1.5px solid var(--line);border-radius:6px;padding:0 6px}.an .trie b.at{border-color:#2f6fed;background:rgba(47,111,237,.14)}.an .trie b.chg{border-color:#2b9348;background:rgba(43,147,72,.2)}.an .trie em{color:#2f6fed;font-style:normal;font-size:12px}
.an .err{color:#d6336c}`;
  const plain = v => typeof v !== 'object' || v === null;
  function txt(v) {   // 一行文字
    if (plain(v)) return String(v);
    if (v.k === 'str') return '"' + v.v + (v.n > v.v.length ? '…' : '') + '"';
    if (v.k === 'node') return v.v;
    if (v.k === 'trie') { const r = v.rows[0]; return r ? '●' : '' }
    const more = v.n > v.v.length ? ', …' : '';
    if (v.k === 'map') return '{' + v.v.map(([a, b]) => txt(a) + ': ' + txt(b)).join(', ') + more + '}';
    if (v.k === 'obj') return v.c + '(' + v.v.map(([a, b]) => a + '=' + txt(b)).join(', ') + ')';
    const [l, r] = v.k === 'tup' ? ['(', ')'] : v.k === 'set' ? ['{', '}'] : ['[', ']'];
    return l + v.v.map(txt).join(', ') + more + r;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isInt = v => typeof v === 'string' && /^-?\d+$/.test(v);

  function drawVars(st, prev, ptr) {
    const V = Object.fromEntries(st.v), P = prev ? Object.fromEntries(prev.v) : null, tch = st.t || [];
    const marks = (a, ax, n) => {   // 哪些变量指着 a 的哪一格
      const m = {};
      for (const [k, x] of Object.entries(ptr[a] || {})) if (x === ax && isInt(V[k]) && +V[k] >= 0 && +V[k] < n) (m[+V[k]] = m[+V[k]] || []).push(k);
      return m;
    };
    let big = '', small = '';
    const tr = st.v.filter(([, v]) => v && v.k === 'trie'), top = tr.slice().sort((a, b) => b[1].rows.length - a[1].rows.length)[0];
    if (top) {   // 字典树：画最大的那棵，别的变量只标在节点上；● = 一个词在这里结束
      const old = P && Object.values(P).filter(v => v && v.k === 'trie').sort((a, b) => b.rows.length - a.rows.length)[0], had = old && Object.fromEntries(old.rows.map(r => [r[0], r[3]]));
      big += `<div class="vr"><div class="trie">${top[1].rows.map(([id, pre, ch, e]) => { const w = tr.filter(([k, v]) => v.id === id && !(k === 'self' && id === top[1].id)).map(x => x[0]); return `<div>${esc(pre)}<b class="${had && had[id] !== e ? 'chg' : w.length ? 'at' : ''}">${esc(ch)}</b>${e ? ' ●' : ''}${w.length ? ` <em>← ${esc(w.join(', '))}</em>` : ''}</div>` }).join('')}</div></div>`;
    }
    for (const [k, v] of st.v) {
      if (v && v.k === 'trie') continue;
      const old = P && k in P ? P[k] : undefined, chg = P && !same(old, v);
      const seq = !plain(v) && (['arr', 'deq'].includes(v.k) || (v.k === 'str' && ptr[k])) ? (v.k === 'str' ? [...v.v] : v.v) : null;
      const grid = seq && seq.length && seq.every(r => !plain(r) && ['arr', 'str'].includes(r.k)) && ptr[k] && Object.values(ptr[k]).includes(1) || (seq && seq.length > 1 && seq.every(r => !plain(r) && r.k === 'arr' && r.v.every(plain) && r.v.length === seq[0].v.length && r.v.length > 1));
      if (grid) {
        const rows = seq.map(r => r.k === 'str' ? [...r.v] : r.v), w = Math.max(...rows.map(r => r.length)), mr = marks(k, 0, rows.length), mc = marks(k, 1, w);
        const orow = old && old.v ? old.v.map(r => r && r.v ? (r.k === 'str' ? [...r.v] : r.v) : []) : [];
        big += `<div class="vr"><div class="vn">${esc(k)}</div><table><tr><td class="h"></td>${Array.from({ length: w }, (_, j) => `<td class="h ${mc[j] ? 'p' : ''}">${mc[j] ? esc(mc[j].join(',')) + '=' : ''}${j}</td>`).join('')}</tr>` +
          rows.map((r, i) => `<tr><td class="h ${mr[i] ? 'p' : ''}">${mr[i] ? esc(mr[i].join(',')) + '=' : ''}${i}</td>${r.map((x, j) => `<td class="${old && !same((orow[i] || [])[j], x) ? 'chg' : tch.some(t => t[0] === k && t[1] === i && t[2] === j) ? 'tch' : ''}">${esc(txt(x))}</td>`).join('')}</tr>`).join('') + `</table></div>`;
      } else if (seq && seq.length) {
        const m = marks(k, 0, seq.length), os = old && old.v ? (old.k === 'str' ? [...old.v] : old.v) : null;
        big += `<div class="vr"><div class="vn">${esc(k)}${v.k === 'deq' ? '（deque）' : ''}</div><div class="row">` + seq.map((x, i) => {
          const c = os && !same(os[i], x) ? 'chg' : tch.some(t => t[0] === k && t.length === 2 && (t[1] === i || v.k === 'deq' && t[1] === i - v.n)) ? 'tch' : '';
          return `<div class="c ${c} ${typeof x === 'string' && /^-\d/.test(x) ? 'neg' : ''}"><b>${esc(txt(x))}</b><u>${i}</u>${(m[i] || []).map(n => `<em>${esc(n)}↑</em>`).join('')}</div>`;
        }).join('') + (v.n > seq.length ? `<div class="c"><b>…${v.n}</b></div>` : '') + `</div></div>`;
      } else if (!plain(v) && ['map', 'set'].includes(v.k) && v.v.length) {
        const os = old && old.v ? old.v.map(x => JSON.stringify(x)) : [];
        const hit = tch.filter(t => t[0] === k).map(t => String(t[1]));
        big += `<div class="vr"><div class="vn">${esc(k)}</div><div class="chips">` + v.v.map(x => `<span class="chip ${P && !os.includes(JSON.stringify(x)) ? 'chg' : ''}" ${v.k === 'map' && hit.includes(plain(x[0]) ? String(x[0]) : x[0].v) ? 'style="border-color:#f59f00"' : ''}>${v.k === 'map' ? `<s>${esc(txt(x[0]))}:</s> ${esc(txt(x[1]))}` : esc(txt(x))}</span>`).join('') + `</div></div>`;
      } else if (plain(v) || v.k !== 'node' || !st.h) small += `<span class="chip ${chg ? 'chg' : ''}"><s>${esc(k)} =</s> ${esc(txt(v))}</span>`;
      if (!plain(v) && v.k === 'node') small += '';
    }
    for (const [k, v] of st.v) if (v === 'None' && st.h && P && P[k] && P[k].k === 'node') small = small.replace(`<s>${esc(k)} =</s> None`, `<s>${esc(k)} =</s> None`);
    return { big, small: small ? `<div class="vr"><div class="chips">${small}</div></div>` : '' };
  }

  function drawNodes(st, prev) {   // 链表 / 二叉树：节点按 id 认，指针变量标在节点上
    if (!st.h || !st.h.length) return '';
    const N = Object.fromEntries(st.h.map(h => [h[0], h])), O = prev && prev.h ? Object.fromEntries(prev.h.map(h => [h[0], h])) : null;
    const who = {}; st.v.forEach(([k, v]) => { if (v && v.k === 'node') (who[v.id] = who[v.id] || []).push(k.replace('self.', '')) });
    const chg = id => O && (!O[id] || !same(O[id], N[id]));
    const tree = st.h.some(h => h[5]);
    const arrow = '<defs><marker id="anar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="currentColor"/></marker></defs>';
    const node = (id, x, y) => `<circle cx="${x}" cy="${y}" r="16" fill="${chg(id) ? 'rgba(43,147,72,.22)' : who[id] ? 'rgba(47,111,237,.14)' : 'transparent'}" stroke="${chg(id) ? '#2b9348' : who[id] ? '#2f6fed' : 'currentColor'}" stroke-width="1.6" stroke-opacity="${chg(id) || who[id] ? 1 : .4}"/><text x="${x}" y="${y + 4.5}" text-anchor="middle">${esc(N[id][1])}</text>`;
    if (tree) {
      const kids = new Set(st.h.flatMap(h => [h[3], h[4]]).filter(Boolean)), roots = st.h.map(h => h[0]).filter(i => !kids.has(i)), pos = {}; let col = 0, deep = 0;
      const place = (id, d) => { if (!N[id] || pos[id]) return; pos[id] = [0, d]; deep = Math.max(deep, d); const [l, r] = [N[id][3], N[id][4]]; if (l) place(l, d + 1); else if (r) col += .5; pos[id][0] = col++; if (r) place(r, d + 1); else if (l) col += .5 };
      roots.sort((a, b) => a - b).forEach(r => { place(r, 0); col += .6 });
      const X = i => 26 + pos[i][0] * 38, Y = i => 24 + pos[i][1] * 62; let s = '';
      st.h.forEach(h => { [h[3], h[4]].forEach(c => { if (c && pos[c]) s += `<line x1="${X(h[0])}" y1="${Y(h[0]) + 16}" x2="${X(c)}" y2="${Y(c) - 16}" stroke="currentColor" stroke-opacity=".4"/>` }); if (h[2] && pos[h[2]]) s += `<path d="M${X(h[0]) + 16} ${Y(h[0])}L${X(h[2]) - 17} ${Y(h[2])}" stroke="#2b9348" stroke-dasharray="4 3" marker-end="url(#anar)"/>` });
      st.h.forEach(h => { s += node(h[0], X(h[0]), Y(h[0])); if (who[h[0]]) s += `<text class="pt" x="${X(h[0])}" y="${Y(h[0]) + 29}" text-anchor="middle">${esc(who[h[0]].join(' '))}</text>` });
      const w = 40 + Math.max(1, col) * 38, hh = 24 + deep * 62 + 38; return `<div class="vr"><svg width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}">${arrow}${s}</svg></div>`;
    }
    const nxt = new Set(st.h.map(h => h[2]).filter(Boolean)), done = {}; let s = '', y = 40, w = 0;
    const heads = [...st.h.map(h => h[0]).filter(i => !nxt.has(i)).sort((a, b) => a - b), ...st.h.map(h => h[0])];
    for (const h of heads) {
      if (done[h]) continue; let id = h, x = 24;
      while (id && N[id] && !done[id]) {
        done[id] = [x, y]; s += node(id, x, y); (who[id] || []).forEach((n, i) => { s += `<text class="pt" x="${x}" y="${y + 30 + i * 13}" text-anchor="middle">${esc(n)}</text>` });
        const nx = N[id][2];
        if (!nx) s += `<text x="${x + 24}" y="${y + 4}" opacity=".45" style="font-size:11px">None</text>`;
        else if (!done[nx]) s += `<line x1="${x + 16}" y1="${y}" x2="${x + 41}" y2="${y}" stroke="currentColor" marker-end="url(#anar)"/>`;
        else { const [a, b] = done[nx]; s += `<path d="M${x} ${y - 16}Q${(x + a) / 2} ${Math.min(y, b) - 44} ${a + 3} ${b - 17}" fill="none" stroke="#d9480f" stroke-width="1.5" marker-end="url(#anar)"/>` }
        x += 58; id = nx;
      }
      w = Math.max(w, x + 30); y += 84;
    }
    st.h.forEach(h => { if (h[6] && done[h[6]]) { const [x, yy] = done[h[0]], [a, b] = done[h[6]], self = h[0] === h[6]; s += self ? `<path d="M${x - 9} ${yy - 14}q-2 -20 9 -20t9 18" fill="none" stroke="#9c36b5" stroke-dasharray="4 3" marker-end="url(#anar)"/>` : `<path d="M${x} ${yy - 16}Q${(x + a) / 2} ${Math.min(yy, b) - 46} ${a} ${b - 18}" fill="none" stroke="#9c36b5" stroke-dasharray="4 3" marker-end="url(#anar)"/>` } });
    return `<div class="vr"><svg width="${w}" height="${y - 40}" viewBox="0 0 ${w} ${y - 40}">${arrow}${s}</svg></div>`;
  }

  function caption(st, prev, notes, en, lines) {
    const T = (a, b) => en ? b : a, n = notes && notes[st.l], out = [];
    if (st.k === 'call') out.push(T('进入 ', 'Enter ') + `<b>${esc(st.fn)}(${(st.a || []).map(([k, v]) => esc(k) + '=' + esc(txt(v).slice(0, 40))).join(', ')})</b>`);
    else if (st.k === 'ret') out.push(`<b>${esc(st.fn)}</b> ` + T('返回 ', 'returns ') + `<b>${esc(txt(st.r).slice(0, 120))}</b>`);
    if (st.b != null && st.bk !== 'for') out.push(st.b ? T('条件成立，进去', 'Condition is true') : T('条件不成立，跳过', 'Condition is false'));
    else if (st.bk === 'for') out.push(st.b ? T('下一轮', 'Next round') : T('循环结束', 'Loop ends'));
    if (prev && st.k !== 'call') {
      const P = Object.fromEntries(prev.v), ch = [];
      for (const [k, v] of st.v) {
        if (k in P && same(P[k], v)) continue;
        if (plain(v) || v.k === 'node' || v.k === 'tup') ch.push(`<b>${esc(k)}</b>${k in P ? '：' + esc(txt(P[k]).slice(0, 24)) + ' → ' : ' = '}${esc(txt(v).slice(0, 40))}`);
        else if (P[k] && P[k].v && ['arr', 'deq'].includes(v.k)) { const i = v.v.findIndex((x, j) => !same(x, P[k].v[j])); if (v.v.length === P[k].v.length && i >= 0 && plain(v.v[i])) ch.push(`<b>${esc(k)}[${i}]</b>：${esc(txt(P[k].v[i]))} → ${esc(txt(v.v[i]))}`) }
      }
      if (ch.length) out.push(ch.slice(0, 4).join(en ? '; ' : '；'));
    }
    const auto = out.join(en ? '. ' : '。');
    if (n) return `💡 ${esc(n[en ? 1 : 0])}${auto ? `<small>${auto}</small>` : ''}`;
    return auto || `<span style="opacity:.6">${esc((lines[st.l - 1] || '').trim().slice(0, 90))}</span>`;
  }

  function open(el, o) {
    if (!document.getElementById('ancss')) { const s = document.createElement('style'); s.id = 'ancss'; s.textContent = CSS; document.head.append(s) }
    const en = o.en, T = (a, b) => en ? b : a, lines = o.code.split('\n'), hl = window.pyHL ? pyHL(o.code) : lines.map(esc);
    const tests = o.prob.mock ? [] : o.prob.tests.slice(0, 8);
    el.innerHTML = `<div class="an"><div class="cap">${T('正在运行这份代码…', 'Running this code…')}</div><div class="st"></div>
      <div class="bar"><button data-a="0" title="${T('回到开头', 'Start')}">⏮</button><button data-a="-1" title="${T('上一步', 'Back')}">◀</button><button class="pl" data-a="p">▶ ${T('播放', 'Play')}</button><button data-a="1" title="${T('下一步', 'Next')}">▶|</button><input type="range" min="0" max="0" value="0" aria-label="${T('进度', 'Progress')}"><span class="no"></span>
      <select class="sp" aria-label="${T('速度', 'Speed')}"><option value="3600">0.25×</option><option value="1600">0.5×</option><option value="900" selected>1×</option><option value="450">2×</option><option value="200">4×</option></select>
      ${tests.length > 1 ? `<select class="ts" aria-label="${T('用例', 'Example')}">${tests.map((_, i) => `<option value="${i}">${T('例子', 'Example')} ${i + 1}</option>`).join('')}</select>` : ''}<button data-a="e">✎ ${T('改输入', 'Edit input')}</button></div>
      <div class="edit"><textarea spellcheck="false"></textarea><button data-a="r" style="margin-top:6px;border:1px solid var(--line);border-radius:7px;padding:4px 12px;background:transparent;color:inherit;cursor:pointer">${T('用这个输入跑', 'Run with this input')}</button></div>
      <pre class="code">${hl.map((h, i) => `<div data-l="${i + 1}"><i>${i + 1}</i>${h || ' '}</div>`).join('')}</pre></div>`;
    const A = el.querySelector('.an'), $ = s => A.querySelector(s), cap = $('.cap'), box = $('.st'), rg = $('input[type=range]'), code = $('.code'), pl = $('.pl');
    let S = [], R = {}, i = 0, tm = 0, ti = o.t || 0, seq = 0;
    if ($('.ts')) $('.ts').value = ti;
    const stop = () => { clearInterval(tm); tm = 0; pl.textContent = '▶ ' + T('播放', 'Play') };
    const prevOf = k => { for (let j = k - 1; j >= 0; j--) if (S[j].d === S[k].d && S[j].fn === S[k].fn) return S[j]; else if (S[j].d < S[k].d) return null; return null };
    function show(k) {
      if (!S.length) return; i = Math.max(0, Math.min(S.length - 1, k)); const st = S[i], pv = st.k === 'call' ? null : prevOf(i), last = i === S.length - 1;
      cap.innerHTML = caption(st, pv, o.notes, en, lines) + (last ? `<small>${R.cut ? T('步数太多，只放前 ', 'Too many steps, showing the first ') + S.length + T(' 步；换小一点的输入可以看完整。', '; try a smaller input.') : R.error ? `<span class="err">${esc(R.error)}</span>` : `✅ ${T('结果：', 'Result: ')}<b>${esc(R.ret)}</b>`}</small>` : '');
      const v = drawVars(st, pv, R.ptr); box.innerHTML = drawNodes(st, pv) + v.big + v.small;
      rg.value = i; $('.no').textContent = `${i + 1} / ${S.length}`;
      code.querySelectorAll('.on').forEach(x => x.classList.remove('on')); const ln = code.querySelector(`[data-l="${st.l}"]`);
      if (ln) { ln.classList.add('on'); const t = ln.offsetTop - code.offsetTop; if (t < code.scrollTop + 10 || t > code.scrollTop + code.clientHeight - 40) code.scrollTop = t - code.clientHeight / 2 }
    }
    async function run(text) {
      stop(); const my = ++seq; cap.textContent = T('正在运行这份代码…', 'Running this code…');
      const prob = o.prob.mock ? { mock: o.prob.mock } : { t: tests[ti] };
      const r = await o.judge('anim', [prob, o.code, text ?? null], 15000);
      if (my !== seq || !A.isConnected) return;
      if (!r || !r.steps || !r.steps.length) { S = []; box.innerHTML = ''; cap.innerHTML = `<span class="err">${esc((r && (r.error || r.compile || r.why)) || T('没跑出来，换个输入试试', 'It did not run; try another input'))}</span>`; if (r && r.input) $('textarea').value = r.input; return }
      R = r; S = r.steps; rg.max = S.length - 1; if (text == null) $('textarea').value = r.input || ''; box.style.minHeight = ''; show(0);
    }
    A.addEventListener('click', e => {
      const a = e.target.dataset && e.target.dataset.a; if (a == null) return;
      if (a === 'p') { if (tm) return stop(); if (i >= S.length - 1) show(0); pl.textContent = '⏸ ' + T('暂停', 'Pause'); tm = setInterval(() => { if (!A.isConnected) return clearInterval(tm); if (i >= S.length - 1) return stop(); show(i + 1) }, +$('.sp').value) }
      else if (a === 'e') $('.edit').classList.toggle('show');
      else if (a === 'r') run($('textarea').value);
      else { stop(); show(a === '0' ? 0 : i + +a) }
    });
    try { const v = localStorage.getItem('oj.an.sp'); if (v && [...$('.sp').options].some(x => x.value === v)) $('.sp').value = v } catch (x) {}   // 记住上次选的速度
    $('.sp').onchange = () => { try { localStorage.setItem('oj.an.sp', $('.sp').value) } catch (x) {} if (tm) { stop(); pl.click() } };
    if ($('.ts')) $('.ts').onchange = e => { ti = +e.target.value; run(null) };
    rg.oninput = () => { stop(); show(+rg.value) };
    A.tabIndex = 0; A.style.outline = 'none';
    A.addEventListener('keydown', e => { if (/TEXTAREA|SELECT|INPUT/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') { stop(); show(i + 1); e.preventDefault() } else if (e.key === 'ArrowLeft') { stop(); show(i - 1); e.preventDefault() } });
    run(null);
  }
  window.OjAnim = { open };
})();
