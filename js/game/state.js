'use strict';

(() => {
    const cfg = window.GameConfig;
    const app = window.app;

    const game = {
        money: 0,
        gems: 0,
        totalEarned: 0,
        lastIncome: 0,
        prestige: 0,
        levels: { value: 0, speed: 0, multiplier: 0, gemMult: 0 },
        unlockedTier: 1,
        claimedQuests: new Set(),
        completedOrders: new Set(),
        orderProgress: {},
        orderStages: {},
        overclockCount: 0,
        maxChainTypes: 0,
        irrationalCount: 0,
        boostSeconds: 0,
        boostActive: false,
        free: false
    };

    const nodeTier = type => cfg.TIERS.find(tier => tier.types.includes(type))?.level || 1;
    const isUnlocked = type => nodeTier(type) <= game.unlockedTier;
    const numberValue = () => 1 + game.levels.value;
    const tickMs = () => Math.max(150, Math.round(1000 * Math.pow(0.88, game.levels.speed)));
    const toggleBoost = () => {
        if (!game.boostActive && game.boostSeconds < 1) return;
        game.boostActive = !game.boostActive;
        if (game.boostActive) game.overclockCount += 1;
    };
    // Chamado a cada segundo: pausado acumula uma fração, ativo gasta 1 e desliga sem um segundo inteiro
    const tickBoost = () => {
        game.boostSeconds = Math.max(0, Math.min(cfg.BOOST_MAX_SECONDS, game.boostSeconds + (game.boostActive ? -1 : cfg.BOOST_GAIN_PER_SECOND)));
        if (game.boostSeconds < 1) game.boostActive = false;
    };
    const prestigeMult = () => Math.pow(1.5, game.prestige);
    const prestigeRequirement = () => Math.ceil(25000 * Math.pow(5, game.prestige));
    const prestigeGemReward = () => 10 + game.prestige * 5;
    const moneyMult = () => Math.pow(1.25, game.levels.multiplier) * Math.pow(1.5, game.levels.gemMult) * prestigeMult() * (game.boostActive ? 2 : 1);
    const upgradeCost = key => Math.ceil(cfg.UPGRADES[key].base * Math.pow(cfg.UPGRADES[key].growth, game.levels[key]));
    const gemUpgradeCost = key => Math.ceil(cfg.GEM_UPGRADES[key].base * Math.pow(cfg.GEM_UPGRADES[key].growth, game.levels[key]));
    const countType = type => [...app.nodes.values()].filter(node => node.type === type).length;
    const nodePrice = (type, extra = 0) => Math.ceil((cfg.BASE_PRICES[type] ?? 50) * Math.pow(cfg.PRICE_GROWTH, countType(type) + extra));
    const nodeUpgradeCost = node => Math.ceil(8 * Math.pow(1.5, (node.valueLevel || 0) / 2));
    const outputGemCost = node => Math.ceil(3 * Math.pow(2, Math.max(0, (node.outputCount || 1) - 1)));
    const inputGemCost = node => Math.ceil(4 * Math.pow(2, Math.max(0, (node.inputCount || 2) - 2)));

    const spend = amount => {
        if (game.money < amount) return false;
        game.money -= amount;
        window.GameUI?.refreshUI();
        return true;
    };

    const spendGems = amount => {
        if (game.gems < amount) return false;
        game.gems -= amount;
        window.GameUI?.refreshUI();
        return true;
    };

    const getOrderProgress = id => Math.max(0, Number(game.orderProgress[id]) || 0);

    const getOrderGoal = order => {
        const last = cfg.ORDER_STAGES.length;
        const stage = Math.min(last, Math.max(0, Number(game.orderStages[order.id]) || 0) + 1);
        return { stage, required: cfg.ORDER_STAGES[stage - 1], isLast: stage === last };
    };

    const isOrderReadyToClaim = order => {
        if (!order || game.completedOrders.has(order.id)) return false;
        const { required, isLast } = getOrderGoal(order);
        return isLast && getOrderProgress(order.id) >= required;
    };

    // Etapas intermediárias avançam sozinhas; a última espera o resgate
    const recordOrderDelivery = order => {
        if (game.completedOrders.has(order.id) || isOrderReadyToClaim(order)) return { incremented: false, stageDone: 0 };
        const { stage, required, isLast } = getOrderGoal(order);
        const next = getOrderProgress(order.id) + 1;
        const finished = next >= required;
        if (finished && !isLast) game.orderStages[order.id] = stage;
        game.orderProgress[order.id] = finished && !isLast ? 0 : next;
        return { incremented: true, stageDone: finished ? stage : 0 };
    };

    const claimOrderReward = id => {
        const order = cfg.ORDERS.find(o => o.id === id);
        if (!isOrderReadyToClaim(order)) return null;
        game.completedOrders.add(order.id);
        game.gems += order.gems;
        save();
        return order;
    };

    const save = () => {
        try {
            localStorage.setItem(cfg.SAVE_KEY, JSON.stringify({
                version: 2,
                money: game.money,
                gems: game.gems,
                totalEarned: game.totalEarned,
                prestige: game.prestige,
                levels: game.levels,
                unlockedTier: game.unlockedTier,
                claimedQuests: [...game.claimedQuests],
                completedOrders: [...game.completedOrders],
                orderProgress: game.orderProgress,
                orderStages: game.orderStages,
                overclockCount: game.overclockCount,
                boostSeconds: game.boostSeconds,
                maxChainTypes: game.maxChainTypes,
                irrationalCount: game.irrationalCount,
                graph: app.snapshot()
            }));
        } catch { /* armazenamento indisponível */ }
    };

    const loadGraph = graph => {
        app.restore(JSON.stringify(graph));
        app.history = [JSON.stringify(app.snapshot())];
        app.historyIndex = 0;
    };

    const loadStarter = () => {
        const center = app.clientToCanvas(window.innerWidth / 2, window.innerHeight / 2);
        const startX = snapToGrid(center.x - 288);
        const startY = snapToGrid(center.y - 72);
        loadGraph({
            nodes: [
                { id: 'start_number', type: 'number', x: startX, y: startY, state: { outputCount: 1, valueLevel: 0 } },
                { id: 'start_result', type: 'result', x: startX + 336, y: startY, state: {} }
            ],
            connections: [{ id: 'start_link', fromNode: 'start_number', fromPort: 'out1', toNode: 'start_result', toPort: 'in', waypoints: [] }]
        });
    };

    // Versão 1: cada nível do Gerador valia +1 e existia o Gerador 1,5×
    const migrateGraph = graph => {
        graph.nodes?.forEach(node => {
            const level = Number(node.state?.valueLevel) || 0;
            if (node.type === 'number') node.state = { ...node.state, valueLevel: level * 2 };
            if (node.type === 'decimal') {
                node.type = 'number';
                node.state = { ...node.state, valueLevel: level * 3 + 1 };
            }
        });
    };

    const loadSaved = () => {
        try {
            const data = JSON.parse(localStorage.getItem(cfg.SAVE_KEY) || 'null');
            if (data) {
                game.money = Number(data.money) || 0;
                game.gems = Number(data.gems) || 0;
                game.totalEarned = Number(data.totalEarned) || 0;
                game.prestige = Math.max(0, Number(data.prestige) || 0);
                game.unlockedTier = Math.max(1, Math.min(4, Number(data.unlockedTier) || 1));
                if (Array.isArray(data.claimedQuests)) data.claimedQuests.forEach(id => game.claimedQuests.add(id));
                if (Array.isArray(data.completedOrders)) data.completedOrders.forEach(id => game.completedOrders.add(id));
                if (data.orderStages && typeof data.orderStages === 'object') game.orderStages = { ...data.orderStages };
                if (data.orderProgress && typeof data.orderProgress === 'object') game.orderProgress = { ...data.orderProgress };
                game.overclockCount = Math.max(0, Number(data.overclockCount) || 0);
                game.boostSeconds = Math.max(0, Math.min(cfg.BOOST_MAX_SECONDS, Number(data.boostSeconds) || 0));
                game.maxChainTypes = Math.max(0, Number(data.maxChainTypes) || 0);
                game.irrationalCount = Math.max(0, Number(data.irrationalCount) || 0);
                Object.keys(game.levels).forEach(key => { game.levels[key] = Math.max(0, Number(data.levels?.[key]) || 0); });
                if (!data.version && data.graph) migrateGraph(data.graph);
                loadGraph(data.graph || { nodes: [], connections: [] });
            } else {
                loadStarter();
            }
        } catch {
            loadStarter();
        }
    };

    const resetAll = () => {
        try { localStorage.removeItem(cfg.SAVE_KEY); } catch { /* ignora */ }
        game.money = 0; game.gems = 0; game.totalEarned = 0; game.lastIncome = 0; game.prestige = 0;
        game.levels = { value: 0, speed: 0, multiplier: 0, gemMult: 0 };
        game.unlockedTier = 1;
        game.claimedQuests.clear();
        game.overclockCount = 0;
        game.maxChainTypes = 0;
        game.irrationalCount = 0;
        game.boostSeconds = 0;
        game.boostActive = false;
        loadStarter();
    };

    window.game = game;
    window.GameState = {
        game, nodeTier, isUnlocked, numberValue, tickMs, toggleBoost, tickBoost,
        prestigeMult, prestigeRequirement, prestigeGemReward,
        moneyMult, upgradeCost, gemUpgradeCost, countType, nodePrice,
        nodeUpgradeCost, outputGemCost, inputGemCost, spend, spendGems,
        getOrderProgress, getOrderGoal, isOrderReadyToClaim, recordOrderDelivery, claimOrderReward,
        save, loadGraph, loadStarter, loadSaved
    };
})();
