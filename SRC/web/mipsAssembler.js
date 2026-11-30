/**
 * MIPS 32-bit Assembler (decodificador en JavaScript)
 * Réplica exacta y extendida de decodificador.py
 * 
 * Soporta las 17 instrucciones del procesador segmentado:
 *   Tipo R: add, sub, and, or, nor, slt
 *   Tipo I (Aritméticos): addi, slti, andi, ori
 *   Tipo I (Memoria): lw, sw (ambas sintaxis: offset($rs) y $rs, #offset)
 *   Tipo I (Ramas): beq, bne, bgtz
 *   Tipo J: j
 *   Pseudoinstrucciones: li, nop
 * 
 * Detección de riesgos y agregado automático de NOPs:
 *   - 2 NOPs entre una instrucción que escribe y la siguiente que lee (1 si hay una en medio)
 *   - 3 NOPs después de beq, bne y bgtz (salto decidido en MEM)
 *   - 1 NOP después de j (salto decidido en ID)
 */

const TAM_MEMORIA = 128; // Palabras de memoria de instrucciones

const TIPO_R = {
    'add': 0b100001,
    'sub': 0b100011,
    'and': 0b100100,
    'or':  0b100101,
    'nor': 0b100111,
    'slt': 0b101010,
};

const TIPO_I_ARIT = {
    'addi': 0b001001,
    'addiu': 0b001001,
    'slti': 0b001010,
    'andi': 0b001100,
    'ori':  0b001101,
};

const TIPO_I_MEM = {
    'lw': 0b100011,
    'sw': 0b101011,
};

const TIPO_I_BRANCH = {
    'beq': 0b000100,
    'bne': 0b000101,
};

const OP_BGTZ = 0b000111;
const OP_J    = 0b000010;

const NOMBRES_REG = {
    'zero': 0, 'at': 1, 'v0': 2, 'v1': 3,
    'a0': 4, 'a1': 5, 'a2': 6, 'a3': 7,
    't0': 8, 't1': 9, 't2': 10, 't3': 11, 't4': 12, 't5': 13, 't6': 14, 't7': 15,
    's0': 16, 's1': 17, 's2': 18, 's3': 19, 's4': 20, 's5': 21, 's6': 22, 's7': 23,
    't8': 24, 't9': 25, 'k0': 26, 'k1': 27, 'gp': 28, 'sp': 29, 'fp': 30, 'ra': 31,
};

const NOMBRES_REG_REV = {};
for (const [name, num] of Object.entries(NOMBRES_REG)) {
    NOMBRES_REG_REV[num] = name;
}

class ErrorEnsamblador extends Error {
    constructor(mensaje) {
        super(mensaje);
        this.name = 'ErrorEnsamblador';
    }
}

function parseRegistro(texto, n) {
    const t = texto.trim().toLowerCase();
    if (!t.startsWith('$')) {
        throw new ErrorEnsamblador(`Línea ${n}: se esperaba un registro con '$' y se recibió '${texto}'`);
    }
    const nombre = t.substring(1);
    if (/^\d+$/.test(nombre)) {
        const num = parseInt(nombre, 10);
        if (num >= 0 && num <= 31) return num;
    }
    if (nombre in NOMBRES_REG) {
        return NOMBRES_REG[nombre];
    }
    throw new ErrorEnsamblador(`Línea ${n}: registro inválido '${texto}'`);
}

function parseNumero(texto, n) {
    let t = texto.trim();
    if (t.startsWith('#')) t = t.substring(1).trim();
    if (/^[+-]?\d+$/.test(t)) {
        return parseInt(t, 10);
    }
    if (/^0x[0-9a-fA-F]+$/i.test(t)) {
        return parseInt(t, 16);
    }
    if (/^0b[01]+$/i.test(t)) {
        return parseInt(t.substring(2), 2);
    }
    throw new ErrorEnsamblador(`Línea ${n}: número inválido '${texto}'`);
}

function enRango(valor, minimo, maximo, que, n) {
    if (valor < minimo || valor > maximo) {
        throw new ErrorEnsamblador(`Línea ${n}: ${que} = ${valor} está fuera de rango [${minimo}, ${maximo}]`);
    }
    return valor;
}

function verificarCuantos(ops, esperados, mnem, n) {
    if (ops.length !== esperados) {
        throw new ErrorEnsamblador(`Línea ${n}: '${mnem}' requiere ${esperados} operandos y se recibieron ${ops.length}`);
    }
}

