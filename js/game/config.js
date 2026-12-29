'use strict';

window.GameConfig = {
    // Manter igual ao package.json, que o navegador não consegue ler
    VERSION: '1.0.0',
    SAVE_KEY: 'nodeTycoonSave',
    PRICE_GROWTH: 1.15,
    REFUND: 0.5,
    BOOST_MAX_SECONDS: 120,
    BOOST_GAIN_PER_SECOND: 1 / 4,

    BASE_PRICES: {
        number: 10, order: 20, inverter: 30, pi: 60, euler: 60,
        operation: 15, modulo: 40, power: 750, root: 150, sqrt: 90,
        percentage: 60, log: 200, average: 40, minimum: 30, maximum: 30,
        absolute: 20, round: 20, sine: 120, cosine: 120, tangent: 120,
        area: 300, perimeter: 250, volume: 600, hypotenuse: 200, distance2d: 250,
        cartesian: 350, vector: 100, vectorOperation: 180, vectorField: 500,
        result: 50
    },

    // Preço na Loja para liberar a máquina; as que não estão aqui já começam liberadas
    MACHINE_PRICES: {
        absolute: 30, round: 30, minimum: 40, maximum: 40, inverter: 60, average: 60, percentage: 80,
        modulo: 150, sqrt: 200, pi: 250, euler: 250, sine: 300, cosine: 300, vector: 300, root: 350, tangent: 350, vectorOperation: 600,
        hypotenuse: 800, log: 900, cartesian: 900, distance2d: 1000, perimeter: 1000, area: 1200, power: 1200, volume: 2000, vectorField: 2500
    },

    // Tipos vendidos na Loja; o que não está aqui vem junto com a máquina
    VARIANT_PRICES: {
        operation: { subtract: 30, multiply: 60, divide: 120 },
        round: { down: 30 },
        vectorOperation: { subtract: 200, scale: 300, magnitude: 300, dot: 500, cross: 600 },
        area: { square: 300, rectangle: 500, triangle: 600, rhombus: 700, parallelogram: 700, trapezoid: 900, ellipse: 1200 },
        perimeter: { square: 250, rectangle: 400, rhombus: 400, triangle: 500, parallelogram: 500, trapezoid: 800, regularPolygon: 1000 },
        volume: { cube: 500, cylinder: 1000, cone: 1200, trapezoidalPrism: 1600 },
        cartesian: { line: 600, parabola: 1200 },
        vectorField: { radial: 800, saddle: 1000, spiral: 1500 }
    },

    GAME_LABELS: {
        number: 'Gerador',
        order: 'Pedidos',
        inverter: 'Inversor',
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
        absolute: 'Valor Absoluto',
        round: 'Arredondador',
        sine: 'Onda Sen',
        cosine: 'Onda Cos',
        tangent: 'Onda Tan',
        area: 'Campo Área',
        perimeter: 'Campo Perímetro',
        volume: 'Núcleo Volume',
        hypotenuse: 'Vetor c²',
        distance2d: 'Radar 2D',
        cartesian: 'Plano Cartesiano',
        vector: 'Vetor',
        vectorOperation: 'Operação de Vetores',
        vectorField: 'Campo Vetorial',
        result: 'Resultado'
    },

    UPGRADES: {
        value:      { name: 'Potência Base',  desc: 'Todos os geradores emitem +1',  base: 25,  growth: 1.7 },
        speed:      { name: 'Velocidade',     desc: 'Ciclos 12% mais rápidos',        base: 60,  growth: 1.9, max: 15 },
        multiplier: { name: 'Multiplicador',  desc: 'Lucro ×1,25 por nível',          base: 250, growth: 2.4 }
    },

    GEM_UPGRADES: {
        gemMult: { name: 'Fator Gema',   desc: 'Lucro total ×1,5 por nível',        base: 5, growth: 2 }
    },

    DELIVERY_PROFILES: {
        number:      { tag: 'Inteiro',      mult: 1.0 },
        inverter:    { tag: 'Invertido',    mult: 1.6 },
        pi:          { tag: 'Constante π',  mult: 2.8, irrational: true },
        euler:       { tag: 'Constante e',  mult: 2.8, irrational: true },
        operation:   { tag: 'Composto',     mult: 1.5 },
        absolute:    { tag: 'Absoluto',     mult: 1.7 },
        round:       { tag: 'Ajustado',     mult: 1.7 },
        minimum:     { tag: 'Limitado',     mult: 1.8 },
        maximum:     { tag: 'Pico',         mult: 1.8 },
        average:     { tag: 'Estável',      mult: 2.0 },
        vector:      { tag: 'Vetor',        mult: 2.0 },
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
        cartesian:   { tag: 'Cartesiano',   mult: 5.4 },
        vectorOperation: { tag: 'Vetores',  mult: 5.6 },
        distance2d:  { tag: 'Radar 2D',     mult: 5.8 },
        area:        { tag: 'Espacial 2D',  mult: 6.0 },
        vectorField: { tag: 'Campo Vetorial', mult: 6.4 },
        volume:      { tag: 'Volumétrico',  mult: 6.8 }
    },

    QUESTS: [
        { id: 'q1',  title: 'Primeira Entrega',   desc: 'Ganhe 20 no total',                 money: 20,  progress: g => g.totalEarned,      target: 20 },
        { id: 'q2',  title: 'Fábrica Conectada',  desc: 'Tenha 3 nós no fluxo',                money: 40,  progress: () => window.app.nodes.size, target: 3 },
        { id: 'q3',  title: 'Energia Máxima',     desc: 'Ative o booster de 2×',           money: 60,  progress: g => g.overclockCount,   target: 1 },
        { id: 'q4',  title: 'Entrega Elaborada',  desc: 'Entregue combinando 2+ tipos de nós', money: 80,  progress: g => g.maxChainTypes,    target: 2 },
        { id: 'q5',  title: 'Nova Tecnologia',    desc: 'Compre uma máquina na Loja',           money: 150,  progress: g => g.machineCount(),   target: 1 },
        { id: 'q6',  title: 'Número Irracional',  desc: 'Entregue um fluxo com √, π ou e',     money: 600, progress: g => g.irrationalCount,  target: 1 },
        { id: 'q7',  title: 'Cadeia Complexa',    desc: 'Entregue combinando 3+ tipos de nós', money: 900, progress: g => g.maxChainTypes,    target: 3 },
        { id: 'q8',  title: 'Alta Voltagem',      desc: 'Compre 10 máquinas na Loja',           money: 1500, progress: g => g.machineCount(),   target: 10 },
        { id: 'q9',  title: 'Entrega Suprema',    desc: 'Entregue combinando 4+ tipos de nós', money: 5000, progress: g => g.maxChainTypes,    target: 4 },
        { id: 'q10', title: 'Parque Industrial',  desc: 'Compre 20 máquinas na Loja',           money: 8000, progress: g => g.machineCount(),   target: 20 }
    ],

    // Entregas de cada etapa; as gemas do pedido saem ao resgatar a última
    ORDER_STAGES: [5, 50, 100, 250, 500, 1000],

    // `pattern` é a forma exigida: [operação, ...entradas]. Textos são variáveis que aceitam qualquer
    // expressão; a mesma letra repetida exige a mesma expressão. Soma e produto valem em qualquer ordem.
    ORDERS: [
        { id: 'sum', title: 'Soma Simples', latex: 'a + b', gems: 3,
            pattern: ['add', 'a', 'b'] },
        { id: 'product', title: 'Multiplicação', latex: 'a \\times b', gems: 4,
            pattern: ['multiply', 'a', 'b'] },
        { id: 'distributive', title: 'Soma Multiplicada', latex: '(a + b) \\times c', gems: 8,
            pattern: ['multiply', ['add', 'a', 'b'], 'c'] },
        { id: 'slope', title: 'Taxa de Variação', latex: '\\frac{a - b}{c - d}', gems: 10,
            pattern: ['divide', ['subtract', 'a', 'b'], ['subtract', 'c', 'd']] },
        { id: 'weighted', title: 'Média Ponderada', latex: '\\frac{a \\times p + b \\times q}{p + q}', gems: 15,
            pattern: ['divide', ['add', ['multiply', 'a', 'p'], ['multiply', 'b', 'q']], ['add', 'p', 'q']] },
        { id: 'wave', title: 'Onda Harmônica', latex: 'a \\times \\operatorname{sen}(b \\times t + c)', gems: 20,
            pattern: ['multiply', 'a', ['sine', ['add', ['multiply', 'b', 't'], 'c']]] },
        { id: 'interest', title: 'Juros Compostos', latex: 'c \\times (u + i)^{t}', gems: 25,
            pattern: ['multiply', 'c', ['power', ['add', 'u', 'i'], 't']] },
        { id: 'norm', title: 'Pitágoras Generalizado', latex: '\\sqrt[n]{a^n + b^n}', gems: 30,
            pattern: ['root', ['add', ['power', 'a', 'n'], ['power', 'b', 'n']], 'n'] },
        { id: 'cosines', title: 'Lei dos Cossenos', latex: '\\sqrt{a^n + b^n - k \\times a \\times b \\times \\cos(t)}', gems: 60,
            pattern: ['sqrt', ['subtract', ['add', ['power', 'a', 'n'], ['power', 'b', 'n']], ['multiply', 'k', 'a', 'b', ['cosine', 't']]]] },
        { id: 'gaussian', title: 'Curva Normal', latex: '\\frac{e^{\\frac{x^n}{s}}}{\\sqrt{k \\times \\pi}}', gems: 75,
            pattern: ['divide', ['power', ['euler'], ['divide', ['power', 'x', 'n'], 's']], ['sqrt', ['multiply', 'k', ['pi']]]] },
        { id: 'quadratic', title: 'Bhaskara', latex: '\\frac{\\sqrt{b^n - k \\times a \\times c} - b}{n \\times a}', gems: 90,
            pattern: ['divide', ['subtract', ['sqrt', ['subtract', ['power', 'b', 'n'], ['multiply', 'k', 'a', 'c']]], 'b'], ['multiply', 'n', 'a']] },
        { id: 'chaos', title: 'Equação do Caos', latex: '\\frac{\\sqrt[n]{a^n + b^n}}{\\log_c(|\\operatorname{sen}(d)| + e)} + \\pi^{e}', gems: 120,
            pattern: ['add',
                ['divide', ['root', ['add', ['power', 'a', 'n'], ['power', 'b', 'n']], 'n'], ['log', ['add', ['absolute', ['sine', 'd']], ['euler']], 'c']],
                ['power', ['pi'], ['euler']]] }
    ]
};
