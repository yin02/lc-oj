/* 复习本的「今日复习」（12-31）：复习本条目 + 错题 + 刷题复习卡 + 系统设计 / Agent 八股 混在一起翻。
   复习本条目、错题的进度记在 NB（nb: 键）；其余卡记在 lccards.v1（和复习卡页面同一份，走同一个 api/sync）。 */
const RV_CATS = [['code', '刷题', 'Coding', '💻'], ['tpl', '算法模板', 'Templates', '🧩'], ['sd', '系统设计', 'System design', '🏗'], ['ai', 'Agent 八股', 'Agent Q&A', '🤖'], ['ja', '日语', 'Japanese', '🗾'], ['other', '其它', 'Other', '📎']];
const rvCatName = k => { const c = RV_CATS.find(x => x[0] === k); return c ? c[3] + ' ' + NBT(c[1], c[2]) : k };
function rvCat(v) {   // 没标类别的旧条目按来源和标题猜；点开条目能改
  if (v.cat) return v.cat; if (v.kind !== 'c') return 'code';
  const s = (v.t || '') + ' ' + (v.src || '');
  if (/日语|koi/i.test(s) || /[ぁ-んァ-ヶ]/.test(v.t || '')) return 'ja'; if (/模板|template/i.test(s)) return 'tpl';
  if (/系统设计|system design|一致性哈希|限流|分库|分片|消息队列|kafka|redis|cdn|负载均衡/i.test(s)) return 'sd';
  if (/agent|rag|llm|大模型|prompt|mcp/i.test(s)) return 'ai';
  return /cycl|dfs|bfs|heap|二分|环检测|递归|双指针|滑动窗口|动态规划/i.test(s) || /```python|leetcode/.test(v.md || '') || v.own ? 'code' : 'other';
}
const RV_KEY = 'lccards.v1', RV_NEW = { code: 5, sd: 4, ai: 1 }, RV_ROUND = 20;   // 每天各类最多放几张没见过的
let RS = null, RV_DECK = [], RV_CARDS = [], RVQ = null, RVP = 0, RVF = false, RVN = 0, rvT = null, rvBusy = false;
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
  const [a, b] = await Promise.all([rvJSON('cards.json').catch(() => null), rvJSON('review_deck.json').catch(() => [])]); RV_DECK = b;
  let en = {}; if (NB_EN()) en = ((await rvJSON('cards_en.json').catch(() => null)) || {}).problems || {};
  RV_CARDS = []; for (const p of (a || {}).problems || []) { const e = en[p.id] || {}, add = (k, type, d) => RV_CARDS.push({ i: p.id + '-' + k, c: 'code', type, d, p, t: p.no + '. ' + (e.title || p.title) });
    add('t', 'think', Object.assign({}, p.think, e.think)); for (const [k, f, ty] of [['q', 'quiz', 'quiz'], ['d', 'debug', 'debug'], ['m', 'doubts', 'doubt']]) ((e[f] && e[f].length ? e[f] : p[f]) || []).forEach((d, i) => add(k + (i + 1), ty, d)) }
  rvPanel(); rvSync();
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
  const seen = p => RS.cards[p + '-t'], all = RV_CARDS.slice().sort((a, b) => (a.type === 'doubt' ? 0 : a.type === 'think' ? 2 : 1) - (b.type === 'doubt' ? 0 : b.type === 'think' ? 2 : 1)).concat(RV_DECK);
  for (const c of all) { const s = RS.cards[c.i];
    if (s) { if (s.due <= end) put(c.c, 'due', { k: 'card', id: c.i, card: c, due: s.due }) }
    else if ((used[c.c] || 0) < (RV_NEW[c.c] || 0) && (!c.type || c.type === 'think' || c.type === 'doubt' || seen(c.p.id))) { used[c.c] = (used[c.c] || 0) + 1; put(c.c, 'fresh', { k: 'card', id: c.i, card: c, fresh: 1 }) } }
  for (const x of Object.values(o)) x.due.sort((a, b) => a.due - b.due);
  return o;
}
function rvMix(o, only) {   // 刷题三张、系统设计一张、别的一张，轮着来
  const L = k => o[k] && (!only || only === k) ? o[k].due.concat(o[k].fresh) : [], a = L('tpl').concat(L('code')), b = L('sd'), c = [L('ja'), L('ai'), L('other')].flat(), out = [];
  while (a.length || b.length || c.length) out.push(...a.splice(0, 3), ...b.splice(0, 1), ...c.splice(0, 1)); return out;
}
function rvPanel() {
  const box = $('rvBox'); if (!box || VIEW || RVQ) return; const o = rvPool(), n = k => o[k] ? o[k].due.length + o[k].fresh.length : 0, all = RV_CATS.reduce((s, c) => s + n(c[0]), 0), m = Math.min(all, RV_ROUND);
  const done = Object.values(RS.cards).filter(c => c && c.last && rvDay(c.last) === rvDay()).length + Object.values(NB).filter(v => v && v.marked && rvDay(v.marked) === rvDay()).length;
  box.innerHTML = `<div class="rvp"><div><b>${NBT('今日复习', 'Today’s review')}</b><span>${all ? NBT(`${all} 张，先来 ${m} 张，约 ${Math.max(1, Math.round(m * .7))} 分钟`, `${all} cards; first ${m}, about ${Math.max(1, Math.round(m * .7))} min`) : NBT('今天的都翻完了', 'All done for today')}${done ? NBT(` · 今天已翻 ${done} 张`, ` · ${done} done today`) : ''}</span></div>
    <div class="rvc">${RV_CATS.filter(c => n(c[0])).map(c => `<button data-rc="${c[0]}" title="${NBT('只翻这一类', 'Only this category')}">${rvCatName(c[0])} <b>${n(c[0])}</b></button>`).join('')}</div>${all ? `<button class="btn pri rvgo">${NBT('▶ 开始复习', '▶ Start')}</button>` : ''}</div>`;
  box.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => rvStart(b.dataset.rc)); const g = box.querySelector('.rvgo'); if (g) g.onclick = () => rvStart('');
}
function rvStart(only) { RVQ = rvMix(rvPool(), only).slice(0, RV_ROUND); RVP = RVN = 0; document.body.classList.add('rving'); rvCard(); scrollTo(0, 0) }
function rvExit() { RVQ = null; document.body.classList.remove('rving'); render() }
/* ---------- 一张卡的正反面 ---------- */
async function rvFace(x) {
  if (x.k === 'nb') { const v = NB[x.id], c = rvCat(v), ask = c === 'ja' ? NBT('用日语怎么说？先说出声', 'Say it in Japanese, out loud') : c === 'code' || c === 'tpl' ? NBT('先说思路，再在脑子里默写关键几行', 'Say the idea, then recall the key lines') : NBT('用自己的话讲一遍', 'Explain it in your own words');
    return { c, chip: v.src, t: v.front ? '' : NB_EN() && v.te || v.t, front: v.front ? rvRich(v.front) : '', ask, back: async () => rvAu(v) + rvRich(await mdOf(x.id)), go: v.pid ? 'oj.html#/p/' + encodeURIComponent(v.pid) : '' } }
  if (x.k === 'w') { const v = NB[x.id]; return { c: 'code', chip: NBT('错题', 'Mistake'), t: NB_EN() && v.te || v.t, front: '', ask: NBT('上次错在哪？这次怎么写才对？', 'What went wrong last time, and what is the fix?'), back: async () => rvRich(wrongMD(v)), go: 'oj.html#/p/' + encodeURIComponent(v.pid) } }
  const c = x.card; if (c.type) { const d = c.d, S = rvSec, R = rvRich, code = s => s ? `<pre class="code">${typeof pyHL === 'function' ? pyHL(s).join('\n') : esc(s)}</pre>` : '';
    const F = { think: [d.front, NBT('骨架是什么？怎么想到？复杂度？', 'Skeleton? How would you get there? Complexity?')], quiz: [d.q, NBT('先答，再翻', 'Answer first')], debug: [d.symptom + '\n\n' + d.q, NBT('为什么会这样？先查什么？', 'Why, and what do you check first?')], doubt: [d.mine, NBT('你以前问过的，现在能讲清吗？', 'You asked this once. Can you explain it now?')] }[c.type];
    const B = { think: () => S(NBT('骨架', 'Skeleton'), R(d.pattern)) + S(NBT('怎么想到', 'How to get there'), rvUL(d.how)) + S(NBT('步骤', 'Steps'), rvUL(d.steps)) + S(NBT('复杂度', 'Complexity'), R(d.complexity)) + S(NBT('关键代码', 'Key code'), code(d.key_code)) + S(NBT('一句话记住', 'In one line'), R(d.remember)), quiz: () => R(d.a), debug: () => S(NBT('为什么', 'Why'), R(d.cause)) + S(NBT('怎么定位', 'Locate'), R(d.locate)) + S(NBT('怎么修', 'Fix'), R(d.fix)), doubt: () => R(d.a) }[c.type];
    return { c: 'code', chip: { think: NBT('思路', 'Approach'), quiz: 'Quiz', debug: 'Debug', doubt: NBT('我的疑惑', 'My doubt') }[c.type], t: c.t, front: R(F[0]), ask: F[1], back: async () => B() + (c.p.code ? `<details><summary style="cursor:pointer;color:var(--sub)">${NBT('完整代码', 'Full code')}</summary>${code(c.p.code)}</details>` : ''), go: '' } }
  const en = NB_EN(), L = (o, k) => en && o[k + '_en'] || o[k + '_zh'] || o[k];
  return { c: c.c, chip: c.s ? NBT('整题', 'Full design') : NBT('概念', 'Concept'), t: '', front: rvRich(en ? c.qe : c.q), ask: NBT('当面试官在问你，先开口答', 'Answer aloud, as in an interview'), go: c.s ? 'mockx.html' : '', back: async () => {
    if (c.s) { const a = (await rvJSON('mock/sdwalk/' + c.f + '.json')).arch[0], s = a.scenes.find(z => z.k === c.s); return rvSec(NBT('要讲到', 'Cover these'), rvUL(L(s, 'pts'))) + rvSec(NBT('可以这样说', 'You could say'), (s.lines || []).slice(0, 3).map(l => rvRich(en ? l.e : l.z)).join('')) + rvSec(NBT('别这样答', 'Avoid'), rvRich(L(s, 'bad'))) }
    const q = (await rvJSON('mock/bagu/' + c.f + '.json'))[c.i.slice(5)], tr = q.traps || (q.pitfall ? [q.pitfall] : []);
    return (q.one && !en ? rvRich('> ' + q.one) : '') + rvSec(NBT('要点', 'Key points'), rvUL(L(q, 'points'))) + (en && q.a_en ? rvRich(q.a_en) : `<details><summary style="cursor:pointer;color:var(--sub)">${NBT('完整回答', 'Full answer')}</summary>${rvRich(q.a)}</details>`) + (en ? '' : rvSec(NBT('容易踩的坑', 'Pitfalls'), rvUL([].concat(tr)))) } };
}
function rvAu(v) { return (v.au || []).filter(a => /^ja\/[\w-]+\.mp3$/.test(a[1])).map(a => `<button class="btn" data-au="${a[1]}">🔊 ${esc(a[0])}</button> `).join('') }
let rvA = null; document.addEventListener('click', e => { const b = e.target.closest('[data-au]'); if (!b) return; if (rvA) rvA.pause(); rvA = new Audio(b.dataset.au); rvA.play().catch(() => toast(NBT('音频还没上线', 'Audio not available yet'))) });
async function rvCard() {
  const box = $('rvBox'), x = RVQ[RVP]; RVF = false;
  if (!x) { const left = rvMix(rvPool()).length; box.innerHTML = `<div class="rvk rvend"><h3>${NBT(`这一轮翻完了，${RVN} 张`, `Round done: ${RVN} cards`)}</h3><div class="acts">${left ? `<button class="btn pri" id="rvm">${NBT(`再来一轮（还有 ${left} 张）`, `Another round (${left} left)`)}</button>` : ''}<button class="btn" id="rvx">${NBT('回复习本', 'Back to notebook')}</button></div></div>`; if ($('rvm')) $('rvm').onclick = () => rvStart(''); $('rvx').onclick = rvExit; return }
  if (x.k !== 'card' && (!NB[x.id] || NB[x.id].del)) { RVP++; return rvCard() }
  const f = await rvFace(x); if (!RVQ || RVQ[RVP] !== x) return;
  box.innerHTML = `<div class="rvh"><button class="btn" id="rvx">✕ ${NBT('退出', 'Exit')}</button><i><u style="width:${100 * RVP / RVQ.length}%"></u></i><span>${RVP + 1} / ${RVQ.length}</span></div>
    <div class="rvk"><div class="rvt"><span class="chip c">${rvCatName(f.c)}</span><span class="chip">${esc(f.chip || '')}</span>${x.fresh ? `<span class="chip g">${NBT('新', 'New')}</span>` : ''}<span class="sp"></span>${f.go ? `<a href="${f.go}">${NBT('去做这题 ↗', 'Open ↗')}</a>` : ''}</div>
    ${f.t ? `<h3>${esc(f.t)}</h3>` : ''}<div class="md rvq">${f.front}</div><p class="tip">${esc(f.ask)}</p><div class="md" id="rvb" hidden></div></div>
    <div class="rvr"><button class="btn pri" id="rvs">${NBT('看答案', 'Show answer')}</button><button class="btn" id="rvn">${NBT('跳过', 'Skip')}</button></div>`;
  $('rvx').onclick = rvExit; $('rvn').onclick = () => { RVP++; rvCard() }; $('rvs').onclick = () => rvFlip(x, f);
}
async function rvFlip(x, f) {
  if (RVF) return; RVF = true; let h; try { h = await f.back() } catch (e) { RVF = false; return toast(NBT('答案没加载出来，再点一次', 'Could not load the answer; try again')) } if (!RVQ || RVQ[RVP] !== x) return;
  $('rvb').innerHTML = h; $('rvb').hidden = false;
  document.querySelector('.rvr').innerHTML = NB_LEVELS.filter(Boolean).map(L => `<button class="btn" data-g="${L.k}">${L.icon} ${NBT(L.name, L.en)}</button>`).join(''); document.querySelectorAll('.rvr [data-g]').forEach(b => b.onclick = () => rvRate(x, +b.dataset.g));
}
function rvRate(x, g) {
  const now = Date.now(); if (RVQ[RVP] !== x) return;
  if (x.k === 'nb') nbMark(x.id, g);
  else if (x.k === 'w') { const w = NB[x.id]; w.rs = g === 3 ? (w.rs || 0) + 1 : 0; w.due = now + (g === 3 ? [3, 7, 14, 30, 60][Math.min(w.rs - 1, 4)] : g) * NB_DAY; w.marked = w.last = now; const e = NB['p:' + w.pid]; if (e && !e.del && e.due && e.due <= now) nbMark('p:' + w.pid, g); else nbSave() }   // 不动 n（那是错过几次），掌没掌握也还是自己说了算
  else { rvLoad(); const o = RS.cards[x.id], r = rvSched(o, g, now); RS.cards[x.id] = { ...(o || { first: rvDay(), rc: x.card.c }), s: r.s, d: r.d, due: r.due, last: now, reps: (o ? o.reps || 0 : 0) + 1, lapses: (o ? o.lapses || 0 : 0) + (g === 1 && o ? 1 : 0) }; const k = rvDay(); RS.days[k] = { ...(RS.days[k] || {}), done: ((RS.days[k] || {}).done || 0) + 1 }; rvSave() }
  if (g === 1 && !x.again) RVQ.splice(Math.min(RVP + 6, RVQ.length), 0, { ...x, again: 1, fresh: 0 });
  RVN++; RVP++; rvCard(); scrollTo(0, 0);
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
