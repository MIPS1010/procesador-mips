/**
 * MIPS 5-Stage Pipelined Processor Simulator
 * Implementación exacta del hardware descrito en DatapathSegmentado.v y módulos asociados:
 *   - PC.v, Sumador.v
 *   - MemoriaROM.v (MemoriaInstrucciones)
 *   - IF_ID.v
 *   - UnidadControl.v, BancoRegistro.v, SignExt.v
 *   - ID_EX.v
 *   - Mux2a1_5.v, Mux2a1.v, ALUControl.v, ALU.v
 *   - EX_MEM.v
 *   - MemoriaRAM.v (MemoriaDatos)
 *   - MEM_WB.v
 */

class MIPSPipelineSimulator {
    constructor() {
        this.resetHardware();
    }

    // Inicialización del hardware y tablas predeterminadas
    resetHardware() {
        this.cycle = 0;
        this.pc = 0;
        this.halted = false;

        // Banco de 32 Registros (BancoRegistro.v)
        this.registers = new Int32Array(32);
        this.initDefaultRegisters();

        // Memoria de Datos: 64 palabras de 32 bits (MemoriaRAM.v)
        this.dataMemory = new Int32Array(64);
        this.initDefaultMemory();

        // Memoria de Instrucciones: 256 palabras de 32 bits (MemoriaROM.v)
        this.instructionMemory = new Uint32Array(256);
        this.assembledProgram = []; // Metadata del programa ensamblado

        // Registros de Segmentación (Buffers)
        this.IF_ID = this.createEmptyIF_ID();
        this.ID_EX = this.createEmptyID_EX();
        this.EX_MEM = this.createEmptyEX_MEM();
        this.MEM_WB = this.createEmptyMEM_WB();

        // Registro de cambios y señales activas en el ciclo actual
        this.activeSignals = {};
        this.activePaths = [];
        this.lastCycleChanges = {
            regChanged: null, // { index, oldVal, newVal, regName }
            memAccess: null,  // { address, type: 'read'|'write', oldVal, newVal }
            branchTaken: false,
            jumpTaken: false
        };

        // Historial de ciclos para visualización (Gantt) y Auditoría
        this.history = [];
        this.timelineEvents = []; // Registra qué instrucción estuvo en cada etapa por ciclo
    }

    createEmptyIF_ID() {
        return {
            valid: false,
            PC_mas4: 0,
            instruccion: 0,
            disasm: 'nop',
            pc: 0
        };
    }

    createEmptyID_EX() {
        return {
            valid: false,
            PC_mas4: 0,
            DR1: 0,
            DR2: 0,
            Ext: 0,
            rt: 0,
            rd: 0,
            rs: 0,
            // Señales de Control
            WB: { MemtoReg: 0, en_BR: 0 },
            M: { Branch: 0, BranchNE: 0, BranchGTZ: 0, MemRead: 0, MemWrite: 0 },
            EX: { RegDst: 0, ALUOp: 0, ALUSrc: 0 },
            disasm: 'nop',
            pc: 0,
            instruccion: 0
        };
    }

    createEmptyEX_MEM() {
        return {
            valid: false,
            DirBranch: 0,
            zero: 0,
            ALU_result: 0,
            DR2: 0,
            AW: 0,
            // Señales de Control
            WB: { MemtoReg: 0, en_BR: 0 },
            M: { Branch: 0, BranchNE: 0, BranchGTZ: 0, MemRead: 0, MemWrite: 0 },
            disasm: 'nop',
            pc: 0,
            instruccion: 0
        };
    }

    createEmptyMEM_WB() {
        return {
            valid: false,
            Data_out: 0,
            ALU_result: 0,
            AW: 0,
            // Señales de Control
            WB: { MemtoReg: 0, en_BR: 0 },
            disasm: 'nop',
            pc: 0,
            instruccion: 0
        };
    }

    // Carga los valores iniciales de registros.txt
    initDefaultRegisters() {
        this.registers.fill(0);
        this.registers[7]  = 100;
        this.registers[8]  = 125;
        this.registers[9]  = 25;
        this.registers[10] = 220;
        this.registers[11] = 96;
        this.registers[12] = 950;
        this.registers[13] = 23;
        this.registers[14] = 20;
        this.registers[15] = 20;
        this.registers[16] = 24;
        this.registers[17] = 28;
    }

