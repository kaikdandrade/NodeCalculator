'use strict';

// Desenha a figura nas proporções dos valores recebidos (na ordem das entradas do nó).
// Sem valor conectado, usa uma proporção padrão e mostra a letra da medida.
const renderShapeDrawing = (mode, shape, values) => {
    const isPerimeter = mode === 'perimeter';
    const CX = 90;
    const CY = 35;
    const known = values.map(value => Number.isFinite(value) && value > 0);
    const label = (index, letter) => (known[index] ? fmt(values[index]) : letter);
    const fit = (width, height, fallback) => {
        if (!(width > 0 && height > 0 && Number.isFinite(width / height))) return fallback;
        const scale = Math.min(100 / width, 42 / height);
        return [Math.max(10, width * scale), Math.max(8, height * scale)];
    };
    const ellipse = (rx, ry) => `M${CX - rx},${CY} a${rx},${ry} 0 1,1 ${2 * rx},0 a${rx},${ry} 0 1,1 ${-2 * rx},0 Z`;
    const polygon = points => `M${points.map(point => point.join(',')).join(' L')} Z`;
    const line = (x1, y1, x2, y2) => `<line class="shape-measure" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isPerimeter ? '#9fb0d3' : '#f59e0b'}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
    const text = (x, y, content, anchor = 'middle') =>
        `<text class="shape-measure" x="${x}" y="${y}" fill="#cbd5f5" font-size="8" font-family="monospace" text-anchor="${anchor}">${content}</text>`;
    // Medida da base embaixo e da altura à direita
    const sides = (width, height, base, side) => text(CX, CY + height / 2 + 9, base) + text(CX + width / 2 + 4, CY + 3, side, 'start');

    // Encaixa os pontos na área do desenho, mantendo a proporção
    const place = points => {
        const xs = points.map(point => point[0]);
        const ys = points.map(point => point[1]);
        const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
        const [width, height] = [Math.max(...xs) - minX, Math.max(...ys) - minY];
        const [w, h] = fit(width, height, [72, 38]);
        return points.map(([x, y]) => [CX - w / 2 + (x - minX) / width * w, CY - h / 2 + (y - minY) / height * h]);
    };
    // Escreve a medida no meio de uma aresta, à esquerda ou à direita dela
    const edgeText = (p, q, content, side) =>
        text((p[0] + q[0]) / 2 + 5 * side, (p[1] + q[1]) / 2 + 3, content, side < 0 ? 'end' : 'start');
    // Deslocamento e altura do topo de um polígono com esses lados; null se eles não fecham uma figura
    const topOffset = (difference, left, right) => {
        const x = difference ? (difference ** 2 + left ** 2 - right ** 2) / (2 * difference) : 0;
        const height = Math.sqrt(left ** 2 - x ** 2);
        return height > 0 && Number.isFinite(height) && (difference || left === right) ? [x, height] : null;
    };
    // Sólido em perspectiva: frente em trapézio e profundidade para cima e à direita
    const prism = (B, b, h, depth) => {
        const [dx, dy] = [depth * 0.5, -depth * 0.3];
        const front = [[0, 0], [B, 0], [(B + b) / 2, -h], [(B - b) / 2, -h]];
        const [bl, br, tr, tl, brBack, trBack, tlBack] = place([...front, ...front.slice(1).map(([x, y]) => [x + dx, y + dy])]);
        return {
            path: polygon([bl, br, brBack, trBack, tlBack, tl]),
            edges: [`M${tl} L${tr} L${br}`, `M${tr} L${trBack}`],
            bl, br, tl, brBack, trBack, tlBack
        };
    };
    const roundSolid = isCone => {
        const [w, h] = fit(2 * a, b, [44, 34]);
        const [ry, left, right] = [Math.min(6, w * 0.15), CX - w / 2, CX + w / 2];
        const bodyHeight = Math.max(4, h - (isCone ? ry : 2 * ry));
        const bottom = CY + h / 2 - ry;
        const top = bottom - bodyHeight;
        const arc = (y, x1, x2, sweep) => `${x1},${y} A${w / 2},${ry} 0 0,${sweep} ${x2},${y}`;
        const measures = line(CX, bottom, right, bottom) + text(CX, CY + h / 2 + 9, label(0, 'r')) + text(right + 4, CY + 3, label(1, 'h'), 'start');
        return isCone
            ? [`M${CX},${top} L${arc(bottom, right, left, 1)} Z`, line(CX, top, CX, bottom) + measures, [`M${arc(bottom, left, right, 1)}`]]
            : [`M${arc(top, left, right, 1)} L${arc(bottom, right, left, 1)} Z`, measures, [`M${arc(top, left, right, 0)}`]];
    };

    const [a, b, c, d] = values;
    const drawings = {
        circle: () => [ellipse(21, 21), line(CX, CY, CX + 21, CY) + text(CX + 25, CY + 3, label(0, 'r'), 'start')],
        square: () => [polygon([[69, 14], [111, 14], [111, 56], [69, 56]]), text(CX, 65, label(0, 'L'))],
        rectangle: () => {
            const [w, h] = fit(a, b, [76, 36]);
            const [x, y] = [CX - w / 2, CY - h / 2];
            return [polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), sides(w, h, label(0, 'b'), label(1, 'h'))];
        },
        triangle: () => {
            const [w, h] = fit(a, b, [72, 42]);
            const [x, y] = [CX - w / 2, CY - h / 2];
            return [polygon([[CX, y], [x + w, y + h], [x, y + h]]), line(CX, y, CX, y + h) + sides(w, h, label(0, 'b'), label(1, 'h'))];
        },
        trapezoid: () => {
            const [w, h] = fit(Math.max(a, b), c, [80, 38]);
            const [bottom, top] = known[0] && known[1] ? [w * a / Math.max(a, b), w * b / Math.max(a, b)] : [w, w * 0.55];
            const y = CY - h / 2;
            return [polygon([[CX - top / 2, y], [CX + top / 2, y], [CX + bottom / 2, y + h], [CX - bottom / 2, y + h]]),
                text(CX, y - 3, label(1, 'b')) + sides(w, h, label(0, 'B'), label(2, 'h'))];
        },
        rhombus: () => {
            const [w, h] = fit(a, b, [72, 42]);
            const [x, y] = [CX - w / 2, CY - h / 2];
            return [polygon([[CX, y], [x + w, CY], [CX, y + h], [x, CY]]),
                line(x, CY, x + w, CY) + line(CX, y, CX, y + h) + sides(w, h, label(0, 'D'), label(1, 'd'))];
        },
        parallelogram: () => {
            const [w, h] = fit(a, b, [72, 38]);
            const [x, y, skew] = [CX - w / 2, CY - h / 2, 7];
            return [polygon([[x + skew, y], [x + w + skew, y], [x + w - skew, y + h], [x - skew, y + h]]),
                line(x + skew, y, x + skew, y + h) + sides(w + 2 * skew, h, label(0, 'b'), label(1, 'h'))];
        },
        ellipse: () => {
            const [w, h] = fit(a, b, [76, 40]);
            return [ellipse(w / 2, h / 2), line(CX, CY, CX + w / 2, CY) + line(CX, CY, CX, CY - h / 2) + sides(w, h, label(1, 'b'), label(0, 'a'))];
        },
        sphere: () => [ellipse(21, 21), line(CX, CY, CX + 21, CY) + text(CX + 25, CY + 3, label(0, 'r'), 'start'),
            [`M${CX - 21},${CY} a21,6 0 0,0 42,0`]],
        cube: () => {
            const { path, edges, bl, br } = prism(1, 1, 1, 1);
            return [path, text((bl[0] + br[0]) / 2, 65, label(0, 'a')), edges];
        },
        trapezoidalPrism: () => {
            const { path, edges, bl, br, tl, brBack, trBack, tlBack } = prism(...(known.every(Boolean) ? values : [5, 3, 3, 4]));
            return [path, text((bl[0] + br[0]) / 2, bl[1] + 9, label(0, 'B')) + edgeText(bl, tl, label(2, 'h'), -1)
                + edgeText(br, brBack, label(3, 'c'), 1) + text((tlBack[0] + trBack[0]) / 2, tlBack[1] - 3, label(1, 'b')), edges];
        },
        cylinder: () => roundSolid(false),
        cone: () => roundSolid(true),
        rightTriangle: () => {
            const [legA, legB] = known[0] && known[1] ? [a, b] : [3, 5];
            const [corner, right, top] = place([[0, 0], [legB, 0], [0, -legA]]);
            const [x, y] = corner;
            return [polygon([corner, right, top]), `<path class="shape-measure" d="M${x},${y - 6} h6 v6" fill="none" stroke="#9fb0d3" stroke-width="1"/>`
                + edgeText(corner, top, label(0, 'a'), -1) + text((x + right[0]) / 2, y + 9, label(1, 'b'))
                + `<path class="shape-late" d="M${top} L${right}" pathLength="1" fill="none" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/>`
                + text((x + right[0]) / 2 + 4, (y + top[1]) / 2 - 4, known[0] && known[1] ? fmt(Math.hypot(a, b)) : 'c', 'start')];
        }
    };
    // No perímetro, estas figuras recebem os lados em vez de altura e diagonais
    const perimeterDrawings = {
        triangle: () => {
            const [x, height] = topOffset(a, b, c) || [0.5, 0.8];
            const base = topOffset(a, b, c) ? a : 1;
            const [p, q, top] = place([[0, 0], [base, 0], [x, -height]]);
            return [polygon([p, q, top]), text((p[0] + q[0]) / 2, p[1] + 9, label(0, 'A')) + edgeText(p, top, label(1, 'B'), -1) + edgeText(q, top, label(2, 'C'), 1)];
        },
        trapezoid: () => {
            const offset = known[0] && known[1] && topOffset(a - b, c, d);
            const [bottom, top, x, height] = offset ? [a, b, ...offset] : [5, 3, 1, 2.5];
            const [p, q, u, v] = place([[0, 0], [bottom, 0], [x + top, -height], [x, -height]]);
            return [polygon([p, q, u, v]), text((p[0] + q[0]) / 2, p[1] + 9, label(0, 'A')) + text((u[0] + v[0]) / 2, u[1] - 3, label(1, 'B'))
                + edgeText(p, v, label(2, 'C'), -1) + edgeText(q, u, label(3, 'D'), 1)];
        },
        rhombus: () => [polygon([[CX, 14], [CX + 32, CY], [CX, 56], [CX - 32, CY]]), text(CX + 21, 53, label(0, 'L'), 'start')],
        parallelogram: () => {
            const [base, side] = known[0] && known[1] ? [a, b] : [2, 1.2];
            const [p, q, u, v] = place([[0, 0], [base, 0], [base + side * 0.5, -side * 0.87], [side * 0.5, -side * 0.87]]);
            return [polygon([p, q, u, v]), text((p[0] + q[0]) / 2, p[1] + 9, label(0, 'b')) + edgeText(q, u, label(1, 'L'), 1)];
        },
        regularPolygon: () => {
            // Acima de 60 lados o desenho já não se distingue de um círculo
            const count = Number.isInteger(a) && a >= 3 ? Math.min(a, 60) : 6;
            const points = Array.from({ length: count }, (_, index) => {
                const angle = Math.PI / 2 + Math.PI / count + index * 2 * Math.PI / count;
                return [CX + 21 * Math.cos(angle), CY + 21 * Math.sin(angle)];
            });
            return [polygon(points), text(CX, 65, label(1, 'L')) + text(CX, CY + 3, `n=${label(0, '?')}`)];
        }
    };

    const draw = (isPerimeter && perimeterDrawings[shape]) || drawings[shape] || drawings.circle;
    const [path, measures, edges = []] = draw();
    const outline = (d, width) => `<path class="shape-outline" d="${d}" pathLength="1" fill="none" stroke="${isPerimeter ? '#f59e0b' : '#38bdf8'}" stroke-width="${width}" stroke-linejoin="round"/>`;
    return `
        <path class="shape-fill" d="${path}" fill="${isPerimeter ? 'rgba(245,158,11,0.1)' : 'rgba(56,189,248,0.3)'}"/>
        ${outline(path, isPerimeter ? 2.4 : 1.8)}
        ${edges.map(edge => outline(edge, 1.2)).join('')}
        ${measures}`;
};

// Radar: um pulso sai de P₁, alcança P₂ e a distância é traçada. O anel externo passa por P₂.
const renderRadarDrawing = ([x1, y1, x2, y2]) => {
    let [dx, dy] = [x2 - x1, y2 - y1];
    const known = Number.isFinite(dx) && Number.isFinite(dy) && (dx !== 0 || dy !== 0);
    if (!known) [dx, dy] = [88, 24];
    const scale = Math.min(90 / Math.abs(dx), 34 / Math.abs(dy));
    const [w, h] = [dx * scale, dy * scale];
    // No SVG o eixo y cresce para baixo
    const [ax, ay, bx, by] = [90 - w / 2, 35 + h / 2, 90 + w / 2, 35 - h / 2];
    const radius = Math.hypot(w, h);
    const point = (x, y, below, color, content) => `
        <circle class="shape-measure" cx="${x}" cy="${y}" r="3.2" fill="${color}"/>
        <text class="shape-measure" x="${x}" y="${below ? y + 11 : y - 6}" fill="#cbd5f5" font-size="8" font-family="monospace" text-anchor="middle">${content}</text>`;
    const coords = (x, y, name) => (known ? `(${fmt(x)}; ${fmt(y)})` : name);
    return `
        ${[1 / 3, 2 / 3, 1].map(part => `<circle cx="${ax}" cy="${ay}" r="${radius * part}" fill="none" stroke="#2c3a55" stroke-width="1"/>`).join('')}
        <circle class="radar-ping" cx="${ax}" cy="${ay}" r="${radius}" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="1.5"/>
        <path class="shape-measure" d="M${ax},${ay} H${bx} V${by}" fill="none" stroke="#647494" stroke-width="1" stroke-dasharray="2 2"/>
        <path class="shape-late" d="M${ax},${ay} L${bx},${by}" pathLength="1" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        ${point(ax, ay, h >= 0, '#34d399', coords(x1, y1, 'P₁'))}
        ${point(bx, by, h < 0, '#f59e0b', coords(x2, y2, 'P₂'))}`;
};

// Nó com figura animada e faixa de resultado; a subclasse define drawDiagram(values)
class DiagramNode extends NodeComponent {
    renderDiagram() {
        this.drawnKey = null;
        return `
            <div class="shape-diagram ${this.type === 'perimeter' ? 'is-perimeter text-[#f59e0b]' : 'text-[#38bdf8]'} bg-[#0e131e] border-b border-[#252f45]">
                <svg viewBox="0 0 180 68" class="shape-drawing block w-full h-[76px] px-2 py-1.5" aria-hidden="true"></svg>
                <div class="flex items-center justify-between gap-2 py-1.5 px-3 border-t border-[#252f45] bg-[#121722]">
                    <span class="text-[#c8d2e7] text-[11px] font-semibold">Resultado</span>
                    <strong class="shape-total min-w-0 truncate font-mono text-[15px] font-extrabold leading-[1.2] tabular-nums">—</strong>
                </div>
            </div>`;
    }

    // Trocar o conteúdo reinicia as animações definidas no style.css
    playDrawing() {
        // Fora da câmera, deixa para desenhar quando o nó aparecer
        this.drawingPending = this.onScreen === false;
        if (this.drawingPending) return;
        this.playedAt = performance.now();
        this.element.querySelector('.shape-drawing').innerHTML = this.drawing;
        const total = this.element.querySelector('.shape-total');
        total.replaceWith(total.cloneNode(true));
    }

    onEnterScreen() { if (this.drawingPending) this.playDrawing(); }

    // A cada entrega a figura se forma de novo; em ciclos rápidos, deixa terminar a animação em curso
    onDelivery() {
        if (!document.hidden && this.onScreen !== false && performance.now() - this.playedAt >= 950) this.playDrawing();
    }

    resultText(out) { return out > 0 ? (out >= 1e6 ? fmt(out) : this.format(out)) : '—'; }

    // Redesenha só quando algum valor muda
    updateDiagram(values, out) {
        const key = values.join();
        if (key === this.drawnKey) return;
        this.drawnKey = key;
        this.drawing = this.drawDiagram(values);
        const total = this.element.querySelector('.shape-total');
        total.title = Array.isArray(out) || out > 0 ? this.format(out) : '';
        total.textContent = this.resultText(out);
        this.playDrawing();
    }
}

class ShapeNode extends DiagramNode {
    constructor(id, type, x, y, engine, selectClass, selectLabel, defaultShape, shapes) {
        super(id, type, x, y, engine);
        this.selectClass = selectClass;
        this.selectLabel = selectLabel;
        this.defaultShape = defaultShape;
        this.shape = defaultShape;
        this.shapes = shapes;
    }

    shapeOptions() { return Object.entries(this.shapes).map(([value, shape]) => ({ value, label: shape.label })); }
    currentShape() { return this.shapes[this.shape] || this.shapes[this.defaultShape]; }

    renderContent() {
        const shape = this.currentShape();
        const inputs = shape.inputs.map(input => inputPort(this.id, input.port, input.label, input.acceptType)).join('');
        return selectRow(this.selectClass, this.selectLabel, this.shape, this.shapeOptions())
            + this.renderDiagram()
            + inputs;
    }

    bindContentEvents() {
        this.element.querySelector(`.${this.selectClass}`)?.addEventListener('change', event => this.changeShape(event.target.value));
    }

    changeShape(nextShape, silent = false) {
        if (!this.shapes[nextShape] || nextShape === this.shape) return;
        this.shape = nextShape;
        const allowedPorts = new Set(this.currentShape().inputs.map(input => input.port));
        this.engine.connections = this.engine.connections.filter(
            connection => connection.toNode !== this.id || allowedPorts.has(connection.toPort)
        );
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
        this.engine.drawLines();
        this.engine.calculateGraph();
        if (!silent) this.engine.commitHistory();
    }

    evaluate() {
        const shape = this.currentShape();
        const values = shape.inputs.map(input => this.input(input.port));
        const out = shape.calculate(...values);
        this.updateDiagram(values, out);
        return { out };
    }

    drawDiagram(values) { return renderShapeDrawing(this.type, this.shape, values.map(Math.abs)); }

    exportState() { return { shape: this.shape }; }

    importState(state = {}) {
        this.shape = this.shapes[state.shape] ? state.shape : this.defaultShape;
        this.element.querySelector('.node-content').innerHTML = this.renderContent();
        this.bindContentEvents();
    }
}

class AreaNode extends ShapeNode {
    constructor(id, x, y, engine) {
        const piInput = { port: 'pi', label: 'π', acceptType: 'pi' };
        super(id, 'area', x, y, engine, 'area-select', 'Figura', 'circle', {
            circle: { label: 'Círculo', inputs: [{ port: 'radius', label: 'Raio' }, piInput], calculate: (r, pi) => pi * Math.abs(r) ** 2 },
            square: { label: 'Quadrado', inputs: [{ port: 'side', label: 'Lado' }], calculate: s => Math.abs(s) ** 2 },
            rectangle: { label: 'Retângulo', inputs: [{ port: 'width', label: 'Largura' }, { port: 'height', label: 'Altura' }], calculate: (w, h) => Math.abs(w) * Math.abs(h) },
            triangle: { label: 'Triângulo', inputs: [{ port: 'base', label: 'Base' }, { port: 'height', label: 'Altura' }], calculate: (b, h) => Math.abs(b) * Math.abs(h) / 2 },
            trapezoid: { label: 'Trapézio', inputs: [{ port: 'largeBase', label: 'Base maior' }, { port: 'smallBase', label: 'Base menor' }, { port: 'height', label: 'Altura' }], calculate: (B, b, h) => (Math.abs(B) + Math.abs(b)) * Math.abs(h) / 2 },
            rhombus: { label: 'Losango', inputs: [{ port: 'largeDiagonal', label: 'Diagonal maior' }, { port: 'smallDiagonal', label: 'Diagonal menor' }], calculate: (D, d) => Math.abs(D) * Math.abs(d) / 2 },
            parallelogram: { label: 'Paralelogramo', inputs: [{ port: 'base', label: 'Base' }, { port: 'height', label: 'Altura' }], calculate: (b, h) => Math.abs(b) * Math.abs(h) },
            ellipse: { label: 'Elipse', inputs: [{ port: 'majorSemiAxis', label: 'Semieixo maior' }, { port: 'minorSemiAxis', label: 'Semieixo menor' }, piInput], calculate: (a, b, pi) => pi * Math.abs(a) * Math.abs(b) }
        });
    }
    title() { return 'Área'; }
}

class PerimeterNode extends ShapeNode {
    constructor(id, x, y, engine) {
        const piInput = { port: 'pi', label: 'π', acceptType: 'pi' };
        super(id, 'perimeter', x, y, engine, 'perimeter-select', 'Figura', 'circle', {
            circle: { label: 'Círculo', inputs: [{ port: 'radius', label: 'Raio' }, piInput], calculate: (r, pi) => 2 * pi * Math.abs(r) },
            square: { label: 'Quadrado', inputs: [{ port: 'side', label: 'Lado' }], calculate: s => 4 * Math.abs(s) },
            rectangle: { label: 'Retângulo', inputs: [{ port: 'width', label: 'Largura' }, { port: 'height', label: 'Altura' }], calculate: (w, h) => 2 * (Math.abs(w) + Math.abs(h)) },
            triangle: { label: 'Triângulo', inputs: [{ port: 'sideA', label: 'Lado A' }, { port: 'sideB', label: 'Lado B' }, { port: 'sideC', label: 'Lado C' }], calculate: (a, b, c) => Math.abs(a) + Math.abs(b) + Math.abs(c) },
            trapezoid: { label: 'Trapézio', inputs: [{ port: 'sideA', label: 'Lado A' }, { port: 'sideB', label: 'Lado B' }, { port: 'sideC', label: 'Lado C' }, { port: 'sideD', label: 'Lado D' }], calculate: (a, b, c, d) => Math.abs(a) + Math.abs(b) + Math.abs(c) + Math.abs(d) },
            rhombus: { label: 'Losango', inputs: [{ port: 'side', label: 'Lado' }], calculate: s => 4 * Math.abs(s) },
            parallelogram: { label: 'Paralelogramo', inputs: [{ port: 'base', label: 'Base' }, { port: 'side', label: 'Lado' }], calculate: (b, s) => 2 * (Math.abs(b) + Math.abs(s)) },
            regularPolygon: { label: 'Polígono regular', inputs: [{ port: 'sideCount', label: 'Nº de lados' }, { port: 'side', label: 'Medida do lado' }], calculate: (n, s) => Number.isInteger(n) && n >= 3 ? n * Math.abs(s) : NaN }
        });
    }
    title() { return 'Perímetro'; }
}

class VolumeNode extends ShapeNode {
    constructor(id, x, y, engine) {
        const piInput = { port: 'pi', label: 'π', acceptType: 'pi' };
        super(id, 'volume', x, y, engine, 'volume-select', 'Sólido', 'sphere', {
            sphere: { label: 'Esfera', inputs: [{ port: 'radius', label: 'Raio' }, piInput], calculate: (r, pi) => 4 * pi * Math.abs(r) ** 3 / 3 },
            cube: { label: 'Cubo', inputs: [{ port: 'edge', label: 'Aresta' }], calculate: e => Math.abs(e) ** 3 },
            trapezoidalPrism: { label: 'Prisma trapezoidal', inputs: [{ port: 'largeBase', label: 'Base maior' }, { port: 'smallBase', label: 'Base menor' }, { port: 'trapezoidHeight', label: 'Altura do trapézio' }, { port: 'length', label: 'Comprimento' }], calculate: (B, b, h, l) => (Math.abs(B) + Math.abs(b)) * Math.abs(h) * Math.abs(l) / 2 },
            cylinder: { label: 'Cilindro', inputs: [{ port: 'radius', label: 'Raio' }, { port: 'height', label: 'Altura' }, piInput], calculate: (r, h, pi) => pi * Math.abs(r) ** 2 * Math.abs(h) },
            cone: { label: 'Cone', inputs: [{ port: 'radius', label: 'Raio' }, { port: 'height', label: 'Altura' }, piInput], calculate: (r, h, pi) => pi * Math.abs(r) ** 2 * Math.abs(h) / 3 }
        });
    }
    title() { return 'Volume'; }
}

class HypotenuseNode extends DiagramNode {
    constructor(id, x, y, engine) { super(id, 'hypotenuse', x, y, engine); }
    title() { return 'Vetor c²'; }
    renderContent() {
        return this.renderDiagram()
            + inputPort(this.id, 'in1', 'Cateto A')
            + inputPort(this.id, 'in2', 'Cateto B');
    }
    drawDiagram(values) { return renderShapeDrawing(this.type, 'rightTriangle', values.map(Math.abs)); }
    evaluate() {
        const values = [this.input('in1'), this.input('in2')];
        const out = Math.hypot(...values);
        this.updateDiagram(values, out);
        return { out };
    }
}

class DistanceNode extends DiagramNode {
    constructor(id, x, y, engine) { super(id, 'distance2d', x, y, engine); }
    title() { return 'Distância entre pontos'; }
    renderContent() {
        return this.renderDiagram()
            + inputPort(this.id, 'x1', 'X₁')
            + inputPort(this.id, 'y1', 'Y₁')
            + inputPort(this.id, 'x2', 'X₂')
            + inputPort(this.id, 'y2', 'Y₂');
    }
    drawDiagram(values) { return renderRadarDrawing(values); }
    evaluate() {
        const values = ['x1', 'y1', 'x2', 'y2'].map(port => this.input(port));
        const [x1, y1, x2, y2] = values;
        const out = Math.hypot(x2 - x1, y2 - y1);
        this.updateDiagram(values, out);
        return { out };
    }
}
