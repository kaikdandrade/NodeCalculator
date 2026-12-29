'use strict';

(() => {
    const app = window.app;
    const cfg = window.GameConfig;
    const state = window.GameState;
    const { game } = state;

    /* ---------- Contadores Padrão de Jogos (Superior Esquerdo) ---------- */
    const topLeftHud = document.createElement('div');
    topLeftHud.className = 'fixed top-3 left-3 z-30 flex flex-col gap-1.5 min-w-[205px]';
    topLeftHud.innerHTML = `
        <div class="brand flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-md bg-[#161c29]/95 border border-[#2c364d] shadow-[0_6px_16px_rgba(0,0,0,0.45)]">
            <div class="flex items-center gap-2 min-w-0">
                <span class="brand-mark grid w-6 h-6 flex-[0_0_24px] place-items-center rounded bg-[#232d42] border border-[#3a4866] text-[12px] font-extrabold text-[#f59e0b]" aria-hidden="true">N</span>
                <strong class="text-[12px] font-bold tracking-tight text-[#e6edf8]">Node Tycoon</strong>
            </div>
        </div>
        <div class="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-md bg-[#161c29]/95 border border-[#2c364d] shadow-[0_6px_16px_rgba(0,0,0,0.45)]">
            <div class="flex items-center gap-2">
                <span class="grid w-6 h-6 place-items-center rounded bg-[#34d399]/15 border border-[#34d399]/35 text-[#34d399]">${heroIcon('banknotes', 'w-3.5 h-3.5')}</span>
                <strong id="gameMoney" class="font-mono text-[14px] font-bold text-[#e6edf8] tabular-nums">0</strong>
            </div>
            <small id="gameIncome" class="font-mono text-[10px] text-[#34d399] tabular-nums">+0/c</small>
        </div>
        <div class="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-md bg-[#161c29]/95 border border-[#2c364d] shadow-[0_6px_16px_rgba(0,0,0,0.45)]">
            <div class="flex items-center gap-2">
                <span class="grid w-6 h-6 place-items-center rounded bg-[#38bdf8]/15 border border-[#38bdf8]/35 text-[#38bdf8]">${heroIcon('gem', 'w-3.5 h-3.5')}</span>
                <strong id="gameGems" class="font-mono text-[14px] font-bold text-[#38bdf8] tabular-nums">0</strong>
            </div>
        </div>
        <div class="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-md bg-[#161c29]/95 border border-[#2c364d] shadow-[0_6px_16px_rgba(0,0,0,0.45)]">
            <div class="flex items-center gap-2">
                <span class="grid w-6 h-6 place-items-center rounded bg-[#c084fc]/15 border border-[#c084fc]/35 text-[#c084fc]">${heroIcon('bolt', 'w-3.5 h-3.5')}</span>
                <strong id="gameBoostSeconds" class="font-mono text-[14px] font-bold text-[#c084fc] tabular-nums">0s</strong>
            </div>
            <button id="gameBoostToggle" class="w-6 h-6 grid place-items-center rounded bg-[#1b2233] border border-[#2b354b] text-[#c084fc] cursor-pointer transition-colors enabled:hover:border-[#c084fc] [&.active]:bg-[#c084fc]/20 [&.active]:border-[#c084fc] disabled:opacity-40 disabled:cursor-not-allowed" type="button"></button>
        </div>`;
    document.getElementById('workspace').appendChild(topLeftHud);

    /* ---------- Barra Vertical de Ícones (Direita Superior — Heroicons) ---------- */
    const rightRail = document.createElement('div');
    rightRail.className = 'fixed top-3 right-3 z-30 flex flex-col gap-1.5 p-1 rounded-md bg-[#161c29]/95 border border-[#2c364d] shadow-[0_10px_28px_rgba(0,0,0,0.5)]';
    const railBtnClass = 'relative w-9 h-9 grid place-items-center rounded bg-[#1b2233] border border-[#2b354b] text-[#9fb0d3] hover:text-white hover:border-[#415173] cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
    rightRail.innerHTML = `
        <button id="btnOpenOrders" class="${railBtnClass} [&.active]:border-[#34d399] [&.active]:text-[#34d399] [&.active]:bg-[#34d399]/10" type="button" title="Pedidos de Fórmulas">
            ${heroIcon('clipboard', 'w-[18px] h-[18px]')}
            <span id="ordersBadge" class="hidden absolute top-1 right-1 w-2 h-2 rounded-full bg-[#f59e0b] shadow-[0_0_6px_#f59e0b]"></span>
        </button>
        <button id="btnOpenQuests" class="${railBtnClass} [&.active]:border-[#f59e0b] [&.active]:text-[#f59e0b] [&.active]:bg-[#f59e0b]/10" type="button" title="Quests">
            ${heroIcon('trophy', 'w-[18px] h-[18px]')}
            <span id="questsBadge" class="hidden absolute top-1 right-1 w-2 h-2 rounded-full bg-[#34d399] shadow-[0_0_6px_#34d399]"></span>
        </button>
        <button id="btnOpenShop" class="${railBtnClass} [&.active]:border-[#60a5fa] [&.active]:text-[#60a5fa] [&.active]:bg-[#60a5fa]/10" type="button" title="Loja">
            ${heroIcon('shoppingBag', 'w-[18px] h-[18px]')}
        </button>
        <button id="btnOpenPrestige" class="${railBtnClass} [&.active]:border-[#e879f9] [&.active]:text-[#e879f9] [&.active]:bg-[#e879f9]/10" type="button" title="Prestígio">
            ${heroIcon('sparkles', 'w-[18px] h-[18px]')}
            <span id="prestigeBadge" class="hidden absolute top-1 right-1 w-2 h-2 rounded-full bg-[#e879f9] shadow-[0_0_6px_#e879f9]"></span>
        </button>
`;
    document.getElementById('workspace').appendChild(rightRail);

    /* ---------- Controles de Zoom & Excluir (Inferior Direito) ---------- */
    const bottomRightDock = document.createElement('div');
    bottomRightDock.className = 'fixed bottom-3 right-3 z-30 flex items-center gap-1 p-1 rounded-md bg-[#161c29]/95 border border-[#2c364d] shadow-[0_8px_24px_rgba(0,0,0,0.5)]';
    bottomRightDock.innerHTML = `
        <button id="utilDelete" class="hidden items-center justify-center w-7 h-7 rounded bg-[#ff7280]/15 border border-[#ff7280]/40 text-[#ff9da7] cursor-pointer hover:bg-[#ff7280]/25 hover:text-white" type="button" title="Excluir selecionados (Delete)" aria-label="Excluir selecionados">${heroIcon('trash', 'w-3.5 h-3.5')}</button>
        <button id="utilZoomOut" class="w-7 h-7 grid place-items-center rounded bg-[#1b2233] border border-[#2b354b] text-[#cbd5f5] hover:border-[#415173] cursor-pointer" type="button" aria-label="Diminuir zoom">${heroIcon('minus', 'w-3.5 h-3.5')}</button>
        <button id="utilZoomReset" class="h-7 px-2 rounded bg-[#1b2233] border border-[#2b354b] text-[#e6edf8] hover:border-[#415173] cursor-pointer font-mono text-[10.5px] font-bold tabular-nums" type="button" title="Resetar zoom para 100%">100%</button>
        <button id="utilZoomIn" class="w-7 h-7 grid place-items-center rounded bg-[#1b2233] border border-[#2b354b] text-[#cbd5f5] hover:border-[#415173] cursor-pointer" type="button" aria-label="Aumentar zoom">${heroIcon('plus', 'w-3.5 h-3.5')}</button>`;
    document.getElementById('workspace').appendChild(bottomRightDock);

    /* ---------- Menu Lateral Direito ---------- */
    const drawer = document.createElement('aside');
    drawer.id = 'gameDrawer';
    drawer.className = 'fixed top-3 bottom-3 right-[60px] z-[130] w-[min(390px,calc(100vw-74px))] flex flex-col rounded-md bg-[#151b28]/95 border border-[#2d3850] shadow-[0_20px_50px_rgba(0,0,0,0.75)] text-[#e6edf8] translate-x-[calc(100%+72px)] transition-transform duration-200 ease-out';
    drawer.setAttribute('aria-label', 'Menu do jogo');
    drawer.innerHTML = `
        <div class="flex items-center justify-between gap-2 py-2.5 px-3.5 border-b border-[#252f45] bg-[#192030] rounded-t-md">
            <h2 id="gameDrawerTitle" class="flex items-center gap-2 text-[13px] font-bold tracking-wide text-[#e6edf8]"></h2>
            <button id="gameDrawerClose" type="button" aria-label="Fechar menu" class="w-6 h-6 grid place-items-center rounded bg-[#212a3e] border border-[#323f5c] text-[#8b9bb8] hover:text-white cursor-pointer">${heroIcon('xMark', 'w-3.5 h-3.5')}</button>
        </div>
        <div id="gameDrawerBody" class="p-3 flex-1 overflow-y-auto divide-y divide-[#232c3f]"></div>`;
    document.body.appendChild(drawer);

    let activeDrawer = null;
    const syncRailButtons = () => {
        rightRail.querySelector('#btnOpenOrders').classList.toggle('active', activeDrawer === 'orders');
        rightRail.querySelector('#btnOpenQuests').classList.toggle('active', activeDrawer === 'quests');
        rightRail.querySelector('#btnOpenShop').classList.toggle('active', activeDrawer === 'shop');
        rightRail.querySelector('#btnOpenPrestige').classList.toggle('active', activeDrawer === 'prestige');
    };
    const openDrawer = type => {
        if (activeDrawer === type) { closeDrawer(); return; }
        activeDrawer = type;
        drawer.classList.remove('translate-x-[calc(100%+72px)]');
        drawer.classList.add('translate-x-0');
        syncRailButtons();
        renderDrawer();
    };
    const closeDrawer = () => {
        activeDrawer = null;
        drawer.classList.add('translate-x-[calc(100%+72px)]');
        drawer.classList.remove('translate-x-0');
        syncRailButtons();
    };

    /* ---------- Loja ---------- */
    let shopTab = 'machines';

    const updateShopButtons = () => drawer.querySelectorAll('[data-cost]').forEach(button => {
        button.disabled = (button.dataset.buy === 'gem' ? game.gems : game.money) < Number(button.dataset.cost);
    });

    // Abre a Loja na máquina pedida
    const openShop = type => {
        shopTab = 'machines';
        if (activeDrawer === 'shop') renderDrawer();
        else openDrawer('shop');
        const card = drawer.querySelector(`[data-machine="${type}"]`);
        card?.scrollIntoView({ block: 'center' });
        card?.animate([{ backgroundColor: 'rgba(96, 165, 250, .3)' }, { backgroundColor: 'transparent' }], 900);
    };

    const purchases = {
        machine: ({ key }) => state.buyMachine(key) && `${cfg.GAME_LABELS[key]} disponível no menu!`,
        variant: ({ key, variant }) => {
            if (!state.buyVariant(key, variant)) return null;
            const { label } = app.instantiateNode(key, 'shop', 0, 0).variants()[variant];
            // Libera o tipo nos nós que já estão no mapa
            app.nodes.forEach(node => {
                const option = node.type === key && node.element.querySelector(`.node-select option[value="${variant}"]`);
                if (option) Object.assign(option, { disabled: false, textContent: label });
            });
            return `${label} disponível em ${cfg.GAME_LABELS[key]}!`;
        },
        money: ({ key }) => {
            if (game.levels[key] >= (cfg.UPGRADES[key].max ?? Infinity) || !state.spend(state.upgradeCost(key))) return null;
            game.levels[key] += 1;
            app.calculateGraph();
            return `${cfg.UPGRADES[key].name} → nível ${game.levels[key]}`;
        },
        gem: ({ key }) => {
            if (!state.spendGems(state.gemUpgradeCost(key))) return null;
            game.levels[key] += 1;
            return `${cfg.GEM_UPGRADES[key].name} → nível ${game.levels[key]}`;
        }
    };

    drawer.addEventListener('click', event => {
        const tab = event.target.closest('[data-shop-tab]');
        if (tab) {
            shopTab = tab.dataset.shopTab;
            renderDrawer();
            return;
        }
        const button = event.target.closest('[data-buy]');
        const message = button && purchases[button.dataset.buy](button.dataset);
        if (!message) return;
        app.showToast(message);
        refreshUI();
    });

    drawer.querySelector('#gameDrawerClose').addEventListener('click', closeDrawer);
    window.addEventListener('keydown', event => { if (event.key === 'Escape' && activeDrawer) closeDrawer(); });

    /* ---------- Modal com a fórmula do pedido ampliada ---------- */
    const formulaModal = document.createElement('dialog');
    formulaModal.className = 'w-[min(960px,calc(100vw-32px))] p-0 rounded-lg bg-[#151b28] border border-[#2c364d] text-[#e6edf8] shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop:bg-black/60';
    formulaModal.setAttribute('aria-labelledby', 'formulaModalTitle');
    formulaModal.innerHTML = `
        <div class="flex items-center justify-between gap-3 py-3 px-4 border-b border-[#283248]">
            <strong id="formulaModalTitle" class="text-sm font-bold"></strong>
            <button class="w-7 h-7 grid place-items-center rounded bg-[#1b2233] border border-[#2b354b] text-[#9fb0d3] hover:text-white cursor-pointer" type="button" aria-label="Fechar">${heroIcon('xMark', 'w-4 h-4')}</button>
        </div>
        <div class="formula-modal-body py-10 px-6 overflow-hidden whitespace-nowrap text-center text-[44px] text-[#f59e0b]"></div>`;
    document.body.appendChild(formulaModal);
    formulaModal.querySelector('button').addEventListener('click', () => formulaModal.close());
    // Clique fora do conteúdo cai no próprio <dialog>
    formulaModal.addEventListener('click', event => { if (event.target === formulaModal) formulaModal.close(); });
    // Esc fecha só o modal, sem fechar o menu nem acionar atalhos do editor
    formulaModal.addEventListener('keydown', event => event.stopPropagation());

    const openFormulaModal = order => {
        const body = formulaModal.querySelector('.formula-modal-body');
        formulaModal.querySelector('strong').textContent = order.title;
        body.innerHTML = window.GameFormulas.mathHtml(order.latex, order.latex, true);
        formulaModal.showModal();
        window.GameFormulas.fitFormula(body);
    };

    // Cartões de pedido na tela; nulo quando o menu mostra outra coisa
    let orderCards = null;

    const renderDrawer = () => {
        if (!activeDrawer) return;
        const titleEl = drawer.querySelector('#gameDrawerTitle');
        const bodyEl = drawer.querySelector('#gameDrawerBody');

        const previousCards = activeDrawer === 'orders' ? orderCards : null;
        orderCards = null;

        if (activeDrawer === 'orders') {
            titleEl.innerHTML = `${heroIcon('clipboard', 'w-4 h-4 text-[#34d399]')}<span>Pedidos de Fórmulas</span>`;
            orderCards = cfg.ORDERS.map(order => {
                const done = game.completedOrders.has(order.id);
                const goal = state.getOrderGoal(order);
                const delivered = done ? goal.required : state.getOrderProgress(order.id);
                const ready = state.isOrderReadyToClaim(order);
                const pct = Math.min(100, (delivered / goal.required) * 100);
                // Um trecho por etapa: cheio se concluída, parcial na atual
                const stages = cfg.ORDER_STAGES.map((required, index) => {
                    const fill = done || index + 1 < goal.stage ? 100 : index + 1 === goal.stage ? pct : 0;
                    return `<div class="h-2 flex-1 rounded-sm bg-[#0d111a] overflow-hidden" title="Etapa ${index + 1}: ${fmt(required)} entregas"><div class="h-full ${fill === 100 ? 'bg-[#34d399]' : 'bg-[#f59e0b]'}" style="width: ${fill}%"></div></div>`;
                }).join('');
                return `<div class="py-3.5 px-1 space-y-2 ${done ? 'opacity-50' : ''}">
                        <div class="flex items-center justify-between gap-2">
                            <strong class="text-[13px] font-bold text-[#e6edf8]">${order.title}</strong>
                            <span class="shrink-0 py-1 px-2 rounded border border-[#38bdf8]/50 bg-[#38bdf8]/10 font-mono text-[14px] font-extrabold text-[#38bdf8]" title="Recompensa ao concluir a última etapa">+${gemLabel(order.gems)}</span>
                        </div>
                        <button class="order-formula-btn block w-full min-h-[64px] py-2 px-3 overflow-hidden whitespace-nowrap rounded bg-[#1b2233] border border-[#2c364d] text-[18px] text-[#f59e0b] cursor-zoom-in transition-colors hover:border-[#f59e0b]/60" type="button" title="Ampliar fórmula" aria-label="Ampliar fórmula: ${order.title}" data-order-id="${order.id}">${window.GameFormulas.mathHtml(`\\displaystyle ${order.latex}`, order.latex)}</button>
                        <div class="flex items-end justify-between gap-2 font-mono tabular-nums">
                            <span class="leading-none"><strong class="text-[20px] font-extrabold text-white">${fmt(delivered)}</strong><span class="text-[13px] font-bold text-[#8b9bb8]"> / ${fmt(goal.required)}</span></span>
                            <span class="leading-none text-[12px] font-bold ${done ? 'text-[#34d399]' : 'text-[#fbbf24]'}">${done ? `${inlineIcon('check')} Concluído` : `Etapa ${goal.stage} de ${cfg.ORDER_STAGES.length}`}</span>
                        </div>
                        <div class="flex gap-1">${stages}</div>
                        ${ready ? `<button class="order-claim w-full py-2 px-3 rounded border bg-[#34d399] border-[#34d399] text-[#08130e] hover:bg-[#4ade80] font-mono text-[12px] font-bold cursor-pointer transition-colors" type="button" data-order-id="${order.id}">Resgatar +${gemLabel(order.gems)}</button>` : ''}
                    </div>`;
            });

            // Refaz só os cartões que mudaram: as fórmulas são pesadas
            if (previousCards) orderCards.forEach((html, index) => { if (html !== previousCards[index]) bodyEl.children[index].outerHTML = html; });
            else bodyEl.innerHTML = orderCards.join('');
            const isNew = (_, index) => orderCards[index] !== previousCards?.[index];
            const newCards = [...bodyEl.children].filter(isNew);

            const formulaBtns = newCards.map(card => card.querySelector('.order-formula-btn'));
            window.GameFormulas.fitFormulas(formulaBtns);
            formulaBtns.forEach(btn => {
                btn.addEventListener('click', () => openFormulaModal(cfg.ORDERS.find(order => order.id === btn.dataset.orderId)));
            });
            newCards.flatMap(card => card.querySelector('.order-claim') ?? []).forEach(btn => {
                btn.addEventListener('click', () => {
                    const claimed = state.claimOrderReward(btn.dataset.orderId);
                    if (!claimed) return;
                    app.showToast(`Pedido "${claimed.title}" resgatado! +${claimed.gems} gemas`);
                    window.GameFormulas.updateSymbolicPreviews();
                    refreshUI();
                });
            });
        } else if (activeDrawer === 'quests') {
            titleEl.innerHTML = `${heroIcon('trophy', 'w-4 h-4 text-[#f59e0b]')}<span>Quests</span>`;
            bodyEl.innerHTML = cfg.QUESTS.map(quest => {
                const claimed = game.claimedQuests.has(quest.id);
                const curr = quest.progress(game);
                const ready = !claimed && curr >= quest.target;
                const pct = Math.max(0, Math.min(100, (curr / quest.target) * 100));
                return `
                    <div class="flex items-center justify-between gap-3 py-2.5 px-1 ${claimed ? 'opacity-50' : ''}">
                        <div class="min-w-0 flex-1 space-y-1">
                            <strong class="text-xs font-bold text-[#e6edf8]">${quest.title}</strong>
                            <p class="text-[11px] text-[#8b9bb8]">${quest.desc}</p>
                            <div class="h-1 w-full rounded-sm bg-[#0d111a] overflow-hidden">
                                <div class="h-full bg-[#f59e0b]" style="width: ${claimed ? 100 : pct}%"></div>
                            </div>
                        </div>
                        <button class="quest-claim shrink-0 min-w-[68px] py-1.5 px-2.5 rounded border font-mono text-[11px] font-bold cursor-pointer transition-colors ${claimed ? 'bg-[#1a2234] border-[#283248] text-[#647494] cursor-default' : ready ? 'bg-[#f59e0b]/15 border-[#f59e0b] text-[#fbbf24] hover:bg-[#f59e0b]/25' : 'bg-[#1a2234] border-[#2c364d] text-[#8b9bb8] cursor-not-allowed'}" data-quest-id="${quest.id}" ${!ready ? 'disabled' : ''}>
                            ${claimed ? inlineIcon('check') : ready ? `+${fmt(quest.money)}` : `${fmt(Math.min(curr, quest.target))}/${fmt(quest.target)}`}
                        </button>
                    </div>`;
            }).join('');

            bodyEl.querySelectorAll('.quest-claim').forEach(btn => {
                btn.addEventListener('click', () => {
                    const q = cfg.QUESTS.find(item => item.id === btn.dataset.questId);
                    if (!q || game.claimedQuests.has(q.id) || q.progress(game) < q.target) return;
                    game.claimedQuests.add(q.id);
                    game.money += q.money;
                    game.totalEarned += q.money;
                    app.showToast(`Quest "${q.title}" concluída! +${fmt(q.money)}`);
                    refreshUI();
                });
            });
        } else if (activeDrawer === 'shop') {
            titleEl.innerHTML = `${heroIcon('shoppingBag', 'w-4 h-4 text-[#60a5fa]')}<span>Loja</span>`;
            const buyClass = 'shrink-0 py-1 px-2 rounded border font-mono text-[11px] font-bold tabular-nums cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed';
            const moneyClass = `${buyClass} border-[#34d399]/50 bg-[#34d399]/10 text-[#34d399] enabled:hover:bg-[#34d399]/25`;
            const gemClass = `${buyClass} border-[#38bdf8]/50 bg-[#38bdf8]/10 text-[#38bdf8] enabled:hover:bg-[#38bdf8]/25`;
            const heading = (text, color) => `<div class="pt-3 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em]" style="color: ${color}">${text}</div>`;

            const machineCard = type => {
                const owned = state.ownsMachine(type);
                const name = cfg.GAME_LABELS[type];
                const variants = Object.entries(app.instantiateNode(type, 'shop', 0, 0).variants());
                const chips = variants.map(([variant, { label }]) => (state.ownsVariant(type, variant)
                    ? `<span class="flex items-center gap-1 py-1 px-2 rounded bg-[#1a2234] border border-[#2c364d] text-[11px] text-[#8b9bb8]">${inlineIcon('check')}${label}</span>`
                    : `<button class="flex items-center gap-1.5 py-1 px-2 rounded bg-[#1b2233] border border-[#34d399]/40 text-[11px] text-[#e6edf8] cursor-pointer transition-colors enabled:hover:bg-[#34d399]/15 disabled:opacity-45 disabled:cursor-not-allowed" type="button" data-buy="variant" data-key="${type}" data-variant="${variant}" data-cost="${state.variantPrice(type, variant)}">${label}<strong class="font-mono text-[#34d399]">${fmt(state.variantPrice(type, variant))}</strong></button>`)).join('');
                return `
                    <div class="py-2.5 px-1 space-y-2" data-machine="${type}">
                        <div class="flex items-center gap-2.5">
                            <span class="grid w-8 h-8 flex-[0_0_32px] place-items-center rounded border" style="color: ${colorForType(type)}; border-color: ${colorForType(type)}55; background: ${colorForType(type)}1f">${nodeIcon(type)}</span>
                            <div class="min-w-0 flex-1">
                                <strong class="block text-xs font-bold text-[#e6edf8]">${name}</strong>
                                ${!owned && variants.length ? `<small class="text-[10.5px] text-[#8b9bb8]">Vem com ${variants[0][1].label}</small>` : ''}
                            </div>
                            ${owned
                                ? `<span class="shrink-0 text-[11px] font-bold text-[#34d399]">${inlineIcon('check')} Comprado</span>`
                                : `<button class="${moneyClass}" type="button" data-buy="machine" data-key="${type}" data-cost="${state.machinePrice(type)}" aria-label="Comprar ${name}">${fmt(state.machinePrice(type))}</button>`}
                        </div>
                        ${owned && chips ? `<div class="flex flex-wrap gap-1.5">${chips}</div>` : ''}
                    </div>`;
            };

            const upgradeCard = (kind, key, upgrade, cost) => {
                const maxed = upgrade.max && game.levels[key] >= upgrade.max;
                return `
                    <div class="flex items-center justify-between gap-3 py-2.5 px-1">
                        <div>
                            <div class="flex items-center gap-2"><strong class="text-xs font-bold text-[#e6edf8]">${upgrade.name}</strong><span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#1f283b] border border-[#2c364d] text-[#9fb0d3]">Nv ${game.levels[key]}</span></div>
                            <small class="text-[11px] text-[#8b9bb8]">${upgrade.desc}</small>
                        </div>
                        <button class="${kind === 'gem' ? gemClass : moneyClass}" type="button" data-buy="${kind}" data-key="${key}" data-cost="${maxed ? Infinity : cost}" aria-label="Comprar ${upgrade.name}">${maxed ? 'MAX' : kind === 'gem' ? gemLabel(cost) : fmt(cost)}</button>
                    </div>`;
            };

            const tab = (id, label) => `<button class="flex-1 py-1.5 rounded border text-[11px] font-bold cursor-pointer transition-colors ${shopTab === id ? 'bg-[#60a5fa]/15 border-[#60a5fa] text-[#bfdbfe]' : 'bg-[#1b2233] border-[#2c364d] text-[#8b9bb8] hover:text-white'}" type="button" data-shop-tab="${id}" aria-pressed="${shopTab === id}">${label}</button>`;
            const machines = [['input', 'Núcleo'], ['calculation', 'Processadores'], ['geometry', 'Conversores']].map(([category, label]) => `
                ${heading(label, CATEGORY_COLORS[category])}
                <div class="divide-y divide-[#232c3f]">${Object.keys(cfg.GAME_LABELS).filter(type => categoryForType(type) === category).map(machineCard).join('')}</div>`).join('');
            const upgrades = `
                ${heading(`${inlineIcon('banknotes')} Dinheiro`, '#34d399')}
                <div class="divide-y divide-[#232c3f]">${Object.entries(cfg.UPGRADES).map(([key, upgrade]) => upgradeCard('money', key, upgrade, state.upgradeCost(key))).join('')}</div>
                ${heading(`${inlineIcon('gem')} Gemas (permanentes)`, '#38bdf8')}
                <div class="divide-y divide-[#232c3f]">${Object.entries(cfg.GEM_UPGRADES).map(([key, upgrade]) => upgradeCard('gem', key, upgrade, state.gemUpgradeCost(key))).join('')}</div>`;

            bodyEl.innerHTML = `<div><div class="flex gap-1.5">${tab('machines', 'Máquinas')}${tab('upgrades', 'Melhorias')}</div>${shopTab === 'machines' ? machines : upgrades}</div>`;
            updateShopButtons();
        } else if (activeDrawer === 'prestige') {
            titleEl.innerHTML = `${heroIcon('sparkles', 'w-4 h-4 text-[#e879f9]')}<span>Prestígio</span>`;
            const req = state.prestigeRequirement();
            const canPrestige = game.totalEarned >= req;
            const pct = Math.max(0, Math.min(100, (game.totalEarned / req) * 100));
            const nextMult = Math.pow(1.5, game.prestige + 1).toFixed(2).replace('.', ',');
            const currMult = state.prestigeMult().toFixed(2).replace('.', ',');
            const gemBonus = state.prestigeGemReward();

            bodyEl.innerHTML = `
                <div class="py-3 space-y-3">
                    <div class="flex items-center justify-between p-3 rounded bg-[#1a2234] border border-[#2c364d]">
                        <div>
                            <div class="font-mono text-[10px] font-bold uppercase tracking-wider text-[#e879f9]">Prestígio Atual</div>
                            <div class="font-mono text-xl font-extrabold text-white">Nv ${game.prestige}</div>
                        </div>
                        <div class="text-right">
                            <div class="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8b9bb8]">Multiplicador</div>
                            <div class="font-mono text-xl font-extrabold text-[#34d399]">×${currMult}</div>
                        </div>
                    </div>
                    <div class="space-y-1.5">
                        <div class="flex justify-between font-mono text-[11px]">
                            <span class="text-[#8b9bb8]">Meta de ganho total</span>
                            <span class="font-bold text-[#f59e0b]">${fmt(game.totalEarned)} / ${fmt(req)}</span>
                        </div>
                        <div class="h-1.5 w-full rounded-sm bg-[#0d111a] overflow-hidden">
                            <div class="h-full bg-[#e879f9]" style="width: ${pct}%"></div>
                        </div>
                    </div>
                </div>
                <div class="py-3 text-[11.5px] space-y-1.5 text-[#cbd5f5]">
                    <div class="font-bold text-white">Recompensas ao prestigiar:</div>
                    <div>• Multiplicador permanente sobe para <strong class="font-mono text-[#34d399]">×${nextMult}</strong></div>
                    <div>• Bônus de <strong class="font-mono text-[#38bdf8]">+${gemLabel(gemBonus)}</strong></div>
                    <div class="pt-1 text-[#7c8ba8] text-[10.5px]">Reinicia dinheiro, nós, máquinas compradas e melhorias de dinheiro. Mantém Gemas, melhorias de Gema e Prestígio.</div>
                </div>
                <div class="pt-3">
                    <button id="doPrestigeBtn" type="button" class="w-full py-2.5 px-4 rounded font-mono font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors ${canPrestige ? 'bg-[#e879f9]/20 border border-[#e879f9] text-[#f5d0ff] hover:bg-[#e879f9]/30' : 'bg-[#1a2234] border border-[#2c364d] text-[#647494] cursor-not-allowed'}" ${!canPrestige ? 'disabled' : ''}>
                        ${canPrestige ? `${inlineIcon('sparkles')} Fazer Prestígio (+${gemLabel(gemBonus)})` : `Faltam ${fmt(req - game.totalEarned)}`}
                    </button>
                </div>`;

            bodyEl.querySelector('#doPrestigeBtn')?.addEventListener('click', () => {
                if (game.totalEarned < req) return;
                game.prestige += 1;
                game.gems += gemBonus;
                game.money = 0; game.totalEarned = 0; game.lastIncome = 0;
                game.levels.value = 0; game.levels.speed = 0; game.levels.multiplier = 0;
                game.owned.clear();
                game.boostActive = false;
                state.loadStarter();
                app.showToast(`Prestígio ${game.prestige} alcançado! +${gemBonus} gemas`);
                refreshUI();
            });
        }
    };

    /* ---------- Eventos de UI ---------- */
    rightRail.querySelector('#btnOpenOrders').addEventListener('click', () => openDrawer('orders'));
    rightRail.querySelector('#btnOpenQuests').addEventListener('click', () => openDrawer('quests'));
    rightRail.querySelector('#btnOpenShop').addEventListener('click', () => openDrawer('shop'));
    rightRail.querySelector('#btnOpenPrestige').addEventListener('click', () => openDrawer('prestige'));

    bottomRightDock.querySelector('#utilZoomOut').addEventListener('click', () => app.zoomBy(-0.1));
    bottomRightDock.querySelector('#utilZoomIn').addEventListener('click', () => app.zoomBy(0.1));
    bottomRightDock.querySelector('#utilZoomReset').addEventListener('click', () => app.zoomBy(1 - app.scale));
    bottomRightDock.querySelector('#utilDelete').addEventListener('click', () => app.deleteSelected());

    topLeftHud.querySelector('#gameBoostToggle').addEventListener('click', () => {
        state.toggleBoost();
        refreshUI();
    });

    /* ---------- Ícones Heroicons na Tabbar & Rótulos ---------- */
    const tabIconMap = { input: 'bolt', calculation: 'cog', geometry: 'cube' };
    document.querySelectorAll('#tabbar .tab-btn').forEach(btn => {
        const iconName = tabIconMap[btn.dataset.tab];
        const firstSpan = btn.querySelector('span');
        if (iconName && firstSpan) firstSpan.innerHTML = heroIcon(iconName, 'w-3.5 h-3.5');
    });

    /* ---------- Rótulos na Tabbar ---------- */
    document.title = 'Node Tycoon';
    document.querySelectorAll('.drag-btn').forEach(button => {
        const label = cfg.GAME_LABELS[button.dataset.type];
        const strong = button.querySelector('strong');
        if (label && strong) strong.textContent = label;
    });

    /* ---------- Feedback Visual & Refresh ---------- */
    const floatText = (node, text) => {
        if (document.hidden || node.onScreen === false) return;
        const label = document.createElement('div');
        label.className = `money-float whitespace-nowrap absolute z-50 left-1/2 -top-2 pointer-events-none -translate-x-1/2 font-mono font-bold text-[#34d399] drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] animate-money-float`;
        label.textContent = text;
        node.element.appendChild(label);
        setTimeout(() => label.remove(), 1000);
    };

    const pulseNode = node => {
        if (document.hidden || node.onScreen === false) return;
        node.element.style.boxShadow = '0 0 0 2px rgba(52, 211, 153, 0.55), 0 12px 28px rgba(52, 211, 153, 0.16)';
        setTimeout(() => { if (node.element) node.element.style.boxShadow = ''; }, 220);
    };

    // Escrever o mesmo conteúdo também refaz o layout, então só escreve o que mudou
    const setHtml = (element, html) => {
        if (element.shownHtml === html) return;
        element.shownHtml = html;
        element.innerHTML = html;
    };

    // Várias entregas no mesmo quadro viram uma atualização só
    let refreshQueued = false;
    const refreshUI = () => {
        if (refreshQueued) return;
        refreshQueued = true;
        requestAnimationFrame(() => {
            refreshQueued = false;
            renderUI();
        });
    };

    const renderUI = () => {
        setHtml(topLeftHud.querySelector('#gameMoney'), fmt(game.money));
        setHtml(topLeftHud.querySelector('#gameIncome'), `+${fmt(game.lastIncome)}/c${game.boostActive ? ` ${inlineIcon('bolt')}2×` : ''}`);
        setHtml(topLeftHud.querySelector('#gameGems'), fmt(game.gems));

        const hasReadyOrder = cfg.ORDERS.some(o => state.isOrderReadyToClaim(o));
        rightRail.querySelector('#ordersBadge').classList.toggle('hidden', !hasReadyOrder);

        const hasClaimableQuest = cfg.QUESTS.some(q => !game.claimedQuests.has(q.id) && q.progress(game) >= q.target);
        rightRail.querySelector('#questsBadge').classList.toggle('hidden', !hasClaimableQuest);
        rightRail.querySelector('#prestigeBadge').classList.toggle('hidden', game.totalEarned < state.prestigeRequirement());

        setHtml(topLeftHud.querySelector('#gameBoostSeconds'), `${Math.floor(game.boostSeconds)}s`);
        const boostBtn = topLeftHud.querySelector('#gameBoostToggle');
        boostBtn.disabled = !game.boostActive && game.boostSeconds < 1;
        const boostLabel = game.boostActive ? 'Pausar booster de 2×' : 'Ativar booster de 2×';
        if (boostBtn.title !== boostLabel) {
            boostBtn.title = boostLabel;
            boostBtn.setAttribute('aria-label', boostLabel);
            boostBtn.classList.toggle('active', game.boostActive);
            boostBtn.innerHTML = heroIcon(game.boostActive ? 'pause' : 'play', 'w-3.5 h-3.5');
        }

        document.querySelectorAll('.drag-btn').forEach(button => {
            const type = button.dataset.type;
            const unlocked = state.ownsMachine(type);
            const price = state.nodePrice(type);
            let tag = button.querySelector('.price-tag');
            if (!tag) {
                tag = document.createElement('em');
                tag.className = 'price-tag ml-auto not-italic font-mono text-[10.5px] text-[#34d399] whitespace-nowrap group-[.unaffordable]:text-[#ff7b7b]';
                button.appendChild(tag);
            }
            if (!unlocked) {
                setHtml(tag, `${inlineIcon('lockClosed')} Loja`);
                button.classList.remove('unaffordable');
                button.classList.add('opacity-50');
            } else {
                setHtml(tag, fmt(price));
                button.classList.remove('opacity-50');
                button.classList.toggle('unaffordable', game.money < price);
            }
        });

        app.nodes.forEach(node => {
            if (node.onScreen === false) return;
            if (node instanceof NumberNode) {
                const upgradeBtn = node.element.querySelector('[data-action="upgrade-value"]');
                if (upgradeBtn) {
                    const cost = state.nodeUpgradeCost(node);
                    upgradeBtn.disabled = game.money < cost;
                    const label = upgradeBtn.querySelector('small');
                    if (label) setHtml(label, fmt(cost));
                }
                const outputBtn = node.element.querySelector('[data-action="add-output"]');
                if (outputBtn) {
                    const maxed = node.outputCount >= 4;
                    const cost = state.outputGemCost(node);
                    outputBtn.disabled = maxed || game.gems < cost;
                    const label = outputBtn.querySelector('small');
                    if (label) setHtml(label, maxed ? 'Máx' : gemLabel(cost));
                }
            } else if (node instanceof OperationNode) {
                const removeBtn = node.element.querySelector('[data-action="remove-input"]');
                const addBtn = node.element.querySelector('[data-action="add-input"]');
                const maxed = node.inputCount >= 4;
                const cost = state.inputGemCost(node);
                if (removeBtn) removeBtn.disabled = node.inputCount <= 2;
                if (addBtn) {
                    addBtn.disabled = maxed || game.gems < cost;
                    addBtn.title = maxed ? 'Máximo de entradas' : `Adicionar entrada (${cost} gemas)`;
                    const costLabel = addBtn.querySelector('small');
                    if (costLabel) setHtml(costLabel, maxed ? 'Máx' : gemLabel(cost));
                }
            }
        });

        if (activeDrawer) {
            const ordProg = cfg.ORDERS.map(order => `${state.getOrderGoal(order).stage}:${state.getOrderProgress(order.id)}`).join();
            // Pedidos e Loja não são refeitos pelo dinheiro, que muda a cada entrega
            const snapshotKey = `${activeDrawer}|${['orders', 'shop'].includes(activeDrawer) ? '' : Math.floor(game.money)}|${Object.values(game.levels)}|${game.gems}|${game.owned.size}|${game.prestige}|${ordProg}|${game.completedOrders.size}|${game.claimedQuests.size}|${hasReadyOrder}`;
            if (drawer.dataset.renderKey !== snapshotKey) {
                drawer.dataset.renderKey = snapshotKey;
                renderDrawer();
            }
            updateShopButtons();
        }
    };

    window.GameUI = { refreshUI, openShop, floatText, pulseNode, bottomRightDock };
})();
