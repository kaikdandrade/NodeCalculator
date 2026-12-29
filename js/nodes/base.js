'use strict';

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
        this.element.className = `node node-${this.type} node-category-${this.category()} absolute z-10 w-[216px] max-[520px]:w-[196px] overflow-visible select-none bg-[#161c29] border border-[#2c364d] border-t-[2px] border-t-[var(--node-accent)] rounded-md shadow-[0_10px_24px_rgba(0,0,0,0.45)] transition-[border-color,box-shadow] duration-150 ease-out hover:border-[#3e4c6b] [&.selected]:border-[var(--node-accent)] [&.selected]:shadow-[0_0_0_2px_color-mix(in_srgb,var(--node-accent)_30%,transparent),0_14px_32px_rgba(0,0,0,0.55)] [&.ghost-mode]:fixed [&.ghost-mode]:z-[999] [&.ghost-mode]:opacity-90 [&.ghost-mode]:pointer-events-none [&.ghost-mode]:-translate-x-1/2 [&.ghost-mode]:-translate-y-1/2 [&.ghost-mode]:scale-95 [&.ghost-mode]:origin-center`;
        this.element.id = this.id;
        this.element.style.left = `${this.x}px`;
        this.element.style.top = `${this.y}px`;
        this.element.innerHTML = `
            <header class="node-header min-h-[40px] py-1.5 pr-2.5 pl-3 flex items-center justify-between gap-2 bg-[#1b2233] border-b border-[#283248] rounded-t-[4px] cursor-grab active:cursor-grabbing">
                <div class="node-heading min-w-0 flex flex-col gap-[1px]">
                    <span class="node-category text-[var(--node-accent)] text-[7.5px] font-mono font-bold tracking-[0.12em] uppercase">${CATEGORY_LABELS[this.category()]}</span>
                    <strong class="overflow-hidden text-[#eef3ff] text-[11.5px] font-bold tracking-tight text-ellipsis whitespace-nowrap">${this.title()}</strong>
                </div>
                <span class="node-grip text-[#586785]" aria-hidden="true">${heroIcon('grip', 'w-3.5 h-3.5')}</span>
            </header>
            <div class="node-content pt-1 [&>.node-row:last-child]:mb-[4px]">${this.renderContent()}</div>`;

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

    format(value) {
        if (Array.isArray(value)) return `(${value.map(item => this.format(item)).join('; ')})`;
        if (!Number.isFinite(value)) return '—';
        if (Number.isInteger(value)) return String(value);
        return Number(value.toFixed(4)).toString().replace('.', ',');
    }

    // Tipos do nó (figuras, operações...); o primeiro é o que vem com a máquina
    variants() { return {}; }
    isVariantOwned() { return true; }
    variantOptions() {
        return Object.entries(this.variants()).map(([value, { label }]) => ({ value, label, locked: !this.isVariantOwned(value) }));
    }

    exportState() { return {}; }
    importState() {}
    serialize() { return { type: this.type, x: this.x, y: this.y, state: this.exportState() }; }
}

class NumberNode extends NodeComponent {
    constructor(id, x, y, engine) {
        super(id, 'number', x, y, engine);
        this.outputCount = 1;
        this.values = ['1'];
        this.valueLevel = 0;
    }

    title() { return 'Gerador'; }
    baseValue() { return 1; }
    isInverted() { return Boolean(this.engine.inputConnection(this.id, 'invert')); }
    emitValue() { return this.isInverted() ? -this.baseValue() : this.baseValue(); }

    renderContent() {
        const val = this.format(this.emitValue());
        const minH = this.outputCount >= 3 ? 'min-h-[84px]' : 'min-h-[64px]';
        const pins = Array.from({ length: this.outputCount }, (_, index) => {
            const port = `out${index + 1}`;
            const topPct = (((index + 1) / (this.outputCount + 1)) * 100).toFixed(1);
            return `<span class="${NODE_PORT_BASE_CLASS} port-out -right-[6px] bg-[#ffb25f] shadow-[0_0_0_2px_rgba(255,178,95,0.14)]" style="top:${topPct}%" data-node="${this.id}" data-port="${port}" title="Saída ${index + 1}"></span>`;
        }).join('');
        return `
            <div class="relative ${minH} px-4 py-3 flex items-center justify-center bg-[#121722]/55">
                <span class="${NODE_PORT_BASE_CLASS} port-in -left-[6px] bg-[#a855f7] shadow-[0_0_0_2px_rgba(168,85,247,0.22)]" data-node="${this.id}" data-port="invert" data-accept-type="inverter" title="Entrada de inversão: conecte um Inversor"></span>
                <span class="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold text-[#a855f7]" aria-hidden="true">±</span>
                <strong class="number-main-value font-mono text-[26px] font-extrabold tracking-tight text-[#34d399] leading-none select-none">${val}</strong>
                ${pins}
            </div>`;
    }

