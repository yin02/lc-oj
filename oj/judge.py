PRELUDE = "\nfrom typing import *\nimport collections, heapq, bisect, math, random, itertools, functools, string, operator\nfrom collections import *\nfrom heapq import *\nfrom bisect import *\nfrom functools import *\nfrom itertools import *\nfrom math import inf, isqrt, gcd, lcm, comb, perm, factorial, sqrt, log2, log10, ceil, floor, prod\nfrom string import ascii_lowercase, ascii_uppercase, ascii_letters, digits\n# 12-06：力扣是 3.14，这台机器是 3.11；3.14 才公开的大根堆函数在这里补上（别加 from math import *：会把三参数 pow 换掉）\nif not hasattr(heapq, 'heapify_max'):\n    heapify_max = heapq._heapify_max\n    def heappop_max(h): return heapq._heappop_max(h)\n    def heapreplace_max(h, x): return heapq._heapreplace_max(h, x)\n    def heappush_max(h, x):\n        h.append(x); heapq._siftdown_max(h, 0, len(h) - 1)\n    def heappushpop_max(h, x):\n        if h and h[0] > x: return heapq._heapreplace_max(h, x)\n        return x\nclass ListNode:\n    def __init__(self, val=0, next=None):\n        self.val = val; self.next = next\nclass TreeNode:\n    def __init__(self, val=0, left=None, right=None):\n        self.val = val; self.left = left; self.right = right\nclass Node:\n    def __init__(self, val=0, left=None, right=None, next=None, children=None, neighbors=None, random=None, parent=None):\n        self.val = val; self.left = left; self.right = right; self.next = next\n        self.children = children if children is not None else []\n        self.neighbors = neighbors if neighbors is not None else []\n        self.random = random; self.parent = parent\ndef build_list(vals):\n    d = ListNode(); c = d\n    for v in vals: c.next = ListNode(v); c = c.next\n    return d.next\ndef list_vals(h):\n    out = []; seen = set()\n    while h and id(h) not in seen: seen.add(id(h)); out.append(h.val); h = h.next\n    return out\ndef build_tree(vals, cls=None):\n    cls = cls or TreeNode\n    if not vals or vals[0] is None: return None\n    it = iter(vals); root = cls(next(it)); q = deque([root])\n    while q:\n        n = q.popleft()\n        try: v = next(it)\n        except StopIteration: break\n        if v is not None: n.left = cls(v); q.append(n.left)\n        try: v = next(it)\n        except StopIteration: break\n        if v is not None: n.right = cls(v); q.append(n.right)\n    return root\ndef tree_vals(root):\n    if not root: return []\n    out, q = [], deque([root])\n    while q:\n        n = q.popleft()\n        if n is None: out.append(None); continue\n        out.append(n.val); q.append(n.left); q.append(n.right)\n    while out and out[-1] is None: out.pop()\n    return out\ndef find_node(root, val):\n    q = deque([root])\n    while q:\n        n = q.popleft()\n        if n is None: continue\n        if n.val == val: return n\n        q.append(n.left); q.append(n.right)\n"
_mock_ns = {'__name__': 'judge_mock'}
exec('"""判题：把用户写的代码当成模块，重放录下来的调用，逐个比对输出。\n本机（CPython，验收用）和浏览器（Pyodide，网站上用）跑的是同一份代码。"""\nimport copy, base64, math, pickle, sys, time, types, traceback\n\ndef same(a, b):\n    if isinstance(a, float) or isinstance(b, float):\n        try: return math.isclose(float(a), float(b), rel_tol=1e-6, abs_tol=1e-9)\n        except Exception: return False\n    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):     # list / tuple 都算对\n        return len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))\n    if isinstance(a, dict) and isinstance(b, dict):\n        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)\n    return a == b\n\ndef short(x, n=300):\n    s = repr(x)\n    return s if len(s) <= n else s[:n] + \' …（共 %d 字）\' % len(s)\n\ndef _show(x):\n    return short(x[1], 2000) if x[0] == \'ok\' else \'抛 %s\' % x[1]\n\ndef load_user(modname, provided_src, user_src):\n    m = types.ModuleType(modname); m.__dict__[\'__name__\'] = modname\n    sys.modules[modname] = m                       # pickle 里的 FS 这类「给定的类」按模块名找\n    exec(compile(provided_src or \'\', \'<给定的接口>\', \'exec\'), m.__dict__)\n    exec(compile(user_src, \'<你的代码>\', \'exec\'), m.__dict__)\n    return m\n\ndef run(modname, provided_src, user_src, main, is_class, cases_b64, budget=8.0, checker_src=\'\'):\n    # checker_src：答案不唯一的题（比如任意一个合法拓扑序都算对）用它判，定义\n    #   check(args, kw, got, exp) -> None 表示对，否则返回一句中文原因；类题定义 check_op(name, args, kw, got, exp)\n    out = {\'compile\': None, \'results\': []}\n    CK = {}\n    if checker_src: exec(compile(checker_src, \'checker\', \'exec\'), CK)\n    try:\n        m = load_user(modname, provided_src, user_src)\n    except Exception as e:\n        out[\'compile\'] = \'\'.join(traceback.format_exception_only(type(e), e)).strip(); return out\n    if not hasattr(m, main):\n        out[\'compile\'] = \'没找到 %s %s：名字要和题目给的签名一样\' % (\'类\' if is_class else \'函数\', main); return out\n    target = getattr(m, main)\n    cases = pickle.loads(base64.b64decode(cases_b64))\n    post = getattr(m, \'__post_check__\', None)   # 给定接口里可带额外检查（比如 g47 要求并发）\n    dec = getattr(m, \'__decode_arg__\', None)   # 给定接口里可以带一个还原参数的函数（见 mock/adapters）\n    t0 = time.time()\n    for i, c in enumerate(cases):\n        if time.time() - t0 > budget:\n            out[\'results\'].append({\'i\': i, \'ok\': False, \'why\': \'超时：%d 秒内没跑完剩下的用例（可能死循环或复杂度太高）\' % budget, \'input\': \'\'}); break\n        r = {\'i\': i, \'ok\': True, \'why\': \'\', \'input\': \'\'}\n        try:\n            if not is_class:\n                args, kw, exp = c\n                dargs = [dec(x) for x in args] if dec else args\n                r[\'input\'] = short(tuple(dargs) if dec else args)[1:-1] + (\', \' + short(kw) if kw else \'\')\n                __import__(\'builtins\').__dict__.get(\'_oj_progress\', lambda *a: None)(i, r[\'input\'])\n                pristine = copy.deepcopy((args, kw))\n                try: got = (\'ok\', target(*dargs, **kw))\n                except Exception as e: got = (\'raise\', type(e).__name__, str(e)[:120])\n                r[\'got\'] = _show(got) if got[0] == \'ok\' else \'抛 %s: %s\' % (got[1], got[2]); r[\'exp\'] = _show(exp)\n                if exp[0] == \'ok\' and got[0] == \'ok\' and \'check\' in CK:\n                    why = CK[\'check\'](pristine[0], pristine[1], got[1], exp[1])\n                    if why: r.update(ok=False, why=why)\n                elif exp[0] == \'raise\':\n                    if got[0] != \'raise\' or got[1] != exp[1]:\n                        r.update(ok=False, why=\'应该抛 %s，你%s\' % (exp[1], \'返回了 \' + short(got[1]) if got[0] == \'ok\' else \'抛了 %s: %s\' % (got[1], got[2])))\n                elif got[0] == \'raise\':\n                    r.update(ok=False, why=\'报错 %s: %s（应该返回 %s）\' % (got[1], got[2], short(exp[1])))\n                elif not same(got[1], exp[1]):\n                    r.update(ok=False, why=\'你返回 %s，应该是 %s\' % (short(got[1]), short(exp[1])))\n                if r[\'ok\'] and post and got[0] == \'ok\':\n                    why = post(args)\n                    if why: r.update(ok=False, why=why)\n            else:\n                init, ops = c\n                r[\'input\'] = \'%s(%s) 然后 %d 次调用\' % (main, short(init[0])[1:-1], len(ops))\n                __import__(\'builtins\').__dict__.get(\'_oj_progress\', lambda *a: None)(i, r[\'input\'])\n                try: obj = target(*init[0], **init[1])\n                except Exception as e: r.update(ok=False, why=\'构造就报错 %s: %s\' % (type(e).__name__, e)); out[\'results\'].append(r); continue\n                r[\'exp\'] = \'\\n\'.join(_show(o[3]) for o in ops); gl = []\n                for k, (name, args, kw, exp) in enumerate(ops):\n                    call = \'%s(%s)\' % (name, short(args)[1:-1])\n                    pristine = copy.deepcopy((args, kw))\n                    try: got = (\'ok\', getattr(obj, name)(*args, **kw))\n                    except Exception as e: got = (\'raise\', type(e).__name__, str(e)[:120])\n                    gl.append(_show(got) if got[0] == \'ok\' else \'抛 %s: %s\' % (got[1], got[2])); r[\'got\'] = \'\\n\'.join(gl)\n                    bad = None\n                    if exp[0] == \'ok\' and got[0] == \'ok\' and \'check_op\' in CK:\n                        CK[\'CTX\'] = {\'init\': init, \'ops\': ops, \'k\': k}   # 判题现场：构造参数、整串调用、第几次（检查器要用时读 CTX）\n                        bad = CK[\'check_op\'](name, pristine[0], pristine[1], got[1], exp[1])\n                    elif exp[0] == \'raise\':\n                        if got[0] != \'raise\' or got[1] != exp[1]: bad = \'应该抛 %s\' % exp[1]\n                    elif got[0] == \'raise\': bad = \'报错 %s: %s（应该返回 %s）\' % (got[1], got[2], short(exp[1]))\n                    elif not same(got[1], exp[1]): bad = \'返回 %s，应该是 %s\' % (short(got[1]), short(exp[1]))\n                    if bad:\n                        before = \'；\'.join(\'%s(%s)\' % (o[0], short(o[1], 60)[1:-1]) for o in ops[max(0, k - 4):k])\n                        r.update(ok=False, why=\'第 %d 次调用 %s %s\' % (k + 1, call, bad) + (\'（前几步：%s）\' % before if before else \'\')); break\n        except Exception as e:\n            r.update(ok=False, why=\'判题出错：%s\' % e)\n        out[\'results\'].append(r)\n    out[\'seconds\'] = round(time.time() - t0, 2)\n    return out\n', _mock_ns)
MOCK_RUN = _mock_ns['run']
"""刷题站的判题（labuladong / 灵茶这类「setup + call + result」用例）。
浏览器里在 Pyodide 跑，本机验收用 CPython 跑同一份。PRELUDE 由 export.py 拼在文件头上。

run_spec(user_src, ref_src, tests, custom_setup)
  tests: [{setup, call|ops, result, helpers, exp, any}]
  custom_setup 不是 None 时：按第一个用例的调用方式跑，setup 换成用户写的（一组字符串或多组列表），期望值现场用参考解算。
返回 {'compile': 错误或 None, 'results': [{ok, why, input, got, exp, stdout, ms}]}
"""
import contextlib, copy, io, math, sys, time, traceback
try:   # 力扣环境预装 sortedcontainers；讲题规格里有的 helpers 会塞一个假的进 sys.modules，每次都换回真的
    import sortedcontainers as _REAL_SC
