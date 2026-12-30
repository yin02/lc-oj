/* 小人版动画（12-30）：把算法演成小人搞怪短剧，挂在题解最上面。用到才由 oj.html 载入。
   大多数题走剧本（~/lc-oj/skit/，文件最下面的 show），下面四道是手写的样板。
   手写新题：写一个 (box, en, d) => stage(box, en, {...})，在 SKITS 里按力扣 slug 登记，再把 slug 写进 oj.html 的 SKIT_SLUGS。
   步骤必须真跑算法得到，不手写数值；code 要和站里排第一的题解一字不差（.pw/skit.py 会查）。 */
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
.skit .cut{transform-origin:9px -48px;animation:sk-cut .45s}.skit .drop{animation:sk-drop .7s both}
@keyframes sk-cut{30%{transform:rotate(-70deg)}65%{transform:rotate(110deg)}}
@keyframes sk-drop{0%{opacity:0;stroke-dashoffset:40}40%{opacity:1}100%{opacity:0;stroke-dashoffset:0}}
.skit .ask{cursor:pointer}
.skit .msg{font-size:15px;line-height:1.6;min-height:3.2em;margin:6px 0 8px}
.skit .ctl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.skit .vars{overflow-wrap:anywhere;min-width:0;font-family:var(--mono);font-size:13px;color:var(--sub)}
.skit .cd{font-family:var(--mono);font-size:13px;line-height:1.65;overflow:auto;max-height:360px}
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
FACE.dead = `<path d="M-11-85l8 8M-3-85l-8 8M3-85l8 8M11-85l-8 8M-5-69h10" ${F}/><path d="M1-69v6h5v-6" fill="#D4537E" stroke="#2C2C2C"/>`; ARM.dead = ARM.panic;
FACE.sick = `<path d="M-11-83l7 3l-7 3M11-83l-7 3l7 3M-7-69q3.5-5 7 0t7 0" ${F}/>`; ARM.sick = 'M-14-50L-8-62M14-50L8-62';
const man = (c, [bg, ink], f, skin) => `<path d="M-6-26L-9-3h-6M6-26L9-3h6" ${L}/><path d="${ARM[f]}" ${L}/><rect x="-15" y="-60" width="30" height="36" rx="8" fill="${bg}" stroke="${ink}"/><text y="-36" text-anchor="middle" style="font:500 18px var(--mono);fill:${ink}">${c}</text><circle cy="-77" r="19" fill="${skin || '#FFE3C4'}" stroke="#878787"/><path d="M-4-95q-3-8 3-10M3-95q4-6 8-5" stroke="#878787" stroke-width="2" stroke-linecap="round" fill="none"/>${FACE[f]}`;
const guard = knife => `<path d="M-4-26L-8-3h-5" ${L}/><path class="leg" d="M4-24L7-3h7" ${L}/><path d="M-9-48L-16-34" ${L}/><g class="arm">${knife ? '<path d="M17-39L36-72l7 5L22-36z" fill="#D1D1D1" stroke="#5E5E5E"/>' : ''}<path d="M9-48L16-38" ${L}/></g><rect x="-11" y="-56" width="22" height="33" rx="5" fill="#444" stroke="#878787"/><circle cy="-70" r="14" fill="#FFE3C4" stroke="#878787"/><path d="M-11-73h9v5h-9zM2-73h9v5h-9zM-2-71h4" fill="#2C2C2C" stroke="#2C2C2C"/><path d="M-5-61h10" ${F}/><path d="M-15-79h30M-10-80v-7h20v7" fill="#185FA5" stroke="#185FA5" stroke-width="3"/>`;
const SHOE = 'd="M-14-3h9M5-3h9" stroke="#878787" stroke-width="6" stroke-linecap="round"';
const C1 = ['#F5C4B3', '#712B13'], C2 = ['#CECBF6', '#3C3489'], C3 = ['#9FE1CB', '#085041'], C4 = ['#FAC775', '#633806'];
// 重放一次性动画：先摘掉类名，量一下，再加回去
const anim = (el, base, k) => { el.setAttribute('class', base); el.getBoundingClientRect(); if (k) el.classList.add(k) };
const put = (p, x, y, s, inner, k, show) => { p.style.transform = `translate(${x}px,${y}px) scale(${s})`; p.style.display = show ? '' : 'none'; p.firstChild.innerHTML = inner; anim(p.firstChild, 'in', k) };
const people = n => Array.from({ length: n }, (_, i) => `<g class="mv p" data-j="${i}"><g class="in"></g></g>`).join('');

/* 播放器。o：view / aria / svg（人用 .p[data-j]）/ code / T（步骤）/ draw(s, q, P) 只管画，返回气泡位置 [x, 底边 y]
   步骤：line 高亮行、say 气泡、m 说明、vars；要问人时 ask = {can:[能点的 j], ok:[对的 j], no:j => 点错的话, lab:j => 读屏文字} */
const tick2 = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
function stage(box, en, o) {
  const Z = (zh, e) => en ? e : zh, T = o.T;
  box.innerHTML = `<div class="skit"><svg viewBox="${o.view}" role="group" aria-label="${o.aria}"><g class="st">${o.svg}</g><g class="bub"></g></svg>
    <p class="msg" aria-live="polite"></p><div class="ctl"><button class="btn pri" data-a="play"></button><button class="btn" data-a="prev">${Z('上一步', 'Back')}</button><button class="btn" data-a="next">${Z('下一步', 'Next')}</button><span class="vars"></span></div>
    <div class="cd">${o.code.map(x => `<div>${x.replace(/</g, '&lt;')}</div>`).join('')}</div></div>`;
  const q = s => box.querySelector(s), P = [...box.querySelectorAll('.p')], play = q('[data-a=play]'), [vx, , vw] = o.view.split(' ').map(Number);
  let i = 0, timer = null, resume = false;
  function go(n) {
    i = Math.max(0, Math.min(T.length - 1, n)); const s = T[i], [cx, by] = o.draw(s, q, P);
    P.forEach((p, j) => {
      const a = !!s.ask && s.ask.can.includes(j); p.classList.toggle('ask', a);
      if (a) { p.setAttribute('role', 'button'); p.setAttribute('tabindex', '0'); p.setAttribute('aria-label', s.ask.lab(j)) } else ['role', 'tabindex', 'aria-label'].forEach(z => p.removeAttribute(z));
    });
    const bw = [...s.say].reduce((a, c) => a + (c > '\u2e80' ? 17 : 9), 0) + 22, bx = Math.max(vx + 4, Math.min(vx + vw - 4 - bw, cx - bw / 2));
    q('.bub').innerHTML = `<rect x="${bx}" y="${by - 30}" width="${bw}" height="30" rx="8" fill="var(--panel)" stroke="var(--faint)"/><text x="${bx + bw / 2}" y="${by - 9}" text-anchor="middle">${o.esc ? esc(s.say) : s.say}</text>`;
    q('.msg').innerHTML = tick2(s.m); q('.vars').textContent = s.vars;
    const cd = q('.cd'), on = [...cd.children].filter((d, n) => { const y = (s.line || []).includes(n); d.classList.toggle('on', y); return y });
    if (on.length && cd.scrollHeight > cd.clientHeight) { const a = on[0].offsetTop - cd.offsetTop, z = on[on.length - 1].offsetTop - cd.offsetTop + 22; if (a < cd.scrollTop || z > cd.scrollTop + cd.clientHeight) cd.scrollTop = a - 40 }
  }
  const stop = () => { clearInterval(timer); timer = null; play.textContent = Z('▶ 播放', '▶ Play') };
  const tick = () => { if (!box.isConnected || !box.offsetParent) return stop(); go(i + 1); if (T[i].ask) { stop(); resume = true } else if (i === T.length - 1) stop() };   // 切到别的标签就停
  const start = () => { stop(); resume = false; if (i === T.length - 1) go(0); play.textContent = Z('⏸ 暂停', '⏸ Pause'); timer = setInterval(tick, 1900) };
  const pick = p => { const j = +p.dataset.j, a = T[i].ask; if (!a) return; if (a.ok.includes(j)) { const r = resume; go(i + 1); if (r && !T[i].ask) start() } else q('.msg').innerHTML = tick2(a.no(j)) };
  play.onclick = () => { if (timer) stop(); else { start(); tick() } };
  q('[data-a=prev]').onclick = () => { stop(); resume = false; go(i - 1) }; q('[data-a=next]').onclick = () => { stop(); resume = false; go(i + 1) };
  q('.st').onclick = e => { const p = e.target.closest('.ask'); if (p) pick(p) };
  q('.st').onkeydown = e => { const p = e.target.closest('.ask'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(p) } };
  stop(); go(0);
}