function quitarComentario(texto) {
    for (const marca of ['//', ';']) {
        const pos = texto.indexOf(marca);
        if (pos !== -1) texto = texto.substring(0, pos);
    }
    // '#' es comentario salvo cuando va pegado a un número (#4, #-8)
    const m = texto.search(/#(?![+-]?\d)/);
    if (m !== -1) {
        texto = texto.substring(0, m);
    }
    return texto.trim();
}

function separarLinea(texto) {
    const etiquetas = [];
    let resto = texto;
    while (true) {
        const m = resto.match(/^\s*([A-Za-z_]\w*)\s*:(.*)$/);
        if (!m) break;
        etiquetas.push(m[1]);
        resto = m[2];
    }
    resto = resto.trim();
    if (!resto) return { etiquetas, mnem: null, ops: [] };
    const partes = resto.split(/\s+(.+)/);
    const mnem = partes[0].toLowerCase();
    const ops = partes.length > 1 ? partes[1].split(',').map(o => o.trim()).filter(o => o.length > 0) : [];
    return { etiquetas, mnem, ops };
}

function formatoR(rs, rt, rd, funct) {
    // 6 bits op, 5 rs, 5 rt, 5 rd, 5 shamt(0), 6 funct
    return ((0 & 0x3F) << 26) |
           ((rs & 0x1F) << 21) |
           ((rt & 0x1F) << 16) |
           ((rd & 0x1F) << 11) |
           ((0 & 0x1F) << 6) |
           (funct & 0x3F);
}

function formatoI(op, rs, rt, imm) {
    // 6 bits op, 5 rs, 5 rt, 16 imm
    return ((op & 0x3F) << 26) |
           ((rs & 0x1F) << 21) |
           ((rt & 0x1F) << 16) |
           (imm & 0xFFFF);
}

function formatoJ(op, index) {
    // 6 bits op, 26 index
    return ((op & 0x3F) << 26) |
           (index & 0x03FFFFFF);
}

function camposFormateados(palabra, tipo) {
    const b = (palabra >>> 0).toString(2).padStart(32, '0');
    if (tipo === 'R') {
        return `${b.slice(0, 6)} ${b.slice(6, 11)} ${b.slice(11, 16)} ${b.slice(16, 21)} ${b.slice(21, 26)} ${b.slice(26, 32)}`;
    }
    if (tipo === 'I') {
        return `${b.slice(0, 6)} ${b.slice(6, 11)} ${b.slice(11, 16)} ${b.slice(16, 32)}`;
    }
    return `${b.slice(0, 6)} ${b.slice(6, 32)}`;
}

function parseEtiquetaONumero(opTxt, etiquetas, n) {
    if (opTxt in etiquetas) {
        return { esEtiqueta: true, valor: etiquetas[opTxt] };
    }
    if (/^[A-Za-z_]\w*$/.test(opTxt)) {
        throw new ErrorEnsamblador(`Línea ${n}: la etiqueta '${opTxt}' no está definida`);
    }
    return { esEtiqueta: false, valor: parseNumero(opTxt, n) };
}

function destinoBranch(opTxt, pc, etiquetas, n) {
    const { esEtiqueta, valor } = parseEtiquetaONumero(opTxt, etiquetas, n);
    const offset = esEtiqueta ? Math.floor((valor - (pc + 4)) / 4) : valor;
    return enRango(offset, -32768, 32767, 'offset del branch', n);
}

function traducir(mnem, ops, pc, etiquetas, n) {
    if (mnem === 'nop') {
        verificarCuantos(ops, 0, mnem, n);
        return { palabra: 0, tipo: 'R', fields: { op: 0, rs: 0, rt: 0, rd: 0, shamt: 0, funct: 0 } };
    }

    if (mnem in TIPO_R) {
        verificarCuantos(ops, 3, mnem, n);
        const rd = parseRegistro(ops[0], n);
        const rs = parseRegistro(ops[1], n);
        const rt = parseRegistro(ops[2], n);
        const funct = TIPO_R[mnem];
        const palabra = formatoR(rs, rt, rd, funct) >>> 0;
        return { palabra, tipo: 'R', fields: { op: 0, rs, rt, rd, shamt: 0, funct } };
    }

    if (mnem in TIPO_I_ARIT) {
        verificarCuantos(ops, 3, mnem, n);
        const rt = parseRegistro(ops[0], n);
        const rs = parseRegistro(ops[1], n);
        const imm = parseNumero(ops[2], n);
        if (mnem === 'andi' || mnem === 'ori') {
            enRango(imm, 0, 32767, `inmediato de ${mnem}`, n);
        } else {
            enRango(imm, -32768, 32767, `inmediato de ${mnem}`, n);
        }
        const op = TIPO_I_ARIT[mnem];
        const palabra = formatoI(op, rs, rt, imm) >>> 0;
        return { palabra, tipo: 'I', fields: { op, rs, rt, imm } };
    }

    if (mnem === 'li') {
        verificarCuantos(ops, 2, mnem, n);
        const rt = parseRegistro(ops[0], n);
        const imm = enRango(parseNumero(ops[1], n), -32768, 32767, 'inmediato de li', n);
        const op = TIPO_I_ARIT['addi'];
        const palabra = formatoI(op, 0, rt, imm) >>> 0;
        return { palabra, tipo: 'I', fields: { op, rs: 0, rt, imm } };
    }

    if (mnem in TIPO_I_MEM) {
        let rs, offset, rt;
        if (ops.length === 2) {
            // lw $rt, offset($rs)
            const m = ops[1].match(/^(.*?)\(\s*(\$\w+)\s*\)$/);
            if (!m) {
                throw new ErrorEnsamblador(`Línea ${n}: se esperaba offset($rs) y llegó '${ops[1]}'`);
            }
            offset = m[1].trim() ? parseNumero(m[1], n) : 0;
            rs = parseRegistro(m[2], n);
        } else if (ops.length === 3) {
            // lw $rt, $rs, #offset
            rs = parseRegistro(ops[1], n);
            offset = parseNumero(ops[2], n);
        } else {
            throw new ErrorEnsamblador(`Línea ${n}: '${mnem}' lleva 2 o 3 operandos`);
        }
        rt = parseRegistro(ops[0], n);
        enRango(offset, -32768, 32767, 'offset', n);
        const op = TIPO_I_MEM[mnem];
        const palabra = formatoI(op, rs, rt, offset) >>> 0;
        return { palabra, tipo: 'I', fields: { op, rs, rt, imm: offset } };
    }

    if (mnem in TIPO_I_BRANCH) {
        verificarCuantos(ops, 3, mnem, n);
        const rs = parseRegistro(ops[0], n);
        const rt = parseRegistro(ops[1], n);
        const offset = destinoBranch(ops[2], pc, etiquetas, n);
        const op = TIPO_I_BRANCH[mnem];
        const palabra = formatoI(op, rs, rt, offset) >>> 0;
        return { palabra, tipo: 'I', fields: { op, rs, rt, imm: offset } };
    }

    if (mnem === 'bgtz') {
        verificarCuantos(ops, 2, mnem, n);
        const rs = parseRegistro(ops[0], n);
        const offset = destinoBranch(ops[1], pc, etiquetas, n);
        const palabra = formatoI(OP_BGTZ, rs, 0, offset) >>> 0;
        return { palabra, tipo: 'I', fields: { op: OP_BGTZ, rs, rt: 0, imm: offset } };
    }

    if (mnem === 'j') {
        verificarCuantos(ops, 1, mnem, n);
        const { esEtiqueta, valor } = parseEtiquetaONumero(ops[0], etiquetas, n);
        if (!esEtiqueta && valor % 4 !== 0) {
            throw new ErrorEnsamblador(`Línea ${n}: la dirección de j debe ser múltiplo de 4`);
        }
        const index = Math.floor(valor / 4);
        const palabra = formatoJ(OP_J, index) >>> 0;
        return { palabra, tipo: 'J', fields: { op: OP_J, target: index } };
    }

    throw new ErrorEnsamblador(`Línea ${n}: instrucción desconocida '${mnem}'`);
}

function registrosUsados(palabra) {
    const op = (palabra >>> 26) & 0x3F;
    const rs = (palabra >>> 21) & 0x1F;
    const rt = (palabra >>> 16) & 0x1F;
    const rd = (palabra >>> 11) & 0x1F;

    const lee = new Set();
    let escribe = null;

    if (palabra === 0) {
        // nop
    } else if (op === 0) {
        // tipo R
        lee.add(rs);
        lee.add(rt);
        escribe = rd;
    } else if (Object.values(TIPO_I_ARIT).includes(op) || op === TIPO_I_MEM['lw']) {
        lee.add(rs);
        escribe = rt;
    } else if (op === TIPO_I_MEM['sw'] || Object.values(TIPO_I_BRANCH).includes(op)) {
        lee.add(rs);
        lee.add(rt);
    } else if (op === OP_BGTZ) {
        lee.add(rs);
    } else {
        // j
    }

    lee.delete(0);
    if (escribe === 0) escribe = null;
    return { lee, escribe };
}

function huecosDeControl(palabra) {
    const op = (palabra >>> 26) & 0x3F;
    if (Object.values(TIPO_I_BRANCH).includes(op) || op === OP_BGTZ) {
        return 3;
    }
    if (op === OP_J) {
        return 1;
    }
    return 0;
}

function nopAgregado(motivo) {
    return {
        palabra: 0,
        lee: new Set(),
        escribe: null,
        agregado: true,
        texto: 'nop',
        motivo,
        etiquetas: [],
        fields: { op: 0, rs: 0, rt: 0, rd: 0, shamt: 0, funct: 0 },
        mnem: 'nop',
        n: 0,
        es_nop: true
    };
}

/**
 * Ensambla código MIPS texto a arreglo estructurado
 * @param {string} codigoFuente 
 * @param {boolean} conNops 
 * @returns {Object} { resultado, etiquetas, reporte, totalPalabras, totalNops }
 */
function ensamblarMIPS(codigoFuente, conNops = true) {
    const lineas = codigoFuente.split(/\r?\n/);

    // Pasada 1: separar renglones y revisar sintaxis
    const renglones = [];
    let pendientes = [];
    const nombres = new Set();

    for (let i = 0; i < lineas.length; i++) {
        const n = i + 1;
        const original = lineas[i];
        const limpio = quitarComentario(original);
        const { etiquetas, mnem, ops } = separarLinea(limpio);

        for (const e of etiquetas) {
            if (nombres.has(e)) {
                throw new ErrorEnsamblador(`Línea ${n}: la etiqueta '${e}' está duplicada`);
            }
            nombres.add(e);
        }
        pendientes.push(...etiquetas);

        if (mnem !== null) {
            // Quitar etiqueta inicial si la hay
            const texto = limpio.replace(/^\s*([A-Za-z_]\w*\s*:\s*)+/, '').trim();
            renglones.push({
                n,
                mnem,
                ops,
                texto,
                etiquetas: pendientes,
                agregado: false
            });
            pendientes = [];
        }
    }

    // Tabla provisional de etiquetas
    const provisional = {};
    for (const e of nombres) provisional[e] = 0;

    for (const r of renglones) {
        const { palabra } = traducir(r['mnem'], r['ops'], 0, provisional, r['n']);
        const { lee, escribe } = registrosUsados(palabra);
        r['lee'] = lee;
        r['escribe'] = escribe;
        r['huecos'] = huecosDeControl(palabra);
        r['es_nop'] = (palabra === 0);
    }

    // Pasada 2: insertar NOPs donde hay riesgos
    const lista = [];
    const reporte = [];
    let huecos = 0;
    let control = null;

    for (const r of renglones) {
        if (r['es_nop']) {
            lista.push(r);
            huecos = Math.max(0, huecos - 1);
            continue;
        }

        let faltan = 0;
        let motivo = '';
        let nota = '';
        let linea = r['n'];

        if (conNops) {
            if (huecos > 0) {
                faltan = huecos;
                linea = control['n'];
                const decide = (control['mnem'] === 'j') ? 'el j se decide en ID' : 'el salto se decide en MEM';
                motivo = `${huecos} NOP después de '${control['texto']}' (${decide})`;
                nota = `hueco del ${control['mnem']}`;
            }

            for (const [distancia, necesita] of [[1, 2], [2, 1]]) {
                if (lista.length >= distancia) {
                    const previa = lista[lista.length - distancia];
                    const usa = previa['escribe'];
                    if (usa !== null && usa !== undefined && r['lee'].has(usa) && necesita > faltan) {
                        faltan = necesita;
                        motivo = `${necesita} NOP antes de '${r['texto']}' (usa $${usa}, que escribe '${previa['texto']}')`;
                        nota = `riesgo de $${usa}`;
                        linea = r['n'];
                        break;
                    }
                }
            }
        }

        for (let k = 0; k < faltan; k++) {
            lista.push(nopAgregado(nota));
        }
        if (faltan > 0) {
            reporte.push({ linea, cuantos: faltan, motivo });
        }

        lista.push(r);
        huecos = conNops ? r['huecos'] : 0;
        if (huecos > 0) {
            control = r;
        }
    }

    if (huecos > 0) {
        for (let k = 0; k < huecos; k++) {
            lista.push(nopAgregado(`hueco del ${control['mnem']}`));
        }
        const decide = (control['mnem'] === 'j') ? 'el j se decide en ID' : 'el salto se decide en MEM';
        reporte.push({
            linea: control['n'],
            cuantos: huecos,
            motivo: `${huecos} NOP después de '${control['texto']}' (${decide})`
        });
    }

    if (lista.length > TAM_MEMORIA) {
        throw new ErrorEnsamblador(`El programa ocupa ${lista.length} palabras y la memoria solo tiene ${TAM_MEMORIA}`);
    }

    // Pasada 3: direcciones finales de etiquetas y ensamblado
    const etiquetas = {};
    for (let i = 0; i < lista.length; i++) {
        for (const e of lista[i].etiquetas) {
            etiquetas[e] = 4 * i;
        }
    }
    for (const e of pendientes) {
        etiquetas[e] = 4 * lista.length;
    }

    const resultado = [];
    for (let i = 0; i < lista.length; i++) {
        const pc = 4 * i;
        const r = lista[i];
        if (r.agregado) {
            resultado.push({
                pc,
                palabra: 0,
                hex: '00000000',
                binario: '00000000000000000000000000000000',
                tipo: 'R',
                texto: 'nop',
                motivo: r.motivo,
                agregado: true,
                campos: camposFormateados(0, 'R'),
                fields: { op: 0, rs: 0, rt: 0, rd: 0, shamt: 0, funct: 0 }
            });
        } else {
            const { palabra, tipo, fields } = traducir(r.mnem, r.ops, pc, etiquetas, r.n);
            resultado.push({
                pc,
                palabra,
                hex: (palabra >>> 0).toString(16).toUpperCase().padStart(8, '0'),
                binario: (palabra >>> 0).toString(2).padStart(32, '0'),
                tipo,
                texto: r.texto,
                motivo: null,
                agregado: false,
                campos: camposFormateados(palabra, tipo),
                fields
            });
        }
    }

    const totalNops = reporte.reduce((acc, curr) => acc + curr.cuantos, 0);

    return {
        resultado,
        etiquetas,
        reporte,
        totalPalabras: resultado.length,
        totalNops
    };
}

/**
 * Desensambla una palabra de 32 bits a mnemónico legible
 */
function desensamblar(palabra) {
    if (palabra === 0) return 'nop';
    const op = (palabra >>> 26) & 0x3F;
    const rs = (palabra >>> 21) & 0x1F;
    const rt = (palabra >>> 16) & 0x1F;
    const rd = (palabra >>> 11) & 0x1F;
    const funct = palabra & 0x3F;
    let imm = palabra & 0xFFFF;
    if (imm & 0x8000) imm = imm - 0x10000; // Sign extend

    const rName = (num) => NOMBRES_REG_REV[num] ? `$${NOMBRES_REG_REV[num]}` : `$${num}`;

    if (op === 0) {
        // R-type
        for (const [name, f] of Object.entries(TIPO_R)) {
            if (f === funct) return `${name} ${rName(rd)}, ${rName(rs)}, ${rName(rt)}`;
        }
        return `R-type (funct: 0x${funct.toString(16)})`;
    }

    for (const [name, o] of Object.entries(TIPO_I_ARIT)) {
        if (o === op) return `${name} ${rName(rt)}, ${rName(rs)}, ${imm}`;
    }

    for (const [name, o] of Object.entries(TIPO_I_MEM)) {
        if (o === op) return `${name} ${rName(rt)}, ${imm}(${rName(rs)})`;
    }

    for (const [name, o] of Object.entries(TIPO_I_BRANCH)) {
        if (o === op) return `${name} ${rName(rs)}, ${rName(rt)}, ${imm >= 0 ? '+' : ''}${imm}`;
    }

    if (op === OP_BGTZ) {
        return `bgtz ${rName(rs)}, ${imm >= 0 ? '+' : ''}${imm}`;
    }

    if (op === OP_J) {
        const target = (palabra & 0x03FFFFFF) * 4;
        return `j 0x${target.toString(16).toUpperCase()}`;
    }

    return `desconocida (op: 0x${op.toString(16)})`;
}

// Exportar globalmente para navegador
if (typeof window !== 'undefined') {
    window.MIPSAssembler = {
        ensamblarMIPS,
        desensamblar,
        NOMBRES_REG,
        NOMBRES_REG_REV,
        camposFormateados,
        TAM_MEMORIA
    };
}
