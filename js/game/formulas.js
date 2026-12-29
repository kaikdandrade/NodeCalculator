'use strict';

(() => {
    const app = window.app;
    const cfg = window.GameConfig;
    const state = window.GameState;
    const { game } = state;

    // Resultados que só mudam com o grafo; esvaziado a cada calculateGraph
    const memo = new Map();
    const remember = (kind, nodeId, make) => {
        const key = `${kind}|${nodeId}`;
        if (!memo.has(key)) memo.set(key, make());
        return memo.get(key);
    };
    const clearMemo = () => memo.clear();

    // Força de ligação do operador que cada nó gera; ausente = termo atômico (4).
    // 0 marca formas ambíguas ao lado de qualquer operador, como "a mod b" e "n√a".
    const OPERATION_PRECEDENCE = { add: 1, subtract: 1, multiply: 2, divide: 2 };
    const TEXT_PRECEDENCE = { modulo: 0, root: 0, average: 2, percentage: 2, power: 3, sqrt: 3, hypotenuse: 3 };
    const LATEX_PRECEDENCE = { modulo: 0, average: 3, percentage: 2, power: 3 };

    const VECTOR_PRECEDENCE = { add: 1, subtract: 1, scale: 2, dot: 2, cross: 2 };

    const isNegative = node => node instanceof NumberNode && node.emitValue() < 0;
    const textPrecedence = node => (isNegative(node) ? 0 : node?.type === 'vectorOperation' ? VECTOR_PRECEDENCE[node.shape] : node?.type === 'operation' ? OPERATION_PRECEDENCE[node.operationType] : TEXT_PRECEDENCE[node?.type]) ?? 4;
    const latexPrecedence = node => {
        if (isNegative(node)) return 0;
        if (node?.type === 'vectorOperation') return VECTOR_PRECEDENCE[node.shape] ?? 4;
        if (node?.type !== 'operation') return LATEX_PRECEDENCE[node?.type] ?? 4;
        return node.operationType === 'divide' ? 3 : OPERATION_PRECEDENCE[node.operationType] ?? 4;
    };

    const latexParens = expr => `\\left(${expr}\\right)`;

    // Vetores em texto ou LaTeX; `s` traz os símbolos de cada formato
    const vectorExpr = (shape, arg, s) => ({
        add: () => `${arg('a', 1)} + ${arg('b', 1)}`,
        subtract: () => `${arg('a', 1)} ${s.minus} ${arg('b', 2)}`,
        scale: () => `${arg('scalar', 3)} ${s.dot} ${arg('a', 2)}`,
        dot: () => `${arg('a', 3)} ${s.dot} ${arg('b', 3)}`,
        cross: () => `${arg('a', 3)} ${s.cross} ${arg('b', 3)}`,
        magnitude: () => `${s.open}${arg('a')}${s.close}`
    })[shape]();
    const TEXT_VECTOR = { minus: '−', dot: '·', cross: '×', open: '|', close: '|' };
    const LATEX_VECTOR = { minus: '-', dot: '\\cdot', cross: '\\times', open: '\\left|', close: '\\right|' };

    // Expressão ligada à porta, entre parênteses se ligar mais fraco que `min`.
    const getInputExpr = (nodeId, port, seen, min = 0) => {
        const conn = app.inputConnection(nodeId, port);
        if (!conn) return '0';
        const expr = buildFormula(conn.fromNode, conn.fromPort, seen);
        return textPrecedence(app.nodes.get(conn.fromNode)) < min ? `(${expr})` : expr;
    };

    const getInputLatex = (nodeId, port, seen, min = 0) => {
        const conn = app.inputConnection(nodeId, port);
        if (!conn) return '0';
        const expr = buildLatex(conn.fromNode, conn.fromPort, seen);
        return latexPrecedence(app.nodes.get(conn.fromNode)) < min ? latexParens(expr) : expr;
    };

    const buildFormula = (nodeId, port = 'out', seen = new Set()) => (seen.has(nodeId) ? '∞' : remember('text', nodeId, () => makeFormula(nodeId, seen)));
    const makeFormula = (nodeId, seen) => {
        const node = app.nodes.get(nodeId);
        if (!node) return '0';
        const nextSeen = new Set(seen);
        nextSeen.add(nodeId);
        const arg = (name, min) => getInputExpr(nodeId, name, nextSeen, min);

        if (node instanceof NumberNode) return node.format(node.emitValue());
        if (node.type === 'pi') return 'π';
        if (node.type === 'euler') return 'e';

        if (node.type === 'operation') {
            const sym = { add: '+', subtract: '−', multiply: '×', divide: '÷' }[node.operationType] || '+';
            const own = textPrecedence(node);
            const rest = sym === '+' ? own : own + 1;
            return Array.from({ length: node.inputCount }, (_, i) => arg(`in${i + 1}`, i ? rest : own)).join(` ${sym} `);
        }

        switch (node.type) {
            case 'average':    return `(${arg('in1', 1)} + ${arg('in2', 1)}) / 2`;
            case 'minimum':    return `min(${arg('in1')}, ${arg('in2')})`;
            case 'maximum':    return `max(${arg('in1')}, ${arg('in2')})`;
            case 'modulo':     return `${arg('in1', 3)} mod ${arg('in2', 3)}`;
            case 'power':      return `${arg('in1', 4)}^${arg('in2', 4)}`;
            case 'root':       return `${arg('in2', 4)}√${arg('in1', 4)}`;
            case 'percentage': return `${arg('in1', 2)} × ${arg('in2', 4)}%`;
            case 'log':        return `log_${arg('in2', 4)}(${arg('in1')})`;
            case 'sqrt':       return `√${arg('in', 4)}`;
            case 'absolute':   return `|${arg('in')}|`;
            case 'round':      return `≈(${arg('in')})`;
            case 'sine':       return `sen(${arg('in')})`;
            case 'cosine':     return `cos(${arg('in')})`;
            case 'tangent':    return `tan(${arg('in')})`;
            case 'area':       return `Área(${node.shape || 'circle'})`;
            case 'perimeter':  return `Perím(${node.shape || 'circle'})`;
            case 'volume':     return `Vol(${node.shape || 'sphere'})`;
            case 'hypotenuse': return `√(${arg('in1', 4)}² + ${arg('in2', 4)}²)`;
            case 'distance2d': return `d((${arg('x1')},${arg('y1')}),(${arg('x2')},${arg('y2')}))`;
            case 'vector':     return `(${arg('x')}; ${arg('y')})`;
            case 'vectorOperation': return vectorExpr(node.shape, arg, TEXT_VECTOR);
            case 'vectorField': return `F(${arg('point')})`;
            default: return arg('in');
        }
    };

    const buildLatex = (nodeId, port = 'out', seen = new Set()) => (seen.has(nodeId) ? '\\infty' : remember('latex', nodeId, () => makeLatex(nodeId, seen)));
    const makeLatex = (nodeId, seen) => {
        const node = app.nodes.get(nodeId);
        if (!node) return '0';
        const nextSeen = new Set(seen);
        nextSeen.add(nodeId);
        const arg = (name, min) => getInputLatex(nodeId, name, nextSeen, min);

        if (node instanceof NumberNode) return node.format(node.emitValue()).replace(',', '{,}');
        if (node.type === 'pi') return '\\pi';
        if (node.type === 'euler') return 'e';

        if (node.type === 'operation') {
            const ports = Array.from({ length: node.inputCount }, (_, i) => `in${i + 1}`);
            if (node.operationType === 'divide') {
                return ports.map(name => arg(name)).reduce((num, den) => `\\frac{${num}}{${den}}`);
            }
            const sym = { add: '+', subtract: '-', multiply: '\\times' }[node.operationType] || '+';
            const own = latexPrecedence(node);
            const rest = sym === '+' ? own : own + 1;
            return ports.map((name, i) => arg(name, i ? rest : own)).join(` ${sym} `);
        }

        switch (node.type) {
            case 'average':    return `\\frac{${arg('in1', 1)} + ${arg('in2', 1)}}{2}`;
            case 'minimum':    return `\\min${latexParens(`${arg('in1')},\\, ${arg('in2')}`)}`;
            case 'maximum':    return `\\max${latexParens(`${arg('in1')},\\, ${arg('in2')}`)}`;
            case 'modulo':     return `${arg('in1', 3)} \\bmod ${arg('in2', 3)}`;
            case 'power':      return `{${arg('in1', 4)}}^{${arg('in2')}}`;
            case 'root':       return `\\sqrt[${arg('in2')}]{${arg('in1')}}`;
            case 'percentage': return `${arg('in1', 2)} \\times ${arg('in2', 4)}\\%`;
            case 'log':        return `\\log_{${arg('in2')}}${latexParens(arg('in1'))}`;
            case 'sqrt':       return `\\sqrt{${arg('in')}}`;
            case 'absolute':   return `\\left|${arg('in')}\\right|`;
            case 'round':      return `{\\approx}${latexParens(arg('in'))}`;
            case 'sine':       return `\\operatorname{sen}${latexParens(arg('in'))}`;
            case 'cosine':     return `\\cos${latexParens(arg('in'))}`;
            case 'tangent':    return `\\tan${latexParens(arg('in'))}`;
            case 'area':       return `\\text{Área(${node.shape || 'circle'})}`;
            case 'perimeter':  return `\\text{Perím(${node.shape || 'circle'})}`;
            case 'volume':     return `\\text{Vol(${node.shape || 'sphere'})}`;
            case 'hypotenuse': return `\\sqrt{{${arg('in1', 4)}}^2 + {${arg('in2', 4)}}^2}`;
            case 'distance2d': return `d${latexParens(`(${arg('x1')},\\, ${arg('y1')}),\\, (${arg('x2')},\\, ${arg('y2')})`)}`;
            case 'vector':     return latexParens(`${arg('x')};\\, ${arg('y')}`);
            case 'vectorOperation': return vectorExpr(node.shape, arg, LATEX_VECTOR);
            case 'vectorField': return `F${latexParens(arg('point'))}`;
            default: return arg('in');
        }
    };

    // Sem o KaTeX (CDN fora do ar), mostra a fórmula em texto.
    const mathCache = new Map();
    const mathHtml = (latex, text, displayMode = false) => {
        if (!window.katex) return text;
        const key = `${displayMode}|${latex}`;
        if (!mathCache.has(key)) {
            if (mathCache.size >= 500) mathCache.clear();
            mathCache.set(key, window.katex.renderToString(latex, { throwOnError: false, strict: false, displayMode }));
        }
        return mathCache.get(key);
    };

    // Reduz a fonte até a fórmula caber na largura; abaixo de 7px só o painel ampliado resolve.
    // Em lote, lê todas as medidas antes de escrever, para o layout ser refeito uma vez só.
    const fitFormulas = elements => {
        elements.forEach(element => { element.style.fontSize = ''; });
        const sizes = elements.map(element => {
            if (!element.clientWidth || element.scrollWidth <= element.clientWidth) return '';
            const { fontSize, paddingLeft, paddingRight } = getComputedStyle(element);
            const padding = parseFloat(paddingLeft) + parseFloat(paddingRight);
            const ratio = (element.clientWidth - padding) / (element.scrollWidth - padding);
            return `${Math.max(7, Math.floor(parseFloat(fontSize) * ratio * 10) / 10)}px`;
        });
        elements.forEach((element, index) => { if (sizes[index]) element.style.fontSize = sizes[index]; });
    };
    const fitFormula = element => fitFormulas([element]);

    // Junta em `changed` os elementos que mudaram, para ajustar depois. `latex` nulo mostra só o texto.
    const showFormula = (element, latex, text, changed) => {
        const key = latex ?? '';
        if (!element || (element.dataset.latex === key && element.dataset.text === text)) return;
        element.dataset.latex = key;
        element.dataset.text = text;
        if (latex === null) element.textContent = text;
        else element.innerHTML = mathHtml(latex, text);
        changed.push(element);
    };

    /* ---------- Painel com a fórmula ampliada ao passar o mouse ---------- */
    const zoomPanel = document.createElement('div');
    zoomPanel.className = 'fixed z-[125] hidden max-w-[calc(100vw-16px)] py-2 px-4 overflow-hidden whitespace-nowrap pointer-events-none rounded-md bg-[#101520] border border-[#3e4c6b] text-[#e6edf8] text-[18px] shadow-[0_14px_32px_rgba(0,0,0,0.55)]';
    zoomPanel.setAttribute('aria-hidden', 'true');
    document.body.appendChild(zoomPanel);

    document.addEventListener('mouseover', event => {
        const source = event.target.closest?.('[data-latex]');
        zoomPanel.classList.toggle('hidden', !source?.dataset.latex);
        if (!source?.dataset.latex) return;
        zoomPanel.innerHTML = mathHtml(source.dataset.latex, source.dataset.text, true);
        zoomPanel.style.left = '0px';
        fitFormula(zoomPanel);
        const rect = source.getBoundingClientRect();
        const left = rect.left + rect.width / 2 - zoomPanel.offsetWidth / 2;
        const above = rect.top - zoomPanel.offsetHeight - 8;
        zoomPanel.style.left = `${Math.max(8, Math.min(left, window.innerWidth - zoomPanel.offsetWidth - 8))}px`;
        zoomPanel.style.top = `${above >= 8 ? above : rect.bottom + 8}px`;
    });

    // As fontes do KaTeX chegam depois da primeira medida
    document.fonts.addEventListener('loadingdone', () => {
        fitFormulas([...document.querySelectorAll('[data-latex]')]);
        app.drawLines();
    });

    // O multiplicador muda sem recalcular o grafo (booster, melhorias), então fica fora do que é guardado
    const analyzeDelivery = nodeId => {
        const delivery = remember('delivery', nodeId, () => inspectDelivery(nodeId));
        return { ...delivery, payout: delivery.basePayout * state.moneyMult() };
    };

    const inspectDelivery = converterNodeId => {
        const converterNode = app.nodes.get(converterNodeId);
        const visited = new Set();
        const uniqueTypes = new Set();
        const stack = app.connections
            .filter(c => c.toNode === converterNodeId)
            .map(c => ({ id: c.fromNode, depth: 1 }));

        let basePower = 0;
        let topTag = 'Sem entrada';
        let topMult = 0;
        let maxDepth = 0;
        let hasIrrational = false;

        if (converterNode && converterNode.type !== 'result') {
            const selfProfile = cfg.DELIVERY_PROFILES[converterNode.type];
            if (selfProfile) {
                uniqueTypes.add(converterNode.type);
                topMult = selfProfile.mult;
                topTag = selfProfile.tag;
            }
        }

        while (stack.length) {
            const { id, depth } = stack.pop();
            if (visited.has(id)) continue;
            visited.add(id);
            if (depth > maxDepth) maxDepth = depth;
            const node = app.nodes.get(id);
            if (!node) continue;
            uniqueTypes.add(node.type);

            const profile = cfg.DELIVERY_PROFILES[node.type] || { tag: node.type, mult: 1.2 };
            if (profile.irrational) hasIrrational = true;
            if (profile.mult >= topMult) { topMult = profile.mult; topTag = profile.tag; }

            if (node instanceof NumberNode) basePower += Math.max(1, Math.abs(node.emitValue()));
            else if (node.type === 'pi' || node.type === 'euler') basePower += 2;

            app.connections
                .filter(c => c.toNode === id)
                .forEach(c => stack.push({ id: c.fromNode, depth: depth + 1 }));
        }

        if (!visited.size || basePower <= 0) {
            return { basePayout: 0, tag: 'Sem entrada', formula: '—', uniqueCount: 0, hasIrrational: false, mult: 0 };
        }

        let typeBonus = 1;
        uniqueTypes.forEach(type => { typeBonus *= (cfg.DELIVERY_PROFILES[type]?.mult || 1.2); });
        const chainBonus = 1 + 0.35 * Math.max(0, uniqueTypes.size - 1) + 0.2 * Math.max(0, maxDepth - 1);
        const totalMult = Math.min(typeBonus * chainBonus, 1e12);
        const formula = converterNode && converterNode.type === 'result'
            ? getInputExpr(converterNodeId, 'in', new Set())
            : buildFormula(converterNodeId);

        return {
            basePayout: basePower * totalMult,
            tag: uniqueTypes.size > 1 ? `${topTag} (${uniqueTypes.size}×)` : topTag,
            formula,
            uniqueCount: uniqueTypes.size,
            hasIrrational,
            mult: totalMult
        };
    };

    /* ---------- Reconhecimento da fórmula entregue no nó Pedidos ---------- */
    const ANY_ORDER = new Set(['add', 'multiply', 'average', 'minimum', 'maximum']);

    const makeTree = (op, args) => {
        // (a + b) + c e a + (b + c) viram a mesma soma de três termos; o mesmo vale para o produto
        const terms = op === 'add' || op === 'multiply' ? args.flatMap(arg => (arg.op === op ? arg.args : [arg])) : args;
        const keys = terms.map(term => term.key);
        if (ANY_ORDER.has(op)) keys.sort();
        return { op, args: terms, key: `${op}(${keys.join(';')})` };
    };

    // Árvore da expressão ligada à porta, ou null se faltar alguma entrada
    const inputTree = (nodeId, port) => {
        const conn = app.inputConnection(nodeId, port);
        const node = conn && app.nodes.get(conn.fromNode);
        if (!node) return null;
        if (node instanceof NumberNode) return { op: 'number', args: [], key: String(node.emitValue()) };
        if (node.type === 'pi' || node.type === 'euler') return makeTree(node.type, []);
        const unary = ['sqrt', 'absolute', 'round', 'sine', 'cosine', 'tangent'].includes(node.type);
        const ports = node.inputPorts?.() ?? (unary ? ['in'] : Array.from({ length: node.inputCount || 2 }, (_, i) => `in${i + 1}`));
        const args = ports.map(name => inputTree(node.id, name));
        if (args.includes(null)) return null;
        const op = node.type === 'operation' ? node.operationType : node.type === 'vectorOperation' ? `vector_${node.shape}` : node.type;
        // a − b − c é (a − b) − c
        if (op === 'subtract' || op === 'divide') return args.reduce((left, right) => makeTree(op, [left, right]));
        return makeTree(op, args);
    };

    // Tenta casar o padrão com a árvore; `vars` guarda a expressão de cada letra já usada
    function* matchPattern(pattern, tree, vars = {}) {
        if (typeof pattern === 'string') {
            if (!(pattern in vars)) yield { ...vars, [pattern]: tree.key };
            else if (vars[pattern] === tree.key) yield vars;
            return;
        }
        const [op, ...args] = pattern;
        if (op !== tree.op) return;
        if (!ANY_ORDER.has(op)) { yield* matchArgs(args, tree.args, vars, false, false); return; }
        // Subexpressões primeiro: descartam cedo o que não serve. Termos a mais cabem em uma variável
        const isVariable = arg => typeof arg === 'string';
        yield* matchArgs([...args.filter(arg => !isVariable(arg)), ...args.filter(isVariable)], tree.args, vars, true, args.some(isVariable));
    }

    function* matchArgs(patterns, trees, vars, anyOrder, allowExtra) {
        if (!patterns.length) {
            if (!trees.length || allowExtra) yield vars;
            return;
        }
        const options = anyOrder ? trees.length : Math.min(1, trees.length);
        for (let i = 0; i < options; i += 1) {
            const rest = trees.filter((_, index) => index !== i);
            for (const next of matchPattern(patterns[0], trees[i], vars)) {
                yield* matchArgs(patterns.slice(1), rest, next, anyOrder, allowExtra);
            }
        }
    }

    // Todos os pedidos que a fórmula ligada ao nó atende, do mais fácil ao mais difícil
    const matchOrders = orderNodeId => remember('orders', orderNodeId, () => {
        const tree = inputTree(orderNodeId, 'in');
        return tree ? cfg.ORDERS.filter(order => !matchPattern(order.pattern, tree).next().done) : [];
    });

    const updateSymbolicPreviews = (nodes = app.nodes) => {
        const changed = [];
        const showInput = (element, nodeId, port, empty) => {
            const connected = Boolean(app.inputConnection(nodeId, port));
            if (connected) showFormula(element, getInputLatex(nodeId, port, new Set()), getInputExpr(nodeId, port, new Set()), changed);
            else showFormula(element, null, empty, changed);
        };
        nodes.forEach(node => {
            // Fora da câmera, atualiza quando o nó aparecer
            if (node.onScreen === false) return;
            if (node.type === 'result') {
                showInput(document.getElementById(`prev_in_${node.id}`), node.id, 'in', '—');
                return;
            }
            if (node.type === 'order') {
                const matches = matchOrders(node.id);
                const order = matches.filter(item => !game.completedOrders.has(item.id)).pop() || matches.at(-1);
                const connected = app.connections.some(c => c.toNode === node.id);
                node.element.querySelector('.order-target-title').textContent = order?.title
                    || (connected ? 'Nenhum pedido com essa fórmula' : 'Conecte uma fórmula');
                showFormula(node.element.querySelector('.order-target-hint'), order?.latex ?? null, order?.latex || 'Veja o menu Pedidos', changed);
                showInput(node.element.querySelector('.order-formula'), node.id, 'in', '—');

                const done = order && game.completedOrders.has(order.id);
                const { required } = order ? state.getOrderGoal(order) : { required: 1 };
                const delivered = done ? required : order ? state.getOrderProgress(order.id) : 0;
                const progText = node.element.querySelector('.order-progress-text');
                if (done) progText.innerHTML = inlineIcon('check');
                else if (!order) progText.textContent = '';
                else progText.textContent = delivered >= required ? 'Resgatar no menu!' : `${fmt(delivered)}/${fmt(required)}`;
                node.element.querySelector('.order-progress-bar').style.width = `${Math.min(100, (delivered / required) * 100)}%`;
                return;
            }
            node.element.querySelectorAll('.port-preview.preview-out').forEach(el => {
                showFormula(el, buildLatex(node.id), buildFormula(node.id), changed);
            });
            node.element.querySelectorAll('.port-preview.preview-in').forEach(el => {
                showInput(el, node.id, el.id.replace('prev_', '').replace(`_${node.id}`, ''), '—');
            });
        });
        // Fórmulas altas mudam a altura do nó e, com ela, a posição das portas
        if (!changed.length) return;
        fitFormulas(changed);
        app.drawLines();
    };

    window.GameFormulas = { buildFormula, buildLatex, mathHtml, fitFormula, fitFormulas, clearMemo, analyzeDelivery, matchOrders, updateSymbolicPreviews };
})();
