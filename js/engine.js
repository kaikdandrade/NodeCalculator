'use strict';

class CanvasEngine {
    constructor() {
        this.nodes = new Map();
        this.connections = [];
        this.selectedNodes = new Set();
        this.clipboard = null;
        this.history = [];
        this.historyIndex = -1;
        this.evaluationStack = new Set();
        this.evaluated = null;
        this.wires = new Map();

        this.canvas = document.getElementById('canvas');
        this.svg = document.getElementById('connections');
        this.workspace = document.getElementById('workspace');

        this.scale = 1;
        this.pan = { x: -2000, y: -2000 };
        this.toastTimer = null;
        this.isRestoring = false;
        this.pasteOffset = 0;
        this.packets = [];
        this.packetRaf = null;
        this.packetLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.packetLayer.setAttribute('class', 'wire-packets');
        this.svg.appendChild(this.packetLayer);

        // Marca quais nós estão na câmera; a margem prepara o nó um pouco antes de ele aparecer
        this.screenObserver = new IntersectionObserver(entries => {
            const entered = [];
            entries.forEach(entry => {
                const node = this.nodes.get(entry.target.id);
                if (!node) return;
                if (entry.isIntersecting && node.onScreen === false) entered.push(node);
                node.onScreen = entry.isIntersecting;
            });
            if (entered.length) this.nodesEnteredScreen(entered);
        }, { rootMargin: '200px' });

        this.initPalette();
        this.initTabbar();
        this.bindEvents();
        this.applyTransform();
        this.updateSelectionUI();
        this.commitHistory();
    }

    initPalette() {
        const buttons = [...document.querySelectorAll('.component-section .drag-btn')];
        buttons.forEach(button => {
            const type = button.dataset.type;
            button.className = DRAG_BTN_CLASS;
            button.querySelector('span').innerHTML = nodeIcon(type);
            button.style.setProperty('--palette-accent', colorForType(type));

            const wrapper = document.createElement('div');
            wrapper.className = 'node-option relative block';
            button.parentNode.insertBefore(wrapper, button);
            wrapper.appendChild(button);
            button.addEventListener('mousedown', event => this.startGhostDrag(event, type));
        });
    }

    initTabbar() {
        this.activeTab = null;
        this.tabbarPanel = document.getElementById('tabbarPanel');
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
        };

        this.closeTabbar = () => {
            this.activeTab = null;
            this.tabbarPanel.classList.add('hidden');
            tabButtons.forEach(btn => btn.classList.remove('active'));
        };

