'use strict';

(() => {
    const app = window.app;
    const cfg = window.GameConfig;
    const state = window.GameState;

    const wrapExpr = expr => (/^[+-]?[\d.,]+$|^[πe]$|^√[\d.,πe]+$|^\|.*\|$|^[a-zA-ZÀ-ÿ]+\(.*\)$/.test(expr) ? expr : `(${expr})`);

    const getInputExpr = (nodeId, port, seen) => {
        const conn = app.connections.find(c => c.toNode === nodeId && c.toPort === port);
        if (!conn) return '0';
        return buildFormula(conn.fromNode, conn.fromPort, seen);
    };

    const buildFormula = (nodeId, port = 'out', seen = new Set()) => {
        if (seen.has(nodeId)) return '∞';
        const node = app.nodes.get(nodeId);
        if (!node) return '0';
        const nextSeen = new Set(seen);
        nextSeen.add(nodeId);

        if (node instanceof NumberNode) return node.format(node.emitValue());
        if (node.type === 'pi') return 'π';
        if (node.type === 'euler') return 'e';

        if (node.type === 'operation') {
            const sym = { add: '+', subtract: '−', multiply: '×', divide: '÷' }[node.operationType] || '+';
            const parts = Array.from({ length: node.inputCount }, (_, i) => getInputExpr(nodeId, `in${i + 1}`, nextSeen));
            return parts.map((p, i) => (i > 0 && sym !== '+' ? wrapExpr(p) : p)).join(` ${sym} `);
        }

        const in1 = getInputExpr(nodeId, 'in1', nextSeen);
        const in2 = getInputExpr(nodeId, 'in2', nextSeen);
        const inVal = getInputExpr(nodeId, 'in', nextSeen);

        switch (node.type) {
            case 'average':    return `(${in1} + ${in2}) / 2`;
            case 'minimum':    return `min(${in1}, ${in2})`;
            case 'maximum':    return `max(${in1}, ${in2})`;
            case 'modulo':     return `${wrapExpr(in1)} mod ${wrapExpr(in2)}`;
            case 'power':      return `${wrapExpr(in1)}^${wrapExpr(in2)}`;
            case 'root':       return `${wrapExpr(in2)}√${wrapExpr(in1)}`;
            case 'percentage': return `${wrapExpr(in1)} × ${wrapExpr(in2)}%`;
            case 'log':        return `log_${wrapExpr(in2)}(${in1})`;
            case 'sqrt':       return `√${wrapExpr(inVal)}`;
            case 'absolute':   return `|${inVal}|`;
            case 'round':      return `≈(${inVal})`;
            case 'sine':       return `sen(${inVal})`;
            case 'cosine':     return `cos(${inVal})`;
            case 'tangent':    return `tan(${inVal})`;
            case 'area':       return `Área(${node.shape || 'circle'})`;
            case 'perimeter':  return `Perím(${node.shape || 'circle'})`;
            case 'volume':     return `Vol(${node.shape || 'sphere'})`;
            case 'hypotenuse': return `√(${wrapExpr(in1)}² + ${wrapExpr(in2)}²)`;
            case 'distance2d': {
                const x1 = getInputExpr(nodeId, 'x1', nextSeen);
                const y1 = getInputExpr(nodeId, 'y1', nextSeen);
                const x2 = getInputExpr(nodeId, 'x2', nextSeen);
                const y2 = getInputExpr(nodeId, 'y2', nextSeen);
                return `d((${x1},${y1}),(${x2},${y2}))`;
            }
            default: return inVal;
        }
    };

    const getInputHtml = (nodeId, port, seen) => {
        const conn = app.connections.find(c => c.toNode === nodeId && c.toPort === port);
        if (!conn) return '0';
        return buildFormulaHTML(conn.fromNode, conn.fromPort, seen);
    };

    const buildFormulaHTML = (nodeId, port = 'out', seen = new Set()) => {
        if (seen.has(nodeId)) return '∞';
        const node = app.nodes.get(nodeId);
        if (!node) return '0';
        const nextSeen = new Set(seen);
        nextSeen.add(nodeId);

        if (node instanceof NumberNode) return escapeHtml(node.format(node.emitValue()));
        if (node.type === 'pi') return 'π';
        if (node.type === 'euler') return 'e';

        if (node.type === 'operation') {
            if (node.operationType === 'divide') {
                const parts = Array.from({ length: node.inputCount }, (_, i) => getInputHtml(nodeId, `in${i + 1}`, nextSeen));
                return parts.reduce((acc, cur) => fractionHtml(acc, cur));
            }
            const sym = { add: '+', subtract: '−', multiply: '×' }[node.operationType] || '+';
            const parts = Array.from({ length: node.inputCount }, (_, i) => getInputHtml(nodeId, `in${i + 1}`, nextSeen));
            return parts.join(` ${sym} `);
        }

        const in1 = getInputHtml(nodeId, 'in1', nextSeen);
        const in2 = getInputHtml(nodeId, 'in2', nextSeen);
        const inVal = getInputHtml(nodeId, 'in', nextSeen);

        switch (node.type) {
            case 'average':    return fractionHtml(`${in1} + ${in2}`, '2');
            case 'minimum':    return `min(${in1}, ${in2})`;
            case 'maximum':    return `max(${in1}, ${in2})`;
            case 'modulo':     return `${in1} mod ${in2}`;
            case 'power':      return `${in1}<sup>${in2}</sup>`;
            case 'root':       return `<sup>${in2}</sup>√${in1}`;
            case 'percentage': return `${in1} × ${in2}%`;
            case 'log':        return `log<sub>${in2}</sub>(${in1})`;
            case 'sqrt':       return `√${inVal}`;
            case 'absolute':   return `|${inVal}|`;
            case 'round':      return `≈(${inVal})`;
            case 'sine':       return `sen(${inVal})`;
            case 'cosine':     return `cos(${inVal})`;
            case 'tangent':    return `tan(${inVal})`;
            case 'area':       return `Área(${escapeHtml(node.shape || 'circle')})`;
            case 'perimeter':  return `Perím(${escapeHtml(node.shape || 'circle')})`;
            case 'volume':     return `Vol(${escapeHtml(node.shape || 'sphere')})`;
            case 'hypotenuse': return `√(${in1}² + ${in2}²)`;
            case 'distance2d': {
                const x1 = getInputHtml(nodeId, 'x1', nextSeen);
                const y1 = getInputHtml(nodeId, 'y1', nextSeen);
                const x2 = getInputHtml(nodeId, 'x2', nextSeen);
                const y2 = getInputHtml(nodeId, 'y2', nextSeen);
                return `d((${x1},${y1}),(${x2},${y2}))`;
            }
            default: return inVal;
        }
    };

    const analyzeDelivery = converterNodeId => {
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

            if (node instanceof NumberNode) basePower += Math.max(1, node.emitValue());
            else if (node.type === 'pi' || node.type === 'euler') basePower += 2;

            app.connections
                .filter(c => c.toNode === id)
                .forEach(c => stack.push({ id: c.fromNode, depth: depth + 1 }));
        }

        if (!visited.size || basePower <= 0) {
            return { payout: 0, tag: 'Sem entrada', formula: '—', uniqueCount: 0, hasIrrational: false, mult: 0 };
        }

        let typeBonus = 1;
        uniqueTypes.forEach(type => { typeBonus *= (cfg.DELIVERY_PROFILES[type]?.mult || 1.2); });
        const chainBonus = 1 + 0.35 * Math.max(0, uniqueTypes.size - 1) + 0.2 * Math.max(0, maxDepth - 1);
        const totalMult = Math.min(typeBonus * chainBonus, 1e12);
        const payout = basePower * totalMult * state.moneyMult();
        const formula = converterNode && converterNode.type === 'result'
            ? getInputExpr(converterNodeId, 'in', new Set())
            : buildFormula(converterNodeId);

        return {
            payout,
            tag: uniqueTypes.size > 1 ? `${topTag} (${uniqueTypes.size}×)` : topTag,
            formula,
            uniqueCount: uniqueTypes.size,
            hasIrrational,
            mult: totalMult
        };
    };

    const evaluateOrderInput = orderNodeId => {
        const hasInput = app.connections.some(c => c.toNode === orderNodeId && c.toPort === 'in');
        const types = new Set();
        const opTypes = new Set();
        if (hasInput) {
            const visited = new Set();
            const stack = app.connections.filter(c => c.toNode === orderNodeId).map(c => c.fromNode);
            while (stack.length) {
                const id = stack.pop();
                if (visited.has(id)) continue;
                visited.add(id);
                const n = app.nodes.get(id);
                if (!n) continue;
                types.add(n.type);
                if (n.type === 'operation' && n.operationType) opTypes.add(n.operationType);
                app.connections.filter(c => c.toNode === id).forEach(c => stack.push(c.fromNode));
            }
        }
        const formula = hasInput ? getInputExpr(orderNodeId, 'in', new Set()) : '—';
        const formulaHtml = hasInput ? getInputHtml(orderNodeId, 'in', new Set()) : '—';
        const order = state.getActiveOrder();
        const matches = Boolean(order && hasInput && order.match({ types, opTypes, formula }));
        return { hasInput, types, opTypes, formula, formulaHtml, order, matches };
    };

    const updateSymbolicPreviews = () => {
        app.nodes.forEach(node => {
            if (node.type === 'result') {
                const formula = getInputExpr(node.id, 'in', new Set());
                const formulaHtml = getInputHtml(node.id, 'in', new Set());
                const prevIn = document.getElementById(`prev_in_${node.id}`);
                const resEl = node.element.querySelector('.res-display');
                const hasInput = app.connections.some(c => c.toNode === node.id && c.toPort === 'in');
                const shown = hasInput ? formula : '0';
                if (prevIn) { prevIn.textContent = hasInput ? formula : '—'; prevIn.title = shown; }
                if (resEl) {
                    if (hasInput) resEl.innerHTML = formulaHtml;
                    else resEl.textContent = '0';
                    resEl.title = shown;
                }
                return;
            }
            if (node.type === 'order') {
                const info = evaluateOrderInput(node.id);
                const titleEl = node.element.querySelector('.order-target-title');
                const hintEl = node.element.querySelector('.order-target-hint');
                const formEl = node.element.querySelector('.order-formula');
                const progText = node.element.querySelector('.order-progress-text');
                const progBar = node.element.querySelector('.order-progress-bar');
                if (titleEl) titleEl.textContent = info.order ? info.order.title : 'Todos concluídos!';
                if (hintEl) hintEl.textContent = info.order ? `Fórmula: ${info.order.hint}` : 'Sem pedidos pendentes';
                if (formEl) {
                    if (info.hasInput) formEl.innerHTML = info.formulaHtml;
                    else formEl.textContent = '—';
                    formEl.title = info.formula;
                }
                if (progText && progBar) {
                    if (info.order) {
                        const delivered = state.getOrderProgress(info.order.id);
                        const pct = Math.min(100, (delivered / info.order.required) * 100);
                        progText.textContent = delivered >= info.order.required
                            ? 'Resgatar no menu!'
                            : `${fmt(delivered)}/${fmt(info.order.required)}`;
                        progBar.style.width = `${pct}%`;
                    } else {
                        progText.textContent = '✓';
                        progBar.style.width = '100%';
                    }
                }
                return;
            }
            node.element.querySelectorAll('.port-preview.preview-out').forEach(el => {
                const formula = buildFormula(node.id);
                el.textContent = formula;
                el.title = formula;
            });
            node.element.querySelectorAll('.port-preview.preview-in').forEach(el => {
                const port = el.id.replace('prev_', '').replace(`_${node.id}`, '');
                const hasConn = app.connections.some(c => c.toNode === node.id && c.toPort === port);
                const formula = hasConn ? getInputExpr(node.id, port, new Set()) : '—';
                el.textContent = formula;
                el.title = formula;
            });
        });
    };

    window.GameFormulas = { buildFormula, buildFormulaHTML, analyzeDelivery, evaluateOrderInput, updateSymbolicPreviews };
})();
