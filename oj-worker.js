// 刷题站的判题 worker：浏览器里用 Pyodide 跑 Python（代码不上传）。
// 主线程超时会直接 terminate 这个 worker（防死循环），再新建一个。
importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.5/full/pyodide.js');
let CUR_ID = 0;
const ready = (async () => {
  const py = await loadPyodide();
  try { await py.loadPackage('sortedcontainers') } catch (e) { /* 没有也能跑大部分题 */ }
  const src = await (await fetch('oj/judge.py', { cache: 'no-cache' })).text();
  py.runPython(src);
  // 每个用例开跑前，判题器会调 builtins._oj_progress(i, input)：转发给主线程，超时被掐时能显示「最后执行的输入」
  self.ojProgress = (i, input) => postMessage({ type: 'progress', id: CUR_ID, i, input: String(input).slice(0, 4000) });
  py.runPython(`import builtins, js\nbuiltins._oj_progress = lambda i, s: js.ojProgress(i, s)`);
  // 「直接运行」：像脚本一样执行整段代码，收 print 输出和报错（力扣环境同款的预先 import / ListNode / TreeNode）
  py.runPython(`
import io, sys, contextlib, traceback
def run_raw(src):
    g = _base(); out = io.StringIO(); err = None
    old = sys.getrecursionlimit(); sys.setrecursionlimit(4000)
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(src, '<code>', 'exec'), g)
    except SyntaxError as e:
        err = f'SyntaxError: {e.msg} (line {e.lineno})'
    except Exception as e:
        tb = traceback.extract_tb(e.__traceback__)
        where = next((f' (line {f.lineno})' for f in reversed(tb) if f.filename == '<code>'), '')
        err = f'{type(e).__name__}: {e}{where}'
    finally:
        sys.setrecursionlimit(old)
    s = out.getvalue()
    return {'stdout': s[:20000] + ('\\n... (output truncated)' if len(s) > 20000 else ''), 'error': err}
`);
  return py;
})();
ready.then(() => postMessage({ type: 'ready' }), e => postMessage({ type: 'fail', error: String(e) }));
onmessage = async e => {
  const { id, fn, args } = e.data;
  try {
    const py = await ready;
    CUR_ID = id;   // 放在 await 之后：排队的消息不会互相覆盖
    py.globals.set('ARGS_JSON', JSON.stringify(args));
    const call = fn === 'mock' ? 'run_mock' : fn === 'raw' ? 'run_raw' : 'run_spec';
    const out = py.runPython(`import json\njson.dumps(${call}(*json.loads(ARGS_JSON)), ensure_ascii=False)`);
    postMessage({ type: 'result', id, result: JSON.parse(out) });
  } catch (err) {
    postMessage({ type: 'result', id, result: { compile: '判题环境出错：' + String(err).slice(-400), results: [] } });
  }
};
