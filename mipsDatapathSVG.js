/**
 * Generador y Visualizador del Diagrama de la Ruta de Datos (SVG Interactivo)
 * Renderiza el esquema de 5 etapas con buffers, componentes, cables y valores en tiempo real.
 */

class MIPSDatapathSVG {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.svgNS = "http://www.w3.org/2000/svg";
    }

    render(simulator) {
        if (!this.container) return;
        const s = simulator.activeSignals || {};
        const p = simulator.activePaths || [];
        const if_id = simulator.IF_ID || {};
        const id_ex = simulator.ID_EX || {};
        const ex_mem = simulator.EX_MEM || {};
        const mem_wb = simulator.MEM_WB || {};

        const toHex = (num, pads = 8) => '0x' + (num >>> 0).toString(16).toUpperCase().padStart(pads, '0');
        const toDec = (num) => (num !== undefined ? num.toString() : '0');

        // Valores de señales para visualización
        const valPC = toHex(s.PC_IF || 0, 4);
        const valPC4 = toHex(s.PC_mas4_IF || 4, 4);
        const valInst = toHex(s.instruccion_IF || 0, 8);
        const valDR1 = toDec(s.DR1_ID || 0);
        const valDR2 = toDec(s.DR2_ID || 0);
        const valExt = toDec(s.Ext_ID || 0);
        const valALUA = toDec(s.A_ALU || 0);
        const valALUB = toDec(s.B_ALU || 0);
        const valALURes = toDec(s.Resultado_EX || 0);
        const valZero = (s.zero_EX || 0).toString();
        const valDataOut = toDec(s.ALU_result_MEM !== undefined ? simulator.dataMemory[(s.ALU_result_MEM & 0x3F)] : 0);
        const valDW = toDec(s.DW || 0);
        const valPCSrc = (s.PCSrc_MEM || 0).toString();
        const valJump = (s.jump_ID || 0).toString();

        const svg = `
<svg viewBox="0 0 1200 660" width="100%" height="100%" class="datapath-svg" xmlns="${this.svgNS}">
    <defs>
        <!-- Gradientes para etapas -->
        <linearGradient id="grad-if" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0284c7" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="#0284c7" stop-opacity="0.02"/>
        </linearGradient>
        <linearGradient id="grad-id" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0.02"/>
        </linearGradient>
        <linearGradient id="grad-ex" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.02"/>
        </linearGradient>
        <linearGradient id="grad-mem" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ef4444" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="#ef4444" stop-opacity="0.02"/>
        </linearGradient>
        <linearGradient id="grad-wb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10b981" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="#10b981" stop-opacity="0.02"/>
        </linearGradient>

        <!-- Gradiente para Buffers -->
        <linearGradient id="grad-buffer" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="50%" stop-color="#475569"/>
            <stop offset="100%" stop-color="#334155"/>
        </linearGradient>

        <!-- Marcador de flecha -->
        <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="#64748b" />
        </marker>
        <marker id="arrow-active" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="arrow-branch" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="#f43f5e" />
        </marker>
    </defs>

    <!-- Fondos de las 5 Etapas -->
    <rect x="10" y="30" width="220" height="610" rx="10" fill="url(#grad-if)" stroke="#0284c7" stroke-width="1" stroke-dasharray="4"/>
    <rect x="250" y="30" width="220" height="610" rx="10" fill="url(#grad-id)" stroke="#8b5cf6" stroke-width="1" stroke-dasharray="4"/>
    <rect x="490" y="30" width="220" height="610" rx="10" fill="url(#grad-ex)" stroke="#f59e0b" stroke-width="1" stroke-dasharray="4"/>
    <rect x="730" y="30" width="220" height="610" rx="10" fill="url(#grad-mem)" stroke="#ef4444" stroke-width="1" stroke-dasharray="4"/>
    <rect x="970" y="30" width="215" height="610" rx="10" fill="url(#grad-wb)" stroke="#10b981" stroke-width="1" stroke-dasharray="4"/>

    <!-- Cabeceras de Etapas -->
    <text x="120" y="20" class="stage-header stage-if" text-anchor="middle">IF • Búsqueda</text>
    <text x="360" y="20" class="stage-header stage-id" text-anchor="middle">ID • Decodificación</text>
    <text x="600" y="20" class="stage-header stage-ex" text-anchor="middle">EX • Ejecución</text>
    <text x="840" y="20" class="stage-header stage-mem" text-anchor="middle">MEM • Memoria</text>
    <text x="1075" y="20" class="stage-header stage-wb" text-anchor="middle">WB • Escritura</text>

    <!-- ======================================================== -->
    <!-- COMPONENTES DE ETAPA IF                                  -->
    <!-- ======================================================== -->
    <!-- PC Mux4 (Branch Mux) -->
    <path d="M 25 150 L 35 160 L 35 200 L 25 210 Z" class="svg-mux" />
    <text x="30" y="185" class="mux-label" text-anchor="middle">M4</text>
    <text x="30" y="145" class="val-badge ${s.PCSrc_MEM ? 'val-active' : ''}">${valPCSrc}</text>

    <!-- PC Mux5 (Jump Mux) -->
    <path d="M 50 160 L 60 170 L 60 200 L 50 210 Z" class="svg-mux" />
    <text x="55" y="190" class="mux-label" text-anchor="middle">M5</text>

    <!-- Registro PC -->
    <rect x="75" y="160" width="40" height="60" rx="5" class="svg-box pc-box" />
    <text x="95" y="185" class="component-title" text-anchor="middle">PC</text>
    <text x="95" y="205" class="component-sub" text-anchor="middle">${valPC}</text>

    <!-- Sumador PC + 4 -->
    <polygon points="110,70 145,85 145,115 110,130 110,105 115,100 110,95" class="svg-alu" />
    <text x="128" y="103" class="alu-text" text-anchor="middle">+4</text>

    <!-- Memoria de Instrucciones (ROM) -->
    <rect x="145" y="150" width="75" height="100" rx="6" class="svg-box rom-box" />
    <text x="182" y="180" class="component-title" text-anchor="middle">Memoria</text>
    <text x="182" y="195" class="component-title" text-anchor="middle">Instrucc.</text>
    <text x="182" y="235" class="component-sub" text-anchor="middle">${valInst}</text>

    <!-- Cables IF -->
    <!-- PC out -> Sumador +4 y ROM -->
    <line x1="115" y1="190" x2="145" y2="190" class="wire wire-active" marker-end="url(#arrow-active)" />
    <path d="M 125 190 L 125 125 L 110 120" class="wire wire-active" fill="none" />
    <!-- Sumador +4 out -> IF/ID y Mux5 -->
    <line x1="145" y1="100" x2="230" y2="100" class="wire wire-active" marker-end="url(#arrow-active)" />
    <text x="188" y="92" class="val-badge val-active" text-anchor="middle">${valPC4}</text>
    <path d="M 160 100 L 160 60 L 40 60 L 40 165 L 50 165" class="wire" fill="none" />
    <!-- ROM out -> IF/ID -->
    <line x1="220" y1="200" x2="230" y2="200" class="wire wire-active" marker-end="url(#arrow-active)" />

    <!-- ======================================================== -->
    <!-- BUFFER 1: IF/ID                                          -->
    <!-- ======================================================== -->
    <rect x="230" y="45" width="20" height="580" rx="4" class="pipeline-buffer" />
    <text x="240" y="340" class="buffer-text" text-anchor="middle" transform="rotate(-90 240 340)">IF / ID</text>

    <!-- ======================================================== -->
    <!-- COMPONENTES DE ETAPA ID                                  -->
    <!-- ======================================================== -->
    <!-- Unidad de Control -->
    <ellipse cx="320" cy="90" rx="45" ry="30" class="svg-box ctrl-box" />
    <text x="320" y="88" class="component-title" text-anchor="middle">Unidad de</text>
    <text x="320" y="102" class="component-title" text-anchor="middle">Control</text>

    <!-- Banco de Registros -->
    <rect x="340" y="170" width="95" height="130" rx="6" class="svg-box reg-box" />
    <text x="387" y="195" class="component-title" text-anchor="middle">Banco de</text>
    <text x="387" y="210" class="component-title" text-anchor="middle">Registros</text>
    <text x="350" y="235" class="pin-text">AR1</text>
    <text x="350" y="260" class="pin-text">AR2</text>
    <text x="420" y="235" class="pin-text" text-anchor="end">DR1: ${valDR1}</text>
    <text x="420" y="260" class="pin-text" text-anchor="end">DR2: ${valDR2}</text>
    <text x="350" y="285" class="pin-text">AW: ${mem_wb.AW || 0}</text>

    <!-- Extensión de Signo -->
    <rect x="345" y="340" width="70" height="40" rx="6" class="svg-box signext-box" />
    <text x="380" y="360" class="component-title" text-anchor="middle">SignExt</text>
    <text x="380" y="373" class="component-sub" text-anchor="middle">16→32: ${valExt}</text>

    <!-- Jump Shift Unit -->
    <rect x="290" y="440" width="60" height="30" rx="4" class="svg-box" />
    <text x="320" y="460" class="component-sub" text-anchor="middle">&lt;&lt; 2 Jump</text>

    <!-- Cables ID -->
    <!-- IF/ID out -> Control Unit (Op) -->
    <path d="M 250 180 L 280 180 L 280 90 L 275 90" class="wire wire-active" fill="none" />
    <!-- IF/ID out -> Registros (rs, rt) -->
    <line x1="250" y1="230" x2="340" y2="230" class="wire wire-active" marker-end="url(#arrow-active)" />
    <line x1="250" y1="255" x2="340" y2="255" class="wire wire-active" marker-end="url(#arrow-active)" />
    <!-- IF/ID out -> SignExt -->
    <path d="M 250 280 L 300 280 L 300 360 L 345 360" class="wire wire-active" fill="none" marker-end="url(#arrow-active)" />
    <!-- Jump Wire back to Mux5 -->
    <path d="M 320 60 L 320 40 L 70 40 L 55 40 L 55 160" class="wire ${s.jump_ID ? 'wire-branch' : ''}" fill="none" />

    <!-- Cables de Salida ID hacia ID/EX -->
    <line x1="435" y1="235" x2="470" y2="235" class="wire wire-active" marker-end="url(#arrow-active)" />
    <line x1="435" y1="260" x2="470" y2="260" class="wire wire-active" marker-end="url(#arrow-active)" />
    <line x1="415" y1="360" x2="470" y2="360" class="wire wire-active" marker-end="url(#arrow-active)" />

    <!-- ======================================================== -->
    <!-- BUFFER 2: ID/EX                                          -->
    <!-- ======================================================== -->
    <rect x="470" y="45" width="20" height="580" rx="4" class="pipeline-buffer" />
    <text x="480" y="340" class="buffer-text" text-anchor="middle" transform="rotate(-90 480 340)">ID / EX</text>

    <!-- ======================================================== -->
    <!-- COMPONENTES DE ETAPA EX                                  -->
    <!-- ======================================================== -->
    <!-- Sumador Branch (PC+4 + Ext<<2) -->
    <polygon points="560,70 595,85 595,115 560,130 560,105 565,100 560,95" class="svg-alu" />
    <text x="578" y="103" class="alu-text" text-anchor="middle">Branch</text>

    <!-- Mux ALUSrc -->
    <path d="M 545 250 L 555 260 L 555 290 L 545 300 Z" class="svg-mux" />
    <text x="550" y="280" class="mux-label" text-anchor="middle">M3</text>

    <!-- ALU Principal -->
    <polygon points="590,210 635,235 635,305 590,330 590,285 598,270 590,255" class="svg-alu" />
    <text x="612" y="274" class="alu-text" text-anchor="middle">ALU</text>
    <text x="612" y="290" class="component-sub" text-anchor="middle">ctl:${s.ALUctl_EX || 0}</text>

    <!-- ALU Control -->
    <rect x="580" y="355" width="65" height="35" rx="5" class="svg-box" />
    <text x="612" y="375" class="component-sub" text-anchor="middle">ALU Control</text>

    <!-- Mux RegDst (rt vs rd) -->
    <path d="M 535 450 L 545 460 L 545 490 L 535 500 Z" class="svg-mux" />
    <text x="540" y="480" class="mux-label" text-anchor="middle">M2</text>
    <text x="540" y="440" class="component-sub" text-anchor="middle">AW:${id_ex.EX?.RegDst ? id_ex.rd : id_ex.rt}</text>

    <!-- Cables EX -->
    <!-- A_ALU -->
    <line x1="490" y1="235" x2="590" y2="235" class="wire wire-active" marker-end="url(#arrow-active)" />
    <text x="540" y="227" class="val-badge val-active" text-anchor="middle">A: ${valALUA}</text>
    <!-- B_ALU a través de Mux ALUSrc -->
    <line x1="490" y1="260" x2="545" y2="265" class="wire wire-active" />
    <path d="M 490 360 L 525 360 L 525 285 L 545 285" class="wire wire-active" fill="none" />
    <line x1="555" y1="275" x2="595" y2="275" class="wire wire-active" marker-end="url(#arrow-active)" />
    <text x="575" y="315" class="val-badge val-active" text-anchor="middle">B: ${valALUB}</text>
    <!-- ALU out -> EX/MEM -->
    <line x1="635" y1="270" x2="710" y2="270" class="wire wire-active" marker-end="url(#arrow-active)" />
    <text x="672" y="263" class="val-badge val-active" text-anchor="middle">Res: ${valALURes}</text>
    <path d="M 635 240 L 710 240" class="wire ${s.zero_EX ? 'wire-branch' : ''}" marker-end="url(#arrow)" />
    <text x="660" y="235" class="pin-text">Zero: ${valZero}</text>
    <!-- Branch Adder out -> EX/MEM -->
    <line x1="595" y1="100" x2="710" y2="100" class="wire wire-active" marker-end="url(#arrow-active)" />
    <!-- Mux RegDst out -> EX/MEM -->
    <line x1="545" y1="475" x2="710" y2="475" class="wire wire-active" marker-end="url(#arrow-active)" />

    <!-- ======================================================== -->
    <!-- BUFFER 3: EX/MEM                                         -->
    <!-- ======================================================== -->
    <rect x="710" y="45" width="20" height="580" rx="4" class="pipeline-buffer" />
    <text x="720" y="340" class="buffer-text" text-anchor="middle" transform="rotate(-90 720 340)">EX / MEM</text>

    <!-- ======================================================== -->
    <!-- COMPONENTES DE ETAPA MEM                                 -->
    <!-- ======================================================== -->
    <!-- Lógica de Branch (Compuerta PCSrc) -->
    <rect x="760" y="80" width="85" height="50" rx="6" class="svg-box ${s.PCSrc_MEM ? 'ctrl-box-active' : ''}" />
    <text x="802" y="102" class="component-title" text-anchor="middle">Lógica Branch</text>
    <text x="802" y="118" class="component-sub" text-anchor="middle">PCSrc = ${valPCSrc}</text>

    <!-- Memoria de Datos (RAM) -->
    <rect x="780" y="240" width="90" height="120" rx="6" class="svg-box ram-box ${s.MemWrite_MEM ? 'ram-write' : (s.MemRead_MEM ? 'ram-read' : '')}" />
    <text x="825" y="270" class="component-title" text-anchor="middle">Memoria</text>
    <text x="825" y="285" class="component-title" text-anchor="middle">Datos</text>
    <text x="790" y="315" class="pin-text">Dir: ${(s.ALU_result_MEM || 0) & 0x3F}</text>
    <text x="790" y="335" class="pin-text">Data: ${valDataOut}</text>

    <!-- Cables MEM -->
    <!-- DirBranch Wire retroalimentado a Mux4 de IF -->
    <path d="M 730 100 L 760 100" class="wire wire-active" />
    <path d="M 802 80 L 802 50 L 30 50 L 30 150" class="wire ${s.PCSrc_MEM ? 'wire-branch' : ''}" fill="none" marker-end="url(#arrow-branch)" />
    <!-- ALU res -> Memoria de Datos y MEM/WB -->
    <path d="M 730 270 L 780 270" class="wire wire-active" marker-end="url(#arrow-active)" />
    <path d="M 750 270 L 750 380 L 950 380" class="wire wire-active" fill="none" marker-end="url(#arrow-active)" />
    <!-- Memoria de Datos out -> MEM/WB -->
    <line x1="870" y1="300" x2="950" y2="300" class="wire ${s.MemRead_MEM ? 'wire-active' : ''}" marker-end="url(#arrow)" />
    <!-- AW wire -> MEM/WB -->
    <line x1="730" y1="475" x2="950" y2="475" class="wire wire-active" marker-end="url(#arrow-active)" />

    <!-- ======================================================== -->
    <!-- BUFFER 4: MEM/WB                                         -->
    <!-- ======================================================== -->
    <rect x="950" y="45" width="20" height="580" rx="4" class="pipeline-buffer" />
    <text x="960" y="340" class="buffer-text" text-anchor="middle" transform="rotate(-90 960 340)">MEM / WB</text>

    <!-- ======================================================== -->
    <!-- COMPONENTES DE ETAPA WB                                  -->
    <!-- ======================================================== -->
    <!-- Mux MemtoReg (Mux1) -->
    <path d="M 1030 310 L 1040 320 L 1040 370 L 1030 380 Z" class="svg-mux" />
    <text x="1035" y="350" class="mux-label" text-anchor="middle">M1</text>
    <text x="1035" y="300" class="val-badge ${mem_wb.WB?.MemtoReg ? 'val-active' : ''}">${mem_wb.WB?.MemtoReg || 0}</text>

    <!-- Cables WB -->
    <line x1="970" y1="300" x2="1030" y2="330" class="wire" />
    <line x1="970" y1="380" x2="1030" y2="365" class="wire" />
    <!-- Mux1 out -> Retroalimentación a Banco de Registros (DW) -->
    <path d="M 1040 345 L 1110 345 L 1110 590 L 330 590 L 330 290 L 340 290" 
          class="wire ${mem_wb.WB?.en_BR ? 'wire-wb-active' : ''}" fill="none" marker-end="url(#arrow-active)" />
    <text x="700" y="585" class="val-badge ${mem_wb.WB?.en_BR ? 'val-active' : ''}">DW: ${valDW} -> $${mem_wb.AW || 0}</text>

    <!-- Retroalimentación de RegWrite (en_BR) y AW -->
    <path d="M 970 475 L 1080 475 L 1080 570 L 360 570 L 360 300" 
          class="wire ${mem_wb.WB?.en_BR ? 'wire-wb-active' : ''}" stroke-dasharray="3" fill="none" />

</svg>
        `;
        this.container.innerHTML = svg;
    }
}

if (typeof window !== 'undefined') {
    window.MIPSDatapathSVG = MIPSDatapathSVG;
}
