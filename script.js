// ==========================================
// ARQUITETURA DE COMPONENTES (CLASSES ES6)
// ==========================================

class NodeComponent {
    constructor(id, type, x, y, engine) {
        this.id = id || `node_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        this.type = type;
        this.x = x;
        this.y = y;
        this.engine = engine;
        this.element = null;
        this.outPorts = [];
    }

    // Método virtual de renderização a ser subscrito
    renderContent() { return ''; }

    // Método virtual de cálculo
    evaluate() { return {}; }

    buildHTML(title, isQuest = false) {
        this.element = document.createElement('div');
        this.element.className = `node ${isQuest ? 'quest-node' : ''}`;
        this.element.id = this.id;
        this.element.style.left = `${this.x}px`;
        this.element.style.top = `${this.y}px`;

        this.element.innerHTML = `
            <div class="node-header">${title}</div>
            <div class="node-content">${this.renderContent()}</div>
        `;

        this.bindEvents();
        return this.element;
    }

    bindEvents() {
        const header = this.element.querySelector('.node-header');
        header.addEventListener('mousedown', (e) => this.engine.startNodeDrag(e, this));

        // Inputs trigger recalculation
        this.element.querySelectorAll('input').forEach(inp => {
            inp.addEventListener('input', () => this.engine.calculateGraph());
        });
    }

    updatePreviews(results) {
        Object.keys(results).forEach(port => {
            const el = this.element.querySelector(`#prev_${port}_${this.id}`);
            if (el) el.textContent = this.formatVal(results[port]);
        });
    }

    formatVal(val) {
        return isNaN(val) || !isFinite(val) ? '-' : (Number.isInteger(val) ? val : parseFloat(val).toFixed(2));
    }

    getInputValue(portName) {
        return this.engine.getInputValue(this.id, portName);
    }
}

// ==== IMPLEMENTAÇÃO DOS NÓS ESPECÍFICOS ====

class NumberNode extends NodeComponent {
    constructor(id, x, y, engine) {
        super(id, 'number', x, y, engine);
        this.outPorts = ['out1'];
    }
    renderContent() {
        return `
            <div class="node-row" id="row_out1_${this.id}">
                <div class="row-center"><input type="number" value="0" id="inp_${this.id}"></div>
                <div class="node-port port-out" data-node="${this.id}" data-port="out1"></div>
                <div class="port-preview preview-out" id="prev_out1_${this.id}">0</div>
            </div>`;
    }
    evaluate() {
        const val = parseFloat(this.element.querySelector(`#inp_${this.id}`).value) || 0;
        const res = { out1: val };
        this.updatePreviews(res);
        return res;
    }
}

class MathNode extends NodeComponent {
    constructor(id, type, x, y, engine) {
        super(id, type, x, y, engine);
        this.outPorts = ['out'];
        this.operations = {
            'add': { title: 'Soma (+)', a: 'A', b: 'B', fn: (a, b) => a + b },
            'multiply': { title: 'Multiplicação (x)', a: 'A', b: 'B', fn: (a, b) => a * b },
            'power': { title: 'Potência (x²)', a: 'Base', b: 'Expoente', fn: (a, b) => Math.pow(a, b) },
            'percentage': { title: 'Porcentagem (%)', a: 'Total', b: '%', fn: (a, b) => a * (b / 100) }
        };
    }
    renderContent() {
        const op = this.operations[this.type];
        return `
            <div class="node-row">
                <div class="node-port port-in" data-node="${this.id}" data-port="in1"></div>
                <div class="port-preview preview-in" id="prev_in1_${this.id}">-</div>
                <div class="row-center">${op.a}</div>
                <div class="node-port port-out" data-node="${this.id}" data-port="out"></div>
                <div class="port-preview preview-out" id="prev_out_${this.id}">-</div>
            </div>
            <div class="node-row">
                <div class="node-port port-in" data-node="${this.id}" data-port="in2"></div>
                <div class="port-preview preview-in" id="prev_in2_${this.id}">-</div>
                <div class="row-center">${op.b}</div>
            </div>`;
    }
    buildHTML() { return super.buildHTML(this.operations[this.type].title); }
    evaluate() {
        const a = this.getInputValue('in1');
        const b = this.getInputValue('in2');
        const res = { out: this.operations[this.type].fn(a, b) };
        this.updatePreviews(res);
        return res;
    }
}

class ResultNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'result', x, y, engine); this.outPorts = ['out1']; }
    renderContent() {
        return `
            <div class="node-row">
                <div class="node-port port-in" data-node="${this.id}" data-port="in1"></div>
                <div class="row-center"><div class="res-display" id="res_${this.id}">0</div></div>
            </div>`;
    }
    buildHTML() { return super.buildHTML('Resultado Final'); }
    evaluate() {
        const val = this.getInputValue('in1');
        this.element.querySelector(`#res_${this.id}`).textContent = this.formatVal(val);
        return { out1: val };
    }
}

// ==========================================
// ENGINE DO CANVAS E GRAFOS
// ==========================================

class CanvasEngine {
    constructor() {
        this.nodes = new Map();
        this.connections = [];
        this.selectedNodes = new Set();

        this.canvas = document.getElementById('canvas');
        this.svg = document.getElementById('connections');
        this.workspace = document.getElementById('workspace');

        this.scale = 1;
        this.pan = { x: -2000, y: -2000 };
        this.isDragging = false;

        this.initEvents();
        this.applyTransform();
    }

    initEvents() {
        // Factory Drag and Drop da Sidebar
        document.querySelectorAll('.drag-btn').forEach(btn => {
            btn.addEventListener('mousedown', (e) => this.startGhostDrag(e, btn.dataset.type));
        });

        // Conexões e Pan
        this.workspace.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('port-out')) this.startConnection(e);
            else if (e.target === this.workspace || e.target === this.canvas) this.startPan(e);
        });

        // Zoom 
        this.workspace.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomAmount = e.deltaY > 0 ? 0.9 : 1.1;
            this.scale = Math.min(Math.max(0.3, this.scale * zoomAmount), 2);
            this.applyTransform();
            this.drawLines();
        });

        // Deletar com teclado
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Delete' || e.key === 'Backspace') this.deleteSelected();
        });

        document.getElementById('btn-delete').addEventListener('click', () => this.deleteSelected());
    }

    applyTransform() {
        this.canvas.style.transform = `translate(${this.pan.x}px, ${this.pan.y}px) scale(${this.scale})`;
    }

    // Instanciador Dinâmico baseado no tipo
    createNode(type, x, y) {
        let node;
        if (type === 'number') node = new NumberNode(null, x, y, this);
        else if (type === 'result') node = new ResultNode(null, x, y, this);
        else node = new MathNode(null, type, x, y, this); // add, multiply, etc

        this.nodes.set(node.id, node);
        this.canvas.appendChild(node.buildHTML());
        return node;
    }

    // ==== LÓGICA DE MOVIMENTAÇÃO (PAN E ARRASTAR NÓS) ====
    startPan(e) {
        const startX = e.clientX, startY = e.clientY;
        const initPanX = this.pan.x, initPanY = this.pan.y;

        const move = (ev) => {
            this.pan.x = initPanX + (ev.clientX - startX);
            this.pan.y = initPanY + (ev.clientY - startY);
            this.applyTransform();
        };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };

        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    startNodeDrag(e, nodeComponent) {
        if (e.target.tagName === 'INPUT' || e.target.classList.contains('node-port')) return;

        this.selectedNodes.clear();
        this.selectedNodes.add(nodeComponent);
        this.updateSelectionUI();

        const rect = nodeComponent.element.getBoundingClientRect();
        const offsetX = (e.clientX - rect.left) / this.scale;
        const offsetY = (e.clientY - rect.top) / this.scale;

        const move = (ev) => {
            const canvasRect = this.canvas.getBoundingClientRect();
            nodeComponent.x = (ev.clientX - canvasRect.left) / this.scale - offsetX;
            nodeComponent.y = (ev.clientY - canvasRect.top) / this.scale - offsetY;
            nodeComponent.element.style.left = `${nodeComponent.x}px`;
            nodeComponent.element.style.top = `${nodeComponent.y}px`;
            this.drawLines();
        };

        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    // ==== LÓGICA DE GHOST DRAG (Criar novos nós) ====
    startGhostDrag(e, type) {
        const ghost = document.createElement('div');
        ghost.className = 'node ghost-mode';
        ghost.style.opacity = '0.5';
        ghost.textContent = 'Solte no Canvas...';
        document.body.appendChild(ghost);

        const move = (ev) => { ghost.style.left = `${ev.clientX}px`; ghost.style.top = `${ev.clientY}px`; };
        const up = (ev) => {
            ghost.remove();
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);

            const rect = this.workspace.getBoundingClientRect();
            if (ev.clientX > rect.left) {
                const cRect = this.canvas.getBoundingClientRect();
                const x = (ev.clientX - cRect.left) / this.scale - 100;
                const y = (ev.clientY - cRect.top) / this.scale - 20;
                this.createNode(type, x, y);
            }
        };

        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    // ==== LÓGICA DE CONEXÃO E DESENHO SVG ====
    startConnection(e) {
        const startPort = e.target;
        const tempLine = document.createElementNS("http://www.w3.org/2000/svg", "path");
        tempLine.classList.add('connection-temp');
        this.svg.appendChild(tempLine);

        const sRect = startPort.getBoundingClientRect(), cRect = this.canvas.getBoundingClientRect();
        const startX = (sRect.left - cRect.left + sRect.width / 2) / this.scale;
        const startY = (sRect.top - cRect.top + sRect.height / 2) / this.scale;

        const move = (ev) => {
            const endX = (ev.clientX - cRect.left) / this.scale;
            const endY = (ev.clientY - cRect.top) / this.scale;
            tempLine.setAttribute('d', `M ${startX} ${startY} C ${startX + 80} ${startY}, ${endX - 80} ${endY}, ${endX} ${endY}`);
        };

        const up = (ev) => {
            tempLine.remove();
            document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);

            if (ev.target.classList.contains('port-in')) {
                const toNode = ev.target.dataset.node, toPort = ev.target.dataset.port;
                const fromNode = startPort.dataset.node, fromPort = startPort.dataset.port;

                // Remove conexão antiga na mesma porta de entrada
                this.connections = this.connections.filter(c => !(c.toNode === toNode && c.toPort === toPort));
                this.connections.push({ fromNode, fromPort, toNode, toPort });

                this.drawLines();
                this.calculateGraph();
            }
        };

        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    drawLines() {
        this.svg.innerHTML = '';
        this.connections.forEach(conn => {
            const fromEl = document.querySelector(`.port-out[data-node="${conn.fromNode}"][data-port="${conn.fromPort}"]`);
            const toEl = document.querySelector(`.port-in[data-node="${conn.toNode}"][data-port="${conn.toPort}"]`);

            if (fromEl && toEl) {
                const fRect = fromEl.getBoundingClientRect(), tRect = toEl.getBoundingClientRect(), cRect = this.canvas.getBoundingClientRect();
                const startX = (fRect.left - cRect.left + fRect.width / 2) / this.scale;
                const startY = (fRect.top - cRect.top + fRect.height / 2) / this.scale;
                const endX = (tRect.left - cRect.left + tRect.width / 2) / this.scale;
                const endY = (tRect.top - cRect.top + tRect.height / 2) / this.scale;

                const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
                path.classList.add('connection');
                path.setAttribute('d', `M ${startX} ${startY} C ${startX + 80} ${startY}, ${endX - 80} ${endY}, ${endX} ${endY}`);
                this.svg.appendChild(path);
            }
        });
    }

    // ==== MOTOR MATEMÁTICO ====
    calculateGraph() {
        // Limpa previews
        document.querySelectorAll('.port-preview').forEach(el => el.textContent = '-');

        // Avalia todos os nós
        this.nodes.forEach(node => node.evaluate());
    }

    getInputValue(nodeId, portName) {
        const conn = this.connections.find(c => c.toNode === nodeId && c.toPort === portName);
        if (!conn) return 0;

        const fromNode = this.nodes.get(conn.fromNode);
        if (!fromNode) return 0;

        const outputs = fromNode.evaluate();
        const val = outputs[conn.fromPort] !== undefined ? outputs[conn.fromPort] : 0;

        const previewEl = document.getElementById(`prev_${portName}_${nodeId}`);
        if (previewEl) previewEl.textContent = fromNode.formatVal(val);

        return val;
    }

    // Utils
    updateSelectionUI() {
        this.nodes.forEach(n => n.element.classList.remove('selected'));
        this.selectedNodes.forEach(n => n.element.classList.add('selected'));
        document.getElementById('selectionStatus').textContent = this.selectedNodes.size > 0 ? `${this.selectedNodes.size} nó(s) selecionado(s)` : 'Nenhum nó ativo';
    }

    deleteSelected() {
        this.selectedNodes.forEach(node => {
            node.element.remove();
            this.nodes.delete(node.id);
            this.connections = this.connections.filter(c => c.fromNode !== node.id && c.toNode !== node.id);
        });
        this.selectedNodes.clear();
        this.updateSelectionUI();
        this.drawLines();
        this.calculateGraph();
    }
}

// Inicializar
const app = new CanvasEngine();