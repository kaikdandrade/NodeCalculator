'use strict';

const GRID_SIZE = 24;
const snapToGrid = value => Math.round(value / GRID_SIZE) * GRID_SIZE;

const INPUT_TYPES = new Set(['number', 'decimal', 'pi', 'euler']);
const GEOMETRY_TYPES = new Set([
    'result', 'area', 'perimeter', 'volume', 'hypotenuse', 'distance2d'
]);

const CATEGORY_LABELS = {
    input: 'Entrada',
    calculation: 'Cálculo',
    geometry: 'Especiais'
};

const CATEGORY_COLORS = {
    input: '#45d8a4',
    calculation: '#8195ff',
    geometry: '#42ced2'
};

const categoryForType = type => {
    if (INPUT_TYPES.has(type)) return 'input';
    if (GEOMETRY_TYPES.has(type)) return 'geometry';
    return 'calculation';
};

const escapeAttribute = value => String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

const DRAG_BTN_CLASS = 'drag-btn group w-full min-w-0 min-h-[42px] py-[6px] pr-[36px] pl-2 flex items-center gap-2 text-[#e4ecff] bg-[#131d36]/80 border border-white/[0.08] rounded-xl cursor-grab text-left transition-all duration-[180ms] ease-out hover:translate-x-[3px] hover:bg-[#192646] hover:border-[color-mix(in_srgb,var(--palette-accent)_55%,rgba(255,255,255,0.16))] hover:shadow-[0_6px_18px_rgba(0,0,0,0.28)] active:cursor-grabbing active:translate-x-[2px] active:scale-[0.985] [&.unaffordable]:opacity-55 [&>span]:grid [&>span]:w-[28px] [&>span]:h-[28px] [&>span]:flex-[0_0_28px] [&>span]:place-items-center [&>span]:text-[var(--palette-accent)] [&>span]:bg-[color-mix(in_srgb,var(--palette-accent)_14%,transparent)] [&>span]:border [&>span]:border-[color-mix(in_srgb,var(--palette-accent)_24%,transparent)] [&>span]:rounded-lg [&>span]:text-[10px] [&>span]:font-extrabold [&>strong]:min-w-0 [&>strong]:overflow-hidden [&>strong]:text-[11px] [&>strong]:font-semibold [&>strong]:leading-[1.25] [&>strong]:text-ellipsis';
const PORT_PREVIEW_CLASS = 'port-preview min-w-[56px] max-w-[82px] py-[5px] px-[6px] overflow-hidden text-[#d5e0ff] bg-[#080e1d]/90 border border-white/10 rounded-lg font-mono text-[11px] font-bold leading-[1.1] text-center text-ellipsis whitespace-nowrap';
const NODE_PORT_BASE_CLASS = 'node-port absolute z-20 top-1/2 w-[14px] h-[14px] -translate-y-1/2 border-[3px] border-[#0f172a] rounded-full cursor-crosshair transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-1/2 hover:scale-[1.35]';
const NODE_STEPPER_BTN_CLASS = 'w-6 h-6 p-0 text-[#d6dff3] bg-[#1d2a48] border border-white/15 rounded-[6px] cursor-pointer text-[14px] leading-none enabled:hover:border-[var(--node-accent)] enabled:hover:bg-[#27385f] disabled:opacity-35 disabled:cursor-not-allowed disabled:saturate-50';

const inputPort = (id, port, label, acceptType = '') => {
    const acceptAttribute = acceptType ? ` data-accept-type="${escapeAttribute(acceptType)}"` : '';
    const portTone = acceptType
        ? 'bg-[#a68bff] shadow-[0_0_0_3px_rgba(166,139,255,0.1)]'
        : 'bg-[#45d8a4] shadow-[0_0_0_3px_rgba(69,216,164,0.08)]';
    return `
        <div class="node-row port-row port-row-in relative min-h-[42px] flex items-center justify-start py-[5px] px-[17px] [&+.port-row]:border-t [&+.port-row]:border-[#303e5e]/35${acceptType ? ' port-row-restricted' : ''}">
            <span class="${NODE_PORT_BASE_CLASS} port-in -left-[7px] ${portTone}" data-node="${id}" data-port="${port}"${acceptAttribute} title="Entrada: ${label}"></span>
            <div class="port-info min-w-0 w-full flex items-center justify-start text-left gap-[7px]">
                <span class="port-label min-w-0 flex items-center gap-1 mr-auto text-[#c8d2e7] text-[11px] font-semibold leading-[1.2]">${label}</span>
                <span class="${PORT_PREVIEW_CLASS} preview-in" id="prev_${port}_${id}">—</span>
            </div>
        </div>`;
};

const outputPort = (id, port, label = 'Saída') => `
    <div class="node-row port-row port-row-out relative min-h-[42px] flex items-center justify-end py-[5px] px-[17px] [&+.port-row]:border-t [&+.port-row]:border-[#303e5e]/35">
        <div class="port-info min-w-0 w-full flex items-center justify-end text-right gap-[7px]">
            <span class="${PORT_PREVIEW_CLASS} preview-out" id="prev_${port}_${id}">—</span>
            <span class="port-label min-w-0 flex items-center gap-1 ml-auto text-[#c8d2e7] text-[11px] font-semibold leading-[1.2]">${label}</span>
        </div>
        <span class="${NODE_PORT_BASE_CLASS} port-out -right-[7px] bg-[#ffb25f] shadow-[0_0_0_3px_rgba(255,178,95,0.08)]" data-node="${id}" data-port="${port}" title="Saída: ${label}"></span>
    </div>`;

const selectRow = (className, label, value, options) => `
    <div class="node-config-row pt-[7px] px-[13px] pb-[9px] border-b border-[#303e5e]/50">
        <label class="node-select-field w-full flex flex-col gap-[5px]">
            <span class="text-[#8795b3] text-[8px] font-extrabold tracking-[0.07em] uppercase">${escapeAttribute(label)}</span>
            <span class="select-control relative block">
                <select class="node-select ${className} w-full h-[34px] py-[6px] pr-[29px] pl-[9px] appearance-none text-[#eef3ff] bg-[#0b1323] border border-[#35476b] rounded-lg outline-none cursor-pointer text-[11px] font-semibold hover:border-[#4a5d87] focus:border-[var(--node-accent)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--node-accent)_14%,transparent)] [&>option]:text-[#eef3ff] [&>option]:bg-[#10192b]" aria-label="${escapeAttribute(label)}">
                    ${options.map(option => `<option value="${escapeAttribute(option.value)}"${option.value === value ? ' selected' : ''}>${escapeAttribute(option.label)}</option>`).join('')}
                </select>
            </span>
        </label>
    </div>`;

