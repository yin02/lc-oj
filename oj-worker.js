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
// 第三方库「用到才装」：代码里 import 了才下载（第一次约 2–5 秒，之后同一个页面里不用再装）。
// - Pyodide 自带的（requests、numpy、pandas、pydantic、pytz、dateutil…）：loadPackagesFromImports
// - 不自带的纯 Python 包（stripe、httpx…）：micropip 从 PyPI 装
// - 要联网的（requests / stripe / urllib…）：加 pyodide-http 补丁，请求走浏览器（受跨域限制；Stripe API 允许跨域）
const PIP = { stripe: 'stripe', httpx: 'httpx', yaml: 'pyyaml', dotenv: 'python-dotenv', tabulate: 'tabulate' };
const NET = /^(requests|stripe|httpx|urllib3?|http)$/;
const done = new Set(); let netOn = false;
async function ensurePkgs(py, id, code) {
  if (!code) return;
  // 用 Pyodide 自己的解析找 import（能处理 import a, b / 缩进里的 import）；代码有语法错时退回正则
  let mods;
  try { mods = py.runPython(`from pyodide.code import find_imports\nimport json\njson.dumps(sorted({m.split('.')[0] for m in find_imports(${JSON.stringify(code)})}))`); mods = JSON.parse(mods) }
  catch (err) { mods = [...new Set([...code.matchAll(/^[ \t]*(?:import|from)[ \t]+([\w., \t]+)/gm)].flatMap(m => m[1].split(',').map(x => x.trim().split(/[.\s]/)[0])).filter(Boolean))] }
  const fresh = mods.filter(m => !done.has(m));
  if (!fresh.length) return;
  const pip = fresh.filter(m => PIP[m]).map(m => PIP[m]), net = !netOn && mods.some(m => NET.test(m));
  let bundled = false;
  try { bundled = py.runPython(`from pyodide.code import find_imports\nimport sys\nany(m not in sys.modules for m in find_imports(${JSON.stringify(code)}))`) } catch (err) { }
  if (!pip.length && !net && !bundled) { fresh.forEach(m => done.add(m)); return }
  postMessage({ type: 'installing', id });
  try {
    await py.loadPackagesFromImports(code);
    if (pip.length) { await py.loadPackage(['micropip', 'ssl']); await py.pyimport('micropip').install(pip) }
    if (net || pip.length) { await py.loadPackage(['ssl', 'pyodide-http', 'requests']); py.runPython('import pyodide_http\npyodide_http.patch_all()'); netOn = true }
  } catch (err) { /* 装不上（没网 / 包不存在）：照常跑，import 那行会报 ModuleNotFoundError */ }
  fresh.forEach(m => done.add(m));
  postMessage({ type: 'installed', id });
}
onmessage = async e => {
  const { id, fn, args } = e.data;
  try {
    const py = await ready;
    CUR_ID = id;   // 放在 await 之后：排队的消息不会互相覆盖
    await ensurePkgs(py, id, fn === 'mock' ? args[1] + '\n' + args[2] : fn === 'mockc' ? args[1] + '\n' + args[3] : fn === 'anim' ? args[1] : args[0]);
    if (fn === 'anim' && !self.animOn) { py.runPython(await (await fetch('oj/anim.py', { cache: 'no-cache' })).text()); self.animOn = true }   // 题解动画：用到才载入
    py.globals.set('ARGS_JSON', JSON.stringify(args));
    const call = fn === 'mock' ? 'run_mock' : fn === 'mockc' ? 'run_mock_custom' : fn === 'raw' ? 'run_raw' : fn === 'anim' ? 'run_anim' : 'run_spec';
    const out = py.runPython(`import json\njson.dumps(${call}(*json.loads(ARGS_JSON)), ensure_ascii=False)`);
    postMessage({ type: 'result', id, result: JSON.parse(out) });
  } catch (err) {
    postMessage({ type: 'result', id, result: { compile: '判题环境出错：' + String(err).slice(-400), results: [] } });
  }
};
