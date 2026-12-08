'use strict';

const renderShapeDiagram = (mode, shape) => {
    const isArea = mode === 'area';
    const isPerim = mode === 'perimeter';
    const fill = isArea ? 'rgba(56,189,248,0.22)' : isPerim ? 'rgba(245,158,11,0.06)' : 'rgba(96,165,250,0.18)';
    const stroke = isPerim ? '#f59e0b' : '#38bdf8';
    const sw = isPerim ? '2.4' : '1.8';
    const dash = isPerim ? 'stroke-dasharray="4 2"' : '';

    const drawings = {
        circle: `<circle cx="90" cy="34" r="22" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}/>
                 <line x1="90" y1="34" x2="112" y2="34" stroke="#f59e0b" stroke-width="1.3" stroke-dasharray="2 2"/>
                 <text x="101" y="30" fill="#cbd5f5" font-size="8" font-family="monospace" text-anchor="middle">r</text>`,
        square: `<rect x="68" y="12" width="44" height="44" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}/>
                 <text x="90" y="65" fill="#cbd5f5" font-size="8" font-family="monospace" text-anchor="middle">L</text>`,
        rectangle: `<rect x="52" y="16" width="76" height="36" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}/>
                    <text x="90" y="62" fill="#cbd5f5" font-size="8" font-family="monospace" text-anchor="middle">b</text>
                    <text x="135" y="37" fill="#cbd5f5" font-size="8" font-family="monospace">h</text>`,
        triangle: `<polygon points="90,11 54,56 126,56" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}/>
                   <line x1="90" y1="11" x2="90" y2="56" stroke="#f59e0b" stroke-width="1.1" stroke-dasharray="2 2"/>
                   <text x="95" y="40" fill="#cbd5f5" font-size="8" font-family="monospace">h</text>`,
        trapezoid: `<polygon points="68,14 112,14 130,54 50,54" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}/>
                    <text x="90" y="11" fill="#cbd5f5" font-size="8" font-family="monospace" text-anchor="middle">b</text>
                    <text x="90" y="64" fill="#cbd5f5" font-size="8" font-family="monospace" text-anchor="middle">B</text>`,
        rhombus: `<polygon points="90,10 124,34 90,58 56,34" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}/>
                  <line x1="56" y1="34" x2="124" y2="34" stroke="#f59e0b" stroke-width="1" stroke-dasharray="2 2"/>
                  <line x1="90" y1="10" x2="90" y2="58" stroke="#f59e0b" stroke-width="1" stroke-dasharray="2 2"/>`,
        parallelogram: `<polygon points="66,16 130,16 114,54 50,54" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}/>
                        <text x="84" y="64" fill="#cbd5f5" font-size="8" font-family="monospace" text-anchor="middle">b</text>`,
        ellipse: `<ellipse cx="90" cy="34" rx="36" ry="20" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}/>
                  <line x1="90" y1="34" x2="126" y2="34" stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="2 2"/>
                  <line x1="90" y1="34" x2="90" y2="14" stroke="#34d399" stroke-width="1.2" stroke-dasharray="2 2"/>`,
        regularPolygon: `<polygon points="90,10 113,22 113,46 90,58 67,46 67,22" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}/>`,
        sphere: `<circle cx="90" cy="34" r="22" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
                 <ellipse cx="90" cy="34" rx="22" ry="7" fill="none" stroke="${stroke}" stroke-width="1.1" stroke-dasharray="3 2"/>`,
        cube: `<polygon points="72,22 104,22 104,54 72,54" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
               <polygon points="72,22 84,12 116,12 104,22" fill="rgba(56,189,248,0.28)" stroke="${stroke}" stroke-width="1.5"/>
               <polygon points="104,22 116,12 116,44 104,54" fill="rgba(56,189,248,0.12)" stroke="${stroke}" stroke-width="1.5"/>`,
        cylinder: `<path d="M68,18 L68,50 A22,7 0 0,0 112,50 L112,18" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
                   <ellipse cx="90" cy="18" rx="22" ry="7" fill="rgba(56,189,248,0.28)" stroke="${stroke}" stroke-width="1.6"/>`,
        cone: `<polygon points="90,10 66,52 114,52" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
               <ellipse cx="90" cy="52" rx="24" ry="7" fill="rgba(56,189,248,0.25)" stroke="${stroke}" stroke-width="1.5"/>`,
        trapezoidalPrism: `<polygon points="62,24 96,24 108,52 50,52" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
                           <polygon points="62,24 76,14 110,14 96,24" fill="rgba(56,189,248,0.25)" stroke="${stroke}" stroke-width="1.4"/>
                           <polygon points="96,24 110,14 122,42 108,52" fill="rgba(56,189,248,0.12)" stroke="${stroke}" stroke-width="1.4"/>`
    };

    const label = isArea ? 'ÁREA' : isPerim ? 'PERÍMETRO' : 'VOLUME';
    return `
        <div class="px-2 py-1.5 bg-[#0e131e] border-b border-[#252f45] flex flex-col items-center">
            <svg viewBox="0 0 180 68" class="w-full h-[64px]" aria-hidden="true">
                ${drawings[shape] || drawings.circle}
                <text x="6" y="11" fill="#647494" font-size="7.5" font-family="monospace" font-weight="700">${label}</text>
            </svg>
        </div>`;
};

