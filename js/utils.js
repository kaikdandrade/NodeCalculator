'use strict';

const GRID_SIZE = 24;
const STRAIGHT_SNAP = 5;
const snapToGrid = value => Math.round(value / GRID_SIZE) * GRID_SIZE;

const INPUT_TYPES = new Set(['number', 'inverter', 'pi', 'euler', 'vector']);
const GEOMETRY_TYPES = new Set(['result', 'order', 'area', 'perimeter', 'volume', 'hypotenuse', 'distance2d', 'vectorField']);
// Nós que, ao serem criados, já têm saída ou entrada de vetor
const VECTOR_OUTPUT_TYPES = new Set(['vector', 'vectorOperation']);
const VECTOR_INPUT_TYPES = new Set(['vectorOperation', 'vectorField']);
const VECTOR_COLOR = '#f472b6';

const CATEGORY_LABELS = {
    input: 'Entrada',
    calculation: 'Cálculo',
    geometry: 'Conversores'
};

const CATEGORY_COLORS = {
    input: '#34d399',
    calculation: '#60a5fa',
    geometry: '#38bdf8'
};

const categoryForType = type => {
    if (INPUT_TYPES.has(type)) return 'input';
    if (GEOMETRY_TYPES.has(type)) return 'geometry';
    return 'calculation';
};

const CONSTANT_TYPES = new Set(['inverter', 'pi', 'euler']);
const colorForType = type => (type === 'vector' ? VECTOR_COLOR : CONSTANT_TYPES.has(type) ? '#a855f7' : CATEGORY_COLORS[categoryForType(type)]);

const escapeAttribute = value => String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

// Criar um formatador a cada chamada de toLocaleString custa caro
const WHOLE_FORMAT = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const DECIMAL_FORMAT = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

const fmt = value => {
    if (!Number.isFinite(value)) return '∞';
    if (Math.abs(value) < 1000) return (value < 10 ? DECIMAL_FORMAT : WHOLE_FORMAT).format(value);
    const units = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
    let index = 0;
    while (Math.abs(value) >= 1000 && index < units.length - 1) { value /= 1000; index += 1; }
    return `${DECIMAL_FORMAT.format(value)}${units[index]}`;
};

const DRAG_BTN_CLASS = 'drag-btn group w-full min-w-0 min-h-[38px] py-[5px] pr-2 pl-2 flex items-center gap-2 text-[#e6edf8] bg-[#1a2234] border border-[#2c364d] rounded-md cursor-grab text-left transition-colors hover:bg-[#212b42] hover:border-[color-mix(in_srgb,var(--palette-accent)_60%,#3b4969)] active:cursor-grabbing [&.unaffordable]:opacity-50 [&>span]:grid [&>span]:w-[28px] [&>span]:h-[28px] [&>span]:flex-[0_0_28px] [&>span]:place-items-center [&>span]:text-[var(--palette-accent)] [&>span]:bg-[color-mix(in_srgb,var(--palette-accent)_14%,transparent)] [&>span]:border [&>span]:border-[color-mix(in_srgb,var(--palette-accent)_28%,transparent)] [&>span]:rounded [&>strong]:min-w-0 [&>strong]:overflow-hidden [&>strong]:text-[11px] [&>strong]:font-semibold [&>strong]:leading-[1.2] [&>strong]:text-ellipsis';
const PORT_PREVIEW_CLASS = 'port-preview min-w-[54px] max-w-[130px] py-[4px] px-[6px] overflow-hidden text-[#dce6fa] bg-[#101520] border border-[#2a344a] rounded font-mono text-[11px] font-bold leading-[1.1] text-center text-ellipsis whitespace-nowrap';
const NODE_PORT_BASE_CLASS = 'node-port absolute z-20 top-1/2 w-[12px] h-[12px] -translate-y-1/2 border-[2px] border-[#111622] rounded-full cursor-crosshair transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-1/2 hover:scale-[1.35]';
const NODE_STEPPER_BTN_CLASS = 'w-6 h-6 p-0 text-[#d6dff3] bg-[#1f283b] border border-[#323f5c] rounded cursor-pointer text-[13px] leading-none enabled:hover:border-[var(--node-accent)] enabled:hover:bg-[#29354f] disabled:opacity-35 disabled:cursor-not-allowed';
const NODE_FOOTER_CLASS = 'node-footer mt-1 pt-[7px] px-[10px] pb-2 flex items-center gap-[6px] bg-[#121722] border-t border-[#283248] rounded-b-md';
const NODE_ACTION_BTN_CLASS = 'flex-1 min-w-0 flex flex-col items-center justify-center gap-[1px] py-[5px] px-[6px] rounded border border-[#2c364d] bg-[#1a2234] text-[#e6edf8] cursor-pointer text-[10px] font-semibold leading-[1.2] transition-colors enabled:hover:border-[var(--node-accent)] enabled:hover:bg-[#212b42] disabled:opacity-40 disabled:cursor-not-allowed';

