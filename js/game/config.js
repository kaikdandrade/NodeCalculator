'use strict';

window.GameConfig = {
    SAVE_KEY: 'nodeTycoonSave',
    PRICE_GROWTH: 1.15,
    REFUND: 0.5,
    OVERCLOCK_DURATION_MS: 10000,
    OVERCLOCK_COOLDOWN_MS: 25000,
    BASE_GEM_DROP_CHANCE: 0.15,

    BASE_PRICES: {
        number: 10, order: 20, decimal: 30, pi: 60, euler: 60,
        operation: 15, modulo: 40, power: 750, root: 150, sqrt: 90,
        percentage: 60, log: 200, average: 40, minimum: 30, maximum: 30,
        absolute: 20, round: 20, sine: 120, cosine: 120, tangent: 120,
        area: 300, perimeter: 250, volume: 600, hypotenuse: 200, distance2d: 250,
        result: 50
    },

    TIERS: [
        { level: 1, name: 'Básico', cost: 0, types: ['number', 'order', 'operation', 'result'] },
        { level: 2, name: 'Expansão', cost: 120, types: ['decimal', 'percentage', 'average', 'minimum', 'maximum', 'absolute', 'round'] },
        { level: 3, name: 'Alta Energia', cost: 850, types: ['pi', 'euler', 'modulo', 'sqrt', 'root', 'sine', 'cosine', 'tangent'] },
        { level: 4, name: 'Reatores', cost: 4500, types: ['power', 'log', 'area', 'perimeter', 'volume', 'hypotenuse', 'distance2d'] }
    ],

    GAME_LABELS: {
        number: 'Gerador',
        order: 'Pedidos',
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
    },

    UPGRADES: {
        value:      { name: 'Potência Base',  desc: 'Todos os geradores emitem +1',  base: 25,  growth: 1.7 },
        speed:      { name: 'Velocidade',     desc: 'Ciclos 12% mais rápidos',        base: 60,  growth: 1.9, max: 15 },
        multiplier: { name: 'Multiplicador',  desc: 'Lucro ×1,25 por nível',          base: 250, growth: 2.4 }
    },

    GEM_UPGRADES: {
        gemMult: { name: 'Fator Gema',   desc: 'Lucro total ×1,5 por nível',        base: 5, growth: 2 },
        gemDrop: { name: 'Imã de Gemas', desc: '+5% chance de drop de 💎 por ciclo', base: 4, growth: 1.8, max: 7 }
    },

    DELIVERY_PROFILES: {
        number:      { tag: 'Inteiro',      mult: 1.0 },
        decimal:     { tag: 'Decimal',      mult: 1.6 },
        pi:          { tag: 'Constante π',  mult: 2.8, irrational: true },
        euler:       { tag: 'Constante e',  mult: 2.8, irrational: true },
        operation:   { tag: 'Composto',     mult: 1.5 },
        absolute:    { tag: 'Absoluto',     mult: 1.7 },
        round:       { tag: 'Ajustado',     mult: 1.7 },
        minimum:     { tag: 'Limitado',     mult: 1.8 },
        maximum:     { tag: 'Pico',         mult: 1.8 },
        average:     { tag: 'Estável',      mult: 2.0 },
        percentage:  { tag: 'Percentual',   mult: 2.2 },
        modulo:      { tag: 'Modular',      mult: 2.5 },
        sqrt:        { tag: 'Raiz √',       mult: 2.8, irrational: true },
        root:        { tag: 'Raiz ⁿ√',      mult: 3.2, irrational: true },
        sine:        { tag: 'Onda Sen',     mult: 3.5 },
        cosine:      { tag: 'Onda Cos',     mult: 3.5 },
        tangent:     { tag: 'Onda Tan',     mult: 3.8 },
        log:         { tag: 'Logarítmico',  mult: 4.5 },
        power:       { tag: 'Exponencial',  mult: 5.0 },
        hypotenuse:  { tag: 'Vetorial',     mult: 5.2 },
        perimeter:   { tag: 'Perímetro',    mult: 5.5 },
        distance2d:  { tag: 'Radar 2D',     mult: 5.8 },
        area:        { tag: 'Espacial 2D',  mult: 6.0 },
        volume:      { tag: 'Volumétrico',  mult: 6.8 }
    },

    QUESTS: [
        { id: 'q1',  title: 'Primeira Entrega',   desc: 'Ganhe $ 20 no total',                 gems: 3,  progress: g => g.totalEarned,      target: 20 },
        { id: 'q2',  title: 'Fábrica Conectada',  desc: 'Tenha 3 nós no fluxo',                gems: 4,  progress: () => window.app.nodes.size, target: 3 },
        { id: 'q3',  title: 'Energia Máxima',     desc: 'Ative o Overclock (⚡ 2×)',           gems: 5,  progress: g => g.overclockCount,   target: 1 },
        { id: 'q4',  title: 'Entrega Elaborada',  desc: 'Entregue combinando 2+ tipos de nós', gems: 6,  progress: g => g.maxChainTypes,    target: 2 },
        { id: 'q5',  title: 'Nova Tecnologia',    desc: 'Desbloqueie o Tier 2',                gems: 6,  progress: g => g.unlockedTier,     target: 2 },
        { id: 'q6',  title: 'Número Irracional',  desc: 'Entregue um fluxo com √, π ou e',     gems: 10, progress: g => g.irrationalCount,  target: 1 },
        { id: 'q7',  title: 'Cadeia Complexa',    desc: 'Entregue combinando 3+ tipos de nós', gems: 14, progress: g => g.maxChainTypes,    target: 3 },
        { id: 'q8',  title: 'Alta Voltagem',      desc: 'Desbloqueie o Tier 3',                gems: 14, progress: g => g.unlockedTier,     target: 3 },
        { id: 'q9',  title: 'Entrega Suprema',    desc: 'Entregue combinando 4+ tipos de nós', gems: 25, progress: g => g.maxChainTypes,    target: 4 },
        { id: 'q10', title: 'Reatores Nucleares', desc: 'Desbloqueie o Tier 4',                gems: 30, progress: g => g.unlockedTier,     target: 4 }
    ],

    ORDERS: [
        { id: 'o1', title: 'Soma Simples',      hint: 'a + b',        desc: 'Entregue somas (+) no nó Pedidos',           required: 5,    money: 60,    gems: 3,  match: info => info.opTypes.has('add') },
        { id: 'o2', title: 'Multiplicação',     hint: 'a × b',        desc: 'Entregue multiplicações (×) no nó Pedidos',  required: 20,   money: 150,   gems: 4,  match: info => info.opTypes.has('multiply') },
        { id: 'o3', title: 'Fração de Divisão', hint: 'a / b',        desc: 'Entregue divisões (÷) em fração',            required: 50,   money: 350,   gems: 5,  match: info => info.opTypes.has('divide') },
        { id: 'o4', title: 'Média Aritmética',  hint: '(a + b) / 2',  desc: 'Entregue médias aritméticas (Tier 2)',       required: 100,  money: 800,   gems: 7,  match: info => info.types.has('average') },
        { id: 'o5', title: 'Raiz Quadrada',     hint: '√a',           desc: 'Entregue raízes quadradas (Tier 3)',         required: 250,  money: 2000,  gems: 10, match: info => info.types.has('sqrt') },
        { id: 'o6', title: 'Onda Senoidal',     hint: 'sen(a)',       desc: 'Entregue fórmulas de seno (Tier 3)',         required: 500,  money: 5000,  gems: 14, match: info => info.types.has('sine') },
        { id: 'o7', title: 'Potência Pura',     hint: 'a^b',          desc: 'Entregue fórmulas exponenciais (Tier 4)',    required: 1000, money: 15000, gems: 20, match: info => info.types.has('power') },
        { id: 'o8', title: 'Logaritmo',         hint: 'log_b(a)',     desc: 'Entregue logaritmos (Tier 4)',               required: 5000, money: 50000, gems: 35, match: info => info.types.has('log') }
    ]
};
