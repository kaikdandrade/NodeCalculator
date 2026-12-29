'use strict';

(() => {
    const app = window.app;
    const cfg = window.GameConfig;
    const state = window.GameState;
    const formulas = window.GameFormulas;
    const ui = window.GameUI;
    const { game } = state;

    /* ---------- Hooks nos Nós (Gerador e Processador) ---------- */
    const originalNumberRender = NumberNode.prototype.renderContent;
    NumberNode.prototype.renderContent = function () {
        const uCost = state.nodeUpgradeCost(this);
        const oCost = state.outputGemCost(this);
        const maxedOutputs = this.outputCount >= 4;
        return `${originalNumberRender.call(this)}
            <div class="${NODE_FOOTER_CLASS}">
                <button class="${NODE_ACTION_BTN_CLASS}" type="button" data-action="upgrade-value" title="Aumentar em +0,5 o valor emitido por este nó">
                    <span>+0,5 Valor</span>
                    <small class="font-mono text-[9px] font-bold text-[#f59e0b]">${fmt(uCost)}</small>
                </button>
                <button class="${NODE_ACTION_BTN_CLASS}" type="button" data-action="add-output" title="Adicionar mais uma saída (somente com Gemas)"${maxedOutputs ? ' disabled' : ''}>
                    <span>+1 Saída</span>
                    <small class="font-mono text-[9px] font-bold text-[#38bdf8]">${maxedOutputs ? 'Máx' : gemLabel(oCost)}</small>
                </button>
            </div>`;
    };

    const originalNumberBind = NumberNode.prototype.bindContentEvents;
    NumberNode.prototype.bindContentEvents = function () {
        this.valueLevel = this.valueLevel || 0;
        originalNumberBind.call(this);
        this.element.querySelector('[data-action="upgrade-value"]')?.addEventListener('click', event => {
            event.stopPropagation();
            const cost = state.nodeUpgradeCost(this);
            if (!state.spend(cost)) { app.showToast(`Upgrade de valor custa ${fmt(cost)}.`); return; }
            this.valueLevel = (this.valueLevel || 0) + 1;
            app.calculateGraph();
            ui.refreshUI();
        });
        this.element.querySelector('[data-action="add-output"]')?.addEventListener('click', event => {
            event.stopPropagation();
            this.resizeOutputs(this.outputCount + 1);
        });
    };

    NumberNode.prototype.baseValue = function () {
        return state.numberValue() + (this.valueLevel || 0) * 0.5;
    };

    const originalNumberResize = NumberNode.prototype.resizeOutputs;
    NumberNode.prototype.resizeOutputs = function (count, silent = false) {
        if (count > this.outputCount && !app.isRestoring && !game.free) {
            const cost = state.outputGemCost(this);
            if (!state.spendGems(cost)) { app.showToast(`Nova saída custa ${cost} gemas.`); return; }
        }
        originalNumberResize.call(this, count, silent);
        ui.refreshUI();
    };

    const originalOpRender = OperationNode.prototype.renderContent;
    OperationNode.prototype.renderContent = function () {
        const html = originalOpRender.call(this);
        const maxed = this.inputCount >= 4;
        const minReached = this.inputCount <= 2;
        const cost = state.inputGemCost(this);
        const customFooter = `
            <div class="${NODE_FOOTER_CLASS}">
                <button class="${NODE_ACTION_BTN_CLASS}" type="button" data-action="remove-input" title="Remover uma entrada"${minReached ? ' disabled' : ''}>
                    <span>−1 Entrada</span>
                </button>
                <button class="${NODE_ACTION_BTN_CLASS}" type="button" data-action="add-input" title="Adicionar mais uma entrada (somente com Gemas)"${maxed ? ' disabled' : ''}>
                    <span>+1 Entrada</span>
                    <small class="font-mono text-[9px] font-bold text-[#38bdf8]">${maxed ? 'Máx' : gemLabel(cost)}</small>
                </button>
            </div>`;
        return html.replace(/<div class="node-footer[\s\S]*<\/div>\s*$/, customFooter);
    };

    const originalOpResize = OperationNode.prototype.resizeInputs;
    OperationNode.prototype.resizeInputs = function (count, silent = false) {
        if (count > this.inputCount && !app.isRestoring && !game.free) {
            const cost = state.inputGemCost(this);
            if (!state.spendGems(cost)) { app.showToast(`Nova entrada custa ${cost} gemas.`); return; }
        }
        originalOpResize.call(this, count, silent);
        ui.refreshUI();
    };

    NodeComponent.prototype.isVariantOwned = function (variant) { return state.ownsVariant(this.type, variant); };

    /* ---------- Hooks no Engine (Compra, Zoom, Seleção, Fórmulas) ---------- */
    const originalGhostDrag = app.startGhostDrag.bind(app);
    app.startGhostDrag = (event, type) => {
        if (!state.ownsMachine(type)) {
            ui.openShop(type);
            return;
        }
        originalGhostDrag(event, type);
    };

    const originalCreate = app.createNode.bind(app);
    app.createNode = (type, x, y, options = {}) => {
        if (!app.isRestoring && !game.free) {
            if (!state.ownsMachine(type)) {
                app.showToast(`Compre "${cfg.GAME_LABELS[type]}" na Loja primeiro.`);
                return null;
            }
            const price = state.nodePrice(type);
            if (!state.spend(price)) {
                app.showToast(`Dinheiro insuficiente: ${fmt(price)} necessários.`);
                return null;
            }
        }
        const node = originalCreate(type, x, y, options);
        ui.refreshUI();
        return node;
    };

    const originalPaste = app.paste.bind(app);
    app.paste = () => {
        const nodes = app.clipboard?.nodes || [];
        if (!nodes.length) return originalPaste();
        if (nodes.some(data => !state.ownsMachine(data.type))) {
            app.showToast('Alguns nós copiados ainda não foram comprados na Loja.');
            return;
        }
        const extra = {};
        const total = nodes.reduce((sum, data) => {
            extra[data.type] = extra[data.type] || 0;
            const price = state.nodePrice(data.type, extra[data.type]);
            extra[data.type] += 1;
            return sum + price;
        }, 0);
        if (!state.spend(total)) { app.showToast(`Colar custa ${fmt(total)}.`); return; }
        game.free = true;
        try { originalPaste(); } finally { game.free = false; ui.refreshUI(); }
    };

    const originalDelete = app.deleteSelected.bind(app);
    app.deleteSelected = quiet => {
        const selected = [...app.selectedNodes];
        let refund = 0;
        const removed = {};
        selected.forEach(node => {
            removed[node.type] = (removed[node.type] || 0) + 1;
            refund += Math.floor(state.nodePrice(node.type, -removed[node.type]) * cfg.REFUND);
        });
        originalDelete(quiet);
        if (refund > 0) {
            game.money += refund;
            app.showToast(`Reembolso de ${fmt(refund)}.`);
        }
        ui.refreshUI();
    };

    // Sem desfazer, o histórico só gastaria tempo e memória copiando a fábrica a cada mudança
    app.commitHistory = () => {};
    app.undo = () => app.showToast('Desfazer está desativado no modo jogo.');
    app.redo = () => app.showToast('Refazer está desativado no modo jogo.');

    const originalApplyTransform = app.applyTransform.bind(app);
    app.applyTransform = () => {
        originalApplyTransform();
        const zoomBtn = ui.bottomRightDock.querySelector('#utilZoomReset');
        if (zoomBtn) zoomBtn.textContent = `${Math.round(app.scale * 100)}%`;
    };

    const originalUpdateSelection = app.updateSelectionUI.bind(app);
    app.updateSelectionUI = () => {
        originalUpdateSelection();
        const delBtn = ui.bottomRightDock.querySelector('#utilDelete');
        if (!delBtn) return;
        const count = app.selectedNodes.size;
        delBtn.classList.toggle('hidden', count === 0);
        delBtn.classList.toggle('flex', count > 0);
    };

    const originalCalculateGraph = app.calculateGraph.bind(app);
    app.calculateGraph = () => {
        formulas.clearMemo();
        originalCalculateGraph();
        formulas.updateSymbolicPreviews();
    };

    const originalNodesEntered = app.nodesEnteredScreen.bind(app);
    app.nodesEnteredScreen = nodes => {
        originalNodesEntered(nodes);
        formulas.updateSymbolicPreviews(nodes);
        ui.refreshUI();
    };

    /* ---------- Propagação Real de Fluxo (Evento na Chegada) ---------- */
    const SOURCE_TYPES = new Set(['number', 'pi', 'euler']);
    const pendingArrivals = new Map();
    const recentEarnings = [];

    const updateRollingIncome = () => {
        const cutoff = Date.now() - 3000;
        while (recentEarnings.length && recentEarnings[0].time < cutoff) recentEarnings.shift();
        const total = recentEarnings.reduce((sum, item) => sum + item.amount, 0);
        game.lastIncome = total / 3;
    };

    const emitFromNode = nodeId => {
        const sourceNode = app.nodes.get(nodeId);
        if (!sourceNode) return;
        const speedPxPerSec = Math.round(240 * (1000 / state.tickMs()));
        const color = app.wireColor(sourceNode);

        app.connections
            .filter(conn => conn.fromNode === nodeId)
            .forEach(conn => {
                const formula = formulas.buildFormula(conn.fromNode, conn.fromPort);
                app.spawnWirePacket(
                    conn.id,
                    formula.length,
                    color,
                    speedPxPerSec,
                    () => handlePacketArrival(conn.toNode, conn.toPort)
                );
            });
    };

    const handlePacketArrival = (nodeId, port) => {
        const node = app.nodes.get(nodeId);
        if (!node) return;

        const requiredPorts = new Set(
            app.connections.filter(c => c.toNode === nodeId).map(c => c.toPort)
        );
        if (!requiredPorts.size) return;

        let arrived = pendingArrivals.get(nodeId);
        if (!arrived) {
            arrived = new Set();
            pendingArrivals.set(nodeId, arrived);
        }
        arrived.add(port);

        for (const req of requiredPorts) {
            if (!arrived.has(req)) return;
        }
        arrived.clear();

        if (node.type === 'order') {
            const deliveries = formulas.matchOrders(node.id)
                .map(order => ({ order, ...state.recordOrderDelivery(order) }))
                .filter(delivery => delivery.incremented);
            if (deliveries.length) {
                ui.pulseNode(node);
                ui.floatText(node, '+1');
            }
            deliveries.filter(delivery => delivery.stageDone).forEach(({ order, stageDone }) => {
                app.showToast(state.isOrderReadyToClaim(order)
                    ? `Pedido "${order.title}" completo! Resgate as gemas no menu Pedidos.`
                    : `"${order.title}": etapa ${stageDone}/${cfg.ORDER_STAGES.length} concluída!`);
            });
            formulas.updateSymbolicPreviews([...app.nodes.values()].filter(item => item.type === 'order'));
            ui.refreshUI();
            return;
        }

        if (GEOMETRY_TYPES.has(node.type)) {
            const delivery = formulas.analyzeDelivery(node.id);
            if (!Number.isFinite(delivery.payout) || delivery.payout <= 0) return;

            if (delivery.uniqueCount > game.maxChainTypes) game.maxChainTypes = delivery.uniqueCount;
            if (delivery.hasIrrational) game.irrationalCount = Math.max(game.irrationalCount, 1);

            const earned = Math.min(delivery.payout, 1e33);
            game.money += earned;
            game.totalEarned += earned;
            recentEarnings.push({ time: Date.now(), amount: earned });
            updateRollingIncome();

            ui.floatText(node, `+${fmt(earned)}`);
            ui.pulseNode(node);
            node.onDelivery?.();
            ui.refreshUI();
            return;
        }

        // Nó intermediário processa e envia adiante quando todas as entradas chegam
        node.onDelivery?.();
        emitFromNode(node.id);
    };

    // Os valores não mudam sozinhos: quem altera o grafo ou uma melhoria já chama calculateGraph
    const tick = () => {
        updateRollingIncome();
        app.nodes.forEach(node => {
            if (SOURCE_TYPES.has(node.type)) emitFromNode(node.id);
        });
        ui.refreshUI();
        setTimeout(tick, state.tickMs());
    };

    /* ---------- Inicialização ---------- */
    state.loadSaved();
    setInterval(state.save, 5000);
    setInterval(() => {
        state.tickBoost();
        ui.refreshUI();
    }, 1000);
    window.addEventListener('beforeunload', state.save);
    ui.refreshUI();
    setTimeout(tick, state.tickMs());
})();
