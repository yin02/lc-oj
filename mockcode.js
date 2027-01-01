/* mock 里写过的代码（2027-01-01）：把一场编程 mock 的逐步记录拆成「哪道题、写成什么样、运行过哪几版」。
   回放页（mock.html?replay=）用它列题目和当时的代码；做题页（oj.html）的「提交记录」用它列这道题在哪几场 mock 里写过。
   原始记录在服务器 log/<房间>.bin，不另外存；算过的按「房间 + 记录大小」缓存在浏览器里。 */
window.MockCode = (function () {
  const YURL = 'https://esm.sh/yjs@13.6.20', CK = 'oj.mockcode.v1';
  function records(buf) {   // [毫秒, 更新][]
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), out = []; let i = 0;
    while (i + 12 <= buf.length) { const ms = Number(dv.getBigUint64(i)), n = dv.getUint32(i + 8); out.push([ms, buf.slice(i + 12, i + 12 + n)]); i += 12 + n }
    return out;
  }
  const okOf = r => { const s = r && r.res; if (!s || r.kind === 'raw') return null; if (s.compile || s.timeout) return false; return s.results && s.results.length ? s.results.every(x => x.ok) : null };
  // → [{ key, pid, fut, title, custom, k（从第几条记录开始）, start, end, code, touched, runs: [{ at, by, kind, ok, code }] }]，同一道题切走又切回来算一条
  function parse(Y, recs) {
    const doc = new Y.Doc(), text = doc.getText('code'), room = doc.getMap('room'), by = new Map(); let cur = null, run = '';
    recs.forEach(([ms, u], k) => {
      const prev = text.toString();
      try { Y.applyUpdate(doc, u) } catch (e) { return }
      const pid = room.get('pid') || '', fut = room.get('fut') || 0, cus = room.get('custom') || null, title = room.get('ptitle') || '';
      const key = pid ? pid + (fut ? '#' + fut : '') : cus ? 'c:' + (cus.id || cus.title) : '', code = text.toString();
      if (!cur || cur.key !== key) {
        if (cur) { cur.code = prev; cur.end = ms }
        cur = by.get(key);
        if (!cur) by.set(key, cur = { key, pid, fut, title, custom: cus, k, start: ms, end: ms, at: ms, code, first: code, runs: [] });
      }
      if (cur.code !== code) cur.at = ms;   // 代码最后一次变的时间（房间隔几天再打开，不算改过）
      cur.code = code; cur.end = ms; if (title) cur.title = title;
      if (code !== cur.first) cur.touched = true;
      const r = room.get('run'), rk = r ? r.at + '|' + r.by : '';
      if (r && rk !== run) { run = rk; cur.runs.push({ at: r.at, by: r.by, kind: r.kind, ok: okOf(r), code }) }
    });
    return [...by.values()].filter(x => x.key || x.touched).map(x => { delete x.first; return x });
  }
  // 同一份代码只留一版：[{ code, at, by, ok, last }]，新的在前；没运行过也有「最后的代码」
  function versions(x) {
    const L = []; x.runs.forEach(r => { const p = L[L.length - 1]; if (p && p.code === r.code) Object.assign(p, r.ok == null ? {} : { ok: r.ok, at: r.at, by: r.by }); else L.push({ code: r.code, at: r.at, by: r.by, ok: r.ok, run: true }) });
    const p = L[L.length - 1];
    if (p && p.code === x.code) p.last = true; else if (x.code.trim()) L.push({ code: x.code, at: x.at, ok: null, last: true });
    return L.reverse();
  }
  // 房间里的「历史线」：只要现在这道题的各个版本，连着打字算一步（停 3 秒以上、或连打超过 20 秒就另起一步）→ [{ at, code }]
  function steps(Y, recs, key) {
    const doc = new Y.Doc(), text = doc.getText('code'), room = doc.getMap('room'), L = []; let last = 0, from = 0, was = false;
    for (const [ms, u] of recs) {
      try { Y.applyUpdate(doc, u) } catch (e) { continue }
      const pid = room.get('pid') || '', fut = room.get('fut') || 0, c = room.get('custom') || null;
      const on = (pid ? pid + (fut ? '#' + fut : '') : c ? 'c:' + (c.id || c.title) : '') === key, code = text.toString(), p = L[L.length - 1];
      if (!on) { was = false; continue }
      if (p && p.code === code) { was = true; continue }
      if (p && was && L.length > 1 && ms - last < 3000 && ms - from < 20000) { p.code = code; p.at = ms } else { L.push({ at: ms, code }); from = ms }
      last = ms; was = true;
    }
    return L;
  }
  /* ---- 系统设计 / 八股（mockx.html）：笔记 + 白板 ---- */
  // 现在是哪道题：系统设计看 topic，八股看队列里的当前题
  function keyX(kind, room, queue) {
    if (kind === 'sd') { const t = room.get('topic'); return t ? (t.src === 'lib' ? t.id : 'm:' + ((t.item || {}).id || (t.item || {}).title || '')) : '' }
    return queue.length ? queue.get(Math.max(0, Math.min(room.get('cur') || 0, queue.length - 1))).k : '';
  }
  const openX = Y => { const d = new Y.Doc(); return { d, notes: d.getText('notes'), ex: d.getMap('ex'), room: d.getMap('room'), queue: d.getArray('queue'), reveal: d.getMap('reveal') } };
  const live = ex => { const L = []; ex.forEach(e => { if (!e.isDeleted) L.push(e) }); return L };
  const sigX = els => els.map(e => e.id + ':' + e.version + ':' + e.versionNonce).sort().join();
  // → [{ key, title, topic | q, k, start, at, notes, els, touched, marks: [{ k, at, why }] }]；marks 是值得回头看的时刻（k = 第几条记录）
  function parseX(Y, recs, kind) {
    const x = openX(Y), by = new Map(); let cur = null, notes = '', els = [], sig = '', stage = '', good = -1, seeded = false;
    const mark = why => { if (!cur || good < 0) return; const s = notes + '\n' + sig, p = cur.marks[cur.marks.length - 1]; if (p && p.s === s) { if (why === 'last') p.last = true; return } cur.marks.push({ k: good, at: cur.at, why, s, last: why === 'last' }) };
    recs.forEach(([ms, u], k) => {
      let exd = false; const f = () => { exd = true }; x.ex.observe(f);
      try { Y.applyUpdate(x.d, u) } catch (e) { return } finally { x.ex.unobserve(f) }
      const key = keyX(kind, x.room, x.queue), st = (x.room.get('stage') || {}).key || '';
      if (cur && cur.key === key) {
        if (kind === 'sd' && st !== stage && stage) mark(stage);          // 换到下一步之前写成什么样
        if (kind === 'bagu' && x.reveal.get(key) && !cur.shown) { cur.shown = true; if (cur.touched) mark('reveal') }   // 看答案之前
      } else {
        if (cur) { cur.notes = notes; cur.els = els; if (cur.touched) mark('last') }
        cur = by.get(key);
        if (!cur) {
          by.set(key, cur = { key, k, start: ms, at: ms, touched: false, marks: [] });
          if (kind === 'sd') { cur.topic = x.room.get('topic') || null; cur.title = x.room.get('ptitle') || '' } else { const q = x.queue.toArray().find(q => q.k === key); cur.q = q || null; cur.title = q ? q.q : '' }
        }
      }
      stage = st;
      const n = x.notes.toString(); let ch = n !== notes;
      if (exd) { const e = live(x.ex), s = sigX(e); if (s !== sig) { ch = true; sig = s; els = e } }
      const sd = !!x.room.get('seeded'), tpl = sd && !seeded; seeded = sd;   // 刚放进来的空模板不算写过
      if (ch) { cur.at = ms; if (k > cur.k && !tpl) cur.touched = true }
      notes = n; cur.notes = n; cur.els = els; good = k;
    });
    if (cur && cur.touched) mark('last');
    return [...by.values()].filter(c => c.key || c.touched);
  }
  // 房间里的历史线：笔记和白板一起走，连着改算一步 → [{ at, notes, els, key }]
  function stepsX(Y, recs, kind) {
    const x = openX(Y), L = []; let last = 0, from = 0, els = [], sig = '';
    for (const [ms, u] of recs) {
      let exd = false; const f = () => { exd = true }; x.ex.observe(f);
      try { Y.applyUpdate(x.d, u) } catch (e) { continue } finally { x.ex.unobserve(f) }
      const n = x.notes.toString(), p = L[L.length - 1];
      if (exd) { const e = live(x.ex); sig = sigX(e); els = e }
      if (p && p.notes === n && p.sig === sig) continue;
      const s = { at: ms, notes: n, els, sig, key: keyX(kind, x.room, x.queue) };
      if (p && L.length > 1 && p.key === s.key && ms - last < 3000 && ms - from < 20000) L[L.length - 1] = s; else { L.push(s); from = ms }
      last = ms;
    }
    return L;
  }
  let job = null;
  function all() { return job = job || load().catch(e => { job = null; throw e }) }
  async function load() {   // 我参加过的每一场编程 mock → [{ room, created, members, probs }]
    const r = await fetch('api/mock/list', { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const rooms = ((await r.json()).rooms || []).filter(x => (x.kind || 'code') === 'code');
    let C = {}; try { C = JSON.parse(localStorage.getItem(CK)) || {} } catch (e) {}
    const N = {}, out = []; let Y = null;
    for (const m of rooms) {
      let probs = m.sz != null && C[m.id] && C[m.id].sz === m.sz ? C[m.id].p : null;
      if (!probs) {
        const b = await fetch('api/mock/log?id=' + encodeURIComponent(m.id), { cache: 'no-store' }); if (!b.ok) continue;
        Y = Y || await import(YURL);
        probs = parse(Y, records(new Uint8Array(await b.arrayBuffer())));
      }
      N[m.id] = { sz: m.sz, p: probs }; out.push({ room: m.id, created: m.created, members: m.members || [], probs });
    }
    try { localStorage.setItem(CK, JSON.stringify(N)) } catch (e) { try { localStorage.removeItem(CK) } catch (e2) {} }   // 存不下就每次现算
    return out;
  }
  return { records, parse, versions, steps, all, keyX, parseX, stepsX, live, sigX };
})();
