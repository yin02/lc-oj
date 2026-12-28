# 题解动画：真的运行这份题解，逐行记下变量，交给 anim.js 画。用到时才由 oj-worker.js 载入（和 judge.py 在同一个命名空间）。
# run_anim(prob, src, text)  prob = {'t': 用例} 或 {'mock': {...}}；text = 用户改过的输入（None = 用例原样）
# 返回 {steps:[...], error, cut, ret, ptr, input}；每一步 = 「刚执行完第 L 行」时的样子
import ast as _ast, sys as _sys, io as _io, contextlib as _ctx, time as _tm, types as _types
_AN_MAX = 600
_AN_SEED = 2
_AN_LAB = '<题解>'
class _AnStop(BaseException): pass

def _an_static(src):
    """静态看一遍：哪些变量被拿去当哪个数组的下标；每行有哪些下标访问；if / while 的分支范围。"""
    tree = _ast.parse(src); ptr = {}; touch = {}; br = {}
    pure = (_ast.Name, _ast.Constant, _ast.BinOp, _ast.UnaryOp, _ast.Attribute, _ast.Subscript, _ast.Load, _ast.operator, _ast.unaryop, _ast.expr_context)
    def okx(n):
        for x in _ast.walk(n):
            if isinstance(x, _ast.Call):
                if not (isinstance(x.func, _ast.Name) and x.func.id in ('abs', 'len', 'min', 'max', 'ord') and not x.keywords): return False
            elif not isinstance(x, pure): return False
        return True
    def nm(n):
        if isinstance(n, _ast.Name): return n.id
        if isinstance(n, _ast.Attribute) and isinstance(n.value, _ast.Name) and n.value.id == 'self': return 'self.' + n.attr
    def names(n):   # 下标里直接出现的变量：i、i-1、i+1（指针标在 i 上）
        if isinstance(n, _ast.Name): return [n.id]
        if isinstance(n, _ast.BinOp) and isinstance(n.right, _ast.Constant) and isinstance(n.left, _ast.Name): return [n.left.id]
        return []
    # 「i and a[i-1]」「a[i] if i < n else 0」：前面的条件不成立时，后面的格子其实没读，不能点亮
    gd = {}
    def guard(n, gs):
        gd[id(n)] = gs
        if isinstance(n, _ast.BoolOp):
            g = list(gs)
            for v in n.values: guard(v, g); g = g + [(v, isinstance(n.op, _ast.And))]
        elif isinstance(n, _ast.IfExp): guard(n.test, gs); guard(n.body, gs + [(n.test, True)]); guard(n.orelse, gs + [(n.test, False)])
        else:
            for x in _ast.iter_child_nodes(n): guard(x, gs)
    guard(tree, [])
    def gc(n):   # 能放心先算一遍的条件才算；其余的当作不知道
        out = []
        for t, want in gd.get(id(n), []):
            if all(okx(x) or isinstance(x, (_ast.Compare, _ast.BoolOp)) for x in [t]) or not any(isinstance(x, (_ast.Call, _ast.NamedExpr, _ast.Await, _ast.Lambda, _ast.ListComp, _ast.GeneratorExp, _ast.SetComp, _ast.DictComp)) and not (isinstance(x, _ast.Call) and okx(x)) for x in _ast.walk(t)):
                out.append((compile(_ast.Expression(t), 'x', 'eval'), want))
        return out
    # 循环里 range(len(a)) / enumerate(a) 的变量也算 a 的指针
    for n in _ast.walk(tree):
        if isinstance(n, _ast.Subscript) and not isinstance(n.slice, _ast.Slice):
            a = nm(n.value)
            if a and okx(n.slice):
                for v in names(n.slice): ptr.setdefault(a, {}).setdefault(v, 0)
                touch.setdefault(n.lineno, []).append((a, compile(_ast.Expression(n.slice), 'x', 'eval'), None, gc(n)))
            elif isinstance(n.value, _ast.Subscript) and nm(n.value.value) and okx(n.slice) and not isinstance(n.value.slice, _ast.Slice) and okx(n.value.slice):
                a = nm(n.value.value)
                for v in names(n.slice): ptr.setdefault(a, {}).setdefault(v, 1)
                touch.setdefault(n.lineno, []).append((a, compile(_ast.Expression(n.value.slice), 'x', 'eval'), compile(_ast.Expression(n.slice), 'x', 'eval'), gc(n)))
        elif isinstance(n, _ast.For) and isinstance(n.iter, _ast.Call) and isinstance(n.iter.func, _ast.Name) and n.iter.func.id == 'enumerate' and n.iter.args and nm(n.iter.args[0]) and isinstance(n.target, _ast.Tuple) and isinstance(n.target.elts[0], _ast.Name) and len(n.iter.args) == 1:
            ptr.setdefault(nm(n.iter.args[0]), {}).setdefault(n.target.elts[0].id, 0)
        if isinstance(n, (_ast.If, _ast.While)) and n.body[0].lineno > n.lineno:
            br[n.lineno] = ('while' if isinstance(n, _ast.While) else 'if', n.body[0].lineno, n.body[-1].end_lineno)
        elif isinstance(n, _ast.For) and n.body[0].lineno > n.lineno:
            br[n.lineno] = ('for', n.body[0].lineno, n.body[-1].end_lineno)
    return ptr, touch, br