class NodeComponent {
    constructor(id, type, x, y, engine) {
        this.id = id || `node_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        this.type = type;
        this.x = x;
        this.y = y;
        this.engine = engine;
        this.element = null;
    }

    renderContent() { return ''; }
    evaluate() { return {}; }
    title() { return 'Nó'; }
    category() { return categoryForType(this.type); }

    buildHTML() {
        this.element = document.createElement('article');
        this.element.className = `node node-${this.type} node-category-${this.category()} absolute z-10 w-[218px] max-[520px]:w-[198px] overflow-visible select-none bg-[linear-gradient(160deg,#17233d_0%,#0e1628_100%)] border border-white/10 border-t-[3px] border-t-[var(--node-accent)] rounded-[14px] shadow-[0_16px_36px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] transition-[border-color,box-shadow,transform] duration-150 ease-out hover:border-r-white/20 hover:border-b-white/20 hover:border-l-white/20 [&.selected]:border-[var(--node-accent)] [&.selected]:shadow-[0_0_0_3px_color-mix(in_srgb,var(--node-accent)_22%,transparent),0_20px_48px_rgba(0,0,0,0.55)] [&.ghost-mode]:fixed [&.ghost-mode]:z-[999] [&.ghost-mode]:opacity-90 [&.ghost-mode]:pointer-events-none [&.ghost-mode]:-translate-x-1/2 [&.ghost-mode]:-translate-y-1/2 [&.ghost-mode]:scale-95 [&.ghost-mode]:origin-center [&.ghost-mode]:shadow-[0_24px_60px_rgba(0,0,0,0.6)]`;
        this.element.id = this.id;
        this.element.style.left = `${this.x}px`;
        this.element.style.top = `${this.y}px`;
        this.element.innerHTML = `
            <header class="node-header min-h-[48px] py-2 pr-[11px] pl-[13px] flex items-center justify-between gap-2 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--node-accent)_10%,transparent),transparent_68%)] border-b border-white/[0.07] rounded-t-[11px] cursor-grab active:cursor-grabbing">
                <div class="node-heading min-w-0 flex flex-col gap-[2px]">
                    <span class="node-category text-[var(--node-accent)] text-[7.5px] font-extrabold tracking-[0.14em] uppercase">${CATEGORY_LABELS[this.category()]}</span>
                    <strong class="overflow-hidden text-[#f4f7ff] text-[12px] font-bold tracking-[-0.01em] text-ellipsis whitespace-nowrap">${this.title()}</strong>
                </div>
                <span class="node-grip text-[#647494] text-[14px] tracking-[1px]" aria-hidden="true">⠿</span>
            </header>
            <div class="node-content pt-1 [&>.node-row:last-child]:mb-[5px]">${this.renderContent()}</div>`;

        this.element.querySelector('.node-header').addEventListener('mousedown', event => this.engine.startNodeDrag(event, this));
        this.element.addEventListener('mousedown', event => {
            if (event.button !== 0) return;
            if (!event.target.closest('.node-port, input, select, button, .node-header')) this.engine.selectNode(this, event.shiftKey);
        });
        this.bindContentEvents();
        return this.element;
    }

    bindContentEvents() {
        this.element.querySelectorAll('input').forEach(input => {
            input.addEventListener('input', () => this.engine.calculateGraph());
            input.addEventListener('change', () => this.engine.commitHistory());
        });
    }

    input(port) { return this.engine.getInputValue(this.id, port); }

    updatePreviews(values) {
        Object.entries(values).forEach(([port, value]) => {
            const element = document.getElementById(`prev_${port}_${this.id}`);
            if (element) element.textContent = this.format(value);
        });
    }

    format(value) {
        if (!Number.isFinite(value)) return '—';
        if (Number.isInteger(value)) return String(value);
        return Number(value.toFixed(4)).toString().replace('.', ',');
    }

    exportRows() {
        const rows = [];
        const select = this.element.querySelector('.node-select');
        if (select) {
            const label = select.closest('.node-select-field')?.querySelector(':scope > span:first-child')?.textContent?.trim() || 'Opção';
            rows.push({ label, value: select.selectedOptions[0]?.textContent?.trim() || select.value });
        }
        this.element.querySelectorAll('.node-row').forEach(row => {
            const label = row.querySelector('.port-label, .number-field > span')?.textContent?.trim() || (row.classList.contains('result-row') ? 'Resultado' : 'Valor');
            const input = row.querySelector('input');
            const result = row.querySelector('.res-display');
            const previews = [...row.querySelectorAll('.port-preview')].map(item => item.textContent.trim()).filter(Boolean);
            const value = input?.value ?? result?.textContent?.trim() ?? previews.at(-1) ?? '—';
            rows.push({ label, value });
        });
        return rows;
    }

    exportState() { return {}; }
    importState() {}
    serialize() { return { type: this.type, x: this.x, y: this.y, state: this.exportState() }; }
}

class NumberNode extends NodeComponent {
    constructor(id, x, y, engine, type = 'number') {
        super(id, type, x, y, engine);
        this.outputCount = 1;
        this.values = ['0'];
    }

    title() { return this.type === 'decimal' ? 'Número decimal' : 'Número inteiro'; }

    renderContent() {
        const rows = Array.from({ length: this.outputCount }, (_, index) => {
            const port = `out${index + 1}`;
            const value = this.values[index] ?? '0';
            return `
                <div class="node-row number-row relative min-h-[61px] grid grid-cols-2 gap-2 py-[7px] pr-[17px] pl-[13px] [&+.number-row]:border-t [&+.number-row]:border-[#303e5e]/40">
                    <label class="number-field min-w-0 flex flex-col gap-[5px] text-[#8795b3] text-[8px] font-extrabold tracking-[0.06em] uppercase">
                        <span>Valor ${index + 1}</span>
                        <input class="node-number-input w-full h-9 py-[7px] px-[9px] text-white bg-[#0b1323] border border-[#35476b] rounded-[9px] outline-none text-[12px] text-left focus:border-[var(--node-accent)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--node-accent)_14%,transparent)] read-only:cursor-default read-only:text-[#5df2a0]" type="text" inputmode="${this.type === 'decimal' ? 'decimal' : 'numeric'}" value="${escapeAttribute(value)}" data-index="${index}" aria-label="Valor ${index + 1}" autocomplete="off" spellcheck="false">
                    </label>
                    <div class="number-output min-w-0 flex flex-col gap-[5px] text-[#8795b3] text-[8px] font-extrabold tracking-[0.06em] uppercase">
                        <span>Saída ${index + 1}</span>
                        <span class="${PORT_PREVIEW_CLASS} preview-out w-full min-w-0 max-w-none h-9 grid place-items-center py-[6px] px-2" id="prev_${port}_${this.id}">0</span>
                    </div>
                    <span class="${NODE_PORT_BASE_CLASS} port-out -right-[7px] bg-[#ffb25f] shadow-[0_0_0_3px_rgba(255,178,95,0.08)]" data-node="${this.id}" data-port="${port}" title="Saída ${index + 1}"></span>
                </div>`;
        }).join('');

        return `${rows}
            <div class="node-footer min-h-[44px] mt-1 pt-[7px] pr-[10px] pb-2 pl-[13px] flex items-center justify-between gap-3 bg-[#060a13]/[0.18] border-t border-[#303e5e]/65 rounded-b-[13px]">
                <small class="text-[#8d9bb8] text-[9px] font-semibold">Quantidade de valores</small>
                <div class="node-stepper flex items-center gap-[5px]">
                    <button class="${NODE_STEPPER_BTN_CLASS}" type="button" data-action="remove" aria-label="Remover valor">−</button>
                    <output class="min-w-[14px] text-[#afbee0] text-[10px] font-bold text-center">${this.outputCount}</output>
                    <button class="${NODE_STEPPER_BTN_CLASS}" type="button" data-action="add" aria-label="Adicionar valor">+</button>
                </div>
            </div>`;
    }

    sanitizeValue(raw) {
        const negative = String(raw).trimStart().startsWith('-');
        let body = String(raw).replaceAll('-', '');
        if (this.type === 'decimal') {
            body = body.replace(/[^0-9,.]/g, '');
            const separatorIndex = body.search(/[,.]/);
            if (separatorIndex >= 0) {
                const separator = body[separatorIndex];
                body = body.slice(0, separatorIndex + 1) + body.slice(separatorIndex + 1).replace(/[,.]/g, '');
                body = body.slice(0, separatorIndex) + separator + body.slice(separatorIndex + 1);
            }
        } else {
            body = body.replace(/\D/g, '');
        }
        return `${negative ? '-' : ''}${body}`;
    }

    bindContentEvents() {
        this.element.querySelectorAll('.node-number-input').forEach(input => {
            input.addEventListener('input', event => {
                const value = this.sanitizeValue(event.target.value);
                event.target.value = value;
                this.values[Number(event.target.dataset.index)] = value;
                this.engine.calculateGraph();
            });
            input.addEventListener('change', () => this.engine.commitHistory());
        });

        this.element.querySelector('[data-action="remove"]')?.addEventListener('click', event => {
            event.stopPropagation();
            this.resizeOutputs(this.outputCount - 1);
        });
        this.element.querySelector('[data-action="add"]')?.addEventListener('click', event => {
            event.stopPropagation();
            this.resizeOutputs(this.outputCount + 1);
        });
        this.updateStepper();
    }

    resizeOutputs(count, silent = false) {
        const next = Math.max(1, Math.min(4, count));
        if (next === this.outputCount) return;
        this.values = [...this.element.querySelectorAll('.node-number-input')].map(input => input.value);
        if (next < this.outputCount) {
            this.engine.connections = this.engine.connections.filter(connection => connection.fromNode !== this.id || Number(connection.fromPort.replace('out', '')) <= next);
        }
        this.outputCount = next;
        while (this.values.length < next) this.values.push('0');
        this.values = this.values.slice(0, next);
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
        this.engine.drawLines();
        this.engine.calculateGraph();
        if (!silent) this.engine.commitHistory();
    }

    updateStepper() {
        const minus = this.element.querySelector('[data-action="remove"]');
        const plus = this.element.querySelector('[data-action="add"]');
        if (minus) minus.disabled = this.outputCount <= 1;
        if (plus) plus.disabled = this.outputCount >= 4;
    }

    parseValue(raw) {
        if (raw === '' || raw === '-' || raw === ',' || raw === '.' || raw === '-,' || raw === '-.') return 0;
        const value = Number(this.type === 'decimal' ? String(raw).replace(',', '.') : raw);
        return Number.isFinite(value) ? value : 0;
    }

    evaluate() {
        const result = {};
        this.element.querySelectorAll('.node-number-input').forEach((input, index) => {
            result[`out${index + 1}`] = this.parseValue(input.value);
        });
        this.updatePreviews(result);
        return result;
    }

    exportState() {
        return {
            outputCount: this.outputCount,
            values: [...this.element.querySelectorAll('.node-number-input')].map(input => input.value)
        };
    }

    importState(state = {}) {
        this.outputCount = Math.max(1, Math.min(4, Number(state.outputCount) || 1));
        this.values = Array.isArray(state.values) ? state.values.slice(0, 4).map(value => this.sanitizeValue(value)) : ['0'];
        while (this.values.length < this.outputCount) this.values.push('0');
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
    }
}

class DecimalNode extends NumberNode {
    constructor(id, x, y, engine) { super(id, x, y, engine, 'decimal'); }
}

class PiNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'pi', x, y, engine); }
    title() { return 'Constante PI'; }
    renderContent() { return outputPort(this.id, 'out', 'π'); }
    evaluate() { this.updatePreviews({ out: Math.PI }); return { out: Math.PI }; }
}

class EulerNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'euler', x, y, engine); }
    title() { return 'Constante de Euler'; }
    renderContent() { return outputPort(this.id, 'out', 'e'); }
    evaluate() { this.updatePreviews({ out: Math.E }); return { out: Math.E }; }
}

class OperationNode extends NodeComponent {
    constructor(id, x, y, engine) {
        super(id, 'operation', x, y, engine);
        this.operationType = 'add';
        this.inputCount = 2;
        this.operations = {
            add: { label: 'Soma', calculate: values => values.reduce((total, value) => total + value, 0) },
            subtract: { label: 'Subtração', calculate: values => values.slice(1).reduce((total, value) => total - value, values[0]) },
            multiply: { label: 'Multiplicação', calculate: values => values.reduce((total, value) => total * value, 1) },
            divide: {
                label: 'Divisão',
                calculate: values => values.slice(1).some(value => value === 0)
                    ? NaN
                    : values.slice(1).reduce((total, value) => total / value, values[0])
            }
        };
    }