function bouncer(box, en) {   // 3. 无重复字符的最长子串：屋子 = 窗口，保安只从最左边踢人
  const S = 'pwwkew', X = i => 90 + i * 84, Z = (zh, e) => en ? e : zh;
  const COL = { p: C1, w: C2, k: C3, e: C4 };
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
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
  T.forEach(s => { s.vars = `left=${s.l}  right=${s.r < 0 ? '-' : s.r}  seen={${s.seen}}  best=${s.b}`;
    if (s.ask) s.ask = { can: range(s.l, s.r), ok: [s.l], lab: j => Z(`踢下标 ${j} 的 ${S[j]}`, `Kick ${S[j]} at index ${j}`), no: j => Z(`不是 ${S[j]}（下标 ${j}）。窗口必须连续，只能从最左边踢，再点一次。`, `Not ${S[j]} (index ${j}). The window must stay contiguous, so we can only kick from the left. Try again.`) } });
  stage(box, en, { view: '0 60 560 232', aria: Z('六个小人排队，字母是 p w w k e w', 'Six people in a line: p w w k e w'), code: CODE, T,
    svg: `<line x1="16" y1="240" x2="546" y2="240" stroke="var(--faint)"/><rect class="win" y="122" height="124" rx="8" fill="var(--blue-bg)" stroke-width="2" stroke-dasharray="6 4"/>${people(6)}${[...S].map((c, i) => `<path class="shoe" transform="translate(${X(i)} 240)" ${SHOE}/><text x="${X(i)}" y="263" text-anchor="middle">${i}</text>`).join('')}<g class="mv g">${guard()}</g><text class="lt" y="284" text-anchor="middle"></text><text class="rt" y="284" text-anchor="middle"></text>`,
    draw(s, q, P) {
      const kick = s.kicked >= 0, win = q('.win'), g = q('.g'), SH = g.parentNode.querySelectorAll('.shoe');
      P.forEach((p, j) => {
        const gone = j < s.l, inside = !gone && j <= s.r; let f = 'sleep', k = '';
        if (j === s.kicked) { f = 'panic'; k = 'fly' }
        else if (inside) { f = s.clash ? (j === s.r ? 'angry' : 'panic') : 'happy'; k = s.clash ? 'shake' : s.cheer || j === s.r ? 'hop' : '' }
        put(p, X(j), 240, 1, man(S[j], COL[S[j]], f), k, !gone || j === s.kicked); SH[j].style.display = gone ? '' : 'none';
      });
      g.classList.toggle('late', kick); win.classList.toggle('late', kick); g.style.transform = `translate(${X(s.l) - 54}px,240px)`; anim(q('.leg'), 'leg', kick && 'kick');
      win.style.x = (X(s.l) - 36) + 'px'; win.style.width = (s.r < 0 ? 0 : (s.r - s.l) * 84 + 72) + 'px'; win.style.opacity = s.r < 0 ? 0 : 1; win.setAttribute('stroke', s.clash ? '#E24B4A' : '#378ADD');
      marks(q, X, s.l, s.r); return [s.who === 'g' ? X(s.l) - 54 : X(s.who), 106];
    } });
}
function marks(q, X, l, r) {
  const same = l === r, lt = q('.lt'), rt = q('.rt');
  lt.setAttribute('x', X(l)); lt.textContent = same ? 'left = right' : 'left'; rt.setAttribute('x', X(Math.max(0, r))); rt.textContent = same || r < 0 ? '' : 'right';
}

