'use strict';

class NodeComponent {
    constructor(id, type, x, y, engine) {
        this.id = id || `node_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        this.type = type; this.x = x; this.y = y; this.engine = engine; this.element = null;
    }
    renderContent() { return ''; }
    evaluate() { return {}; }
    title() { return 'Nó'; }
    buildHTML() {
        this.element = document.createElement('article');
        this.element.className = `node node-${this.type}`;
        this.element.id = this.id;
        this.element.style.left = `${this.x}px`; this.element.style.top = `${this.y}px`;
        this.element.innerHTML = `<header class="node-header">${this.title()}</header><div class="node-content">${this.renderContent()}</div>`;
        this.element.querySelector('.node-header').addEventListener('mousedown', event => this.engine.startNodeDrag(event, this));
        this.element.addEventListener('mousedown', event => {
            if (!event.target.classList.contains('node-port') && !event.target.closest('input')) this.engine.selectNode(this, event.shiftKey);
        });
        this.bindContentEvents();
        return this.element;
    }
    bindContentEvents() { this.element.querySelectorAll('input').forEach(input => input.addEventListener('input', () => this.engine.calculateGraph())); }
    input(port) { return this.engine.getInputValue(this.id, port); }
    updatePreviews(values) {
        Object.entries(values).forEach(([port, value]) => {
            const element = document.getElementById(`prev_${port}_${this.id}`);
            if (element) element.textContent = this.format(value);
        });
    }
    format(value) {
        if (!Number.isFinite(value)) return '—';
        return Number.isInteger(value) ? String(value) : Number(value.toFixed(4)).toString();
    }
    exportState() { return {}; }
    importState() {}
    serialize() { return { type: this.type, x: this.x, y: this.y, state: this.exportState() }; }
}

const inputPort = (id, port, label) => `<div class="node-row port-row port-row-in"><span class="node-port port-in" data-node="${id}" data-port="${port}" title="Entrada: ${label}"></span><div class="port-info"><span class="port-label">${label}</span><span class="port-preview preview-in" id="prev_${port}_${id}">—</span></div></div>`;
const outputPort = (id, port, label = '') => `<div class="node-row port-row port-row-out"><div class="port-info"><span class="port-preview preview-out" id="prev_${port}_${id}">—</span><span class="port-label">${label}</span></div><span class="node-port port-out" data-node="${id}" data-port="${port}" title="Saída: ${label}"></span></div>`;

class NumberNode extends NodeComponent {
    constructor(id, x, y, engine, type = 'number') { super(id, type, x, y, engine); this.outputCount = 1; this.values = ['0']; }
    title() { return this.type === 'decimal' ? 'Número decimal' : 'Número'; }
    renderContent() {
        const rows = Array.from({ length: this.outputCount }, (_, index) => { const port = `out${index + 1}`, value = this.values[index] ?? '0'; return `<div class="node-row number-row"><label class="number-field"><span>Valor ${index + 1}</span><input class="node-number-input" type="text" inputmode="${this.type === 'decimal' ? 'decimal' : 'numeric'}" value="${value}" data-index="${index}" aria-label="Valor ${index + 1}" autocomplete="off" spellcheck="false"></label><span class="port-preview preview-out" id="prev_${port}_${this.id}">0</span><span class="node-port port-out" data-node="${this.id}" data-port="${port}" title="Saída ${index + 1}"></span></div>`; }).join('');
        return `${rows}<div class="node-footer"><small>Valores gerados</small><div class="node-stepper"><button type="button" data-action="remove" aria-label="Remover valor">−</button><output>${this.outputCount}</output><button type="button" data-action="add" aria-label="Adicionar valor">+</button></div></div>`;
    }
    bindContentEvents() {
        this.element.querySelectorAll('.node-number-input').forEach(input => input.addEventListener('input', event => { const decimal = this.type === 'decimal'; let value = event.target.value.replace(decimal ? /[^0-9,.-]/g : /[^0-9-]/g, ''); value = value.replace(/(?!^)-/g, ''); if (decimal) { const separator = value.search(/[,.]/); if (separator >= 0) value = value.slice(0, separator + 1) + value.slice(separator + 1).replace(/[,.]/g, ''); } event.target.value = value; this.values[Number(event.target.dataset.index)] = value; this.engine.calculateGraph(); }));
        this.element.querySelector('[data-action="remove"]').addEventListener('click', event => { event.stopPropagation(); this.resizeOutputs(this.outputCount - 1); });
        this.element.querySelector('[data-action="add"]').addEventListener('click', event => { event.stopPropagation(); this.resizeOutputs(this.outputCount + 1); }); this.updateStepper();
    }
    resizeOutputs(count, silent = false) { const next = Math.max(1, Math.min(4, count)); if (next === this.outputCount) return; this.values = [...this.element.querySelectorAll('.node-number-input')].map(input => input.value); if (next < this.outputCount) this.engine.connections = this.engine.connections.filter(connection => connection.fromNode !== this.id || Number(connection.fromPort.replace('out', '')) <= next); this.outputCount = next; while (this.values.length < next) this.values.push('0'); this.element.querySelector('.node-content').innerHTML = this.renderContent(); this.bindContentEvents(); this.engine.drawLines(); this.engine.calculateGraph(); this.engine.renderGroups(); if (!silent) this.engine.commitHistory(); }
    updateStepper() { const minus = this.element.querySelector('[data-action="remove"]'), plus = this.element.querySelector('[data-action="add"]'); if (minus) minus.disabled = this.outputCount <= 1; if (plus) plus.disabled = this.outputCount >= 4; }
    parseValue(raw) { if (raw === '' || raw === '-') return 0; return Number(this.type === 'decimal' ? raw.replace(',', '.') : raw) || 0; }
    evaluate() { const result = {}; this.element.querySelectorAll('.node-number-input').forEach((input, index) => { result[`out${index + 1}`] = this.parseValue(input.value); }); this.updatePreviews(result); return result; }
    exportState() { return { outputCount: this.outputCount, values: [...this.element.querySelectorAll('.node-number-input')].map(input => input.value) }; }
    importState(state = {}) { this.outputCount = Math.max(1, Math.min(4, state.outputCount || 1)); this.values = Array.isArray(state.values) ? state.values.slice(0, 4) : ['0']; this.element.querySelector('.node-content').innerHTML = this.renderContent(); this.bindContentEvents(); }
}

class DecimalNode extends NumberNode { constructor(id, x, y, engine) { super(id, x, y, engine, 'decimal'); } }

class PiNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'pi', x, y, engine); }
    title() { return 'Constante PI'; }
    renderContent() { return outputPort(this.id, 'out', 'π = 3,14159…'); }
    evaluate() { this.updatePreviews({ out: Math.PI }); return { out: Math.PI }; }
}

class MathNode extends NodeComponent {
    constructor(id, type, x, y, engine) {
        super(id, type, x, y, engine);
        this.operation = {
            add: ['Soma', 'A', 'B', (a, b) => a + b],
            subtract: ['Subtração', 'Minuendo', 'Subtraendo', (a, b) => a - b],
            multiply: ['Multiplicação', 'A', 'B', (a, b) => a * b],
            divide: ['Divisão', 'Dividendo', 'Divisor', (a, b) => b === 0 ? NaN : a / b],
            modulo: ['Módulo', 'Número', 'Divisor', (a, b) => b === 0 ? NaN : a % b],
            power: ['Potência', 'Base', 'Expoente', (a, b) => a ** b],
            root: ['Raiz', 'Radicando', 'Índice', (a, b) => b === 0 ? NaN : a ** (1 / b)],
            percentage: ['Porcentagem', 'Total', 'Percentual', (a, b) => a * b / 100],
            log: ['Logaritmo', 'Número', 'Base', (a, b) => a > 0 && b > 0 && b !== 1 ? Math.log(a) / Math.log(b) : NaN],
            average: ['Média', 'A', 'B', (a, b) => (a + b) / 2],
            minimum: ['Mínimo', 'A', 'B', (a, b) => Math.min(a, b)],
            maximum: ['Máximo', 'A', 'B', (a, b) => Math.max(a, b)]
        }[type];
    }
    title() { return this.operation[0]; }
    renderContent() { return inputPort(this.id, 'in1', this.operation[1]) + inputPort(this.id, 'in2', this.operation[2]) + outputPort(this.id, 'out', 'Saída'); }
    evaluate() { const a = this.input('in1'); const b = this.input('in2'); const value = this.operation[3](a, b); this.updatePreviews({ out: value }); return { out: value }; }
}

class UnaryMathNode extends NodeComponent {
    constructor(id, type, x, y, engine) {
        super(id, type, x, y, engine);
        this.operation = {
            absolute: ['Valor absoluto', 'Número', value => Math.abs(value)],
            round: ['Arredondar', 'Número', value => Math.round(value)]
        }[type];
    }
    title() { return this.operation[0]; }
    renderContent() { return inputPort(this.id, 'in', this.operation[1]) + outputPort(this.id, 'out', 'Saída'); }
    evaluate() { const value = this.operation[2](this.input('in')); this.updatePreviews({ out: value }); return { out: value }; }
}

class ResultNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'result', x, y, engine); }
    title() { return 'Resultado'; }
    renderContent() {
        return `<div class="node-row result-row"><span class="node-port port-in" data-node="${this.id}" data-port="in" title="Entrada do resultado"></span><span class="port-preview preview-in" id="prev_in_${this.id}">—</span><strong class="res-display">0</strong><span class="port-preview preview-out" id="prev_out_${this.id}">—</span><span class="node-port port-out" data-node="${this.id}" data-port="out" title="Saída do resultado"></span></div>`;
    }
    evaluate() { const value = this.input('in'); this.element.querySelector('.res-display').textContent = this.format(value); this.updatePreviews({ out: value }); return { out: value }; }
}

class BifurcationNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'bifurcation', x, y, engine); this.outputCount = 2; }
    title() { return 'Bifurcação'; }
    renderContent() { const outputs = Array.from({ length: this.outputCount }, (_, index) => outputPort(this.id, `out${index + 1}`, `Saída ${String.fromCharCode(65 + index)}`)).join(''); return `${inputPort(this.id, 'in', 'Entrada principal')}${outputs}<div class="node-footer"><small>Saídas disponíveis</small><div class="node-stepper"><button type="button" data-action="remove" aria-label="Remover saída">−</button><output>${this.outputCount}</output><button type="button" data-action="add" aria-label="Adicionar saída">+</button></div></div>`; }
    bindContentEvents() { this.element.querySelector('[data-action="remove"]').addEventListener('click', event => { event.stopPropagation(); this.resizeOutputs(this.outputCount - 1); }); this.element.querySelector('[data-action="add"]').addEventListener('click', event => { event.stopPropagation(); this.resizeOutputs(this.outputCount + 1); }); this.updateStepper(); }
    resizeOutputs(count, silent = false) { const next = Math.max(2, Math.min(4, count)); if (next === this.outputCount) return; if (next < this.outputCount) this.engine.connections = this.engine.connections.filter(connection => connection.fromNode !== this.id || Number(connection.fromPort.replace('out', '')) <= next); this.outputCount = next; this.element.querySelector('.node-content').innerHTML = this.renderContent(); this.bindContentEvents(); this.engine.drawLines(); this.engine.calculateGraph(); this.engine.renderGroups(); if (!silent) this.engine.commitHistory(); }
    updateStepper() { this.element.querySelector('[data-action="remove"]').disabled = this.outputCount <= 2; this.element.querySelector('[data-action="add"]').disabled = this.outputCount >= 4; }
    evaluate() { const value = this.input('in'), result = {}; for (let index = 1; index <= this.outputCount; index++) result[`out${index}`] = value; this.updatePreviews(result); return result; }
    exportState() { return { outputCount: this.outputCount }; }
    importState(state = {}) { this.outputCount = Math.max(2, Math.min(4, state.outputCount || 2)); this.element.querySelector('.node-content').innerHTML = this.renderContent(); this.bindContentEvents(); }
}

class CanvasEngine {
    constructor() {
        this.nodes = new Map(); this.connections = []; this.selectedNodes = new Set(); this.selectedGroups = new Set(); this.groups = new Map();
        this.clipboard = []; this.history = []; this.historyIndex = -1; this.evaluationStack = new Set();
        this.canvas = document.getElementById('canvas'); this.svg = document.getElementById('connections'); this.workspace = document.getElementById('workspace');
        this.scale = 1; this.pan = { x: -2000, y: -2000 }; this.toastTimer = null; this.isRestoring = false; this.spacePressed = false;
        this.bindEvents(); this.applyTransform(); this.updateSelectionUI(); this.commitHistory();
    }
    bindEvents() {
        document.querySelectorAll('.drag-btn').forEach(button => button.addEventListener('mousedown', event => this.startGhostDrag(event, button.dataset.type)));
        this.workspace.addEventListener('mousedown', event => {
            const modifier = event.ctrlKey || event.metaKey;
            if (event.target.classList.contains('connection-waypoint')) modifier ? this.removeWaypoint(event) : this.startWaypointDrag(event);
            else if (event.target.classList.contains('connection-hit')) { if (modifier) this.disconnectConnection(event.target.dataset.connectionId); }
            else if (event.target.classList.contains('node-port') && modifier) this.disconnectPort(event.target);
            else if (event.target.classList.contains('port-out')) this.startConnection(event);
            else if (!event.target.closest('.node, .group-box, .action-menu, .workspace-topbar')) {
                if (event.button === 0 && modifier) this.startMarqueeSelection(event);
                else if (event.button === 0 || event.button === 1) this.startPan(event);
            }
        });
        this.workspace.addEventListener('dblclick', event => { if (event.target.classList.contains('connection-hit')) this.addWaypoint(event.target.dataset.connectionId, event.clientX, event.clientY); });
        this.workspace.addEventListener('wheel', event => { event.preventDefault(); this.zoomBy(event.deltaY > 0 ? -.05 : .05, event.clientX, event.clientY); }, { passive: false });
        const actions = { 'btn-copy': () => this.copySelected(), 'btn-paste': () => this.paste(), 'btn-delete': () => this.deleteSelected(), 'btn-group': () => this.groupSelected(), 'btn-ungroup': () => this.ungroupSelected(), 'btn-zoom-in': () => this.zoomBy(.05), 'btn-zoom-out': () => this.zoomBy(-.05), 'btn-undo': () => this.undo(), 'btn-redo': () => this.redo() };
        Object.entries(actions).forEach(([id, handler]) => document.getElementById(id).addEventListener('click', handler));
        document.getElementById('flowTitle').addEventListener('change', event => { event.target.value = event.target.value.trim() || 'Meu fluxo'; this.commitHistory(); });
        window.addEventListener('resize', () => this.drawLines());
        window.addEventListener('keydown', event => this.handleShortcut(event));
        window.addEventListener('keyup', event => { if (event.code === 'Space') this.spacePressed = false; });
    }
    handleShortcut(event) {
        if (event.code === 'Space' && !event.target.matches('input')) { this.spacePressed = true; event.preventDefault(); return; }
        if (event.target.matches('input')) return;
        const modifier = event.ctrlKey || event.metaKey;
        if (modifier && event.key.toLowerCase() === 'c') { event.preventDefault(); this.copySelected(); }
        else if (modifier && event.key.toLowerCase() === 'v') { event.preventDefault(); this.paste(); }
        else if (modifier && event.key.toLowerCase() === 'g') { event.preventDefault(); this.groupSelected(); }
        else if (modifier && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? this.redo() : this.undo(); }
        else if (modifier && event.key.toLowerCase() === 'y') { event.preventDefault(); this.redo(); }
        else if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); this.deleteSelected(); }
    }
    instantiateNode(type, id, x, y) {
        const constructors = { number: NumberNode, decimal: DecimalNode, pi: PiNode, result: ResultNode, bifurcation: BifurcationNode };
        const unaryTypes = new Set(['absolute', 'round']);
        const Klass = constructors[type];
        return Klass ? new Klass(id, x, y, this) : unaryTypes.has(type) ? new UnaryMathNode(id, type, x, y, this) : new MathNode(id, type, x, y, this);
    }
    createNode(type, x, y, options = {}) {
        const node = this.instantiateNode(type, options.id || null, x, y);
        this.nodes.set(node.id, node); this.canvas.appendChild(node.buildHTML());
        if (options.state) node.importState(options.state);
        if (options.groupId && this.groups.has(options.groupId)) this.groups.get(options.groupId).nodeIds.push(node.id);
        if (!options.silent) { this.calculateGraph(); this.commitHistory(); }
        return node;
    }
    selectNode(node, additive = false) {
        if (additive) this.selectedNodes.has(node) ? this.selectedNodes.delete(node) : this.selectedNodes.add(node);
        else { this.selectedNodes.clear(); this.selectedGroups.clear(); this.selectedNodes.add(node); }
        this.updateSelectionUI();
    }
    selectGroup(group, additive = false) {
        if (!additive) { this.selectedNodes.clear(); this.selectedGroups.clear(); }
        if (additive && this.selectedGroups.has(group.id)) this.selectedGroups.delete(group.id); else this.selectedGroups.add(group.id);
        this.updateSelectionUI();
    }
    clearSelection() { this.selectedNodes.clear(); this.selectedGroups.clear(); this.updateSelectionUI(); }
    updateSelectionUI() {
        this.nodes.forEach(node => node.element.classList.toggle('selected', this.selectedNodes.has(node)));
        document.querySelectorAll('.group-box').forEach(box => box.classList.toggle('selected', this.selectedGroups.has(box.dataset.groupId)));
        const nodeCount = this.selectedNodes.size, groupCount = this.selectedGroups.size, total = nodeCount + groupCount;
        document.getElementById('selectionStatus').textContent = total ? [nodeCount ? `${nodeCount} nó${nodeCount > 1 ? 's' : ''}` : '', groupCount ? `${groupCount} grupo${groupCount > 1 ? 's' : ''}` : ''].filter(Boolean).join(' e ') + ' selecionado' + (total > 1 ? 's' : '') : 'Nenhum elemento selecionado';
        document.getElementById('btn-group').disabled = nodeCount < 2 || groupCount > 0;
        document.getElementById('btn-ungroup').disabled = groupCount === 0 && ![...this.groups.values()].some(group => group.nodeIds.some(id => this.selectedNodes.has(this.nodes.get(id))));
        document.getElementById('btn-copy').disabled = total === 0; document.getElementById('btn-delete').disabled = total === 0;
    }
    applyTransform() { this.canvas.style.transform = `translate(${this.pan.x}px, ${this.pan.y}px) scale(${this.scale})`; document.getElementById('zoomLabel').textContent = `${Math.round(this.scale * 100)}%`; document.getElementById('btn-zoom-out').disabled = this.scale <= .5; document.getElementById('btn-zoom-in').disabled = this.scale >= 1.5; }
    zoomBy(delta, clientX, clientY) {
        const rect = this.workspace.getBoundingClientRect(); const x = clientX ?? rect.left + rect.width / 2; const y = clientY ?? rect.top + rect.height / 2;
        const old = this.scale; const next = Math.min(1.5, Math.max(.5, Math.round((old + delta) * 20) / 20));
        if (next === old) return;
        const localX = (x - rect.left - this.pan.x) / old; const localY = (y - rect.top - this.pan.y) / old;
        this.pan.x = x - rect.left - localX * next; this.pan.y = y - rect.top - localY * next; this.scale = next;
        this.applyTransform(); this.drawLines();
    }
    startPan(event) {
        if (event.button !== 0 && event.button !== 1) return; event.preventDefault(); this.workspace.classList.add('is-panning');
        const origin = { x: event.clientX, y: event.clientY, panX: this.pan.x, panY: this.pan.y }; let moved = false;
        const move = e => { moved ||= Math.abs(e.clientX - origin.x) + Math.abs(e.clientY - origin.y) > 2; this.pan.x = origin.panX + e.clientX - origin.x; this.pan.y = origin.panY + e.clientY - origin.y; this.applyTransform(); };
        const up = () => { this.workspace.classList.remove('is-panning'); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); if (!moved && event.button === 0 && !this.spacePressed) this.clearSelection(); };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    startMarqueeSelection(event) {
        event.preventDefault(); this.workspace.classList.add('is-selecting'); const workspaceRect = this.workspace.getBoundingClientRect(), box = document.getElementById('selectionBox');
        const start = { x: event.clientX, y: event.clientY }; const base = event.shiftKey ? new Set(this.selectedNodes) : new Set(); let moved = false;
        if (!event.shiftKey) { this.selectedNodes.clear(); this.selectedGroups.clear(); this.updateSelectionUI(); }
        const move = current => {
            const left = Math.min(start.x, current.clientX), top = Math.min(start.y, current.clientY), right = Math.max(start.x, current.clientX), bottom = Math.max(start.y, current.clientY);
            moved ||= Math.abs(current.clientX - start.x) > 3 || Math.abs(current.clientY - start.y) > 3;
            Object.assign(box.style, { left: `${left - workspaceRect.left}px`, top: `${top - workspaceRect.top}px`, width: `${right - left}px`, height: `${bottom - top}px` }); box.classList.toggle('visible', moved);
            if (!moved) return; this.selectedNodes = new Set(base);
            this.nodes.forEach(node => { const rect = node.element.getBoundingClientRect(); if (rect.left < right && rect.right > left && rect.top < bottom && rect.bottom > top) this.selectedNodes.add(node); });
            this.updateSelectionUI();
        };
        const up = () => { box.classList.remove('visible'); this.workspace.classList.remove('is-selecting'); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); if (!moved && !event.shiftKey) this.clearSelection(); };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    startNodeDrag(event, anchor) {
        if (event.button !== 0) return; event.stopPropagation();
        if (!this.selectedNodes.has(anchor) || event.shiftKey) this.selectNode(anchor, event.shiftKey); else { this.selectedGroups.clear(); this.updateSelectionUI(); }
        const moving = this.selectedNodes.has(anchor) ? [...this.selectedNodes] : [anchor];
        const movingIds = new Set(moving.map(node => node.id)), initial = moving.map(node => ({ node, x: node.x, y: node.y })), routes = this.connections.filter(connection => movingIds.has(connection.fromNode) && movingIds.has(connection.toNode)).map(connection => ({ connection: this.normalizeConnection(connection), points: (connection.waypoints || []).map(point => ({ ...point })) })), start = { x: event.clientX, y: event.clientY }; let changed = false;
        const move = e => { const dx = (e.clientX - start.x) / this.scale, dy = (e.clientY - start.y) / this.scale; changed ||= Math.abs(dx) + Math.abs(dy) > 1; initial.forEach(item => { item.node.x = item.x + dx; item.node.y = item.y + dy; item.node.element.style.left = `${item.node.x}px`; item.node.element.style.top = `${item.node.y}px`; }); routes.forEach(route => { route.connection.waypoints = route.points.map(point => ({ x: point.x + dx, y: point.y + dy })); }); this.drawLines(); };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); if (changed) { moving.forEach(node => this.reassignNodeByPosition(node)); this.renderGroups(); this.commitHistory(); } };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    startGhostDrag(event, type) {
        event.preventDefault(); const previewNode = this.instantiateNode(type, `preview_${Date.now()}`, 0, 0); const ghost = previewNode.buildHTML(); ghost.classList.add('ghost-mode'); document.body.appendChild(ghost);
        const move = e => { ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`; const point = this.clientToCanvas(e.clientX, e.clientY); this.highlightGroupAt(point.x, point.y); }; move(event);
        const up = e => { const previewHeight = ghost.offsetHeight || 100; ghost.remove(); this.highlightGroupAt(null, null); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); const rect = this.workspace.getBoundingClientRect(); if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) { const point = this.clientToCanvas(e.clientX, e.clientY), x = point.x - 120, y = point.y - previewHeight / 2; const group = this.groupAtPoint(point.x, point.y); this.createNode(type, x, y, { groupId: group?.id, silent: true }); this.renderGroups(); this.calculateGraph(); this.commitHistory(); if (group) this.showToast(`Nó adicionado a “${group.name}”.`); } };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    clientToCanvas(clientX, clientY) { const rect = this.workspace.getBoundingClientRect(); return { x: (clientX - rect.left - this.pan.x) / this.scale, y: (clientY - rect.top - this.pan.y) / this.scale }; }
    portPoint(element) { const port = element.getBoundingClientRect(), canvas = this.canvas.getBoundingClientRect(); return { x: (port.left - canvas.left + port.width / 2) / this.scale, y: (port.top - canvas.top + port.height / 2) / this.scale }; }
    curve(start, end) { const direction = end.x >= start.x ? 1 : -1, bend = Math.max(55, Math.abs(end.x - start.x) * .42); return `M ${start.x} ${start.y} C ${start.x + bend * direction} ${start.y}, ${end.x - bend * direction} ${end.y}, ${end.x} ${end.y}`; }
    routePath(points) { return points.slice(0, -1).map((point, index) => this.curve(point, points[index + 1])).join(' '); }
    normalizeConnection(connection) { connection.id ||= `connection_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`; connection.waypoints = Array.isArray(connection.waypoints) ? connection.waypoints : []; return connection; }
    connectionPoints(connection) {
        const from = this.canvas.querySelector(`.port-out[data-node="${connection.fromNode}"][data-port="${connection.fromPort}"]`), to = this.canvas.querySelector(`.port-in[data-node="${connection.toNode}"][data-port="${connection.toPort}"]`);
        if (!from || !to) return null; return [this.portPoint(from), ...connection.waypoints.map(point => ({ ...point })), this.portPoint(to)];
    }
    startConnection(event) {
        event.stopPropagation(); const source = event.target;
        const temp = document.createElementNS('http://www.w3.org/2000/svg', 'path'); temp.classList.add('connection-temp'); this.svg.appendChild(temp);
        const start = this.portPoint(source);
        const move = e => { const rect = this.canvas.getBoundingClientRect(); temp.setAttribute('d', this.curve(start, { x: (e.clientX - rect.left) / this.scale, y: (e.clientY - rect.top) / this.scale })); };
        const up = e => {
            temp.remove(); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
            const target = e.target.closest?.('.port-in'); if (!target) return;
            const connection = { id: `connection_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, fromNode: source.dataset.node, fromPort: source.dataset.port, toNode: target.dataset.node, toPort: target.dataset.port, waypoints: [] };
            if (connection.fromNode === connection.toNode || this.wouldCreateCycle(connection)) { this.showToast('Essa conexão criaria um ciclo inválido.'); return; }
            this.connections = this.connections.filter(item => !((item.toNode === connection.toNode && item.toPort === connection.toPort) || (item.fromNode === connection.fromNode && item.fromPort === connection.fromPort)));
            this.connections.push(connection); this.drawLines(); this.calculateGraph(); this.commitHistory();
        };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    wouldCreateCycle(candidate) {
        const seen = new Set(); const visit = id => { if (id === candidate.fromNode) return true; if (seen.has(id)) return false; seen.add(id); return this.connections.filter(c => c.fromNode === id).some(c => visit(c.toNode)); };
        return visit(candidate.toNode);
    }
    disconnectPort(port) {
        const before = this.connections.length, nodeId = port.dataset.node, portName = port.dataset.port, isOutput = port.classList.contains('port-out');
        this.connections = this.connections.filter(connection => isOutput ? !(connection.fromNode === nodeId && connection.fromPort === portName) : !(connection.toNode === nodeId && connection.toPort === portName));
        if (this.connections.length !== before) { this.drawLines(); this.calculateGraph(); this.commitHistory(); this.showToast('Conexão desfeita.'); }
    }
    disconnectConnection(connectionId) {
        const before = this.connections.length; this.connections = this.connections.filter(connection => this.normalizeConnection(connection).id !== connectionId);
        if (this.connections.length !== before) { this.drawLines(); this.calculateGraph(); this.commitHistory(); this.showToast('Conexão desfeita.'); }
    }
    distanceToSegment(point, start, end) {
        const dx = end.x - start.x, dy = end.y - start.y, lengthSquared = dx * dx + dy * dy; if (!lengthSquared) return Math.hypot(point.x - start.x, point.y - start.y);
        const amount = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared)), projected = { x: start.x + amount * dx, y: start.y + amount * dy }; return Math.hypot(point.x - projected.x, point.y - projected.y);
    }
    addWaypoint(connectionId, clientX, clientY) {
        const connection = this.connections.find(item => this.normalizeConnection(item).id === connectionId); if (!connection) return; const point = this.clientToCanvas(clientX, clientY), points = this.connectionPoints(connection); if (!points) return;
        let segmentIndex = 0, distance = Infinity; for (let index = 0; index < points.length - 1; index++) { const current = this.distanceToSegment(point, points[index], points[index + 1]); if (current < distance) { distance = current; segmentIndex = index; } }
        connection.waypoints.splice(segmentIndex, 0, point); this.drawLines(); this.commitHistory(); this.showToast('Ponto de rota adicionado. Arraste para ajustar o fio.');
    }
    startWaypointDrag(event) {
        if (event.button !== 0) return; event.preventDefault(); event.stopPropagation(); const connection = this.connections.find(item => this.normalizeConnection(item).id === event.target.dataset.connectionId), index = Number(event.target.dataset.index); if (!connection || !connection.waypoints[index]) return; const initial = { ...connection.waypoints[index] }, start = { x: event.clientX, y: event.clientY }; let changed = false;
        const move = current => { const dx = (current.clientX - start.x) / this.scale, dy = (current.clientY - start.y) / this.scale; changed ||= Math.abs(dx) + Math.abs(dy) > 1; connection.waypoints[index] = { x: initial.x + dx, y: initial.y + dy }; this.drawLines(); };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); if (changed) this.commitHistory(); };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    removeWaypoint(event) {
        event.preventDefault(); event.stopPropagation(); const connection = this.connections.find(item => this.normalizeConnection(item).id === event.target.dataset.connectionId), index = Number(event.target.dataset.index); if (!connection || !connection.waypoints[index]) return; connection.waypoints.splice(index, 1); this.drawLines(); this.commitHistory(); this.showToast('Ponto de rota removido.');
    }
    drawLines() {
        this.svg.querySelectorAll('.connection, .connection-hit, .connection-waypoint').forEach(element => element.remove());
        this.connections.forEach(rawConnection => {
            const connection = this.normalizeConnection(rawConnection), points = this.connectionPoints(connection); if (!points) return; const pathData = this.routePath(points);
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.classList.add('connection'); path.setAttribute('d', pathData); this.svg.appendChild(path);
            const hitArea = document.createElementNS('http://www.w3.org/2000/svg', 'path'); hitArea.classList.add('connection-hit'); hitArea.dataset.connectionId = connection.id; hitArea.setAttribute('d', pathData); this.svg.appendChild(hitArea);
            connection.waypoints.forEach((point, index) => { const handle = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); handle.classList.add('connection-waypoint'); handle.dataset.connectionId = connection.id; handle.dataset.index = index; handle.setAttribute('cx', point.x); handle.setAttribute('cy', point.y); handle.setAttribute('r', 6); this.svg.appendChild(handle); });
        });
    }
    calculateGraph() {
        document.querySelectorAll('.port-preview').forEach(element => element.textContent = '—'); this.evaluationStack.clear();
        this.nodes.forEach(node => { try { this.evaluateNode(node.id); } catch { /* nós incompletos permanecem sem valor */ } });
    }
    evaluateNode(nodeId) {
        if (this.evaluationStack.has(nodeId)) return {};
        const node = this.nodes.get(nodeId); if (!node) return {};
        this.evaluationStack.add(nodeId); const result = node.evaluate(); this.evaluationStack.delete(nodeId); return result;
    }
    getInputValue(nodeId, port) {
        const connection = this.connections.find(item => item.toNode === nodeId && item.toPort === port); if (!connection) return 0;
        const source = this.nodes.get(connection.fromNode); if (!source) return 0;
        const value = this.evaluateNode(source.id)[connection.fromPort] ?? 0;
        const preview = document.getElementById(`prev_${port}_${nodeId}`); if (preview) preview.textContent = source.format(value); return value;
    }
    copySelected() {
        const chosenGroups = [...this.selectedGroups].map(id => this.groups.get(id)).filter(Boolean), nodeIds = new Set([...this.selectedNodes].map(node => node.id));
        chosenGroups.forEach(group => group.nodeIds.forEach(id => nodeIds.add(id))); if (!nodeIds.size && !chosenGroups.length) return;
        this.clipboard = {
            nodes: [...nodeIds].map(id => ({ oldId: id, ...this.nodes.get(id).serialize() })),
            connections: this.connections.filter(connection => nodeIds.has(connection.fromNode) && nodeIds.has(connection.toNode)).map(connection => { this.normalizeConnection(connection); return { ...connection, waypoints: connection.waypoints.map(point => ({ ...point })) }; }),
            groups: chosenGroups.map(group => ({ ...group, nodeIds: [...group.nodeIds] }))
        };
        this.pasteOffset = 0; this.showToast(`${nodeIds.size} nó(s) e ${chosenGroups.length} grupo(s) copiado(s).`); document.getElementById('btn-paste').disabled = false;
    }
    paste() {
        if (!this.clipboard?.nodes?.length) { this.showToast('Nada para colar.'); return; }
        this.pasteOffset = (this.pasteOffset || 0) + 28; const offset = this.pasteOffset, idMap = new Map(); this.clearSelection();
        this.clipboard.nodes.forEach(data => { const node = this.createNode(data.type, data.x + offset, data.y + offset, { state: data.state, silent: true }); idMap.set(data.oldId, node.id); });
        this.clipboard.connections.forEach(connection => this.connections.push({ ...connection, id: `connection_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, fromNode: idMap.get(connection.fromNode), toNode: idMap.get(connection.toNode), waypoints: (connection.waypoints || []).map(point => ({ x: point.x + offset, y: point.y + offset })) }));
        const groupedNewNodes = new Set();
        this.clipboard.groups.forEach(group => { const id = `group_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`; this.groups.set(id, { id, name: `${group.name} — cópia`, x: group.x + offset, y: group.y + offset, width: group.width, height: group.height, nodeIds: group.nodeIds.map(nodeId => idMap.get(nodeId)).filter(Boolean) }); this.selectedGroups.add(id); group.nodeIds.forEach(nodeId => groupedNewNodes.add(idMap.get(nodeId))); });
        idMap.forEach(nodeId => { if (!groupedNewNodes.has(nodeId)) this.selectedNodes.add(this.nodes.get(nodeId)); });
        this.renderGroups(); this.updateSelectionUI(); this.drawLines(); this.calculateGraph(); this.commitHistory();
    }
    deleteSelected() {
        const groupIds = new Set(this.selectedGroups), nodeIds = new Set([...this.selectedNodes].map(node => node.id)); groupIds.forEach(id => this.groups.get(id)?.nodeIds.forEach(nodeId => nodeIds.add(nodeId)));
        if (!groupIds.size && !nodeIds.size) return; groupIds.forEach(id => this.groups.delete(id));
        nodeIds.forEach(id => { this.nodes.get(id)?.element.remove(); this.nodes.delete(id); }); this.connections = this.connections.filter(connection => !nodeIds.has(connection.fromNode) && !nodeIds.has(connection.toNode));
        this.groups.forEach(group => { group.nodeIds = group.nodeIds.filter(id => !nodeIds.has(id)); }); this.clearSelection(); this.renderGroups(); this.drawLines(); this.calculateGraph(); this.commitHistory();
    }
    groupSelected() {
        if (this.selectedNodes.size < 2 || this.selectedGroups.size) return; const nodeIds = [...this.selectedNodes].map(node => node.id); this.groups.forEach(group => { group.nodeIds = group.nodeIds.filter(id => !nodeIds.includes(id)); });
        const id = `group_${Date.now()}`, number = this.groups.size + 1, bounds = this.boundsForNodes(nodeIds); this.groups.set(id, { id, name: `Grupo ${number}`, nodeIds, ...bounds }); this.selectedNodes.clear(); this.selectedGroups.add(id); this.renderGroups(); this.updateSelectionUI(); this.commitHistory(); this.showToast('Grupo criado. Arraste a área ou use as alças para redimensionar.');
    }
    ungroupSelected() {
        const nodeIds = new Set([...this.selectedNodes].map(node => node.id)), groupIds = new Set(this.selectedGroups); this.groups.forEach((group, id) => { if (group.nodeIds.some(nodeId => nodeIds.has(nodeId))) groupIds.add(id); }); if (!groupIds.size) return;
        groupIds.forEach(id => this.groups.delete(id)); this.clearSelection(); this.renderGroups(); this.commitHistory(); this.showToast('Grupo desfeito. Os nós foram mantidos.');
    }
    cleanupGroups() { this.groups.forEach(group => { group.nodeIds = [...new Set(group.nodeIds)].filter(nodeId => this.nodes.has(nodeId)); }); [...this.selectedGroups].forEach(id => { if (!this.groups.has(id)) this.selectedGroups.delete(id); }); }
    boundsForNodes(nodeIds) { const nodes = nodeIds.map(id => this.nodes.get(id)).filter(Boolean); if (!nodes.length) return { x: 2500, y: 2500, width: 300, height: 220 }; const x = Math.min(...nodes.map(node => node.x)) - 28, y = Math.min(...nodes.map(node => node.y)) - 44, right = Math.max(...nodes.map(node => node.x + (node.element.offsetWidth || 240))) + 28, bottom = Math.max(...nodes.map(node => node.y + (node.element.offsetHeight || 100))) + 28; return { x, y, width: Math.max(290, right - x), height: Math.max(180, bottom - y) }; }
    ensureGroupBounds(group) { if (![group.x, group.y, group.width, group.height].every(Number.isFinite)) Object.assign(group, this.boundsForNodes(group.nodeIds)); group.width = Math.max(180, group.width); group.height = Math.max(130, group.height); return group; }
    groupBounds(group) { this.ensureGroupBounds(group); return { left: group.x, top: group.y, right: group.x + group.width, bottom: group.y + group.height, width: group.width, height: group.height }; }
    groupAtPoint(x, y) { return [...this.groups.values()].reverse().find(group => { const bounds = this.groupBounds(group); return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom; }); }
    highlightGroupAt(x, y) { const group = x === null ? null : this.groupAtPoint(x, y); document.querySelectorAll('.group-box').forEach(box => box.classList.toggle('drop-target', box.dataset.groupId === group?.id)); }
    reassignNodeByPosition(node) {
        const target = this.groupAtPoint(node.x + (node.element.offsetWidth || 240) / 2, node.y + (node.element.offsetHeight || 100) / 2); let changed = false;
        this.groups.forEach(group => { if (group.id !== target?.id && group.nodeIds.includes(node.id)) { group.nodeIds = group.nodeIds.filter(id => id !== node.id); changed = true; } });
        if (target && !target.nodeIds.includes(node.id)) { target.nodeIds.push(node.id); changed = true; } return changed;
    }
    startGroupDrag(event, group) {
        if (event.button !== 0 || event.target.closest('.group-title, .group-resize-handle')) return; event.preventDefault(); event.stopPropagation();
        if (!this.selectedGroups.has(group.id) || event.shiftKey) this.selectGroup(group, event.shiftKey); else { this.selectedNodes.clear(); this.updateSelectionUI(); }
        const movingGroups = [...this.selectedGroups].map(id => this.groups.get(id)).filter(Boolean), movingNodeIds = new Set(); movingGroups.forEach(item => item.nodeIds.forEach(id => movingNodeIds.add(id)));
        const groupsStart = movingGroups.map(item => ({ item, x: item.x, y: item.y })), nodesStart = [...movingNodeIds].map(id => this.nodes.get(id)).filter(Boolean).map(node => ({ node, x: node.x, y: node.y })), routes = this.connections.filter(connection => movingNodeIds.has(connection.fromNode) && movingNodeIds.has(connection.toNode)).map(connection => ({ connection: this.normalizeConnection(connection), points: (connection.waypoints || []).map(point => ({ ...point })) })), start = { x: event.clientX, y: event.clientY }; let changed = false;
        const move = current => { const dx = (current.clientX - start.x) / this.scale, dy = (current.clientY - start.y) / this.scale; changed ||= Math.abs(dx) + Math.abs(dy) > 1; groupsStart.forEach(entry => { entry.item.x = entry.x + dx; entry.item.y = entry.y + dy; }); nodesStart.forEach(entry => { entry.node.x = entry.x + dx; entry.node.y = entry.y + dy; entry.node.element.style.left = `${entry.node.x}px`; entry.node.element.style.top = `${entry.node.y}px`; }); routes.forEach(route => { route.connection.waypoints = route.points.map(point => ({ x: point.x + dx, y: point.y + dy })); }); this.renderGroups(); this.drawLines(); };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); if (changed) this.commitHistory(); };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    startGroupResize(event, group, direction) {
        if (event.button !== 0) return; event.preventDefault(); event.stopPropagation(); this.selectGroup(group); const initial = { x: group.x, y: group.y, width: group.width, height: group.height }, start = { x: event.clientX, y: event.clientY }; let changed = false;
        const move = current => { const dx = (current.clientX - start.x) / this.scale, dy = (current.clientY - start.y) / this.scale; changed ||= Math.abs(dx) + Math.abs(dy) > 1; if (direction.includes('e')) group.width = Math.max(180, initial.width + dx); if (direction.includes('s')) group.height = Math.max(130, initial.height + dy); if (direction.includes('w')) { group.x = Math.min(initial.x + dx, initial.x + initial.width - 180); group.width = initial.width - (group.x - initial.x); } if (direction.includes('n')) { group.y = Math.min(initial.y + dy, initial.y + initial.height - 130); group.height = initial.height - (group.y - initial.y); } this.renderGroups(); };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); if (changed) this.commitHistory(); };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    renderGroups() {
        const layer = document.getElementById('groups-layer'); layer.innerHTML = ''; this.cleanupGroups();
        this.groups.forEach((group, index) => { group.name ||= `Grupo ${index + 1}`; this.ensureGroupBounds(group); const box = document.createElement('div'); box.className = 'group-box'; box.dataset.groupId = group.id; Object.assign(box.style, { left: `${group.x}px`, top: `${group.y}px`, width: `${group.width}px`, height: `${group.height}px` }); box.addEventListener('mousedown', event => this.startGroupDrag(event, group)); const title = document.createElement('input'); title.className = 'group-title'; title.type = 'text'; title.value = group.name; title.maxLength = 40; title.setAttribute('aria-label', 'Nome do grupo'); title.title = 'Clique para renomear'; title.addEventListener('mousedown', event => { event.stopPropagation(); this.selectGroup(group); }); title.addEventListener('change', event => { group.name = event.target.value.trim() || `Grupo ${index + 1}`; event.target.value = group.name; this.commitHistory(); }); box.appendChild(title); ['nw', 'ne', 'sw', 'se'].forEach(direction => { const handle = document.createElement('span'); handle.className = 'group-resize-handle'; handle.dataset.direction = direction; handle.addEventListener('mousedown', event => this.startGroupResize(event, group, direction)); box.appendChild(handle); }); layer.appendChild(box); }); this.updateSelectionUI();
    }
    snapshot() { return { flowTitle: document.getElementById('flowTitle').value.trim() || 'Meu fluxo', nodes: [...this.nodes.values()].map(node => ({ id: node.id, ...node.serialize() })), connections: this.connections.map(connection => { this.normalizeConnection(connection); return { ...connection, waypoints: connection.waypoints.map(point => ({ ...point })) }; }), groups: [...this.groups.values()].map(group => ({ id: group.id, name: group.name, x: group.x, y: group.y, width: group.width, height: group.height, nodeIds: [...group.nodeIds] })) }; }
    commitHistory() { if (this.isRestoring) return; const state = JSON.stringify(this.snapshot()); if (this.history[this.historyIndex] === state) return; this.history = this.history.slice(0, this.historyIndex + 1); this.history.push(state); if (this.history.length > 60) this.history.shift(); this.historyIndex = this.history.length - 1; this.updateHistoryButtons(); }
    restore(state) { this.isRestoring = true; this.nodes.forEach(node => node.element.remove()); this.nodes.clear(); this.connections = []; this.groups.clear(); this.clearSelection(); const data = JSON.parse(state); document.getElementById('flowTitle').value = data.flowTitle || 'Meu fluxo'; data.nodes.forEach(node => this.createNode(node.type, node.x, node.y, { id: node.id, state: node.state, silent: true })); this.connections = (data.connections || []).map(connection => this.normalizeConnection({ ...connection, waypoints: (connection.waypoints || []).map(point => ({ ...point })) })); (data.groups || []).forEach((group, index) => { const restored = { ...group, name: group.name || `Grupo ${index + 1}` }; this.ensureGroupBounds(restored); this.groups.set(restored.id, restored); }); this.renderGroups(); this.drawLines(); this.calculateGraph(); this.isRestoring = false; this.updateHistoryButtons(); }
    undo() { if (this.historyIndex <= 0) return; this.historyIndex--; this.restore(this.history[this.historyIndex]); }
    redo() { if (this.historyIndex >= this.history.length - 1) return; this.historyIndex++; this.restore(this.history[this.historyIndex]); }
    updateHistoryButtons() { document.getElementById('btn-undo').disabled = this.historyIndex <= 0; document.getElementById('btn-redo').disabled = this.historyIndex >= this.history.length - 1; }
    showToast(message) { const toast = document.getElementById('toast'); toast.textContent = message; toast.classList.add('visible'); clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => toast.classList.remove('visible'), 2400); }
}

window.app = new CanvasEngine();