class _An:
    def __init__(self, src):
        self.ptr, self.touch, self.br = _an_static(src)
        self.tries = set(); self.path = set(); self.src = src.split('\n'); self.steps = []; self.keep = {}; self.stack = []; self.cut = False; self.t0 = _tm.time()
    def nid(self, o):
        k = id(o)
        if k not in self.keep: self.keep[k] = (len(self.keep) + 1, o)   # 留住引用，id 不会被复用
        return self.keep[k][0]
    def val(self, v, nodes, d=0):
        if v is None or isinstance(v, (bool, int, float)): 
            s = repr(v); return s if len(s) < 40 else s[:36] + '…'
        if isinstance(v, str): return {'k': 'str', 'v': v[:60], 'n': len(v)}
        c = type(v).__name__
        if c in ('ListNode', 'TreeNode', 'Node') or (hasattr(v, '__dict__') and (hasattr(v, 'next') or hasattr(v, 'left'))):
            nodes.append(v); return {'k': 'node', 'id': self.nid(v), 'v': self.lab(v)}
        tr = self.trie(v)
        if tr: return tr
        if d >= 3: return '…'
        if id(v) in self.path: return '↻'   # 自己套自己（环形链表用 list 写的那种）
        self.path.add(id(v))
        try: return self.val2(v, nodes, d, c)
        finally: self.path.discard(id(v))
    @staticmethod
    def kids(v):   # 字典树节点：某个属性是 {字符: 同类节点} 或 [同类节点 / None]
        for x in list(getattr(v, '__dict__', {}).values()):
            if isinstance(x, dict) and x and all(type(y) is type(v) for y in x.values()): return [(str(k), y) for k, y in x.items()]
            if isinstance(x, list) and len(x) == 26 and any(type(y) is type(v) for y in x) and all(y is None or type(y) is type(v) for y in x): return [(chr(97 + i), y) for i, y in enumerate(x) if y is not None]
        return []
    def trie(self, v):
        if not getattr(v, '__dict__', None) or type(v).__module__ == 'builtins': return None
        if type(v) not in self.tries:
            if not self.kids(v): return None
            self.tries.add(type(v))
        rows = []
        def go(o, ch, pre, tail):
            if len(rows) >= 60: return
            rows.append([self.nid(o), pre, ch, 1 if any(x is True for x in vars(o).values()) or isinstance(getattr(o, 'word', None), str) and o.word else 0])
            ks = self.kids(o)
            for i, (k, y) in enumerate(ks):
                e = i == len(ks) - 1; go(y, k, tail + ('└ ' if e else '├ '), tail + ('  ' if e else '│ '))
        go(v, 'root', '', '')
        return {'k': 'trie', 'id': self.nid(v), 'rows': rows}
    def val2(self, v, nodes, d, c):
        if isinstance(v, (list, tuple)) or c in ('deque', 'SortedList'):
            it = list(v)[:60]
            return {'k': {'tuple': 'tup', 'deque': 'deq'}.get(c, 'arr'), 'v': [self.val(x, nodes, d + 1) for x in it], 'n': len(v)}
        if isinstance(v, dict): return {'k': 'map', 'v': [[self.val(a, nodes, d + 1), self.val(b, nodes, d + 1)] for a, b in list(v.items())[:40]], 'n': len(v)}
        if isinstance(v, (set, frozenset)):
            try: it = sorted(v)
            except Exception: it = list(v)
            return {'k': 'set', 'v': [self.val(x, nodes, d + 1) for x in it[:40]], 'n': len(v)}
        if callable(v) or isinstance(v, _types.ModuleType): return None
        a = getattr(v, '__dict__', None)
        if a and type(v).__module__ != 'builtins' and d < 2:
            return {'k': 'obj', 'c': c, 'v': [[k, self.val(x, nodes, d + 1)] for k, x in list(a.items())[:8]]}
        s = repr(v) if type(v).__repr__ is not object.__repr__ else c + '(…)'
        return s if len(s) < 60 else s[:56] + '…'
    def vars_of(self, f, nodes):
        out = []
        for k, v in f.f_locals.items():
            if k == 'self' and self.trie(v): out.append(['self', self.trie(v)]); continue
            if k == 'self':
                for a, x in list(getattr(v, '__dict__', {}).items()):
                    y = self.val(x, nodes)
                    if y is not None: out.append(['self.' + a, y])
                continue
            if k.startswith('__') or k == '_': continue
            y = self.val(v, nodes)
            if y is not None: out.append([k, y])
        return out
    @staticmethod
    def lab(o):   # LRU 这种节点同时有 key 和 val：写成 key:val
        k, v = getattr(o, 'key', None), getattr(o, 'val', getattr(o, 'value', None))
        return str(k if v is None else v if k is None else '%s:%s' % (k, v))[:12] if not (k is None and v is None) else ''
    def heap(self, nodes):
        """把走得到的节点都列出来：[id, 值, next, left, right]"""
        seen = {}; q = list(nodes)
        while q and len(seen) < 80:
            o = q.pop(0)
            if o is None or id(o) in seen: continue
            nx, l, r = getattr(o, 'next', None), getattr(o, 'left', None), getattr(o, 'right', None)
            rd = getattr(o, 'random', None)
            ch = [x for x in (nx, l, r, rd) if x is not None and hasattr(x, '__dict__')]
            seen[id(o)] = [self.nid(o), self.lab(o)] + [self.nid(x) if x is not None and hasattr(x, '__dict__') else 0 for x in (nx, l, r)] + [1 if hasattr(o, 'left') else 0, self.nid(rd) if rd is not None and hasattr(rd, '__dict__') else 0]
            q += ch
        return list(seen.values())
    def emit(self, fr, kind, extra=None):
        if kind == 'line' and self.src[fr['l'] - 1].strip().startswith(('def ', '@', 'nonlocal ', 'global ', '"""', "'''", 'pass', 'import ', 'from ')): return
        f, st = fr['f'], {'l': fr['l'], 'k': kind, 'd': len(self.stack), 'fn': fr['name']}
        nodes = []; st['v'] = self.vars_of(f, nodes)
        for g in self.stack:   # 外层函数手里的节点也画出来（递归时整棵树不会消失）
            if g is not fr:
                for v in g['f'].f_locals.values():
                    if hasattr(v, '__dict__') and (hasattr(v, 'next') or hasattr(v, 'left')): nodes.append(v)
        if nodes: st['h'] = self.heap(nodes)
        if fr.get('t'): st['t'] = fr['t']
        if extra: st.update(extra)
        self.steps.append(st)
        if len(self.steps) >= _AN_MAX or _tm.time() - self.t0 > 6: self.cut = True; raise _AnStop()
    def arm(self, fr, line):   # 这一行要碰哪些格子：执行前先算好下标
        fr['l'] = line; fr['t'] = []; env = fr['f'].f_locals
        for a, i, j, gs in self.touch.get(line, ()):
            try:
                G, E = fr['f'].f_globals, dict(env)
                if any(bool(eval(g, G, E)) != want for g, want in gs): continue
                x = eval(i, G, E); y = eval(j, G, E) if j else None
                o = getattr(env.get('self'), a[5:], None) if a.startswith('self.') else env.get(a)
                def at(o, x):   # 负下标换成真正的位置；越界 = 没读到
                    if not isinstance(o, (list, tuple, str)) or not isinstance(x, int): return x
                    if not -len(o) <= x < len(o): raise IndexError
                    return x % len(o)
                x = at(o, x)
                if j: y = at(o[x], y)
                if isinstance(x, (int, str)) and not isinstance(x, bool): fr['t'].append([a, x] + ([y] if j else []))
            except Exception: pass
    def trace(self, f, ev, arg):
        if f.f_code.co_filename != _AN_LAB: return None
        nm = f.f_code.co_name
        if ev == 'call':
            if nm.startswith('<') or nm in ('__lt__', '__eq__', '__hash__', '__repr__', '__init_subclass__'): return None
            if f.f_code.co_flags & 0x20: return None   # 生成器：不进去看
            fr = {'f': f, 'l': f.f_code.co_firstlineno, 'name': nm, 'first': True, 't': []}
            self.stack.append(fr)
            nodes = []
            self.emit(fr, 'call', {'a': [[k, v] for k, v in self.vars_of(f, nodes) if not k.startswith('self.')][:6]})
            return self.trace
        fr = next((x for x in reversed(self.stack) if x['f'] is f), None)
        if fr is None: return None
        if ev == 'line':
            if fr['first']: fr['first'] = False
            else:
                b = self.br.get(fr['l']); ex = {}
                if b: ex = {'b': 1 if b[1] <= f.f_lineno <= b[2] else 0, 'bk': b[0]}
                self.emit(fr, 'line', ex)
            self.arm(fr, f.f_lineno)
        elif ev == 'return':
            self.emit(fr, 'ret', {'r': self.val(arg, [])})
            while self.stack and self.stack.pop() is not fr: pass
        elif ev == 'exception' and not isinstance(arg[1], (StopIteration, _AnStop)):
            fr['t'] = []
        return self.trace

