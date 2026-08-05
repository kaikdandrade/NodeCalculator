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
        this.element.querySelectorAll('input').forEach(input => input.addEventListener('input', () => this.engine.calculateGraph()));
        return this.element;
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
        return Number.isInteger(value) ? String(value) : Number(value.toFixed(4)).toString();
    }
    serialize() {
        const input = this.element?.querySelector('input');
        return { type: this.type, x: this.x, y: this.y, value: input ? input.value : null };
    }
}

const inputPort = (id, port, label) => `<div class="node-row"><span class="node-port port-in" data-node="${id}" data-port="${port}"></span><span class="port-preview preview-in" id="prev_${port}_${id}">—</span><div class="row-center">${label}</div></div>`;
const outputPort = (id, port, label = '') => `<div class="node-row"><div class="row-center">${label}</div><span class="port-preview preview-out" id="prev_${port}_${id}">—</span><span class="node-port port-out" data-node="${id}" data-port="${port}"></span></div>`;

class NumberNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'number', x, y, engine); }
    title() { return 'Número'; }
    renderContent() { return `<div class="node-row"><div class="row-center"><input type="number" value="0" step="any" aria-label="Valor"></div><span class="port-preview preview-out" id="prev_out_${this.id}">0</span><span class="node-port port-out" data-node="${this.id}" data-port="out"></span></div>`; }
    evaluate() { const value = Number(this.element.querySelector('input').value) || 0; this.updatePreviews({ out: value }); return { out: value }; }
}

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
            multiply: ['Multiplicação', 'A', 'B', (a, b) => a * b],
            power: ['Potência', 'Base', 'Expoente', (a, b) => a ** b],
            root: ['Raiz', 'Radicando', 'Índice', (a, b) => b === 0 ? NaN : a ** (1 / b)],
            percentage: ['Porcentagem', 'Total', 'Percentual', (a, b) => a * b / 100],
            log: ['Logaritmo', 'Número', 'Base', (a, b) => a > 0 && b > 0 && b !== 1 ? Math.log(a) / Math.log(b) : NaN]
        }[type];
    }
    title() { return this.operation[0]; }
    renderContent() { return inputPort(this.id, 'in1', this.operation[1]) + inputPort(this.id, 'in2', this.operation[2]) + outputPort(this.id, 'out', 'Saída'); }
    evaluate() { const a = this.input('in1'); const b = this.input('in2'); const value = this.operation[3](a, b); this.updatePreviews({ out: value }); return { out: value }; }
}

class ResultNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'result', x, y, engine); }
    title() { return 'Resultado'; }
    renderContent() {
        return `<div class="node-row"><span class="node-port port-in" data-node="${this.id}" data-port="in"></span><span class="port-preview preview-in" id="prev_in_${this.id}">—</span><div class="row-center"><strong class="res-display">0</strong></div><span class="port-preview preview-out" id="prev_out_${this.id}">—</span><span class="node-port port-out" data-node="${this.id}" data-port="out"></span></div>`;
    }
    evaluate() { const value = this.input('in'); this.element.querySelector('.res-display').textContent = this.format(value); this.updatePreviews({ out: value }); return { out: value }; }
}

class BifurcationNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'bifurcation', x, y, engine); }
    title() { return 'Bifurcação'; }
    renderContent() { return inputPort(this.id, 'in', 'Entrada') + outputPort(this.id, 'out1', 'Ramo A') + outputPort(this.id, 'out2', 'Ramo B'); }
    evaluate() { const value = this.input('in'); const result = { out1: value, out2: value }; this.updatePreviews(result); return result; }
}