except Exception:
    _REAL_SC = None


def _real_sorted(g):
    if _REAL_SC is None: return
    sys.modules['sortedcontainers'] = _REAL_SC
    for k in ('SortedList', 'SortedDict', 'SortedSet', 'SortedKeyList'):
        g[k] = getattr(_REAL_SC, k)


def _same(a, b):
    if isinstance(a, float) or isinstance(b, float):
        try:
            a, b = float(a), float(b)
            if math.isinf(a) or math.isinf(b): return a == b
            return math.isclose(a, b, rel_tol=1e-5, abs_tol=1e-5)
        except Exception: return False
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return len(a) == len(b) and all(_same(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(_same(a[k], b[k]) for k in a)
    return a == b


def _canon(x):
    if isinstance(x, (list, tuple)): return sorted((_canon(y) for y in x), key=repr)
    return x


def _short(x, n=400):
    s = repr(x)
    return s if len(s) <= n else s[:n] + ' … (+%d)' % (len(s) - n)   # 截断：中英文通用，后面还有多少字


def _base():
    g = {'__name__': '__sol__'}
    exec(PRELUDE, g)   # noqa: F821  （export.py 拼进来的）
    _real_sorted(g)
    return g


def _execute(src, t, setup, label):
    """跑一次：返回 (值, 标准输出, 错误文字)。"""
    g = _base()
    if t.get('helpers'):
        exec(t['helpers'], g)
        _real_sorted(g)
    pre = io.StringIO()   # 最外层的 print（不在函数里）也要收：力扣也会显示
    try:
        with contextlib.redirect_stdout(pre):
            exec(compile(src, label, 'exec'), g)
    except Exception as e:   # 顶层就报错：把报错前已经 print 的东西带出去，页面照样显示
        e._oj_stdout = pre.getvalue()
        raise
    env = dict(g)
    out = io.StringIO(); out.write(pre.getvalue())
    old = sys.getrecursionlimit(); sys.setrecursionlimit(4000)
    try:
        with contextlib.redirect_stdout(out):
            exec(setup or '', env)
            if t.get('call'):
                ret = eval(t['call'], env)
            else:
                obj = None; ret = []
                for op in copy.deepcopy(t['ops']):
                    if obj is None: obj = env[op[0]](*op[1:]); ret.append(None)
                    else:
                        v = getattr(obj, op[0])(*op[1:])
                        try: v = copy.deepcopy(v)   # 像力扣一样每步立刻定格返回值（原地打乱后返回同一个列表也不会被后面的操作改掉）
                        except Exception: pass
                        ret.append(v)
        env['_ret'] = ret
        val = eval(t['result'], env) if t.get('result') else ret
        return val, out.getvalue(), None, g
    except RecursionError:
        return None, out.getvalue(), 'RecursionError：递归太深（可能没写终止条件）', g
    except Exception as e:
        tb = traceback.extract_tb(e.__traceback__)
        where = next((f'第 {f.lineno} 行' for f in reversed(tb) if f.filename == label), '')
        return None, out.getvalue(), f'{type(e).__name__}: {e}' + (f'（你的代码{where}）' if where else ''), g
    finally:
        sys.setrecursionlimit(old)


def run_spec(user_src, ref_src, tests, custom_setup=None):
    res = {'compile': None, 'results': []}
    try:
        compile(user_src, '<你的代码>', 'exec')
    except SyntaxError as e:
        res['compile'] = f'SyntaxError: {e.msg}（第 {e.lineno} 行）'
        return res
    if custom_setup is not None:   # 自定义用例：可以是一组（字符串）或多组（列表）
        cs = custom_setup if isinstance(custom_setup, list) else [custom_setup]
        tests = [dict(tests[0], setup=c, exp=None) for c in cs]
    for i, t in enumerate(tests):
        r = {'i': i, 'ok': False, 'why': '', 'input': (t.get('setup') or '') + ('\n' if t.get('setup') else '') + (t.get('call') or 'ops = %s' % _short(t.get('ops'), 300)), 'got': '', 'exp': '', 'stdout': ''}
        __import__('builtins').__dict__.get('_oj_progress', lambda *a: None)(i, r['input'])
        if t.get('exp') is None:   # 自定义输入：现场用参考解算期望
            ev, _, eerr, g = _execute(ref_src, t, t.get('setup'), '<参考解>')
            if eerr:
                r['why'] = '这组输入参考解也跑不了（' + eerr + '），检查一下输入格式'
                res['results'].append(r); continue
        else:
            g = _base()
            ev = eval(t['exp'], g)
        t0 = time.time()
        try:
            got, stdout, err, _ = _execute(user_src, t, t.get('setup'), '<你的代码>')
        except Exception as e:   # 用户代码顶层就报错（比如 import 不存在的库）
            tb = traceback.extract_tb(e.__traceback__)
            where = next((f'第 {f.lineno} 行' for f in reversed(tb) if f.filename == '<你的代码>'), '')
            res['compile'] = f'{type(e).__name__}: {e}' + (f'（你的代码{where}）' if where else '')
            res['stdout'] = getattr(e, '_oj_stdout', '')[-2000:]
            return res
        r['ms'] = int((time.time() - t0) * 1000)
        r['stdout'] = stdout[-2000:]
        r['exp'] = _short(ev)
        if err:
            r['why'] = err
        elif t.get('checker'):   # 答案不唯一的题：检查函数判合法性，不和参考答案逐字比
            r['got'] = _short(got)
            try:
                ck = {}
                exec(PRELUDE, ck)   # noqa: F821
                exec(t['checker'], ck)
                inp = _base()
                if t.get('helpers'): exec(t['helpers'], inp)
                exec(t.get('setup') or '', inp)    # 重新造一份没被改过的输入
                inp['_ops'] = copy.deepcopy(t.get('ops'))   # 操作序列（随机题的检查函数要照着它逐步核对）
                why = ck['check'](inp, got, ev)
            except Exception as e:
                why = '检查函数出错：%s: %s' % (type(e).__name__, e)
            if why: r['why'] = why
            else:
                r['ok'] = True
                r['note'] = ('随机题：逐次检查每个结果是否合法；抽样次数多的用例还会看各结果出现的比例是否符合题意，不要求和参考答案一样'
                             if '_dist(' in t['checker'] else '本题答案不唯一：检查的是你的答案是否合法，不要求和参考答案一样')
        elif t.get('random'):   # 随机题没有唯一答案：只查能跑通、返回的形状一样
            r['got'] = _short(got)
            shape = lambda v: [shape(x) for x in v] if isinstance(v, (list, tuple)) else type(v).__name__
            if shape(got) == shape(ev): r['ok'] = True; r['note'] = '随机题：只检查能跑通、返回格式对，数值本身没法逐个比'
            else: r['why'] = '返回的格式和参考答案不一样'
        else:
            r['got'] = _short(got)
            if _same(got, ev): r['ok'] = True
            elif isinstance(got, (list, tuple)) and isinstance(ev, (list, tuple)) and len(got) == len(ev) and _canon(got) == _canon(ev):
                if t.get('any'): r['ok'] = True; r['note'] = '顺序和参考答案不同，本题允许任意顺序'
                else: r['why'] = '元素都对，但顺序不同（本题按顺序比；如果题目说「任意顺序」，这其实算对）'; r['order'] = True
            else:
                r['why'] = '答案不对'
        res['results'].append(r)
    return res


def run_mock(modname, provided_src, user_src, main, is_class, cases_b64, budget=8.0, checker_src='', limit=0):
    """谷歌题：转给 google-cards 的 judge.py（judge_mock.run）。limit>0 时只跑前几个用例（「运行」按钮）。"""
    import base64, pickle
    if limit:
        cases = pickle.loads(base64.b64decode(cases_b64))[:limit]
        cases_b64 = base64.b64encode(pickle.dumps(cases)).decode()
    try:
        compile(user_src, '<你的代码>', 'exec')
    except SyntaxError as e:
        return {'compile': f'SyntaxError: {e.msg}（第 {e.lineno} 行）', 'results': []}
    out = io.StringIO()
    provided_src = PRELUDE + '\n' + (provided_src or '')   # noqa: F821  和力扣一样预先 import（Counter、heapq、deque…），没写 import 也能跑
    with contextlib.redirect_stdout(out):
        r = MOCK_RUN(modname, provided_src, user_src, main, is_class, cases_b64, budget, checker_src)   # noqa: F821
    if r.get('results'): r['results'][0]['stdout'] = out.getvalue()[-2000:]
    else: r['stdout'] = out.getvalue()[-2000:]   # 函数没写 / 名字不对时也要显示 print（像力扣一样）
    # 用例全部公开：类题的输入写成完整的调用序列（原来只写「X() 然后 N 次调用」）
    if is_class and r.get('results'):
        try:
            cs = pickle.loads(base64.b64decode(cases_b64))
            for x in r['results']:
                if x.get('input') and x.get('i', -1) < len(cs): x['input'] = mock_case_text(cs[x['i']], main, True)
        except Exception: pass
    return r


# ---------- 谷歌题的自定义用例 ----------
# 函数题：写参数，比如  [['Abby', 10, 100], ['Ben', 50, 70]]  （多个参数用逗号隔开，也可以 key=value）
# 类题：一行一个调用，第一行是构造，比如  Auction()  /  bid('x', 30)  /  lowest()
# 期望值现场用参考解算，再交给同一个谷歌判题器去比。
def _mock_calls(text, is_class):
    import ast
    lines = [l.strip() for l in (text or '').splitlines() if l.strip() and not l.strip().startswith('#')]
    if not is_class:
        src = ' '.join(lines)
        return ast.parse('_f(%s)' % src, mode='eval').body
    out = []
    for l in lines:
        node = ast.parse(l, mode='eval').body
        if not isinstance(node, ast.Call) or not isinstance(node.func, (ast.Name, ast.Attribute)):
            raise ValueError('这一行要写成 方法名(参数)：%s' % l)
        name = node.func.id if isinstance(node.func, ast.Name) else node.func.attr
        out.append((name, node))
    return out

def _ev_args(node, ns):
    import ast
    args = tuple(eval(compile(ast.Expression(a), '<自定义用例>', 'eval'), ns) for a in node.args)
    kw = {k.arg: eval(compile(ast.Expression(k.value), '<自定义用例>', 'eval'), ns) for k in node.keywords}
    return args, kw

def _crepr(x):
    """用例里的值写成能读、能抄回自定义用例的样子：题目给定的对象（比如 g01 的 FS）也还原成构造调用。"""
    if isinstance(x, (list, tuple)):
        inner = ', '.join(_crepr(y) for y in x)
        return '[%s]' % inner if isinstance(x, list) else '(%s)' % (inner + (',' if len(x) == 1 else ''))
    if isinstance(x, dict):
        return '{%s}' % ', '.join('%s: %s' % (_crepr(k), _crepr(v)) for k, v in x.items())
    d = getattr(x, '__dict__', None)
    if d is not None and not isinstance(x, type) and type(x).__module__ not in ('builtins',):
        if type(x).__name__ == 'FS' and 'kind' in d and 'size' in d:
            return 'FS(%r)' % [(p, d['kind'][p], d['size'].get(p, 0)) for p in d['kind'] if p != '/']
        return '%s(%s)' % (type(x).__name__, ', '.join('%s=%s' % (k, _crepr(v)) for k, v in d.items()))
    return repr(x)

def mock_case_text(c, main, is_class):
    if not is_class:
        args, kw, _ = c
        return ', '.join([_crepr(a) for a in args] + ['%s=%s' % (k, _crepr(v)) for k, v in kw.items()])
    (ia, ik), ops = c
    fmt = lambda n, a, k: '%s(%s)' % (n, ', '.join([_crepr(x) for x in a] + ['%s=%s' % (kk, _crepr(vv)) for kk, vv in k.items()]))
    return '\n'.join([fmt(main, ia, ik)] + [fmt(n, a, k) for n, a, k, _ in ops])

def mock_default_text(cases_b64, main, is_class):
    import base64, pickle
    try: c = pickle.loads(base64.b64decode(cases_b64))[0]
    except Exception: return ''
    return mock_case_text(c, main, is_class)

def mock_cases_view(cases_b64, main, is_class, provided_src='', modname='', cap=3000):
    """导出用：全部用例的输入和预期，写进题目 JSON，「测试用例」里直接列出来。"""
    import base64, pickle, types, sys
    if modname and modname not in sys.modules:   # 用例里带题目给定的类（比如 g01 的 FS），先把给定接口载成模块
        m = types.ModuleType(modname); sys.modules[modname] = m
        exec(compile(provided_src or '', '<给定的接口>', 'exec'), m.__dict__)
    cs = pickle.loads(base64.b64decode(cases_b64))
    show = lambda x: (_crepr(x[1]) if x[0] == 'ok' else '抛 %s' % x[1])
    out = []
    for c in cs:
        inp = mock_case_text(c, main, is_class)
        exp = '\n'.join(show(o[3]) for o in c[1]) if is_class else show(c[2])
        out.append({'in': inp if len(inp) <= cap else inp[:cap] + ' …（共 %d 字）' % len(inp),
                    'exp': exp if len(exp) <= cap else exp[:cap] + ' …（共 %d 字）' % len(exp)})
    return out

def run_mock_custom(modname, provided_src, ref_src, user_src, main, is_class, text, budget=8.0, checker_src=''):
    import base64, pickle, sys
    is_class = is_class in (True, 'True', 'true', 1)
    if not (text or '').strip():
        return {'compile': '自定义用例是空的', 'results': []}
    try:
        g = {'__name__': modname}; exec(PRELUDE, g)   # noqa: F821
        sys.modules[modname] = mod = __import__('types').ModuleType(modname); mod.__dict__.update(g)
        exec(compile(provided_src or '', '<给定的接口>', 'exec'), mod.__dict__)
        exec(compile(ref_src, '<参考解>', 'exec'), mod.__dict__)
        if '__decode_arg__' in mod.__dict__: return {'compile': '这道题的参数要经过转换，暂时不支持自定义用例', 'results': []}
        calls = _mock_calls(text, is_class)
        if not is_class:
            args, kw = _ev_args(calls, mod.__dict__)
            try: exp = ('ok', mod.__dict__[main](*copy.deepcopy(args), **copy.deepcopy(kw)))
            except Exception as e: exp = ('raise', type(e).__name__, str(e)[:120])
            cases = [(args, kw, exp)]; shown = [exp]
        else:
            if not calls or calls[0][0] != main: return {'compile': '第一行要先构造：%s(...)' % main, 'results': []}
            ia, ik = _ev_args(calls[0][1], mod.__dict__)
            obj = mod.__dict__[main](*copy.deepcopy(ia), **copy.deepcopy(ik)); ops = []; shown = []
            for name, node in calls[1:]:
                a, k = _ev_args(node, mod.__dict__)
                try: e = ('ok', getattr(obj, name)(*copy.deepcopy(a), **copy.deepcopy(k)))
                except Exception as ex: e = ('raise', type(ex).__name__, str(ex)[:120])
                ops.append((name, a, k, e)); shown.append(e)
            cases = [((ia, ik), ops)]
        b64 = base64.b64encode(pickle.dumps(cases)).decode()
    except Exception as e:
        return {'compile': '自定义用例写得不对（或参考解跑不了这组输入）：%s: %s' % (type(e).__name__, e), 'results': []}
    r = run_mock(modname, provided_src, user_src, main, is_class, b64, budget, checker_src)
    exp_txt = '\n'.join(_short(x[1]) if x[0] == 'ok' else '抛 %s' % x[1] for x in shown)
    for x in r.get('results', []): x['exp'] = exp_txt; x['custom'] = True
    return r
