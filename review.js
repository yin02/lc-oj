/* 复习本的「今日复习」（12-31）：复习本条目 + 错题 + 刷题复习卡 + 系统设计 / Agent 八股 混在一起翻。
   复习本条目、错题的进度记在 NB（nb: 键）；其余卡记在 lccards.v1（和复习卡页面同一份，走同一个 api/sync）。 */
const RV_CATS = [['note', '我的备注', 'My notes', '✍️'], ['diff', '提交对比', 'My fixes', '🔀'], ['code', '刷题', 'Coding', '💻'], ['tpl', '算法模板', 'Templates', '🧩'], ['sd', '系统设计', 'System design', '🏗'], ['ai', 'Agent 八股', 'Agent Q&A', '🤖'], ['ja', '日语', 'Japanese', '🗾'], ['other', '其它', 'Other', '📎']];
const rvCatName = k => { const c = RV_CATS.find(x => x[0] === k); return c ? c[3] + ' ' + NBT(c[1], c[2]) : k };
function rvCat(v) {   // 没标类别的旧条目按来源和标题猜；点开条目能改
  if (v.cat) return v.cat; if (v.kind !== 'c') return 'code';
  const s = (v.t || '') + ' ' + (v.src || '');
  if (/日语|koi/i.test(s) || /[ぁ-んァ-ヶ]/.test(v.t || '')) return 'ja'; if (/模板|template/i.test(s)) return 'tpl';
  if (/系统设计|system design|一致性哈希|限流|分库|分片|消息队列|kafka|redis|cdn|负载均衡/i.test(s)) return 'sd';
  if (/agent|rag|llm|大模型|prompt|mcp/i.test(s)) return 'ai';
  return /cycl|dfs|bfs|heap|二分|环检测|递归|双指针|滑动窗口|动态规划/i.test(s) || /```python|leetcode/.test(v.md || '') || v.own ? 'code' : 'other';
}
const RV_KEY = 'lccards.v1', RV_NEW = { tpl: 6, note: 4, diff: 4, code: 3, sd: 4, ai: 1 }, RV_ROUND = 20;   // 每天各类最多放几张没见过的
let RS = null, RV_DECK = [], RV_CARDS = [], RVQ = null, RVP = 0, RVF = false, RVN = 0, RVG = [0, 0, 0, 0], rvLock = false, rvT = null, rvBusy = false;
function rvLoad() { try { RS = JSON.parse(localStorage.getItem(RV_KEY)) || {} } catch (e) { RS = {} } RS.cards = RS.cards || {}; RS.days = RS.days || {} }
rvLoad();
const rvDay = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4 - 4 * 36e5) / NB_DAY);   // 凌晨 4 点换天，和复习卡一致
const rvEnd = () => (rvDay() + 1) * NB_DAY + new Date().getTimezoneOffset() * 6e4 + 4 * 36e5 - 1;
/* FSRS-4.5，和复习卡页面同一套参数 */
const RW = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
function rvSched(c, g, now) {
  const cl = x => Math.min(10, Math.max(1, x)), d0 = k => cl(RW[4] - (k - 3) * RW[5]), at = n => { const x = new Date(now + n * NB_DAY); x.setHours(4, 0, 0, 0); return +x };
  let s, d; if (!c) { s = RW[g - 1]; d = d0(g) } else {
    const r = Math.pow(1 + 19 / 81 * Math.max(0, (now - c.last) / NB_DAY) / c.s, -0.5); d = cl(RW[7] * d0(3) + (1 - RW[7]) * (c.d - RW[6] * (g - 3)));
    s = g === 1 ? Math.min(c.s, RW[11] * Math.pow(c.d, -RW[12]) * (Math.pow(c.s + 1, RW[13]) - 1) * Math.exp(RW[14] * (1 - r))) : c.s * (1 + Math.exp(RW[8]) * (11 - c.d) * Math.pow(c.s, -RW[9]) * (Math.exp(RW[10] * (1 - r)) - 1) * (g === 2 ? RW[15] : 1));
  }
  const n = g === 1 ? 0 : Math.max(1, Math.round(s)); return { s, d, due: g === 1 ? now + 6e5 : at(n) };
}
const rvRich = s => mdHTML(String(s == null ? '' : s)), rvUL = a => (a || []).length ? '<ul>' + a.map(x => '<li>' + rvRich(x).replace(/^<p>|<\/p>$/g, '') + '</li>').join('') + '</ul>' : '', rvSec = (h, b) => b ? `<h5>${h}</h5>${b}` : '';
const rvGet = {}, rvJSON = u => rvGet[u] = rvGet[u] || fetch(u).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() }).catch(e => { delete rvGet[u]; throw e });
async function rvInit() {
  const [a, b, m] = await Promise.all([rvJSON('cards.json').catch(() => null), rvJSON('review_deck.json').catch(() => []), rvJSON('review_must.json').catch(() => [])]); RV_DECK = m.concat(b);   // 必记的排最前
  let en = {}; if (NB_EN()) en = ((await rvJSON('cards_en.json').catch(() => null)) || {}).problems || {};
  RV_CARDS = []; for (const p of (a || {}).problems || []) { const e = en[p.id] || {}, add = (k, type, d) => RV_CARDS.push({ i: p.id + '-' + k, c: type === 'doubt' ? 'note' : 'code', type, d, p, t: p.no + '. ' + (e.title || p.title) });
    add('t', 'think', Object.assign({}, p.think, e.think)); for (const [k, f, ty] of [['q', 'quiz', 'quiz'], ['d', 'debug', 'debug'], ['m', 'doubts', 'doubt']]) ((e[f] && e[f].length ? e[f] : p[f]) || []).forEach((d, i) => add(k + (i + 1), ty, d)) }
  rvPanel(); rvSync(); rvMine(); rvTplLoad();
}
/* ---------- 今天要翻哪些 ---------- */
function rvPool() {   // { 类别: { due: [], fresh: [] } }
  const o = {}, put = (c, k, x) => { (o[c] = o[c] || { due: [], fresh: [] })[k].push(x) }, now = Date.now(), end = rvEnd(), day = rvDay();
  for (const [id, v] of Object.entries(NB)) {
    if (!v || v.del || v.sum) continue;
    if (v.kind === 'w') { if (!v.ok && v.due && v.due <= now) put('code', 'due', { k: 'w', id, due: v.due }) }
    else if (v.kind === 'p' && (w => w && !w.del && !w.ok && w.due && w.due <= now)(NB['w:' + v.pid])) continue;   // 同一题错题也到期：只出错题那张，打分时两边一起记
    else if (v.due && v.due <= now && v.day < nbToday()) put(rvCat(v), 'due', { k: 'nb', id, due: v.due });
  }
  const used = {}; for (const c of Object.values(RS.cards)) if (c && c.first === day) used[c.rc] = (used[c.rc] || 0) + 1;
  const seen = p => RS.cards[p + '-t'], all = RV_CARDS.slice().sort((a, b) => (a.type === 'doubt' ? 0 : a.type === 'think' ? 2 : 1) - (b.type === 'doubt' ? 0 : b.type === 'think' ? 2 : 1)); all.unshift(...RV_TPL, ...RV_MINE); all.push(...RV_DECK);
  for (const c of all) { const s = RS.cards[c.i];
    if (s) { if (s.due <= end) put(c.c, 'due', { k: 'card', id: c.i, card: c, due: s.due }) }
    else if ((used[c.c] || 0) < (RV_NEW[c.c] || 0) && (!c.type || c.type === 'think' || c.type === 'doubt' || seen(c.p.id))) { used[c.c] = (used[c.c] || 0) + 1; put(c.c, 'fresh', { k: 'card', id: c.i, card: c, fresh: 1 }) } }
  for (const x of Object.values(o)) x.due.sort((a, b) => a.due - b.due);
  return o;
}
function rvMix(o, only) {   // 刷题三张、系统设计一张、别的一张，轮着来
  const L = k => o[k] && (!only || only === k) ? o[k].due.concat(o[k].fresh) : [], T = rvTplSort(L('tpl')), a = L('code'), b = L('sd'), c = [L('ja'), L('ai'), L('other')].flat(), q = L('note'), r = L('diff'), me = [], out = []; while (q.length || r.length) me.push(...r.splice(0, 1), ...q.splice(0, 1));
  out.push(...T.splice(0, 8), ...me.splice(0, 6)); a.unshift(...T);   // 先过模板，再看自己的备注和提交对比
  while (a.length || b.length || c.length || me.length) out.push(...me.splice(0, 1), ...a.splice(0, 3), ...b.splice(0, 1), ...c.splice(0, 1)); return out;
}
/* ---------- 动效小工具 ---------- */
const rvStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches, rvWait = ms => new Promise(r => setTimeout(r, rvStill() ? 0 : ms));
document.documentElement.classList.add('intro'); let rvIntroT = null;
const rvSwap = () => { const h = document.documentElement.classList; h.add('swap'); clearTimeout(rvSwap.t); rvSwap.t = setTimeout(() => h.remove('swap'), 750) };
// 某一天（凌晨 4 点换天）做了多少：翻过的卡 + 新记的条目。翻卡数以前没逐张记，取「计数」和「最后一次翻在那天的卡」里大的
function rvActs(d) { const on = t => t && rvDay(t) === d; return Math.max((RS.days[d] || {}).done || 0, Object.entries(RS.cards).filter(([k, c]) => !/^(nb:|oj:|__)/.test(k) && c && on(c.last)).length + Object.values(NB).filter(v => v && on(v.marked)).length) }
function rvWeek() {
  const t = rvDay(), a = [...Array(7)].map((_, i) => { const d = t - 6 + i, x = new Date((d + .5) * NB_DAY), key = x.toISOString().slice(0, 10); return { x, n: rvActs(d) + Object.values(NB).filter(v => v && !v.del && v.kind !== 'w' && v.day === key).length } }), m = Math.max(4, ...a.map(z => z.n));
  return `<div class="wk">${a.map((z, i) => `<div class="${i === 6 ? 'td' : ''}${z.n ? '' : ' z'}" title="${NBT(`学了和复习了 ${z.n} 条`, `${z.n} learned or reviewed`)}"><i style="--i:${i};height:${Math.round(z.n / m * 38)}px"></i>${i === 6 ? NBT('今天', 'Today') : NB_EN() ? 'SMTWTFS'[z.x.getUTCDay()] : '日一二三四五六'[z.x.getUTCDay()]}</div>`).join('')}</div>`;
}
function rvPanel() {
  const box = $('rvBox'); if (!box || VIEW || RVQ) return; rvLib(); rvMap(); const o = rvPool(), n = k => o[k] ? o[k].due.length + o[k].fresh.length : 0, all = RV_CATS.reduce((s, c) => s + n(c[0]), 0), m = Math.min(all, RV_ROUND), done = rvActs(rvDay()), on = RV_CATS.filter(c => n(c[0])), fan = on.slice(0, 5).reverse();
  const h = `<div class="rvp"><div class="rvl"><h1>${all ? done ? NBT('继续，今天还剩一点', 'Keep going, a few left') : NBT('今天先翻这一叠', 'Today’s stack is ready') : NBT('今天的都翻完了', 'All done for today')}</h1><p>${all ? NBT(`先来 ${m} 张，约 ${Math.max(1, Math.round(m * .7))} 分钟`, `First ${m} cards, about ${Math.max(1, Math.round(m * .7))} min`) : NBT('明天到期的会自己回来', 'Cards come back when they are due')}${done ? NBT(`，已经翻了 ${done} 张`, `, ${done} done so far`) : ''}</p>${all ? `<button class="btn rvgo">${NBT('开始复习', 'Start review')}</button>` : ''}
    <div class="rvc">${on.map(c => `<button data-cat="${c[0]}" data-rc="${c[0]}" title="${NBT('只翻这一类', 'Only this category')}">${NBT(c[1], c[2])} <b>${n(c[0])}</b></button>`).join('')}</div></div>
    <div class="rvs" aria-hidden="true">${(fan.length ? fan : [['sd']]).map((c, i, a) => `<i data-cat="${c[0]}" style="--r:${(i - (a.length - 1) / 2) * 9}deg;animation-delay:${i * 50}ms"></i>`).join('')}<span><b>${all || '✓'}</b>${all ? NBT('张待翻', 'to review') : ''}</span></div><div class="rvg"><u style="width:${done + all ? 100 * done / (done + all) : 0}%"></u></div></div>`;
  if (rvPanel.h === h && box.firstChild) return; rvPanel.h = h; box.innerHTML = h; if (!rvIntroT) rvIntroT = setTimeout(() => document.documentElement.classList.remove('intro'), 1500);
  box.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => rvStart(b.dataset.rc)); const g = box.querySelector('.rvgo'); if (g) g.onclick = () => rvStart('');
}
let RVBACK = '';
function rvStart(only, list) { RVQ = (list || rvMix(rvPool(), only)).slice(0, RV_ROUND); if (!RVQ.length) { RVQ = null; return } if (TAB) { RVBACK = TAB; TAB = ''; renderTabs() } RVP = RVN = 0; RVG = [0, 0, 0, 0]; rvLock = false; rvPanel.h = ''; document.body.classList.add('rving'); rvCard(); scrollTo(0, 0) }
function rvExit() { RVQ = null; TAB = RVBACK; RVBACK = ''; document.body.classList.remove('rving'); render() }
/* ---------- 我的备注卡 + 提交对比卡（12-31 他要的：「多看看我自己加的备注重点，还有每次提交的不一样」）----------
   直接从提交记录（oj:<题号> 的 subs / code）现算，交一次就会自己多出来；进度和别的卡一样按 id 记。 */
let RV_MINE = [], rvMineSig = '';
function rvOJ() { const pg = {}; try { Object.assign(pg, JSON.parse(localStorage.getItem('oj.v1')) || {}) } catch (e) { } for (const [k, v] of Object.entries(nbCards || {})) if (k.startsWith('oj:')) { const o = pg[k.slice(3)]; if (!o || (v.last || 0) > (o.last || 0)) pg[k.slice(3)] = v } return pg }
const rvHash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) }, rvSq = s => s.replace(/\s+/g, '');
const rvCut = l => { let q = ''; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '\\') i++; else if (c === q) q = '' } else if (c === '"' || c === "'") q = c; else if (c === '#') return [l.slice(0, i).replace(/\s+$/, ''), l.slice(i + 1).replace(/^[#\s]+/, '').trim()] } return [l.replace(/\s+$/, ''), ''] };   // [代码, 注释]
const rvBare = code => String(code || '').split('\n').map(l => rvCut(l)[0]).filter(l => l.trim()).join('\n');
// 注释掉的代码、分隔线不算备注；带中文的一句话，或者至少四个词的英文才算
const rvNotMine = t => /🔴|改动\s*\d|^(原题|Follow[- ]?up|Part|题目|样例|输入|输出|Example|Input|Output|假设|比如)\b|^(原题|题目|样例|输入|输出|假设)[\s：:]|^(Follow[- ]?up|Part)\s*\d/i.test(t);
function rvProse(t) { if (rvNotMine(t)) return false; const zh = (t.match(/[一-鿿]/g) || []).length; if (/^[=\-*_~\s]+$/.test(t) || /\t/.test(t)) return false; if (!zh && (/[=(){}\[\]]|:\s*$|^(if|for|while|return|def|class|import|from|print|else)\b/.test(t))) return false; if (/^(print|return|def|for|if|while)\b.*[(:]/.test(t)) return false; return zh ? t.length >= 7 : t.split(/\s+/).length >= 4 }
function rvNotes(pid, p, d) {
  const ref = []; (function w(o) { if (typeof o === 'string') ref.push(rvSq(o)); else if (o && typeof o === 'object') Object.values(o).forEach(w) })(d); const R = ref.join('\n'), seen = new Set(), out = [];
  for (const [src, t] of [[p.code, p.last], ...(p.subs || []).slice().reverse().map(s => [s.code, s.t])]) { if (!src) continue; const L = src.split('\n'), C = L.map(rvCut);
    for (let i = 0; i < L.length; i++) { if (!C[i][1]) continue; let j = i; const solo = !C[i][0].trim(); if (solo) while (j + 1 < L.length && !C[j + 1][0].trim() && C[j + 1][1]) j++;
      const ts = C.slice(i, j + 1).map(c => c[1]).filter(x => rvProse(x) && !R.includes(rvSq(x))), key = rvSq(ts.join('')).slice(0, 16), at = i; i = j; if (!ts.length || seen.has(key)) continue;
      const a = Math.max(0, at - (solo ? 1 : 3)), b = Math.min(L.length, j + (solo ? 8 : 4)), hole = NBT('# ✍️ 你在这里写过一句备注', '# ✍️ you left a note here'), ctx = L.slice(a, at).concat(solo ? [L[at].match(/^\s*/)[0] + hole] : [C[at][0] + '  ' + hole], L.slice(j + 1, b)).join('\n'); if (!rvBare(ctx).trim()) continue; seen.add(key);
      const s = ts.join(' '), sc = (/为什么|因为|所以|必须|不能|核心|注意|记住|精妙|保证|返回的是|关键|[!！]/.test(s) ? 4 : 0) + (/^\d+[.、]/.test(s) ? -2 : 0) + Math.min(s.length / 40, 2); out.push({ i: 'rn:' + pid + ':' + rvHash(key), c: 'note', mine: 'note', pid, t: t || 0, ts, ctx, own: rvOwn(ts), sc: sc - (s.length < 12 ? 3 : 0) + (rvOwn(ts) ? 5 : 0) }) } }
  return out.filter(x => x.sc > -1).sort((a, b) => b.sc - a.sc).slice(0, 5);
}
function rvOps(a, b) {   // 按行比较，返回 [[' ' | '-' | '+', 行]]
  const A = String(a).replace(/\s+$/, '').split('\n').map(x => x.replace(/\s+$/, '')), B = String(b).replace(/\s+$/, '').split('\n').map(x => x.replace(/\s+$/, '')), n = A.length, m = B.length, D = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = A[i] === B[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  const o = []; let i = 0, j = 0; while (i < n || j < m) if (i < n && j < m && A[i] === B[j]) { o.push([' ', A[i++]]); j++ } else if (i < n && (j >= m || D[i + 1][j] >= D[i][j + 1])) o.push(['-', A[i++]]); else o.push(['+', B[j++]]); return o;
}
const rvSim = (a, b) => { const o = rvOps(rvBare(a), rvBare(b)), s = o.filter(x => x[0] === ' ').length; return o.length ? 2 * s / (o.length + s) : 1 };
function rvDiff(a, b) {
  const o = rvOps(a, b), keep = o.map((_, i) => o.slice(Math.max(0, i - 2), i + 3).some(x => x[0] !== ' ')), out = []; let gap = false;
  const hl = (x, y) => { let p = 0, q = 0; while (p < x.length && p < y.length && x[p] === y[p]) p++; while (q < x.length - p && q < y.length - p && x[x.length - 1 - q] === y[y.length - 1 - q]) q++; return p + q < 3 ? esc(x) : esc(x.slice(0, p)) + (x.length - q > p ? '<mark>' + esc(x.slice(p, x.length - q)) + '</mark>' : '') + esc(x.slice(x.length - q)) };
  for (let i = 0; i < o.length; i++) { if (!keep[i]) { if (!gap) out.push('<span class="g">⋯</span>'); gap = true; continue } gap = false; let j = i; while (j < o.length && o[j][0] === '-') j++; let k = j; while (k < o.length && o[k][0] === '+') k++;
    if (j > i && j - i === k - j) { for (let z = i; z < j; z++) out.push(`<del>- ${hl(o[z][1], o[j + z - i][1])}</del>`); for (let z = j; z < k; z++) out.push(`<ins>+ ${hl(o[z][1], o[i + z - j][1])}</ins>`); i = k - 1 } else out.push(o[i][0] === ' ' ? `<span>  ${esc(o[i][1])}</span>` : o[i][0] === '-' ? `<del>- ${esc(o[i][1])}</del>` : `<ins>+ ${esc(o[i][1])}</ins>`) }
  return `<pre class="code df">${out.join('')}</pre>`;
}
function rvDiffs(pid, p) {
  const S = (p.subs || []).filter(s => s.code), fix = [], alt = []; let run = [], lastOk = null;
  for (const s of S) { if (!s.ok) { run.push(s); continue }
    const best = run.map(f => [rvSim(f.code, s.code), f]).sort((a, b) => b[0] - a[0] || b[1].t - a[1].t)[0]; if (best && best[0] >= .45 && rvBare(best[1].code) !== rvBare(s.code)) fix.push({ i: 'rd:' + pid + ':' + s.t, c: 'diff', mine: 'fix', pid, t: s.t, a: best[1], b: s, tries: run.length });
    if (lastOk && rvBare(lastOk.code) !== rvBare(s.code)) alt.push({ i: 'ra:' + pid + ':' + s.t, c: 'diff', mine: 'alt', pid, t: s.t, a: lastOk, b: s, sim: rvSim(lastOk.code, s.code) }); lastOk = s; run = [] }
  return fix.slice(-3).concat(alt.slice(-1));
}
async function rvMine() {
  if (VIEW) return; const pg = Object.entries(rvOJ()).filter(([, p]) => p && ((p.subs || []).length || p.code)), sig = NB_EN() + pg.map(([k, p]) => k + (p.last || 0)).join(); if (sig === rvMineSig) return; rvMineSig = sig; const out = [];
  await Promise.all(pg.map(async ([pid, p]) => { const d = await probOf(pid); if (!d) return; const t = NB_EN() && d.en && d.en.title || d.title; for (const c of rvNotes(pid, p, d).concat(rvDiffs(pid, p))) out.push(Object.assign(c, { title: t })) }));
  if (sig !== rvMineSig) return; RV_MINE = out.sort((a, b) => b.t - a.t || (b.sc || 0) - (a.sc || 0)); RV_MINE.sort((a, b) => (b.own ? 1 : 0) - (a.own ? 1 : 0)); rvPanel(); rvTplLoad();
}
const rvVer = (c, s) => NBT(s.ok ? '过了' : s.v, s.ok ? 'passed' : typeof VEN !== 'undefined' && VEN[s.v] || s.v) + (s.total ? ` ${s.pass}/${s.total}` : ''), rvPy = s => `<pre class="code">${typeof pyHL === 'function' ? pyHL(String(s).trim()).join('\n') : esc(s)}</pre>`;
function rvMineFace(c) {
  const go = 'oj.html#/p/' + encodeURIComponent(c.pid), w = NB['w:' + c.pid];
  if (c.mine === 'note') return { c: 'note', chip: c.own ? NBT('你自己的思考点', 'Your own thinking') : NBT('代码里的注释', 'Comment in your code'), t: c.title, go, front: rvPy(c.ctx), ask: NBT('你在这里写了什么？为什么要这样写？', 'What did you write here, and why?'), back: async () => rvSay(c) };
  const f = ((w || {}).fails || []).find(x => x.t === c.a.t) || {}, io = [[NBT('输入', 'Input'), f.input], [NBT('预期', 'Expected'), f.exp], [NBT('你的输出', 'Your output'), f.got], [NBT('原因', 'Reason'), /^答案不对/.test(f.why || '') ? '' : f.why]].filter(x => x[1]).map(([k, x]) => `<div class="kv"><b>${k}</b>${esc(x)}</div>`).join('');
  if (c.mine === 'fix') return { c: 'diff', chip: rvVer(c, c.a) + ' → ' + rvVer(c, c.b), t: c.title, go, front: io + rvPy(rvBare(c.a.code)), ask: NBT('这版没过，错在哪几行？怎么改？', 'This version failed. Which lines are wrong, and what is the fix?'), back: async () => rvSec(NBT(`你改了这些，就过了${c.tries > 1 ? `（前后试了 ${c.tries} 次）` : ''}`, `What you changed to pass${c.tries > 1 ? ` (${c.tries} failed tries)` : ''}`), rvDiff(c.a.code, c.b.code)) + (w && !w.del && w.md ? `<details><summary>${NBT('错题本里的分析', 'Analysis from your mistakes')}</summary>${rvRich(w.md.replace(/^#{1,4} .*\n+/, ''))}</details>` : '') };
  return { c: 'diff', chip: NBT('两次都过了', 'Both passed'), t: c.title, go, front: rvPy(rvBare(c.a.code)), ask: NBT('后来你又交了一版，写法变了。变在哪？哪版更好？', 'You later passed with a different version. What changed, and which is better?'), back: async () => c.sim < .4 ? rvSec(NBT('后来整段换了写法', 'You rewrote it'), rvPy(c.b.code)) : rvSec(NBT('后来改了这些', 'What changed'), rvDiff(c.a.code, c.b.code)) };
}
// 条目里的「每次提交改了什么」：一次一次往下看，一次不漏
function rvSteps(pid) {
  const S = ((rvOJ()[pid] || {}).subs || []).filter(s => s.code); if (S.length < 2) return '';
  return `<h5>${NBT(`每次提交改了什么（${S.length} 次）`, `What changed in each submission (${S.length})`)}</h5><div class="md steps">` + S.map((s, i) => { const p = S[i - 1], same = p && p.code.trim() === s.code.trim(), when = new Date(s.t).toLocaleString(NB_EN() ? 'en-US' : 'zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `<details><summary><span class="${s.ok ? 'ok' : 'no'}">${s.ok ? '✓' : '✕'}</span> ${i + 1} · ${when} · ${esc(rvVer(null, s))}${same ? ' · ' + NBT('代码没变', 'same code') : ''}</summary>${!p || same ? rvPy(s.code) : rvSim(p.code, s.code) < .25 ? `<p>${NBT('整段重写', 'Rewritten')}</p>` + rvPy(s.code) : rvDiff(p.code, s.code)}</details>` }).reverse().join('') + '</div>';
}
/* ---------- 全部卡片：不等到期，哪类都能直接翻 ---------- */
function rvEvery(cat) {
  const o = []; for (const [id, v] of Object.entries(NB)) { if (!v || v.del || v.sum) continue; const w = v.kind === 'w'; if ((w ? 'code' : rvCat(v)) === cat) o.push({ k: w ? 'w' : 'nb', id, due: v.due || 0, seen: v.marked || 0 }) }
  for (const c of RV_TPL.concat(RV_MINE, RV_CARDS, RV_DECK)) if (c.c === cat) { const s = RS.cards[c.i]; o.push({ k: 'card', id: c.i, card: c, due: s ? s.due : 0, seen: s ? s.last : 0, fresh: s ? 0 : 1 }) } return o;
}
function rvDeal(cat) { const now = Date.now(), L = rvEvery(cat), a = L.filter(x => x.seen && x.due <= now).sort((p, q) => p.due - q.due), b = L.filter(x => !x.seen), c = L.filter(x => x.seen && x.due > now).sort((p, q) => p.seen - q.seen); rvStart('', a.concat(b, c)) }
function rvLib() {
  const b = $('libBox'); if (!b) return; const h = `<h2>${NBT('全部卡片', 'All cards')} <small>${NBT('不用等到期，点一类就翻 20 张', 'no need to wait; tap a category to flip 20')}</small>${NB_STATIC ? '' : `<a class="lk" href="./">${NBT('按题目找卡', 'Find by problem')}</a>`}</h2><div class="lib">${RV_CATS.map(c => { const L = rvEvery(c[0]), s = L.filter(x => x.seen).length; return L.length ? `<button data-cat="${c[0]}" data-lib="${c[0]}"><span class="ic">${c[3]}</span><b>${NBT(c[1], c[2])}</b><em>${NBT(`${L.length} 张，翻过 ${s}`, `${L.length} cards, ${s} seen`)}</em><i><u style="width:${100 * s / L.length}%"></u></i></button>` : '' }).join('')}</div>`;
  if (rvLib.h === h && b.firstChild) return; rvLib.h = h; b.innerHTML = h; b.querySelectorAll('[data-lib]').forEach(x => x.onclick = () => rvDeal(x.dataset.lib));
}
/* ---------- 一张卡的正反面 ---------- */
async function rvFace(x) {
  if (x.k === 'nb') { const v = NB[x.id], c = rvCat(v), ask = c === 'ja' ? NBT('用日语怎么说？先说出声', 'Say it in Japanese, out loud') : c === 'code' || c === 'tpl' ? NBT('先说思路，再在脑子里默写关键几行', 'Say the idea, then recall the key lines') : NBT('用自己的话讲一遍', 'Explain it in your own words');
    return { c, chip: v.src, t: v.front ? '' : NB_EN() && v.te || v.t, front: v.front ? rvRich(v.front) : '', ask, back: async () => rvAu(v) + rvRich(await mdOf(x.id)), go: v.pid ? 'oj.html#/p/' + encodeURIComponent(v.pid) : '' } }
  if (x.k === 'w') { const v = NB[x.id]; return { c: 'code', chip: NBT('错题', 'Mistake'), t: NB_EN() && v.te || v.t, front: '', ask: NBT('上次错在哪？这次怎么写才对？', 'What went wrong last time, and what is the fix?'), back: async () => rvRich(wrongMD(v)), go: 'oj.html#/p/' + encodeURIComponent(v.pid) } }
  const c = x.card; if (c.tp) return rvTplFace(c); if (c.mine) return rvMineFace(c); if (c.type) { const d = c.d, S = rvSec, R = rvRich, code = s => s ? `<pre class="code">${typeof pyHL === 'function' ? pyHL(s).join('\n') : esc(s)}</pre>` : '';
    const F = { think: [d.front, NBT('骨架是什么？怎么想到？复杂度？', 'Skeleton? How would you get there? Complexity?')], quiz: [d.q, NBT('先答，再翻', 'Answer first')], debug: [d.symptom + '\n\n' + d.q, NBT('为什么会这样？先查什么？', 'Why, and what do you check first?')], doubt: [d.mine, NBT('你以前问过的，现在能讲清吗？', 'You asked this once. Can you explain it now?')] }[c.type];
    const B = { think: () => S(NBT('骨架', 'Skeleton'), R(d.pattern)) + S(NBT('怎么想到', 'How to get there'), rvUL(d.how)) + S(NBT('步骤', 'Steps'), rvUL(d.steps)) + S(NBT('复杂度', 'Complexity'), R(d.complexity)) + S(NBT('关键代码', 'Key code'), code(d.key_code)) + S(NBT('一句话记住', 'In one line'), R(d.remember)), quiz: () => R(d.a), debug: () => S(NBT('为什么', 'Why'), R(d.cause)) + S(NBT('怎么定位', 'Locate'), R(d.locate)) + S(NBT('怎么修', 'Fix'), R(d.fix)), doubt: () => R(d.a) }[c.type];
    return { c: c.c, chip: { think: NBT('思路', 'Approach'), quiz: 'Quiz', debug: 'Debug', doubt: NBT('我的疑惑', 'My doubt') }[c.type], t: c.t, front: R(F[0]), ask: F[1], back: async () => B() + (c.p.code ? `<details><summary style="cursor:pointer;color:var(--sub)">${NBT('完整代码', 'Full code')}</summary>${code(c.p.code)}</details>` : ''), go: '' } }
  if (c.m) { const en = NB_EN(), K = { num: [NBT('必记 · 数字', 'Must know · numbers'), NBT('先自己算一遍，再翻', 'Work it out first, then flip')], trade: [NBT('必记 · 取舍', 'Must know · trade-offs'), NBT('先说选哪个，再说为什么、代价是什么', 'Say which one, why, and what it costs')], trap: [NBT('必记 · 坑', 'Must know · pitfalls'), NBT('先指出错在哪，再说怎么改', 'Say what is wrong, then the fix')] }[c.m];
    return { c: 'sd', chip: K[0], t: '', front: rvRich('**' + (en ? c.qe : c.q) + '**'), ask: K[1], go: '', back: async () => { const q = ((await rvJSON('mock/bagu/' + c.f + '.json').catch(() => null)) || {})[c.s0]; return rvUL(en ? c.ae : c.a) + (q ? `<details><summary>${NBT('这条来自哪道题（完整回答）', 'Source question and full answer')}</summary>${rvRich(en && q.q_en || q.q)}<hr>${rvRich(en && q.a_en || q.a)}</details>` : '') } } }
  const en = NB_EN(), L = (o, k) => en && o[k + '_en'] || o[k + '_zh'] || o[k];
  return { c: c.c, chip: c.s ? NBT('整题', 'Full design') : NBT('概念', 'Concept'), t: '', front: rvRich(en ? c.qe : c.q), ask: NBT('当面试官在问你，先开口答', 'Answer aloud, as in an interview'), go: c.s ? 'mockx.html' : '', back: async () => {
    if (c.s) { const a = (await rvJSON('mock/sdwalk/' + c.f + '.json')).arch[0], s = a.scenes.find(z => z.k === c.s); return rvSec(NBT('要讲到', 'Cover these'), rvUL(L(s, 'pts'))) + rvSec(NBT('可以这样说', 'You could say'), (s.lines || []).slice(0, 3).map(l => rvRich(en ? l.e : l.z)).join('')) + rvSec(NBT('别这样答', 'Avoid'), rvRich(L(s, 'bad'))) }
    const q = (await rvJSON('mock/bagu/' + c.f + '.json'))[c.i.slice(5)], tr = q.traps || (q.pitfall ? [q.pitfall] : []);
    return (q.one && !en ? rvRich('> ' + q.one) : '') + rvSec(NBT('要点', 'Key points'), rvUL(L(q, 'points'))) + (en && q.a_en ? rvRich(q.a_en) : `<details><summary style="cursor:pointer;color:var(--sub)">${NBT('完整回答', 'Full answer')}</summary>${rvRich(q.a)}</details>`) + (en ? '' : rvSec(NBT('容易踩的坑', 'Pitfalls'), rvUL([].concat(tr)))) } };
}
function rvAu(v) { return (v.au || []).filter(a => /^ja\/[\w-]+\.mp3$/.test(a[1])).map(a => `<button class="btn" data-au="${a[1]}">🔊 ${esc(a[0])}</button> `).join('') }
let rvA = null; document.addEventListener('click', e => { const b = e.target.closest('[data-au]'); if (!b) return; if (rvA) rvA.pause(); rvA = new Audio(b.dataset.au); rvA.play().catch(() => toast(NBT('音频还没上线', 'Audio not available yet'))) });
const rvXCat = x => x.k === 'nb' ? rvCat(NB[x.id] || { cat: 'other' }) : x.k === 'w' ? 'code' : x.card.c;
function rvConfetti() { if (rvStill()) return; const C = ['#2f64ea', '#d9542b', '#0b8579', '#7546d8', '#cf3468', '#ffd35c']; for (let i = 0; i < 46; i++) { const e = document.createElement('i'); e.className = 'cf'; e.style.cssText = `left:${Math.random() * 100}vw;background:${C[i % 6]};--x:${Math.random() * 160 - 80}px;--w:${Math.random() * 900 - 450}deg;--t:${1.5 + Math.random() * 1.3}s;animation-delay:${Math.random() * .35}s`; document.body.appendChild(e); setTimeout(() => e.remove(), 3400) } }
function rvLater(x, g) {   // 打这个分，多久后再出
  const now = Date.now(), D = n => n <= 1 ? NBT('明天再出', 'tomorrow') : NBT(n + ' 天后再出', 'in ' + n + ' days'), st = k => [3, 7, 14, 30, 60][Math.min(k || 0, 4)];
  if (g === 1 && !x.again) return NBT('这轮再来一次', 'again this round'); if (x.k === 'card') { const r = rvSched(RS.cards[x.id], g, now); return g === 1 ? NBT('10 分钟后再出', 'in 10 min') : D(Math.max(1, Math.round((r.due - now) / NB_DAY))) }
  return D(g < 3 ? g : st(x.k === 'w' ? NB[x.id].rs : NB[x.id].streak));
}
async function rvCard() {
  const box = $('rvBox'), x = RVQ[RVP]; RVF = false; rvLock = false;
  if (!x) { const left = rvMix(rvPool()).length, T = [, [NBT('不会', 'Lost'), '#e5675c'], [NBT('模糊', 'Fuzzy'), '#f2b84b'], [NBT('会了', 'Got it'), '#35b36b']];
    box.innerHTML = `<div class="rvk rvend in"><h3>${RVN ? NBT(`翻完 ${RVN} 张`, `${RVN} cards done`) : NBT('这一轮结束', 'Round over')}</h3>${RVN ? `<div class="rvres">${[3, 2, 1].filter(g => RVG[g]).map(g => `<i style="flex:${RVG[g]};background:${T[g][1]}"></i>`).join('')}</div><p>${[3, 2, 1].filter(g => RVG[g]).map(g => T[g][0] + ' ' + RVG[g]).join(NBT('，', ', '))}</p>` : ''}<div class="acts">${left ? `<button class="btn pri" id="rvm">${NBT(`再来一轮（还有 ${left} 张）`, `Another round (${left} left)`)}</button>` : ''}<button class="btn" id="rvx">${NBT('回复习本', 'Back to notebook')}</button></div></div>`;
    if (RVN) rvConfetti(); if ($('rvm')) $('rvm').onclick = () => rvStart(''); $('rvx').onclick = rvExit; return }
  if (x.k !== 'card' && (!NB[x.id] || NB[x.id].del)) { RVP++; return rvCard() }
  const f = await rvFace(x), left = RVQ.length - RVP - 1; if (!RVQ || RVQ[RVP] !== x) return;
  box.innerHTML = `<div class="rvh"><button class="btn" id="rvx">${NBT('退出', 'Exit')}</button><i>${RVQ.map((q, i) => `<s data-cat="${rvXCat(q)}" class="${i < RVP ? 'd' : i === RVP ? 'n' : ''}"></s>`).join('')}</i><span>${RVP + 1} / ${RVQ.length}</span></div>
    <div class="rvw l${Math.min(left, 2)}"><div class="rvk f in" data-cat="${f.c}"><div class="rvt"><b>${rvCatName(f.c)}</b><em>${esc(f.chip || '')}</em>${x.fresh ? `<span class="nw">${NBT('新', 'New')}</span>` : ''}<span class="sp"></span>${f.go ? `<a href="${f.go}">${NBT('去做这题', 'Open')}</a>` : ''}</div>
    ${f.t ? `<h3>${esc(f.t)}</h3>` : ''}<div class="md rvq">${f.front}</div><p class="tip" id="rva">${esc(f.ask)}</p><div class="md" id="rvb" hidden></div></div></div>
    <div class="rvr"><button class="btn pri" id="rvs">${NBT('看答案', 'Show answer')}</button><button class="btn" id="rvn">${NBT('跳过', 'Skip')}</button></div>`;
  const k = box.querySelector('.rvk'); $('rvx').onclick = rvExit; $('rvn').onclick = async () => { if (rvLock) return; rvLock = true; k.className = 'rvk o2'; await rvWait(220); if (!RVQ) return; RVP++; rvCard() }; $('rvs').onclick = () => rvFlip(x, f);
  k.onclick = e => { if (!RVF && !e.target.closest('a,button,details,pre') && !String(getSelection())) rvFlip(x, f) };
  // 手机：翻开后左滑 = 不会，右滑 = 会了（在代码块里滑动不算）
  let t0 = null; k.addEventListener('touchstart', e => { t0 = RVF && e.touches.length === 1 && !e.target.closest('pre,summary,a,button,.an,input,select') ? [e.touches[0].clientX, e.touches[0].clientY] : null }, { passive: true });
  k.addEventListener('touchmove', e => { if (!t0) return; const dx = e.touches[0].clientX - t0[0], dy = e.touches[0].clientY - t0[1]; k.style.transform = Math.abs(dx) > 14 && Math.abs(dx) > 2 * Math.abs(dy) ? `translateX(${dx}px) rotate(${dx / 40}deg)` : '' }, { passive: true });
  k.addEventListener('touchcancel', () => { t0 = null; k.style.transform = '' });
  k.addEventListener('touchend', e => { if (!t0) return; const dx = e.changedTouches[0].clientX - t0[0], dy = e.changedTouches[0].clientY - t0[1]; t0 = null; k.style.transform = ''; if (Math.abs(dx) > 100 && Math.abs(dx) > 2 * Math.abs(dy)) rvRate(x, dx > 0 ? 3 : 1) });
}
async function rvFlip(x, f) {
  if (RVF || rvLock) return; rvLock = true; const k = document.querySelector('.rvk'); let h; try { h = await f.back() } catch (e) { rvLock = false; return toast(NBT('答案没加载出来，再点一次', 'Could not load the answer; try again')) } if (!RVQ || RVQ[RVP] !== x) return;
  k.className = 'rvk t1'; await rvWait(160); if (!RVQ || RVQ[RVP] !== x) return;
  $('rvb').innerHTML = h; $('rvb').hidden = false; if (f.after) f.after($('rvb')); $('rva').hidden = true; k.className = 'rvk t2'; RVF = true; rvLock = false;
  const r = document.querySelector('.rvr'); r.classList.add('pop'); r.innerHTML = NB_LEVELS.filter(Boolean).map(L => `<button class="btn" data-g="${L.k}">${L.icon} ${NBT(L.name, L.en)}<small>${rvLater(x, L.k)}</small></button>`).join(''); r.querySelectorAll('[data-g]').forEach(b => b.onclick = () => rvRate(x, +b.dataset.g));
  const y = $('rvb').getBoundingClientRect().top; if (y > innerHeight * .55) scrollTo({ top: scrollY + y - 110, behavior: rvStill() ? 'auto' : 'smooth' });   // 正面很长时，答案在屏幕外，滚过去
}
async function rvRate(x, g) {
  const now = Date.now(); if (!RVQ || RVQ[RVP] !== x || rvLock) return; rvLock = true; RVG[g]++;
  if (x.k === 'nb') nbMark(x.id, g);
  else if (x.k === 'w') { const w = NB[x.id]; w.rs = g === 3 ? (w.rs || 0) + 1 : 0; w.due = now + (g === 3 ? [3, 7, 14, 30, 60][Math.min(w.rs - 1, 4)] : g) * NB_DAY; w.marked = w.last = now; const e = NB['p:' + w.pid]; if (e && !e.del && e.due && e.due <= now) nbMark('p:' + w.pid, g); else nbSave() }   // 不动 n（那是错过几次），掌没掌握也还是自己说了算
  else { rvLoad(); const o = RS.cards[x.id], r = rvSched(o, g, now); RS.cards[x.id] = { ...(o || { first: rvDay(), rc: x.card.c }), s: r.s, d: r.d, due: r.due, last: now, reps: (o ? o.reps || 0 : 0) + 1, lapses: (o ? o.lapses || 0 : 0) + (g === 1 && o ? 1 : 0) }; }
  if (x.k !== 'card') rvLoad(); const k = rvDay(); RS.days[k] = { ...(RS.days[k] || {}), done: ((RS.days[k] || {}).done || 0) + 1 }; rvSave();
  if (g === 1 && !x.again) RVQ.splice(Math.min(RVP + 6, RVQ.length), 0, { ...x, again: 1, fresh: 0 });
  RVN++; const q = RVQ, e = document.querySelector('.rvk'); if (e) e.className = 'rvk o' + g; await rvWait(240); if (RVQ !== q) return; RVP++; scrollTo(0, 0); rvCard();
}
function rvSave() { RS.updated = Date.now(); localStorage.setItem(RV_KEY, JSON.stringify(RS)); clearTimeout(rvT); rvT = setTimeout(rvSync, 1500) }
async function rvSync() {
  if (NB_STATIC || VIEW) return; if (rvBusy) { clearTimeout(rvT); rvT = setTimeout(rvSync, 1500); return } rvBusy = true;
  try { const r = await fetch('api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cards: RS.cards, days: RS.days }), cache: 'no-store' }); if (!r.ok || r.headers.get('x-railway-fallback')) throw 0;
    const o = await r.json(); rvLoad(); for (const [k, v] of Object.entries(o.cards || {})) if (!/^(nb:|oj:|__)/.test(k) && (!RS.cards[k] || (v.last || 0) > (RS.cards[k].last || 0))) RS.cards[k] = v;
    for (const [k, v] of Object.entries(o.days || {})) { const a = RS.days[k] || {}; RS.days[k] = { ...a, done: Math.max(a.done || 0, v.done || 0), newSeen: Math.max(a.newSeen || 0, v.newSeen || 0) } }
    localStorage.setItem(RV_KEY, JSON.stringify(RS)); rvPanel() } catch (e) { } finally { rvBusy = false }
}
document.addEventListener('keydown', e => { if (!RVQ || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey) return; if (e.key === ' ' && $('rvs')) { e.preventDefault(); $('rvs').click() } else if (RVF && /^[123]$/.test(e.key)) { const b = document.querySelector(`.rvr [data-g="${e.key}"]`); b && b.click() } else if (e.key === 'Escape') rvExit() });

/* ---------- 复习视频（1-1 他要的：「把视频的链接也给我」）----------
   数据是站长自己账号里的 __videos（~/daily-review/site_videos.py 每期发完写），别的账号没有这条，就不显示。 */
function rvVideos() {
  const b = $('vidBox'); if (!b || VIEW) return; const V = (nbCards || {}).__videos, L = V && V.list || []; if (!L.length) { b.innerHTML = ''; return }
  const x = L[0], hm = s => { const m = Math.round(s / 60), h = Math.floor(m / 60); return NBT((h ? h + ' 小时 ' : '') + (m % 60 || !h ? m % 60 + ' 分钟' : ''), (h ? h + ' h ' : '') + (m % 60 || !h ? m % 60 + ' min' : '')) }, ck = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  const go = (d, v, k, t) => d.local ? `${V.player}#d=${d.day}&v=${v}&k=${k}${t == null ? '' : '&t=' + t}` : d.notion[v + k], A = (u, c, h, t) => `<a href="${esc(u)}" target="_blank" rel="noopener" class="${c}"${t ? ` aria-label="${esc(t)}"` : ''}>${h}</a>`;
  const dr = x.drama || [], ds = dr.reduce((s, e) => s + e.sec, 0), h = `<div class="vid">${A(go(x, 60, 'mp4'), 'vth', `<span>${ck(Math.round(x.v[60].sec))}</span>`, NBT('看 1 小时版视频', 'Watch the 1-hour video'))}<div class="vin"><small>${x.day === nbToday() ? NBT('今天的复习视频', 'Today’s review video') : NBT('最新一期复习视频', 'Latest review video') + ' · ' + fmtDay(x.day)}</small><h3>${esc(x.title)}</h3></div>
    <div class="vbt">${A(go(x, 60, 'mp4'), 'btn pri', NBT('1 小时视频', '1-hour video'))}${A(go(x, 30, 'mp4'), 'btn', NBT('30 分钟视频', '30-min video'))}${A(go(x, 30, 'm4a'), 'btn', NBT('只听音频', 'Audio only'))}${A(x.notion['60mp4'], 'btn', NBT('在 Notion 看', 'Watch in Notion'))}</div></div>
    <div class="vmore"><details><summary>${NBT(`这期讲什么（${x.v[60].ch.length} 段，点一段从那里开始）`, `Chapters (${x.v[60].ch.length}); tap one to start there`)}</summary><p>${NBT('播放页要你的设备开 Tailscale、Mac 开着。打不开就点「在 Notion 看」。', 'The player needs Tailscale on this device and the Mac on. Otherwise use “Watch in Notion”.')}</p>${x.v[60].ch.map(c => A(go(x, 60, 'mp4', c[0]), 'vr', `<b>${ck(c[0])}</b><span>${esc(c[1])}</span><em>${esc(c[2])}</em>`)).join('')}</details>
    ${dr.length ? `<details><summary>${NBT(`配套漫剧（另外看，${dr.length} 集共 ${hm(ds)}）`, `Companion drama (separate, ${dr.length} episodes, ${hm(ds)})`)}</summary><p>${NBT(`不算在复习视频里。和 1 小时版一起看完约 ${hm(ds + x.v[60].sec)}。`, `Not part of the review video. With the 1-hour version, about ${hm(ds + x.v[60].sec)} in total.`)}</p>${dr.map(e => A(e.url, 'vr', `<span>${esc(e.t)}</span><em>${ck(Math.round(e.sec))}</em>`)).join('')}</details>` : ''}
    ${L.length > 1 ? `<details><summary>${NBT(`以前的视频（${L.length - 1} 期）`, `Earlier videos (${L.length - 1})`)}</summary>${L.slice(1).map(d => `<div class="vr"><b>${fmtDay(d.day)}</b><span>${esc(d.title)}</span>${A(go(d, 60, 'mp4'), '', NBT('1 小时', '1 h'))}${A(go(d, 30, 'mp4'), '', NBT('30 分钟', '30 min'))}${A(d.notion['60mp4'], '', 'Notion')}</div>`).join('')}</details>` : ''}</div>`;
  if (rvVideos.h === h && b.firstChild) return; rvVideos.h = h; b.innerHTML = h;
}

/* ---------- 模板卡（1-1 他要的）：先有模板 → 最简思路 → 只改哪几行 → 看图 ----------
   数据就是刷题站「🧩 模版」那份：oj/tpl/lib.json（骨架）+ oj/tpl/q/<题>.json（从骨架改成这题的代码，🔴 是改动）。只做他交过的题。 */
// 像不像他自己写的：口语、感叹号、中英连着写、小写开头的英文 = 他的思考；整句句号、分条、情况一二三 = 多半是 AI 的
function rvOwn(ts) { return ts.some(t => { let n = 0; if (/[!！?？]{2}/.test(t)) n += 3; if (/我觉得|就是说|是吧|精妙|接着呢|这个思路呢|这个是重点/.test(t)) n += 3; if (/我们|[啊吧呢嘛]/.test(t)) n++; if (/[一-鿿][a-zA-Z]|[a-zA-Z\]][一-鿿]/.test(t)) n++; if (/[?？，,]$/.test(t)) n++; if (/^这个时候|两个两个|这边是/.test(t)) n += 2;
  if (!/[一-鿿]/.test(t)) n += /^[a-z]/.test(t) && t.split(/\s+/).length >= 4 && !/[.]$/.test(t) ? 2 : -2; if (/。$/.test(t)) n--; if (/^\d+[.、]\s/.test(t)) n--; if (/情况[一二三四]|核心思路|🔴/.test(t)) n -= 4; return n >= 2 }) }
const rvSay = c => `<div class="say${c.own ? ' own' : ''}"><b>${c.own ? NBT('你自己的思考点', 'Your own thinking') : NBT('代码里的注释', 'Comment in the code')}</b>${(k => c.ts.slice(0, k).map(esc).join('<br>') + (k < c.ts.length ? `<small>${c.ts.slice(k).map(esc).join('<br>')}</small>` : ''))((i => c.own && i > 0 ? i : c.ts.length)(c.ts.findIndex(x => /^\d+[.、]\s/.test(x))))}</div>`;
let RV_TPL = [], rvTL = null, rvTplSig = '', rvTplQ = {};
const rvTplKey = d => { const m = /leetcode\.(?:com|cn)\/problems\/([\w-]+)/.exec(d.url || ''); return d.deck !== 'google' && m ? m[1] : d.parent || d.id };   // 和 oj.html 的 relKey 一样
const rvTplSort = L => { const at = {}; RV_TPL.forEach((c, i) => at[c.i] = i); const k = x => x.card && x.card.i in at ? at[x.card.i] : -1; return L.slice().sort((a, b) => k(a) - k(b)) };
async function rvTplLoad() {
  if (VIEW) return; const pg = Object.entries(rvOJ()).filter(([, p]) => p && (p.subs || []).length), sig = NB_EN() + pg.map(([k, p]) => k + (p.last || 0)).join() + RV_MINE.length; if (!pg.length || sig === rvTplSig) return; rvTplSig = sig;
  try { rvTL = rvTL || await rvJSON('oj/tpl/lib.json') } catch (e) { rvTplSig = ''; return } const by = {};
  await Promise.all(pg.map(async ([pid, p]) => { let d = await probOf(pid); if (!d) return; if (d.parent) d = await probOf(d.parent) || d; const k = rvTplKey(d), q = await (rvTplQ[k] = rvTplQ[k] || fetch('oj/tpl/q/' + k + '.json').then(r => r.ok ? r.json() : null).catch(() => null)); if (!q || !q.v || !q.v.length || !rvTL[q.v[0].t[0]]) return;
    const o = by[k] = by[k] || { k, d, q, t: 0, pids: [] }; o.t = Math.max(o.t, p.last || 0); o.pids.push(pid) }));
  if (sig !== rvTplSig) return; const g = {}; for (const o of Object.values(by)) { const t = o.q.v[0].t[0]; (g[t] = g[t] || []).push(o) }
  const G = Object.entries(g).map(([t, L]) => [t, L.sort((a, b) => b.t - a.t)]).sort((a, b) => b[1][0].t - a[1][0].t), out = [];
  for (const [t, L] of G) { const T = rvTL[t]; out.push({ i: 'rl:' + t, c: 'tpl', tp: 'lib', tid: t, T, L }); for (const o of L) out.push({ i: 'rt:' + o.k, c: 'tpl', tp: 'q', tid: t, T, o, mine: null }) }
  RV_TPL = out; rvPanel(); rvMap();
}
const rvTitle = d => NB_EN() && d.en && d.en.title || d.title, rvFlow = a => `<ol class="flow">${a.map((x, i) => `<li><i>${i + 1}</i>${esc(x)}</li>`).join('')}</ol>`;
const rvRed = (c, red) => { const R = new Set(red || []), L = c.split('\n'), H = pyHL(c); return `<pre class="code rd">${L.map((l, i) => `<span class="${R.has(i) ? /🔴/.test(l) ? 'r k' : 'r' : ''}">${H[i] || ' '}</span>`).join('')}</pre>` };
function rvTplFace(c) {
  const e = NB_EN() ? 1 : 0, T = c.T, fold = (h, b) => `<details><summary>${h}</summary>${b}</details>`, warn = rvSec(NBT('别忘', 'Do not forget'), rvUL(T.must[e]));
  if (c.tp === 'lib') return { c: 'tpl', chip: NBT('先记骨架', 'The skeleton'), t: '', go: '', front: `<p class="sig">${NBT('看到这些信号', 'When you see')}</p>` + rvUL(T.when[e]), ask: NBT('该想到哪个模板？把它的几步说出来', 'Which template is it? Say its steps'),
    back: async () => `<h3 class="tn">${esc(T.n[e])}</h3><p class="big">${esc(T.one[e])}</p>` + rvFlow(T.steps[e]) + warn + fold(NBT('模板代码', 'Template code'), rvPy(T.c[e])) + rvSec(NBT('你做过的题，都是它改出来的', 'Problems you did that come from it'), `<ul>${c.L.map(o => `<li><b>${esc(rvTitle(o.d))}</b>${NBT('：', ': ')}${esc((o.q.v[0].mem || o.q.v[0].how)[e])}</li>`).join('')}</ul>`) + `<p class="tip">⏱ ${esc(T.cx[e])}</p>` };
  const o = c.o, d = o.d, v = o.q.v[0], code = v.c[e], ch = code.split('\n').filter(l => /🔴/.test(l)).map(l => l.replace(/^.*🔴\s*(改动|Change)\s*\d*\s*[:：]?\s*/, '')), own = RV_MINE.filter(m => m.mine === 'note' && o.pids.includes(m.pid)), mine = own.filter(m => m.own), rest = own.filter(m => !m.own);
  const TS = v.t.map(t => rvTL[t]).filter(Boolean), P = [
    [NBT('模板', 'Template'), () => TS.map(t => `<h3 class="tn">${esc(t.n[e])}</h3><p class="big">${esc(t.one[e])}</p>${rvFlow(t.steps[e])}${fold(NBT('模板代码', 'Template code'), rvPy(t.c[e]))}`).join('')],
    [NBT('思路', 'Idea'), () => mine.map(rvSay).join('') + `<p class="big">${esc((v.mem || v.how)[e])}</p>` + (v.mem ? `<p>${esc(v.how[e])}</p>` : '') + (rest.length ? fold(NBT('代码里的其它注释', 'Other comments in your code'), rest.map(rvSay).join('')) : '')],
    [NBT('改动', 'Changes'), () => (ch.length ? `<ol class="chg">${ch.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p class="big">${NBT('骨架不用动，直接就是这题', 'No change: the skeleton already solves it')}</p>`) + (ch.length ? `<button class="btn" data-hide>${NBT('盖住红的，自己写', 'Hide the red lines')}</button>` : '') + rvRed(code, v.r) + o.q.v.slice(1).map(w => `<p class="tip">${NBT('也能用：', 'Also works: ')}${esc(w.t.map(t => (rvTL[t] || T).n[e]).join(' + ') || NBT('另一种写法', 'another way'))}${NBT('。', '. ')}${esc((w.mem || w.how)[e])}</p>`).join('')],
    [NBT('看图', 'Picture'), () => `<div class="anb"><p class="tip">${NBT('正在准备动画…', 'Loading…')}</p></div>`]];
  const ex = [[NBT('输入', 'Input'), d.ex_in], [NBT('输出', 'Output'), d.ex_out]].filter(x => x[1]).map(([k, x]) => `<div class="kv"><b>${k}</b>${esc(x)}</div>`).join('');
  return { c: 'tpl', chip: NBT('模板改一改', 'Adapt a template'), t: rvTitle(d), go: 'oj.html#/p/' + encodeURIComponent(d.id), front: `<p class="qs">${esc(NB_EN() && d.en && d.en.q || d.q)}</p>` + ex, ask: NBT('用哪个模板？只要改哪几处？', 'Which template, and what needs to change?'),
    back: async () => `<div class="stp">${P.map((x, i) => `<button data-st="${i}"><i>${i + 1}</i>${x[0]}</button>`).join('')}</div><div class="pane"></div><button class="btn nxt"></button>`,
    after: b => { const pane = b.querySelector('.pane'), nx = b.querySelector('.nxt'), show = i => { b.querySelectorAll('[data-st]').forEach((x, j) => { x.classList.toggle('on', j === i); x.classList.toggle('dn', j < i) }); pane.className = 'pane'; void pane.offsetWidth; pane.className = 'pane go'; pane.innerHTML = P[i][1](); nx.hidden = i === 3; nx.textContent = [NBT('下一步：最简思路', 'Next: the idea'), NBT('下一步：改哪几处', 'Next: what changes'), NBT('下一步：看图走一遍', 'Next: watch it run')][i] || ''; nx.onclick = () => show(i + 1);
      const h = pane.querySelector('[data-hide]'); if (h) h.onclick = () => { const on = pane.classList.toggle('hid'); pane.querySelectorAll('.rd .o').forEach(z => z.classList.remove('o')); h.textContent = on ? NBT('全部显示', 'Show all') : NBT('盖住红的，自己写', 'Hide the red lines') }; pane.querySelectorAll('.rd .r:not(.k)').forEach(z => z.onclick = () => z.classList.add('o'));
      if (i === 3) rvAnim(pane.querySelector('.anb'), d, code) }; b.querySelectorAll('[data-st]').forEach((x, j) => x.onclick = () => show(j)); show(0) } };
}
async function rvAnim(el, d, code) {
  try { if (!window.OjAnim) await (rvAnim.p = rvAnim.p || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'anim.js'; s.onload = ok; s.onerror = () => { rvAnim.p = null; s.remove(); no() }; document.head.append(s) }));
    if (!el.isConnected) return; if (!d.mock && !(d.tests || []).length) throw 0; OjAnim.open(el, { prob: d.mock ? { mock: d.mock } : { tests: d.tests }, code, en: NB_EN(), judge: (...a) => PyRun.judge(...a) })
  } catch (e) { if (el.isConnected) el.innerHTML = `<p class="tip">${NBT('动画没加载出来，点右上角「去做这题」也能看。', 'The animation did not load. You can also see it on the problem page.')}</p>` }
}
/* 思路模板地图：一个模板一格，下面挂着他做过的题；点一格 = 模板卡 + 这些题连着翻 */
function rvMap() {
  const b = $('mapBox'); if (!b || VIEW) return; const e = NB_EN() ? 1 : 0, G = RV_TPL.filter(c => c.tp === 'lib'); if (!G.length) { b.innerHTML = ''; return }
  const h = `<h2>${NBT('思路模板', 'Templates')} <small>${NBT('你做过的题，其实就这几个骨架；点一个，连着它的题一起过', 'your problems come down to these skeletons; tap one to go through it')}</small></h2><div class="map">${G.map((c, i) => { const q = RV_TPL.filter(x => x.tid === c.tid), s = q.filter(x => RS.cards[x.i]).length; return `<button data-tp="${c.tid}"${i > 5 && !rvMap.all ? ' hidden' : ''}><b>${esc(c.T.n[e])}</b><span class="mf">${c.T.steps[e].map(x => `<i>${esc(x)}</i>`).join('')}</span><span class="mq">${c.L.map(o => `<em>${esc(rvTitle(o.d))}</em>`).join('')}</span><small>${s ? NBT(`过了 ${s} / ${q.length} 张`, `${s} of ${q.length} done`) : NBT(`${q.length} 张，还没过`, `${q.length} cards, new`)}</small></button>` }).join('')}</div>${G.length > 6 && !rvMap.all ? `<button class="btn mall">${NBT(`全部 ${G.length} 个模板`, `All ${G.length} templates`)}</button>` : ''}`;
  if (rvMap.h === h && b.firstChild) return; rvMap.h = h; b.innerHTML = h; const m = b.querySelector('.mall'); if (m) m.onclick = () => { rvMap.all = 1; rvMap() };
  b.querySelectorAll('[data-tp]').forEach(x => x.onclick = () => rvStart('', RV_TPL.filter(c => c.tid === x.dataset.tp).map(c => ({ k: 'card', id: c.i, card: c, fresh: RS.cards[c.i] ? 0 : 1 }))));
}
