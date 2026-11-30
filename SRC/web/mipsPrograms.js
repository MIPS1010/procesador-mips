/**
 * Colección de programas de prueba MIPS 32-bit para el simulador
 * Incluye el programa completo del proyecto (17 instrucciones) y ejemplos MIPS 101
 */

const PROGRAMAS_MIPS = {
    'proyecto_completo': {
        nombre: '1. Programa de prueba (17 instrucciones)',
        descripcion: 'Ejecuta las 17 instrucciones del set con valores iniciales de las diapositivas 26-28. Incluye ciclo acumulador y comprobación de saltos.',
        codigo: `# ===========================================================================
#  Programa de prueba - 17 instrucciones
#  Valores iniciales:
#    Banco:   $7=100  $8=125  $9=25  $10=220  $15=20  $16=24
#    Memoria: [21]=120  [23]=45  [24]=780
# ===========================================================================

# ---- Carga de la memoria y operaciones tipo R ----
        lw   $1, 1($15)         # $1  = MD[20+1] = 120
        lw   $2, $15, #3        # $2  = MD[20+3] = 45
        add  $3, $1, $2         # $3  = 120 + 45 = 165
        sub  $4, $1, $2         # $4  = 120 - 45 = 75
        and  $5, $7, $10        # $5  = 100 AND 220 = 68
        or   $6, $7, $10        # $6  = 100 OR 220 = 252
        nor  $18, $7, $10       # $18 = NOR(100, 220) = -253
        slt  $19, $2, $1        # $19 = (45 < 120) = 1

# ---- Tipo I con inmediato ----
        addi $20, $0, 10        # $20 = 10
        andi $21, $8, 15        # $21 = 125 AND 15 = 13
        ori  $22, $9, 64        # $22 = 25 OR 64 = 89
        slti $23, $9, 30        # $23 = (25 < 30) = 1

# ---- Escritura en memoria ----
        sw   $3, 0($16)         # MD[24] = 165 (antes valía 780)
        nop

# ---- Ciclo de diapositiva 28: suma 0 + 1 + ... + 9 ----
        li   $24, 0             # i = 0
ciclo:  beq  $24, $20, fin_ciclo    # si i == 10, termina
        add  $26, $26, $24      # suma = suma + i
        addi $24, $24, 1        # i = i + 1
        j    ciclo

# ---- Saltos condicionales ----
fin_ciclo:
        bne  $24, $20, error    # no salta: i vale 10
        bgtz $18, error         # no salta: $18 es negativo
        bgtz $24, salto         # salta: 10 > 0
        addi $25, $0, 99        # NO se debe ejecutar
salto:  bne  $1, $2, fin        # salta: 120 != 45
error:  addi $25, $0, 77        # solo se ejecuta si algo falla

# ---- Comprobación del sw ----
fin:    lw   $25, 0($16)        # $25 = MD[24] = 165
alto:   j    alto               # fin del programa
`
    },

    'mips101_basico': {
        nombre: '2. MIPS 101: Aritmética y Carga Básica',
        descripcion: 'Demostración elemental de carga de datos (lw), operaciones lógicas/aritméticas (add, sub, and, or) y guardado (sw).',
        codigo: `# ===========================================================================
#  MIPS 101 - Aritmética Elemental y Memoria
#  Demuestra el flujo básico de carga, cómputo y almacenamiento
# ===========================================================================

        # Cargar valores iniciales desde memoria RAM
        lw   $t0, 21($0)        # $t0 = MD[21] = 120
        lw   $t1, 23($0)        # $t1 = MD[23] = 45

        # Operaciones aritméticas y lógicas
        add  $s0, $t0, $t1      # $s0 = 120 + 45 = 165
        sub  $s1, $t0, $t1      # $s1 = 120 - 45 = 75
        and  $s2, $t0, $t1      # $s2 = 120 AND 45 = 40
        or   $s3, $t0, $t1      # $s3 = 120 OR 45 = 125

        # Guardar resultados en memoria
        sw   $s0, 32($0)        # MD[32] = 165
        sw   $s1, 33($0)        # MD[33] = 75
fin:    j    fin
`
    },

    'mips101_ciclo': {
        nombre: '3. MIPS 101: Bucle Acumulativo (Suma 1..N)',
        descripcion: 'Implementa un ciclo de suma acumulada con instrucción beq y saltos incondicionales j.',
        codigo: `# ===========================================================================
#  MIPS 101 - Ciclo / Loop Acumulador
#  Calcula: suma = 1 + 2 + 3 + 4 + 5 = 15
# ===========================================================================

        addi $s0, $0, 0         # $s0 = suma acumulada = 0
        addi $t0, $0, 1         # $t0 = contador i = 1
        addi $t1, $0, 6         # $t1 = límite = 6 (cuando i == 6 salimos)

bucle:  beq  $t0, $t1, fin      # si i == 6, salir del bucle
        add  $s0, $s0, $t0      # suma = suma + i
        addi $t0, $t0, 1        # i = i + 1
        j    bucle

fin:    sw   $s0, 10($0)        # Guardar resultado 15 en MD[10]
alto:   j    alto
`
    },

    'mips101_saltos': {
        nombre: '4. MIPS 101: Saltos Condicionales (beq, bne, bgtz)',
        descripcion: 'Verifica la evaluación correcta de condiciones de salto en la etapa MEM.',
        codigo: `# ===========================================================================
#  MIPS 101 - Demostración de Ramificaciones
#  Comprueba beq, bne y bgtz
# ===========================================================================

        addi $t0, $0, 50
        addi $t1, $0, 50
        addi $t2, $0, -10

        # Caso 1: beq debe saltar (50 == 50)
        beq  $t0, $t1, paso1
        addi $v0, $0, 1         # No debe ejecutarse

paso1:  # Caso 2: bne no salta (50 == 50)
        bne  $t0, $t1, error
        addi $v0, $0, 2         # Debe ejecutarse

        # Caso 3: bgtz no salta con negativo (-10 no es > 0)
        bgtz $t2, error

        # Caso 4: bgtz salta con positivo (50 > 0)
        bgtz $t0, exito
        addi $v0, $0, 3         # No debe ejecutarse

error:  addi $v0, $0, 999
        j    fin

exito:  addi $v0, $0, 100       # Éxito en todas las pruebas
fin:    j    fin
`
    },

    'mips101_fibonacci': {
        nombre: '5. MIPS 101: Serie de Fibonacci en Memoria',
        descripcion: 'Genera los primeros 7 términos de Fibonacci y los almacena consecutivamente en la memoria RAM.',
        codigo: `# ===========================================================================
#  MIPS 101 - Generador de Fibonacci
#  Calcula: F(0)=0, F(1)=1, F(2)=1, F(3)=2, F(4)=3, F(5)=5, F(6)=8
#  y los escribe en MD[0..6]
# ===========================================================================

        addi $t0, $0, 0         # a = 0
        addi $t1, $0, 1         # b = 1
        addi $s0, $0, 0         # dirección base de memoria = 0
        addi $t2, $0, 7         # cantidad de números a generar

        sw   $t0, 0($s0)        # MD[0] = 0
        addi $s0, $s0, 1
        sw   $t1, 0($s0)        # MD[1] = 1

bucle_fib:
        addi $t2, $t2, -1
        beq  $t2, $0, fin_fib

        add  $t3, $t0, $t1      # siguiente = a + b
        addi $s0, $s0, 1
        sw   $t3, 0($s0)        # guardar en memoria

        add  $t0, $0, $t1       # a = b
        add  $t1, $0, $t3       # b = siguiente
        j    bucle_fib

fin_fib:
alto:   j    alto
`
    },

    'ejemplo_tipo_r': {
        nombre: '6. Ejemplo Tipo R (add, sub, and, or, nor, slt)',
        descripcion: 'Demuestra todas las instrucciones de formato Tipo R operando sobre registros.',
        codigo: `# ===========================================================================
#  Ejemplo Tipo R - Formato: [op(6) | rs(5) | rt(5) | rd(5) | shamt(5) | funct(6)]
#  Valores iniciales del banco: $7=100, $8=125, $9=25, $10=220
# ===========================================================================

        add  $t0, $7, $9        # $t0 ($8)  = 100 + 25 = 125
        sub  $t1, $10, $7       # $t1 ($9)  = 220 - 100 = 120
        and  $t2, $7, $10       # $t2 ($10) = 100 AND 220 = 68
        or   $t3, $7, $9        # $t3 ($11) = 100 OR 120 = 124 ($9 ya vale 120)
        nor  $t4, $7, $9        # $t4 ($12) = NOR(100, 120) = -125
        slt  $t5, $9, $7        # $t5 ($13) = (120 < 100) ? 1 : 0 -> 0
fin_r:  j    fin_r
`
    },

    'ejemplo_tipo_i': {
        nombre: '7. Ejemplo Tipo I (addi, andi, ori, slti, lw, sw, beq)',
        descripcion: 'Demuestra instrucciones de formato Tipo I: inmediatas, acceso a memoria RAM y salto condicional.',
        codigo: `# ===========================================================================
#  Ejemplo Tipo I - Formato: [op(6) | rs(5) | rt(5) | inmediato(16)]
#  Valores iniciales: $15=20, $16=24, MD[21]=120
# ===========================================================================

        addi $s0, $0, 15        # $s0 = 0 + 15 = 15
        andi $s1, $s0, 7        # $s1 = 15 AND 7 = 7
        ori  $s2, $s1, 8        # $s2 = 7 OR 8 = 15
        slti $s3, $s1, 10       # $s3 = (7 < 10) ? 1 : 0 -> 1
        lw   $s4, 1($15)        # $s4 = MD[20 + 1] = 120
        sw   $s4, 0($16)        # MD[24] = 120
        beq  $s0, $s2, ok_i     # 15 == 15 -> salta a ok_i
        addi $s5, $0, 99        # NO se ejecuta si beq funciona
ok_i:   addi $s5, $0, 1         # $s5 = 1
fin_i:  j    fin_i
`
    },

    'ejemplo_tipo_j': {
        nombre: '8. Ejemplo Tipo J (Saltos incondicionales j)',
        descripcion: 'Demuestra el formato Tipo J [op(6) | target(26)] decidido en etapa ID.',
        codigo: `# ===========================================================================
#  Ejemplo Tipo J - Formato: [op=000010(6) | target(26)]
#  El salto j se resuelve en la etapa ID (lleva 1 NOP de retardo)
# ===========================================================================

        addi $t0, $0, 10        # $t0 = 10
        j    bloque_a           # salta directo a bloque_a

        addi $t0, $0, 999       # instruccion saltada (no se ejecuta)

bloque_b:
        addi $t2, $0, 30        # $t2 = 30
        j    fin_j              # termina

bloque_a:
        addi $t1, $0, 20        # $t1 = 20
        j    bloque_b           # salta hacia atras a bloque_b

fin_j:  j    fin_j
`
    }
};

if (typeof window !== 'undefined') {
    window.PROGRAMAS_MIPS = PROGRAMAS_MIPS;
}