function slasher(box, en) {   // 704. 二分查找：带刀保安踩在正中间那人头上，一刀砍掉半条队伍
  const A = [1, 3, 4, 7, 9, 12, 15, 20], G = 9, X = i => 48 + i * 66, Z = (zh, e) => en ? e : zh, T = [];
  const CODE = ['left, right = 0, len(nums) - 1', 'while left <= right:', '    mid = left + (right - left) // 2', '    if nums[mid] == target:', '        return mid', '    if nums[mid] < target:', '        left = mid + 1', '    else:', '        right = mid - 1', 'return -1'];
  { let l = 0, r = A.length - 1, round = 0; const add = o => T.push(Object.assign({ l, r, mid: -1, cut: [], vars: `target=${G}  left=${l}  right=${r}  mid=${o.mid ?? '-'}` }, o));
    const span = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
    add({ line: [0], say: Z(`谁是 ${G} 号？`, `Who is ${G}?`), m: Z(`大家按号码从小到大排好了，要找 ${G} 号。保安懒得一个个问，专挑正中间的问。`, `Everyone is lined up in increasing order and we want number ${G}. The guard is too lazy to ask everyone, so he only asks the one in the middle.`) });
    while (l <= r) {
      const mid = l + ((r - l) >> 1), v = A[mid]; round++;
      if (v === G) { add({ mid, line: [3, 4], hit: 1, say: Z('就是你！', 'Got you!'), m: Z(`${l === r ? '只剩一个人也要问，所以循环条件是 left <= right，写成 < 就漏掉他了。' : ''}找到 ${G}，下标 ${mid}。${A.length} 个人只问了 ${round} 次，每次砍一半，所以是 O(log n)。`, `${l === r ? 'Even the last person must be asked, so the condition is left <= right; with < we would miss him. ' : ''}Found ${G} at index ${mid}. ${A.length} people, only ${round} questions. Half are gone each time, so it is O(log n).`) }); break }
      const small = v < G, cut = small ? span(l, mid) : span(mid, r);
      add({ mid, line: [1, 2], say: Z(`你几号？${v}`, `Your number? ${v}`), m: Z(`踩到下标 ${mid}，他是 ${v} 号，要找的是 ${G}。点一个该被砍掉的人。`, `He lands on index ${mid}, number ${v}. We want ${G}. Click someone who should be cut.`),
        ask: { can: span(l, r), ok: cut, lab: j => Z(`砍掉 ${A[j]} 号`, `Cut number ${A[j]}`), no: j => Z(`${A[j]} 号不能砍：${v} 比 ${G} ${small ? '小' : '大'}，${G} 只可能在他${small ? '右' : '左'}边。再点一次。`, `Do not cut ${A[j]}: ${v} is ${small ? 'smaller' : 'larger'} than ${G}, so ${G} can only be to his ${small ? 'right' : 'left'}. Try again.`) } });
      if (small) l = mid + 1; else r = mid - 1;
      add({ at: mid, cut, dir: small ? -1 : 1, line: small ? [5, 6] : [7, 8], say: Z('全都走开！', 'All of you, out!'), m: Z(`${v} ${small ? '太小，他和左边' : '太大，他和右边'}的人一起飞走。中间这个人自己也问过了，所以是 mid ${small ? '+' : '-'} 1，不留他，否则会死循环。`, `${v} is too ${small ? 'small, so he and everyone on the left' : 'large, so he and everyone on the right'} fly away. The middle one was already checked, so it is mid ${small ? '+' : '-'} 1. Keep him and you may loop forever.`) });
    } }
  stage(box, en, { view: '0 8 560 284', aria: Z(`八个小人按号码排队，找 ${G} 号`, `Eight people in sorted order, looking for ${G}`), code: CODE, T,
    svg: `<line x1="10" y1="240" x2="550" y2="240" stroke="var(--faint)"/>${people(A.length)}${A.map((_, i) => `<path class="shoe" transform="translate(${X(i)} 240)" ${SHOE}/><text x="${X(i)}" y="263" text-anchor="middle">${i}</text>`).join('')}<g class="mv g"><g class="fl">${guard(1)}</g></g><text class="lt" y="284" text-anchor="middle"></text><text class="rt" y="284" text-anchor="middle"></text>`,
    draw(s, q, P) {
      const g = q('.g'), SH = g.parentNode.querySelectorAll('.shoe'), on = s.mid >= 0 ? s.mid : s.at ?? -1;
      P.forEach((p, j) => {
        const cut = s.cut.includes(j), out = j < s.l || j > s.r, md = j === s.mid;
        put(p, X(j), 240, 1, man(A[j], md ? C4 : C2, cut ? 'dead' : md ? (s.hit ? 'happy' : 'panic') : 'sleep'), cut ? 'fly' : md ? (s.hit ? 'hop' : 'shake') : '', !out || cut); SH[j].style.display = out ? '' : 'none';
      });
      const gx = on < 0 ? X(3) + 33 : X(on), gy = 138;
      g.style.transform = `translate(${gx}px,${gy}px)`; q('.fl').setAttribute('transform', s.dir === -1 ? 'scale(-1 1)' : ''); anim(q('.arm'), 'arm', s.cut.length && 'cut');
      marks(q, X, s.l, s.r); return [gx, 44];
    } });
}

function tower(box, en, d) {   // 739. 每日温度：叠罗汉，来个更热（更高）的就把塔顶一个个弹飞
  const A = [75, 71, 69, 72, 76], n = A.length, X = i => 40 + i * 70, TX = 480, SC = v => .56 + (v - 69) * .04, Z = (zh, e) => en ? e : zh, T = [];
  const N = d && d.deck === 'lingcha' ? { i: 'today', x: 'temperature', st: 'unresolved', j: 'previous', res: 'days' } : { i: 'i', x: 'x', st: 'st', j: 'j', res: 'res' };
  const CODE = [`for ${N.i}, ${N.x} in enumerate(t):`, `    while ${N.st} and t[${N.st}[-1]] < ${N.x}:`, `        ${N.j} = ${N.st}.pop()`, `        ${N.res}[${N.j}] = ${N.i} - ${N.j}`, `    ${N.st}.append(${N.i})`, `return ${N.res}`];
  { const st = [], res = Array(n).fill(0), done = Array(n).fill(false);
    const add = o => T.push(Object.assign({ i: -1, st: [...st], res: [...res], done: [...done], pop: -1, door: -1, vars: `${N.st}=[${st}]  ${N.res}=[${res}]` }, o));
    const ask = i => ({ can: [...st], ok: [st[st.length - 1]], lab: j => Z(`弹飞 ${A[j]} 度`, `Launch ${A[j]}`), no: j => Z(`${A[j]} 度被压在下面，抽不出来。栈只能从最上面弹，再点一次。`, `${A[j]} is stuck underneath. A stack only pops from the top. Try again.`) });
    add({ say: Z('等个更热的', 'Waiting for warmer'), m: Z('每个人是一天，越热越高。还没等到「更热的一天」的人，先去右边叠罗汉等着。', 'Each person is a day; hotter means taller. Anyone still waiting for a warmer day climbs onto the tower on the right.') });
    for (let i = 0; i < n; i++) {
      const v = A[i]; let popped = 0;
      if (st.length && A[st[st.length - 1]] < v) {
        add({ i, door: i, line: [1], ask: ask(i), say: Z('都给我下来！', 'Get down!'), m: Z(`${v} 度来了，比塔顶的 ${A[st[st.length - 1]]} 度热。点一个小人：先弹飞谁？`, `${v} arrives, warmer than ${A[st[st.length - 1]]} on top. Click someone: who gets launched first?`) });
        while (st.length && A[st[st.length - 1]] < v) {
          const old = [...st], j = st.pop(); res[j] = i - j; done[j] = true; popped++; const top = st[st.length - 1], more = st.length && A[top] < v;
          add({ i, door: i, pop: j, lv: old, line: [2, 3], ask: more ? ask(i) : null, say: Z('走你！', 'Bye!'), m: Z(`${A[j]} 度等到了：${i} - ${j} = ${res[j]} 天，记的是天数，不是温度。`, `${A[j]} got a warmer day: ${i} - ${j} = ${res[j]} day(s). Store the distance, not the temperature. `) + (more ? Z(`塔顶换成 ${A[top]} 度，还是比 ${v} 矮，下一个弹谁？`, `Now ${A[top]} is on top, still shorter than ${v}. Who is next?`) : st.length ? Z(`塔顶的 ${A[top]} 度更热，弹不动，停。`, `${A[top]} on top is warmer, so stop.`) : Z('塔空了，停。', 'The tower is empty, so stop.')) });
        }
      }
      st.push(i);
      add({ i, line: [4], say: popped ? Z('轮到我等了', 'My turn to wait') : Z('我先等着', "I'll wait"), m: Z(`${v} 度爬上塔顶等。塔从下到上越来越矮，这就是「单调递减栈」。`, `${v} climbs on top and waits. From bottom to top people get shorter: a monotonic decreasing stack.`) });
    }
    add({ i: n - 1, line: [5], end: 1, say: Z('没人比我热', 'Nobody beats me'), m: Z(`答案是 [${res.join(', ')}]，没等到的人留 0。每人最多上塔一次、被弹一次，所以是 O(n)。`, `The answer is [${res.join(', ')}]; anyone still waiting keeps 0. Everyone climbs once and is launched at most once, so it is O(n).`) });
  }
  stage(box, en, { view: '0 8 560 284', aria: Z('五个小人代表五天的温度', 'Five people for five daily temperatures'), code: CODE, T,
    svg: `<line x1="10" y1="240" x2="346" y2="240" stroke="var(--faint)"/><line x1="440" y1="240" x2="520" y2="240" stroke="#378ADD" stroke-width="3"/>${people(n)}${A.map((_, i) => `<text class="rs" x="${X(i)}" y="284" text-anchor="middle"></text><text x="${X(i)}" y="263" text-anchor="middle">${i}</text>`).join('')}<text x="${TX}" y="263" text-anchor="middle">${Z('等待的塔（栈）', 'Waiting (stack)')}</text>`,
    draw(s, q, P) {
      const lv = s.pop >= 0 ? s.lv : s.st, Y = {}; let y = 240; lv.forEach(j => { Y[j] = y; y -= 97 * SC(A[j]) });
      let at = [X(2), 138];
      P.forEach((p, j) => {
        const inT = lv.includes(j), pop = j === s.pop, door = j === s.door; let x = X(j), yy = 240, f = 'sleep', k = '';
        if (inT) { x = TX; yy = Y[j]; f = pop ? 'dead' : s.door >= 0 ? 'panic' : 'happy'; k = pop ? 'fly' : s.door >= 0 ? 'shake' : j === s.i ? 'hop' : '' }
        else if (door) { x = 394; f = 'angry'; k = 'hop' }
        if (door || (s.door < 0 && inT && j === s.st[s.st.length - 1])) at = [x, yy - 104 * SC(A[j]) - 6];
        put(p, x, yy, SC(A[j]), man(A[j], inT ? C2 : door ? C1 : C4, f), k, !s.done[j] || pop);
      });
      box.querySelectorAll('.rs').forEach((e, j) => { e.textContent = s.done[j] || s.end ? `${s.res[j]}${Z('天', 'd')}` : s.st.includes(j) ? '?' : ''; e.style.fill = s.done[j] ? 'var(--green)' : '' });
      return at;
    } });
}

