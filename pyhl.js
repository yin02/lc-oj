/* 12-14 用户要求「我要高亮的」：Python 语法高亮。整段源码一次切 token（三引号字符串可跨行），再按行拆，
   这样逐行渲染的代码框和完整代码共用同一套。返回每行一段 HTML。🔴 所在行整行加红底。 */
function pyHL(src) {
  const KW = 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case';
  const BI = 'abs all any bool dict enumerate filter float frozenset getattr hasattr heapq int isinstance len list map max min next object print range repr reversed round self set sorted str sum super tuple type zip deque defaultdict Counter bisect_left bisect_right heappush heappop heapify heappushpop heapreplace cls';
  const kw = new Set(KW.split(' ')), bi = new Set(BI.split(' '));
  const re = /(#[^\n]*)|([rRbBuUfF]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(@[\w.]+)|\b(\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\b|([A-Za-z_]\w*)/g;
  const out = []; let last = 0, m, prevWord = '';
  const push = (cls, t) => out.push([cls, t]);
  while ((m = re.exec(src))) {
    if (m.index > last) push('', src.slice(last, m.index));
    if (m[1]) push('cm', m[1]);
    else if (m[2]) push('st', m[2]);
    else if (m[3]) push('dc', m[3]);
    else if (m[4]) push('nu', m[4]);
    else {
      const w = m[5];
      if (prevWord === 'def' || prevWord === 'class') push('fn', w);
      else if (kw.has(w)) push('kw', w);
      else if (bi.has(w)) push('bi', w);
      else if (src[re.lastIndex] === '(') push('ca', w);
      else push('', w);
      prevWord = w;
      last = re.lastIndex; continue;
    }
    prevWord = '';
    last = re.lastIndex;
  }
  if (last < src.length) push('', src.slice(last));
  const e = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lines = [''];
  for (const [cls, t] of out) {
    t.split('\n').forEach((piece, i) => {
      if (i > 0) lines.push('');
      if (piece) lines[lines.length - 1] += cls ? '<span class="' + cls + '">' + e(piece) + '</span>' : e(piece);
    });
  }
  return lines;
}
