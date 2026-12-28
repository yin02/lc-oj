// 刷题站「⏺ 录屏」：录整个屏幕（+ 麦克风），边录边存到 Mac 上的录屏服务（127.0.0.1:8868），
// 结束后由服务转成 mp4 并传进 Notion「近期自己刷题的录屏」页。
// 电脑浏览器上显示按钮（手机不显示）；第一次点时才连本机服务，连不上会提示。
// 多人版里普通账号（不是管理员）不传 Notion：录完直接下载到自己电脑（LOCAL 模式）。
// 12-27：能传 Notion 的账号（站长 / 管理员）在 ▾ 里三选一：只传 Notion / 只存本地 / 两个都要（刷题站和 mock 页各记各的，mock 默认只存本地）。
// 12-27 晚：浏览器直接录成 mp4（H.264 画面 + 单声道 AAC 声音，约一小时 80 MB，Mac 自带播放器能放），录完自动下载这份原始录屏；
// 登录了网站的话边录边传一份到网站（recs.html「我的录屏」，保留 3 天，管理员能删任何人的）。
(function () {
  const SRV = 'http://127.0.0.1:8868';
  const zh = () => (typeof LANG === 'undefined' ? localStorage.getItem('oj.lang') : LANG) !== 'en';   // mock 页面没有 LANG，看存的语言
  document.addEventListener('click', e => { if (e.target && /^lang/.test(e.target.id || '')) setTimeout(() => label(), 0) }, true);
  const say = (a, b) => (zh() ? a : b);
  const tip = t => { try { toast(t) } catch (_) {} };
  let fr = null, ready = false, waiters = [], btn = null, readyQ = [], dbtn = null, panel = null, vlink = null;
  const pageURL = id => 'https://www.notion.so/' + String(id).replace(/-/g, '');
  const DEF = { id: '44060382-c37f-8073-b692-d621b3ef5e90', title: '近期自己刷题的录屏' };
  const getDest = () => { try { return JSON.parse(localStorage.getItem('oj.rec.dest')) || DEF } catch (_) { return DEF } };
  const getRecent = () => { try { return JSON.parse(localStorage.getItem('oj.rec.recent')) || [] } catch (_) { return [] } };
  function setDest(p) {
    localStorage.setItem('oj.rec.dest', JSON.stringify(p));
    const r = [p, DEF, ...getRecent()].filter((x, i, a) => a.findIndex(y => y.id === x.id) === i).slice(0, 6);
    localStorage.setItem('oj.rec.recent', JSON.stringify(r));
    label();
  }
  // LOCAL = 这个账号不能传 Notion；R_N / R_L = 这一次录屏传不传 Notion、存不存本地
  let LOCAL = false, VIA = false, parts = [], R_N = false, R_L = false, resetT = null, SITE = false, siteQ = Promise.resolve(), siteOK = false, siteSeq = -1, EXT = 'mp4';
  const resetLater = ms => { clearTimeout(resetT); resetT = setTimeout(() => { if (!rec) label() }, ms) };   // 过几秒把按钮文字恢复成「⏺ 录屏」（新录屏开始时会清掉）
  // 12-27：能传 Notion 的账号（站长、管理员）在 mock 页面也默认传 Notion；换了 key，旧的「mock 默认存本地」不再生效
  const MODEKEY = () => 'oj.rec.mode2' + (window.REC_LOCAL ? '.mock' : '');
  const getMode = () => LOCAL ? 'local' : (['notion', 'local', 'both'].includes(localStorage.getItem(MODEKEY())) ? localStorage.getItem(MODEKEY()) : 'notion');
  // 画质：站长 / 管理员经 Mac 压缩（默认 2K）；其他账号在浏览器里直接录小（默认 1080p）。原画 = 屏幕原始分辨率
  const QS = { 720: [1280, 720, 80000], 1080: [1920, 1080, 110000], 1440: [2560, 1440, 200000], 0: [3840, 2400, 320000] };
  const getQ = () => { const v = localStorage.getItem('oj.rec.q'); return v !== null && QS[v] ? v : LOCAL ? '1080' : '1440' };
  // 帧率（12-27）：经 Mac 压缩时 30 帧只比 10 帧大一成左右（代码画面多半不动）；直接录小文件的账号，帧率高就多给点码率
  const FS = { 10: 1, 15: 1.15, 30: 1.4 };
  const getF = () => { const v = localStorage.getItem('oj.rec.fps'); return FS[v] ? +v : 10 };
  const vbps = (q, f) => Math.round(QS[q][2] * FS[f]);
  const SZ = { 720: [32, 32, 34], 1080: [45, 45, 48], 1440: [58, 58, 63], 0: [73, 74, 78] };   // 每小时 MB，两段真实录屏 × 三种帧率量出来的平均
  const mbh = (q, f) => LOCAL ? Math.round((vbps(q, f) + 48000) * 3600 / 8 / 1048576 / 5) * 5 : Math.round(SZ[q][[10, 15, 30].indexOf(f)] / 5) * 5;
  const qName = q => ({ 720: '720p', 1080: '1080p', 1440: '2K', 0: say('原画（屏幕原始分辨率）', 'Original (screen resolution)') })[q];
  const modeName = m => ({ notion: say('只传 Notion', 'Notion only'), local: say('只存本地', 'This computer only'), both: say('Notion + 本地都要', 'Notion + this computer') })[m];
  let rec = null, streams = [], id = null, seq = -1, t0 = 0, tick = null, probs = [], pids = [], probT = null, ac = null;

  function send(op, extra) {
    return new Promise((res, rej) => {
      const msg = Object.assign({ __rec: 1, op }, extra || {});
      const w = { op, id: msg.id, seq: msg.seq, res, rej, t: setTimeout(() => { drop(w); rej(new Error('录屏服务没有回应')) }, 120000) };
      waiters.push(w);
      fr.contentWindow.postMessage(msg, SRV);
    });
  }
  function drop(w) { waiters = waiters.filter(x => x !== w) }
  window.addEventListener('message', e => {
    if (e.origin !== SRV) return;
    const d = e.data || {}; if (!d.__rec) return;
    if (d.op === 'ready') { ready = true; const q = readyQ; readyQ = []; q.forEach(f => f()); return }
    const w = waiters.find(x => x.op === d.op && x.id === d.id && x.seq === d.seq);
    if (!w) return;
    clearTimeout(w.t); drop(w);
    d.ok ? w.res(d.res) : w.rej(new Error(d.err || (d.res && d.res.err) || 'error'));
  });

  function mount() {
    const at = document.getElementById('lang'); if (!at || btn) return;
    btn = document.createElement('button');
    btn.className = 'btn'; btn.id = 'recb';
    btn.style.cssText = 'height:28px;font-size:12px';
    at.parentNode.insertBefore(btn, at);
    btn.onclick = () => (rec ? stop() : start());
    dbtn = document.createElement('button');
    dbtn.className = 'btn'; dbtn.id = 'recdst'; dbtn.textContent = '▾';
    dbtn.style.cssText = 'height:28px;font-size:12px;padding:0 7px;margin-left:-4px';
    dbtn.title = LOCAL ? say('选录屏画质', 'Recording quality') : say('选画质、录屏存到哪：Notion / 本地 / 都要，以及传哪个 Notion 页', 'Choose quality and where recordings go: Notion / this computer / both, and which Notion page');
    at.parentNode.insertBefore(dbtn, at);
    dbtn.onclick = e => { e.stopPropagation(); panel ? closePanel() : openPanel() };
    // 「📹 我的录屏」：直接打开录屏要传去的那个 Notion 页（只对传 Notion 的账号显示；公开的 GitHub Pages 版不显示，免得把私人页地址挂到公网上）
    if (false) {   // 12-25 起录屏列表挪到做题页「提交记录」右边的「🎬 录屏」tab（只列这道题的）
      vlink = document.createElement('button');
      vlink.className = 'btn'; vlink.id = 'recvids';
      vlink.style.cssText = 'height:28px;font-size:12px';
      at.parentNode.insertBefore(vlink, at);
      vlink.onclick = e => { e.stopPropagation(); vpanel ? closeV() : openV() };
    }
    label();
  }
  function fmt(s) { s = Math.floor(s); return (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0') }
  function label(extra) {
    if (vlink) { vlink.textContent = '📹 ' + say('我的录屏', 'My recordings'); vlink.title = say('录过的视频和谷歌面试讲解视频，点一条直接跳到 Notion 里那个视频', 'Your recordings and Google explainer videos; click one to jump to it in Notion') }
    if (!btn) return;
    if (rec) {
      btn.textContent = '⏹ ' + say('停止', 'Stop') + ' ' + fmt((Date.now() - t0) / 1000);
      btn.style.background = '#e5484d'; btn.style.color = '#fff'; btn.style.borderColor = '#e5484d';
      btn.title = (R_N && R_L) ? say('点一下结束录屏：视频下载到这台电脑，同时传到 Notion', 'Stop: download to this computer and upload to Notion') : R_L ? say('点一下结束录屏，视频会下载到这台电脑', 'Stop recording; the video downloads to this computer') : say('点一下结束录屏，录好的视频会自动传到 Notion', 'Stop recording; the video goes to Notion automatically');
    } else {
      btn.textContent = extra || ('⏺ ' + say('录屏', 'Record'));
      btn.style.background = btn.style.color = btn.style.borderColor = '';
      const m = getMode();
      btn.title = m === 'local' ? say('录整个屏幕（含麦克风），结束后视频直接下载到这台电脑（「下载」文件夹）', 'Record the whole screen (with mic); the video downloads to this computer when you stop')
        : m === 'both' ? say('录整个屏幕（含麦克风），结束后下载到这台电脑，同时传到 Notion「' + getDest().title + '」', 'Record the whole screen (with mic); downloaded here and uploaded to Notion "' + getDest().title + '"')
        : say('录整个屏幕（含麦克风），结束后自动传到 Notion「' + getDest().title + '」', 'Record the whole screen (with mic); uploaded to Notion page "' + getDest().title + '" when you stop');
      if (dbtn) dbtn.textContent = m === 'local' ? '💾▾' : m === 'both' ? 'N+💾▾' : '▾';
    }
  }
  function curTitle() {
    try { if (typeof CUR !== 'undefined' && CUR && CUR.title) return CUR.title } catch (_) {}
    const pt = document.getElementById('ptitle'); if (window.REC_LOCAL && pt && pt.textContent.trim()) return 'mock · ' + pt.textContent.trim();   // mock 房间：用当前题目名
    return null;
  }
  function noteProb() {
    const t = curTitle(); if (t && !probs.includes(t)) probs.push(t);
    try { if (typeof CUR !== 'undefined' && CUR && CUR.id && !pids.includes(CUR.id)) pids.push(CUR.id) } catch (_) {}   // 题目编号：做题页「🎬 录屏」tab 按它找这道题的录屏
  }

  async function start() {
    const mode = getMode(), qk = getQ(), q = QS[qk], fps = getF(); R_N = mode !== 'local'; R_L = mode !== 'notion'; clearTimeout(resetT);
    VIA = !LOCAL;   // VIA = 原始画面先交给这台 Mac 压缩（再传 Notion / 存「下载」）
    let scr;
    try {
      scr = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: VIA ? Math.max(15, fps) : fps, width: { max: q[0] }, height: { max: q[1] }, displaySurface: 'monitor' }, audio: true,
        monitorTypeSurfaces: 'include', selfBrowserSurface: 'include', surfaceSwitching: 'include'
      });
    } catch (e) { tip(say('没有开始录屏（没选屏幕或没给权限）', 'Recording not started')); return }
    if (VIA) try { await (R_N ? connect() : Promise.race([connect(), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 6000))])) }
    catch (e) {
      if (R_N) { scr.getTracks().forEach(t => t.stop()); tip(e.message); return }
      VIA = false; try { await scr.getVideoTracks()[0].applyConstraints({ frameRate: fps, width: { max: q[0] }, height: { max: q[1] } }) } catch (_) {}   // 不在自己的 Mac 上：直接录小文件
    }
    let mic = null;
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }) } catch (_) {}
    streams = [scr, mic].filter(Boolean);
    const out = new MediaStream(scr.getVideoTracks());
    try { scr.getVideoTracks()[0].contentHint = 'text' } catch (_) {}   // 代码画面：编码器优先保字清楚
    const auds = streams.filter(s => s.getAudioTracks().length);
    if (auds.length) {
      ac = new AudioContext(); const dst = ac.createMediaStreamDestination(); dst.channelCount = 1;   // 单声道：说话够用，文件小一半
      auds.forEach(s => ac.createMediaStreamSource(s).connect(dst));
      dst.stream.getAudioTracks().forEach(t => out.addTrack(t));
    }
    // 优先 mp4（H.264 + AAC，Mac 自带播放器、微信都能放）；老浏览器才退回 webm
    const mime = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    EXT = /mp4/.test(mime) ? 'mp4' : 'webm';
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); seq = -1; probs = []; pids = []; t0 = Date.now();
    noteProb();
    const dest = getDest();
    parts = [];
    if (VIA) try { await send('start', { id, meta: { started: t0, problems: probs, pids, page: dest.id, page_title: dest.title, notion: R_N, local: R_L, fps } }) }
    catch (e) { streams.forEach(s => s.getTracks().forEach(t => t.stop())); tip(say('连不上录屏服务：', 'Recorder service unreachable: ') + e.message); return }
    siteOK = false; siteSeq = -1; siteQ = Promise.resolve();
    if (SITE && EXT === 'mp4' && !VIA) siteOK = await siteCall('start', { id }, JSON.stringify({ name: fileBase(), room: new URLSearchParams(location.search).get('room') || '', pids })).then(() => true, () => false);
    // VIA：浏览器先用高码率录原始画面，Mac 再压（x264 medium crf32，帧率按菜单选的 + 单声道 HE-AAC 32k），一小时约 35–80 MB
    // 不经过 Mac：浏览器直接用低码率录
    rec = new MediaRecorder(out, { mimeType: mime, videoBitsPerSecond: VIA ? (q[0] > 2560 ? 8000000 : 5000000) : vbps(qk, fps), audioBitsPerSecond: VIA ? 128000 : 48000 });
    const myId = id;
    rec.ondataavailable = ev => {
      if (!ev.data || !ev.data.size) return;
      if (R_L && !VIA) parts.push(ev.data);
      if (siteOK) { const b = ev.data, myq = ++siteSeq; siteQ = siteQ.then(() => siteCall('chunk', { id: myId, seq: myq }, b).catch(() => siteCall('chunk', { id: myId, seq: myq }, b)).catch(() => { siteOK = false; tip(say('传到网站的那份断了（本机下载不受影响）', 'Site copy stopped (local download unaffected)')) })) }
      if (VIA) { seq += 1; send('chunk', { id: myId, seq, blob: ev.data }).catch(e => tip(say('录屏片段没存上：', 'Chunk not saved: ') + e.message)) }
    };
    rec.onstop = () => finish(myId);
    scr.getVideoTracks()[0].addEventListener('ended', () => { if (rec && rec.state !== 'inactive') rec.stop() });
    rec.start(5000);
    tick = setInterval(() => label(), 1000);
    probT = setInterval(noteProb, 2000);
    label();
    tip(say('开始录屏了，再点一下按钮结束', 'Recording — click again to stop'));
    if (R_L || siteOK) window.addEventListener('beforeunload', warnUnload);
  }
  function siteCall(op, q, body) {
    return fetch('api/rec/' + op + '?' + new URLSearchParams(q), { method: 'POST', body, credentials: 'same-origin' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() });
  }
  function fileBase() {
    const d = new Date(t0), pad = n => String(n).padStart(2, '0');
    const when = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + pad(d.getMinutes());
    return ((probs[0] || say('刷题录屏', 'practice')).replace(/^(\d+\..*?)\s+\d{3,4}$/, '$1') + (probs.length > 1 ? say(' 等' + probs.length + '题', ' +' + (probs.length - 1)) : '') + ' · ' + when).replace(/[\\/:*?"<>|]/g, ' ');
  }
  function stop() { if (rec && rec.state !== 'inactive') rec.stop() }
  async function finish(myId) {
    const secs = (Date.now() - t0) / 1000;
    clearInterval(tick); clearInterval(probT); noteProb();
    streams.forEach(s => s.getTracks().forEach(t => t.stop())); streams = [];
    if (ac) { try { ac.close() } catch (_) {} ac = null }
    rec = null;
    window.removeEventListener('beforeunload', warnUnload);
    if (R_L && !VIA) download(secs);
    if (siteOK) { const sid = myId; siteQ.then(() => siteCall('finish', { id: sid }, JSON.stringify({ secs, name: fileBase(), pids }))).then(() => tip(say('网站上也存了一份（保留 3 天）：去「📼 我的录屏」（recs.html）能下载、删除', 'A copy is on the site for 3 days: see "📼 My recordings" (recs.html)'))).catch(() => {}) }
    if (!VIA) return;
    label('⏳ ' + (R_N ? say('传 Notion 中', 'Uploading') : say('压缩中', 'Compressing')));
    try {
      // 最后一块 dataavailable 在 stop 之前已经发出；iframe 里按顺序处理，finish 一定排在它后面
      await send('finish', { id: myId, meta: { seconds: secs, problems: probs, pids, name: fileBase() } });
      tip(say('录屏结束（' + fmt(secs) + '），正在压缩' + (R_L ? '，压完存进「下载」文件夹' : '') + (R_N ? '，然后传到 Notion' : '') + '…', 'Stopped (' + fmt(secs) + '), compressing' + (R_L ? ', then saving to Downloads' : '') + (R_N ? ', then uploading to Notion' : '') + '…'));
      watch(myId);
    } catch (e) { label(); tip(say('结束时出错：', 'Error: ') + e.message) }
  }
  function warnUnload(e) { if (rec) { e.preventDefault(); e.returnValue = '' } }
  function download(secs) {
    const blob = new Blob(parts, { type: EXT === 'mp4' ? 'video/mp4' : 'video/webm' }); parts = [];
    const name = fileBase() + '.' + EXT;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    label('✓ ' + say('已下载', 'Downloaded')); resetLater(6000);
    tip(say('录屏结束（' + fmt(secs) + '），已存到「下载」文件夹（~/Downloads）：', 'Stopped (' + fmt(secs) + '), saved to Downloads: ') + name);
  }
  function watch(myId) {
    let n = 0, told = false; const toN = R_N;
    const poll = async () => {
      n += 1;
      try {
        const list = await send('status', {});
        const j = (list || []).find(x => x.id === myId);
        if (j && j.local && !told) { told = true; tip(say('✓ 已存到「下载」文件夹（', '✓ Saved to Downloads (') + j.mb + ' MB' + say('）：', '): ') + j.local) }
        if (j && j.state === 'done') { if (!rec) label('✓ ' + (toN ? say('已传 Notion', 'In Notion') : say('已存本地', 'Saved'))); if (toN) tip(say('✓ 录屏已传到 Notion（', '✓ Uploaded to Notion (') + j.mb + ' MB' + say('）：', '): ') + j.title); resetLater(8000); return }
        if (j && j.state === 'failed') { if (!rec) label(); tip(say('录屏处理失败，会自动重试：', 'Processing failed, will retry: ') + (j.err || '')); return }
      } catch (_) {}
      if (n < 260) setTimeout(poll, n < 20 ? 3000 : 15000); else if (!rec) label();
    };
    setTimeout(poll, 2000);
  }

  // 连 Mac 上的录屏服务。公网页面连 127.0.0.1 要过 Chrome 的「本地网络访问」：
  // iframe 要声明 allow，第一次会弹浏览器自己的权限询问（点允许，之后不再问）。
  function connect() {
    if (ready) return Promise.resolve();
    return new Promise((res, rej) => {
      readyQ.push(res);
      if (!fr) {
        fr = document.createElement('iframe');
        fr.setAttribute('allow', 'local-network-access; local-network; loopback-network');
        fr.style.display = 'none'; fr.src = SRV + '/relay.html';
        document.body.appendChild(fr);
      }
      setTimeout(() => {
        if (ready) return;
        readyQ = readyQ.filter(f => f !== res);
        if (fr) { fr.remove(); fr = null }   // 下次点再试（比如刚点了「允许」、或者服务刚起来）
        rej(new Error(say('连不上这台 Mac 上的录屏服务：浏览器问「访问本地网络」时要点允许；不是在自己的 Mac 上就用不了录屏', 'Cannot reach the recorder on this Mac: allow "local network access" when the browser asks; recording only works on your own Mac')));
      }, 20000);
    });
  }
  // 选目标页的小面板（不用弹窗）：当前目标 + 最近用过的页 + 贴一个 Notion 链接
  // ---- 「📹 我的录屏」列表：服务器上的 /api/myvideos（Mac 上的脚本每小时从 Notion 重建一次，Notion 里删掉的会自动消失） ----
  let vpanel = null, vdata = null, vtab = 'rec', vq = '';
  const escV = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function closeV() { if (vpanel) { vpanel.remove(); vpanel = null; document.removeEventListener('click', outsideV, true) } }
  function outsideV(e) { if (vpanel && !vpanel.contains(e.target) && e.target !== vlink) closeV() }
  async function openV() {
    closePanel();
    const r = vlink.getBoundingClientRect();
    vpanel = document.createElement('div'); vpanel.id = 'recvpanel';
    vpanel.style.cssText = `position:fixed;top:${r.bottom + 6}px;right:${Math.max(8, innerWidth - r.right)}px;z-index:60;width:400px;max-width:calc(100vw - 16px);background:var(--panel,#fff);color:var(--text,#222);border:1px solid var(--line,#ddd);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:12px;font-size:13px`;
    vpanel.innerHTML = `<div style="color:var(--sub,#666)">${say('加载中…', 'Loading…')}</div>`;
    document.body.appendChild(vpanel);
    setTimeout(() => document.addEventListener('click', outsideV, true));
    if (!vdata) { try { const x = await fetch('api/myvideos', { cache: 'no-store' }); vdata = x.ok ? await x.json() : { groups: [], err: x.status } } catch (e) { vdata = { groups: [], err: 'net' } } }
    if (!openV.picked) { openV.picked = 1; const gs = vdata.groups || [], rec = gs.find(x => x.k === 'rec'); if (!(rec && rec.items && rec.items.length) && gs.some(x => x.items && x.items.length)) vtab = gs.find(x => x.items && x.items.length).k }
    if (vpanel) drawV();
  }
  function drawV() {
    const gs = vdata.groups || [], g = gs.find(x => x.k === vtab) || gs[0] || { items: [] };
    const q = vq.trim().toLowerCase(), its = (g.items || []).filter(it => !q || (it.t + ' ' + it.s).toLowerCase().includes(q));
    const when = vdata.updated ? new Date(vdata.updated * 1000).toLocaleString() : '';
    let last = '', list = '';
    for (const it of its) {
      if (g.k === 'gvid' && it.t !== last) { list += `<div style="margin:8px 0 2px;font-weight:600;font-size:12px">${escV(it.t)}</div>`; last = it.t }
      const name = g.k === 'gvid' ? (it.s || say('视频', 'Video')) : it.t;
      list += `<a href="${escV(it.u)}" target="_blank" rel="noopener" style="display:block;padding:5px 8px;border-radius:6px;color:inherit;text-decoration:none" onmouseover="this.style.background='var(--hover,rgba(0,0,0,.05))'" onmouseout="this.style.background=''">▶ ${escV(name)}${g.k !== 'gvid' && it.s ? `<small style="color:var(--faint,#999)"> · ${escV(it.s)}</small>` : ''}</a>`;
    }
    const empty = g.k === 'rec' ? say('还没有录屏。点「⏺ 录屏」录一段，传完一两分钟后这里会出现。', 'No recordings yet. Hit "⏺ Record"; it shows up here a minute or two after upload.') : say('没有视频', 'No videos');
    vpanel.innerHTML = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="flex:1">📹 ${say('我的录屏 · 讲解视频', 'Recordings · explainers')}</b><a href="${pageURL(getDest().id)}" target="_blank" rel="noopener" style="font-size:12px">${say('打开录屏页 ↗', 'Open page ↗')}</a></div>`
      + `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${gs.map(x => `<button class="btn" data-vt="${x.k}" style="height:26px;font-size:12px;${x.k === g.k ? 'background:var(--accent,#2f6fed);color:#fff;border-color:var(--accent,#2f6fed)' : ''}">${escV(say(x.zh, x.en))} ${(x.items || []).length}</button>`).join('')}</div>`
      + `<input id="recvq" value="${escV(vq)}" placeholder="${say('搜题目 / follow-up…', 'Search…')}" style="width:100%;box-sizing:border-box;height:28px;border:1px solid var(--line,#ddd);border-radius:6px;padding:0 8px;background:transparent;color:inherit;margin-bottom:6px">`
      + `<div id="recvlist" style="max-height:min(60vh,520px);overflow:auto">${list || `<div style="padding:10px 4px;color:var(--sub,#666)">${q ? say('没搜到', 'Nothing found') : (vdata.err ? say('列表没拿到（', 'Could not load the list (') + escV(vdata.err) + '）' : empty)}</div>`}</div>`
      + `<div style="margin-top:8px;font-size:11px;color:var(--faint,#999)">${say('每小时从 Notion 同步一次，刚录完的也会马上补上；在 Notion 里删掉的视频会自动从这里消失。', 'Synced from Notion hourly and right after each recording; videos deleted in Notion disappear here automatically.')}${when ? ' · ' + say('更新于 ', 'updated ') + escV(when) : ''}</div>`;
    vpanel.querySelectorAll('[data-vt]').forEach(b => b.onclick = () => { vtab = b.dataset.vt; drawV() });
    const inp = vpanel.querySelector('#recvq');
    inp.oninput = () => { vq = inp.value; const pos = inp.selectionStart; drawV(); const n = vpanel.querySelector('#recvq'); n.focus(); n.setSelectionRange(pos, pos) };
    inp.onkeydown = e => { if (e.key === 'Escape') closeV(); e.stopPropagation() };
  }
  function closePanel() { if (panel) { panel.remove(); panel = null; document.removeEventListener('click', outside, true) } }
  function outside(e) { if (panel && !panel.contains(e.target) && e.target !== dbtn) closePanel() }
  function openPanel() {
    const cur = getDest(), list = [cur, DEF, ...getRecent()].filter((x, i, a) => a.findIndex(y => y.id === x.id) === i);
    const r = dbtn.getBoundingClientRect();
    panel = document.createElement('div'); panel.id = 'recpanel';
    panel.style.cssText = `position:fixed;top:${r.bottom + 6}px;right:${Math.max(8, innerWidth - r.right)}px;z-index:60;width:340px;background:var(--panel,#fff);color:var(--text,#222);border:1px solid var(--line,#ddd);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:12px;font-size:13px;max-height:${innerHeight - r.bottom - 20}px;overflow:auto;box-sizing:border-box`;
    const esc2 = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const md = getMode();
    const qHtml = `<div style="font-weight:600;margin-bottom:6px">${say('画质', 'Quality')}</div>`
      + ['720', '1080', '1440', '0'].map(k => `<label style="display:flex;gap:8px;align-items:center;padding:3px 0;cursor:pointer"><input type="radio" name="recq" value="${k}" ${k === getQ() ? 'checked' : ''}><span style="flex:1">${qName(k)}</span><small style="color:var(--faint,#999)">${say('一小时约 ', '~')}<b data-mbh="${k}" style="font-weight:400">${mbh(k, getF())}</b> MB${say('', '/h')}</small></label>`).join('')
      + `<div style="font-weight:600;margin:8px 0 4px">${say('帧率', 'Frame rate')}</div><div style="display:flex;gap:16px">`
      + [10, 15, 30].map(f => `<label style="display:flex;gap:6px;align-items:center;padding:3px 0;cursor:pointer"><input type="radio" name="recf" value="${f}" ${f === getF() ? 'checked' : ''}><span>${f} ${say('帧', 'fps')}</span></label>`).join('') + '</div>'
      + `<div style="font-size:12px;color:var(--sub,#666);margin:2px 0 10px">${say('30 帧滚动更顺。画面动得多会更大。', '30 fps scrolls more smoothly. More motion means larger files.')}</div>`;
    panel.innerHTML = LOCAL ? qHtml + `<div style="font-size:12px;color:var(--sub,#666)">${say('录完自动下载 mp4 到「下载」文件夹。', 'An mp4 downloads when you stop.')}</div>` : qHtml + `<div style="font-weight:600;margin-bottom:6px">${say('录完存到哪', 'Save recordings to')}</div>`
      + ['notion', 'local', 'both'].map(m => `<label style="display:flex;gap:8px;align-items:center;padding:3px 0;cursor:pointer"><input type="radio" name="recmode" value="${m}" ${m === md ? 'checked' : ''}><span>${modeName(m)}</span></label>`).join('')
      + `<div style="font-size:12px;color:var(--sub,#666);margin:2px 0 10px">${say('本地 = 录完先在 Mac 上压小，再自动存进「下载」文件夹（~/Downloads）。', 'This computer = compressed on your Mac first, then saved to ~/Downloads.')}</div>`
      + `<div id="recnotion" style="${md === 'local' ? 'opacity:.45' : ''}"><div style="font-weight:600;margin-bottom:8px">${say('录屏传到哪个 Notion 页', 'Upload recordings to')}</div>`
      + list.map(p => `<label style="display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer"><input type="radio" name="recdest" value="${esc2(p.id)}" ${p.id === cur.id ? 'checked' : ''}><span>${esc2(p.title)}</span>${p.id === DEF.id ? `<small style="color:var(--faint,#999)">${say('默认', 'default')}</small>` : ''}</label>`).join('')
      + `<div style="margin-top:10px;color:var(--sub,#666)">${say('或者贴一个 Notion 页面链接：', 'Or paste a Notion page link:')}</div>
         <div style="display:flex;gap:6px;margin-top:6px"><input id="recurl" placeholder="https://www.notion.so/…" style="flex:1;min-width:0;height:28px;border:1px solid var(--line,#ddd);border-radius:6px;padding:0 8px;background:transparent;color:inherit"><button class="btn" id="recok" style="height:28px;font-size:12px">${say('用这页', 'Use')}</button></div>
         <div id="recmsg" style="margin-top:6px;font-size:12px;color:var(--sub,#666)">${say('每次录屏会在这一页下面建一个「题目 · 日期」折叠列表，视频放在里面。', 'Each recording becomes a "problem · date" toggle on this page.')}</div></div>`
      + (false ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line,#ddd);font-size:12px;color:var(--sub,#666)">${say('网站上也会存一份，保留 3 天：', 'A copy is also kept on the site for 3 days: ')}<a href="recs.html" style="color:var(--acc,#2f6fea)">📼 ${say('我的录屏', 'My recordings')}</a></div>` : '');
    document.body.appendChild(panel);
    setTimeout(() => document.addEventListener('click', outside, true));
    panel.querySelectorAll('input[name=recq]').forEach(x => x.onchange = () => { localStorage.setItem('oj.rec.q', x.value); tip(say('录屏画质：', 'Recording quality: ') + qName(x.value) + (rec ? say('（下一次录屏生效）', ' (applies to the next recording)') : '')) });
    panel.querySelectorAll('input[name=recf]').forEach(x => x.onchange = () => {
      localStorage.setItem('oj.rec.fps', x.value);
      panel.querySelectorAll('[data-mbh]').forEach(b => { b.textContent = mbh(b.dataset.mbh, getF()) });
      tip(say('录屏帧率：', 'Recording frame rate: ') + x.value + say(' 帧', ' fps') + (rec ? say('（下一次录屏生效）', ' (applies to the next recording)') : ''));
    });
    if (LOCAL) return;
    panel.querySelectorAll('input[name=recmode]').forEach(x => x.onchange = () => {
      localStorage.setItem(MODEKEY(), x.value); label();
      panel.querySelector('#recnotion').style.opacity = x.value === 'local' ? '.45' : '';
      tip(say('录完：', 'After recording: ') + modeName(x.value) + (rec ? say('（下一次录屏生效）', ' (applies to the next recording)') : ''));
    });
    panel.querySelectorAll('input[name=recdest]').forEach(x => x.onchange = () => { const p = list.find(y => y.id === x.value); if (p) { setDest(p); tip(say('录屏会传到：', 'Recordings go to: ') + p.title) } });
    const msg = t => { const m = panel && panel.querySelector('#recmsg'); if (m) m.textContent = t };
    panel.querySelector('#recok').onclick = async () => {
      const u = panel.querySelector('#recurl').value.trim(); if (!u) return;
      msg(say('正在查这一页…', 'Looking up the page…'));
      try {
        await connect();
        const p = await send('resolve', { u });
        setDest({ id: p.id, title: p.title }); tip(say('录屏会传到：', 'Recordings go to: ') + p.title); closePanel(); openPanel();
      } catch (e) { msg('✕ ' + e.message) }
    };
  }
  async function boot() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia || !window.MediaRecorder) return;   // 手机上没有录屏，不显示按钮
    let me = null; try { me = window.ME_READY ? await window.ME_READY : null } catch (_) {}
    LOCAL = !!(me && !me.noauth && me.role !== 'admin' && !me.owner);
    SITE = !!me;   // 登录了网站（不是 GitHub 公开版）：边录边传一份到网站，保留 3 天   // 站长本人和管理员能传 Notion（自己在 ▾ 里选），其他账号只能存本地
    mount();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  // 语言切换后更新按钮文字
  document.addEventListener('click', e => { if (e.target && e.target.id === 'lang') setTimeout(() => label(), 0) }, true);
})();
