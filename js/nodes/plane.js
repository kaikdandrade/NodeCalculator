'use strict';

const PLANE_COLOR = '#38bdf8';

// Eixos com a origem no centro e linhas em intervalos redondos (1, 2 ou 5 × 10ⁿ); sx e sy são pixels por unidade
const renderPlaneGrid = (sx, sy) => {
    const stepFor = scale => {
        const least = 9 / scale;
        const power = 10 ** Math.floor(Math.log10(least));
        return [1, 2, 5, 10].map(factor => factor * power).find(step => step >= least * 0.999);
    };
    let grid = '';
    for (let x = stepFor(sx) * sx, step = x; x <= 88; x += step) grid += `M${90 + x},2 V66 M${90 - x},2 V66 `;
    for (let y = stepFor(sy) * sy, step = y; y <= 32; y += step) grid += `M2,${34 + y} H178 M2,${34 - y} H178 `;
    return `<path d="${grid}" fill="none" stroke="#1d2638" stroke-width="0.8"/>
        <path d="M2,34 H178 M174.5,31.5 L178,34 L174.5,36.5 M90,66 V2 M87.5,5.5 L90,2 L92.5,5.5" fill="none" stroke="#647494" stroke-width="1"/>`;
};

const renderPlaneDrawing = (shape, values) => {
    const usable = values.every(Number.isFinite) && (shape === 'point' ? values.some(Boolean) : values[0] !== 0);
    const example = { point: [4, 2], line: [0.6, 1], parabola: [1, -2, -1] }[shape];
    const [a, b, c] = usable ? values : example;
    const curve = d => `<path class="shape-outline" d="${d}" pathLength="1" fill="none" stroke="${PLANE_COLOR}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    // `side` põe o texto à esquerda (−1) ou à direita (1); sem espaço ali, vai acima ou abaixo do ponto
    const dot = (x, y, label, side = 0) => {
        const half = label.length * 2.6;
        const beside = x + side * (7 + half);
        const fits = side && beside - half > 0 && beside + half < 180;
        const below = y < 16 || (y > 34 && y < 52);
        const text = fits ? vectorText(beside, y + 3, label) : vectorText(Math.max(half, Math.min(180 - half, x)), below ? y + 13 : y - 6, label);
        return `<circle class="vector-late-head" cx="${x}" cy="${y}" r="3.2" fill="#f59e0b" stroke="#0e131e"/>${usable ? text : ''}`;
    };

    if (shape === 'point') {
        const scale = Math.min(40 / Math.abs(a), 22 / Math.abs(b));
        const [x, y] = [90 + a * scale, 34 - b * scale];
        const guide = d => `<path class="shape-late" d="${d}" pathLength="1" fill="none" stroke="${PLANE_COLOR}" stroke-width="1.4"/>`;
        return renderPlaneGrid(scale, scale) + guide(`M${x},34 V${y}`) + guide(`M90,${y} H${x}`) + dot(x, y, `(${fmt(a)}; ${fmt(b)})`, a < 0 ? -1 : 1);
    }

    if (shape === 'line') {
        const root = -b / a;
        const height = Math.max(Math.abs(b), Math.abs(root) / 6, b ? 0 : 1);
        const scale = Math.min(60 / Math.abs(root || 1), 20 / height);
        // Percorre a reta em pixels a partir do eixo Y, para o traço ter o mesmo tamanho em qualquer inclinação
        const length = Math.hypot(1, a);
        const [ux, uy, y0] = [110 / length, -110 * a / length, 34 - b * scale];
        return renderPlaneGrid(scale, scale) + curve(`M${90 - ux},${y0 - uy} L${90 + ux},${y0 + uy}`) + dot(90 + root * scale, 34, `x = ${fmt(root + 0)}`);
    }

    const [vx, vy] = [-b / (2 * a), c - b * b / (4 * a)];
    // Com raízes reais, abre o quadro até passar delas
    const spread = Math.max(1.4 * Math.sqrt(Math.max(0, -vy / a)), Math.abs(vx) * 0.6, 1);
    const sx = 80 / (Math.abs(vx) + spread);
    const sy = 28 / Math.max(Math.abs(vy), Math.abs(vy + a * spread ** 2));
    const points = Array.from({ length: 61 }, (_, index) => {
        const offset = (index / 30 - 1) * spread;
        return `${(90 + (vx + offset) * sx).toFixed(1)},${(34 - (vy + a * offset ** 2) * sy).toFixed(1)}`;
    });
    return renderPlaneGrid(sx, sy) + curve(`M${points.join(' L')}`) + dot(90 + vx * sx, 34 - vy * sy, `(${fmt(vx + 0)}; ${fmt(vy + 0)})`);
};

class CartesianNode extends ShapeNode {
    constructor(id, x, y, engine) {
        const input = (port, label) => ({ port, label });
        super(id, 'cartesian', x, y, engine, 'cartesian-select', 'Desenhar', 'point', {
            point: { label: 'Ponto (x; y)', result: 'Posição', inputs: [input('x', 'X'), input('y', 'Y')], calculate: (px, py) => [px, py] },
            line: { label: 'Reta (y = ax + b)', result: 'Raiz', inputs: [input('a', 'a'), input('b', 'b')], calculate: (a, b) => (a ? -b / a + 0 : NaN) },
            parabola: { label: 'Parábola (y = ax² + bx + c)', result: 'Vértice', inputs: [input('a', 'a'), input('b', 'b'), input('c', 'c')], calculate: (a, b, c) => (a ? [-b / (2 * a) + 0, c - b * b / (4 * a) + 0] : NaN) }
        });
    }
    title() { return 'Plano cartesiano'; }
    resultLabel() { return this.currentShape().result; }
    resultText(out) {
        if (this.shape !== 'point') return vectorResultText(this, out);
        const [x, y] = out;
        if (!Number.isFinite(x) || !Number.isFinite(y)) return '—';
        if (!x && !y) return 'Origem';
        if (!x || !y) return x ? 'Eixo X' : 'Eixo Y';
        return `${y > 0 ? (x > 0 ? 1 : 2) : (x < 0 ? 3 : 4)}º quadrante`;
    }
    drawDiagram(values) { return renderPlaneDrawing(this.shape, values); }
}