class ShapeNode extends NodeComponent {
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
            + renderShapeDiagram(this.type, this.shape)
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
        return { out: shape.calculate(...values) };
    }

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

class HypotenuseNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'hypotenuse', x, y, engine); }
    title() { return 'Vetor c²'; }
    renderContent() {
        const diagram = `
            <div class="px-2 py-1.5 bg-[#0e131e] border-b border-[#252f45] flex flex-col items-center">
                <svg viewBox="0 0 180 62" class="w-full h-[58px]" aria-hidden="true">
                    <polygon points="46,52 136,52 46,14" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.8"/>
                    <rect x="46" y="44" width="8" height="8" fill="none" stroke="#f59e0b" stroke-width="1.2"/>
                    <text x="36" y="36" fill="#cbd5f5" font-size="8" font-family="monospace">a</text>
                    <text x="90" y="60" fill="#cbd5f5" font-size="8" font-family="monospace" text-anchor="middle">b</text>
                    <text x="98" y="29" fill="#f59e0b" font-size="8.5" font-family="monospace" font-weight="700">c</text>
                </svg>
            </div>`;
        return diagram
            + inputPort(this.id, 'in1', 'Cateto A')
            + inputPort(this.id, 'in2', 'Cateto B');
    }
    evaluate() {
        return { out: Math.hypot(this.input('in1'), this.input('in2')) };
    }
}

class DistanceNode extends NodeComponent {
    constructor(id, x, y, engine) { super(id, 'distance2d', x, y, engine); }
    title() { return 'Distância entre pontos'; }
    renderContent() {
        const diagram = `
            <div class="px-2 py-1.5 bg-[#0e131e] border-b border-[#252f45] flex flex-col items-center">
                <svg viewBox="0 0 180 62" class="w-full h-[58px]" aria-hidden="true">
                    <line x1="20" y1="50" x2="160" y2="50" stroke="#252f45" stroke-width="1"/>
                    <line x1="28" y1="8" x2="28" y2="56" stroke="#252f45" stroke-width="1"/>
                    <line x1="48" y1="42" x2="136" y2="18" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 2"/>
                    <circle cx="48" cy="42" r="3.5" fill="#34d399"/>
                    <circle cx="136" cy="18" r="3.5" fill="#f59e0b"/>
                    <text x="48" y="56" fill="#9fb0d3" font-size="7.5" font-family="monospace" text-anchor="middle">P₁</text>
                    <text x="136" y="12" fill="#9fb0d3" font-size="7.5" font-family="monospace" text-anchor="middle">P₂</text>
                    <text x="92" y="25" fill="#38bdf8" font-size="8" font-family="monospace" font-weight="700">d</text>
                </svg>
            </div>`;
        return diagram
            + inputPort(this.id, 'x1', 'X₁')
            + inputPort(this.id, 'y1', 'Y₁')
            + inputPort(this.id, 'x2', 'X₂')
            + inputPort(this.id, 'y2', 'Y₂');
    }
    evaluate() {
        return { out: Math.hypot(this.input('x2') - this.input('x1'), this.input('y2') - this.input('y1')) };
    }
}
