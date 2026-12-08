'use strict';

class OperationNode extends NodeComponent {
    constructor(id, x, y, engine) {
        super(id, 'operation', x, y, engine);
        this.operationType = 'add';
        this.inputCount = 2;
        this.operations = {
            add: { label: 'Soma (+)', calculate: values => values.reduce((total, value) => total + value, 0) },
            subtract: { label: 'Subtração (−)', calculate: values => values.slice(1).reduce((total, value) => total - value, values[0] ?? 0) },
            multiply: { label: 'Multiplicação (×)', calculate: values => values.reduce((total, value) => total * value, 1) },
            divide: { label: 'Divisão (÷)', calculate: values => values.slice(1).reduce((total, value) => value === 0 ? NaN : total / value, values[0] ?? 0) }
        };
    }

    title() { return 'Processador'; }
    operationOptions() { return Object.entries(this.operations).map(([value, operation]) => ({ value, label: operation.label })); }

    renderContent() {
        const inputs = Array.from({ length: this.inputCount }, (_, index) =>
            inputPort(this.id, `in${index + 1}`, `Valor ${String.fromCharCode(65 + index)}`)
        ).join('');
        return selectRow('operation-select', 'Tipo de operação', this.operationType, this.operationOptions())
            + inputs
            + outputPort(this.id, 'out')
            + `<div class="${NODE_FOOTER_CLASS}">
                <button class="${NODE_ACTION_BTN_CLASS}" type="button" data-action="remove-input" aria-label="Remover entrada"><span>−1 Entrada</span></button>
                <button class="${NODE_ACTION_BTN_CLASS}" type="button" data-action="add-input" aria-label="Adicionar entrada"><span>+1 Entrada</span></button>
            </div>`;
    }

    bindContentEvents() {
        this.element.querySelector('.operation-select')?.addEventListener('change', event => {
            if (!this.operations[event.target.value]) return;
            this.operationType = event.target.value;
            this.engine.calculateGraph();
            this.engine.commitHistory();
        });
        this.element.querySelector('[data-action="remove-input"]')?.addEventListener('click', event => {
            event.stopPropagation();
            this.resizeInputs(this.inputCount - 1);
        });
        this.element.querySelector('[data-action="add-input"]')?.addEventListener('click', event => {
            event.stopPropagation();
            this.resizeInputs(this.inputCount + 1);
        });
        this.updateStepper();
    }

    resizeInputs(count, silent = false) {
        const next = Math.max(2, Math.min(4, count));
        if (next === this.inputCount) return;
        if (next < this.inputCount) {
            this.engine.connections = this.engine.connections.filter(connection =>
                connection.toNode !== this.id || Number(connection.toPort.replace('in', '')) <= next
            );
        }
        this.inputCount = next;
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
        this.engine.drawLines();
        this.engine.calculateGraph();
        if (!silent) this.engine.commitHistory();
    }

    updateStepper() {
        const minus = this.element.querySelector('[data-action="remove-input"]');
        const plus = this.element.querySelector('[data-action="add-input"]');
        if (minus) minus.disabled = this.inputCount <= 2;
        if (plus) plus.disabled = this.inputCount >= 4;
    }

    evaluate() {
        const operation = this.operations[this.operationType] || this.operations.add;
        const values = Array.from({ length: this.inputCount }, (_, index) => this.input(`in${index + 1}`));
        const value = operation.calculate(values);
        this.updatePreviews({ out: value });
        return { out: value };
    }

    exportState() { return { operationType: this.operationType, inputCount: this.inputCount }; }

    importState(state = {}) {
        this.operationType = this.operations[state.operationType] ? state.operationType : 'add';
        this.inputCount = Math.max(2, Math.min(4, Number(state.inputCount) || 2));
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
    }
}