    resizeOutputs(count, silent = false) {
        const next = Math.max(1, Math.min(4, count));
        if (next === this.outputCount) return;
        if (next < this.outputCount) {
            this.engine.connections = this.engine.connections.filter(
                connection => connection.fromNode !== this.id || Number(connection.fromPort.replace('out', '')) <= next
            );
        }
        this.outputCount = next;
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
        this.engine.drawLines();
        this.engine.calculateGraph();
        if (!silent) this.engine.commitHistory();
    }

    evaluate() {
        const result = {};
        const value = this.emitValue();
        const mainValEl = this.element.querySelector('.number-main-value');
        if (mainValEl) mainValEl.textContent = this.format(value);
        for (let index = 1; index <= this.outputCount; index += 1) {
            result[`out${index}`] = value;
        }
        return result;
    }

    exportState() {
        return { outputCount: this.outputCount, valueLevel: this.valueLevel || 0 };
    }

    importState(state = {}) {
        this.outputCount = Math.max(1, Math.min(4, Number(state.outputCount) || 1));
        this.valueLevel = Math.max(0, Number(state.valueLevel) || 0);
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
    }
}

// Não processa nada: só marca como negativo o Gerador em que está conectado
class InverterNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'inverter', x, y, engine); }
    title() { return 'Inversor'; }
    renderContent() {
        return `
            <div class="relative min-h-[44px] px-4 py-2 flex items-center justify-between">
                <strong class="font-mono text-[22px] leading-none font-extrabold text-[#a855f7]">±</strong>
                <span class="text-[#c8d2e7] text-[11px] font-semibold">Inverter</span>
                <span class="${NODE_PORT_BASE_CLASS} port-out -right-[6px] bg-[#a855f7] shadow-[0_0_0_2px_rgba(168,85,247,0.22)]" data-node="${this.id}" data-port="out" title="Conecte à entrada de inversão de um Gerador"></span>
            </div>`;
    }
}

class PiNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'pi', x, y, engine); }
    title() { return 'Núcleo π'; }
    renderContent() { return outputPort(this.id, 'out', true); }
    evaluate() { return { out: Math.PI }; }
}

class EulerNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'euler', x, y, engine); }
    title() { return 'Núcleo e'; }
    renderContent() { return outputPort(this.id, 'out', true); }
    evaluate() { return { out: Math.E }; }
}

class ResultNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'result', x, y, engine); }
    title() { return 'Resultado'; }
    renderContent() {
        return `
            <div class="node-row result-row relative min-h-[64px] grid grid-cols-2 items-center gap-2 py-2 pr-3 pl-[17px]">
                <span class="${NODE_PORT_BASE_CLASS} port-in -left-[6px] bg-[#34d399] shadow-[0_0_0_2px_rgba(52,211,153,0.12)]" data-node="${this.id}" data-port="in" title="Entrada da entrega"></span>
                <span class="${PORT_PREVIEW_CLASS} preview-in" id="prev_in_${this.id}">—</span>
                <div class="min-w-0 flex flex-col items-end text-right">
                    <strong class="res-display w-full min-w-0 overflow-hidden text-right text-ellipsis whitespace-nowrap text-[#f59e0b] font-mono text-[13px] font-extrabold">0</strong>
                </div>
            </div>`;
    }
    evaluate() {
        const value = this.input('in');
        const display = this.element.querySelector('.res-display');
        display.title = this.format(value);
        display.textContent = Math.abs(value) >= 1e6 ? fmt(value) : display.title;
        return { in: value };
    }
}

class OrderNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'order', x, y, engine); }
    title() { return 'Pedidos'; }
    renderContent() {
        return `
            <div class="px-3 py-2 border-b border-[#252f45] bg-[#121722]/70 space-y-1">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[8.5px] font-mono font-bold uppercase tracking-wider text-[#f59e0b]">Pedido</span>
                    <span class="order-progress-text font-mono text-[9.5px] font-bold text-[#34d399] tabular-nums"></span>
                </div>
                <strong class="order-target-title block text-[11px] font-bold text-[#e6edf8] truncate">Conecte uma fórmula</strong>
                <small class="order-target-hint block font-mono text-[9.5px] text-[#8b9bb8] truncate">Veja o menu Pedidos</small>
                <div class="h-1 w-full rounded-sm bg-[#0d111a] overflow-hidden">
                    <div class="order-progress-bar h-full bg-[#34d399] transition-[width] duration-150" style="width: 0%"></div>
                </div>
            </div>
            <div class="node-row port-row port-row-in relative min-h-[44px] flex items-center justify-between gap-2 py-1.5 pr-3 pl-[17px]">
                <span class="${NODE_PORT_BASE_CLASS} port-in -left-[6px] bg-[#f59e0b] shadow-[0_0_0_2px_rgba(245,158,11,0.18)]" data-node="${this.id}" data-port="in" title="Conecte a fórmula do pedido"></span>
                <span class="port-label text-[#c8d2e7] text-[10.5px] font-semibold">Entrega</span>
                <strong class="order-formula min-w-0 overflow-hidden text-right text-ellipsis whitespace-nowrap font-mono text-[12px] font-bold text-[#38bdf8]">—</strong>
            </div>`;
    }
    evaluate() {
        const value = this.input('in');
        return { in: value };
    }
}
