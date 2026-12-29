'use strict';

// Nos fios, um vetor é o par [x, y]

const vectorHalo = 'paint-order="stroke" stroke="#0e131e" stroke-width="3" stroke-linejoin="round"';
const vectorText = (x, y, content, color = '#cbd5f5') =>
    `<text class="shape-measure" x="${x}" y="${y}" fill="${color}" font-size="8.5" font-family="monospace" font-weight="700" text-anchor="middle" ${vectorHalo}>${content}</text>`;

// Seta traçada da origem à ponta; `late` a traça depois das outras. Vetor nulo não desenha nada
const vectorArrow = ([x1, y1], [x2, y2], color, late = false, width = 1.8) => {
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length < 0.5) return '';
    const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
    const head = Math.min(6, length * 0.6);
    const [bx, by] = [x2 - ux * head, y2 - uy * head];
    return `<path class="${late ? 'shape-late' : 'shape-outline'}" d="M${x1},${y1} L${bx},${by}" pathLength="1" fill="none" stroke="${color}" stroke-width="${width}"/>
        <path class="${late ? 'vector-late-head' : 'shape-measure'}" d="M${x2},${y2} L${bx - uy * head / 2},${by + ux * head / 2} L${bx + uy * head / 2},${by - ux * head / 2} Z" fill="${color}"/>`;
};

const VECTOR_A = '#34d399';
const VECTOR_B = '#60a5fa';
const VECTOR_RESULT = '#f59e0b';

// Desenha a operação com os vetores recebidos; sem eles (ou com vetor nulo), usa um exemplo
const renderVectorDrawing = (operation, values) => {
    const isUsable = value => [value].flat().every(Number.isFinite) && [value].flat().some(Boolean);
    const [a, b = [0, 0]] = values.every(isUsable) ? values : operation === 'scale' ? [[3, 1.5], 1.8] : [[4, 1], [1.5, 2.5]];
    const origin = [0, 0];
    const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
    const times = (p, k) => [p[0] * k, p[1] * k];
    const segment = (from, to, color, name, late) => ({ from, to, color, name, late });
    // As letras ficam do lado de fora da figura formada por A e B
    const outside = a[0] * b[1] - a[1] * b[0] > 0 ? -1 : 1;
    const drawA = { ...segment(origin, a, VECTOR_A, 'A'), side: outside };
    const drawB = { ...segment(origin, b, VECTOR_B, 'B'), side: -outside };
    const dashed = (from, to) => ({ from, to, dashed: true });

    const scene = {
        add: () => [drawA, { ...segment(a, add(a, b), VECTOR_B, 'B'), side: outside }, segment(origin, add(a, b), VECTOR_RESULT, '', true)],
        subtract: () => [drawA, drawB, segment(b, a, VECTOR_RESULT, '', true)],
        scale: () => [segment(origin, times(a, b), VECTOR_RESULT, '', true), { ...segment(origin, a, VECTOR_A, 'A'), shift: 7 }],
        // Produto escalar: a sombra de A sobre B
        dot: () => {
            const shadow = times(b, (a[0] * b[0] + a[1] * b[1]) / (b[0] ** 2 + b[1] ** 2));
            return [drawB, drawA, dashed(a, shadow), { ...segment(origin, shadow, VECTOR_RESULT, '', true), width: 3 }];
        },
        // Produto vetorial: a área do paralelogramo entre A e B
        cross: () => [{ area: [origin, a, add(a, b), b] }, dashed(a, add(a, b)), dashed(b, add(a, b)), drawA, drawB],
        magnitude: () => [dashed(origin, [a[0], 0]), dashed([a[0], 0], a), segment(origin, a, VECTOR_RESULT, '', true)]
    }[operation]();

    const points = scene.flatMap(item => item.area || [item.from, item.to]);
    const [xs, ys] = [points.map(point => point[0]), points.map(point => point[1])];
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = Math.min(120 / (maxX - minX), 46 / (maxY - minY));
    const place = ([x, y]) => [90 + (x - (minX + maxX) / 2) * scale, 34 - (y - (minY + maxY) / 2) * scale];

    return scene.map(item => {
        if (item.area) return `<path class="shape-fill" d="M${item.area.map(place).join(' L')} Z" fill="rgba(245,158,11,0.3)"/>`;
        let [from, to] = [place(item.from), place(item.to)];
        if (item.dashed) return `<path class="shape-measure" d="M${from} L${to}" fill="none" stroke="#647494" stroke-width="1" stroke-dasharray="2 2"/>`;
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
        const normal = [(to[1] - from[1]) / length, (from[0] - to[0]) / length];
        if (item.shift) [from, to] = [from, to].map(point => add(point, times(normal, item.shift)));
        const middle = add(times(add(from, to), 0.5), times(normal, 7 * (item.side || 1)));
        return vectorArrow(from, to, item.color, item.late, item.width) + (item.name ? vectorText(middle[0], middle[1] + 3, item.name, item.color) : '');
    }).join('');
};