def run_anim(prob, src, text=None):
    out = {'steps': [], 'error': None, 'cut': False, 'ret': None, 'ptr': {}, 'input': ''}
    buf = _io.StringIO()
    try: an = _An(src)
    except SyntaxError as e: out['error'] = 'SyntaxError: %s (line %s)' % (e.msg, e.lineno); return out
    out['ptr'] = {a: v for a, v in an.ptr.items()}
    old = _sys.getrecursionlimit(); _sys.setrecursionlimit(3000)
    ret = None
    import random as _rd
    _rd.seed(_AN_SEED)   # 带随机的题解（快速选择）每次放都一样，和文字讲解对得上
    def go(fn):
        nonlocal ret
        _sys.settrace(an.trace)
        try: ret = fn()
        finally: _sys.settrace(None)
    try:
        with _ctx.redirect_stdout(buf):
            m = prob.get('mock')
            if m:
                import base64, pickle
                mod = m['mod']; isc = str(m.get('is_class')) == 'True'; ns = _types.ModuleType(mod); _sys.modules[mod] = ns; g = ns.__dict__
                exec(PRELUDE, g); exec(compile(m.get('provided_src') or '', '<给定的接口>', 'exec'), g); exec(compile(src, _AN_LAB, 'exec'), g)
                text = text or m.get('custom0') or mock_default_text(m['cases'], m['main'], isc); out['input'] = text
                calls = _mock_calls(text, isc)
                if not isc:
                    a, kw = _ev_args(calls, g); dec = g.get('__decode_arg__')
                    if dec: a = tuple(dec(x) for x in a)
                    go(lambda: g[m['main']](*a, **kw))
                else:
                    ret = []; res = ret; obj = None
                    for name, node in calls:
                        a, kw = _ev_args(node, g)
                        if obj is None: go(lambda: g[m['main']](*a, **kw)); obj = ret; ret = res
                        else: go(lambda: getattr(obj, name)(*a, **kw)); res.append(ret); ret = res
            else:
                t = prob['t']; g = _base()
                if t.get('helpers'): exec(t['helpers'], g); _real_sorted(g)
                exec(compile(src, _AN_LAB, 'exec'), g); env = dict(g)
                setup = t.get('setup') or '' if text is None else text; out['input'] = setup
                exec(setup, env)
                if t.get('call'): go(lambda: eval(t['call'], env)); env['_ret'] = ret
                else:
                    ops = t['ops']; res = []; obj = None
                    for op in ops:
                        if obj is None: go(lambda: env[op[0]](*op[1:])); obj = ret; res.append(None)
                        else: go(lambda: getattr(obj, op[0])(*op[1:])); res.append(ret)
                    env['_ret'] = ret = res
                try: ret = eval(t['result'], env) if t.get('result') else ret
                except Exception: pass
        out['ret'] = _short(ret, 300)
    except _AnStop: out['cut'] = True
    except RecursionError: out['error'] = 'RecursionError'
    except Exception as e: out['error'] = '%s: %s' % (type(e).__name__, str(e)[:200])
    finally:
        _sys.settrace(None); _sys.setrecursionlimit(old)
    out['cut'] = out['cut'] or an.cut; out['steps'] = an.steps
    return out
