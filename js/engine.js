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
        this.favoriteTypes = new Set();
        this.paletteMeta = new Map();
        this.boundPaletteButtons = new WeakSet();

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
        try { localStorage.setItem('nodeCalculatorFavorites', JSON.stringify([...this.favoriteTypes])); } catch { /* indisponível */ }
        this.renderFavorites();
    }

    renderFavorites() {
        const section = document.getElementById('favoritesSection');
        const list = document.getElementById('favoritesList');
        if (!section || !list) return;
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
            decimal: DecimalNode,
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
            distance2d: DistanceNode
        };
        const unaryTypes = new Set(['absolute', 'sqrt', 'sine', 'cosine', 'tangent']);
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
            const previewWidth = ghost.offsetWidth || 216;
            const previewHeight = ghost.offsetHeight || 140;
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

    buildRoundedPath(vertices, maxRadius = 10) {
        const clean = [];
        vertices.forEach(pt => {
            const prev = clean[clean.length - 1];
            if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 0.5) clean.push(pt);
        });
        if (clean.length < 2) return '';
        if (clean.length === 2) return `M ${clean[0].x} ${clean[0].y} L ${clean[1].x} ${clean[1].y}`;

        const parts = [`M ${clean[0].x} ${clean[0].y}`];
        for (let i = 1; i < clean.length - 1; i += 1) {
            const prev = clean[i - 1];
            const curr = clean[i];
            const next = clean[i + 1];
            const v1x = prev.x - curr.x;
            const v1y = prev.y - curr.y;
            const v2x = next.x - curr.x;
            const v2y = next.y - curr.y;
            const len1 = Math.hypot(v1x, v1y);
            const len2 = Math.hypot(v2x, v2y);
            const r = Math.min(maxRadius, len1 / 2, len2 / 2);
            if (r < 0.5) {
                parts.push(`L ${curr.x} ${curr.y}`);
                continue;
            }
            const p1x = curr.x + (v1x / len1) * r;
            const p1y = curr.y + (v1y / len1) * r;
            const p2x = curr.x + (v2x / len2) * r;
            const p2y = curr.y + (v2y / len2) * r;
            parts.push(`L ${p1x} ${p1y}`, `Q ${curr.x} ${curr.y} ${p2x} ${p2y}`);
        }
        const last = clean[clean.length - 1];
        parts.push(`L ${last.x} ${last.y}`);
        return parts.join(' ');
    }

    orthogonalVertices(start, end, laneOffset = 0, sourceNode = null, targetNode = null) {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        if (dx >= 0 && Math.abs(dy) < 2) return [start, end];

        const stub = GRID_SIZE;
        const outX = start.x + stub;
        const inX = end.x - stub;

        if (outX <= inX) {
            const rawMid = start.x + dx / 2 + laneOffset;
            const midX = Math.max(outX, Math.min(inX, snapToGrid(rawMid)));
            return [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end];
        }

        // Loop-back ou nós empilhados: contorna para fora das caixas dos nós
        const srcTop = sourceNode ? sourceNode.y - 18 : start.y - 60;
        const srcBottom = sourceNode ? sourceNode.y + (sourceNode.element.offsetHeight || 120) + 18 : start.y + 60;
        const tgtTop = targetNode ? targetNode.y - 18 : end.y - 60;
        const tgtBottom = targetNode ? targetNode.y + (targetNode.element.offsetHeight || 120) + 18 : end.y + 60;

        let routeY;
        if (srcBottom < tgtTop) {
            routeY = snapToGrid((srcBottom + tgtTop) / 2);
        } else if (tgtBottom < srcTop) {
            routeY = snapToGrid((tgtBottom + srcTop) / 2);
        } else {
            const above = snapToGrid(Math.min(srcTop, tgtTop) - 12);
            const below = snapToGrid(Math.max(srcBottom, tgtBottom) + 12);
            routeY = Math.abs(start.y - above) <= Math.abs(start.y - below) ? above : below;
        }
        return [
            start,
            { x: outX, y: start.y },
            { x: outX, y: routeY },
            { x: inX, y: routeY },
            { x: inX, y: end.y },
            end
        ];
    }

    curve(start, end, laneOffset = 0, sourceNode = null, targetNode = null) {
        return this.buildRoundedPath(this.orthogonalVertices(start, end, laneOffset, sourceNode, targetNode), 10);
    }

    routePath(points, laneOffset = 0, sourceNode = null, targetNode = null) {
        if (points.length === 2) {
            return this.curve(points[0], points[1], laneOffset, sourceNode, targetNode);
        }
        const all = [points[0]];
        for (let i = 0; i < points.length - 1; i += 1) {
            const a = points[i];
            const b = points[i + 1];
            const isFirst = i === 0;
            const isLast = i === points.length - 2;
            const seg = this.orthogonalVertices(a, b, isFirst ? laneOffset : 0, isFirst ? sourceNode : null, isLast ? targetNode : null);
            all.push(...seg.slice(1));
        }
        return this.buildRoundedPath(all, 10);
    }

    findNearestInputPort(clientX, clientY, sourceNodeId, radius = 24) {
        let best = null;
        let bestDist = radius;
        this.canvas.querySelectorAll('.port-in').forEach(port => {
            if (port.dataset.node === sourceNodeId) return;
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
        const wireColor = sourceNode
            ? (sourceNode.type === 'pi' || sourceNode.type === 'euler' ? '#a855f7' : CATEGORY_COLORS[sourceNode.category()])
            : '#60a5fa';
        const temp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        temp.classList.add('connection-temp');
        temp.style.setProperty('--wire-color', wireColor);
        this.svg.appendChild(temp);
        const start = this.portPoint(source);
        let hoveredPort = null;
        const clearHover = () => {
            if (!hoveredPort) return;
            hoveredPort.style.transform = '';
            hoveredPort.style.boxShadow = '';
            hoveredPort = null;
        };
        const move = current => {
            const snapped = this.findNearestInputPort(current.clientX, current.clientY, source.dataset.node);
            if (snapped !== hoveredPort) {
                clearHover();
                hoveredPort = snapped;
                if (hoveredPort) {
                    hoveredPort.style.transform = 'translateY(-50%) scale(1.45)';
                    hoveredPort.style.boxShadow = `0 0 0 4px ${wireColor}44`;
                }
            }
            const rect = this.canvas.getBoundingClientRect();
            const end = hoveredPort
                ? this.portPoint(hoveredPort)
                : { x: (current.clientX - rect.left) / this.scale, y: (current.clientY - rect.top) / this.scale };
            const targetNode = hoveredPort ? this.nodes.get(hoveredPort.dataset.node) : null;
            temp.setAttribute('d', this.curve(start, end, 0, sourceNode, targetNode));
        };
        const up = current => {
            const target = current.target.closest?.('.port-in') || hoveredPort;
            clearHover();
            temp.remove();
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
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
            if (acceptedType && this.nodes.get(connection.fromNode)?.type !== acceptedType) {
                const symbol = acceptedType === 'pi' ? 'π' : acceptedType === 'euler' ? 'e' : 'da constante';
                this.showToast(`A entrada ${symbol} aceita apenas o núcleo ${symbol}.`);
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
        const rawPoint = this.clientToCanvas(clientX, clientY);
        const point = { x: snapToGrid(rawPoint.x), y: snapToGrid(rawPoint.y) };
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
        const sourceCounts = new Map();
        this.connections.forEach(rawConnection => {
            const connection = this.normalizeConnection(rawConnection);
            const points = this.connectionPoints(connection);
            if (!points) return;
            const sourceNode = this.nodes.get(connection.fromNode);
            const targetNode = this.nodes.get(connection.toNode);
            const idx = sourceCounts.get(connection.fromNode) || 0;
            sourceCounts.set(connection.fromNode, idx + 1);
            const laneOffset = idx * 12;
            const pathData = this.routePath(points, laneOffset, sourceNode, targetNode);
            const wireColor = sourceNode
                ? (sourceNode.type === 'pi' || sourceNode.type === 'euler' ? '#a855f7' : CATEGORY_COLORS[sourceNode.category()])
                : '#60a5fa';

            const hitArea = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            hitArea.classList.add('connection-hit');
            hitArea.dataset.connectionId = connection.id;
            hitArea.setAttribute('d', pathData);
            this.svg.insertBefore(hitArea, this.packetLayer);

            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.id = `wire_${connection.id}`;
            path.classList.add('connection');
            path.style.setProperty('--wire-color', wireColor);
            path.setAttribute('d', pathData);
            this.svg.insertBefore(path, this.packetLayer);

            connection.waypoints.forEach((point, index) => {
                const handle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                handle.classList.add('connection-waypoint');
                handle.style.setProperty('--wire-color', wireColor);
                handle.dataset.connectionId = connection.id;
                handle.dataset.index = index;
                handle.setAttribute('cx', point.x);
                handle.setAttribute('cy', point.y);
                handle.setAttribute('r', 5);
                this.svg.insertBefore(handle, this.packetLayer);
            });
        });
    }

    spawnWirePacket(connectionId, complexity = 1, color = '#60a5fa', speedPxPerSec = 240, onArrive = null) {
        const wire = document.getElementById(`wire_${connectionId}`);
        if (!wire) return;

        const speed = Math.max(80, speedPxPerSec);
        if (document.hidden || this.packets.length >= 120) {
            if (onArrive) {
                const len = wire.getTotalLength() || 120;
                setTimeout(onArrive, Math.max(120, Math.round((len / speed) * 1000)));
            }
            return;
        }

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

        const startPt = wire.getPointAtLength(0);
        g.setAttribute('transform', `translate(${startPt.x}, ${startPt.y})`);
        this.packetLayer.appendChild(g);

        this.packets.push({
            connectionId,
            el: g,
            speed,
            distance: 0,
            lastTime: performance.now(),
            onArrive
        });
        if (!this.packetRaf) this.animatePackets();
    }

    animatePackets() {
        const step = now => {
            const next = [];
            const arrived = [];
            this.packets.forEach(packet => {
                const wire = document.getElementById(`wire_${packet.connectionId}`);
                if (!wire) {
                    packet.el.remove();
                    return;
                }
                const dt = Math.min(0.05, Math.max(0, (now - packet.lastTime) / 1000));
                packet.lastTime = now;
                packet.distance += packet.speed * dt;

                const totalLen = wire.getTotalLength();
                if (packet.distance >= totalLen) {
                    packet.el.remove();
                    if (packet.onArrive) arrived.push(packet.onArrive);
                    return;
                }
                const pt = wire.getPointAtLength(packet.distance);
                packet.el.setAttribute('transform', `translate(${pt.x}, ${pt.y})`);
                next.push(packet);
            });
            this.packets = next;
            this.packetRaf = this.packets.length ? requestAnimationFrame(step) : null;
            arrived.forEach(cb => { try { cb(); } catch { /* ignora nó removido */ } });
        };
        this.packetRaf = requestAnimationFrame(step);
    }

    calculateGraph() {
        document.querySelectorAll('.port-preview').forEach(element => { element.textContent = '—'; });
        this.evaluationStack.clear();
        this.nodes.forEach(node => {
            try { this.evaluateNode(node.id); } catch { /* nós incompletos */ }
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
        this.pasteOffset += GRID_SIZE;
        const offset = this.pasteOffset;
        const idMap = new Map();
        this.clearSelection();
        this.clipboard.nodes.forEach(data => {
            const node = this.createNode(data.type, snapToGrid(data.x + offset), snapToGrid(data.y + offset), { state: data.state, silent: true });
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
                waypoints: (connection.waypoints || []).map(point => ({ x: snapToGrid(point.x + offset), y: snapToGrid(point.y + offset) }))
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
