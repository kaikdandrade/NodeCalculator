'use strict';
// Rode com: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class NumberNode {
    constructor(value) { this.type = 'number'; this.value = value; }
    emitValue() { return this.value; }
    format(value) { return String(value); }
}

const read = file => fs.readFileSync(path.join(__dirname, '../js/game', file), 'utf8');

// Monta o grafo a partir de árvores [tipo, ...entradas]; textos viram geradores com um valor por letra.
const run = tree => {
    const app = {
        nodes: new Map(), connections: [],
        inputConnection: (id, port) => app.connections.find(c => c.toNode === id && c.toPort === port)
    };
    const add = spec => {
        const id = `n${app.nodes.size}`;
        if (!Array.isArray(spec)) { app.nodes.set(id, new NumberNode(spec)); return id; }
        const [type, ...inputs] = spec;
        const vectorPorts = { vector: ['x', 'y'], scale: ['a', 'scalar'] }[type];
        const isOperation = ['add', 'subtract', 'multiply', 'divide'].includes(type);
        app.nodes.set(id, { id, ...(vectorPorts ? { type: type === 'vector' ? type : 'vectorOperation', shape: type } : isOperation ? { type: 'operation', operationType: type, inputCount: inputs.length } : { type }) });
        inputs.forEach((input, i) => app.connections.push({
            fromNode: add(input), fromPort: 'out', toNode: id, toPort: vectorPorts ? vectorPorts[i] : inputs.length === 1 ? 'in' : `in${i + 1}`
        }));
        return id;
    };
    const root = add(['order', tree]);
    const window = { app, GameState: { game: {} } };
    const document = {
        createElement: () => ({ setAttribute() {} }), addEventListener() {},
        body: { appendChild() {} }, fonts: { addEventListener() {} }
    };
    const context = vm.createContext({ window, document, NumberNode });
    vm.runInContext(read('config.js'), context);
    vm.runInContext(read('formulas.js'), context);
    const top = app.connections.find(c => c.toNode === root).fromNode;
    const { buildFormula, buildLatex, matchOrders } = window.GameFormulas;
    return {
        text: [buildFormula(top), buildLatex(top)],
        orders: Array.from(matchOrders(root), order => order.id),
        all: window.GameConfig.ORDERS
    };
};

const sum = ['add', 1, 1];
const cases = [
    [['multiply', sum, 1], '(1 + 1) × 1', '\\left(1 + 1\\right) \\times 1'],
    [['multiply', 1, sum], '1 × (1 + 1)', '1 \\times \\left(1 + 1\\right)'],
    [['add', ['multiply', 1, 1], 1], '1 × 1 + 1', '1 \\times 1 + 1'],
    [['subtract', 1, ['subtract', 1, 1]], '1 − (1 − 1)', '1 - \\left(1 - 1\\right)'],
    [['divide', sum, 1], '(1 + 1) ÷ 1', '\\frac{1 + 1}{1}'],
    [['power', sum, 1], '(1 + 1)^1', '{\\left(1 + 1\\right)}^{1}'],
    [['multiply', ['add', ['minimum', 1, 1], ['maximum', 1, 1]], 1], '(min(1, 1) + max(1, 1)) × 1',
        '\\left(\\min\\left(1,\\, 1\\right) + \\max\\left(1,\\, 1\\right)\\right) \\times 1'],
    [['sqrt', sum], '√(1 + 1)', '\\sqrt{1 + 1}'],
    [['subtract', 1, -1], '1 − (-1)', '1 - \\left(-1\\right)'],
    [['power', -1, 1], '(-1)^1', '{\\left(-1\\right)}^{1}'],
    [['sqrt', -1], '√(-1)', '\\sqrt{-1}'],
    [['add', 1, ['modulo', 1, 1]], '1 + (1 mod 1)', '1 + \\left(1 \\bmod 1\\right)'],
    [['scale', ['vector', 1, 2], ['add', 1, 1]], '(1 + 1) · (1; 2)',
        '\\left(1 + 1\\right) \\cdot \\left(1;\\, 2\\right)']
];

for (const [tree, text, latex] of cases) {
    test(text, () => assert.deepStrictEqual(run(tree).text, [text, latex]));
}

for (const { id, pattern } of run(1).all) {
    test(`pedido ${id} reconhece a própria fórmula`, () => assert.ok(run(pattern).orders.includes(id)));
}

const orderCases = [
    ['ordem trocada', ['multiply', 'c', ['add', 'b', 'a']], 'distributive', true],
    ['soma só dentro não é soma', ['sqrt', ['add', 'a', 'b']], 'sum', false],
    ['três termos ainda são soma', ['add', 'a', 'b', 'c'], 'sum', true],
    ['pesos diferentes', ['divide', ['add', ['multiply', 'a', 'p'], ['multiply', 'b', 'q']], ['add', 'p', 'r']], 'weighted', false],
    ['pesos trocados', ['divide', ['add', ['multiply', 'q', 'b'], ['multiply', 'p', 'a']], ['add', 'p', 'q']], 'weighted', true],
    ['produto aninhado', ['sqrt', ['subtract', ['add', ['power', 'a', 'n'], ['power', 'b', 'n']],
        ['multiply', ['multiply', ['cosine', 't'], 'b'], ['multiply', 'a', 'k']]]], 'cosines', true],
    ['índice diferente do expoente', ['root', ['add', ['power', 'a', 'n'], ['power', 'b', 'n']], 'm'], 'norm', false]
];
for (const [name, tree, id, expected] of orderCases) {
    test(`pedido ${id}: ${name}`, () => assert.strictEqual(run(tree).orders.includes(id), expected));
}
