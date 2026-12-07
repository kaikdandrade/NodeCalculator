/* ============================================================
   Node Tycoon — jogo incremental de construção de fluxos.
   Geradores emitem energia, Processadores multiplicam, Conversores geram $.
   ============================================================ */
(() => {
    const app = window.app;
    const SAVE_KEY = 'nodeTycoonSave';

    const BASE_PRICES = {
        number: 10, decimal: 30, pi: 60, euler: 60,
        operation: 15, modulo: 40, power: 750, root: 150, sqrt: 90,
        percentage: 60, log: 200, average: 40, minimum: 30, maximum: 30,
        absolute: 20, round: 20, sine: 120, cosine: 120, tangent: 120,
        area: 300, perimeter: 250, volume: 600, hypotenuse: 200, distance2d: 250,
        result: 50
    };
    const PRICE_GROWTH = 1.15;
    const REFUND = 0.5;

    const TIERS = [
        { level: 1, name: 'Básico', cost: 0, types: ['number', 'operation', 'result'] },
        { level: 2, name: 'Expansão', cost: 120, types: ['decimal', 'percentage', 'average', 'minimum', 'maximum', 'absolute', 'round'] },
        { level: 3, name: 'Alta Energia', cost: 850, types: ['pi', 'euler', 'modulo', 'sqrt', 'root', 'sine', 'cosine', 'tangent'] },
        { level: 4, name: 'Reatores', cost: 4500, types: ['power', 'log', 'area', 'perimeter', 'volume', 'hypotenuse', 'distance2d'] }
    ];

    const GAME_LABELS = {
        number: 'Gerador',
        decimal: 'Gerador 1.5×',
        pi: 'Núcleo π',
        euler: 'Núcleo e',
        operation: 'Processador',
        modulo: 'Filtro Mod',
        power: 'Reator xʸ',
        root: 'Raiz N',
        sqrt: 'Redutor √',
        percentage: 'Bônus %',
        log: 'Compressor Log',
        average: 'Estabilizador',
        minimum: 'Limitador Mín',
        maximum: 'Pico Máx',
        absolute: 'Inversor +',
        round: 'Arredondador',
        sine: 'Onda Sen',
        cosine: 'Onda Cos',
        tangent: 'Onda Tan',
        area: 'Campo Área',
        perimeter: 'Campo Perímetro',
        volume: 'Núcleo Volume',
        hypotenuse: 'Vetor c²',
        distance2d: 'Radar 2D',
        result: 'Conversor $'
    };

    const UPGRADES = {
        value:      { name: 'Potência Base',  desc: 'Todos os geradores emitem +1',  base: 25,  growth: 1.7 },
        speed:      { name: 'Velocidade',     desc: 'Ciclos 12% mais rápidos',        base: 60,  growth: 1.9, max: 15 },
        multiplier: { name: 'Multiplicador',  desc: 'Lucro ×1,25 por nível',          base: 250, growth: 2.4 }
    };

    const GEM_UPGRADES = {
        gemMult: { name: 'Fator Gema',   desc: 'Lucro total ×1,5 por nível',        base: 5, growth: 2 },
        gemDrop: { name: 'Imã de Gemas', desc: '+5% chance de drop de 💎 por ciclo', base: 4, growth: 1.8, max: 7 }
    };

    const QUESTS = [
        { id: 'q1', title: 'Primeiros Lucros',    desc: 'Ganhe $ 25 no total',        gems: 3,  progress: g => g.totalEarned,  target: 25 },
        { id: 'q2', title: 'Fábrica Inicial',     desc: 'Tenha 3 nós no fluxo',       gems: 4,  progress: () => app.nodes.size, target: 3 },
        { id: 'q3', title: 'Energia Máxima',      desc: 'Ative o Overclock (⚡ 2×)',  gems: 5,  progress: g => g.overclockCount, target: 1 },
        { id: 'q4', title: 'Nova Tecnologia',     desc: 'Desbloqueie o Tier 2',       gems: 6,  progress: g => g.unlockedTier, target: 2 },
        { id: 'q5', title: 'Fluxo Lucrativo',     desc: 'Gere $ 100 por ciclo',       gems: 8,  progress: () => lastIncome,     target: 100 },
        { id: 'q6', title: 'Alta Voltagem',       desc: 'Desbloqueie o Tier 3',       gems: 10, progress: g => g.unlockedTier, target: 3 },
        { id: 'q7', title: 'Magnata',             desc: 'Ganhe $ 5 mil no total',     gems: 14, progress: g => g.totalEarned,  target: 5000 },
        { id: 'q8', title: 'Reatores Nucleares',  desc: 'Desbloqueie o Tier 4',       gems: 20, progress: g => g.unlockedTier, target: 4 },
        { id: 'q9', title: 'Império Industrial',  desc: 'Gere $ 10 mil por ciclo',    gems: 30, progress: () => lastIncome,     target: 10000 }
    ];

    const OVERCLOCK_DURATION_MS = 10000;
    const OVERCLOCK_COOLDOWN_MS = 25000;
    const BASE_GEM_DROP_CHANCE = 0.15;

    const game = {
        money: 0,
        gems: 0,
        totalEarned: 0,
        prestige: 0,
        levels: { value: 0, speed: 0, multiplier: 0, gemMult: 0, gemDrop: 0 },
        unlockedTier: 1,
        claimedQuests: new Set(),
        overclockCount: 0,
        overclockUntil: 0,
        overclockCooldownUntil: 0,
        free: false
    };

    const nodeTier = type => TIERS.find(tier => tier.types.includes(type))?.level || 1;
    const isUnlocked = type => nodeTier(type) <= game.unlockedTier;
    const numberValue = () => 1 + game.levels.value;
    const tickMs = () => Math.max(150, Math.round(1000 * Math.pow(0.88, game.levels.speed)));
    const isOverclocked = () => Date.now() < game.overclockUntil;
    const prestigeMult = () => Math.pow(1.5, game.prestige);
    const prestigeRequirement = () => Math.ceil(25000 * Math.pow(5, game.prestige));
    const prestigeGemReward = () => 10 + game.prestige * 5;
    const gemDropChance = () => BASE_GEM_DROP_CHANCE + game.levels.gemDrop * 0.05;
    const moneyMult = () => Math.pow(1.25, game.levels.multiplier) * Math.pow(1.5, game.levels.gemMult) * prestigeMult() * (isOverclocked() ? 2 : 1);
    const upgradeCost = key => Math.ceil(UPGRADES[key].base * Math.pow(UPGRADES[key].growth, game.levels[key]));
    const gemUpgradeCost = key => Math.ceil(GEM_UPGRADES[key].base * Math.pow(GEM_UPGRADES[key].growth, game.levels[key]));
    const countType = type => [...app.nodes.values()].filter(node => node.type === type).length;
    const nodePrice = (type, extra = 0) => Math.ceil((BASE_PRICES[type] ?? 50) * Math.pow(PRICE_GROWTH, countType(type) + extra));
    const nodeUpgradeCost = node => Math.ceil(15 * Math.pow(1.5, node.valueLevel || 0));

    const fmt = value => {
        if (!Number.isFinite(value)) return '∞';
        if (Math.abs(value) < 1000) return value.toLocaleString('pt-BR', { maximumFractionDigits: value < 10 ? 2 : 0 });
        const units = ['', 'mil', 'mi', 'bi', 'tri', 'qa', 'qi', 'sx', 'sp', 'oc', 'no', 'dc'];
        let index = 0;
        while (Math.abs(value) >= 1000 && index < units.length - 1) { value /= 1000; index += 1; }
        return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${units[index]}`;
    };
    const money = value => `$ ${fmt(value)}`;

    const spend = amount => {
        if (game.money < amount) return false;
        game.money -= amount;
        refreshUI();
        return true;
    };

    const spendGems = amount => {
        if (game.gems < amount) return false;
        game.gems -= amount;
        refreshUI();
        return true;
    };

    /* ---------- Geradores (Números viram emissores) ---------- */
    const originalRenderContent = NumberNode.prototype.renderContent;
    NumberNode.prototype.renderContent = function () {
        const html = originalRenderContent.call(this);
        const uCost = nodeUpgradeCost(this);
        const oCost = nodePrice(this.type);
        const maxedOutputs = this.outputCount >= 4;
        const btnClass = 'flex-1 min-w-0 flex flex-col items-center justify-center gap-[1px] py-[5px] px-[6px] rounded-[7px] border border-[#3a4b70] bg-[#202d4a] text-[#e8ecff] cursor-pointer text-[10px] font-semibold leading-[1.2] transition-colors enabled:hover:border-[var(--node-accent)] enabled:hover:bg-[#293a5f] disabled:opacity-40 disabled:cursor-not-allowed';
        const customFooter = `
            <div class="node-footer mt-1 pt-[7px] px-[10px] pb-2 flex items-center gap-[6px] bg-[#060a13]/[0.18] border-t border-[#303e5e]/65 rounded-b-[13px]">
                <button class="${btnClass}" type="button" data-action="upgrade-value" title="Aumentar em +1 o valor emitido por este nó">
                    <span>+1 Valor</span>
                    <small class="text-[9px] font-bold text-[#ffd36b]">${money(uCost)}</small>
                </button>
                <button class="${btnClass}" type="button" data-action="add-output" title="Adicionar mais uma saída neste nó"${maxedOutputs ? ' disabled' : ''}>
                    <span>+1 Saída (${this.outputCount}/4)</span>
                    <small class="text-[9px] font-bold text-[#5df2a0]">${maxedOutputs ? 'Máx' : money(oCost)}</small>
                </button>
            </div>`;
        return html.replace(/<div class="node-footer[\s\S]*<\/div>\s*$/, customFooter);
    };

    const originalBind = NumberNode.prototype.bindContentEvents;
    NumberNode.prototype.bindContentEvents = function () {
        this.valueLevel = this.valueLevel || 0;
        originalBind.call(this);
        this.element.querySelectorAll('.node-number-input').forEach(input => {
            input.readOnly = true;
            input.tabIndex = -1;
            input.value = this.format(this.emitValue());
            input.title = 'Valor fixo — use "+1 Valor" para aumentar';
        });
        this.element.querySelector('[data-action="upgrade-value"]')?.addEventListener('click', event => {
            event.stopPropagation();
            const cost = nodeUpgradeCost(this);
            if (!spend(cost)) { app.showToast(`Upgrade de valor custa ${money(cost)}.`); return; }
            this.valueLevel = (this.valueLevel || 0) + 1;
            app.calculateGraph();
            refreshUI();
        });
        this.element.querySelector('[data-action="add-output"]')?.addEventListener('click', event => {
            event.stopPropagation();
            this.resizeOutputs(this.outputCount + 1);
        });
    };
    NumberNode.prototype.emitValue = function () {
        const base = numberValue() + (this.valueLevel || 0);
        return this.type === 'decimal' ? base * 1.5 : base;
    };
    NumberNode.prototype.evaluate = function () {
        const result = {};
        const value = this.emitValue();
        this.element.querySelectorAll('.node-number-input').forEach((input, index) => {
            const shown = this.format(value);
            if (input.value !== shown) input.value = shown;
            result[`out${index + 1}`] = value;
        });
        this.updatePreviews(result);
        return result;
    };
    const originalExportState = NumberNode.prototype.exportState;
    NumberNode.prototype.exportState = function () {
        return { ...originalExportState.call(this), valueLevel: this.valueLevel || 0 };
    };
    const originalImportState = NumberNode.prototype.importState;
    NumberNode.prototype.importState = function (state = {}) {
        this.valueLevel = Math.max(0, Number(state.valueLevel) || 0);
        originalImportState.call(this, state);
    };
    const originalResize = NumberNode.prototype.resizeOutputs;
    NumberNode.prototype.resizeOutputs = function (count, silent = false) {
        if (count > this.outputCount && !app.isRestoring && !game.free) {
            const price = nodePrice(this.type);
            if (!spend(price)) { app.showToast(`Nova saída custa ${money(price)}.`); return; }
        } else if (count < this.outputCount && count >= 1 && !app.isRestoring && !game.free) {
            game.money += Math.floor(nodePrice(this.type, -1) * REFUND);
        }
        originalResize.call(this, count, silent);
        refreshUI();
    };

    /* ---------- Compra e bloqueio por Tier ---------- */
    const originalGhostDrag = app.startGhostDrag.bind(app);
    app.startGhostDrag = (event, type) => {
        if (!isUnlocked(type)) {
            app.showToast(`🔒 Desbloqueie o Tier ${nodeTier(type)} para usar "${GAME_LABELS[type] || type}".`);
            return;
        }
        originalGhostDrag(event, type);
    };

    const originalCreate = app.createNode.bind(app);
    app.createNode = (type, x, y, options = {}) => {
        if (!app.isRestoring && !game.free) {
            if (!isUnlocked(type)) {
                app.showToast(`🔒 Desbloqueie o Tier ${nodeTier(type)} primeiro.`);
                return null;
            }
            const price = nodePrice(type);
            if (!spend(price)) {
                app.showToast(`Dinheiro insuficiente: ${money(price)} necessários.`);
                return null;
            }
        }
        const node = originalCreate(type, x, y, options);
        refreshUI();
        return node;
    };

    const originalPaste = app.paste.bind(app);
    app.paste = () => {
        const nodes = app.clipboard?.nodes || [];
        if (!nodes.length) return originalPaste();
        if (nodes.some(data => !isUnlocked(data.type))) {
            app.showToast('Alguns nós copiados pertencem a um Tier bloqueado.');
            return;
        }
        const extra = {};
        const total = nodes.reduce((sum, data) => {
            extra[data.type] = (extra[data.type] || 0);
            const price = nodePrice(data.type, extra[data.type]);
            extra[data.type] += 1;
            return sum + price;
        }, 0);
        if (!spend(total)) { app.showToast(`Colar custa ${money(total)}.`); return; }
        game.free = true;
        try { originalPaste(); } finally { game.free = false; refreshUI(); }
    };

    const originalDelete = app.deleteSelected.bind(app);
    app.deleteSelected = quiet => {
        const selected = [...app.selectedNodes];
        let refund = 0;
        const removed = {};
        selected.forEach(node => {
            removed[node.type] = (removed[node.type] || 0) + 1;
            refund += Math.floor(nodePrice(node.type, -removed[node.type]) * REFUND);
        });
        originalDelete(quiet);
        if (refund > 0) {
            game.money += refund;
            app.showToast(`Reembolso de ${money(refund)}.`);
        }
        refreshUI();
    };

    app.undo = () => app.showToast('Desfazer está desativado no modo jogo.');
    app.redo = () => app.showToast('Refazer está desativado no modo jogo.');
    app.updateHistoryButtons = () => {
        const undoBtn = document.getElementById('btn-undo');
        const redoBtn = document.getElementById('btn-redo');
        if (undoBtn) undoBtn.disabled = true;
        if (redoBtn) redoBtn.disabled = true;
    };
    app.updateHistoryButtons();

    /* ---------- Produção ---------- */
    let lastIncome = 0;
    const floatText = (node, text, isGem = false, offsetY = -8) => {
        const label = document.createElement('div');
        label.className = `money-float absolute z-50 pointer-events-none -translate-x-1/2 font-bold ${isGem ? 'text-[#38bdf8]' : 'text-[#5df2a0]'} drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] animate-money-float`;
        label.textContent = text;
        label.style.left = `${node.x + (node.element.offsetWidth || 200) / 2}px`;
        label.style.top = `${node.y + offsetY}px`;
        app.canvas.appendChild(label);
        setTimeout(() => label.remove(), 1100);
    };

    const pulseNode = node => {
        node.element.style.boxShadow = '0 0 0 2px rgba(93, 242, 160, 0.55), 0 16px 36px rgba(93, 242, 160, 0.18)';
        setTimeout(() => { if (node.element) node.element.style.boxShadow = ''; }, 240);
    };

    const tick = () => {
        app.calculateGraph();
        let income = 0;
        app.nodes.forEach(node => {
            if (node.type !== 'result') return;
            if (app.connections.some(connection => connection.fromNode === node.id)) return;
            const value = app.evaluateNode(node.id).out;
            if (!Number.isFinite(value) || value <= 0) return;
            const earned = Math.min(value, 1e33) * moneyMult();
            income += earned;
            floatText(node, `+${money(earned)}`);
            if (Math.random() < gemDropChance()) {
                game.gems += 1;
                floatText(node, '+1 💎', true, -24);
            }
            pulseNode(node);
        });
        lastIncome = income;
        game.money += income;
        game.totalEarned += income;
        refreshUI();
        setTimeout(tick, tickMs());
    };

    /* ---------- Contadores Padrão de Jogos (Superior Esquerdo) ---------- */
    const topLeftHud = document.createElement('div');
    topLeftHud.className = 'fixed top-3 left-3 z-30 flex flex-col gap-2 max-[900px]:top-3 max-[900px]:left-3';
    topLeftHud.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
            <div class="flex items-center gap-2.5 py-1.5 px-3 rounded-full bg-[#0b1120]/90 border border-[#45d8a4]/35 shadow-[0_10px_28px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
                <span class="grid w-7 h-7 place-items-center rounded-full bg-[#45d8a4]/15 border border-[#45d8a4]/35 text-sm" aria-hidden="true">🪙</span>
                <div class="flex flex-col leading-none">
                    <strong id="gameMoney" class="text-[15px] font-extrabold text-[#5df2a0] tabular-nums">$ 0</strong>
                    <small id="gameIncome" class="text-[9.5px] text-[#9fb0d3] tabular-nums mt-0.5">+ $ 0 / ciclo</small>
                </div>
            </div>
            <div class="flex items-center gap-2 py-1.5 px-3 rounded-full bg-[#0b1120]/90 border border-[#38bdf8]/35 shadow-[0_10px_28px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
                <span class="grid w-7 h-7 place-items-center rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/35 text-sm" aria-hidden="true">💎</span>
                <div class="flex flex-col leading-none">
                    <strong id="gameGems" class="text-[15px] font-extrabold text-[#38bdf8] tabular-nums">0</strong>
                    <small id="gameGemChance" class="text-[9.5px] text-[#7dd3fc]/80 tabular-nums mt-0.5">15% drop</small>
                </div>
            </div>
        </div>`;
    document.getElementById('workspace').appendChild(topLeftHud);

    const brandEl = document.querySelector('.brand');
    if (brandEl) {
        brandEl.classList.remove('top-3', 'left-3');
        brandEl.classList.add('top-3', 'right-3');
        brandEl.style.left = 'auto';
    }

    /* ---------- Ações & Utilitários (Inferior Direito) ---------- */
    const bottomRightDock = document.createElement('div');
    bottomRightDock.className = 'fixed bottom-3 right-3 z-30 flex flex-col items-end gap-2 max-w-[calc(100%-24px)]';
    bottomRightDock.innerHTML = `
        <div class="flex items-center gap-1.5 p-1 rounded-xl bg-[#0b1120]/88 border border-white/10 shadow-[0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-xl">
            <button id="utilDelete" class="hidden items-center gap-1 h-7 px-2.5 rounded-lg bg-[#ff7280]/15 border border-[#ff7280]/40 text-[#ff9da7] text-[11px] font-semibold cursor-pointer transition-colors hover:bg-[#ff7280]/25 hover:text-white" type="button" title="Excluir selecionados (Delete)"></button>
            <div class="flex items-center gap-0.5">
                <button id="utilZoomOut" class="w-7 h-7 grid place-items-center rounded-lg text-[#cbd5f5] hover:bg-white/10 cursor-pointer text-sm font-bold transition-colors" type="button" aria-label="Diminuir zoom">−</button>
                <button id="utilZoomReset" class="h-7 px-2 rounded-lg text-[#a5b6ff] hover:bg-white/10 cursor-pointer text-[11px] font-bold tabular-nums transition-colors" type="button" title="Resetar zoom para 100%">100%</button>
                <button id="utilZoomIn" class="w-7 h-7 grid place-items-center rounded-lg text-[#cbd5f5] hover:bg-white/10 cursor-pointer text-sm font-bold transition-colors" type="button" aria-label="Aumentar zoom">+</button>
            </div>
            <button class="game-reset w-7 h-7 grid place-items-center rounded-lg cursor-pointer text-xs font-bold bg-white/[0.04] text-[#9fb0d3] border border-white/10 transition-colors hover:bg-[#ff7280]/15 hover:border-[#ff7280]/40 hover:text-[#ff9da7]" id="gameReset" type="button" title="Apagar progresso">↺</button>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-1.5 p-1.5 rounded-2xl bg-[#0b1120]/90 border border-white/12 shadow-[0_18px_46px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
            <button id="gameOverclock" class="flex flex-col items-center justify-center gap-[1px] py-1.5 px-2.5 rounded-xl cursor-pointer bg-[linear-gradient(135deg,rgba(168,85,247,0.25),rgba(99,102,241,0.2))] text-[#f5d0ff] border border-[#c084fc]/40 transition-all duration-150 enabled:hover:-translate-y-0.5 enabled:hover:border-[#d8b4fe]/70 disabled:opacity-45 disabled:cursor-not-allowed text-[10.5px] font-bold" type="button" title="Dobra toda a produção por 10 segundos">
                <span>⚡ Overclock</span>
                <small id="gameOverclockStatus" class="text-[9.5px] text-[#ffd36b] font-semibold tabular-nums">2× Pronto!</small>
            </button>
            <button id="gameTierBtn" class="flex flex-col items-start justify-center gap-[1px] py-1.5 px-2.5 rounded-xl cursor-pointer bg-[#123029]/90 text-[#d1fae5] border border-[#45d8a4]/40 transition-all duration-150 enabled:hover:-translate-y-0.5 enabled:hover:bg-[#173d34] disabled:opacity-45 disabled:cursor-not-allowed" type="button" title="Desbloquear novos tipos de nós">
                <strong id="gameTierTitle" class="text-[10.5px] font-bold">Tier 2</strong>
                <small id="gameTierCost" class="text-[9.5px] text-[#5df2a0] font-bold tabular-nums">$ 120</small>
            </button>
            <button id="btnOpenQuests" class="relative flex items-center gap-1.5 py-2 px-3 rounded-xl cursor-pointer bg-white/[0.05] border border-white/10 text-[11px] font-bold text-[#fef08a] transition-all hover:-translate-y-0.5 hover:bg-white/[0.1] hover:border-[#facc15]/45" type="button">
                <span>📜</span><span class="max-[520px]:hidden">Quests</span>
                <span id="questsBadge" class="hidden w-2 h-2 rounded-full bg-[#45d8a4] shadow-[0_0_8px_#45d8a4]"></span>
            </button>
            <button id="btnOpenUpgrades" class="flex items-center gap-1.5 py-2 px-3 rounded-xl cursor-pointer bg-white/[0.05] border border-white/10 text-[11px] font-bold text-[#a5b6ff] transition-all hover:-translate-y-0.5 hover:bg-white/[0.1] hover:border-[#8195ff]/45" type="button">
                <span>⬆️</span><span class="max-[520px]:hidden">Aprimoramentos</span>
            </button>
            <button id="btnOpenPrestige" class="relative flex items-center gap-1.5 py-2 px-3 rounded-xl cursor-pointer bg-white/[0.05] border border-white/10 text-[11px] font-bold text-[#f0abfc] transition-all hover:-translate-y-0.5 hover:bg-white/[0.1] hover:border-[#e879f9]/45" type="button">
                <span>✨</span><span id="prestigeBtnLabel" class="max-[520px]:hidden">Prestígio (0)</span>
                <span id="prestigeBadge" class="hidden w-2 h-2 rounded-full bg-[#e879f9] shadow-[0_0_8px_#e879f9]"></span>
            </button>
        </div>`;
    document.getElementById('workspace').appendChild(bottomRightDock);

    /* ---------- Menu Lateral Direito (Desliza da Direita para Esquerda) ---------- */
    const drawer = document.createElement('aside');
    drawer.id = 'gameDrawer';
    drawer.className = 'fixed top-0 right-0 bottom-0 z-[130] w-[min(390px,92vw)] flex flex-col bg-[#0b1120]/96 border-l border-white/12 shadow-[-20px_0_60px_rgba(0,0,0,0.65)] backdrop-blur-xl text-[#eef3ff] translate-x-full transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)]';
    drawer.setAttribute('aria-label', 'Menu do jogo');
    drawer.innerHTML = `
        <div class="flex items-center justify-between gap-2 p-3.5 border-b border-white/10 bg-white/[0.02]">
            <div class="flex items-center gap-1">
                <button class="drawer-tab py-1.5 px-2.5 rounded-lg text-[11px] font-bold border border-transparent text-[#9fb0d3] hover:text-white cursor-pointer transition-colors [&.active]:bg-white/10 [&.active]:border-white/15 [&.active]:text-[#fef08a]" type="button" data-drawer-tab="quests">📜 Quests</button>
                <button class="drawer-tab py-1.5 px-2.5 rounded-lg text-[11px] font-bold border border-transparent text-[#9fb0d3] hover:text-white cursor-pointer transition-colors [&.active]:bg-white/10 [&.active]:border-white/15 [&.active]:text-[#a5b6ff]" type="button" data-drawer-tab="upgrades">⬆️ Melhorias</button>
                <button class="drawer-tab py-1.5 px-2.5 rounded-lg text-[11px] font-bold border border-transparent text-[#9fb0d3] hover:text-white cursor-pointer transition-colors [&.active]:bg-white/10 [&.active]:border-white/15 [&.active]:text-[#f0abfc]" type="button" data-drawer-tab="prestige">✨ Prestígio</button>
            </div>
            <button id="gameDrawerClose" type="button" aria-label="Fechar menu" class="w-7 h-7 grid place-items-center rounded-lg bg-white/[0.06] border border-white/10 text-[#9fb0d3] hover:text-white hover:bg-white/10 cursor-pointer text-xs">✕</button>
        </div>
        <div class="px-4 pt-3 pb-1">
            <h2 id="gameDrawerTitle" class="text-xs font-extrabold uppercase tracking-[0.12em] text-[#9fb0d3]"></h2>
        </div>
        <div id="gameDrawerBody" class="p-4 pt-2 flex-1 overflow-y-auto space-y-3"></div>`;
    document.body.appendChild(drawer);

    let activeDrawer = null;
    const openDrawer = type => {
        if (activeDrawer === type) {
            closeDrawer();
            return;
        }
        activeDrawer = type;
        drawer.classList.remove('translate-x-full');
        drawer.classList.add('translate-x-0');
        drawer.querySelectorAll('.drawer-tab').forEach(btn => btn.classList.toggle('active', btn.dataset.drawerTab === type));
        renderDrawer();
    };
    const closeDrawer = () => {
        activeDrawer = null;
        drawer.classList.add('translate-x-full');
        drawer.classList.remove('translate-x-0');
        drawer.querySelectorAll('.drawer-tab').forEach(btn => btn.classList.remove('active'));
    };
    drawer.querySelector('#gameDrawerClose').addEventListener('click', closeDrawer);
    drawer.querySelectorAll('.drawer-tab').forEach(btn => btn.addEventListener('click', () => {
        activeDrawer = btn.dataset.drawerTab;
        drawer.querySelectorAll('.drawer-tab').forEach(b => b.classList.toggle('active', b === btn));
        renderDrawer();
    }));
    window.addEventListener('keydown', event => { if (event.key === 'Escape' && activeDrawer) closeDrawer(); });

    const renderDrawer = () => {
        if (!activeDrawer) return;
        const titleEl = drawer.querySelector('#gameDrawerTitle');
        const bodyEl = drawer.querySelector('#gameDrawerBody');

        if (activeDrawer === 'quests') {
            titleEl.textContent = 'Quests — Recompensas em Gemas';
            bodyEl.innerHTML = QUESTS.map(quest => {
                const claimed = game.claimedQuests.has(quest.id);
                const curr = quest.progress(game);
                const ready = !claimed && curr >= quest.target;
                const pct = Math.max(0, Math.min(100, (curr / quest.target) * 100));
                return `
                    <div class="flex items-center justify-between gap-3 p-3 rounded-xl border ${claimed ? 'bg-white/[0.02] border-white/[0.05] opacity-60' : ready ? 'bg-[#45d8a4]/10 border-[#45d8a4]/40' : 'bg-white/[0.04] border-white/10'}">
                        <div class="min-w-0 flex-1 space-y-1.5">
                            <div class="flex items-center gap-2">
                                <strong class="text-xs font-bold">${quest.title}</strong>
                                <span class="py-0.5 px-2 rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/30 text-[#38bdf8] text-[10px] font-bold">+${quest.gems} 💎</span>
                            </div>
                            <p class="text-[11px] text-[#9fb0d3]">${quest.desc}</p>
                            <div class="h-1.5 w-full rounded-full bg-[#070b15] overflow-hidden">
                                <div class="h-full rounded-full bg-[linear-gradient(90deg,#38bdf8,#45d8a4)]" style="width: ${claimed ? 100 : pct}%"></div>
                            </div>
                        </div>
                        <button class="quest-claim shrink-0 py-1.5 px-3 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${claimed ? 'bg-white/5 text-[#697796] cursor-default' : ready ? 'bg-[#45d8a4] text-[#06120e] hover:bg-[#5df2a0]' : 'bg-white/5 text-[#697796] cursor-not-allowed'}" data-quest-id="${quest.id}" ${!ready ? 'disabled' : ''}>
                            ${claimed ? 'Resgatada ✓' : ready ? 'Resgatar' : `${fmt(Math.min(curr, quest.target))}/${fmt(quest.target)}`}
                        </button>
                    </div>`;
            }).join('');

            bodyEl.querySelectorAll('.quest-claim').forEach(btn => {
                btn.addEventListener('click', () => {
                    const q = QUESTS.find(item => item.id === btn.dataset.questId);
                    if (!q || game.claimedQuests.has(q.id) || q.progress(game) < q.target) return;
                    game.claimedQuests.add(q.id);
                    game.gems += q.gems;
                    app.showToast(`📜 Quest "${q.title}" concluída! +${q.gems} 💎`);
                    refreshUI();
                    renderDrawer();
                });
            });
        } else if (activeDrawer === 'upgrades') {
            titleEl.textContent = 'Aprimoramentos';
            const moneyCards = Object.entries(UPGRADES).map(([key, u]) => {
                const maxed = u.max && game.levels[key] >= u.max;
                const cost = upgradeCost(key);
                const disabled = maxed || game.money < cost;
                return `
                    <button class="up-money-btn flex items-center justify-between gap-3 w-full p-3 rounded-xl text-left border border-white/10 bg-white/[0.04] cursor-pointer transition-all enabled:hover:bg-white/[0.08] enabled:hover:border-[#8195ff]/45 disabled:opacity-45 disabled:cursor-not-allowed" data-key="${key}" ${disabled ? 'disabled' : ''}>
                        <div>
                            <div class="flex items-center gap-2"><strong class="text-xs font-bold">${u.name}</strong><span class="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-[#a5b6ff]">Nv ${game.levels[key]}</span></div>
                            <small class="text-[11px] text-[#9fb0d3]">${u.desc}</small>
                        </div>
                        <span class="text-xs font-extrabold text-[#5df2a0] tabular-nums">${maxed ? 'Máximo' : `🪙 ${money(cost)}`}</span>
                    </button>`;
            }).join('');

            const gemCards = Object.entries(GEM_UPGRADES).map(([key, u]) => {
                const maxed = u.max && game.levels[key] >= u.max;
                const cost = gemUpgradeCost(key);
                const disabled = maxed || game.gems < cost;
                return `
                    <button class="up-gem-btn flex items-center justify-between gap-3 w-full p-3 rounded-xl text-left border border-[#38bdf8]/30 bg-[#0f293d]/70 cursor-pointer transition-all enabled:hover:bg-[#14354f] enabled:hover:border-[#38bdf8]/60 disabled:opacity-45 disabled:cursor-not-allowed" data-key="${key}" ${disabled ? 'disabled' : ''}>
                        <div>
                            <div class="flex items-center gap-2"><strong class="text-xs font-bold text-[#e0f2fe]">${u.name}</strong><span class="text-[10px] px-1.5 py-0.5 rounded bg-[#38bdf8]/20 text-[#7dd3fc]">Nv ${game.levels[key]}</span></div>
                            <small class="text-[11px] text-[#7dd3fc]/80">${u.desc}</small>
                        </div>
                        <span class="text-xs font-extrabold text-[#38bdf8] tabular-nums">${maxed ? 'Máximo' : `${cost} 💎`}</span>
                    </button>`;
            }).join('');

            bodyEl.innerHTML = `
                <div class="space-y-2">
                    <div class="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#5df2a0]">Melhorias com Dinheiro (🪙)</div>
                    ${moneyCards}
                </div>
                <div class="space-y-2 pt-2 border-t border-white/10">
                    <div class="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#38bdf8]">Melhorias com Gemas (💎 Permanentes)</div>
                    ${gemCards}
                </div>`;

            bodyEl.querySelectorAll('.up-money-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const key = btn.dataset.key;
                    const u = UPGRADES[key];
                    if (u.max && game.levels[key] >= u.max) return;
                    const cost = upgradeCost(key);
                    if (!spend(cost)) return;
                    game.levels[key] += 1;
                    app.calculateGraph();
                    app.showToast(`${u.name} → nível ${game.levels[key]}`);
                    refreshUI();
                    renderDrawer();
                });
            });
            bodyEl.querySelectorAll('.up-gem-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const key = btn.dataset.key;
                    const u = GEM_UPGRADES[key];
                    if (u.max && game.levels[key] >= u.max) return;
                    const cost = gemUpgradeCost(key);
                    if (!spendGems(cost)) return;
                    game.levels[key] += 1;
                    app.showToast(`💎 ${u.name} → nível ${game.levels[key]}`);
                    refreshUI();
                    renderDrawer();
                });
            });
        } else if (activeDrawer === 'prestige') {
            titleEl.textContent = 'Prestígio';
            const req = prestigeRequirement();
            const canPrestige = game.totalEarned >= req;
            const pct = Math.max(0, Math.min(100, (game.totalEarned / req) * 100));
            const nextMult = Math.pow(1.5, game.prestige + 1).toFixed(2).replace('.', ',');
            const currMult = prestigeMult().toFixed(2).replace('.', ',');
            const gemBonus = prestigeGemReward();

            bodyEl.innerHTML = `
                <div class="p-4 rounded-xl bg-[linear-gradient(135deg,rgba(232,121,249,0.12),rgba(129,149,255,0.08))] border border-[#e879f9]/30 space-y-3">
                    <div class="flex items-center justify-between">
                        <div>
                            <div class="text-[10px] font-bold uppercase tracking-wider text-[#f0abfc]">Nível de Prestígio Atual</div>
                            <div class="text-2xl font-extrabold text-white">✨ Nível ${game.prestige}</div>
                        </div>
                        <div class="text-right">
                            <div class="text-[10px] font-bold uppercase tracking-wider text-[#9fb0d3]">Multiplicador Atual</div>
                            <div class="text-xl font-extrabold text-[#5df2a0]">×${currMult}</div>
                        </div>
                    </div>
                    <div class="space-y-1">
                        <div class="flex justify-between text-[11px]">
                            <span class="text-[#cbd5f5]">Progresso de ganho total</span>
                            <span class="font-bold text-[#ffd36b] tabular-nums">${money(game.totalEarned)} / ${money(req)}</span>
                        </div>
                        <div class="h-2 w-full rounded-full bg-[#070b15] overflow-hidden">
                            <div class="h-full rounded-full bg-[linear-gradient(90deg,#e879f9,#8195ff)]" style="width: ${pct}%"></div>
                        </div>
                    </div>
                </div>
                <div class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11.5px] space-y-1.5 text-[#cbd5f5]">
                    <div class="font-bold text-white">Ao fazer Prestígio você ganha:</div>
                    <div>• Multiplicador permanente sobe para <strong class="text-[#5df2a0]">×${nextMult}</strong></div>
                    <div>• Recompensa instantânea de <strong class="text-[#38bdf8]">+${gemBonus} 💎</strong></div>
                    <div class="pt-1 text-[#9fb0d3] text-[10.5px]">Reinicia dinheiro, nós, Tiers e upgrades de dinheiro. Mantém Gemas, melhorias de Gema e Prestígio.</div>
                </div>
                <button id="doPrestigeBtn" type="button" class="w-full py-2.5 px-4 rounded-xl font-extrabold text-xs uppercase tracking-wider cursor-pointer transition-all ${canPrestige ? 'bg-[linear-gradient(135deg,#e879f9,#8195ff)] text-[#070b15] hover:brightness-110 shadow-[0_10px_28px_rgba(232,121,249,0.3)]' : 'bg-white/5 text-[#697796] cursor-not-allowed'}" ${!canPrestige ? 'disabled' : ''}>
                    ${canPrestige ? `✨ Fazer Prestígio (+${gemBonus} 💎)` : `Faltam ${money(req - game.totalEarned)}`}
                </button>`;

            bodyEl.querySelector('#doPrestigeBtn')?.addEventListener('click', () => {
                if (game.totalEarned < req) return;
                game.prestige += 1;
                game.gems += gemBonus;
                game.money = 0;
                game.totalEarned = 0;
                game.levels.value = 0;
                game.levels.speed = 0;
                game.levels.multiplier = 0;
                game.unlockedTier = 1;
                game.overclockUntil = 0;
                game.overclockCooldownUntil = 0;
                loadStarter();
                app.showToast(`✨ Prestígio ${game.prestige} alcançado! +${gemBonus} 💎`);
                refreshUI();
                renderDrawer();
            });
        }
    };

    bottomRightDock.querySelector('#btnOpenQuests').addEventListener('click', () => openDrawer('quests'));
    bottomRightDock.querySelector('#btnOpenUpgrades').addEventListener('click', () => openDrawer('upgrades'));
    bottomRightDock.querySelector('#btnOpenPrestige').addEventListener('click', () => openDrawer('prestige'));

    const hintBar = document.createElement('div');
    hintBar.className = 'pointer-events-none fixed bottom-4 left-3 z-20 py-1.5 px-3 rounded-full bg-[#0b1120]/70 border border-white/[0.07] text-[#7c8cb0] text-[10.5px] backdrop-blur-md max-[1280px]:hidden';
    hintBar.textContent = 'Arraste: mover · Scroll: zoom · Ctrl+Clique: desconectar · Del: excluir';
    document.getElementById('workspace').appendChild(hintBar);

    bottomRightDock.querySelector('#utilZoomOut').addEventListener('click', () => app.zoomBy(-0.1));
    bottomRightDock.querySelector('#utilZoomIn').addEventListener('click', () => app.zoomBy(0.1));
    bottomRightDock.querySelector('#utilZoomReset').addEventListener('click', () => app.zoomBy(1 - app.scale));
    bottomRightDock.querySelector('#utilDelete').addEventListener('click', () => app.deleteSelected());

    const originalApplyTransform = app.applyTransform.bind(app);
    app.applyTransform = () => {
        originalApplyTransform();
        const zoomBtn = bottomRightDock.querySelector('#utilZoomReset');
        if (zoomBtn) zoomBtn.textContent = `${Math.round(app.scale * 100)}%`;
    };
    const originalUpdateSelection = app.updateSelectionUI.bind(app);
    app.updateSelectionUI = () => {
        originalUpdateSelection();
        const delBtn = bottomRightDock.querySelector('#utilDelete');
        if (!delBtn) return;
        const count = app.selectedNodes.size;
        delBtn.classList.toggle('hidden', count === 0);
        delBtn.classList.toggle('flex', count > 0);
        delBtn.textContent = `Excluir (${count})`;
    };

    bottomRightDock.querySelector('#gameOverclock').addEventListener('click', () => {
        const now = Date.now();
        if (now < game.overclockUntil || now < game.overclockCooldownUntil) return;
        game.overclockUntil = now + OVERCLOCK_DURATION_MS;
        game.overclockCooldownUntil = now + OVERCLOCK_DURATION_MS + OVERCLOCK_COOLDOWN_MS;
        game.overclockCount += 1;
        app.showToast('⚡ Overclock ativado! Produção 2× por 10s!');
        refreshUI();
    });

    bottomRightDock.querySelector('#gameTierBtn').addEventListener('click', () => {
        const nextTier = TIERS.find(tier => tier.level === game.unlockedTier + 1);
        if (!nextTier) return;
        if (!spend(nextTier.cost)) { app.showToast(`Tier ${nextTier.level} custa ${money(nextTier.cost)}.`); return; }
        game.unlockedTier = nextTier.level;
        game.gems += 5;
        app.showToast(`🔓 Tier ${nextTier.level} (${nextTier.name}) desbloqueado! +5 💎`);
        refreshUI();
    });

    bottomRightDock.querySelector('#gameReset').addEventListener('click', () => {
        if (!window.confirm('Apagar todo o progresso (incluindo gemas e prestígio) e recomeçar?')) return;
        try { localStorage.removeItem(SAVE_KEY); } catch { /* ignora */ }
        game.money = 0; game.gems = 0; game.totalEarned = 0; game.prestige = 0;
        game.levels = { value: 0, speed: 0, multiplier: 0, gemMult: 0, gemDrop: 0 };
        game.unlockedTier = 1;
        game.claimedQuests.clear();
        game.overclockCount = 0;
        game.overclockUntil = 0;
        game.overclockCooldownUntil = 0;
        loadStarter();
        refreshUI();
    });

    /* ---------- Renomear interface para modo Jogo ---------- */
    document.querySelector('.brand strong').textContent = 'Node Tycoon';
    document.querySelector('.brand small').textContent = 'Monte fábricas, gere fortuna';
    const hint = document.querySelector('.sidebar-hint');
    if (hint) hint.textContent = 'Arraste módulos para a área e desbloqueie novos Tiers';
    document.title = 'Node Tycoon';

    const sectionTitles = {
        input: ['Geradores', 'Fontes de energia'],
        calculation: ['Processadores', 'Multiplicação e ajuste'],
        geometry: ['Módulos Especiais', 'Física e espaço']
    };
    document.querySelectorAll('.component-section[data-palette-category]').forEach(section => {
        const pair = sectionTitles[section.dataset.paletteCategory];
        if (!pair) return;
        const span = section.querySelector('h2 > span');
        const small = section.querySelector('h2 > small');
        if (span) span.textContent = pair[0];
        if (small) small.textContent = pair[1];
    });
    document.querySelectorAll('.drag-btn').forEach(button => {
        const label = GAME_LABELS[button.dataset.type];
        const strong = button.querySelector('strong');
        if (label && strong) strong.textContent = label;
    });

    const tierBadge = document.getElementById('brandTierBadge');
    if (tierBadge) tierBadge.classList.remove('hidden');

    const searchInput = document.getElementById('paletteSearch');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            const query = searchInput.value.trim().toLowerCase();
            document.querySelectorAll('.component-section:not(.favorites-section)').forEach(section => {
                let visibleCount = 0;
                section.querySelectorAll('.node-option').forEach(option => {
                    const text = option.textContent.toLowerCase();
                    const match = !query || text.includes(query);
                    option.classList.toggle('hidden', !match);
                    if (match) visibleCount += 1;
                });
                if (query) {
                    section.classList.toggle('hidden', visibleCount === 0);
                } else {
                    section.classList.toggle('hidden', app.activeTab !== section.dataset.tabPanel);
                }
            });
        });
    }

    const refreshUI = () => {
        const now = Date.now();
        topLeftHud.querySelector('#gameMoney').textContent = money(game.money);
        topLeftHud.querySelector('#gameIncome').textContent = `+ ${money(lastIncome)} / ciclo · ${(tickMs() / 1000).toLocaleString('pt-BR')}s${isOverclocked() ? ' ⚡2×' : ''}`;
        topLeftHud.querySelector('#gameGems').textContent = fmt(game.gems);
        topLeftHud.querySelector('#gameGemChance').textContent = `${Math.round(gemDropChance() * 100)}% drop`;

        const hasClaimableQuest = QUESTS.some(q => !game.claimedQuests.has(q.id) && q.progress(game) >= q.target);
        bottomRightDock.querySelector('#questsBadge').classList.toggle('hidden', !hasClaimableQuest);

        bottomRightDock.querySelector('#prestigeBtnLabel').textContent = `Prestígio (${game.prestige})`;
        bottomRightDock.querySelector('#prestigeBadge').classList.toggle('hidden', game.totalEarned < prestigeRequirement());

        const ocBtn = bottomRightDock.querySelector('#gameOverclock');
        const ocStatus = bottomRightDock.querySelector('#gameOverclockStatus');
        if (now < game.overclockUntil) {
            ocBtn.disabled = true;
            ocStatus.textContent = `Ativo (${Math.ceil((game.overclockUntil - now) / 1000)}s)`;
        } else if (now < game.overclockCooldownUntil) {
            ocBtn.disabled = true;
            ocStatus.textContent = `Recarga (${Math.ceil((game.overclockCooldownUntil - now) / 1000)}s)`;
        } else {
            ocBtn.disabled = false;
            ocStatus.textContent = '2× Pronto!';
        }

        const tierBtn = bottomRightDock.querySelector('#gameTierBtn');
        const nextTier = TIERS.find(tier => tier.level === game.unlockedTier + 1);
        if (tierBadge) tierBadge.textContent = `T${game.unlockedTier}`;
        if (nextTier) {
            tierBtn.disabled = game.money < nextTier.cost;
            bottomRightDock.querySelector('#gameTierTitle').textContent = `🔓 Tier ${nextTier.level}: ${nextTier.name}`;
            bottomRightDock.querySelector('#gameTierCost').textContent = money(nextTier.cost);
        } else {
            tierBtn.disabled = true;
            bottomRightDock.querySelector('#gameTierTitle').textContent = 'Tiers Completos';
            bottomRightDock.querySelector('#gameTierCost').textContent = 'Máximo';
        }

        document.querySelectorAll('.drag-btn').forEach(button => {
            const type = button.dataset.type;
            const unlocked = isUnlocked(type);
            const price = nodePrice(type);
            let tag = button.querySelector('.price-tag');
            if (!tag) {
                tag = document.createElement('em');
                tag.className = 'price-tag ml-auto not-italic text-[11px] text-[#5df2a0] whitespace-nowrap group-[.unaffordable]:text-[#ff7b7b]';
                button.appendChild(tag);
            }
            if (!unlocked) {
                tag.textContent = `🔒 T${nodeTier(type)}`;
                button.classList.add('unaffordable', 'opacity-40', 'cursor-not-allowed');
            } else {
                tag.textContent = money(price);
                button.classList.remove('cursor-not-allowed');
                button.classList.toggle('unaffordable', game.money < price);
            }
        });

        app.nodes.forEach(node => {
            if (!(node instanceof NumberNode)) return;
            const upgradeBtn = node.element.querySelector('[data-action="upgrade-value"]');
            if (upgradeBtn) {
                const cost = nodeUpgradeCost(node);
                upgradeBtn.disabled = game.money < cost;
                const label = upgradeBtn.querySelector('small');
                if (label) label.textContent = money(cost);
            }
            const outputBtn = node.element.querySelector('[data-action="add-output"]');
            if (outputBtn) {
                const maxed = node.outputCount >= 4;
                const cost = nodePrice(node.type);
                outputBtn.disabled = maxed || game.money < cost;
                const title = outputBtn.querySelector('span');
                const label = outputBtn.querySelector('small');
                if (title) title.textContent = `+1 Saída (${node.outputCount}/4)`;
                if (label) label.textContent = maxed ? 'Máx' : money(cost);
            }
        });
    };
    app.renderFavorites = (original => function () { original.call(app); refreshUI(); })(app.renderFavorites);

    /* ---------- Salvar / carregar ---------- */
    const save = () => {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify({
                money: game.money,
                gems: game.gems,
                totalEarned: game.totalEarned,
                prestige: game.prestige,
                levels: game.levels,
                unlockedTier: game.unlockedTier,
                claimedQuests: [...game.claimedQuests],
                overclockCount: game.overclockCount,
                graph: app.snapshot()
            }));
        } catch { /* armazenamento indisponível */ }
    };

    const loadGraph = graph => {
        app.restore(JSON.stringify(graph));
        app.history = [JSON.stringify(app.snapshot())];
        app.historyIndex = 0;
        app.updateHistoryButtons();
    };

    const loadStarter = () => {
        const center = app.clientToCanvas(window.innerWidth / 2, window.innerHeight / 2);
        loadGraph({
            nodes: [
                { id: 'start_number', type: 'number', x: center.x - 320, y: center.y - 80, state: { outputCount: 1, values: ['1'], valueLevel: 0 } },
                { id: 'start_result', type: 'result', x: center.x + 40, y: center.y - 40, state: {} }
            ],
            connections: [{ id: 'start_link', fromNode: 'start_number', fromPort: 'out1', toNode: 'start_result', toPort: 'in', waypoints: [] }]
        });
    };

    try {
        const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
        if (data) {
            game.money = Number(data.money) || 0;
            game.gems = Number(data.gems) || 0;
            game.totalEarned = Number(data.totalEarned) || 0;
            game.prestige = Math.max(0, Number(data.prestige) || 0);
            game.unlockedTier = Math.max(1, Math.min(4, Number(data.unlockedTier) || 1));
            if (Array.isArray(data.claimedQuests)) data.claimedQuests.forEach(id => game.claimedQuests.add(id));
            game.overclockCount = Math.max(0, Number(data.overclockCount) || 0);
            Object.keys(game.levels).forEach(key => { game.levels[key] = Math.max(0, Number(data.levels?.[key]) || 0); });
            loadGraph(data.graph || { nodes: [], connections: [] });
        } else loadStarter();
    } catch { loadStarter(); }

    setInterval(save, 5000);
    setInterval(() => {
        if (Date.now() < game.overclockCooldownUntil) refreshUI();
    }, 1000);
    window.addEventListener('beforeunload', save);
    refreshUI();
    setTimeout(tick, tickMs());
    window.game = game;
})();
