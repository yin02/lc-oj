// 刷题站「⏺ 录屏」：录整个屏幕（+ 麦克风），边录边存到 Mac 上的录屏服务（127.0.0.1:8868），
// 结束后由服务转成 mp4 并传进 Notion「近期自己刷题的录屏」页。
// 只有能连上这台 Mac 的录屏服务时才显示按钮（手机、别的电脑上不显示）。
(function () {
  const SRV = 'http://127.0.0.1:8868';
  const zh = () => (typeof LANG === 'undefined' || LANG !== 'en');
  const say = (a, b) => (zh() ? a : b);
  const tip = t => { try { toast(t) } catch (_) {} };
  let fr = null, ready = false, waiters = [], btn = null;
  let rec = null, streams = [], id = null, seq = -1, t0 = 0, tick = null, probs = [], probT = null, ac = null;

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
    if (d.op === 'ready') { if (!ready) { ready = true; mount() } return }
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
    label();
  }
  function fmt(s) { s = Math.floor(s); return (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0') }
  function label(extra) {
    if (!btn) return;
    if (rec) {
      btn.textContent = '⏹ ' + say('停止', 'Stop') + ' ' + fmt((Date.now() - t0) / 1000);
      btn.style.background = '#e5484d'; btn.style.color = '#fff'; btn.style.borderColor = '#e5484d';
      btn.title = say('点一下结束录屏，录好的视频会自动传到 Notion', 'Stop recording; the video goes to Notion automatically');
    } else {
      btn.textContent = extra || ('⏺ ' + say('录屏', 'Record'));
      btn.style.background = btn.style.color = btn.style.borderColor = '';
      btn.title = say('录整个屏幕（含麦克风），结束后自动传到 Notion「近期自己刷题的录屏」', 'Record the whole screen (with mic); uploaded to Notion when you stop');
    }
  }
  function curTitle() {
    try { if (typeof CUR !== 'undefined' && CUR && CUR.title) return CUR.title } catch (_) {}
    return null;
  }
  function noteProb() { const t = curTitle(); if (t && !probs.includes(t)) probs.push(t) }

  async function start() {
    let scr;
    try {
      scr = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 15, displaySurface: 'monitor' }, audio: true,
        monitorTypeSurfaces: 'include', selfBrowserSurface: 'include', surfaceSwitching: 'include'
      });
    } catch (e) { tip(say('没有开始录屏（没选屏幕或没给权限）', 'Recording not started')); return }
    let mic = null;
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }) } catch (_) {}
    streams = [scr, mic].filter(Boolean);
    const out = new MediaStream(scr.getVideoTracks());
    const auds = streams.filter(s => s.getAudioTracks().length);
    if (auds.length) {
      ac = new AudioContext(); const dst = ac.createMediaStreamDestination();
      auds.forEach(s => ac.createMediaStreamSource(s).connect(dst));
      dst.stream.getAudioTracks().forEach(t => out.addTrack(t));
    }
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); seq = -1; probs = []; t0 = Date.now();
    noteProb();
    try { await send('start', { id, meta: { started: t0, problems: probs } }) }
    catch (e) { streams.forEach(s => s.getTracks().forEach(t => t.stop())); tip(say('连不上录屏服务：', 'Recorder service unreachable: ') + e.message); return }
    rec = new MediaRecorder(out, { mimeType: mime, videoBitsPerSecond: 2000000, audioBitsPerSecond: 96000 });
    const myId = id;
    rec.ondataavailable = ev => { if (ev.data && ev.data.size) { seq += 1; send('chunk', { id: myId, seq, blob: ev.data }).catch(e => tip(say('录屏片段没存上：', 'Chunk not saved: ') + e.message)) } };
    rec.onstop = () => finish(myId);
    scr.getVideoTracks()[0].addEventListener('ended', () => { if (rec && rec.state !== 'inactive') rec.stop() });
    rec.start(5000);
    tick = setInterval(() => label(), 1000);
    probT = setInterval(noteProb, 2000);
    label();
    tip(say('开始录屏了，再点一下按钮结束', 'Recording — click again to stop'));
  }
  function stop() { if (rec && rec.state !== 'inactive') rec.stop() }
  async function finish(myId) {
    const secs = (Date.now() - t0) / 1000;
    clearInterval(tick); clearInterval(probT); noteProb();
    streams.forEach(s => s.getTracks().forEach(t => t.stop())); streams = [];
    if (ac) { try { ac.close() } catch (_) {} ac = null }
    rec = null;
    label('⏳ ' + say('传 Notion 中', 'Uploading'));
    try {
      // 最后一块 dataavailable 在 stop 之前已经发出；iframe 里按顺序处理，finish 一定排在它后面
      await send('finish', { id: myId, meta: { seconds: secs, problems: probs } });
      tip(say('录屏结束（' + fmt(secs) + '），正在转码并传到 Notion…', 'Stopped (' + fmt(secs) + '), uploading to Notion…'));
      watch(myId);
    } catch (e) { label(); tip(say('结束时出错：', 'Error: ') + e.message) }
  }
  function watch(myId) {
    let n = 0;
    const poll = async () => {
      n += 1;
      try {
        const list = await send('status', {});
        const j = (list || []).find(x => x.id === myId);
        if (j && j.state === 'done') { if (!rec) label('✓ ' + say('已传 Notion', 'In Notion')); tip(say('✓ 录屏已传到 Notion：', '✓ Uploaded to Notion: ') + j.title); setTimeout(() => { if (!rec) label() }, 8000); return }
        if (j && j.state === 'failed') { if (!rec) label(); tip(say('录屏上传失败，会自动重试：', 'Upload failed, will retry: ') + (j.err || '')); return }
      } catch (_) {}
      if (n < 240) setTimeout(poll, 15000); else if (!rec) label();
    };
    setTimeout(poll, 5000);
  }

  function boot() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia || !window.MediaRecorder) return;
    fr = document.createElement('iframe');
    fr.style.display = 'none'; fr.src = SRV + '/relay.html';
    document.body.appendChild(fr);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  // 语言切换后更新按钮文字
  document.addEventListener('click', e => { if (e.target && e.target.id === 'lang') setTimeout(() => label(), 0) }, true);
})();