// `+ 0` transforma −0 em 0
const vectorResultText = (node, value) => {
    if (Array.isArray(value)) return `(${value.map(item => fmt(item + 0)).join('; ')})`;
    return Math.abs(value) >= 1e6 ? fmt(value) : node.format(value);
};

class VectorNode extends DiagramNode {
    constructor(id, x, y, engine) { super(id, 'vector', x, y, engine); }
    title() { return 'Vetor'; }
    outputsVector() { return true; }
    inputPorts() { return ['x', 'y']; }
    renderContent() {
        return this.renderDiagram()
            + inputPort(this.id, 'x', 'X')
            + inputPort(this.id, 'y', 'Y')
            + outputPort(this.id, 'out', false, true);
    }
    resultText(out) { return vectorResultText(this, out); }
    drawDiagram(values) { return renderVectorDrawing('magnitude', [values]); }
    evaluate() {
        const out = [this.input('x'), this.input('y')];
        this.updateDiagram(out, out);
        return { out };
    }
}

class VectorOperationNode extends ShapeNode {
    constructor(id, x, y, engine) {
        const a = { port: 'a', label: 'Vetor A', acceptType: 'vector' };
        const b = { port: 'b', label: 'Vetor B', acceptType: 'vector' };
        super(id, 'vectorOperation', x, y, engine, 'vector-operation-select', 'Operação', 'add', {
            add: { label: 'Soma (A + B)', vector: true, inputs: [a, b], calculate: (p, q) => [p[0] + q[0], p[1] + q[1]] },
            subtract: { label: 'Subtração (A − B)', vector: true, inputs: [a, b], calculate: (p, q) => [p[0] - q[0], p[1] - q[1]] },
            scale: { label: 'Multiplicar por número (k·A)', vector: true, inputs: [a, { port: 'scalar', label: 'Número k' }], calculate: (p, k) => [p[0] * k, p[1] * k] },
            dot: { label: 'Produto escalar (A · B)', inputs: [a, b], calculate: (p, q) => p[0] * q[0] + p[1] * q[1] },
            cross: { label: 'Produto vetorial (A × B)', inputs: [a, b], calculate: (p, q) => p[0] * q[1] - p[1] * q[0] },
            magnitude: { label: 'Módulo |A|', inputs: [a], calculate: p => Math.hypot(...p) }
        });
    }
    title() { return 'Operação de vetores'; }
    outputsVector() { return Boolean(this.currentShape().vector); }
    inputPorts() { return this.currentShape().inputs.map(input => input.port); }
    input(port) {
        const value = super.input(port);
        return port === 'scalar' || Array.isArray(value) ? value : [0, 0];
    }
    renderContent() { return super.renderContent() + outputPort(this.id, 'out', false, this.outputsVector()); }
    resultText(out) { return vectorResultText(this, out); }
    drawDiagram(values) { return renderVectorDrawing(this.shape, values); }

