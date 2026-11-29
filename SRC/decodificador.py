#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Decodificador MIPS - Proyecto final de Arquitectura de Computadoras

Traduce un programa en ensamblador MIPS a binario. La imagen tiene UN BYTE
POR RENGLON, en big-endian (cada instruccion ocupa 4 renglones, del byte
mas significativo al menos significativo), lista para cargarse con
$readmemb en la memoria de instrucciones.

El procesador resuelve los riesgos en hardware (unidad de riesgos y descarte
en los saltos), asi que el programa se traduce tal cual, sin agregar nops.
Con --con-nops mete los nop que necesitaria un pipeline SIN esa unidad:
  - 2 nop entre una instruccion que escribe un registro y la siguiente que
    lo lee (1 nop si hay otra instruccion en medio)
  - 3 nop despues de beq, bne y bgtz (el salto se decide en MEM)
  - 1 nop despues de j (el salto se decide en ID)

Uso (desde la raiz del repo):
    python3 SRC/decodificador.py SRC/ordenamiento.asm SRC/imagenes/ordenamiento.txt
    python3 SRC/decodificador.py programa.asm                 (escribe instrucciones.txt)
    python3 SRC/decodificador.py programa.asm salida.txt --con-nops

Acepta:
  - Registros por numero ($0 - $31) o por nombre ($zero, $t0, $s1, ...)
  - Etiquetas para los saltos (ciclo:, fin:, ...)
  - Comentarios con #, // o ;
  - lw/sw en las dos formas:  lw $1, 4($15)   y   lw $1, $15, #4
  - Inmediatos en decimal, negativos, hexadecimal (0x1F) o binario (0b101)
  - Las pseudoinstrucciones li y nop
  - Codigos de la tabla de la consigna: add 0x21, sub 0x23, addi/addiu 0x09
  - andi y ori con inmediato de 0 a 65535 (se extienden con ceros)