    // Carga los valores iniciales de memoria.txt
    initDefaultMemory() {
        this.dataMemory.fill(0);
        this.dataMemory[20] = 500;
        this.dataMemory[21] = 120;
        this.dataMemory[22] = 700;
        this.dataMemory[23] = 45;
        this.dataMemory[24] = 780;
        this.dataMemory[25] = 965;
        this.dataMemory[26] = 345;
        this.dataMemory[27] = 555;
        this.dataMemory[28] = 609;
        this.dataMemory[29] = 201;
        this.dataMemory[30] = 200;
    }

    // Carga programa ensamblado en la memoria de instrucciones
    loadProgram(assembledList) {
        this.resetHardware();
        this.instructionMemory.fill(0);
        this.assembledProgram = assembledList;

        for (const item of assembledList) {
            const wordIdx = (item.pc >>> 2);
            if (wordIdx < this.instructionMemory.length) {
                this.instructionMemory[wordIdx] = item.palabra >>> 0;
            }
        }
    }

    // Decodifica la Unidad de Control (UnidadControl.v)
    controlUnit(op) {
        const c = {
            RegDst: 0,
            jump: 0,
            Branch: 0,
            BranchNE: 0,
            BranchGTZ: 0,
            MemRead: 0,
            MemtoReg: 0,
            ALUOp: 0b000,
            MemWrite: 0,
            ALUSrc: 0,
            en_BR: 0
        };

        switch (op) {
            case 0b000000: // Tipo R
                c.RegDst = 1;
                c.ALUOp = 0b010;
                c.en_BR = 1;
                break;
            case 0b100011: // lw
                c.ALUSrc = 1;
                c.MemRead = 1;
                c.MemtoReg = 1;
                c.en_BR = 1;
                c.ALUOp = 0b000;
                break;
            case 0b101011: // sw
                c.ALUSrc = 1;
                c.MemWrite = 1;
                c.ALUOp = 0b000;
                break;
            case 0b000100: // beq
                c.Branch = 1;
                c.ALUOp = 0b001;
                break;
            case 0b000101: // bne
                c.BranchNE = 1;
                c.ALUOp = 0b001;
                break;
            case 0b000111: // bgtz
                c.BranchGTZ = 1;
                c.ALUOp = 0b001;
                break;
            case 0b001000: // addi (codigo anterior)
            case 0b001001: // addi / addiu
                c.ALUSrc = 1;
                c.en_BR = 1;
                c.ALUOp = 0b000;
                break;
            case 0b001100: // andi
                c.ALUSrc = 1;
                c.en_BR = 1;
                c.ALUOp = 0b011;
                break;
            case 0b001101: // ori
                c.ALUSrc = 1;
                c.en_BR = 1;
                c.ALUOp = 0b100;
                break;
            case 0b001010: // slti
                c.ALUSrc = 1;
                c.en_BR = 1;
                c.ALUOp = 0b101;
                break;
            case 0b000010: // j (jump)
                c.jump = 1;
                break;
            default:
                break;
        }
        return c;
    }

    // ALUControl.v
    aluControlUnit(aluOp, funct) {
        switch (aluOp) {
            case 0b000: return 0b010; // ADD (lw, sw, addi)
            case 0b001: return 0b110; // SUBTRACT (beq, bne, bgtz)
            case 0b011: return 0b000; // AND (andi)
            case 0b100: return 0b001; // OR (ori)
            case 0b101: return 0b111; // SLT (slti)
            case 0b010: // R-Type según funct
                switch (funct) {
                    case 0b100000: case 0b100001: return 0b010; // ADD
                    case 0b100010: case 0b100011: return 0b110; // SUBTRACT
                    case 0b100100: return 0b000; // AND
                    case 0b100101: return 0b001; // OR
                    case 0b100111: return 0b100; // NOR
                    case 0b101010: return 0b111; // SLT
                    default:       return 0b010; // default nop
                }
            default:
                return 0b010;
        }
    }