    // Ao trocar entre saída vetor e saída número, o fio de saída só continua se o destino aceitar os dois
    changeShape(nextShape, silent = false) {
        const next = this.shapes[nextShape];
        if (next && Boolean(next.vector) !== this.outputsVector()) {
            this.engine.connections = this.engine.connections.filter(
                connection => connection.fromNode !== this.id || this.engine.nodes.get(connection.toNode)?.type === 'result'
            );
        }
        super.changeShape(nextShape, silent);
    }
}

// Campo com o ponto P: setas surgem do centro para fora e a trajetória de P é traçada
const renderFieldDrawing = (field, point) => {
    const known = point.every(Number.isFinite) && point.some(Boolean);
    const [px, py] = known ? point : [2, 1];
    // P fica a 24px do centro: uma volta inteira da rotação cabe no quadro
    const scale = 24 / Math.hypot(px, py);
    const start = [px * scale, py * scale];
    // Os campos são lineares, então a direção pode ser calculada direto em pixels
    const direction = position => {
        const [u, v] = field(...position);
        const length = Math.hypot(u, v) || 1;
        return [u / length, v / length];
    };
    const screen = ([x, y]) => `${(90 + x).toFixed(1)},${(34 - y).toFixed(1)}`;

    let arrows = '';
    for (let x = -80; x <= 80; x += 16) {
        for (let y = -24; y <= 24; y += 16) {
            const [u, v] = direction([x, y]);
            const strength = Math.min(1, Math.hypot(x, y) / 80);
            const half = 3 + 2.5 * strength;
            const tip = [x + u * half, y + v * half];
            const wing = side => screen([tip[0] - u * 3 - v * 2 * side, tip[1] - v * 3 + u * 2 * side]);
            arrows += `<path class="field-arrow" style="animation-delay:${(strength * 0.4).toFixed(2)}s" d="M${screen([x - u * half, y - v * half])} L${screen(tip)} M${wing(1)} L${screen(tip)} L${wing(-1)}" fill="none" stroke="#38bdf8" stroke-opacity="${(0.35 + 0.5 * strength).toFixed(2)}" stroke-width="1.1"/>`;
        }
    }

    // Passo pelo ponto médio: na rotação, o passo simples sairia do círculo
    const path = [start];
    for (let i = 0; i < 76; i += 1) {
        const [x, y] = path[path.length - 1];
        const [u, v] = direction([x, y]);
        const [mu, mv] = direction([x + u, y + v]);
        const next = [x + mu * 2, y + mv * 2];
        if (Math.abs(next[0]) > 84 || Math.abs(next[1]) > 31) break;
        path.push(next);
    }
    const [sx, sy] = [90 + start[0], 34 - start[1]];
    return `${arrows}
        <path class="shape-late" d="M${path.map(screen).join(' L')}" pathLength="1" fill="none" stroke="${VECTOR_RESULT}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle class="shape-measure" cx="${sx}" cy="${sy}" r="3.2" fill="#f472b6" stroke="#0e131e"/>
        ${vectorText(sx, start[1] >= 0 ? sy + 12 : sy - 6, 'P')}`;
};

class VectorFieldNode extends ShapeNode {
    constructor(id, x, y, engine) {
        const inputs = [{ port: 'point', label: 'Ponto P', acceptType: 'vector' }];
        super(id, 'vectorField', x, y, engine, 'vector-field-select', 'Campo', 'rotation', {
            rotation: { label: 'Rotação (−y; x)', inputs, calculate: ([x, y]) => [-y, x] },
            radial: { label: 'Radial (x; y)', inputs, calculate: ([x, y]) => [x, y] },
            saddle: { label: 'Sela (x; −y)', inputs, calculate: ([x, y]) => [x, -y] },
            spiral: { label: 'Espiral (x − y; x + y)', inputs, calculate: ([x, y]) => [x - y, x + y] }
        });
    }
    title() { return 'Campo vetorial'; }
    input(port) {
        const value = super.input(port);
        return Array.isArray(value) ? value : [0, 0];
    }
    resultText(out) { return vectorResultText(this, out); }
    drawDiagram([point]) { return renderFieldDrawing((x, y) => this.currentShape().calculate([x, y]), point); }
}