        tabButtons.forEach(btn => btn.addEventListener('click', () => openTab(btn.dataset.tab)));
        this.workspace.addEventListener('mousedown', event => {
            if (this.activeTab && !event.target.closest('#tabbarDock')) this.closeTabbar();
        });
    }

    bindEvents() {
        document.addEventListener('mousedown', event => {
            if (!event.target.closest?.('input') && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
        }, true);

        this.workspace.addEventListener('mousedown', event => {
            const modifier = event.ctrlKey || event.metaKey;
            const isPort = event.target.classList.contains('node-port');
            if (event.altKey && isPort) {
                this.disconnectPort(event.target);
            } else if (event.altKey && event.target.classList.contains('connection-hit')) {
                this.disconnectConnection(event.target.dataset.connectionId);
            } else if (event.target.classList.contains('connection-waypoint')) {
                modifier ? this.removeWaypoint(event) : this.startWaypointDrag(event);
            } else if (event.target.classList.contains('connection-hit')) {
                if (modifier) this.disconnectConnection(event.target.dataset.connectionId);
            } else if (isPort) {
                this.startConnection(event, modifier);
            } else if (!event.target.closest('.node')) {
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

        window.addEventListener('resize', () => this.drawLines());
        window.addEventListener('keydown', event => this.handleShortcut(event));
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
            inverter: InverterNode,
            pi: PiNode,
            euler: EulerNode,
            operation: OperationNode,
            round: RoundingNode,
            area: AreaNode,
            perimeter: PerimeterNode,
            volume: VolumeNode,
            result: ResultNode,
            order: OrderNode,
            hypotenuse: HypotenuseNode,
            distance2d: DistanceNode,
            vector: VectorNode,
            vectorOperation: VectorOperationNode,
            vectorField: VectorFieldNode
        };
        const unaryTypes = new Set(['absolute', 'sqrt', 'sine', 'cosine', 'tangent']);
        const Klass = constructors[type];
        if (Klass) return new Klass(id, x, y, this);
        if (unaryTypes.has(type)) return new UnaryMathNode(id, type, x, y, this);
        return new MathNode(id, type, x, y, this);
    }

    nodesEnteredScreen(nodes) { nodes.forEach(node => node.onEnterScreen?.()); }

    createNode(type, x, y, options = {}) {
        const node = this.instantiateNode(type, options.id || null, x, y);
        this.nodes.set(node.id, node);
        this.canvas.appendChild(node.buildHTML());
        this.screenObserver.observe(node.element);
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
    }

    applyTransform() {
        this.canvas.style.transform = `translate(${this.pan.x}px, ${this.pan.y}px) scale(${this.scale})`;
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
        // Deslocamentos verticais que deixam reto cada fio entre um nó movido e um parado
        const straightDys = this.connections
            .filter(connection => movingIds.has(connection.fromNode) !== movingIds.has(connection.toNode))
            .flatMap(connection => {
                const points = this.connectionPoints(this.normalizeConnection(connection));
                if (!points) return [];
                if (movingIds.has(connection.toNode)) points.reverse();
                return [points[1].y - points[0].y];
            });
        const start = { x: event.clientX, y: event.clientY };
        let changed = false;
        const move = current => {
            const rawDx = (current.clientX - start.x) / this.scale;
            const rawDy = (current.clientY - start.y) / this.scale;
            const grid = current.ctrlKey || current.metaKey || current.shiftKey;
            // Livre por padrão; só gruda de leve na altura que deixa um fio reto (Alt desliga)
            const straightDy = current.altKey ? undefined : straightDys
                .filter(dy => Math.abs(dy - rawDy) <= STRAIGHT_SNAP)
                .sort((a, b) => Math.abs(a - rawDy) - Math.abs(b - rawDy))[0];
            const dx = grid ? snapToGrid(initial[0].x + rawDx) - initial[0].x : rawDx;
            const dy = grid ? snapToGrid(initial[0].y + rawDy) - initial[0].y : straightDy ?? rawDy;
            changed ||= Math.abs(dx) + Math.abs(dy) > 1;
            initial.forEach(item => {
                item.node.x = item.x + dx;
                item.node.y = item.y + dy;
                item.node.element.style.left = `${item.node.x}px`;
                item.node.element.style.top = `${item.node.y}px`;
            });
            routes.forEach(route => {
                route.connection.waypoints = route.points.map(point => ({
                    x: point.x + dx,
                    y: point.y + dy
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
        previewNode.evaluate();
        ghost.classList.add('ghost-mode');
        document.body.appendChild(ghost);
        this.closeTabbar?.();
        const move = current => {
            ghost.style.left = `${current.clientX}px`;
            ghost.style.top = `${current.clientY}px`;
        };
        move(event);
        const up = current => {
            const previewWidth = ghost.offsetWidth || 216;
            const previewHeight = ghost.offsetHeight || 140;
            ghost.remove();
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
            const rect = this.workspace.getBoundingClientRect();
            if (current.clientX < rect.left || current.clientX > rect.right || current.clientY < rect.top || current.clientY > rect.bottom) return;
            const point = this.clientToCanvas(current.clientX, current.clientY);
            const place = current.ctrlKey || current.metaKey || current.shiftKey ? snapToGrid : value => value;
            const x = place(point.x - previewWidth / 2);
            const y = place(point.y - previewHeight / 2);
            this.createNode(type, x, y, { silent: true });
            this.calculateGraph();
            this.commitHistory();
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

    // Spline no estilo Blueprint: sai e chega na horizontal, com a curva crescendo com a distância.
    splinePath(points) {
        const last = points.length - 1;
        // Num ponto de rota, a curva passa no sentido em que o fio está indo
        const direction = index => (index === 0 || index === last || points[index + 1].x >= points[index - 1].x ? 1 : -1);
        const handleLength = (forwardDx, dy) => (forwardDx >= 0
            ? (Math.min(forwardDx, 1000) + Math.min(dy, 1000)) / 3
            : Math.min(-forwardDx, 200) + Math.min(dy, 200) / 2);

        let path = `M ${points[0].x} ${points[0].y}`;
        for (let i = 0; i < last; i += 1) {
            const a = points[i];
            const b = points[i + 1];
            const dy = Math.abs(b.y - a.y);
            const outX = a.x + direction(i) * handleLength((b.x - a.x) * direction(i), dy);
            const inX = b.x - direction(i + 1) * handleLength((b.x - a.x) * direction(i + 1), dy);
            path += ` C ${outX} ${a.y} ${inX} ${b.y} ${b.x} ${b.y}`;
        }
        return path;
    }

    wireColor(node) {
        if (!node) return '#60a5fa';
        return this.outputType(node) === 'vector' ? VECTOR_COLOR : colorForType(node.type);
    }

    // O que sai do nó, para comparar com o data-accept-type das entradas
    outputType(node) { return node?.outputsVector?.() ? 'vector' : node?.type; }

    findNearestPort(selector, clientX, clientY, ignoredNodeId, radius = 24) {
        let best = null;
        let bestDist = radius;
        this.canvas.querySelectorAll(selector).forEach(port => {
            if (port.dataset.node === ignoredNodeId) return;
            const rect = port.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dist = Math.hypot(clientX - cx, clientY - cy);
            if (dist < bestDist) {
                bestDist = dist;
                best = port;
            }
        });
        return best;
    }

    normalizeConnection(connection) {
        connection.id ||= `connection_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        connection.waypoints = Array.isArray(connection.waypoints) ? connection.waypoints : [];
        return connection;
    }

    findPort(selector, nodeId, port) {
        return this.nodes.get(nodeId)?.element.querySelector(`${selector}[data-port="${port}"]`);
    }

    connectionPoints(connection) {
        const from = this.findPort('.port-out', connection.fromNode, connection.fromPort);
        const to = this.findPort('.port-in', connection.toNode, connection.toPort);
        if (!from || !to) return null;
        return [this.portPoint(from), ...connection.waypoints.map(point => ({ ...point })), this.portPoint(to)];
    }

    // Arrasta um fio a partir de qualquer porta. Com `moveExisting`, solta a ponta do fio já ligado a ela.
    startConnection(event, moveExisting = false) {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const pressed = event.target;
        const pressedIsOutput = pressed.classList.contains('port-out');
        const moved = moveExisting ? this.connections.find(item => (pressedIsOutput
            ? item.fromNode === pressed.dataset.node && item.fromPort === pressed.dataset.port
            : item.toNode === pressed.dataset.node && item.toPort === pressed.dataset.port)) : null;
        if (moveExisting && !moved) return;

        const fixedIsOutput = moved ? !pressedIsOutput : pressedIsOutput;
        const fixed = !moved ? pressed : fixedIsOutput
            ? this.findPort('.port-out', moved.fromNode, moved.fromPort)
            : this.findPort('.port-in', moved.toNode, moved.toPort);
        const targetSelector = fixedIsOutput ? '.port-in' : '.port-out';
        const waypoints = moved?.waypoints || [];
        const linkTo = port => {
            const [from, to] = fixedIsOutput ? [fixed, port] : [port, fixed];
            return { fromNode: from.dataset.node, fromPort: from.dataset.port, toNode: to.dataset.node, toPort: to.dataset.port, waypoints };
        };

        const temp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        temp.classList.add('connection-temp');
        const baseColor = this.wireColor(this.nodes.get(fixed.dataset.node));
        temp.style.setProperty('--wire-color', baseColor);
        this.svg.appendChild(temp);
        const movedWire = moved && document.getElementById(`wire_${moved.id}`);
        if (movedWire) movedWire.style.visibility = 'hidden';

        const start = this.portPoint(fixed);
        let hoveredPort = null;
        const setHover = port => {
            if (port === hoveredPort) return;
            if (hoveredPort) { hoveredPort.style.transform = ''; hoveredPort.style.boxShadow = ''; }
            hoveredPort = port;
            // Vermelho avisa, antes de soltar, que a ligação será recusada
            const color = port && this.connectionError(linkTo(port), moved) ? '#ff5d5d' : baseColor;
            temp.style.setProperty('--wire-color', color);
            if (!port) return;
            port.style.transform = 'translateY(-50%) scale(1.45)';
            port.style.boxShadow = `0 0 0 4px ${color}44`;
        };
        const move = current => {
            setHover(this.findNearestPort(targetSelector, current.clientX, current.clientY, fixed.dataset.node));
            const end = hoveredPort ? this.portPoint(hoveredPort) : this.clientToCanvas(current.clientX, current.clientY);
            temp.setAttribute('d', this.splinePath(fixedIsOutput ? [start, ...waypoints, end] : [end, ...waypoints, start]));
        };
        const up = current => {
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
            const target = current.target.closest?.(targetSelector) || hoveredPort;
            setHover(null);
            if (movedWire) movedWire.style.visibility = '';
            if (target) {
                temp.remove();
                this.connect(linkTo(target), moved);
            } else if (!moved && this.workspace.contains(current.target) && !current.target.closest('.node')) {
                this.openWireMenu(current.clientX, current.clientY, fixed, () => temp.remove());
            } else {
                temp.remove();
            }
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    // Conexões que continuam se `link` for criado: cada porta aceita um único fio
    connectionsBeside(link, replaced = null) {
        return this.connections.filter(item => item !== replaced
            && !(item.toNode === link.toNode && item.toPort === link.toPort)
            && !(item.fromNode === link.fromNode && item.fromPort === link.fromPort));
    }

    connectionError(link, replaced = null) {
        if (link.fromNode === link.toNode) return 'Um nó não pode ser conectado a ele mesmo.';
        const acceptedType = this.findPort('.port-in', link.toNode, link.toPort)?.dataset.acceptType;
        const fromType = this.outputType(this.nodes.get(link.fromNode));
        if (fromType === 'inverter' && acceptedType !== 'inverter') return 'O Inversor só se conecta à entrada de inversão de um Gerador.';
        if (fromType === 'vector' && acceptedType !== 'vector' && this.nodes.get(link.toNode)?.type !== 'result') return 'Vetores só se conectam a entradas de vetor ou ao Resultado.';
        if (acceptedType && fromType !== acceptedType) {
            if (acceptedType === 'vector') return 'Essa entrada aceita apenas vetores. Use o nó Vetor.';
            if (acceptedType === 'inverter') return 'A entrada de inversão aceita apenas o Inversor.';
            const symbol = acceptedType === 'pi' ? 'π' : acceptedType === 'euler' ? 'e' : 'da constante';
            return `A entrada ${symbol} aceita apenas o núcleo ${symbol}.`;
        }
        if (this.wouldCreateCycle(link, this.connectionsBeside(link, replaced))) return 'Essa conexão criaria um ciclo inválido.';
        return null;
    }

    connect(link, replaced = null) {
        const error = this.connectionError(link, replaced);
        if (error) { this.showToast(error); return; }
        this.connections = [...this.connectionsBeside(link, replaced), this.normalizeConnection({ ...link })];
        this.drawLines();
        this.calculateGraph();
        this.commitHistory();
    }

    // Menu aberto ao soltar um fio no vazio: cria o nó escolhido já conectado
    openWireMenu(clientX, clientY, fixed, onClose) {
        const fixedIsOutput = fixed.classList.contains('port-out');
        const fixedIsInverter = this.nodes.get(fixed.dataset.node).type === 'inverter';
        const acceptedType = fixed.dataset.acceptType;
        const fixedIsVector = this.outputType(this.nodes.get(fixed.dataset.node)) === 'vector';
        const fixedTakesAny = this.nodes.get(fixed.dataset.node).type === 'result';
        const isCompatible = type => {
            if (fixedIsInverter) return type === 'number';
            if (fixedIsOutput && fixedIsVector) return VECTOR_INPUT_TYPES.has(type) || type === 'result';
            if (fixedIsOutput) return type === 'vector' || (!INPUT_TYPES.has(type) && !VECTOR_INPUT_TYPES.has(type));
            if (acceptedType === 'vector') return VECTOR_OUTPUT_TYPES.has(type);
            if (!acceptedType && !fixedTakesAny && VECTOR_OUTPUT_TYPES.has(type)) return false;
            return acceptedType ? type === acceptedType : type !== 'inverter' && !GEOMETRY_TYPES.has(type);
        };

        const menu = document.createElement('div');
        menu.className = 'fixed z-[120] w-[240px] p-2 flex flex-col gap-1.5 rounded-md bg-[#151b28] border border-[#2c364d] shadow-[0_14px_32px_rgba(0,0,0,0.55)]';
        menu.setAttribute('role', 'dialog');
        menu.setAttribute('aria-label', 'Criar nó conectado');
        menu.innerHTML = `
            <input type="search" placeholder="Buscar nó..." aria-label="Buscar nó" class="w-full h-7 px-2 rounded bg-[#101520] border border-[#2a344a] text-[11px] text-[#e6edf8] placeholder-[#647494] outline-none focus:border-[#f59e0b]/70">
            <div class="max-h-[240px] overflow-y-auto pr-1 flex flex-col gap-1"></div>`;
        const search = menu.querySelector('input');
        const list = menu.querySelector('div');

        const close = () => {
            document.removeEventListener('mousedown', closeOutside, true);
            menu.remove();
            onClose();
        };
        const closeOutside = event => { if (!menu.contains(event.target)) close(); };

        document.querySelectorAll('.component-section .drag-btn').forEach(button => {
            const { type } = button.dataset;
            if (!isCompatible(type)) return;
            const option = button.cloneNode(true);
            option.classList.remove('hidden');
            option.addEventListener('click', () => {
                close();
                this.createConnectedNode(type, clientX, clientY, fixed);
            });
            list.appendChild(option);
        });

        search.addEventListener('input', () => {
            const query = search.value.trim().toLowerCase();
            [...list.children].forEach(option => option.classList.toggle('hidden', !option.textContent.toLowerCase().includes(query)));
        });
        menu.addEventListener('keydown', event => {
            event.stopPropagation();
            if (event.key === 'Escape') close();
            else if (event.key === 'Enter' && event.target === search) list.querySelector('.drag-btn:not(.hidden)')?.click();
        });

        document.body.appendChild(menu);
        menu.style.left = `${Math.max(8, Math.min(clientX, window.innerWidth - menu.offsetWidth - 8))}px`;
        menu.style.top = `${Math.max(8, Math.min(clientY, window.innerHeight - menu.offsetHeight - 8))}px`;
        document.addEventListener('mousedown', closeOutside, true);
        search.focus();
    }

    createConnectedNode(type, clientX, clientY, fixed) {
        if (!fixed.isConnected) return;
        const drop = this.clientToCanvas(clientX, clientY);
        const node = this.createNode(type, drop.x, drop.y, { silent: true });
        if (!node) return;
        const fixedIsOutput = fixed.classList.contains('port-out');
        const ports = [...node.element.querySelectorAll(fixedIsOutput ? '.port-in' : '.port-out')];
        const fixedType = this.outputType(this.nodes.get(fixed.dataset.node));
        const port = ports.find(item => item.dataset.acceptType === fixedType) || ports.find(item => !item.dataset.acceptType);

        // Põe a porta onde o fio foi solto, alinhada à outra ponta se estiver perto
        const point = this.portPoint(port);
        const fixedY = this.portPoint(fixed).y;
        node.x += drop.x - point.x;
        node.y += (Math.abs(fixedY - drop.y) <= GRID_SIZE / 2 ? fixedY : drop.y) - point.y;
        node.element.style.left = `${node.x}px`;
        node.element.style.top = `${node.y}px`;

        const [from, to] = fixedIsOutput ? [fixed, port] : [port, fixed];
        this.connect({ fromNode: from.dataset.node, fromPort: from.dataset.port, toNode: to.dataset.node, toPort: to.dataset.port });
    }

    wouldCreateCycle(candidate, connections = this.connections) {
        const seen = new Set();
        const visit = nodeId => {
            if (nodeId === candidate.fromNode) return true;
            if (seen.has(nodeId)) return false;
            seen.add(nodeId);
            return connections.filter(item => item.fromNode === nodeId).some(item => visit(item.toNode));
        };
        return visit(candidate.toNode);
    }

    disconnectPort(port) {
        const isOutput = port.classList.contains('port-out');
        const before = this.connections.length;
        this.connections = this.connections.filter(connection => !(
            isOutput
                ? connection.fromNode === port.dataset.node && connection.fromPort === port.dataset.port
                : connection.toNode === port.dataset.node && connection.toPort === port.dataset.port
        ));
        if (this.connections.length !== before) {
            this.drawLines();
            this.calculateGraph();
            this.commitHistory();
            this.showToast('Conexão removida.');
        }
    }

    disconnectConnection(connectionId) {
        const before = this.connections.length;
        this.connections = this.connections.filter(connection => this.normalizeConnection(connection).id !== connectionId);
        if (this.connections.length !== before) {
            this.drawLines();
            this.calculateGraph();
            this.commitHistory();
            this.showToast('Conexão removida.');
        }
    }

    distanceToSegment(point, a, b) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const lengthSquared = dx * dx + dy * dy;
        if (!lengthSquared) return Math.hypot(point.x - a.x, point.y - a.y);
        const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
        return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
    }

    addWaypoint(connectionId, clientX, clientY) {
        const connection = this.connections.find(item => this.normalizeConnection(item).id === connectionId);
        if (!connection) return;
        const point = this.clientToCanvas(clientX, clientY);
        const points = this.connectionPoints(connection);
        if (!points) return;
        let segmentIndex = 0;
        let distance = Infinity;
        for (let index = 0; index < points.length - 1; index += 1) {
            const current = this.distanceToSegment(point, points[index], points[index + 1]);
            if (current < distance) { distance = current; segmentIndex = index; }
        }
        connection.waypoints.splice(segmentIndex, 0, point);
        this.drawLines();
        this.commitHistory();
        this.showToast('Ponto de rota adicionado.');
    }

    startWaypointDrag(event) {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const connection = this.connections.find(item => this.normalizeConnection(item).id === event.target.dataset.connectionId);
        const index = Number(event.target.dataset.index);
        if (!connection || !connection.waypoints[index]) return;
        const initial = { ...connection.waypoints[index] };
        const points = this.connectionPoints(connection) || [];
        const neighborYs = [points[index], points[index + 2]].filter(Boolean).map(point => point.y);
        const start = { x: event.clientX, y: event.clientY };
        let changed = false;
        const move = current => {
            const dx = (current.clientX - start.x) / this.scale;
            const dy = (current.clientY - start.y) / this.scale;
            const grid = current.ctrlKey || current.metaKey || current.shiftKey;
            const straightY = current.altKey ? undefined : neighborYs.find(y => Math.abs(y - initial.y - dy) <= STRAIGHT_SNAP);
            const nextX = grid ? snapToGrid(initial.x + dx) : initial.x + dx;
            const nextY = grid ? snapToGrid(initial.y + dy) : straightY ?? initial.y + dy;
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
        // Lê todas as posições antes de escrever: alternar os dois refaz o layout a cada fio
        const routes = this.connections.map(connection => ({
            connection: this.normalizeConnection(connection),
            points: this.connectionPoints(connection)
        })).filter(route => route.points);
        const unused = new Set(this.wires.keys());
        routes.forEach(({ connection, points }) => {
            unused.delete(connection.id);
            this.updateWire(this.wires.get(connection.id) || this.createWire(connection.id), connection, points);
        });
        unused.forEach(id => {
            this.wires.get(id).group.remove();
            this.wires.delete(id);
        });
    }

    createWire(id) {
        const create = (name, className) => {
            const element = document.createElementNS('http://www.w3.org/2000/svg', name);
            if (className) element.classList.add(className);
            return element;
        };
        const wire = { group: create('g'), hit: create('path', 'connection-hit'), path: create('path', 'connection'), handles: [], create };
        wire.hit.dataset.connectionId = id;
        wire.path.id = `wire_${id}`;
        wire.group.append(wire.hit, wire.path);
        this.svg.insertBefore(wire.group, this.packetLayer);
        this.wires.set(id, wire);
        return wire;
    }

    updateWire(wire, connection, points) {
        const pathData = this.splinePath(points);
        const color = this.wireColor(this.nodes.get(connection.fromNode));
        if (wire.pathData !== pathData) {
            wire.pathData = pathData;
            wire.length = null;
            // A curva nunca sai da caixa formada pelos seus pontos de controle
            const numbers = pathData.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number);
            const xs = numbers.filter((_, index) => index % 2 === 0);
            const ys = numbers.filter((_, index) => index % 2 === 1);
            wire.box = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
            wire.hit.setAttribute('d', pathData);
            wire.path.setAttribute('d', pathData);
        }
        if (wire.color !== color) {
            wire.color = color;
            wire.group.style.setProperty('--wire-color', color);
        }
        while (wire.handles.length > connection.waypoints.length) wire.handles.pop().remove();
        connection.waypoints.forEach((point, index) => {
            let handle = wire.handles[index];
            if (!handle) {
                handle = wire.create('circle', 'connection-waypoint');
                handle.dataset.connectionId = connection.id;
                handle.dataset.index = index;
                handle.setAttribute('r', 5);
                wire.handles.push(handle);
                wire.group.append(handle);
            }
            handle.setAttribute('cx', point.x);
            handle.setAttribute('cy', point.y);
        });
    }

    wireLength(wire) { return wire.length ??= wire.path.getTotalLength(); }

    spawnWirePacket(connectionId, complexity = 1, color = '#60a5fa', speedPxPerSec = 240, onArrive = null) {
        const wire = this.wires.get(connectionId);
        if (!wire) return;

        const speed = Math.max(80, speedPxPerSec);
        if (document.hidden) {
            if (onArrive) {
                const len = this.wireLength(wire) || 120;
                setTimeout(onArrive, Math.max(120, Math.round((len / speed) * 1000)));
            }
            return;
        }

        this.packets.push({
            connectionId,
            el: null,
            complexity,
            color,
            speed,
            distance: 0,
            lastTime: performance.now(),
            onArrive
        });
        if (!this.packetRaf) this.animatePackets();
    }

    createPacketElement({ complexity, color }) {
        const level = Math.max(1, Number(complexity) || 1);
        const radius = Math.min(8.5, 3.6 + Math.log2(level) * 1.15);

        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('class', 'wire-packet');
        g.style.setProperty('--wire-color', color);

        const outer = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        outer.setAttribute('class', 'wire-packet-outer');
        outer.setAttribute('r', radius.toFixed(2));

        const core = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        core.setAttribute('class', 'wire-packet-core');
        core.setAttribute('r', Math.max(1.4, radius * 0.42).toFixed(2));

        g.appendChild(outer);
        g.appendChild(core);

        this.packetLayer.appendChild(g);
        return g;
    }

    animatePackets() {
        const step = now => {
            const next = [];
            const arrived = [];
            const removed = [];
            // Todo pacote viaja e entrega; só ganha desenho se o fio cruza a câmera
            const margin = 20;
            const left = (-this.pan.x - margin) / this.scale;
            const top = (-this.pan.y - margin) / this.scale;
            const right = (window.innerWidth - this.pan.x + margin) / this.scale;
            const bottom = (window.innerHeight - this.pan.y + margin) / this.scale;
            let shown = 0;
            this.packets.forEach(packet => {
                const wire = this.wires.get(packet.connectionId);
                if (!wire) {
                    removed.push(packet);
                    return;
                }
                const dt = Math.min(0.05, Math.max(0, (now - packet.lastTime) / 1000));
                packet.lastTime = now;
                packet.distance += packet.speed * dt;

                if (packet.distance >= this.wireLength(wire)) {
                    removed.push(packet);
                    if (packet.onArrive) arrived.push(packet.onArrive);
                    return;
                }
                const { box } = wire;
                const visible = shown < 120 && box.left < right && box.right > left && box.top < bottom && box.bottom > top;
                if (visible) shown += 1;
                packet.point = visible ? wire.path.getPointAtLength(packet.distance) : null;
                next.push(packet);
            });
            // Escreve só depois de medir todos: getPointAtLength refaz o layout se algo mudou
            removed.forEach(packet => packet.el?.remove());
            next.forEach(packet => {
                if (!packet.point) {
                    packet.el?.remove();
                    packet.el = null;
                    return;
                }
                packet.el ||= this.createPacketElement(packet);
                packet.el.setAttribute('transform', `translate(${packet.point.x}, ${packet.point.y})`);
            });
            this.packets = next;
            this.packetRaf = this.packets.length ? requestAnimationFrame(step) : null;
            arrived.forEach(cb => { try { cb(); } catch { /* ignora nó removido */ } });
        };
        this.packetRaf = requestAnimationFrame(step);
    }

    calculateGraph() {
        this.evaluationStack.clear();
        // Dentro de um cálculo, cada nó é avaliado uma vez só
        this.evaluated = new Map();
        this.nodes.forEach(node => {
            try { this.evaluateNode(node.id); } catch { /* nós incompletos */ }
        });
        this.evaluated = null;
    }

    evaluateNode(nodeId) {
        if (this.evaluated?.has(nodeId)) return this.evaluated.get(nodeId);
        if (this.evaluationStack.has(nodeId)) return {};
        const node = this.nodes.get(nodeId);
        if (!node) return {};
        this.evaluationStack.add(nodeId);
        try {
            const result = node.evaluate();
            this.evaluated?.set(nodeId, result);
            return result;
        }
        finally { this.evaluationStack.delete(nodeId); }
    }

    // Fio ligado à entrada, por um índice refeito quando a lista de conexões muda
    inputConnection(nodeId, port) {
        if (this.indexedList !== this.connections || this.indexedCount !== this.connections.length) {
            this.indexedList = this.connections;
            this.indexedCount = this.connections.length;
            this.inputIndex = new Map(this.connections.map(item => [`${item.toNode}|${item.toPort}`, item]));
        }
        return this.inputIndex.get(`${nodeId}|${port}`);
    }

    getInputValue(nodeId, port) {
        const connection = this.inputConnection(nodeId, port);
        if (!connection) return 0;
        const source = this.nodes.get(connection.fromNode);
        if (!source) return 0;
        return this.evaluateNode(source.id)[connection.fromPort] ?? 0;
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
        this.pasteOffset += GRID_SIZE;
        const offset = this.pasteOffset;
        const idMap = new Map();
        this.clearSelection();
        this.clipboard.nodes.forEach(data => {
            const node = this.createNode(data.type, data.x + offset, data.y + offset, { state: data.state, silent: true });
            if (!node) return;
            idMap.set(data.oldId, node.id);
            this.selectedNodes.add(node);
        });
        this.clipboard.connections.forEach(connection => {
            if (!idMap.has(connection.fromNode) || !idMap.has(connection.toNode)) return;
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

    showToast(message) {
        const toast = document.getElementById('toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('visible');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => toast.classList.remove('visible'), 2500);
    }
}

window.app = new CanvasEngine();