"""

import re
import sys

TAM_MEMORIA = 128         # palabras de la memoria de instrucciones

# ---------------------------------------------------------------------------
# Set de instrucciones
# ---------------------------------------------------------------------------

TIPO_R = {                # op = 000000, se distinguen por el funct
    'add': 0b100001,      # 0x21, como la tabla de la consigna
    'sub': 0b100011,      # 0x23
    'and': 0b100100,
    'or':  0b100101,
    'nor': 0b100111,
    'slt': 0b101010,
}

TIPO_I_ARIT = {           # op $rt, $rs, inmediato
    'addi':  0b001001,    # 0x09, como la tabla de la consigna
    'addiu': 0b001001,    # mismo codigo que addi
    'slti': 0b001010,
    'andi': 0b001100,
    'ori':  0b001101,
}

TIPO_I_MEM = {            # op $rt, offset($rs)
    'lw': 0b100011,
    'sw': 0b101011,
}

TIPO_I_BRANCH = {         # op $rs, $rt, etiqueta
    'beq': 0b000100,
    'bne': 0b000101,
}

OP_BGTZ = 0b000111        # bgtz $rs, etiqueta
OP_J    = 0b000010        # j etiqueta

NOMBRES_REG = {
    'zero': 0, 'at': 1, 'v0': 2, 'v1': 3,
    'a0': 4, 'a1': 5, 'a2': 6, 'a3': 7,
    't0': 8, 't1': 9, 't2': 10, 't3': 11, 't4': 12, 't5': 13, 't6': 14, 't7': 15,
    's0': 16, 's1': 17, 's2': 18, 's3': 19, 's4': 20, 's5': 21, 's6': 22, 's7': 23,
    't8': 24, 't9': 25, 'k0': 26, 'k1': 27, 'gp': 28, 'sp': 29, 'fp': 30, 'ra': 31,
}


class ErrorEnsamblador(Exception):
    pass


# ---------------------------------------------------------------------------
# Lectura de operandos
# ---------------------------------------------------------------------------

def registro(texto, n):
    t = texto.strip().lower()
    if not t.startswith('$'):
        raise ErrorEnsamblador(f"linea {n}: se esperaba un registro y llego '{texto}'")
    nombre = t[1:]
    if nombre.isdigit() and 0 <= int(nombre) <= 31:
        return int(nombre)
    if nombre in NOMBRES_REG:
        return NOMBRES_REG[nombre]
    raise ErrorEnsamblador(f"linea {n}: registro invalido '{texto}'")


def numero(texto, n):
    t = texto.strip().lstrip('#').strip()
    try:
        if re.fullmatch(r'[+-]?\d+', t):
            return int(t, 10)
        return int(t, 0)
    except ValueError:
        raise ErrorEnsamblador(f"linea {n}: numero invalido '{texto}'")


def en_rango(valor, minimo, maximo, que, n):
    if not minimo <= valor <= maximo:
        raise ErrorEnsamblador(
            f"linea {n}: {que} = {valor} esta fuera de rango [{minimo}, {maximo}]")
    return valor


def cuantos(ops, esperados, mnem, n):
    if len(ops) != esperados:
        raise ErrorEnsamblador(
            f"linea {n}: '{mnem}' lleva {esperados} operandos y tiene {len(ops)}")


# ---------------------------------------------------------------------------
# Separar cada renglon en etiquetas, mnemonico y operandos
# ---------------------------------------------------------------------------

def quitar_comentario(texto):
    for marca in ('//', ';'):
        pos = texto.find(marca)
        if pos != -1:
            texto = texto[:pos]
    # '#' es comentario, salvo cuando va pegado a un numero (#4, #-8), que es
    # la forma en que la diapositiva 26 escribe el offset
    m = re.search(r'#(?![+-]?\d)', texto)
    if m:
        texto = texto[:m.start()]
    return texto.strip()


def separar(texto):
    etiquetas = []
    while True:
        m = re.match(r'\s*([A-Za-z_]\w*)\s*:(.*)$', texto)
        if not m:
            break
        etiquetas.append(m.group(1))
        texto = m.group(2)
    texto = texto.strip()
    if not texto:
        return etiquetas, None, []
    partes = texto.split(None, 1)
    mnem = partes[0].lower()
    ops = [o.strip() for o in partes[1].split(',')] if len(partes) > 1 else []
    return etiquetas, mnem, ops


# ---------------------------------------------------------------------------
# Formatos de instruccion
# ---------------------------------------------------------------------------

def formato_r(rs, rt, rd, funct):
    return (0 << 26) | (rs << 21) | (rt << 16) | (rd << 11) | (0 << 6) | funct


def formato_i(op, rs, rt, imm):
    return (op << 26) | (rs << 21) | (rt << 16) | (imm & 0xFFFF)


def formato_j(op, index):
    return (op << 26) | (index & 0x3FFFFFF)


def campos(palabra, tipo):
    b = f"{palabra:032b}"
    if tipo == 'R':
        return f"{b[0:6]} {b[6:11]} {b[11:16]} {b[16:21]} {b[21:26]} {b[26:32]}"
    if tipo == 'I':
        return f"{b[0:6]} {b[6:11]} {b[11:16]} {b[16:32]}"
    return f"{b[0:6]} {b[6:32]}"


# ---------------------------------------------------------------------------
# Traduccion de una instruccion
# ---------------------------------------------------------------------------

def etiqueta_o_numero(op_txt, etiquetas, n):
    """Regresa (es_etiqueta, valor)."""
    if op_txt in etiquetas:
        return True, etiquetas[op_txt]
    if re.fullmatch(r'[A-Za-z_]\w*', op_txt):
        raise ErrorEnsamblador(f"linea {n}: la etiqueta '{op_txt}' no esta definida")
    return False, numero(op_txt, n)


def destino_branch(op_txt, pc, etiquetas, n):
    """Offset de un branch: cuantas instrucciones brinca desde PC + 4."""
    es_etiqueta, valor = etiqueta_o_numero(op_txt, etiquetas, n)
    offset = (valor - (pc + 4)) // 4 if es_etiqueta else valor
    return en_rango(offset, -32768, 32767, 'offset del branch', n)


def traducir(mnem, ops, pc, etiquetas, n):
    """Regresa (palabra de 32 bits, tipo de formato)."""

    if mnem == 'nop':
        cuantos(ops, 0, mnem, n)
        return 0, 'R'

    if mnem in TIPO_R:                          # add $rd, $rs, $rt
        cuantos(ops, 3, mnem, n)
        rd, rs, rt = (registro(o, n) for o in ops)
        return formato_r(rs, rt, rd, TIPO_R[mnem]), 'R'

    if mnem in TIPO_I_ARIT:                     # addi $rt, $rs, imm
        cuantos(ops, 3, mnem, n)
        rt, rs = registro(ops[0], n), registro(ops[1], n)
        imm = numero(ops[2], n)
        if mnem in ('andi', 'ori'):
            # andi y ori extienden con ceros: el inmediato va de 0 a 65535
            en_rango(imm, 0, 65535, f'inmediato de {mnem}', n)
        else:
            en_rango(imm, -32768, 32767, f'inmediato de {mnem}', n)
        return formato_i(TIPO_I_ARIT[mnem], rs, rt, imm), 'I'

    if mnem == 'li':                            # li $rt, imm  ->  addi $rt, $0, imm
        cuantos(ops, 2, mnem, n)
        rt = registro(ops[0], n)
        imm = en_rango(numero(ops[1], n), -32768, 32767, 'inmediato de li', n)
        return formato_i(TIPO_I_ARIT['addi'], 0, rt, imm), 'I'

    if mnem in TIPO_I_MEM:
        if len(ops) == 2:                       # lw $rt, offset($rs)
            m = re.fullmatch(r'(.*)\(\s*(\$\w+)\s*\)', ops[1].strip())
            if not m:
                raise ErrorEnsamblador(f"linea {n}: se esperaba offset($rs) y llego '{ops[1]}'")
            offset = numero(m.group(1), n) if m.group(1).strip() else 0
            rs = registro(m.group(2), n)
        elif len(ops) == 3:                     # lw $rt, $rs, #offset
            rs = registro(ops[1], n)
            offset = numero(ops[2], n)
        else:
            raise ErrorEnsamblador(f"linea {n}: '{mnem}' lleva 2 o 3 operandos")
        rt = registro(ops[0], n)
        en_rango(offset, -32768, 32767, 'offset', n)
        return formato_i(TIPO_I_MEM[mnem], rs, rt, offset), 'I'

    if mnem in TIPO_I_BRANCH:                   # beq $rs, $rt, etiqueta
        cuantos(ops, 3, mnem, n)
        rs, rt = registro(ops[0], n), registro(ops[1], n)
        offset = destino_branch(ops[2], pc, etiquetas, n)
        return formato_i(TIPO_I_BRANCH[mnem], rs, rt, offset), 'I'

    if mnem == 'bgtz':                          # bgtz $rs, etiqueta  (rt = 0)
        cuantos(ops, 2, mnem, n)
        rs = registro(ops[0], n)
        offset = destino_branch(ops[1], pc, etiquetas, n)
        return formato_i(OP_BGTZ, rs, 0, offset), 'I'

    if mnem == 'j':                             # j etiqueta
        cuantos(ops, 1, mnem, n)
        es_etiqueta, direccion = etiqueta_o_numero(ops[0], etiquetas, n)
        if direccion % 4:
            raise ErrorEnsamblador(f"linea {n}: la direccion de j debe ser multiplo de 4")
        if (direccion >> 28) != ((pc + 4) >> 28):
            raise ErrorEnsamblador(
                f"linea {n}: el destino de j ({direccion}) esta fuera de la region de 256 MiB de PC + 4")
        return formato_j(OP_J, direccion // 4), 'J'

    raise ErrorEnsamblador(f"linea {n}: instruccion desconocida '{mnem}'")


# ---------------------------------------------------------------------------
# Riesgos del pipeline
# ---------------------------------------------------------------------------

def registros_usados(palabra):
    """Regresa (registros que lee en ID, registro que escribe en WB o None)."""
    op = palabra >> 26
    rs = (palabra >> 21) & 0x1F
    rt = (palabra >> 16) & 0x1F
    rd = (palabra >> 11) & 0x1F
    if palabra == 0:                                   # nop
        lee, escribe = set(), None
    elif op == 0:                                      # tipo R
        lee, escribe = {rs, rt}, rd
    elif op in TIPO_I_ARIT.values() or op == TIPO_I_MEM['lw']:
        lee, escribe = {rs}, rt
    elif op in (TIPO_I_MEM['sw'],) or op in TIPO_I_BRANCH.values():
        lee, escribe = {rs, rt}, None
    elif op == OP_BGTZ:
        lee, escribe = {rs}, None
    else:                                              # j
        lee, escribe = set(), None
    lee.discard(0)                                     # el $0 nunca cambia
    if escribe == 0:
        escribe = None
    return lee, escribe


def huecos_de_control(palabra):
    """Cuantos nop necesita despues: 3 un branch, 1 un j, 0 lo demas."""
    op = palabra >> 26
    if op in TIPO_I_BRANCH.values() or op == OP_BGTZ:
        return 3
    if op == OP_J:
        return 1
    return 0


def decide(r):
    return 'el j se decide en ID' if r['mnem'] == 'j' else 'el salto se decide en MEM'


def nop_agregado(motivo):
    return {'palabra': 0, 'lee': set(), 'escribe': None, 'agregado': True,
            'texto': 'nop', 'motivo': motivo, 'etiquetas': []}


# ---------------------------------------------------------------------------
# Ensamblado completo
# ---------------------------------------------------------------------------

def ensamblar(lineas, con_nops=True):
    # Pasada 1: separar cada renglon y revisar que todo se pueda traducir
    renglones, pendientes, nombres = [], [], set()
    for n, original in enumerate(lineas, start=1):
        limpio = quitar_comentario(original)
        etqs, mnem, ops = separar(limpio)
        for e in etqs:
            if e in nombres:
                raise ErrorEnsamblador(f"linea {n}: la etiqueta '{e}' esta repetida")
            nombres.add(e)
        pendientes += etqs
        if mnem is not None:
            texto = re.sub(r'^\s*([A-Za-z_]\w*\s*:\s*)+', '', limpio)   # sin la etiqueta
            renglones.append({'n': n, 'mnem': mnem, 'ops': ops, 'texto': texto,
                              'etiquetas': pendientes, 'agregado': False})
            pendientes = []

    provisional = {e: 0 for e in nombres}     # las direcciones reales salen despues
    for r in renglones:
        palabra, _ = traducir(r['mnem'], r['ops'], 0, provisional, r['n'])
        r['lee'], r['escribe'] = registros_usados(palabra)
        r['huecos'] = huecos_de_control(palabra)
        r['es_nop'] = (palabra == 0)

    # Pasada 2: meter los nop donde hay riesgo
    lista, reporte, huecos = [], [], 0
    for r in renglones:
        if r['es_nop']:
            lista.append(r)
            huecos = max(0, huecos - 1)
            continue

        faltan, motivo, nota, linea = 0, '', '', r['n']
        if con_nops:
            if huecos:
                faltan, linea = huecos, control['n']
                motivo = f"{huecos} nop despues de '{control['texto']}'  ({decide(control)})"
                nota = f"hueco del {control['mnem']}"
            for distancia, necesita in ((1, 2), (2, 1)):
                if len(lista) >= distancia:
                    previa = lista[-distancia]
                    usa = previa['escribe']
                    if usa is not None and usa in r['lee'] and necesita > faltan:
                        faltan = necesita
                        motivo = (f"{necesita} nop antes de '{r['texto']}'  "
                                  f"(usa ${usa}, que escribe '{previa['texto']}')")
                        nota = f"riesgo de ${usa}"
                        linea = r['n']
                        break
        for _ in range(faltan):
            lista.append(nop_agregado(nota))
        if faltan:
            reporte.append((linea, faltan, motivo))

        lista.append(r)
        huecos = r['huecos'] if con_nops else 0
        if huecos:
            control = r

    if huecos:                                # un salto como ultima instruccion
        for _ in range(huecos):
            lista.append(nop_agregado(f"hueco del {control['mnem']}"))
        reporte.append((control['n'], huecos,
                        f"{huecos} nop despues de '{control['texto']}'  ({decide(control)})"))

    if len(lista) > TAM_MEMORIA:
        raise ErrorEnsamblador(
            f"el programa ocupa {len(lista)} palabras y la memoria solo tiene {TAM_MEMORIA}")

    # Pasada 3: direcciones finales y traduccion
    etiquetas = {}
    for i, r in enumerate(lista):
        for e in r['etiquetas']:
            etiquetas[e] = 4 * i
    for e in pendientes:                      # etiqueta al final, sin instruccion
        etiquetas[e] = 4 * len(lista)

    resultado = []
    for i, r in enumerate(lista):
        pc = 4 * i
        if r['agregado']:
            resultado.append((pc, 0, 'R', 'nop', r['motivo']))
        else:
            palabra, tipo = traducir(r['mnem'], r['ops'], pc, etiquetas, r['n'])
            resultado.append((pc, palabra, tipo, r['texto'], None))
    return resultado, etiquetas, reporte


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    con_nops = '--con-nops' in sys.argv
    if not args:
        print(__doc__)
        sys.exit(1)

    entrada = args[0]
    salida = args[1] if len(args) > 1 else 'instrucciones.txt'

    with open(entrada, encoding='utf-8') as f:
        lineas = f.read().splitlines()

    try:
        resultado, etiquetas, reporte = ensamblar(lineas, con_nops)
    except ErrorEnsamblador as e:
        print(f"Error: {e}")
        sys.exit(1)

    # Archivo para $readmemb: un byte por renglon, big-endian
    with open(salida, 'w', encoding='utf-8') as f:
        for pc, palabra, tipo, texto, motivo in resultado:
            nota = f'   <- agregado ({motivo})' if motivo else ''
            for k, byte in enumerate(palabra.to_bytes(4, 'big')):
                instruccion = f"   {texto}{nota}" if k == 0 else ""
                f.write(f"{byte:08b}  // {pc + k:3d}: 0x{byte:02X}{instruccion}\n")
        if len(resultado) < TAM_MEMORIA:
            f.write("// --- resto de la memoria: ceros ---\n")
            for _ in range(4 * (TAM_MEMORIA - len(resultado))):
                f.write("0" * 8 + "\n")

    # Listado en pantalla
    print(f"{'Dir':>4}  {'Hex':8}  {'Campos':40}  Instruccion")
    print("-" * 90)
    for pc, palabra, tipo, texto, motivo in resultado:
        nota = '   (agregado)' if motivo else ''
        print(f"{pc:>4}  {palabra:08X}  {campos(palabra, tipo):40}  {texto}{nota}")
    print("-" * 90)
    if etiquetas:
        print("Etiquetas: " + ", ".join(f"{e} = {d}" for e, d in etiquetas.items()))

    agregados = sum(r[1] for r in reporte)
    if not con_nops:
        print("Sin nops agregados: los riesgos los resuelve el hardware (--con-nops para agregarlos).")
    elif reporte:
        print(f"\nNops agregados: {agregados}")
        for n, cuantos_nop, motivo in reporte:
            print(f"  linea {n:>3}: {motivo}")
    print(f"{len(resultado)} palabras escritas en {salida} "
          f"({len(resultado) - agregados} del programa + {agregados} nop agregados), "
          f"{4 * len(resultado)} bytes")


if __name__ == '__main__':
    main()