const inputPort = (id, port, label, acceptType = '') => {
    const acceptAttribute = acceptType ? ` data-accept-type="${escapeAttribute(acceptType)}"` : '';
    const portTone = acceptType === 'vector'
        ? 'bg-[#f472b6] shadow-[0_0_0_2px_rgba(244,114,182,0.22)]'
        : acceptType
        ? 'bg-[#a855f7] shadow-[0_0_0_2px_rgba(168,85,247,0.22)]'
        : 'bg-[#34d399] shadow-[0_0_0_2px_rgba(52,211,153,0.12)]';
    return `
        <div class="node-row port-row port-row-in relative min-h-[40px] flex items-center justify-start py-[5px] px-[17px] [&+.port-row]:border-t [&+.port-row]:border-[#252f45]${acceptType ? ' port-row-restricted' : ''}">
            <span class="${NODE_PORT_BASE_CLASS} port-in -left-[6px] ${portTone}" data-node="${id}" data-port="${port}"${acceptAttribute} title="Entrada: ${label}"></span>
            <div class="port-info min-w-0 w-full flex items-center justify-start text-left gap-[7px]">
                <span class="port-label shrink-0 flex items-center gap-1 mr-auto text-[#c8d2e7] text-[11px] font-semibold leading-[1.2]">${label}</span>
                <span class="${PORT_PREVIEW_CLASS} preview-in" id="prev_${port}_${id}">—</span>
            </div>
        </div>`;
};

const outputPort = (id, port, isSpecialCore = false, isVector = false) => {
    const portTone = isVector
        ? 'bg-[#f472b6] shadow-[0_0_0_2px_rgba(244,114,182,0.22)]'
        : isSpecialCore
        ? 'bg-[#a855f7] shadow-[0_0_0_2px_rgba(168,85,247,0.22)]'
        : 'bg-[#ffb25f] shadow-[0_0_0_2px_rgba(255,178,95,0.12)]';
    return `
    <div class="node-row port-row port-row-out relative min-h-[40px] flex items-center justify-end py-[5px] px-[17px] [&+.port-row]:border-t [&+.port-row]:border-[#252f45]">
        <div class="port-info min-w-0 w-full flex items-center justify-end text-right gap-[7px]">
            <span class="${PORT_PREVIEW_CLASS} preview-out" id="prev_${port}_${id}">—</span>
            <span class="port-label min-w-0 flex items-center gap-1 ml-auto text-[#c8d2e7] text-[11px] font-semibold leading-[1.2]">Saída</span>
        </div>
        <span class="${NODE_PORT_BASE_CLASS} port-out -right-[6px] ${portTone}" data-node="${id}" data-port="${port}" title="Saída"></span>
    </div>`;
};

const selectRow = (className, label, value, options) => `
    <div class="node-config-row pt-[7px] px-[13px] pb-[9px] border-b border-[#252f45]">
        <label class="node-select-field w-full flex flex-col gap-[5px]">
            <span class="text-[#7c8ba8] text-[8px] font-mono font-bold tracking-[0.08em] uppercase">${escapeAttribute(label)}</span>
            <span class="select-control relative block">
                <select class="node-select ${className} w-full h-[32px] py-[5px] pr-[28px] pl-[9px] appearance-none text-[#e6edf8] bg-[#101520] border border-[#2c364d] rounded outline-none cursor-pointer text-[11px] font-semibold hover:border-[#415173] focus:border-[var(--node-accent)] [&>option]:text-[#e6edf8] [&>option]:bg-[#151b28]" aria-label="${escapeAttribute(label)}">
                    ${options.map(option => `<option value="${escapeAttribute(option.value)}"${option.value === value ? ' selected' : ''}${option.locked ? ' disabled' : ''}>${escapeAttribute(option.label)}${option.locked ? ' — na Loja' : ''}</option>`).join('')}
                </select>
            </span>
        </label>
    </div>`;
