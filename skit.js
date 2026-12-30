/* 小人版动画（12-30）：把算法演成小人搞怪短剧，挂在题解最上面。用到才由 oj.html 载入。
   加新题：在 SKITS 里按力扣 slug 加一个 (box, en) => {}，再把 slug 写进 oj.html 的 SKIT_SLUGS。步骤必须真跑算法得到，不手写数值。 */
(function () {
const CSS = `.skit{border:1px solid var(--line);border-radius:10px;padding:10px 13px 13px;margin:0 0 12px}
.skit svg{display:block;width:100%;max-width:640px;margin:0 auto}
.skit svg text{font-family:inherit;fill:var(--sub);font-size:16px}.skit .bub text{fill:var(--ink);font-size:17px}
.skit .mv{transition:transform .5s cubic-bezier(.3,1.5,.5,1)}.skit .late{transition-delay:.4s}
.skit .win{transition:x .45s,width .45s}
.skit .in{transform-box:fill-box;transform-origin:50% 100%}
.skit .hop{animation:sk-hop .5s 2}.skit .shake{animation:sk-shake .12s 8}
.skit .fly{opacity:0;transform-origin:50% 50%;animation:sk-fly 1.1s .2s ease-in backwards}
.skit .kick{transform-origin:4px -24px;animation:sk-kick .5s}
@keyframes sk-hop{0%,100%{transform:scale(1.12,.85)}50%{transform:translateY(-22px) scale(.93,1.1)}}
@keyframes sk-shake{25%{transform:translateX(-4px) rotate(-4deg)}75%{transform:translateX(4px) rotate(4deg)}}
@keyframes sk-fly{0%{opacity:1;transform:none}12%{opacity:1;transform:scale(.6,1.2)}100%{opacity:1;transform:translate(-60px,-330px) rotate(-900deg)}}
@keyframes sk-kick{40%{transform:rotate(-95deg)}}
@media (prefers-reduced-motion:reduce){.skit *{animation:none!important;transition:none!important}}
.skit .ask{cursor:pointer}
.skit .msg{font-size:15px;line-height:1.6;min-height:3.2em;margin:6px 0 8px}
.skit .ctl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.skit .vars{font-family:var(--mono);font-size:13px;color:var(--sub)}
.skit .cd{font-family:var(--mono);font-size:13px;line-height:1.65;overflow-x:auto}
.skit .cd div{padding:0 8px;white-space:pre;min-width:max-content}.skit .cd .on{background:var(--amber-bg);color:var(--amber)}`;

/* ---- 小人零件：以后的题复用 ---- */
const L = 'stroke="#878787" stroke-width="4" stroke-linecap="round" fill="none"', F = 'stroke="#2C2C2C" stroke-width="2" stroke-linecap="round" fill="none"';
const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f || '#2C2C2C'}" stroke="#2C2C2C"/>`;
const FACE = {
  sleep: `<path d="M-10-80h6M4-80h6M-3-71h6" ${F}/>`,
  happy: `<path d="M-11-79q3-5 6 0M5-79q3-5 6 0M-7-73q7 9 14 0" ${F}/>`,
  angry: `<path d="M-12-87l8 4M12-87l-8 4M-6-69q6-6 12 0" ${F}/>` + dot(-7, -79, 1.5) + dot(7, -79, 1.5),
  panic: dot(-7, -81, 5, '#fff') + dot(7, -81, 5, '#fff') + dot(-7, -81, 1) + dot(7, -81, 1) + '<ellipse cy="-69" rx="4" ry="5" fill="#791F1F"/>'
};
const ARM = { sleep: 'M-14-50L-20-32M14-50L20-32', happy: 'M-14-50L-28-66M14-50L28-66', panic: 'M-14-50L-28-66M14-50L28-66', angry: 'M-14-50L-27-42L-16-36M14-50L27-42L16-36' };
const man = (c, [bg, ink], f) => `<path d="M-6-26L-9-3h-6M6-26L9-3h6" ${L}/><path d="${ARM[f]}" ${L}/><rect x="-15" y="-60" width="30" height="36" rx="8" fill="${bg}" stroke="${ink}"/><text y="-36" text-anchor="middle" style="font:500 18px var(--mono);fill:${ink}">${c}</text><circle cy="-77" r="19" fill="#FFE3C4" stroke="#878787"/><path d="M-4-95q-3-8 3-10M3-95q4-6 8-5" stroke="#878787" stroke-width="2" stroke-linecap="round" fill="none"/>${FACE[f]}`;
const GUARD = `<path d="M-4-26L-8-3h-5" ${L}/><path class="leg" d="M4-24L7-3h7" ${L}/><path d="M-9-48L-16-34M9-48L16-38" ${L}/><rect x="-11" y="-56" width="22" height="33" rx="5" fill="#444" stroke="#878787"/><circle cy="-70" r="14" fill="#FFE3C4" stroke="#878787"/><path d="M-11-73h9v5h-9zM2-73h9v5h-9zM-2-71h4" fill="#2C2C2C" stroke="#2C2C2C"/><path d="M-5-61h10" ${F}/><path d="M-15-79h30M-10-80v-7h20v7" fill="#185FA5" stroke="#185FA5" stroke-width="3"/>`;

function bouncer(box, en) {   // 3. 无重复字符的最长子串：屋子 = 窗口，保安只从最左边踢人
  const S = 'pwwkew', X = i => 90 + i * 84, Z = (zh, e) => en ? e : zh;
  const COL = { p: ['#F5C4B3', '#712B13'], w: ['#CECBF6', '#3C3489'], k: ['#9FE1CB', '#085041'], e: ['#FAC775', '#633806'] };
  const CODE = ['for right, char in enumerate(s):', '    while char in seen:', '        seen.remove(s[left])', '        left += 1', '    seen.add(char)', '    best = max(best, right - left + 1)'];
  const T = [];
  { let l = 0, b = 0; const seen = [];
    const add = o => T.push(Object.assign({ l, b, seen: seen.join(' '), kicked: -1, line: [] }, o));
    add({ r: -1, who: 'g', say: Z('我是保安', "I'm the bouncer"), m: Z('规矩只有一条：屋里不能有两个一样的字母。点「播放」开始。', 'One house rule: no two people with the same letter. Press Play.') });
    for (let r = 0; r < S.length; r++) {
      const c = S[r];
      if (seen.includes(c)) {
        add({ r, line: [1], clash: 1, ask: 1, who: r, say: Z('让我进去！', 'Let me in!'), m: Z(`又来一个 ${c}，屋里已经有 ${c} 了。点一个小人：保安先踢谁？`, `Another ${c}, but there is already a ${c} inside. Click someone: who gets kicked out first?`) });
        while (seen.includes(c)) {
          const k = l, ch = S[l]; seen.shift(); l++; const more = seen.includes(c);
          add({ r, line: [2, 3], kicked: k, clash: more, ask: more, who: 'g', say: Z('走你！', 'Out!'), m: more ? Z(`${ch} 是无辜的，但只能从最左边开始踢。屋里还有 ${c}，下一个踢谁？`, `Poor ${ch} did nothing wrong, but we can only kick from the left. There is still a ${c} inside. Who is next?`) : Z(`旧的 ${ch} 飞走了，重复没了，停止踢人。`, `The old ${ch} is gone, no more duplicate, so stop kicking.`) });
        }
      }
      seen.push(c); const n = r - l + 1, up = n > b; b = Math.max(b, n);
      add({ r, line: [4, 5], cheer: up, who: r, say: up ? Z('新纪录！', 'New record!') : Z('挤进来了', 'Made it'), m: Z(`${c} 进屋，屋里 ${n} 个人，${up ? '最长纪录变成' : '没超过纪录'} ${b}。`, `${c} walks in: ${n} inside, ${up ? 'and the record is now' : 'not more than the record of'} ${b}.`) });
    }
    add({ r: S.length - 1, cheer: 1, who: 'g', say: Z('下班！', 'Shift over!'), m: Z(`答案是 ${b}。每人最多进一次、被踢一次，所以是 O(n)。记住：有重复，就从左边一直踢到不重复。`, `The answer is ${b}. Everyone enters once and is kicked at most once, so it is O(n). Remember: on a duplicate, keep kicking from the left until it is gone.`) });
  }
  const tx = (cls, y) => `<text class="${cls}" y="${y}" text-anchor="middle"></text>`;
  box.innerHTML = `<div class="skit"><svg viewBox="0 60 560 232" role="group" aria-label="${Z('六个小人排队，字母是 p w w k e w', 'Six people in a line: p w w k e w')}">
    <line x1="16" y1="240" x2="546" y2="240" stroke="var(--faint)"/><rect class="win" y="122" height="124" rx="8" fill="var(--blue-bg)" stroke-width="2" stroke-dasharray="6 4"/>
    <g class="st">${[...S].map((c, i) => `<g class="mv p" data-j="${i}"><g class="in"></g></g><path class="shoe" transform="translate(${X(i)} 240)" d="M-14-3h9M5-3h9" stroke="#878787" stroke-width="6" stroke-linecap="round"/><text x="${X(i)}" y="263" text-anchor="middle">${i}</text>`).join('')}<g class="mv g">${GUARD}</g>${tx('lt', 284)}${tx('rt', 284)}</g><g class="bub"></g></svg>
    <p class="msg" aria-live="polite"></p><div class="ctl"><button class="btn pri" data-a="play"></button><button class="btn" data-a="prev">${Z('上一步', 'Back')}</button><button class="btn" data-a="next">${Z('下一步', 'Next')}</button><span class="vars"></span></div>
    <div class="cd">${CODE.map(x => `<div>${x}</div>`).join('')}</div></div>`;
  const q = s => box.querySelector(s), P = [...box.querySelectorAll('.p')], SH = [...box.querySelectorAll('.shoe')], win = q('.win'), g = q('.g'), leg = q('.leg'), play = q('[data-a=play]');
  let i = 0, timer = null, resume = false;
  function go(n) {
    i = Math.max(0, Math.min(T.length - 1, n)); const s = T[i], kick = s.kicked >= 0;
    P.forEach((p, j) => {
      const inn = p.firstChild, gone = j < s.l, inside = !gone && j <= s.r; let f = 'sleep', k = '';
      if (j === s.kicked) { f = 'panic'; k = 'fly' }
      else if (inside) { f = s.clash ? (j === s.r ? 'angry' : 'panic') : 'happy'; k = s.clash ? 'shake' : s.cheer || j === s.r ? 'hop' : '' }
      p.style.transform = `translate(${X(j)}px,240px)`; p.style.display = gone && j !== s.kicked ? 'none' : '';
      inn.innerHTML = man(S[j], COL[S[j]], f); inn.setAttribute('class', 'in'); inn.getBoundingClientRect(); if (k) inn.classList.add(k);
      SH[j].style.display = gone ? '' : 'none';
      const a = !!(s.ask && inside); p.classList.toggle('ask', a);
      if (a) { p.setAttribute('role', 'button'); p.setAttribute('tabindex', '0'); p.setAttribute('aria-label', Z(`踢下标 ${j} 的 ${S[j]}`, `Kick ${S[j]} at index ${j}`)) } else ['role', 'tabindex', 'aria-label'].forEach(z => p.removeAttribute(z));
    });
    g.classList.toggle('late', kick); win.classList.toggle('late', kick); g.style.transform = `translate(${X(s.l) - 54}px,240px)`;
    leg.setAttribute('class', 'leg'); leg.getBoundingClientRect(); if (kick) leg.classList.add('kick');
    win.style.x = (X(s.l) - 36) + 'px'; win.style.width = (s.r < 0 ? 0 : (s.r - s.l) * 84 + 72) + 'px'; win.style.opacity = s.r < 0 ? 0 : 1; win.setAttribute('stroke', s.clash ? '#E24B4A' : '#378ADD');
    const same = s.l === s.r, lt = q('.lt'), rt = q('.rt');
    lt.setAttribute('x', X(s.l)); lt.textContent = same ? 'left = right' : 'left'; rt.setAttribute('x', X(Math.max(0, s.r))); rt.textContent = same || s.r < 0 ? '' : 'right';
    const bw = [...s.say].reduce((a, c) => a + (c > '\u2e80' ? 17 : 9), 0) + 22, bx = Math.max(4, Math.min(556 - bw, (s.who === 'g' ? X(s.l) - 54 : X(s.who)) - bw / 2));
    q('.bub').innerHTML = `<rect x="${bx}" y="76" width="${bw}" height="30" rx="8" fill="var(--panel)" stroke="var(--faint)"/><text x="${bx + bw / 2}" y="97" text-anchor="middle">${s.say}</text>`;
    q('.msg').textContent = s.m; q('.vars').textContent = `left=${s.l}  right=${s.r < 0 ? '-' : s.r}  seen={${s.seen}}  best=${s.b}`;
    [...q('.cd').children].forEach((d, n) => d.classList.toggle('on', s.line.includes(n)));
  }
  const stop = () => { clearInterval(timer); timer = null; play.textContent = Z('▶ 播放', '▶ Play') };
  const tick = () => { if (!box.isConnected || !box.offsetParent) return stop(); go(i + 1); if (T[i].ask) { stop(); resume = true } else if (i === T.length - 1) stop() };   // 切到别的标签就停
  const start = () => { stop(); resume = false; if (i === T.length - 1) go(0); play.textContent = Z('⏸ 暂停', '⏸ Pause'); timer = setInterval(tick, 1900) };
  const pick = p => { const j = +p.dataset.j, s = T[i]; if (!s.ask) return; if (j === s.l) { const r = resume; go(i + 1); if (r && !T[i].ask) start() } else q('.msg').textContent = Z(`不是 ${S[j]}（下标 ${j}）。窗口必须连续，只能从最左边踢，再点一次。`, `Not ${S[j]} (index ${j}). The window must stay contiguous, so we can only kick from the left. Try again.`) };
  play.onclick = () => { if (timer) stop(); else { start(); tick() } };
  q('[data-a=prev]').onclick = () => { stop(); resume = false; go(i - 1) }; q('[data-a=next]').onclick = () => { stop(); resume = false; go(i + 1) };
  q('.st').onclick = e => { const p = e.target.closest('.ask'); if (p) pick(p) };
  q('.st').onkeydown = e => { const p = e.target.closest('.ask'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(p) } };
  stop(); go(0);
}
const SKITS = { 'longest-substring-without-repeating-characters': bouncer };
window.SKIT = { open(box, slug, en) { if (!document.getElementById('skit-css')) { const s = document.createElement('style'); s.id = 'skit-css'; s.textContent = CSS; document.head.append(s) } SKITS[slug](box, en) } };
})();
