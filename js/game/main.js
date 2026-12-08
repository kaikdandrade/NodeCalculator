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
                <button class="${NODE_ACTION_BTN_CLASS}" type="button" data-action="upgrade-value" title="Aumentar em +1 o valor emitido por este nó">
                    <span>+1 Valor</span>
                    <small class="font-mono text-[9px] font-bold text-[#f59e0b]">${money(uCost)}</small>
                </button>
                <button class="${NODE_ACTION_BTN_CLASS}" type="button" data-action="add-output" title="Adicionar mais uma saída (somente com Gemas)"${maxedOutputs ? ' disabled' : ''}>
                    <span>+1 Saída</span>
                    <small class="font-mono text-[9px] font-bold text-[#38bdf8]">${maxedOutputs ? 'Máx' : `${oCost} 💎`}</small>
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
            if (!state.spend(cost)) { app.showToast(`Upgrade de valor custa ${money(cost)}.`); return; }
            this.valueLevel = (this.valueLevel || 0) + 1;
            app.calculateGraph();
            ui.refreshUI();
        });
        this.element.querySelector('[data-action="add-output"]')?.addEventListener('click', event => {
            event.stopPropagation();
            this.resizeOutputs(this.outputCount + 1);
        });
    };

    NumberNode.prototype.emitValue = function () {
        const base = state.numberValue() + (this.valueLevel || 0);
        return this.type === 'decimal' ? base * 1.5 : base;
    };

    const originalNumberResize = NumberNode.prototype.resizeOutputs;
    NumberNode.prototype.resizeOutputs = function (count, silent = false) {
        if (count > this.outputCount && !app.isRestoring && !game.free) {
            const cost = state.outputGemCost(this);
            if (!state.spendGems(cost)) { app.showToast(`Nova saída custa ${cost} 💎.`); return; }
        } else if (count < this.outputCount && count >= 1 && !app.isRestoring && !game.free) {
            game.gems += Math.max(1, Math.floor(state.outputGemCost({ outputCount: this.outputCount - 1 }) * cfg.REFUND));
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
                    <small class="font-mono text-[9px] font-bold text-[#38bdf8]">${maxed ? 'Máx' : `${cost} 💎`}</small>
                </button>
            </div>`;
        return html.replace(/<div class="node-footer[\s\S]*<\/div>\s*$/, customFooter);
    };

    const originalOpResize = OperationNode.prototype.resizeInputs;
    OperationNode.prototype.resizeInputs = function (count, silent = false) {
        if (count > this.inputCount && !app.isRestoring && !game.free) {
            const cost = state.inputGemCost(this);
            if (!state.spendGems(cost)) { app.showToast(`Nova entrada custa ${cost} 💎.`); return; }
        } else if (count < this.inputCount && count >= 2 && !app.isRestoring && !game.free) {
            game.gems += Math.max(1, Math.floor(state.inputGemCost({ inputCount: this.inputCount - 1 }) * cfg.REFUND));
        }
        originalOpResize.call(this, count, silent);
        ui.refreshUI();
    };

    /* ---------- Hooks no Engine (Compra, Tier, Zoom, Seleção, Fórmulas) ---------- */
    const originalGhostDrag = app.startGhostDrag.bind(app);
    app.startGhostDrag = (event, type) => {
        if (!state.isUnlocked(type)) {
            app.showToast(`🔒 Desbloqueie o Tier ${state.nodeTier(type)} para usar "${cfg.GAME_LABELS[type] || type}".`);
            return;
        }
        originalGhostDrag(event, type);
    };

    const originalCreate = app.createNode.bind(app);
    app.createNode = (type, x, y, options = {}) => {
        if (!app.isRestoring && !game.free) {
            if (!state.isUnlocked(type)) {
                app.showToast(`🔒 Desbloqueie o Tier ${state.nodeTier(type)} primeiro.`);
                return null;
            }
            const price = state.nodePrice(type);
            if (!state.spend(price)) {
                app.showToast(`Dinheiro insuficiente: ${money(price)} necessários.`);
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
        if (nodes.some(data => !state.isUnlocked(data.type))) {
            app.showToast('Alguns nós copiados pertencem a um Tier bloqueado.');
            return;
        }
        const extra = {};
        const total = nodes.reduce((sum, data) => {
            extra[data.type] = extra[data.type] || 0;
            const price = state.nodePrice(data.type, extra[data.type]);
            extra[data.type] += 1;
            return sum + price;
        }, 0);
        if (!state.spend(total)) { app.showToast(`Colar custa ${money(total)}.`); return; }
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
            app.showToast(`Reembolso de ${money(refund)}.`);
        }
        ui.refreshUI();
    };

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
        delBtn.textContent = `Excluir (${count})`;
    };

    const originalCalculateGraph = app.calculateGraph.bind(app);
    app.calculateGraph = () => {
        originalCalculateGraph();
        formulas.updateSymbolicPreviews();
    };

    const originalRenderFavorites = app.renderFavorites.bind(app);
    app.renderFavorites = () => {
        originalRenderFavorites();
        ui.refreshUI();
    };

    /* ---------- Propagação Real de Fluxo (Evento na Chegada) ---------- */
    const SOURCE_TYPES = new Set(['number', 'decimal', 'pi', 'euler']);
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
        const color = sourceNode.type === 'pi' || sourceNode.type === 'euler'
            ? '#a855f7'
            : CATEGORY_COLORS[sourceNode.category()];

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

            ui.floatText(node, `+${money(earned)}`);
            if (Math.random() < state.gemDropChance()) {
                game.gems += 1;
                ui.floatText(node, '+1 💎', true, -24);
            }
            ui.pulseNode(node);
            ui.refreshUI();
            return;
        }

        if (node.type === 'order') {
            const info = formulas.evaluateOrderInput(node.id);
            if (info.matches && info.order) {
                const res = state.recordOrderDelivery(info.order);
                if (res.incremented) {
                    ui.pulseNode(node);
                    ui.floatText(node, '+1');
                    if (res.justCompleted) {
                        app.showToast(`Pedido "${info.order.title}" completo! Resgate a recompensa no menu Pedidos.`);
                    }
                }
            }
            formulas.updateSymbolicPreviews();
            ui.refreshUI();
            return;
        }

        // Nó intermediário processa e envia adiante quando todas as entradas chegam
        emitFromNode(node.id);
    };

    const tick = () => {
        app.calculateGraph();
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
        if (Date.now() < game.overclockCooldownUntil) ui.refreshUI();
    }, 1000);
    window.addEventListener('beforeunload', state.save);
    ui.refreshUI();
    setTimeout(tick, state.tickMs());
})();
