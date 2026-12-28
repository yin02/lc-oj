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
/* ---------- 笔记：题号 + 一句话 + 完整精简代码，不带 follow-up ---------- */
function noteMD(d) {
  const H = d.hint || {}, url = nbCN(d.url);
  const meta = [url ? `[${/leetcode/.test(url) ? '力扣' : '原题'}](${url})` : '', (d.nm && d.nm.ref ? d.nm.ref.join(' / ') : (H.algo || []).join(' / ')), (H.cx || '').split('；')[0]].filter(Boolean).join(' · ');
  return `### ${d.title}\n${meta ? meta + '\n' : ''}${H.one ? '\n> ' + H.one + '\n' : ''}\n\`\`\`python\n${(d.nc || d.ref || '').trim()}\n\`\`\`\n`;
}
// 只渲染笔记里会出现的几种 Markdown：标题、引用、代码块、链接、行内代码、加粗、列表
function mdHTML(md) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const inline = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (m, t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`);
  const out = []; const L = md.split('\n'); let i = 0, list = null;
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
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { flush(); out.push(`<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`) }
    else if ((m = l.match(/^>\s?(.*)/))) { flush(); out.push(`<blockquote>${inline(m[1])}</blockquote>`) }
    else if ((m = l.match(/^\s*[-*]\s+(.*)/))) { (list = list || []).push(m[1]) }
    else if (l.trim()) { flush(); out.push(`<p>${inline(l)}</p>`) }
    else flush();
    i++;
  }
  flush(); return out.join('');
}
async function nbCopy(text) {
  try { await navigator.clipboard.writeText(text); return true } catch (e) {
    const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy') } catch (e2) { } t.remove(); return ok;
  }
}

/* ---------- 条目 ----------
   { kind: 'p'（题）| 'c'（知识点）, pid, t, src, url, md, day: 'YYYY-MM-DD' 第一次学的那天,
     m: 0 新学 / 1 不会 / 2 模糊 / 3 会了, due, streak, n 复习次数, del, last } */
function nbSave() { localStorage.setItem(NB_LS, JSON.stringify(NB)); nbPushSoon() }
function nbTouchProblem(d, how) {   // 做题页提交时调用：没记过就记进今天
  const id = 'p:' + d.id, old = NB[id], now = Date.now();
  if (old && !old.del) { old.seen = now; old.how = how || old.how; old.last = now }
  else NB[id] = { kind: 'p', pid: d.id, t: d.title, src: '刷题站', url: nbCN(d.url), day: nbToday(), m: 0, due: now + NB_DAY, streak: 0, n: 0, how, seen: now, last: now };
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
