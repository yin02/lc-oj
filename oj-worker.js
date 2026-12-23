// 刷题站的判题 worker：浏览器里用 Pyodide 跑 Python（代码不上传）。
// 主线程超时会直接 terminate 这个 worker（防死循环），再新建一个。
importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.5/full/pyodide.js');
const ready = (async () => {
  const py = await loadPyodide();
  try { await py.loadPackage('sortedcontainers') } catch (e) { /* 没有也能跑大部分题 */ }
  const src = await (await fetch('oj/judge.py', { cache: 'no-cache' })).text();
  py.runPython(src);
  return py;
})();
ready.then(() => postMessage({ type: 'ready' }), e => postMessage({ type: 'fail', error: String(e) }));
onmessage = async e => {
  const { id, fn, args } = e.data;
  try {
    const py = await ready;
    py.globals.set('ARGS_JSON', JSON.stringify(args));
    const call = fn === 'mock' ? 'run_mock' : 'run_spec';
    const out = py.runPython(`import json\njson.dumps(${call}(*json.loads(ARGS_JSON)), ensure_ascii=False)`);
    postMessage({ type: 'result', id, result: JSON.parse(out) });
  } catch (err) {
    postMessage({ type: 'result', id, result: { compile: '判题环境出错：' + String(err).slice(-400), results: [] } });
  }
};