    title() { return 'Operação'; }
    operationOptions() { return Object.entries(this.operations).map(([value, operation]) => ({ value, label: operation.label })); }
    renderContent() {
        const inputs = Array.from({ length: this.inputCount }, (_, index) =>
            inputPort(this.id, `in${index + 1}`, `Valor ${String.fromCharCode(65 + index)}`)
        ).join('');
        return selectRow('operation-select', 'Tipo de operação', this.operationType, this.operationOptions())
            + inputs
            + outputPort(this.id, 'out', 'Resultado')
            + `<div class="node-footer min-h-[44px] mt-1 pt-[7px] pr-[10px] pb-2 pl-[13px] flex items-center justify-between gap-3 bg-[#060a13]/[0.18] border-t border-[#303e5e]/65 rounded-b-[13px]">
                <small class="text-[#8d9bb8] text-[9px] font-semibold">Quantidade de entradas</small>
                <div class="node-stepper flex items-center gap-[5px]">
                    <button class="${NODE_STEPPER_BTN_CLASS}" type="button" data-action="remove-input" aria-label="Remover entrada">−</button>
                    <output class="min-w-[14px] text-[#afbee0] text-[10px] font-bold text-center">${this.inputCount}</output>
                    <button class="${NODE_STEPPER_BTN_CLASS}" type="button" data-action="add-input" aria-label="Adicionar entrada">+</button>
                </div>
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
            modulo: { title: 'Resto da divisão', inputs: ['Número', 'Divisor'], output: 'Resto', calculate: (a, b) => b === 0 ? NaN : a % b },
            power: { title: 'Potência', inputs: ['Base', 'Expoente'], output: 'Potência', calculate: (a, b) => a ** b },
            root: { title: 'Raiz enésima', inputs: ['Radicando', 'Índice'], output: 'Raiz', calculate: (a, b) => {
                if (b === 0) return NaN;
                if (a < 0 && Number.isInteger(b) && Math.abs(b % 2) === 1) return -((-a) ** (1 / b));
                return a ** (1 / b);
            } },
            percentage: { title: 'Porcentagem', inputs: ['Valor total', 'Percentual'], output: 'Resultado', calculate: (a, b) => a * b / 100 },
            log: { title: 'Logaritmo', inputs: ['Número', 'Base'], output: 'Logaritmo', calculate: (a, b) => a > 0 && b > 0 && b !== 1 ? Math.log(a) / Math.log(b) : NaN },
            average: { title: 'Média aritmética', inputs: ['Valor A', 'Valor B'], output: 'Média', calculate: (a, b) => (a + b) / 2 },
            minimum: { title: 'Mínimo', inputs: ['Valor A', 'Valor B'], output: 'Menor valor', calculate: (a, b) => Math.min(a, b) },
            maximum: { title: 'Máximo', inputs: ['Valor A', 'Valor B'], output: 'Maior valor', calculate: (a, b) => Math.max(a, b) },
            hypotenuse: { title: 'Hipotenusa', inputs: ['Cateto A', 'Cateto B'], output: 'Hipotenusa', calculate: (a, b) => Math.hypot(a, b) }
        }[type];
        if (!this.operation) throw new Error(`Tipo de nó desconhecido: ${type}`);
    }

    title() { return this.operation.title; }
    renderContent() {
        return inputPort(this.id, 'in1', this.operation.inputs[0])
            + inputPort(this.id, 'in2', this.operation.inputs[1])
            + outputPort(this.id, 'out', this.operation.output);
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
            absolute: { title: 'Valor absoluto', input: 'Número', output: 'Módulo', calculate: value => Math.abs(value) },
            sqrt: { title: 'Raiz quadrada', input: 'Radicando', output: 'Raiz', calculate: value => value < 0 ? NaN : Math.sqrt(value) },
            sine: { title: 'Seno', input: 'Ângulo (graus)', output: 'Seno', calculate: value => Math.sin(degrees(value)) },
            cosine: { title: 'Cosseno', input: 'Ângulo (graus)', output: 'Cosseno', calculate: value => Math.cos(degrees(value)) },
            tangent: { title: 'Tangente', input: 'Ângulo (graus)', output: 'Tangente', calculate: value => Math.tan(degrees(value)) }
        }[type];
        if (!this.operation) throw new Error(`Tipo de nó unário desconhecido: ${type}`);
    }

    title() { return this.operation.title; }
    renderContent() { return inputPort(this.id, 'in', this.operation.input) + outputPort(this.id, 'out', this.operation.output); }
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
            + outputPort(this.id, 'out', 'Inteiro');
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

class AreaNode extends NodeComponent {
    constructor(id, x, y, engine) {
        super(id, 'area', x, y, engine);
        this.shape = 'circle';
        const piInput = { port: 'pi', label: 'π', acceptType: 'pi' };
        this.shapes = {
            circle: {
                label: 'Círculo',
                inputs: [{ port: 'radius', label: 'Raio' }, piInput],
                calculate: (radius, pi) => pi * Math.abs(radius) ** 2
            },
            square: {
                label: 'Quadrado',
                inputs: [{ port: 'side', label: 'Lado' }],
                calculate: side => Math.abs(side) ** 2
            },
            rectangle: {
                label: 'Retângulo',
                inputs: [{ port: 'width', label: 'Largura' }, { port: 'height', label: 'Altura' }],
                calculate: (width, height) => Math.abs(width) * Math.abs(height)
            },
            triangle: {
                label: 'Triângulo',
                inputs: [{ port: 'base', label: 'Base' }, { port: 'height', label: 'Altura' }],
                calculate: (base, height) => Math.abs(base) * Math.abs(height) / 2
            },
            trapezoid: {
                label: 'Trapézio',
                inputs: [
                    { port: 'largeBase', label: 'Base maior' },
                    { port: 'smallBase', label: 'Base menor' },
                    { port: 'height', label: 'Altura' }
                ],
                calculate: (largeBase, smallBase, height) => (Math.abs(largeBase) + Math.abs(smallBase)) * Math.abs(height) / 2
            },
            rhombus: {
                label: 'Losango',
                inputs: [{ port: 'largeDiagonal', label: 'Diagonal maior' }, { port: 'smallDiagonal', label: 'Diagonal menor' }],
                calculate: (largeDiagonal, smallDiagonal) => Math.abs(largeDiagonal) * Math.abs(smallDiagonal) / 2
            },
            parallelogram: {
                label: 'Paralelogramo',
                inputs: [{ port: 'base', label: 'Base' }, { port: 'height', label: 'Altura' }],
                calculate: (base, height) => Math.abs(base) * Math.abs(height)
            },
            ellipse: {
                label: 'Elipse',
                inputs: [
                    { port: 'majorSemiAxis', label: 'Semieixo maior' },
                    { port: 'minorSemiAxis', label: 'Semieixo menor' },
                    piInput
                ],
                calculate: (majorSemiAxis, minorSemiAxis, pi) => pi * Math.abs(majorSemiAxis) * Math.abs(minorSemiAxis)
            }
        };
    }

    title() { return 'Área'; }
    shapeOptions() { return Object.entries(this.shapes).map(([value, shape]) => ({ value, label: shape.label })); }
    currentShape() { return this.shapes[this.shape] || this.shapes.circle; }
    renderContent() {
        const shape = this.currentShape();
        const inputs = shape.inputs.map(input => inputPort(this.id, input.port, input.label, input.acceptType)).join('');
        return selectRow('area-select', 'Figura', this.shape, this.shapeOptions())
            + inputs
            + outputPort(this.id, 'out', 'Área');
    }
    bindContentEvents() {
        this.element.querySelector('.area-select')?.addEventListener('change', event => this.changeShape(event.target.value));
    }
    changeShape(nextShape, silent = false) {
        if (!this.shapes[nextShape] || nextShape === this.shape) return;
        this.shape = nextShape;
        const allowedPorts = new Set(this.currentShape().inputs.map(input => input.port));
        this.engine.connections = this.engine.connections.filter(connection => connection.toNode !== this.id || allowedPorts.has(connection.toPort));
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
        this.engine.drawLines();
        this.engine.calculateGraph();
        if (!silent) this.engine.commitHistory();
    }
    evaluate() {
        const shape = this.currentShape();
        const values = shape.inputs.map(input => this.input(input.port));
        const value = shape.calculate(...values);
        this.updatePreviews({ out: value });
        return { out: value };
    }
    exportState() { return { shape: this.shape }; }
    importState(state = {}) {
        this.shape = this.shapes[state.shape] ? state.shape : 'circle';
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
    }
}

class PerimeterNode extends NodeComponent {
    constructor(id, x, y, engine) {
        super(id, 'perimeter', x, y, engine);
        this.shape = 'circle';
        const piInput = { port: 'pi', label: 'π', acceptType: 'pi' };
        this.shapes = {
            circle: {
                label: 'Círculo',
                inputs: [{ port: 'radius', label: 'Raio' }, piInput],
                calculate: (radius, pi) => 2 * pi * Math.abs(radius)
            },
            square: {
                label: 'Quadrado',
                inputs: [{ port: 'side', label: 'Lado' }],
                calculate: side => 4 * Math.abs(side)
            },
            rectangle: {
                label: 'Retângulo',
                inputs: [{ port: 'width', label: 'Largura' }, { port: 'height', label: 'Altura' }],
                calculate: (width, height) => 2 * (Math.abs(width) + Math.abs(height))
            },
            triangle: {
                label: 'Triângulo',
                inputs: [
                    { port: 'sideA', label: 'Lado A' },
                    { port: 'sideB', label: 'Lado B' },
                    { port: 'sideC', label: 'Lado C' }
                ],
                calculate: (sideA, sideB, sideC) => Math.abs(sideA) + Math.abs(sideB) + Math.abs(sideC)
            },
            trapezoid: {
                label: 'Trapézio',
                inputs: [
                    { port: 'sideA', label: 'Lado A' },
                    { port: 'sideB', label: 'Lado B' },
                    { port: 'sideC', label: 'Lado C' },
                    { port: 'sideD', label: 'Lado D' }
                ],
                calculate: (sideA, sideB, sideC, sideD) => Math.abs(sideA) + Math.abs(sideB) + Math.abs(sideC) + Math.abs(sideD)
            },
            rhombus: {
                label: 'Losango',
                inputs: [{ port: 'side', label: 'Lado' }],
                calculate: side => 4 * Math.abs(side)
            },
            parallelogram: {
                label: 'Paralelogramo',
                inputs: [{ port: 'base', label: 'Base' }, { port: 'side', label: 'Lado' }],
                calculate: (base, side) => 2 * (Math.abs(base) + Math.abs(side))
            },
            regularPolygon: {
                label: 'Polígono regular',
                inputs: [{ port: 'sideCount', label: 'Nº de lados' }, { port: 'side', label: 'Medida do lado' }],
                calculate: (sideCount, side) => Number.isInteger(sideCount) && sideCount >= 3 ? sideCount * Math.abs(side) : NaN
            }
        };
    }

    title() { return 'Perímetro'; }
    shapeOptions() { return Object.entries(this.shapes).map(([value, shape]) => ({ value, label: shape.label })); }
    currentShape() { return this.shapes[this.shape] || this.shapes.circle; }
    renderContent() {
        const shape = this.currentShape();
        const inputs = shape.inputs.map(input => inputPort(this.id, input.port, input.label, input.acceptType)).join('');
        return selectRow('perimeter-select', 'Figura', this.shape, this.shapeOptions())
            + inputs
            + outputPort(this.id, 'out', 'Perímetro');
    }
    bindContentEvents() {
        this.element.querySelector('.perimeter-select')?.addEventListener('change', event => this.changeShape(event.target.value));
    }
    changeShape(nextShape, silent = false) {
        if (!this.shapes[nextShape] || nextShape === this.shape) return;
        this.shape = nextShape;
        const allowedPorts = new Set(this.currentShape().inputs.map(input => input.port));
        this.engine.connections = this.engine.connections.filter(connection => connection.toNode !== this.id || allowedPorts.has(connection.toPort));
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
        this.engine.drawLines();
        this.engine.calculateGraph();
        if (!silent) this.engine.commitHistory();
    }
    evaluate() {
        const shape = this.currentShape();
        const values = shape.inputs.map(input => this.input(input.port));
        const value = shape.calculate(...values);
        this.updatePreviews({ out: value });
        return { out: value };
    }
    exportState() { return { shape: this.shape }; }
    importState(state = {}) {
        this.shape = this.shapes[state.shape] ? state.shape : 'circle';
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
    }
}

class VolumeNode extends NodeComponent {
    constructor(id, x, y, engine) {
        super(id, 'volume', x, y, engine);
        this.shape = 'sphere';
        const piInput = { port: 'pi', label: 'π', acceptType: 'pi' };
        this.shapes = {
            sphere: {
                label: 'Esfera',
                inputs: [{ port: 'radius', label: 'Raio' }, piInput],
                calculate: (radius, pi) => 4 * pi * Math.abs(radius) ** 3 / 3
            },
            cube: {
                label: 'Cubo',
                inputs: [{ port: 'edge', label: 'Aresta' }],
                calculate: edge => Math.abs(edge) ** 3
            },
            trapezoidalPrism: {
                label: 'Prisma trapezoidal',
                inputs: [
                    { port: 'largeBase', label: 'Base maior' },
                    { port: 'smallBase', label: 'Base menor' },
                    { port: 'trapezoidHeight', label: 'Altura do trapézio' },
                    { port: 'length', label: 'Comprimento' }
                ],
                calculate: (largeBase, smallBase, trapezoidHeight, length) => (Math.abs(largeBase) + Math.abs(smallBase)) * Math.abs(trapezoidHeight) * Math.abs(length) / 2
            },
            cylinder: {
                label: 'Cilindro',
                inputs: [{ port: 'radius', label: 'Raio' }, { port: 'height', label: 'Altura' }, piInput],
                calculate: (radius, height, pi) => pi * Math.abs(radius) ** 2 * Math.abs(height)
            },
            cone: {
                label: 'Cone',
                inputs: [{ port: 'radius', label: 'Raio' }, { port: 'height', label: 'Altura' }, piInput],
                calculate: (radius, height, pi) => pi * Math.abs(radius) ** 2 * Math.abs(height) / 3
            }
        };
    }

    title() { return 'Volume'; }
    shapeOptions() { return Object.entries(this.shapes).map(([value, shape]) => ({ value, label: shape.label })); }
    currentShape() { return this.shapes[this.shape] || this.shapes.sphere; }
    renderContent() {
        const shape = this.currentShape();
        const inputs = shape.inputs.map(input => inputPort(this.id, input.port, input.label, input.acceptType)).join('');
        return selectRow('volume-select', 'Sólido', this.shape, this.shapeOptions())
            + inputs
            + outputPort(this.id, 'out', 'Volume');
    }
    bindContentEvents() {
        this.element.querySelector('.volume-select')?.addEventListener('change', event => this.changeShape(event.target.value));
    }
    changeShape(nextShape, silent = false) {
        if (!this.shapes[nextShape] || nextShape === this.shape) return;
        this.shape = nextShape;
        const allowedPorts = new Set(this.currentShape().inputs.map(input => input.port));
        this.engine.connections = this.engine.connections.filter(connection => connection.toNode !== this.id || allowedPorts.has(connection.toPort));
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
        this.engine.drawLines();
        this.engine.calculateGraph();
        if (!silent) this.engine.commitHistory();
    }
    evaluate() {
        const shape = this.currentShape();
        const values = shape.inputs.map(input => this.input(input.port));
        const value = shape.calculate(...values);
        this.updatePreviews({ out: value });
        return { out: value };
    }
    exportState() { return { shape: this.shape }; }
    importState(state = {}) {
        this.shape = this.shapes[state.shape] ? state.shape : 'sphere';
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
    }
}

class DistanceNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'distance2d', x, y, engine); }
    title() { return 'Distância entre pontos'; }
    renderContent() {
        return inputPort(this.id, 'x1', 'X₁')
            + inputPort(this.id, 'y1', 'Y₁')
            + inputPort(this.id, 'x2', 'X₂')
            + inputPort(this.id, 'y2', 'Y₂')
            + outputPort(this.id, 'out', 'Distância');
    }
    evaluate() {
        const value = Math.hypot(this.input('x2') - this.input('x1'), this.input('y2') - this.input('y1'));
        this.updatePreviews({ out: value });
        return { out: value };
    }
}

class ResultNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'result', x, y, engine); }
    title() { return 'Resultado'; }
    renderContent() {
        return `
            <div class="node-row result-row relative min-h-[68px] grid grid-cols-[56px_minmax(0,1fr)_56px] items-center gap-[6px] py-2 px-[17px]">
                <span class="${NODE_PORT_BASE_CLASS} port-in -left-[7px] bg-[#45d8a4] shadow-[0_0_0_3px_rgba(69,216,164,0.08)]" data-node="${this.id}" data-port="in" title="Entrada do resultado"></span>
                <span class="${PORT_PREVIEW_CLASS} preview-in" id="prev_in_${this.id}">—</span>
                <strong class="res-display min-w-0 overflow-hidden text-center text-ellipsis text-[#ffd089] text-[17px] font-extrabold">0</strong>
                <span class="${PORT_PREVIEW_CLASS} preview-out" id="prev_out_${this.id}">—</span>
                <span class="${NODE_PORT_BASE_CLASS} port-out -right-[7px] bg-[#ffb25f] shadow-[0_0_0_3px_rgba(255,178,95,0.08)]" data-node="${this.id}" data-port="out" title="Saída do resultado"></span>
            </div>`;
    }
    evaluate() {
        const value = this.input('in');
        this.element.querySelector('.res-display').textContent = this.format(value);
        this.updatePreviews({ out: value });
        return { out: value };
    }
}

class CanvasEngine {
    constructor() {
        this.nodes = new Map();
        this.connections = [];
        this.selectedNodes = new Set();
        this.clipboard = null;
        this.history = [];
        this.historyIndex = -1;
        this.evaluationStack = new Set();
        this.favoriteTypes = new Set();
        this.paletteMeta = new Map();
        this.boundPaletteButtons = new WeakSet();

        this.canvas = document.getElementById('canvas');
        this.svg = document.getElementById('connections');
        this.workspace = document.getElementById('workspace');
        this.sidebar = document.getElementById('sidebar');
        this.actionMenu = document.getElementById('actionMenu');

        this.scale = 1;
        this.pan = { x: -2000, y: -2000 };
        this.toastTimer = null;
        this.isRestoring = false;
        this.pasteOffset = 0;

        this.initPalette();
        this.initTabbar();
        this.bindEvents();
        this.applyTransform();
        this.updateSelectionUI();
        this.commitHistory();
    }

    initPalette() {
        const buttons = [...document.querySelectorAll('.component-section:not(.favorites-section) .drag-btn')];
        buttons.forEach(button => {
            const type = button.dataset.type;
            button.className = DRAG_BTN_CLASS;
            this.paletteMeta.set(type, { html: button.innerHTML, label: button.textContent.trim() });

            const wrapper = document.createElement('div');
            wrapper.className = 'node-option relative block';
            button.parentNode.insertBefore(wrapper, button);
            wrapper.appendChild(button);
            wrapper.appendChild(this.createFavoriteButton(type));
            this.bindPaletteButton(button);
        });

        try {
            const stored = JSON.parse(localStorage.getItem('nodeCalculatorFavorites') || '[]');
            if (Array.isArray(stored)) stored.filter(type => this.paletteMeta.has(type)).forEach(type => this.favoriteTypes.add(type));
        } catch {
            this.favoriteTypes.clear();
        }
        this.renderFavorites();
    }

    createFavoriteButton(type) {
        const button = document.createElement('button');
        button.className = 'favorite-btn absolute z-[2] top-1/2 right-[7px] w-[27px] h-[27px] min-h-0 p-0 text-[#71809f] bg-transparent border border-transparent rounded-lg cursor-pointer text-[15px] -translate-y-1/2 transition-all duration-[180ms] ease-out hover:text-[#ffd15c] hover:border-[#ffd15c]/50 hover:bg-[#ffd15c]/[0.08] [&.is-favorite]:text-[#ffd15c] [&.is-favorite]:border-[#ffd15c]/50 [&.is-favorite]:bg-[#ffd15c]/[0.08]';
        button.type = 'button';
        button.dataset.type = type;
        button.innerHTML = '<span aria-hidden="true">☆</span>';
        button.addEventListener('mousedown', event => { event.preventDefault(); event.stopPropagation(); });
        button.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            this.toggleFavorite(type);
        });
        return button;
    }

    bindPaletteButton(button) {
        if (this.boundPaletteButtons.has(button)) return;
        this.boundPaletteButtons.add(button);
        button.addEventListener('mousedown', event => this.startGhostDrag(event, button.dataset.type));
    }

    toggleFavorite(type) {
        if (this.favoriteTypes.has(type)) this.favoriteTypes.delete(type);
        else this.favoriteTypes.add(type);
        try { localStorage.setItem('nodeCalculatorFavorites', JSON.stringify([...this.favoriteTypes])); } catch { /* armazenamento pode estar indisponível */ }
        this.renderFavorites();
    }

    renderFavorites() {
        const section = document.getElementById('favoritesSection');
        const list = document.getElementById('favoritesList');
        list.innerHTML = '';
        section.hidden = this.favoriteTypes.size === 0;

        this.favoriteTypes.forEach(type => {
            const meta = this.paletteMeta.get(type);
            if (!meta) return;
            const wrapper = document.createElement('div');
            wrapper.className = 'node-option relative block';
            const dragButton = document.createElement('button');
            dragButton.className = DRAG_BTN_CLASS;
            dragButton.type = 'button';
            dragButton.dataset.type = type;
            dragButton.innerHTML = meta.html;
            wrapper.appendChild(dragButton);
            wrapper.appendChild(this.createFavoriteButton(type));
            list.appendChild(wrapper);
            this.bindPaletteButton(dragButton);
        });

        document.querySelectorAll('.favorite-btn').forEach(button => {
            const active = this.favoriteTypes.has(button.dataset.type);
            button.classList.toggle('is-favorite', active);
            button.innerHTML = `<span aria-hidden="true">${active ? '★' : '☆'}</span>`;
            button.title = active ? 'Remover dos favoritos' : 'Adicionar aos favoritos';
            button.setAttribute('aria-label', button.title);
        });
    }

    bindEvents() {
        document.addEventListener('mousedown', event => {
            if (!event.target.closest?.('input') && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
        }, true);

        this.workspace.addEventListener('mousedown', event => {
            const modifier = event.ctrlKey || event.metaKey;
            if (event.target.classList.contains('connection-waypoint')) {
                modifier ? this.removeWaypoint(event) : this.startWaypointDrag(event);
            } else if (event.target.classList.contains('connection-hit')) {
                if (modifier) this.disconnectConnection(event.target.dataset.connectionId);
            } else if (event.target.classList.contains('node-port') && modifier) {
                this.disconnectPort(event.target);
            } else if (event.target.classList.contains('port-out')) {
                this.startConnection(event);
            } else if (!event.target.closest('.node, .action-menu')) {
                if (event.button === 0 && modifier) this.startMarqueeSelection(event);
                else if (event.button === 0 || event.button === 1) this.startPan(event);
            }
        });

        this.workspace.addEventListener('dblclick', event => {
            if (event.target.classList.contains('connection-hit')) this.addWaypoint(event.target.dataset.connectionId, event.clientX, event.clientY);
        });

        this.workspace.addEventListener('wheel', event => {
            event.preventDefault();
            this.zoomBy(event.deltaY > 0 ? -.05 : .05, event.clientX, event.clientY);
        }, { passive: false });

        const actions = {
            'btn-copy': () => this.copySelected(),
            'btn-paste': () => this.paste(),
            'btn-cut': () => this.cutSelected(),
            'btn-delete': () => this.deleteSelected(),
            'btn-export': () => this.exportFlowImage(),
            'btn-zoom-in': () => this.zoomBy(.05),
            'btn-zoom-out': () => this.zoomBy(-.05),
            'btn-undo': () => this.undo(),
            'btn-redo': () => this.redo()
        };
        Object.entries(actions).forEach(([id, handler]) => document.getElementById(id)?.addEventListener('click', handler));

        document.getElementById('actionMenuToggle')?.addEventListener('click', () => this.toggleActionMenu());
        document.getElementById('sidebarToggle')?.addEventListener('click', () => this.toggleSidebar());

        window.addEventListener('resize', () => {
            this.drawLines();
            if (window.innerWidth > 900) this.toggleSidebar(false);
        });
        window.addEventListener('keydown', event => this.handleShortcut(event));
    }

    toggleActionMenu(force) {
        if (!this.actionMenu) return;
        const collapsed = typeof force === 'boolean' ? !force : !this.actionMenu.classList.contains('collapsed');
        this.actionMenu.classList.toggle('collapsed', collapsed);
        const toggle = document.getElementById('actionMenuToggle');
        if (!toggle) return;
        toggle.textContent = collapsed ? '⌄' : '⌃';
        toggle.setAttribute('aria-expanded', String(!collapsed));
        toggle.setAttribute('aria-label', collapsed ? 'Mostrar ações do fluxo' : 'Ocultar ações do fluxo');
    }

    initTabbar() {
        this.activeTab = null;
        this.tabbarPanel = document.getElementById('tabbarPanel');
        this.tabbarPanelTitle = document.getElementById('tabbarPanelTitle');
        const tabButtons = document.querySelectorAll('#tabbar .tab-btn');
        const tabPanels = document.querySelectorAll('#tabbarPanel [data-tab-panel]');
        if (!this.tabbarPanel || !tabButtons.length) return;

        const openTab = tabName => {
            if (this.activeTab === tabName) {
                this.closeTabbar();
                return;
            }
            this.activeTab = tabName;
            this.tabbarPanel.classList.remove('hidden');
            tabButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tabName));
            tabPanels.forEach(panel => {
                const match = panel.dataset.tabPanel === tabName;
                panel.classList.toggle('hidden', !match);
                if (match) panel.hidden = false;
            });
            const activeBtn = [...tabButtons].find(btn => btn.dataset.tab === tabName);
            if (this.tabbarPanelTitle && activeBtn) this.tabbarPanelTitle.textContent = activeBtn.textContent.trim();
        };

        this.closeTabbar = () => {
            this.activeTab = null;
            this.tabbarPanel.classList.add('hidden');
            tabButtons.forEach(btn => btn.classList.remove('active'));
        };

        tabButtons.forEach(btn => btn.addEventListener('click', () => openTab(btn.dataset.tab)));
        document.getElementById('tabbarClose')?.addEventListener('click', () => this.closeTabbar());
        this.workspace.addEventListener('mousedown', event => {
            if (this.activeTab && !event.target.closest('#tabbarDock')) this.closeTabbar();
        });
    }

    toggleSidebar(force) {
        if (!this.sidebar) return;
        const open = typeof force === 'boolean' ? force : !this.sidebar.classList.contains('open');
        this.sidebar.classList.toggle('open', open);
        const toggle = document.getElementById('sidebarToggle');
        if (!toggle) return;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Fechar biblioteca de nós' : 'Abrir biblioteca de nós');
    }

    handleShortcut(event) {
        if (event.target instanceof HTMLInputElement) return;
        const modifier = event.ctrlKey || event.metaKey;
        const key = event.key.toLowerCase();
        if (modifier && key === 'c') { event.preventDefault(); this.copySelected(); }
        else if (modifier && key === 'v') { event.preventDefault(); this.paste(); }
        else if (modifier && key === 'x') { event.preventDefault(); this.cutSelected(); }
        else if (modifier && key === 'z') { event.preventDefault(); event.shiftKey ? this.redo() : this.undo(); }
        else if (modifier && key === 'y') { event.preventDefault(); this.redo(); }
        else if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); this.deleteSelected(); }
    }

    instantiateNode(type, id, x, y) {
        const constructors = {
            number: NumberNode,
            decimal: DecimalNode,
            pi: PiNode,
            euler: EulerNode,
            operation: OperationNode,
            round: RoundingNode,
            area: AreaNode,
            perimeter: PerimeterNode,
            volume: VolumeNode,
            result: ResultNode,
            distance2d: DistanceNode
        };
        const unaryTypes = new Set([
            'absolute', 'sqrt', 'sine', 'cosine', 'tangent'
        ]);
        const Klass = constructors[type];
        if (Klass) return new Klass(id, x, y, this);
        if (unaryTypes.has(type)) return new UnaryMathNode(id, type, x, y, this);
        return new MathNode(id, type, x, y, this);
    }

    createNode(type, x, y, options = {}) {
        const node = this.instantiateNode(type, options.id || null, x, y);
        this.nodes.set(node.id, node);
        this.canvas.appendChild(node.buildHTML());
        if (options.state) node.importState(options.state);
        if (!options.silent) {
            this.calculateGraph();
            this.commitHistory();
        }
        return node;
    }

    selectNode(node, additive = false) {
        if (additive) {
            this.selectedNodes.has(node) ? this.selectedNodes.delete(node) : this.selectedNodes.add(node);
        } else {
            this.selectedNodes.clear();
            this.selectedNodes.add(node);
        }
        this.updateSelectionUI();
    }

    clearSelection() {
        this.selectedNodes.clear();
        this.updateSelectionUI();
    }

    updateSelectionUI() {
        this.nodes.forEach(node => node.element.classList.toggle('selected', this.selectedNodes.has(node)));
        const count = this.selectedNodes.size;
        const status = document.getElementById('selectionStatus');
        if (status) {
            status.textContent = count
                ? `${count} nó${count > 1 ? 's' : ''} selecionado${count > 1 ? 's' : ''}`
                : 'Nenhum nó selecionado';
        }
        const copyBtn = document.getElementById('btn-copy');
        const cutBtn = document.getElementById('btn-cut');
        const deleteBtn = document.getElementById('btn-delete');
        const pasteBtn = document.getElementById('btn-paste');
        if (copyBtn) copyBtn.disabled = count === 0;
        if (cutBtn) cutBtn.disabled = count === 0;
        if (deleteBtn) deleteBtn.disabled = count === 0;
        if (pasteBtn) pasteBtn.disabled = !this.clipboard?.nodes?.length;
    }

    applyTransform() {
        this.canvas.style.transform = `translate(${this.pan.x}px, ${this.pan.y}px) scale(${this.scale})`;
        const zoomLabel = document.getElementById('zoomLabel');
        const zoomOutBtn = document.getElementById('btn-zoom-out');
        const zoomInBtn = document.getElementById('btn-zoom-in');
        const zoomRangeBar = document.querySelector('.zoom-range span');
        if (zoomLabel) zoomLabel.textContent = `${Math.round(this.scale * 100)}%`;
        if (zoomOutBtn) zoomOutBtn.disabled = this.scale <= .5;
        if (zoomInBtn) zoomInBtn.disabled = this.scale >= 1.5;
        const progress = Math.round((this.scale - .5) * 100);
        if (zoomRangeBar) zoomRangeBar.style.width = `${progress}%`;
    }

    zoomBy(delta, clientX, clientY) {
        const rect = this.workspace.getBoundingClientRect();
        const x = clientX ?? rect.left + rect.width / 2;
        const y = clientY ?? rect.top + rect.height / 2;
        const old = this.scale;
        const next = Math.min(1.5, Math.max(.5, Math.round((old + delta) * 20) / 20));
        if (next === old) return;
        const localX = (x - rect.left - this.pan.x) / old;
        const localY = (y - rect.top - this.pan.y) / old;
        this.pan.x = x - rect.left - localX * next;
        this.pan.y = y - rect.top - localY * next;
        this.scale = next;
        this.applyTransform();
        this.drawLines();
    }

    startPan(event) {
        if (event.button !== 0 && event.button !== 1) return;
        event.preventDefault();
        this.workspace.classList.add('is-panning');
        const origin = { x: event.clientX, y: event.clientY, panX: this.pan.x, panY: this.pan.y };
        let moved = false;
        const move = current => {
            moved ||= Math.abs(current.clientX - origin.x) + Math.abs(current.clientY - origin.y) > 2;
            this.pan.x = origin.panX + current.clientX - origin.x;
            this.pan.y = origin.panY + current.clientY - origin.y;
            this.applyTransform();
        };
        const up = () => {
            this.workspace.classList.remove('is-panning');
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
            if (!moved && event.button === 0) this.clearSelection();
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    startMarqueeSelection(event) {
        event.preventDefault();
        this.workspace.classList.add('is-selecting');
        const workspaceRect = this.workspace.getBoundingClientRect();
        const box = document.getElementById('selectionBox');
        const start = { x: event.clientX, y: event.clientY };
        const base = event.shiftKey ? new Set(this.selectedNodes) : new Set();
        let moved = false;
        if (!event.shiftKey) {
            this.selectedNodes.clear();
            this.updateSelectionUI();
        }
        const move = current => {
            const left = Math.min(start.x, current.clientX);
            const top = Math.min(start.y, current.clientY);
            const right = Math.max(start.x, current.clientX);
            const bottom = Math.max(start.y, current.clientY);
            moved ||= Math.abs(current.clientX - start.x) > 3 || Math.abs(current.clientY - start.y) > 3;
            Object.assign(box.style, {
                left: `${left - workspaceRect.left}px`,
                top: `${top - workspaceRect.top}px`,
                width: `${right - left}px`,
                height: `${bottom - top}px`
            });
            box.classList.toggle('visible', moved);
            if (!moved) return;
            this.selectedNodes = new Set(base);
            this.nodes.forEach(node => {
                const rect = node.element.getBoundingClientRect();
                if (rect.left < right && rect.right > left && rect.top < bottom && rect.bottom > top) this.selectedNodes.add(node);
            });
            this.updateSelectionUI();
        };
        const up = () => {
            box.classList.remove('visible');
            this.workspace.classList.remove('is-selecting');
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
            if (!moved && !event.shiftKey) this.clearSelection();
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    startNodeDrag(event, anchor) {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        if (!this.selectedNodes.has(anchor) || event.shiftKey) this.selectNode(anchor, event.shiftKey);
        const moving = this.selectedNodes.has(anchor) ? [...this.selectedNodes] : [anchor];
        const movingIds = new Set(moving.map(node => node.id));
        const initial = moving.map(node => ({ node, x: node.x, y: node.y }));
        const routes = this.connections
            .filter(connection => movingIds.has(connection.fromNode) && movingIds.has(connection.toNode))
            .map(connection => ({ connection: this.normalizeConnection(connection), points: connection.waypoints.map(point => ({ ...point })) }));
        const start = { x: event.clientX, y: event.clientY };
        let changed = false;
        const move = current => {
            const rawDx = (current.clientX - start.x) / this.scale;
            const rawDy = (current.clientY - start.y) / this.scale;
            const free = current.altKey;
            const snappedDx = free ? rawDx : snapToGrid(initial[0].x + rawDx) - initial[0].x;
            const snappedDy = free ? rawDy : snapToGrid(initial[0].y + rawDy) - initial[0].y;
            changed ||= Math.abs(snappedDx) + Math.abs(snappedDy) > 1;
            initial.forEach(item => {
                item.node.x = free ? item.x + rawDx : snapToGrid(item.x + snappedDx);
                item.node.y = free ? item.y + rawDy : snapToGrid(item.y + snappedDy);
                item.node.element.style.left = `${item.node.x}px`;
                item.node.element.style.top = `${item.node.y}px`;
            });
            routes.forEach(route => {
                route.connection.waypoints = route.points.map(point => ({
                    x: free ? point.x + rawDx : snapToGrid(point.x + snappedDx),
                    y: free ? point.y + rawDy : snapToGrid(point.y + snappedDy)
                }));
            });
            this.drawLines();
        };
        const up = () => {
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
            if (changed) this.commitHistory();
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    startGhostDrag(event, type) {
        if (event.button !== 0) return;
        event.preventDefault();
        const previewNode = this.instantiateNode(type, `preview_${Date.now()}`, 0, 0);
        const ghost = previewNode.buildHTML();
        ghost.classList.add('ghost-mode');
        document.body.appendChild(ghost);
        this.closeTabbar?.();
        const move = current => {
            ghost.style.left = `${current.clientX}px`;
            ghost.style.top = `${current.clientY}px`;
        };
        move(event);
        const up = current => {
            const previewWidth = ghost.offsetWidth || 214;
            const previewHeight = ghost.offsetHeight || 160;
            ghost.remove();
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
            const rect = this.workspace.getBoundingClientRect();
            if (current.clientX < rect.left || current.clientX > rect.right || current.clientY < rect.top || current.clientY > rect.bottom) return;
            const point = this.clientToCanvas(current.clientX, current.clientY);
            const x = current.altKey ? point.x - previewWidth / 2 : snapToGrid(point.x - previewWidth / 2);
            const y = current.altKey ? point.y - previewHeight / 2 : snapToGrid(point.y - previewHeight / 2);
            this.createNode(type, x, y, { silent: true });
            this.calculateGraph();
            this.commitHistory();
            if (window.innerWidth <= 900) this.toggleSidebar(false);
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    clientToCanvas(clientX, clientY) {
        const rect = this.workspace.getBoundingClientRect();
        return {
            x: (clientX - rect.left - this.pan.x) / this.scale,
            y: (clientY - rect.top - this.pan.y) / this.scale
        };
    }

    portPoint(element) {
        const port = element.getBoundingClientRect();
        const canvas = this.canvas.getBoundingClientRect();
        return {
            x: (port.left - canvas.left + port.width / 2) / this.scale,
            y: (port.top - canvas.top + port.height / 2) / this.scale
        };
    }

    curve(start, end) {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        if (dx >= 0 && Math.abs(dy) < 1.5) {
            return `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
        }
        const tangent = dx >= 0
            ? Math.max(48, Math.min(200, dx * 0.5))
            : Math.max(85, Math.min(240, Math.abs(dx) * 0.42 + Math.abs(dy) * 0.25));
        return `M ${start.x} ${start.y} C ${start.x + tangent} ${start.y}, ${end.x - tangent} ${end.y}, ${end.x} ${end.y}`;
    }

    routePath(points) {
        return points.slice(0, -1).map((point, index) => this.curve(point, points[index + 1])).join(' ');
    }

    normalizeConnection(connection) {
        connection.id ||= `connection_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        connection.waypoints = Array.isArray(connection.waypoints) ? connection.waypoints : [];
        return connection;
    }

    connectionPoints(connection) {
        const from = this.canvas.querySelector(`.port-out[data-node="${connection.fromNode}"][data-port="${connection.fromPort}"]`);
        const to = this.canvas.querySelector(`.port-in[data-node="${connection.toNode}"][data-port="${connection.toPort}"]`);
        if (!from || !to) return null;
        return [this.portPoint(from), ...connection.waypoints.map(point => ({ ...point })), this.portPoint(to)];
    }

    startConnection(event) {
        event.preventDefault();
        event.stopPropagation();
        const source = event.target;
        const sourceNode = this.nodes.get(source.dataset.node);
        const wireColor = sourceNode ? CATEGORY_COLORS[sourceNode.category()] : '#8ea2ff';
        const temp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        temp.classList.add('connection-temp');
        temp.style.setProperty('--wire-color', wireColor);
        this.svg.appendChild(temp);
        const start = this.portPoint(source);
        const move = current => {
            const rect = this.canvas.getBoundingClientRect();
            const end = { x: (current.clientX - rect.left) / this.scale, y: (current.clientY - rect.top) / this.scale };
            temp.setAttribute('d', this.curve(start, end));
        };
        const up = current => {
            temp.remove();
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
            const target = current.target.closest?.('.port-in');
            if (!target) return;
            const connection = {
                id: `connection_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
                fromNode: source.dataset.node,
                fromPort: source.dataset.port,
                toNode: target.dataset.node,
                toPort: target.dataset.port,
                waypoints: []
            };
            if (connection.fromNode === connection.toNode) {
                this.showToast('Um nó não pode ser conectado a ele mesmo.');
                return;
            }
            const acceptedType = target.dataset.acceptType;
            if (acceptedType && !this.sourceHasTypeProvenance(connection.fromNode, acceptedType)) {
                const symbol = acceptedType === 'pi' ? 'π' : acceptedType === 'euler' ? 'e' : 'da constante';
                this.showToast(`A entrada ${symbol} aceita apenas essa constante ou uma bifurcação alimentada por ela.`);
                return;
            }
            const remaining = this.connections.filter(item => !(
                (item.toNode === connection.toNode && item.toPort === connection.toPort)
                || (item.fromNode === connection.fromNode && item.fromPort === connection.fromPort)
            ));
            if (this.wouldCreateCycle(connection, remaining)) {
                this.showToast('Essa conexão criaria um ciclo inválido.');
                return;
            }
            this.connections = [...remaining, connection];
            this.drawLines();
            this.calculateGraph();
            this.commitHistory();
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    sourceHasTypeProvenance(nodeId, acceptedType, seen = new Set()) {
        if (seen.has(nodeId)) return false;
        seen.add(nodeId);
        const node = this.nodes.get(nodeId);
        if (!node) return false;
        if (node.type === acceptedType) return true;
        if (node.type !== 'bifurcation') return false;
        const incoming = this.connections.find(connection => connection.toNode === nodeId && connection.toPort === 'in');
        return incoming ? this.sourceHasTypeProvenance(incoming.fromNode, acceptedType, seen) : false;
    }

    wouldCreateCycle(candidate, connections = this.connections) {
        const seen = new Set();
        const visit = id => {
            if (id === candidate.fromNode) return true;
            if (seen.has(id)) return false;
            seen.add(id);
            return connections.filter(connection => connection.fromNode === id).some(connection => visit(connection.toNode));
        };
        return visit(candidate.toNode);
    }

    disconnectPort(port) {
        const before = this.connections.length;
        const nodeId = port.dataset.node;
        const portName = port.dataset.port;
        const isOutput = port.classList.contains('port-out');
        this.connections = this.connections.filter(connection => isOutput
            ? !(connection.fromNode === nodeId && connection.fromPort === portName)
            : !(connection.toNode === nodeId && connection.toPort === portName));
        if (this.connections.length !== before) {
            this.drawLines();
            this.calculateGraph();
            this.commitHistory();
            this.showToast('Conexão desfeita.');
        }
    }

    disconnectConnection(connectionId) {
        const before = this.connections.length;
        this.connections = this.connections.filter(connection => this.normalizeConnection(connection).id !== connectionId);
        if (this.connections.length !== before) {
            this.drawLines();
            this.calculateGraph();
            this.commitHistory();
            this.showToast('Conexão desfeita.');
        }
    }

    distanceToSegment(point, start, end) {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const lengthSquared = dx * dx + dy * dy;
        if (!lengthSquared) return Math.hypot(point.x - start.x, point.y - start.y);
        const amount = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
        const projected = { x: start.x + amount * dx, y: start.y + amount * dy };
        return Math.hypot(point.x - projected.x, point.y - projected.y);
    }

    addWaypoint(connectionId, clientX, clientY) {
        const connection = this.connections.find(item => this.normalizeConnection(item).id === connectionId);
        if (!connection) return;
        const rawPoint = this.clientToCanvas(clientX, clientY);
        const point = { x: snapToGrid(rawPoint.x), y: snapToGrid(rawPoint.y) };
        const points = this.connectionPoints(connection);
        if (!points) return;
        let segmentIndex = 0;
        let distance = Infinity;
        for (let index = 0; index < points.length - 1; index += 1) {
            const current = this.distanceToSegment(point, points[index], points[index + 1]);
            if (current < distance) {
                distance = current;
                segmentIndex = index;
            }
        }
        connection.waypoints.splice(segmentIndex, 0, point);
        this.drawLines();
        this.commitHistory();
        this.showToast('Ponto de rota adicionado. Arraste-o para ajustar o fio.');
    }

    startWaypointDrag(event) {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const connection = this.connections.find(item => this.normalizeConnection(item).id === event.target.dataset.connectionId);
        const index = Number(event.target.dataset.index);
        if (!connection || !connection.waypoints[index]) return;
        const initial = { ...connection.waypoints[index] };
        const start = { x: event.clientX, y: event.clientY };
        let changed = false;
        const move = current => {
            const dx = (current.clientX - start.x) / this.scale;
            const dy = (current.clientY - start.y) / this.scale;
            const nextX = current.altKey ? initial.x + dx : snapToGrid(initial.x + dx);
            const nextY = current.altKey ? initial.y + dy : snapToGrid(initial.y + dy);
            changed ||= Math.abs(nextX - initial.x) + Math.abs(nextY - initial.y) > 1;
            connection.waypoints[index] = { x: nextX, y: nextY };
            this.drawLines();
        };
        const up = () => {
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
            if (changed) this.commitHistory();
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    removeWaypoint(event) {
        event.preventDefault();
        event.stopPropagation();
        const connection = this.connections.find(item => this.normalizeConnection(item).id === event.target.dataset.connectionId);
        const index = Number(event.target.dataset.index);
        if (!connection || !connection.waypoints[index]) return;
        connection.waypoints.splice(index, 1);
        this.drawLines();
        this.commitHistory();
        this.showToast('Ponto de rota removido.');
    }

    drawLines() {
        this.svg.querySelectorAll('.connection, .connection-hit, .connection-waypoint').forEach(element => element.remove());
        this.connections.forEach(rawConnection => {
            const connection = this.normalizeConnection(rawConnection);
            const points = this.connectionPoints(connection);
            if (!points) return;
            const pathData = this.routePath(points);
            const sourceNode = this.nodes.get(connection.fromNode);
            const wireColor = sourceNode ? CATEGORY_COLORS[sourceNode.category()] : '#7a91cc';

            const hitArea = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            hitArea.classList.add('connection-hit');
            hitArea.dataset.connectionId = connection.id;
            hitArea.setAttribute('d', pathData);
            this.svg.appendChild(hitArea);

            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.classList.add('connection');
            path.style.setProperty('--wire-color', wireColor);
            path.setAttribute('d', pathData);
            this.svg.appendChild(path);

            connection.waypoints.forEach((point, index) => {
                const handle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                handle.classList.add('connection-waypoint');
                handle.style.setProperty('--wire-color', wireColor);
                handle.dataset.connectionId = connection.id;
                handle.dataset.index = index;
                handle.setAttribute('cx', point.x);
                handle.setAttribute('cy', point.y);
                handle.setAttribute('r', 5.5);
                this.svg.appendChild(handle);
            });
        });
    }

    calculateGraph() {
        document.querySelectorAll('.port-preview').forEach(element => { element.textContent = '—'; });
        this.evaluationStack.clear();
        this.nodes.forEach(node => {
            try { this.evaluateNode(node.id); } catch { /* nós incompletos permanecem sem valor */ }
        });
    }

    evaluateNode(nodeId) {
        if (this.evaluationStack.has(nodeId)) return {};
        const node = this.nodes.get(nodeId);
        if (!node) return {};
        this.evaluationStack.add(nodeId);
        try { return node.evaluate(); }
        finally { this.evaluationStack.delete(nodeId); }
    }

    getInputValue(nodeId, port) {
        const connection = this.connections.find(item => item.toNode === nodeId && item.toPort === port);
        if (!connection) return 0;
        const source = this.nodes.get(connection.fromNode);
        if (!source) return 0;
        const value = this.evaluateNode(source.id)[connection.fromPort] ?? 0;
        const preview = document.getElementById(`prev_${port}_${nodeId}`);
        if (preview) preview.textContent = source.format(value);
        return value;
    }

    copySelected() {
        const nodeIds = new Set([...this.selectedNodes].map(node => node.id));
        if (!nodeIds.size) return;
        this.clipboard = {
            nodes: [...nodeIds].map(id => ({ oldId: id, ...this.nodes.get(id).serialize() })),
            connections: this.connections
                .filter(connection => nodeIds.has(connection.fromNode) && nodeIds.has(connection.toNode))
                .map(connection => {
                    this.normalizeConnection(connection);
                    return { ...connection, waypoints: connection.waypoints.map(point => ({ ...point })) };
                })
        };
        this.pasteOffset = 0;
        this.updateSelectionUI();
        this.showToast(`${nodeIds.size} nó${nodeIds.size > 1 ? 's copiados' : ' copiado'}.`);
    }

    paste() {
        if (!this.clipboard?.nodes?.length) {
            this.showToast('Nada para colar.');
            return;
        }
        this.pasteOffset += 28;
        const offset = this.pasteOffset;
        const idMap = new Map();
        this.clearSelection();
        this.clipboard.nodes.forEach(data => {
            const node = this.createNode(data.type, data.x + offset, data.y + offset, { state: data.state, silent: true });
            idMap.set(data.oldId, node.id);
            this.selectedNodes.add(node);
        });
        this.clipboard.connections.forEach(connection => {
            this.connections.push({
                ...connection,
                id: `connection_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
                fromNode: idMap.get(connection.fromNode),
                toNode: idMap.get(connection.toNode),
                waypoints: (connection.waypoints || []).map(point => ({ x: point.x + offset, y: point.y + offset }))
            });
        });
        this.updateSelectionUI();
        this.drawLines();
        this.calculateGraph();
        this.commitHistory();
        this.showToast(`${idMap.size} nó${idMap.size > 1 ? 's colados' : ' colado'}.`);
    }

    cutSelected() {
        const count = this.selectedNodes.size;
        if (!count) return;
        this.copySelected();
        this.deleteSelected(true);
        this.showToast(`${count} nó${count > 1 ? 's recortados' : ' recortado'}.`);
    }

    deleteSelected(quiet = false) {
        const nodeIds = new Set([...this.selectedNodes].map(node => node.id));
        if (!nodeIds.size) return;
        nodeIds.forEach(id => {
            this.nodes.get(id)?.element.remove();
            this.nodes.delete(id);
        });
        this.connections = this.connections.filter(connection => !nodeIds.has(connection.fromNode) && !nodeIds.has(connection.toNode));
        this.clearSelection();
        this.drawLines();
        this.calculateGraph();
        this.commitHistory();
        if (!quiet) this.showToast(`${nodeIds.size} nó${nodeIds.size > 1 ? 's excluídos' : ' excluído'}.`);
    }

    roundedRectPath(context, x, y, width, height, radius) {
        const r = Math.min(radius, width / 2, height / 2);
        context.beginPath();
        context.moveTo(x + r, y);
        context.lineTo(x + width - r, y);
        context.quadraticCurveTo(x + width, y, x + width, y + r);
        context.lineTo(x + width, y + height - r);
        context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
        context.lineTo(x + r, y + height);
        context.quadraticCurveTo(x, y + height, x, y + height - r);
        context.lineTo(x, y + r);
        context.quadraticCurveTo(x, y, x + r, y);
        context.closePath();
    }

    drawExportConnection(context, points) {
        context.beginPath();
        points.slice(0, -1).forEach((start, index) => {
            const end = points[index + 1];
            const direction = end.x >= start.x ? 1 : -1;
            const bend = Math.max(55, Math.abs(end.x - start.x) * .42);
            context.moveTo(start.x, start.y);
            context.bezierCurveTo(start.x + bend * direction, start.y, end.x - bend * direction, end.y, end.x, end.y);
        });
        context.stroke();
    }

    drawExportNode(context, node, width, height) {
        const category = node.category();
        const accent = CATEGORY_COLORS[category];
        this.roundedRectPath(context, node.x, node.y, width, height, 15);
        const gradient = context.createLinearGradient(node.x, node.y, node.x + width, node.y + height);
        gradient.addColorStop(0, '#18243d');
        gradient.addColorStop(1, '#10182a');
        context.fillStyle = gradient;
        context.fill();
        context.strokeStyle = '#3a4a6d';
        context.lineWidth = 1.5;
        context.stroke();

        context.fillStyle = accent;
        context.fillRect(node.x + 12, node.y, width - 24, 3);
        context.fillStyle = `${accent}18`;
        context.fillRect(node.x + 1, node.y + 3, width - 2, 58);
        context.strokeStyle = '#2b3958';
        context.beginPath();
        context.moveTo(node.x, node.y + 61);
        context.lineTo(node.x + width, node.y + 61);
        context.stroke();

        context.fillStyle = accent;
        context.font = '800 9px system-ui, sans-serif';
        context.fillText(CATEGORY_LABELS[category].toUpperCase(), node.x + 16, node.y + 23);
        context.fillStyle = '#f4f7ff';
        context.font = '700 14px system-ui, sans-serif';
        const title = node.title();
        context.fillText(title.length > 31 ? `${title.slice(0, 30)}…` : title, node.x + 16, node.y + 45);

        const rows = node.exportRows();
        const available = Math.max(1, Math.floor((height - 76) / 28));
        rows.slice(0, available).forEach((row, index) => {
            const y = node.y + 84 + index * 28;
            context.fillStyle = '#aebbd5';
            context.font = '600 10px system-ui, sans-serif';
            const label = row.label.length > 21 ? `${row.label.slice(0, 20)}…` : row.label;
            context.fillText(label, node.x + 16, y);
            context.fillStyle = '#dbe4ff';
            context.font = '700 10px ui-monospace, monospace';
            const value = String(row.value);
            context.textAlign = 'right';
            context.fillText(value.length > 12 ? `${value.slice(0, 11)}…` : value, node.x + width - 16, y);
            context.textAlign = 'left';
        });

        const elementRect = node.element.getBoundingClientRect();
        const ports = [...node.element.querySelectorAll('.node-port')];
        ports.forEach((port, index) => {
            const rect = port.getBoundingClientRect();
            let px = port.classList.contains('port-in') ? node.x : node.x + width;
            let py = node.y + 86 + index * 30;
            if (rect.width && elementRect.width) {
                px = node.x + (rect.left + rect.width / 2 - elementRect.left) / this.scale;
                py = node.y + (rect.top + rect.height / 2 - elementRect.top) / this.scale;
            }
            context.beginPath();
            context.arc(px, py, 6, 0, Math.PI * 2);
            context.fillStyle = port.dataset.acceptType === 'pi'
                ? '#a68bff'
                : port.classList.contains('port-in') ? '#45d8a4' : '#ffb25f';
            context.fill();
            context.strokeStyle = '#142039';
            context.lineWidth = 2;
            context.stroke();
        });
    }

    triggerImageDownload(blobOrUrl) {
        const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'node-calculator-fluxo.png';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        if (typeof blobOrUrl !== 'string') setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.showToast('Fluxo exportado como imagem PNG.');
    }

    exportFlowImage() {
        if (!this.nodes.size) {
            this.showToast('Adicione pelo menos um nó antes de exportar.');
            return;
        }
        this.calculateGraph();
        const nodeBounds = [...this.nodes.values()].map(node => ({
            node,
            width: node.element.offsetWidth || 214,
            height: node.element.offsetHeight || Math.max(150, 78 + node.exportRows().length * 50)
        }));
        const routePoints = this.connections.flatMap(connection => this.connectionPoints(connection) || connection.waypoints || []);
        const xs = nodeBounds.flatMap(item => [item.node.x, item.node.x + item.width]).concat(routePoints.map(point => point.x));
        const ys = nodeBounds.flatMap(item => [item.node.y, item.node.y + item.height]).concat(routePoints.map(point => point.y));
        const padding = 60;
        const minX = Math.min(...xs) - padding;
        const minY = Math.min(...ys) - padding;
        const maxX = Math.max(...xs) + padding;
        const maxY = Math.max(...ys) + padding;
        const width = Math.max(1, maxX - minX);
        const height = Math.max(1, maxY - minY);
        const exportScale = Math.min(2, 4096 / width, 4096 / height);

        const imageCanvas = document.createElement('canvas');
        imageCanvas.width = Math.max(1, Math.ceil(width * exportScale));
        imageCanvas.height = Math.max(1, Math.ceil(height * exportScale));
        const context = imageCanvas.getContext('2d');
        if (!context) {
            this.showToast('Não foi possível criar a imagem neste navegador.');
            return;
        }

        context.fillStyle = '#0b1120';
        context.fillRect(0, 0, imageCanvas.width, imageCanvas.height);
        context.scale(exportScale, exportScale);
        context.translate(-minX, -minY);

        const gridStep = Math.max(24, Math.ceil(Math.sqrt(width * height / 30000) / 24) * 24);
        context.fillStyle = 'rgba(139, 158, 202, .24)';
        for (let x = Math.floor(minX / gridStep) * gridStep; x <= maxX; x += gridStep) {
            for (let y = Math.floor(minY / gridStep) * gridStep; y <= maxY; y += gridStep) {
                context.beginPath();
                context.arc(x, y, 1.1, 0, Math.PI * 2);
                context.fill();
            }
        }

        context.strokeStyle = '#7489bc';
        context.lineWidth = 3;
        context.lineCap = 'round';
        this.connections.forEach(connection => {
            const points = this.connectionPoints(connection);
            if (points) this.drawExportConnection(context, points);
        });
        this.connections.forEach(connection => connection.waypoints.forEach(point => {
            context.beginPath();
            context.arc(point.x, point.y, 6, 0, Math.PI * 2);
            context.fillStyle = '#111b31';
            context.fill();
            context.strokeStyle = '#9aacff';
            context.lineWidth = 2;
            context.stroke();
        }));

        nodeBounds.forEach(item => this.drawExportNode(context, item.node, item.width, item.height));
        this.showToast('Gerando a imagem do fluxo…');
        if (typeof imageCanvas.toBlob === 'function') {
            imageCanvas.toBlob(blob => {
                if (blob) this.triggerImageDownload(blob);
                else this.showToast('Não foi possível finalizar a imagem.');
            }, 'image/png');
        } else {
            this.triggerImageDownload(imageCanvas.toDataURL('image/png'));
        }
    }

    snapshot() {
        return {
            nodes: [...this.nodes.values()].map(node => ({ id: node.id, ...node.serialize() })),
            connections: this.connections.map(connection => {
                this.normalizeConnection(connection);
                return { ...connection, waypoints: connection.waypoints.map(point => ({ ...point })) };
            })
        };
    }

    commitHistory() {
        if (this.isRestoring) return;
        const state = JSON.stringify(this.snapshot());
        if (this.history[this.historyIndex] === state) return;
        this.history = this.history.slice(0, this.historyIndex + 1);
        this.history.push(state);
        if (this.history.length > 60) this.history.shift();
        this.historyIndex = this.history.length - 1;
        this.updateHistoryButtons();
    }

    restore(state) {
        this.isRestoring = true;
        try {
            this.nodes.forEach(node => node.element.remove());
            this.nodes.clear();
            this.connections = [];
            this.clearSelection();
            const data = JSON.parse(state);
            (data.nodes || []).forEach(node => this.createNode(node.type, node.x, node.y, { id: node.id, state: node.state, silent: true }));
            this.connections = (data.connections || []).map(connection => this.normalizeConnection({
                ...connection,
                waypoints: (connection.waypoints || []).map(point => ({ ...point }))
            }));
            this.drawLines();
            this.calculateGraph();
        } finally {
            this.isRestoring = false;
            this.updateSelectionUI();
            this.updateHistoryButtons();
        }
    }

    undo() {
        if (this.historyIndex <= 0) return;
        this.historyIndex -= 1;
        this.restore(this.history[this.historyIndex]);
    }

    redo() {
        if (this.historyIndex >= this.history.length - 1) return;
        this.historyIndex += 1;
        this.restore(this.history[this.historyIndex]);
    }

    updateHistoryButtons() {
        const undoBtn = document.getElementById('btn-undo');
        const redoBtn = document.getElementById('btn-redo');
        if (undoBtn) undoBtn.disabled = this.historyIndex <= 0;
        if (redoBtn) redoBtn.disabled = this.historyIndex >= this.history.length - 1;
    }

    showToast(message) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('visible');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => toast.classList.remove('visible'), 2500);
    }
}

window.app = new CanvasEngine();