function sneeze(box, en, d) {   // 994. 腐烂的橘子：打喷嚏一圈圈传染，肚子上的数字 = 第几分钟中招 = BFS 第几层
  const G = [[2, 1, 1], [1, 1, 0], [0, 1, 1]], m = 3, n = 3, X = j => 90 + j * 128, Y = i => 98 + i * 88, Z = (zh, e) => en ? e : zh, T = [], ling = d && d.deck === 'lingcha', tn = ling ? 'ans' : 't';
  const CODE = ling ? ['while q and fresh:', '    ans += 1', '    tmp = q', '    q = []', '    for x, y in tmp:', '        for i, j in (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1):', '            if 0 <= i < m and 0 <= j < n and grid[i][j] == 1:', '                fresh -= 1', '                grid[i][j] = 2', '                q.append((i, j))', 'return -1 if fresh else ans']
    : ['while q and fresh:', '    t += 1', '    for _ in range(len(q)):', '        i, j = q.popleft()', '        for a, b in ((i+1,j), (i-1,j), (i,j+1), (i,j-1)):', '            if 0 <= a < m and 0 <= b < n and g[a][b] == 1:', '                g[a][b] = 2', '                fresh -= 1', '                q.append((a, b))', 'return -1 if fresh else t'];
  const D = ling ? [[-1, 0], [1, 0], [0, -1], [0, 1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  { const lvl = G.map(r => r.map(v => v === 2 ? 0 : -1)), id = (i, j) => i * n + j, nm = k => `(${k / n | 0},${k % n})`; let q = [], fresh = 0, t = 0;
    G.forEach((r, i) => r.forEach((v, j) => { if (v === 2) q.push(id(i, j)); else if (v === 1) fresh++ }));
    const add = o => T.push(Object.assign({ t, lvl: lvl.flat(), q: [...q], from: [], fresh, vars: `${tn}=${t}  fresh=${fresh}  q=[${q.map(nm)}]` }, o));
    const next = () => { const s = new Set(); q.forEach(k => D.forEach(([a, b]) => { const i = (k / n | 0) + a, j = k % n + b; if (i >= 0 && i < m && j >= 0 && j < n && G[i][j] === 1 && lvl[i][j] < 0) s.add(id(i, j)) })); return [...s] };
    const ask = () => { const ok = next(), can = lvl.flat().map((v, k) => v < 0 && G[k / n | 0][k % n] === 1 ? k : -1).filter(k => k >= 0); return { can, ok, lab: k => Z(`选 ${nm(k)} 的人`, `Pick the person at ${nm(k)}`), no: k => Z(`${nm(k)} 还轮不到：上下左右没有正在打喷嚏的人。再点一次。`, `Not ${nm(k)} yet: nobody next to them is sneezing. Try again.`) } };
    add({ say: Z('阿……阿……', 'Ah... ah...'), m: Z('橘子变成人：绿脸的感冒了，每分钟打一次喷嚏，传给上下左右。问几分钟全军覆没。', 'Oranges are people here. The green one has a cold and sneezes once a minute at everyone up, down, left and right. How many minutes until all are sick?') });
    add({ line: [0], ask: ask(), say: Z('憋不住了', "Can't hold it"), m: Z('点一个小人：下一分钟谁会中招？', 'Click someone: who catches it in the next minute?') });
    while (q.length && fresh) {
      const tmp = q, from = []; q = []; t++;
      for (const k of tmp) for (const [a, b] of D) { const i = (k / n | 0) + a, j = k % n + b; if (i >= 0 && i < m && j >= 0 && j < n && G[i][j] === 1 && lvl[i][j] < 0) { lvl[i][j] = t; fresh--; q.push(id(i, j)); from.push([k, id(i, j)]) } }
      add({ from, line: ling ? [6, 7, 8, 9] : [5, 6, 7, 8], ask: fresh ? ask() : null, say: Z('阿嚏！！', 'ACHOO!!'), m: Z(`第 ${t} 分钟：${q.map(nm).join('、')} 中招。`, `Minute ${t}: ${q.map(nm).join(' and ')} caught it. `) + (fresh ? Z('喷过的人歇了，只有刚中招的接着喷。下一分钟轮到谁？', 'Those who sneezed are done; only the new ones sneeze next. Who is next?') : Z('没有健康的人了，循环停下。', 'Nobody healthy is left, so the loop stops.')) });
    }
    add({ line: [CODE.length - 1], end: 1, say: Z('全员感冒', 'Everyone is sick'), m: Z(`答案是 ${fresh ? -1 : t} 分钟。肚子上的数字就是 BFS 的层数。记住：一次处理完一整圈，时间才加 1。要是有人永远传不到，就返回 -1。`, `The answer is ${fresh ? -1 : t} minutes. The number on each belly is the BFS level. Remember: finish a whole ring, then add 1. If someone can never be reached, return -1.`) });
  }
  stage(box, en, { view: '0 0 560 292', aria: Z('三乘三的格子里站着小人，左上角的人感冒了', 'People on a 3 by 3 grid; the one at the top left has a cold'), code: CODE, T,
    svg: `${G.flat().map((v, k) => `<rect x="${X(k % n) - 60}" y="${Y(k / n | 0) - 76}" width="120" height="82" rx="6" fill="none" stroke="var(--line)" ${v ? '' : 'stroke-dasharray="5 5"'}/>${v ? '' : `<text x="${X(k % n)}" y="${Y(k / n | 0) - 30}" text-anchor="middle">${Z('空', 'empty')}</text>`}`).join('')}<g class="dr"></g>${people(9)}<text class="ck" x="482" y="120" text-anchor="middle" style="font-size:40px;fill:var(--ink)"></text><text x="482" y="146" text-anchor="middle">${Z('分钟', 'minutes')}</text><text class="fr" x="482" y="190" text-anchor="middle"></text>`,
    draw(s, q, P) {
      P.forEach((p, k) => {
        const i = k / n | 0, v = s.lvl[k], hot = s.q.includes(k), nw = s.from.some(e => e[1] === k), src = s.from.some(e => e[0] === k), f = v < 0 ? 'happy' : s.end ? 'dead' : nw ? 'panic' : hot || src ? 'sick' : 'sleep';
        put(p, X(k % n), Y(i), .68, man(v < 0 ? '' : v, v < 0 ? C4 : C3, f, v < 0 ? '' : '#B9DB8C'), nw || (hot && !s.end) ? 'shake' : src ? 'hop' : '', !!G[i][k % n]);
      });
      q('.dr').innerHTML = s.from.map(([a, b]) => { const x1 = X(a % n), y1 = Y(a / n | 0) - 50, x2 = X(b % n), y2 = Y(b / n | 0) - 50; return [-7, 0, 7].map(o => `<line class="drop" x1="${x1 + (x1 === x2 ? o : 0)}" y1="${y1 + (y1 === y2 ? o : 0)}" x2="${x2 + (x1 === x2 ? o * 2 : 0)}" y2="${y2 + (y1 === y2 ? o * 2 : 0)}" stroke="#639922" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 12"/>`).join('') }).join('');
      q('.ck').textContent = s.t; q('.fr').textContent = Z(`健康 ${s.fresh} 人`, `${s.fresh} healthy`);
      return [482, 66];   // 放在时钟上面：格子里放不下，会挡脸
    } });
}
/* ---- 按剧本放（oj/sk/<slug>.json，由 ~/lc-oj/skit/build.py 真跑题解得到）：排队 / 叠罗汉 / 屋子 / 格子 / 树 / 链表 / 图 / 变量小人 ---- */
const GREY = ['#D3D1C7', '#444441'], esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wid = s => [...String(s)].reduce((a, c) => a + (c > '\u2e80' ? 1 : .6), 0), fit = (s, w, m) => Math.min(m, w / Math.max(.6, wid(s)));
const CAP = (h, y) => h ? `<text y="${y}" text-anchor="middle" style="font-size:25px">${h}</text>` : '';
// 全身小人：肚子上写字，字长就举牌子（mw = 牌子最宽多少）
function guy(c, col, f, hat, mw) {
  c = String(c); if (wid(c) <= 1.3) return man(esc(c), col, f) + CAP(hat, -93);
  const w = Math.max(34, Math.min(mw, wid(c) * 17 + 10)), fs = fit(c, w - 6, 17);
  return man('', col, f) + `<rect x="${-w / 2}" y="-56" width="${w}" height="26" rx="5" fill="${col[0]}" stroke="${col[1]}"/><text y="${-43 + fs * .36}" text-anchor="middle" style="font:500 ${fs}px var(--mono);fill:${col[1]}">${esc(c)}</text>` + CAP(hat, -93);
}
// 大头小人：格子、树、图里用，数字写在下巴底下
const noggin = (c, col, f, hat, mw) => { const fs = fit(c, mw, 17); return `<g transform="translate(0 56)"><circle cy="-77" r="19" fill="${f === 'sick' ? '#B9DB8C' : '#FFE3C4'}" stroke="${col[1]}" stroke-width="2.5"/><path d="M-4-95q-3-8 3-10M3-95q4-6 8-5" stroke="#878787" stroke-width="2" stroke-linecap="round" fill="none"/>${FACE[f]}${CAP(hat, -93)}</g>` + (String(c) ? `<rect x="${-Math.max(11, wid(c) * fs / 2 + 4)}" y="0" width="${Math.max(22, wid(c) * fs + 8)}" height="21" rx="6" fill="${col[0]}" stroke="${col[1]}"/><text y="${10.5 + fs * .36}" text-anchor="middle" style="font:500 ${fs}px var(--mono);fill:${col[1]}">${esc(c)}</text>` : '') };

function show(box, en, d, R) {
  const V = R.v.find(v => v.ids.includes(d.id)) || R.v[0], S = V.T, li = en ? 'en' : 'zh', ride = V.host && V.host.ride, L0 = ride ? 12 : 66;
  for (let i = 1; i < S.length; i++) S[i].p = S[i].p.map((p, k) => p || S[i - 1].p[k]);
  const towers = V.P.filter(p => p.k === 'tower').length, W = 560 - towers * 112, G = []; let y = 6, base = 0, tx = W;
  V.P.forEach((p, i) => {
    const N = S.map(s => s.p[i]), n = Math.max(1, ...N.map(x => x.v.length)), sub = N.some(x => x.s && x.s.some(z => z)), at = N.some(x => x.at && x.at.length), g = { p, i, base, sub, at }, top = ride && !i ? 62 : 0;
    const lab = p.label ? p.label[en ? 1 : 0] || '' : p.n; g.lab = p.label ? lab : p.k === 'cast' ? '' : p.n; g.x0 = i ? 12 : L0; const w = W - g.x0 - 8;
    if (p.k === 'room' || p.k === 'queue') {   // 按「内容 + 第几个相同的」认人，换位置会自己走过去
      const id = {}; g.slot = N.map(x => { const c = {}; return x.v.map(v => { const k = v + '#' + (c[v] = (c[v] || 0) + 1); return id[k] ??= Object.keys(id).length }) }); g.n = Object.keys(id).length || 1;
    } else { g.n = n; g.slot = N.map(x => x.v.map((_, j) => j)) }
    if (['row', 'room', 'queue', 'link', 'cast'].includes(p.k)) {
      const m = Math.max(n, p.k === 'link' ? 3 : 4), pw = Math.min(p.k === 'link' ? 104 : 84, w / m), s = Math.min(V.P.length > 2 ? .72 : .9, pw / 50); g.pw = pw; g.s = s; g.y = y + 40 + top + 106 * s; g.mw = (pw - 4) / s;
      g.pos = j => [g.x0 + pw * (j + .5), g.y, s]; g.idx = p.k === 'row' && !p.noidx; y = g.y + 8 + (g.idx || p.k === 'cast' ? 18 : 0) + (sub ? 19 : 0) + (at ? 18 * (g.al = Math.max(1, ...N.flatMap(x => { const c = {}; (x.at || []).forEach(([m, j]) => (c[j] = c[j] || []).push(m)); return Object.values(c).map(a => a.length > 1 && fit(a.join('='), pw - 2, 14) < 10 ? a.length : 1) }))) : 0) + 6; g.y1 = y - 8;
    } else if (p.k === 'tower') { const s = Math.min(.72, 250 / (97 * n + 20)); g.s = s; g.mw = 104 / s; g.x = tx + 56; tx += 112; g.pos = j => [g.x, g.y - j * 86 * s, s] }
    else if (p.k === 'grid') {
      const r = Math.max(1, ...N.map(x => x.r || 0)), c = Math.max(1, ...N.map(x => x.c || 0)), cs = Math.min(66, w / c, Math.max(34, 330 / r)); g.cs = cs; g.r = r; g.c = c; g.y = y + 36 + top; g.s = cs / 74; g.mw = 66; g.x0 += Math.max(0, (w - c * cs) / 2);
      g.pos = (j, x) => [g.x0 + cs * (j % x.c + .5), g.y + cs * ((j / x.c | 0) + .62), g.s]; y = g.y + r * cs + 10;
    } else if (p.k === 'tree') {
      const memo = new Map(), lay = x => { const key = JSON.stringify([x.k, x.v.length]); if (memo.has(key)) return memo.get(key); const P = [], ch = new Set(x.k.flat()), seen = new Set(); let c = 0, dm = 0;
        const go = (v, dp) => { if (v < 0 || seen.has(v)) return; seen.add(v); dm = Math.max(dm, dp); const k = x.k[v] || [], h = Math.ceil(k.length / 2); k.slice(0, h).forEach(z => go(z, dp + 1)); P[v] = [c++, dp]; k.slice(h).forEach(z => go(z, dp + 1)) };
        x.v.forEach((_, v) => { if (!ch.has(v)) go(v, 0) }); x.v.forEach((_, v) => go(v, 0)); const o = { P, c, dm }; memo.set(key, o); return o };
      const c = Math.max(...N.map(x => lay(x).c), 1), dm = Math.max(...N.map(x => lay(x).dm)), pw = Math.min(64, w / c), s = Math.min(.95, pw / 40), rh = Math.min(84, Math.max(62, 330 / (dm + 1))) + (sub ? 10 : 0); g.s = Math.max(.5, s); g.mw = 46; g.y = y + 58 + top; g.x0 += (w - pw * c) / 2;
      g.pos = (j, x) => { const [a, b] = lay(x).P[j] || [0, 0]; return [g.x0 + pw * (a + .5), g.y + 22 + b * rh, g.s] }; y = g.y + (dm + 1) * rh + 10;
    } else if (p.k === 'graph') {
      const x0 = N.find(x => x.v.length === n) || N[0], P = []; g.mw = 60;
      if (p.tree) { const adj = x0.v.map(() => []); N.forEach(x => (x.e || []).forEach(([a, b]) => { adj[a].push(b); adj[b].push(a) })); const seen = new Set(); let c = 0, dm = 0; const go = (v, dp) => { seen.add(v); dm = Math.max(dm, dp); const k = adj[v].filter(z => !seen.has(z)), u = [...new Set(k)]; const h = Math.ceil(u.length / 2); u.slice(0, h).forEach(z => seen.has(z) || go(z, dp + 1)); P[v] = [c++, dp]; u.slice(h).forEach(z => seen.has(z) || go(z, dp + 1)) }; x0.v.forEach((_, v) => seen.has(v) || go(v, 0));
        const pw = Math.min(76, w / Math.max(1, c)), rh = Math.min(92, Math.max(70, 330 / (dm + 1))) + (sub ? 10 : 0); g.s = Math.min(.9, Math.max(.5, pw / 44)); g.y = y + 58 + top; const x1 = g.x0 + (w - pw * c) / 2; g.pos = j => [x1 + pw * (P[j][0] + .5), g.y + 22 + P[j][1] * rh, g.s]; y = g.y + (dm + 1) * rh + 10 }
      else { const r = Math.min(150, 60 + n * 9), rx = Math.min(w / 2 - 34, r * 1.45); g.s = n > 9 ? .7 : .9; g.y = y + 66 + top; g.pos = j => [g.x0 + w / 2 + rx * Math.sin(j / n * 2 * Math.PI), g.y + r - r * Math.cos(j / n * 2 * Math.PI) + 8, g.s]; y = g.y + 2 * r + (sub ? 64 : 46) }
    }
    base += g.n; G.push(g);
  });
  const ask = S.some(s => s.q), qn = Math.max(0, ...S.map(s => s.q ? s.q.length : 0)), qb = base; let qy = 0;
  let H = y; if (towers) { const tw = G.filter(g => g.p.k === 'tower'); H = Math.max(H, ...tw.map(g => (g.n - 1) * 86 * g.s + 112 * g.s + 86)); tw.forEach(g => g.y = H - 40) }
  if (ask) { qy = H + 104; H = qy + 12 }
  const big = g => ['grid', 'tree', 'graph'].includes(g.p.k), hy = G[0].p.k === 'tower' ? G[0].y : Math.min(big(G[0]) ? G[0].y + 80 : G[0].y, H - 24);
  const T = S.map((s, n) => {
    const o = { line: s.l, say: s[li][0], m: s[li][1], vars: s.v, n };
    if (s.a) { const g = s.a.p < 0 ? null : G[s.a.p], b = j => g ? g.base + g.slot[n][j] : qb + j, back = {}; s.a.c.forEach(j => back[b(j)] = j); o.ask = { can: s.a.c.map(b), ok: s.a.k.map(b), no: j => (s.a.n[back[j]] || ['', ''])[en ? 1 : 0].replace(/。?$/, en ? '' : '。') + (en ? ' Try again.' : '再点一次。'), lab: j => g ? (en ? 'Pick ' : '选 ') + s.p[s.a.p].v[back[j]] : s.q[back[j]][en ? 1 : 0] } }
    return o;
  });
  let last = null;
  stage(box, en, { view: `0 0 560 ${Math.ceil(H)}`, aria: en ? 'Stick figures act out the algorithm' : '小人演这道题的算法', code: V.code, T, esc: 1,
    svg: `<g class="bg"></g><g class="ed"></g>${people(qb + qn)}<g class="mv host"><g class="in"></g></g><g class="fg"></g>`,
    draw(o, q, P) {
      const n = o.n, s = S[n], b = n && last !== n ? S[n - 1] : null, bg = [], ed = [], fg = []; let head = null; const used = new Set(), can = new Set(o.ask ? o.ask.can : []); last = n;
      G.forEach((g, i) => {
        const p = g.p, x = s.p[i], px = b && b.p[i], ov = {}; (s.o || []).forEach(([a, j, m, k]) => { if (a === i) ov[j] = [m, k] }); const at = {}; (x.at || []).forEach(([m, j]) => (at[j] = at[j] || []).push(m)); const pat = {}; px && (px.at || []).forEach(([m, j]) => (pat[j] = pat[j] || []).push(m));
        const head1 = big(g), mk = new Set(x.m || []), gn = new Set(x.g || []), dd = new Set(x.d || []), pg = new Set(px && px.g || []);
        if (g.lab) bg.push(p.k === 'tower' ? g.lab.split(/(?=（)| (?=\()/).slice(0, 2).map((t, u) => `<text x="${g.x}" y="${g.y + 18 + u * 14}" text-anchor="middle" style="font-size:${fit(t, 108, 14)}px">${esc(t)}</text>`).join('') : ride && !i ? [W - 10 - wid(g.lab) * 14, 18, g.lab] : [i ? 12 : L0, g.y - (p.k === 'grid' ? 22 : head1 ? 40 : 106 * g.s + 22), g.lab]);
        if (p.k === 'room' || p.k === 'queue') bg.push(`<rect x="${g.x0 - 4}" y="${g.y - 106 * g.s - 16}" width="${W - g.x0}" height="${106 * g.s + 22 + (g.sub ? 19 : 0)}" rx="8" fill="var(--blue-bg)" stroke="#378ADD" stroke-width="1.5" stroke-dasharray="6 4"/>`, x.v.length ? '' : `<text x="${g.x0 + (W - g.x0) / 2}" y="${g.y - 40 * g.s}" text-anchor="middle">${en ? '(empty)' : '（空）'}</text>`);
        else if (p.k === 'tower') bg.push(`<line x1="${g.x - 48}" x2="${g.x + 48}" y1="${g.y}" y2="${g.y}" stroke="#378ADD" stroke-width="3"/>`);
        else if (!head1) bg.push(`<line x1="${g.x0}" x2="${W - 8}" y1="${g.y}" y2="${g.y}" stroke="var(--faint)"/>`);
        if (x.w) { const [a, c] = x.w, X = g.pos(a)[0] - g.pw / 2 + 1; bg.push(`<rect x="${X}" y="${g.y - 106 * g.s - 14}" width="${(c - a + 1) * g.pw - 2}" height="${106 * g.s + 18}" rx="8" fill="var(--blue-bg)" stroke="#378ADD" stroke-width="2" stroke-dasharray="6 4"/>`) }
        if (p.k === 'grid') x.v.forEach((v, j) => { if (v === '\0') return; const X = g.x0 + g.cs * (j % x.c), Y = g.y + g.cs * (j / x.c | 0), wall = (p.wall || []).includes(v); bg.push(`<rect x="${X + 1}" y="${Y + 1}" width="${g.cs - 2}" height="${g.cs - 2}" rx="5" fill="${wall ? 'var(--faint)' : mk.has(j) ? 'var(--blue-bg)' : 'none'}" stroke="var(--line)" ${at[j] ? 'style="stroke:#E24B4A;stroke-width:2.5"' : ''}/>`) });
        const seg = (a, c, t, arrow, bend, dash) => { let [x1, y1] = g.pos(a, x), [x2, y2] = g.pos(c, x); if (big(g)) { y1 -= 2; y2 -= 2 } const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, r = 27 * g.s; const ax = x1 + dx / L * r, ay = y1 + dy / L * r, bx = x2 - dx / L * r, by = y2 - dy / L * r; ed.push(`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#878787" stroke-width="2.5"/>`); if (arrow) { const u = Math.atan2(dy, dx); ed.push(`<path d="M${bx} ${by}L${bx - 10 * Math.cos(u - .45)} ${by - 10 * Math.sin(u - .45)}M${bx} ${by}L${bx - 10 * Math.cos(u + .45)} ${by - 10 * Math.sin(u + .45)}" stroke="#878787" stroke-width="2.5" stroke-linecap="round"/>`) } if (t !== undefined) fg.push(`<text x="${(ax + bx) / 2}" y="${(ay + by) / 2 + 4}" text-anchor="middle" style="font-size:14px;fill:var(--ink);paint-order:stroke;stroke:var(--panel);stroke-width:5px">${esc(t)}</text>`) };
        if (p.k === 'tree') x.k.forEach((k, a) => { if (!gn.has(a)) k.forEach(c => { if (c >= 0 && !gn.has(c)) seg(a, c) }) });
        if (p.k === 'graph') { const dn = new Set(); (x.e || []).forEach(([a, c, t]) => { const key = p.dir ? a + '>' + c : Math.min(a, c) + '-' + Math.max(a, c); if (dn.has(key) || gn.has(a) || gn.has(c)) return; dn.add(key); seg(a, c, t, p.dir) }) }
        if (p.k === 'link') { const arc = (a, c, col, up) => { const [x1] = g.pos(a), [x2] = g.pos(c), Y = g.y - 46 * g.s, r = 17 * g.s, w = Math.abs(a - c); if (a === c) return; const dirn = x2 > x1 ? 1 : -1, X1 = x1 + dirn * r, X2 = x2 - dirn * (r + 3); let my = Y; if (w > 1 || dirn < 0) my = Y + (up ? -1 : 1) * Math.min(58, 26 + w * 12) * g.s; const u = w > 1 || dirn < 0 ? Math.atan2(Y - my, (X2 - X1) / 2) : 0; (up ? ed : fg).push(`<path d="M${X1} ${Y}Q${(X1 + X2) / 2} ${my} ${X2} ${Y}M${X2 - 9 * Math.cos(u - .5)} ${Y - 9 * Math.sin(u - .5)}L${X2} ${Y}L${X2 - 9 * Math.cos(u + .5)} ${Y - 9 * Math.sin(u + .5)}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`) }; x.x.forEach((c, a) => { if (c >= 0 && !gn.has(a) && !gn.has(c)) arc(a, c, '#378ADD') }); (x.y || []).forEach((c, a) => { if (c >= 0) arc(a, c, '#D85A30', 1) }) }
        const slot = g.slot[n], ps = b ? g.slot[n - 1] : [], done = new Set();
        const one = (sl, j, X, gone) => {
          const v = X.v[j], e = P[g.base + sl]; done.add(sl); let [xx, yy, sc] = g.pos(j, X), f = 'sleep', k = '', col = C2, was = ps.indexOf(sl), chg = b && !gone && (was < 0 || px.v[was] !== v), cn = can.has(g.base + sl), spk = s.w && s.w[0] === i && s.w[1] === j;
          if (['room', 'queue', 'tower', 'cast', 'link'].includes(p.k)) f = 'happy';
          if (x.w && j >= x.w[0] && j <= x.w[1]) { f = 'happy'; col = C1 }
          if (mk.has(j)) { f = 'happy'; col = C3 }
          if (at[j]) { col = C4; f = 'happy'; if (b && at[j].some(m => !(pat[j] || []).includes(m))) k = 'hop' }
          if (chg) { k = 'hop'; f = 'happy' } if (dd.has(j)) { f = 'dead'; col = GREY; k = '' } if (cn) { f = 'panic'; k = 'shake' } if (spk) { k = k || 'hop'; if (f === 'sleep') f = 'happy' }
          if (gone) { f = 'dead'; k = 'fly' } if (ov[j] && !gone) { f = FACE[ov[j][0]] ? ov[j][0] : f; k = ov[j][1] || k }
          const blank = p.k === 'grid' && (v === '\0' || v === '' && !X.s || (p.wall || []).includes(v) || (p.empty || []).includes(v) && !at[j] && !mk.has(j)), hidden = gn.has(j) && !gone;
          put(e, xx, yy, sc, (head1 ? noggin : guy)(v, col, f, p.hat || '', g.mw), k, !blank && !hidden); used.add(g.base + sl); if (spk) head = [xx, yy - (head1 ? 52 : 104) * sc - (p.hat ? 14 * sc : 4)];
          if (hidden || gone) return; const sv = X.s && X.s[j]; let ty = g.y + 8;
          if (head1) { if (sv && !blank) fg.push(p.k === 'grid' ? `<text x="${xx}" y="${yy + 35 * sc}" text-anchor="middle" style="font-size:11px">${esc(sv)}</text>` : `<text x="${xx}" y="${yy + 38 * sc}" text-anchor="middle" style="font-size:13px;fill:#378ADD">${esc(sv)}</text>`); if (at[j] && p.k !== 'grid') { const R = xx + 23 * sc + wid(at[j].join('=')) * 13 > W - 4; fg.push(`<text x="${xx + (R ? -23 : 23) * sc}" y="${yy - 28 * sc}" ${R ? 'text-anchor="end"' : ''} style="font-size:13px;fill:#E24B4A;paint-order:stroke;stroke:var(--panel);stroke-width:4px">${esc(at[j].join('='))}</text>`) } }
          else if (p.k !== 'tower') { const pw = g.pw - 2, tx = (t, y, c) => fg.push(`<text x="${xx}" y="${y}" text-anchor="middle" style="font-size:${fit(t, pw, 14)}px${c ? ';fill:' + c : ''}">${esc(t)}</text>`); if (g.idx) { ty += 12; tx(j, ty); ty += 6 } if (p.k === 'cast') { ty += 12; tx(X.n[j], ty, 'var(--ink)'); ty += 6 } if (g.sub) { ty += 13; if (sv) tx(sv, ty, '#378ADD'); ty += 6 } if (at[j]) (g.al > 1 ? at[j] : [at[j].join('=')]).forEach((t, u) => tx(t, ty + 12 + u * 16, '#E24B4A')) }
          else if (sv) fg.push(`<text x="${xx + 22}" y="${yy - 60 * sc}" style="font-size:12px;fill:#378ADD">${esc(sv)}</text>`);
        };
        slot.forEach((sl, j) => { if (gn.has(j) && b && !pg.has(j) && ps.includes(sl) && p.k !== 'grid') one(sl, j, x, 1); else one(sl, j, x, 0) });
        ps.forEach((sl, j) => { if (!done.has(sl) && !(px.g || []).includes(j)) one(sl, j, px, 1) });
      });
      if (s.q) s.q.forEach((z, j) => { const w = (560 - 20) / s.q.length; put(P[qb + j], 10 + w * (j + .5), qy, .85, guy(z[en ? 1 : 0], [C1, C3, C4, C2][j % 4], 'panic', '', w / .85 - 8), 'shake', 1); used.add(qb + j) });
      P.forEach((e, j) => { if (!used.has(j)) e.style.display = 'none' });
      const h = q('.host'); let hx = 36, yy = hy, hs = Math.min(.8, G[0].s && !big(G[0]) ? Math.max(.62, G[0].s) : .75);
      if (ride && s.r && !(s.p[s.r[0]].g || []).includes(s.r[1])) { const g = G[s.r[0]], [a, c, z] = g.pos(s.r[1], s.p[s.r[0]]); hx = a; yy = c - (big(g) ? 42 : 98) * z; hs = .5 } else if (ride) { hx = 30; yy = G[0].y - (big(G[0]) ? 0 : 100 * G[0].s); hs = .5 }
      put(h, hx, yy, hs, guy('', ['#3C3489', '#26215C'], !s.w && s.a ? 'angry' : 'happy', V.host ? V.host.hat : '🎤', 40), s.w ? '' : 'hop', 1);
      if (!head) head = [hx, yy - 112 * hs - 4]; head[1] = Math.max(33, head[1]);
      const bw = Math.min(540, wid(o.say) * 17 + 26), bx = Math.max(4, Math.min(556 - bw, head[0] - bw / 2));   // 面板名字躲开气泡
      q('.bg').innerHTML = bg.map(t => { if (typeof t === 'string') return t; const [x, y, l] = t, lw = wid(l) * 14 + 6, hit = y > head[1] - 32 && y - 14 < head[1] + 2 && x < bx + bw && x + lw > bx, rt = W - 10; return hit && rt - lw < bx + bw && rt > bx ? '' : `<text x="${hit ? rt : x}" y="${y}" ${hit ? 'text-anchor="end"' : ''} style="font-size:14px">${esc(l)}</text>` }).join(''); q('.ed').innerHTML = ed.join(''); q('.fg').innerHTML = fg.join('');
      return head;
    } });
}
async function play(box, slug, en, d) { const r = await fetch('oj/sk/' + slug + '.json'); if (!r.ok) throw Error(r.status); show(box, en, d, await r.json()) }
const SKITS = { 'longest-substring-without-repeating-characters': bouncer, 'binary-search': slasher, 'daily-temperatures': tower, 'rotting-oranges': sneeze };
// 其余的题都按 oj/sk/ 里的剧本放：oj.html 的 SKIT_SLUGS 就是登记表（~/lc-oj/skit/batch.py 验收过才写进去）
if (typeof SKIT_SLUGS !== 'undefined') for (const s of SKIT_SLUGS) SKITS[s] ??= (box, en, d) => play(box, s, en, d);
window.SKIT = { open(box, slug, en, d) { if (!document.getElementById('skit-css')) { const s = document.createElement('style'); s.id = 'skit-css'; s.textContent = CSS; document.head.append(s) } return SKITS[slug](box, en, d) } };
})();