class CanvasEngine {
    constructor() {
        this.nodes = new Map(); this.connections = []; this.selectedNodes = new Set(); this.groups = new Map();
        this.clipboard = []; this.history = []; this.historyIndex = -1; this.evaluationStack = new Set();
        this.canvas = document.getElementById('canvas'); this.svg = document.getElementById('connections'); this.workspace = document.getElementById('workspace');
        this.scale = 1; this.pan = { x: -2000, y: -2000 }; this.toastTimer = null; this.isRestoring = false;
        this.bindEvents(); this.applyTransform(); this.updateSelectionUI(); this.commitHistory();
    }
    bindEvents() {
        document.querySelectorAll('.drag-btn').forEach(button => button.addEventListener('mousedown', event => this.startGhostDrag(event, button.dataset.type)));
        this.workspace.addEventListener('mousedown', event => {
            if (event.target.classList.contains('port-out')) this.startConnection(event);
            else if (event.target === this.workspace || event.target === this.canvas || event.target.id === 'groups-layer') { this.clearSelection(); this.startPan(event); }
        });
        this.workspace.addEventListener('wheel', event => { event.preventDefault(); this.zoomBy(event.deltaY > 0 ? .9 : 1.1, event.clientX, event.clientY); }, { passive: false });
        const actions = { 'btn-copy': () => this.copySelected(), 'btn-paste': () => this.paste(), 'btn-delete': () => this.deleteSelected(), 'btn-group': () => this.groupSelected(), 'btn-ungroup': () => this.ungroupSelected(), 'btn-zoom-in': () => this.zoomBy(1.15), 'btn-zoom-out': () => this.zoomBy(.87), 'btn-undo': () => this.undo(), 'btn-redo': () => this.redo() };
        Object.entries(actions).forEach(([id, handler]) => document.getElementById(id).addEventListener('click', handler));
        window.addEventListener('resize', () => this.drawLines());
        window.addEventListener('keydown', event => this.handleShortcut(event));
    }
    handleShortcut(event) {
        if (event.target.matches('input')) return;
        const modifier = event.ctrlKey || event.metaKey;
        if (modifier && event.key.toLowerCase() === 'c') { event.preventDefault(); this.copySelected(); }
        else if (modifier && event.key.toLowerCase() === 'v') { event.preventDefault(); this.paste(); }
        else if (modifier && event.key.toLowerCase() === 'g') { event.preventDefault(); this.groupSelected(); }
        else if (modifier && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? this.redo() : this.undo(); }
        else if (modifier && event.key.toLowerCase() === 'y') { event.preventDefault(); this.redo(); }
        else if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); this.deleteSelected(); }
    }
    createNode(type, x, y, options = {}) {
        const constructors = { number: NumberNode, pi: PiNode, result: ResultNode, bifurcation: BifurcationNode };
        const Klass = constructors[type];
        const node = Klass ? new Klass(options.id || null, x, y, this) : new MathNode(options.id || null, type, x, y, this);
        this.nodes.set(node.id, node); this.canvas.appendChild(node.buildHTML());
        if (options.value !== null && options.value !== undefined) { const input = node.element.querySelector('input'); if (input) input.value = options.value; }
        if (!options.silent) { this.calculateGraph(); this.commitHistory(); }
        return node;
    }
    selectNode(node, additive = false) {
        if (additive) this.selectedNodes.has(node) ? this.selectedNodes.delete(node) : this.selectedNodes.add(node);
        else if (!this.selectedNodes.has(node) || this.selectedNodes.size > 1) { this.selectedNodes.clear(); this.selectedNodes.add(node); }
        this.updateSelectionUI();
    }
    clearSelection() { this.selectedNodes.clear(); this.updateSelectionUI(); }
    updateSelectionUI() {
        this.nodes.forEach(node => node.element.classList.toggle('selected', this.selectedNodes.has(node)));
        const count = this.selectedNodes.size;
        document.getElementById('selectionStatus').textContent = count ? `${count} nó${count > 1 ? 's' : ''} selecionado${count > 1 ? 's' : ''}` : 'Nenhum nó selecionado';
        document.getElementById('btn-group').disabled = count < 2;
        document.getElementById('btn-ungroup').disabled = ![...this.groups.values()].some(group => group.nodeIds.some(id => this.selectedNodes.has(this.nodes.get(id))));
        document.getElementById('btn-copy').disabled = count === 0; document.getElementById('btn-delete').disabled = count === 0;
    }
    applyTransform() { this.canvas.style.transform = `translate(${this.pan.x}px, ${this.pan.y}px) scale(${this.scale})`; document.getElementById('zoomLabel').textContent = `${Math.round(this.scale * 100)}%`; }
    zoomBy(factor, clientX, clientY) {
        const rect = this.workspace.getBoundingClientRect(); const x = clientX ?? rect.left + rect.width / 2; const y = clientY ?? rect.top + rect.height / 2;
        const old = this.scale; const next = Math.min(2, Math.max(.3, old * factor));
        const localX = (x - rect.left - this.pan.x) / old; const localY = (y - rect.top - this.pan.y) / old;
        this.pan.x = x - rect.left - localX * next; this.pan.y = y - rect.top - localY * next; this.scale = next;
        this.applyTransform(); this.drawLines();
    }
    startPan(event) {
        if (event.button !== 0) return;
        const origin = { x: event.clientX, y: event.clientY, panX: this.pan.x, panY: this.pan.y };
        const move = e => { this.pan.x = origin.panX + e.clientX - origin.x; this.pan.y = origin.panY + e.clientY - origin.y; this.applyTransform(); };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    startNodeDrag(event, anchor) {
        if (event.button !== 0) return; event.stopPropagation(); this.selectNode(anchor, event.shiftKey);
        const moving = this.selectedNodes.has(anchor) ? [...this.selectedNodes] : [anchor];
        const initial = moving.map(node => ({ node, x: node.x, y: node.y })); const start = { x: event.clientX, y: event.clientY }; let changed = false;
        const move = e => { const dx = (e.clientX - start.x) / this.scale, dy = (e.clientY - start.y) / this.scale; changed ||= Math.abs(dx) + Math.abs(dy) > 1; initial.forEach(item => { item.node.x = item.x + dx; item.node.y = item.y + dy; item.node.element.style.left = `${item.node.x}px`; item.node.element.style.top = `${item.node.y}px`; }); this.renderGroups(); this.drawLines(); };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); if (changed) this.commitHistory(); };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    startGhostDrag(event, type) {
        event.preventDefault(); const ghost = document.createElement('div'); ghost.className = 'node ghost-mode'; ghost.textContent = 'Solte para criar'; document.body.appendChild(ghost);
        const move = e => { ghost.style.left = `${e.clientX + 10}px`; ghost.style.top = `${e.clientY + 10}px`; }; move(event);
        const up = e => { ghost.remove(); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); const rect = this.workspace.getBoundingClientRect(); if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) { const x = (e.clientX - rect.left - this.pan.x) / this.scale - 105; const y = (e.clientY - rect.top - this.pan.y) / this.scale - 22; this.createNode(type, x, y); } };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    portPoint(element) { const port = element.getBoundingClientRect(), canvas = this.canvas.getBoundingClientRect(); return { x: (port.left - canvas.left + port.width / 2) / this.scale, y: (port.top - canvas.top + port.height / 2) / this.scale }; }
    curve(start, end) { const bend = Math.max(65, Math.abs(end.x - start.x) * .45); return `M ${start.x} ${start.y} C ${start.x + bend} ${start.y}, ${end.x - bend} ${end.y}, ${end.x} ${end.y}`; }
    startConnection(event) {
        event.stopPropagation(); const source = event.target;
        if (this.connections.some(connection => connection.fromNode === source.dataset.node && connection.fromPort === source.dataset.port)) { this.showToast('Esta saída já está conectada. Use uma bifurcação.'); return; }
        const temp = document.createElementNS('http://www.w3.org/2000/svg', 'path'); temp.classList.add('connection-temp'); this.svg.appendChild(temp);
        const start = this.portPoint(source);
        const move = e => { const rect = this.canvas.getBoundingClientRect(); temp.setAttribute('d', this.curve(start, { x: (e.clientX - rect.left) / this.scale, y: (e.clientY - rect.top) / this.scale })); };
        const up = e => {
            temp.remove(); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
            const target = e.target.closest?.('.port-in'); if (!target) return;
            const connection = { fromNode: source.dataset.node, fromPort: source.dataset.port, toNode: target.dataset.node, toPort: target.dataset.port };
            if (connection.fromNode === connection.toNode || this.wouldCreateCycle(connection)) { this.showToast('Essa conexão criaria um ciclo inválido.'); return; }
            this.connections = this.connections.filter(item => !(item.toNode === connection.toNode && item.toPort === connection.toPort));
            this.connections.push(connection); this.drawLines(); this.calculateGraph(); this.commitHistory();
        };
        document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    }
    wouldCreateCycle(candidate) {
        const seen = new Set(); const visit = id => { if (id === candidate.fromNode) return true; if (seen.has(id)) return false; seen.add(id); return this.connections.filter(c => c.fromNode === id).some(c => visit(c.toNode)); };
        return visit(candidate.toNode);
    }
    drawLines() {
        this.svg.querySelectorAll('.connection').forEach(line => line.remove());
        this.connections.forEach(connection => { const from = this.canvas.querySelector(`.port-out[data-node="${connection.fromNode}"][data-port="${connection.fromPort}"]`); const to = this.canvas.querySelector(`.port-in[data-node="${connection.toNode}"][data-port="${connection.toPort}"]`); if (!from || !to) return; const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.classList.add('connection'); path.setAttribute('d', this.curve(this.portPoint(from), this.portPoint(to))); this.svg.appendChild(path); });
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
    copySelected() { if (!this.selectedNodes.size) return; const selectedIds = new Set([...this.selectedNodes].map(node => node.id)); this.clipboard = [...this.selectedNodes].map(node => ({ ...node.serialize(), oldId: node.id })); this.clipboardConnections = this.connections.filter(c => selectedIds.has(c.fromNode) && selectedIds.has(c.toNode)); this.showToast(`${this.clipboard.length} nó(s) copiado(s).`); document.getElementById('btn-paste').disabled = false; }
    paste() {
        if (!this.clipboard.length) { this.showToast('Nada para colar.'); return; }
        const idMap = new Map(); this.clearSelection();
        this.clipboard.forEach(data => { const node = this.createNode(data.type, data.x + 28, data.y + 28, { value: data.value, silent: true }); idMap.set(data.oldId, node.id); this.selectedNodes.add(node); data.x += 28; data.y += 28; });
        (this.clipboardConnections || []).forEach(c => this.connections.push({ ...c, fromNode: idMap.get(c.fromNode), toNode: idMap.get(c.toNode) }));
        this.updateSelectionUI(); this.drawLines(); this.calculateGraph(); this.commitHistory();
    }
    deleteSelected() { if (!this.selectedNodes.size) return; const ids = new Set([...this.selectedNodes].map(node => node.id)); ids.forEach(id => { this.nodes.get(id)?.element.remove(); this.nodes.delete(id); }); this.connections = this.connections.filter(c => !ids.has(c.fromNode) && !ids.has(c.toNode)); this.groups.forEach((group, id) => { group.nodeIds = group.nodeIds.filter(nodeId => !ids.has(nodeId)); if (group.nodeIds.length < 2) this.groups.delete(id); }); this.clearSelection(); this.renderGroups(); this.drawLines(); this.calculateGraph(); this.commitHistory(); }
    groupSelected() { if (this.selectedNodes.size < 2) return; const ids = [...this.selectedNodes].map(node => node.id); this.groups.forEach(group => { group.nodeIds = group.nodeIds.filter(id => !ids.includes(id)); }); const id = `group_${Date.now()}`; this.groups.set(id, { id, nodeIds: ids }); this.cleanupGroups(); this.renderGroups(); this.updateSelectionUI(); this.commitHistory(); this.showToast('Nós agrupados. Arraste qualquer selecionado para mover o grupo.'); }
    ungroupSelected() { const ids = new Set([...this.selectedNodes].map(node => node.id)); let removed = 0; this.groups.forEach((group, id) => { if (group.nodeIds.some(nodeId => ids.has(nodeId))) { this.groups.delete(id); removed++; } }); if (removed) { this.renderGroups(); this.updateSelectionUI(); this.commitHistory(); this.showToast('Grupo desfeito.'); } }
    cleanupGroups() { this.groups.forEach((group, id) => { group.nodeIds = [...new Set(group.nodeIds)].filter(nodeId => this.nodes.has(nodeId)); if (group.nodeIds.length < 2) this.groups.delete(id); }); }
    renderGroups() { const layer = document.getElementById('groups-layer'); layer.innerHTML = ''; this.cleanupGroups(); this.groups.forEach((group, index) => { const nodes = group.nodeIds.map(id => this.nodes.get(id)); const left = Math.min(...nodes.map(n => n.x)) - 20, top = Math.min(...nodes.map(n => n.y)) - 35; const right = Math.max(...nodes.map(n => n.x + n.element.offsetWidth)) + 20, bottom = Math.max(...nodes.map(n => n.y + n.element.offsetHeight)) + 20; const box = document.createElement('div'); box.className = 'group-box'; box.dataset.label = `Grupo ${index + 1}`; Object.assign(box.style, { left: `${left}px`, top: `${top}px`, width: `${right-left}px`, height: `${bottom-top}px` }); layer.appendChild(box); }); }
    snapshot() { return { nodes: [...this.nodes.values()].map(node => ({ id: node.id, ...node.serialize() })), connections: this.connections.map(c => ({ ...c })), groups: [...this.groups.values()].map(g => ({ id: g.id, nodeIds: [...g.nodeIds] })) }; }
    commitHistory() { if (this.isRestoring) return; const state = JSON.stringify(this.snapshot()); if (this.history[this.historyIndex] === state) return; this.history = this.history.slice(0, this.historyIndex + 1); this.history.push(state); if (this.history.length > 60) this.history.shift(); this.historyIndex = this.history.length - 1; this.updateHistoryButtons(); }
    restore(state) { this.isRestoring = true; this.nodes.forEach(node => node.element.remove()); this.nodes.clear(); this.connections = []; this.groups.clear(); this.clearSelection(); const data = JSON.parse(state); data.nodes.forEach(node => this.createNode(node.type, node.x, node.y, { id: node.id, value: node.value, silent: true })); this.connections = data.connections; (data.groups || []).forEach(group => this.groups.set(group.id, group)); this.renderGroups(); this.drawLines(); this.calculateGraph(); this.isRestoring = false; this.updateHistoryButtons(); }
    undo() { if (this.historyIndex <= 0) return; this.historyIndex--; this.restore(this.history[this.historyIndex]); }
    redo() { if (this.historyIndex >= this.history.length - 1) return; this.historyIndex++; this.restore(this.history[this.historyIndex]); }
    updateHistoryButtons() { document.getElementById('btn-undo').disabled = this.historyIndex <= 0; document.getElementById('btn-redo').disabled = this.historyIndex >= this.history.length - 1; }
    showToast(message) { const toast = document.getElementById('toast'); toast.textContent = message; toast.classList.add('visible'); clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => toast.classList.remove('visible'), 2400); }
}

window.app = new CanvasEngine();
