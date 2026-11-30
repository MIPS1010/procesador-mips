/**
 * MIPS Pipeline Web Simulator - Controlador Principal de la Aplicación
 * Conecta el ensamblador, el simulador de hardware, el visualizador SVG y la interfaz gráfica.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Instancias del Simulador y Renderizadores
    const simulator = new window.MIPSPipelineSimulator();
    const datapathSVG = new window.MIPSDatapathSVG('datapath-svg-container');

    // Estado del controlador
    let isRunning = false;
    let timerId = null;
    let clockSpeedMs = 500;
    let currentAssembled = null;

    // Referencias al DOM
    const btnReset = document.getElementById('btn-reset');
    const btnStepCycle = document.getElementById('btn-step-cycle');
    const btnStepInst = document.getElementById('btn-step-inst');
    const btnRunPause = document.getElementById('btn-run-pause');
    const speedSlider = document.getElementById('speed-slider');
    const speedLabel = document.getElementById('speed-val-label');

    const dispPC = document.getElementById('disp-pc');
    const dispPCDec = document.getElementById('disp-pc-dec');
    const dispCycle = document.getElementById('disp-cycle');
    const dispTime = document.getElementById('disp-time');

    // Editor y Ensamblador
    const selectProgram = document.getElementById('select-program');
    const codeEditor = document.getElementById('code-editor');
    const chkAutoNops = document.getElementById('chk-auto-nops');
    const btnAssemble = document.getElementById('btn-assemble');
    const btnUploadAsm = document.getElementById('btn-upload-asm');
    const fileInputAsm = document.getElementById('file-input-asm');
    const btnDownloadAsm = document.getElementById('btn-download-asm');
    const btnDownloadTxt = document.getElementById('btn-download-txt');
    const assemblyTableBody = document.getElementById('assembly-table-body');
    const assembleFeedback = document.getElementById('assemble-feedback');

    // Navegación de pestañas
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            const targetPane = document.getElementById(targetId);
            if (targetPane) targetPane.classList.add('active');

            // Si se vuelve a la pestaña de Datapath, renderizar SVG
            if (targetId === 'tab-datapath') {
                datapathSVG.render(simulator);
            }
        });
    });

    // -------------------------------------------------------------------------
    // Función de Ensamblado y Carga en el Hardware
    // -------------------------------------------------------------------------
    function ensamblarYCargar(notificar = true) {
        const codigo = codeEditor.value;
        const conNops = chkAutoNops.checked;

        try {
            const asmResult = window.MIPSAssembler.ensamblarMIPS(codigo, conNops);
            currentAssembled = asmResult;

            // Cargar en la memoria del procesador
            simulator.loadProgram(asmResult.resultado);

            // Renderizar tabla de ensamblado
            renderAssemblyTable(asmResult.resultado);

            if (assembleFeedback) {
                assembleFeedback.className = 'assemble-msg';
                void assembleFeedback.offsetWidth; // Reiniciar animación
                assembleFeedback.className = 'assemble-msg success';
                assembleFeedback.innerHTML = `Ensamblado exitoso: ${asmResult.totalPalabras} palabras (${asmResult.totalPalabras - asmResult.totalNops} código + ${asmResult.totalNops} NOPs de protección) — Cargado en ROM (PC = 0x0000)`;
            }

            // Actualizar vista completa
            actualizarInterfazCompleta();

            if (notificar && btnAssemble) {
                const origText = 'Ensamblar y Cargar';
                btnAssemble.textContent = 'Cargado en ROM';
                setTimeout(() => {
                    btnAssemble.textContent = origText;
                }, 1200);
            }
            return true;
        } catch (err) {
            console.error(err);
            if (assembleFeedback) {
                assembleFeedback.className = 'assemble-msg error';
                assembleFeedback.innerHTML = `✗ Error: ${err.message}`;
            }
            alert(`Error al ensamblar:\n${err.message}`);
            return false;
        }
    }

    // Renderiza la tabla de código máquina en la pestaña del editor
    function renderAssemblyTable(resultado) {
        if (!assemblyTableBody) return;
        assemblyTableBody.innerHTML = '';

        resultado.forEach(item => {
            const tr = document.createElement('tr');
            tr.id = `asm-row-${item.pc}`;
            if (item.pc === simulator.pc) tr.classList.add('current-pc-row');

            const nota = item.motivo ? `<span class="nop-tag"> (agregado: ${item.motivo})</span>` : '';

            tr.innerHTML = `
                <td><strong>0x${item.pc.toString(16).toUpperCase().padStart(4, '0')}</strong></td>
                <td><span style="color:#38bdf8;">0x${item.hex}</span></td>
                <td><code>${item.campos}</code></td>
                <td>${item.texto}${nota}</td>
            `;
            assemblyTableBody.appendChild(tr);
        });
    }

    // -------------------------------------------------------------------------
    // Actualización de la Interfaz Completa
    // -------------------------------------------------------------------------
    function actualizarInterfazCompleta() {
        const s = simulator.activeSignals;
        const cycle = simulator.cycle;
        const pc = simulator.pc;

        // Header chips
        if (dispPC) dispPC.textContent = '0x' + pc.toString(16).toUpperCase().padStart(4, '0');
        if (dispPCDec) dispPCDec.textContent = pc;
        if (dispCycle) dispCycle.textContent = cycle;
        if (dispTime) dispTime.textContent = (cycle * 20) + ' ns';

        // Renderizar SVG interactivo de la ruta de datos
        datapathSVG.render(simulator);

        // Actualizar tarjetas de Buffers
        actualizarBuffers();

        // Actualizar Señales de Control
        actualizarSenalesControl();

        // Actualizar Desglose de Campos de Instrucción y Bytes Leídos
        actualizarCamposInstruccion();

        // Actualizar Resumen de Cambios (Registros / Memoria)
        actualizarResumenCambios();

        // Actualizar Banco de Registros
        actualizarBancoRegistros();

        // Actualizar Memoria de Datos (RAM)
        actualizarMemoriaDatos();

        // Actualizar Diagrama de Segmentación (Gantt)
        actualizarGanttTimeline();

        // Actualizar Registro de Auditoría / Log
        actualizarLogAuditoria();

        // Resaltar renglón del PC actual en la tabla del ensamblador
        document.querySelectorAll('#assembly-table-body tr').forEach(r => r.classList.remove('current-pc-row'));
        const currentRow = document.getElementById(`asm-row-${pc}`);
        if (currentRow) {
            currentRow.classList.add('current-pc-row');
            // Mantener fila visible
            currentRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    // Actualiza los 4 Buffers de segmentación
    function actualizarBuffers() {
        const toHex = (n, pad = 8) => '0x' + (n >>> 0).toString(16).toUpperCase().padStart(pad, '0');

        // 1. IF/ID
        const ifid = simulator.IF_ID;
        const dispIFID = document.getElementById('buf-ifid-data');
        const instIFID = document.getElementById('buf-ifid-inst');
        if (dispIFID && instIFID) {
            instIFID.textContent = ifid.valid ? ifid.disasm : 'nop (burbuja)';
            dispIFID.innerHTML = `
                <div class="buffer-data-row"><span>PC + 4:</span><span>${toHex(ifid.PC_mas4, 4)} (${ifid.PC_mas4})</span></div>
                <div class="buffer-data-row"><span>Instrucción:</span><span>${toHex(ifid.instruccion)}</span></div>
            `;
        }

        // 2. ID/EX
        const idex = simulator.ID_EX;
        const dispIDEX = document.getElementById('buf-idex-data');
        const instIDEX = document.getElementById('buf-idex-inst');
        if (dispIDEX && instIDEX) {
            instIDEX.textContent = idex.valid ? idex.disasm : 'nop (burbuja)';
            dispIDEX.innerHTML = `
                <div class="buffer-data-row"><span>DR1 (Dato 1):</span><span>${idex.DR1} (${toHex(idex.DR1)})</span></div>
                <div class="buffer-data-row"><span>DR2 (Dato 2):</span><span>${idex.DR2} (${toHex(idex.DR2)})</span></div>
                <div class="buffer-data-row"><span>Extensión Signo:</span><span>${idex.Ext}</span></div>
                <div class="buffer-data-row"><span>Registros rt / rd:</span><span>$${idex.rt} / $${idex.rd}</span></div>
                <div class="buffer-data-row"><span>Control EX:</span><span>RegDst=${idex.EX?.RegDst}, ALUOp=${idex.EX?.ALUOp}, ALUSrc=${idex.EX?.ALUSrc}</span></div>
                <div class="buffer-data-row"><span>Control M:</span><span>Br=${idex.M?.Branch}, Rd=${idex.M?.MemRead}, Wr=${idex.M?.MemWrite}</span></div>
                <div class="buffer-data-row"><span>Control WB:</span><span>MemtoReg=${idex.WB?.MemtoReg}, en_BR=${idex.WB?.en_BR}</span></div>
            `;
        }

        // 3. EX/MEM
        const exmem = simulator.EX_MEM;
        const dispEXMEM = document.getElementById('buf-exmem-data');
        const instEXMEM = document.getElementById('buf-exmem-inst');
        if (dispEXMEM && instEXMEM) {
            instEXMEM.textContent = exmem.valid ? exmem.disasm : 'nop (burbuja)';
            dispEXMEM.innerHTML = `
                <div class="buffer-data-row"><span>Dir Branch:</span><span>${toHex(exmem.DirBranch, 4)}</span></div>
                <div class="buffer-data-row"><span>Bandera Zero:</span><span>${exmem.zero}</span></div>
                <div class="buffer-data-row"><span>Resultado ALU:</span><span>${exmem.ALU_result} (${toHex(exmem.ALU_result)})</span></div>
                <div class="buffer-data-row"><span>Dato SW (DR2):</span><span>${exmem.DR2}</span></div>
                <div class="buffer-data-row"><span>Destino AW:</span><span>$${exmem.AW}</span></div>
                <div class="buffer-data-row"><span>Control M:</span><span>Br=${exmem.M?.Branch}, Rd=${exmem.M?.MemRead}, Wr=${exmem.M?.MemWrite}</span></div>
                <div class="buffer-data-row"><span>Control WB:</span><span>MemtoReg=${exmem.WB?.MemtoReg}, en_BR=${exmem.WB?.en_BR}</span></div>
            `;
        }

        // 4. MEM/WB
        const memwb = simulator.MEM_WB;
        const dispMEMWB = document.getElementById('buf-memwb-data');
        const instMEMWB = document.getElementById('buf-memwb-inst');
        if (dispMEMWB && instMEMWB) {
            instMEMWB.textContent = memwb.valid ? memwb.disasm : 'nop (burbuja)';
            dispMEMWB.innerHTML = `
                <div class="buffer-data-row"><span>Dato Leído Mem:</span><span>${memwb.Data_out} (${toHex(memwb.Data_out)})</span></div>
                <div class="buffer-data-row"><span>Resultado ALU:</span><span>${memwb.ALU_result} (${toHex(memwb.ALU_result)})</span></div>
                <div class="buffer-data-row"><span>Destino AW:</span><span>$${memwb.AW}</span></div>
                <div class="buffer-data-row"><span>Control WB:</span><span>MemtoReg=${memwb.WB?.MemtoReg}, en_BR=${memwb.WB?.en_BR}</span></div>
            `;
        }
    }

    // Actualiza las Señales de Control
    function actualizarSenalesControl() {
        const s = simulator.activeSignals;
        const container = document.getElementById('control-signals-container');
        if (!container) return;

        const signalsList = [
            { name: 'RegDst', val: s.ctrl_RegDst ?? 0, type: 'ex' },
            { name: 'ALUSrc', val: s.ctrl_ALUSrc ?? 0, type: 'ex' },
            { name: 'ALUOp', val: '0b' + (s.ctrl_ALUOp ?? 0).toString(2).padStart(3, '0'), type: 'ex' },
            { name: 'ALUctl', val: '0b' + (s.ALUctl_EX ?? 2).toString(2).padStart(3, '0'), type: 'ex' },
            { name: 'MemRead', val: s.ctrl_MemRead ?? 0, type: 'mem' },
            { name: 'MemWrite', val: s.ctrl_MemWrite ?? 0, type: 'mem' },
            { name: 'Branch (beq)', val: s.ctrl_Branch ?? 0, type: 'branch' },
            { name: 'BranchNE', val: s.ctrl_BranchNE ?? 0, type: 'branch' },
            { name: 'BranchGTZ', val: s.ctrl_BranchGTZ ?? 0, type: 'branch' },
            { name: 'PCSrc (MEM)', val: s.PCSrc_MEM ?? 0, type: 'branch' },
            { name: 'Jump (ID)', val: s.jump_ID ?? 0, type: 'branch' },
            { name: 'MemtoReg', val: s.ctrl_MemtoReg ?? 0, type: 'wb' },
            { name: 'en_BR (RegWr)', val: s.ctrl_en_BR ?? 0, type: 'wb' },
        ];

        container.innerHTML = signalsList.map(sig => {
            const isHigh = sig.val === 1 || (typeof sig.val === 'string' && sig.val !== '0b000');
            const isBranch = sig.type === 'branch' && sig.val === 1;
            let cls = 'sig-chip';
            if (isBranch) cls += ' sig-branch';
            else if (isHigh) cls += ' sig-high';

            return `
                <div class="${cls}">
                    <span>${sig.name}:</span>
                    <span>${sig.val}</span>
                </div>
            `;
        }).join('');
    }

    // Actualiza el desglose de campos de la instrucción actual y bytes leídos
    function actualizarCamposInstruccion() {
        const s = simulator.activeSignals;
        const container = document.getElementById('inst-fields-container');
        const bytesDisp = document.getElementById('disp-bytes-leidos');
        if (!container) return;

        const inst = s.instruccion_IF || 0;
        if (bytesDisp) {
            const bytes = s.bytes_leidos || [
                (inst >>> 24) & 0xFF,
                (inst >>> 16) & 0xFF,
                (inst >>> 8) & 0xFF,
                inst & 0xFF
            ];
            const bytesHex = bytes.map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
            bytesDisp.textContent = `Bytes: ${bytesHex}`;
        }
        const op = (inst >>> 26) & 0x3F;
        const rs = (inst >>> 21) & 0x1F;
        const rt = (inst >>> 16) & 0x1F;
        const rd = (inst >>> 11) & 0x1F;
        const shamt = (inst >>> 6) & 0x1F;
        const funct = inst & 0x3F;
        const imm = inst & 0xFFFF;
        const immSigned = imm & 0x8000 ? imm - 0x10000 : imm;
        const target = inst & 0x03FFFFFF;

        const bStr = (val, len) => val.toString(2).padStart(len, '0');

        let html = '';
        if (op === 0) {
            // Tipo R
            html = `
                <div class="field-box field-op"><div class="field-name">Op (6b)</div><div class="field-bin">${bStr(op, 6)}</div><div class="field-dec">0</div></div>
                <div class="field-box field-rs"><div class="field-name">Rs (5b)</div><div class="field-bin">${bStr(rs, 5)}</div><div class="field-dec">$${rs}</div></div>
                <div class="field-box field-rt"><div class="field-name">Rt (5b)</div><div class="field-bin">${bStr(rt, 5)}</div><div class="field-dec">$${rt}</div></div>
                <div class="field-box field-rd"><div class="field-name">Rd (5b)</div><div class="field-bin">${bStr(rd, 5)}</div><div class="field-dec">$${rd}</div></div>
                <div class="field-box field-shamt"><div class="field-name">Shamt (5b)</div><div class="field-bin">${bStr(shamt, 5)}</div><div class="field-dec">${shamt}</div></div>
                <div class="field-box field-funct"><div class="field-name">Funct (6b)</div><div class="field-bin">${bStr(funct, 6)}</div><div class="field-dec">0x${funct.toString(16)}</div></div>
            `;
        } else if (op === 2) {
            // Tipo J
            html = `
                <div class="field-box field-op"><div class="field-name">Op (6b)</div><div class="field-bin">${bStr(op, 6)}</div><div class="field-dec">2 (j)</div></div>
                <div class="field-box field-imm" style="flex: 5;"><div class="field-name">Target (26b)</div><div class="field-bin">${bStr(target, 26)}</div><div class="field-dec">0x${(target * 4).toString(16).toUpperCase()}</div></div>
            `;
        } else {
            // Tipo I
            html = `
                <div class="field-box field-op"><div class="field-name">Op (6b)</div><div class="field-bin">${bStr(op, 6)}</div><div class="field-dec">${op}</div></div>
                <div class="field-box field-rs"><div class="field-name">Rs (5b)</div><div class="field-bin">${bStr(rs, 5)}</div><div class="field-dec">$${rs}</div></div>
                <div class="field-box field-rt"><div class="field-name">Rt (5b)</div><div class="field-bin">${bStr(rt, 5)}</div><div class="field-dec">$${rt}</div></div>
                <div class="field-box field-imm" style="flex: 3;"><div class="field-name">Inmediato (16b)</div><div class="field-bin">${bStr(imm, 16)}</div><div class="field-dec">${immSigned} (0x${imm.toString(16).toUpperCase()})</div></div>
            `;
        }
        container.innerHTML = html;
    }

    // Actualiza el resumen de cambios en registros y memoria en la pestaña principal
    function actualizarResumenCambios() {
        const banner = document.getElementById('last-changes-banner');
        if (!banner) return;

        const changes = simulator.lastCycleChanges || {};
        const partes = [];

        if (changes.regChanged) {
            const r = changes.regChanged;
            partes.push(`<span style="color:#34d399;">Registro ${r.regName}: ${r.oldVal} → <strong>${r.newVal}</strong></span>`);
        }
        if (changes.memAccess) {
            const m = changes.memAccess;
            if (m.type === 'read') {
                partes.push(`<span style="color:#38bdf8;">RAM[${m.address}] leída: <strong>${m.value}</strong></span>`);
            } else if (m.type === 'write') {
                partes.push(`<span style="color:#fbbf24;">RAM[${m.address}] escrita: ${m.oldVal} → <strong>${m.newVal}</strong></span>`);
            }
        }
        if (changes.branchTaken) {
            partes.push(`<span style="color:#f87171;">Branch tomado (PCSrc=1)</span>`);
        }
        if (changes.jumpTaken) {
            partes.push(`<span style="color:#f87171;">Jump tomado</span>`);
        }

        banner.innerHTML = partes.length > 0
            ? `Cambios del ciclo: ${partes.join(' | ')}`
            : 'Sin cambios en registros ni memoria en este ciclo.';
    }

    // Actualiza la grilla de los 32 Registros
    function actualizarBancoRegistros() {
        const grid = document.getElementById('registers-grid-container');
        if (!grid) return;

        const regNames = window.MIPSAssembler ? window.MIPSAssembler.NOMBRES_REG_REV : {};
        const lastReg = simulator.lastCycleChanges?.regChanged;

        let html = '';
        for (let i = 0; i < 32; i++) {
            const val = simulator.registers[i];
            const hex = '0x' + (val >>> 0).toString(16).toUpperCase().padStart(8, '0');
            const alias = regNames[i] ? `$${regNames[i]}` : '';
            const isUpdated = lastReg && lastReg.index === i;

            html += `
                <div class="reg-item-card ${isUpdated ? 'reg-updated' : ''}">
                    <div class="reg-item-header">
                        <span class="reg-name">$${i} ${alias}</span>
                        <span class="reg-num">#${i}</span>
                    </div>
                    <div class="reg-val-dec">${val}</div>
                    <div class="reg-val-hex">${hex}</div>
                </div>
            `;
        }
        grid.innerHTML = html;
    }

    // Actualiza la tabla de Memoria RAM (64 palabras)
    function actualizarMemoriaDatos() {
        const tbody = document.getElementById('memory-table-body');
        if (!tbody) return;

        const memAcc = simulator.lastCycleChanges?.memAccess;

        let rows = '';
        for (let i = 0; i < 64; i++) {
            const val = simulator.dataMemory[i];
            const byteAddr = i * 4;
            const hex = '0x' + (val >>> 0).toString(16).toUpperCase().padStart(8, '0');

            let rowCls = '';
            let note = '';
            if (memAcc && memAcc.address === i) {
                if (memAcc.type === 'read') {
                    rowCls = 'mem-row-read';
                    note = ' <span style="color:#38bdf8;">[LEÍDO]</span>';
                } else if (memAcc.type === 'write') {
                    rowCls = 'mem-row-write';
                    note = ` <span style="color:#f59e0b;">[ESCRITO: ${memAcc.oldVal} → ${memAcc.newVal}]</span>`;
                }
            }

            rows += `
                <tr class="${rowCls}">
                    <td><strong>[${i}]</strong></td>
                    <td>0x${byteAddr.toString(16).toUpperCase().padStart(4, '0')}</td>
                    <td>${val}${note}</td>
                    <td><code>${hex}</code></td>
                </tr>
            `;
        }
        tbody.innerHTML = rows;
    }

    // Actualiza la visualización Gantt del Pipeline
    function actualizarGanttTimeline() {
        const thead = document.getElementById('gantt-thead');
        const tbody = document.getElementById('gantt-tbody');
        if (!thead || !tbody) return;

        const events = simulator.timelineEvents;
        if (events.length === 0) {
            thead.innerHTML = '<tr><th>Instrucción / Ciclo</th></tr>';
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#64748b;">No hay ciclos ejecutados aún.</td></tr>';
            return;
        }

        // Mostrar últimos 16 ciclos para mantener el layout limpio
        const totalCycles = events.length;
        const startCycleIdx = Math.max(0, totalCycles - 14);
        const visibleEvents = events.slice(startCycleIdx);

        let headHtml = '<tr><th class="gantt-inst-col">Instrucción</th>';
        visibleEvents.forEach(e => {
            const isCur = e.cycle === simulator.cycle;
            headHtml += `<th style="${isCur ? 'background:#0284c7; color:white;' : ''}">C${e.cycle}</th>`;
        });
        headHtml += '</tr>';
        thead.innerHTML = headHtml;

        // Extraer instrucciones únicas vistas
        const instMap = new Map();
        events.forEach((e) => {
            ['IF', 'ID', 'EX', 'MEM', 'WB'].forEach(stage => {
                const info = e[stage];
                if (info && info.valid !== false && info.disasm) {
                    const key = `${info.pc}_${info.disasm}`;
                    if (!instMap.has(key)) {
                        instMap.set(key, { pc: info.pc, text: info.disasm });
                    }
                }
            });
        });

        // Crear renglones para cada instrucción
        let bodyHtml = '';
        instMap.forEach((inst, key) => {
            bodyHtml += `<tr><td class="gantt-inst-col"><code>0x${(inst.pc || 0).toString(16).padStart(4, '0')}</code>: ${inst.text}</td>`;

            visibleEvents.forEach(e => {
                let stageFound = null;
                for (const stg of ['WB', 'MEM', 'EX', 'ID', 'IF']) {
                    const info = e[stg];
                    if (info && info.valid !== false && `${info.pc}_${info.disasm}` === key) {
                        stageFound = stg;
                        break;
                    }
                }

                if (stageFound) {
                    bodyHtml += `<td><span class="cell-stage cell-${stageFound.toLowerCase()}">${stageFound}</span></td>`;
                } else {
                    bodyHtml += `<td>-</td>`;
                }
            });

            bodyHtml += '</tr>';
        });

        tbody.innerHTML = bodyHtml;
    }

    // Actualiza el registro de auditoría / log
    function actualizarLogAuditoria() {
        const logBox = document.getElementById('log-terminal-output');
        if (!logBox) return;

        const events = simulator.timelineEvents;
        if (events.length === 0) {
            logBox.innerHTML = '<div style="color:#64748b;">Inicia la simulación para registrar la actividad del procesador...</div>';
            return;
        }

        const lastEvent = events[events.length - 1];
        const changes = simulator.lastCycleChanges;

        let extraNote = '';
        if (changes.regChanged) {
            extraNote += ` | <span style="color:#10b981;">Reg ${changes.regChanged.regName} = ${changes.regChanged.newVal}</span>`;
        }
        if (changes.memAccess && changes.memAccess.type === 'write') {
            extraNote += ` | <span style="color:#f59e0b;">RAM[${changes.memAccess.address}] = ${changes.memAccess.newVal}</span>`;
        }
        if (changes.branchTaken) {
            extraNote += ` | <span class="log-branch">¡Salto Branch tomado hacia PC=0x${(simulator.pc).toString(16).toUpperCase()}!</span>`;
        }
        if (changes.jumpTaken) {
            extraNote += ` | <span class="log-branch">¡Salto Jump tomado hacia PC=0x${(simulator.pc).toString(16).toUpperCase()}!</span>`;
        }

        const logLine = document.createElement('div');
        logLine.className = 'log-entry';
        logLine.innerHTML = `
            <span class="log-cycle">[Ciclo ${lastEvent.cycle}]</span>
            <span class="log-event">IF: ${lastEvent.IF?.disasm || '-'}</span> →
            <span>ID: ${lastEvent.ID?.disasm || '-'}</span> →
            <span>EX: ${lastEvent.EX?.disasm || '-'}</span> →
            <span>MEM: ${lastEvent.MEM?.disasm || '-'}</span> →
            <span>WB: ${lastEvent.WB?.disasm || '-'}</span>
            ${extraNote}
        `;

        logBox.appendChild(logLine);
        logBox.scrollTop = logBox.scrollHeight;
    }

    // -------------------------------------------------------------------------
    // Manejadores de Eventos de Botones
    // -------------------------------------------------------------------------
    btnStepCycle.addEventListener('click', () => {
        simulator.stepCycle();
        actualizarInterfazCompleta();
    });

    btnStepInst.addEventListener('click', () => {
        simulator.stepInstruction();
        actualizarInterfazCompleta();
    });

    btnReset.addEventListener('click', () => {
        detenerEjecucion();
        const logBox = document.getElementById('log-terminal-output');
        if (logBox) logBox.innerHTML = '';
        ensamblarYCargar(false);
    });

    function toggleEjecucion() {
        if (isRunning) {
            detenerEjecucion();
        } else {
            iniciarEjecucion();
        }
    }

    function iniciarEjecucion() {
        isRunning = true;
        btnRunPause.classList.remove('btn-success');
        btnRunPause.classList.add('btn-danger');
        btnRunPause.innerHTML = 'Pausar';

        timerId = setInterval(() => {
            simulator.stepCycle();
            actualizarInterfazCompleta();
        }, clockSpeedMs);
    }

    function detenerEjecucion() {
        isRunning = false;
        clearInterval(timerId);
        btnRunPause.classList.remove('btn-danger');
        btnRunPause.classList.add('btn-success');
        btnRunPause.innerHTML = 'Ejecutar';
    }

    btnRunPause.addEventListener('click', toggleEjecucion);

    speedSlider.addEventListener('input', (e) => {
        clockSpeedMs = parseInt(e.target.value, 10);
        speedLabel.textContent = `${clockSpeedMs}ms`;
        if (isRunning) {
            detenerEjecucion();
            iniciarEjecucion();
        }
    });

    // Selector de programas de ejemplo
    selectProgram.addEventListener('change', (e) => {
        const progKey = e.target.value;
        if (window.PROGRAMAS_MIPS && window.PROGRAMAS_MIPS[progKey]) {
            codeEditor.value = window.PROGRAMAS_MIPS[progKey].codigo;
            detenerEjecucion();
            ensamblarYCargar(true);
        }
    });

    // Botón de Ensamblar
    btnAssemble.addEventListener('click', () => {
        detenerEjecucion();
        ensamblarYCargar(true);
    });

    // Carga de archivo .asm desde la computadora
    btnUploadAsm.addEventListener('click', () => fileInputAsm.click());
    fileInputAsm.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            codeEditor.value = event.target.result;
            detenerEjecucion();
            ensamblarYCargar(true);
        };
        reader.readAsText(file);
    });

    // Descarga de archivo .asm
    btnDownloadAsm.addEventListener('click', () => {
        const blob = new Blob([codeEditor.value], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'programa.asm';
        a.click();
    });

    // Descarga de archivo instrucciones.txt para Verilog ModelSim
    btnDownloadTxt.addEventListener('click', () => {
        if (!currentAssembled) {
            ensamblarYCargar(false);
        }
        if (!currentAssembled) return;

        let txt = '';
        currentAssembled.resultado.forEach(item => {
            const nota = item.motivo ? `   <- agregado (${item.motivo})` : '';
            txt += `${item.binario}  // ${item.pc.toString().padStart(3, ' ')}: ${item.texto}${nota}\n`;
        });
        if (currentAssembled.resultado.length < 128) {
            txt += '// --- resto de la memoria: nop ---\n';
            for (let i = 0; i < (128 - currentAssembled.resultado.length); i++) {
                txt += '0'.repeat(32) + '\n';
            }
        }

        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'instrucciones.txt';
        a.click();
    });

    // -------------------------------------------------------------------------
    // Carga Inicial del Programa Predeterminado
    // -------------------------------------------------------------------------
    if (window.PROGRAMAS_MIPS && window.PROGRAMAS_MIPS['proyecto_completo']) {
        codeEditor.value = window.PROGRAMAS_MIPS['proyecto_completo'].codigo;
    }
    ensamblarYCargar(false);
});