    // ALU.v
    executeALU(A, B, aluCtl) {
        let res = 0;
        switch (aluCtl) {
            case 0b000: res = A & B; break;                                // AND
            case 0b001: res = A | B; break;                                // OR
            case 0b010: res = (A + B) | 0; break;                          // ADD
            case 0b110: res = (A - B) | 0; break;                          // SUBTRACT
            case 0b111: res = (A < B) ? 1 : 0; break;                      // SLT (con signo)
            case 0b100: res = ~(A | B); break;                             // NOR
            default:    res = 0; break;
        }
        const zero = (res === 0) ? 1 : 0;
        return { res: res | 0, zero };
    }

    // SignExt.v (Extensión de signo de 16 a 32 bits)
    signExtend(imm16) {
        if (imm16 & 0x8000) {
            return (imm16 | 0xFFFF0000) | 0;
        }
        return imm16 & 0x0000FFFF;
    }

    /**
     * Ejecuta UN ciclo de reloj en el procesador segmentado.
     * Evalúa las 5 etapas combinacionales y luego actualiza los buffers secuenciales al flanco de reloj.
     */
    stepCycle() {
        this.cycle++;
        this.lastCycleChanges = {
            regChanged: null,
            memAccess: null,
            branchTaken: false,
            jumpTaken: false
        };

        const activeSignals = {};
        const activePaths = [];

        // -------------------------------------------------------------
        // ETAPA 5: WB (Write Back) - Procesar buffer MEM_WB actual
        // -------------------------------------------------------------
        let DW = 0;
        const mem_wb = this.MEM_WB;
        if (mem_wb.valid) {
            // Mux1 (MemtoReg): Entrada0 = Resultado_WB, Entrada1 = Data_out_WB
            DW = mem_wb.WB.MemtoReg ? mem_wb.Data_out : mem_wb.ALU_result;
            activeSignals['MemtoReg_WB'] = mem_wb.WB.MemtoReg;
            activeSignals['en_BR_WB'] = mem_wb.WB.en_BR;
            activeSignals['AW_WB'] = mem_wb.AW;
            activeSignals['DW'] = DW;

            // Escritura en Banco de Registros (BancoRegistro.v en flanco de bajada / fin de ciclo)
            if (mem_wb.WB.en_BR && mem_wb.AW !== 0) {
                const oldVal = this.registers[mem_wb.AW];
                this.registers[mem_wb.AW] = DW;
                this.lastCycleChanges.regChanged = {
                    index: mem_wb.AW,
                    oldVal,
                    newVal: DW,
                    regName: window.MIPSAssembler ? `$${window.MIPSAssembler.NOMBRES_REG_REV[mem_wb.AW] || mem_wb.AW}` : `$${mem_wb.AW}`
                };
                activePaths.push('wb_to_regfile');
            }
        }

        // -------------------------------------------------------------
        // ETAPA 4: MEM (Acceso a Memoria y Decisión de Branch)
        // -------------------------------------------------------------
        const ex_mem = this.EX_MEM;
        let dataOut_MEM = 0;
        let PCSrc_MEM = 0;
        let next_MEM_WB = this.createEmptyMEM_WB();

        if (ex_mem.valid) {
            const M = ex_mem.M;
            const zero_MEM = ex_mem.zero;
            const res_MEM = ex_mem.ALU_result;
            const addr_MEM = (res_MEM & 0x3F); // MemoriaRAM de 64 palabras [5:0]

            // PCSrc = (Branch & zero) | (BranchNE & ~zero) | (BranchGTZ & ~zero & ~Resultado[31])
            const esBgtz = (M.BranchGTZ && !zero_MEM && (res_MEM >= 0));
            const esBeq  = (M.Branch && (zero_MEM === 1));
            const esBne  = (M.BranchNE && (zero_MEM === 0));

            PCSrc_MEM = (esBeq || esBne || esBgtz) ? 1 : 0;
            if (PCSrc_MEM === 1) {
                this.lastCycleChanges.branchTaken = true;
                activePaths.push('branch_taken');
            }

            activeSignals['Branch_MEM'] = M.Branch;
            activeSignals['BranchNE_MEM'] = M.BranchNE;
            activeSignals['BranchGTZ_MEM'] = M.BranchGTZ;
            activeSignals['PCSrc_MEM'] = PCSrc_MEM;
            activeSignals['MemRead_MEM'] = M.MemRead;
            activeSignals['MemWrite_MEM'] = M.MemWrite;
            activeSignals['DirBranch_MEM'] = ex_mem.DirBranch;
            activeSignals['ALU_result_MEM'] = res_MEM;
            activeSignals['DR2_MEM'] = ex_mem.DR2;
            activeSignals['zero_MEM'] = zero_MEM;

            // Lectura de Memoria (MemoriaDatos.v)
            if (M.MemRead) {
                dataOut_MEM = this.dataMemory[addr_MEM];
                this.lastCycleChanges.memAccess = {
                    address: addr_MEM,
                    type: 'read',
                    value: dataOut_MEM
                };
                activePaths.push('mem_read');
            }

            // Escritura en Memoria (MemoriaDatos.v)
            if (M.MemWrite) {
                const oldM = this.dataMemory[addr_MEM];
                this.dataMemory[addr_MEM] = ex_mem.DR2;
                this.lastCycleChanges.memAccess = {
                    address: addr_MEM,
                    type: 'write',
                    oldVal: oldM,
                    newVal: ex_mem.DR2
                };
                activePaths.push('mem_write');
            }

            // Preparar salida para buffer MEM_WB
            next_MEM_WB = {
                valid: true,
                WB: { ...ex_mem.WB },
                Data_out: dataOut_MEM,
                ALU_result: res_MEM,
                AW: ex_mem.AW,
                disasm: ex_mem.disasm,
                pc: ex_mem.pc,
                instruccion: ex_mem.instruccion
            };
        }

        // -------------------------------------------------------------
        // ETAPA 3: EX (Ejecución / Cálculo de Direcciones)
        // -------------------------------------------------------------
        const id_ex = this.ID_EX;
        let next_EX_MEM = this.createEmptyEX_MEM();

        if (id_ex.valid) {
            const EX = id_ex.EX;
            const M = id_ex.M;
            const WB = id_ex.WB;

            // Mux2 (RegDst): rt_EX (0) vs rd_EX (1) -> AW_ALU
            const AW_ALU = EX.RegDst ? id_ex.rd : id_ex.rt;

            // Mux3 (ALUSrc): DR2_EX (0) vs Ext_EX (1) -> B_ALU
            const B_ALU = EX.ALUSrc ? id_ex.Ext : id_ex.DR2;
            const A_ALU = id_ex.DR1;

            // ALUControl.v (funct viene de Ext_EX[5:0])
            const funct = (id_ex.Ext & 0x3F);
            const ALUctl = this.aluControlUnit(EX.ALUOp, funct);

            // ALU.v
            const { res: Resultado_EX, zero: zero_EX } = this.executeALU(A_ALU, B_ALU, ALUctl);

            // Sumador de Branch: PC_mas4_EX + (Ext_EX << 2)
            const desplazamiento = (id_ex.Ext << 2) | 0;
            const DirBranch_EX = (id_ex.PC_mas4 + desplazamiento) | 0;

            activeSignals['RegDst_EX'] = EX.RegDst;
            activeSignals['ALUSrc_EX'] = EX.ALUSrc;
            activeSignals['ALUOp_EX'] = EX.ALUOp;
            activeSignals['ALUctl_EX'] = ALUctl;
            activeSignals['A_ALU'] = A_ALU;
            activeSignals['B_ALU'] = B_ALU;
            activeSignals['Resultado_EX'] = Resultado_EX;
            activeSignals['zero_EX'] = zero_EX;
            activeSignals['DirBranch_EX'] = DirBranch_EX;
            activeSignals['AW_EX'] = AW_ALU;

            next_EX_MEM = {
                valid: true,
                WB: { ...WB },
                M: { ...M },
                DirBranch: DirBranch_EX,
                zero: zero_EX,
                ALU_result: Resultado_EX,
                DR2: id_ex.DR2,
                AW: AW_ALU,
                disasm: id_ex.disasm,
                pc: id_ex.pc,
                instruccion: id_ex.instruccion
            };
            activePaths.push('ex_alu');
        }

        // -------------------------------------------------------------
        // ETAPA 2: ID (Decodificación de Instrucción y Lectura de Banco)
        // -------------------------------------------------------------
        const if_id = this.IF_ID;
        let next_ID_EX = this.createEmptyID_EX();
        let DirJump_ID = 0;
        let jump_ID = 0;

        if (if_id.valid) {
            const inst = if_id.instruccion;
            const op = (inst >>> 26) & 0x3F;
            const rs = (inst >>> 21) & 0x1F;
            const rt = (inst >>> 16) & 0x1F;
            const rd = (inst >>> 11) & 0x1F;
            const inmediate = inst & 0xFFFF;
            const index = inst & 0x03FFFFFF;

            // Unidad de Control
            const ctrl = this.controlUnit(op);
            jump_ID = ctrl.jump;

            // Lectura Banco de Registros (BancoRegistro.v)
            const DR1 = (rs === 0) ? 0 : this.registers[rs];
            const DR2 = (rt === 0) ? 0 : this.registers[rt];

            // Extensión de Signo
            const Ext = this.signExtend(inmediate);

            // Dirección de Jump: { PC_mas4[31:28], Index, 2'b00 }
            DirJump_ID = ((if_id.PC_mas4 & 0xF0000000) | (index << 2)) >>> 0;

            activeSignals['op_ID'] = op;
            activeSignals['rs_ID'] = rs;
            activeSignals['rt_ID'] = rt;
            activeSignals['rd_ID'] = rd;
            activeSignals['Inmediate_ID'] = inmediate;
            activeSignals['Index_ID'] = index;
            activeSignals['jump_ID'] = ctrl.jump;
            activeSignals['DirJump_ID'] = DirJump_ID;
            activeSignals['DR1_ID'] = DR1;
            activeSignals['DR2_ID'] = DR2;
            activeSignals['Ext_ID'] = Ext;

            activeSignals['ctrl_RegDst'] = ctrl.RegDst;
            activeSignals['ctrl_ALUSrc'] = ctrl.ALUSrc;
            activeSignals['ctrl_MemtoReg'] = ctrl.MemtoReg;
            activeSignals['ctrl_en_BR'] = ctrl.en_BR;
            activeSignals['ctrl_MemRead'] = ctrl.MemRead;
            activeSignals['ctrl_MemWrite'] = ctrl.MemWrite;
            activeSignals['ctrl_Branch'] = ctrl.Branch;
            activeSignals['ctrl_BranchNE'] = ctrl.BranchNE;
            activeSignals['ctrl_BranchGTZ'] = ctrl.BranchGTZ;
            activeSignals['ctrl_ALUOp'] = ctrl.ALUOp;

            if (ctrl.jump) {
                this.lastCycleChanges.jumpTaken = true;
                activePaths.push('jump_taken');
            }

            next_ID_EX = {
                valid: true,
                PC_mas4: if_id.PC_mas4,
                DR1,
                DR2,
                Ext,
                rt,
                rd,
                rs,
                WB: { MemtoReg: ctrl.MemtoReg, en_BR: ctrl.en_BR },
                M: { Branch: ctrl.Branch, BranchNE: ctrl.BranchNE, BranchGTZ: ctrl.BranchGTZ, MemRead: ctrl.MemRead, MemWrite: ctrl.MemWrite },
                EX: { RegDst: ctrl.RegDst, ALUOp: ctrl.ALUOp, ALUSrc: ctrl.ALUSrc },
                disasm: if_id.disasm,
                pc: if_id.pc,
                instruccion: inst
            };
            activePaths.push('id_decode');
        }

        // -------------------------------------------------------------
        // ETAPA 1: IF (Búsqueda de Instrucción / Fetch)
        // -------------------------------------------------------------
        const PC_IF = this.pc;
        const PC_mas4_IF = (PC_IF + 4) >>> 0;
        const wordIdx_IF = (PC_IF >>> 2) & 0xFF; // direccion[8:2]
        const instruccion_IF = this.instructionMemory[wordIdx_IF] >>> 0;

        activeSignals['PC_IF'] = PC_IF;
        activeSignals['PC_mas4_IF'] = PC_mas4_IF;
        activeSignals['instruccion_IF'] = instruccion_IF;
        activeSignals['bytes_leidos'] = [
            (instruccion_IF >>> 24) & 0xFF,
            (instruccion_IF >>> 16) & 0xFF,
            (instruccion_IF >>> 8) & 0xFF,
            instruccion_IF & 0xFF
        ];

        // Mux5 (Jump MUX): Entrada0 = PC+4, Entrada1 = DirJump
        const SalidaMux5 = jump_ID ? DirJump_ID : PC_mas4_IF;

        // Mux4 (Branch MUX / PCSrc): Entrada0 = SalidaMux5, Entrada1 = DirBranch_MEM
        let PC_siguiente = PCSrc_MEM ? ex_mem.DirBranch : SalidaMux5;
        PC_siguiente = PC_siguiente >>> 0;

        activeSignals['PC_siguiente'] = PC_siguiente;
        activeSignals['SalidaMux5'] = SalidaMux5;

        // Desensamblado de la instrucción leída en IF
        const disasm_IF = window.MIPSAssembler ? window.MIPSAssembler.desensamblar(instruccion_IF) : 'inst';

        const next_IF_ID = {
            valid: true,
            PC_mas4: PC_mas4_IF,
            instruccion: instruccion_IF,
            disasm: disasm_IF,
            pc: PC_IF
        };

        // -------------------------------------------------------------
        // Actualización síncrona de registros y buffers (Posedge Clock)
        // -------------------------------------------------------------
        this.IF_ID = next_IF_ID;
        this.ID_EX = next_ID_EX;
        this.EX_MEM = next_EX_MEM;
        this.MEM_WB = next_MEM_WB;
        this.pc = PC_siguiente;

        this.activeSignals = activeSignals;
        this.activePaths = activePaths;

        // Registro de eventos del ciclo para el diagrama de tiempo
        const timelineItem = {
            cycle: this.cycle,
            pc: PC_IF,
            IF: { disasm: disasm_IF, pc: PC_IF, raw: instruccion_IF },
            ID: { disasm: if_id.disasm, pc: if_id.pc, valid: if_id.valid },
            EX: { disasm: id_ex.disasm, pc: id_ex.pc, valid: id_ex.valid },
            MEM: { disasm: ex_mem.disasm, pc: ex_mem.pc, valid: ex_mem.valid },
            WB: { disasm: mem_wb.disasm, pc: mem_wb.pc, valid: mem_wb.valid }
        };
        this.timelineEvents.push(timelineItem);

        // Guardar snapshot de auditoría
        this.history.push({
            cycle: this.cycle,
            pc: PC_IF,
            pcNext: PC_siguiente,
            signals: { ...activeSignals },
            changes: { ...this.lastCycleChanges }
        });

        // Comprobación de parada: si se llega a una instrucción "j self" (ej. j alto) y pipeline vació
        if (instruccion_IF === 0x08000000 + (PC_IF >>> 2)) {
            // bucle infinito de fin
        }

        return {
            cycle: this.cycle,
            pc: PC_IF,
            pcNext: PC_siguiente,
            signals: activeSignals,
            changes: this.lastCycleChanges
        };
    }

    /**
     * Avanza ciclos hasta que una instrucción válida (no-NOP) complete la etapa WB
     * (con límite de seguridad de 10 ciclos para evitar bucles infinitos).
     */
    stepInstruction() {
        let lastRes = null;
        for (let i = 0; i < 10; i++) {
            const willCompleteRealInst = this.MEM_WB.valid && this.MEM_WB.instruccion !== 0;
            lastRes = this.stepCycle();
            if (willCompleteRealInst) {
                break;
            }
        }
        return lastRes;
    }
}

// Exportar globalmente para navegador
if (typeof window !== 'undefined') {
    window.MIPSPipelineSimulator = MIPSPipelineSimulator;
}