class MathNode extends NodeComponent {
    constructor(id, type, x, y, engine) {
        super(id, type, x, y, engine);
        this.operation = {
            modulo: { title: 'Resto da divisão', inputs: ['Número', 'Divisor'], calculate: (a, b) => b === 0 ? NaN : a % b },
            power: { title: 'Potência', inputs: ['Base', 'Expoente'], calculate: (a, b) => a ** b },
            root: { title: 'Raiz enésima', inputs: ['Radicando', 'Índice'], calculate: (a, b) => {
                if (b === 0) return NaN;
                if (a < 0 && Number.isInteger(b) && Math.abs(b % 2) === 1) return -((-a) ** (1 / b));
                return a ** (1 / b);
            } },
            percentage: { title: 'Porcentagem', inputs: ['Valor total', 'Percentual'], calculate: (a, b) => a * b / 100 },
            log: { title: 'Logaritmo', inputs: ['Número', 'Base'], calculate: (a, b) => a > 0 && b > 0 && b !== 1 ? Math.log(a) / Math.log(b) : NaN },
            average: { title: 'Média aritmética', inputs: ['Valor A', 'Valor B'], calculate: (a, b) => (a + b) / 2 },
            minimum: { title: 'Mínimo', inputs: ['Valor A', 'Valor B'], calculate: (a, b) => Math.min(a, b) },
            maximum: { title: 'Máximo', inputs: ['Valor A', 'Valor B'], calculate: (a, b) => Math.max(a, b) },
            hypotenuse: { title: 'Hipotenusa', inputs: ['Cateto A', 'Cateto B'], calculate: (a, b) => Math.hypot(a, b) }
        }[type];
        if (!this.operation) throw new Error(`Tipo de nó desconhecido: ${type}`);
    }

    title() { return this.operation.title; }
    renderContent() {
        return inputPort(this.id, 'in1', this.operation.inputs[0])
            + inputPort(this.id, 'in2', this.operation.inputs[1])
            + outputPort(this.id, 'out');
    }
    evaluate() {
        const value = this.operation.calculate(this.input('in1'), this.input('in2'));
        this.updatePreviews({ out: value });
        return { out: value };
    }
}

class UnaryMathNode extends NodeComponent {
    constructor(id, type, x, y, engine) {
        super(id, type, x, y, engine);
        const degrees = value => value * Math.PI / 180;
        this.operation = {
            absolute: { title: 'Valor absoluto', input: 'Número', calculate: value => Math.abs(value) },
            sqrt: { title: 'Raiz quadrada', input: 'Radicando', calculate: value => value < 0 ? NaN : Math.sqrt(value) },
            sine: { title: 'Seno', input: 'Ângulo (graus)', calculate: value => Math.sin(degrees(value)) },
            cosine: { title: 'Cosseno', input: 'Ângulo (graus)', calculate: value => Math.cos(degrees(value)) },
            tangent: { title: 'Tangente', input: 'Ângulo (graus)', calculate: value => Math.tan(degrees(value)) }
        }[type];
        if (!this.operation) throw new Error(`Tipo de nó unário desconhecido: ${type}`);
    }

    title() { return this.operation.title; }
    renderContent() { return inputPort(this.id, 'in', this.operation.input) + outputPort(this.id, 'out'); }
    evaluate() {
        const value = this.operation.calculate(this.input('in'));
        this.updatePreviews({ out: value });
        return { out: value };
    }
}

class RoundingNode extends NodeComponent {
    constructor(id, x, y, engine) {
        super(id, 'round', x, y, engine);
        this.roundingMode = 'up';
        this.modes = {
            up: { label: 'Para cima', calculate: value => Math.ceil(value) },
            down: { label: 'Para baixo', calculate: value => Math.floor(value) }
        };
    }

    title() { return 'Arredondar'; }
    modeOptions() { return Object.entries(this.modes).map(([value, mode]) => ({ value, label: mode.label })); }
    renderContent() {
        return selectRow('rounding-select', 'Direção', this.roundingMode, this.modeOptions())
            + inputPort(this.id, 'in', 'Número')
            + outputPort(this.id, 'out');
    }
    bindContentEvents() {
        this.element.querySelector('.rounding-select')?.addEventListener('change', event => {
            if (!this.modes[event.target.value]) return;
            this.roundingMode = event.target.value;
            this.engine.calculateGraph();
            this.engine.commitHistory();
        });
    }
    evaluate() {
        const mode = this.modes[this.roundingMode] || this.modes.up;
        const value = mode.calculate(this.input('in'));
        this.updatePreviews({ out: value });
        return { out: value };
    }
    exportState() { return { roundingMode: this.roundingMode }; }
    importState(state = {}) {
        this.roundingMode = this.modes[state.roundingMode] ? state.roundingMode : 'up';
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
    }
}
