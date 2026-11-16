# ===========================================================================
#  Programa de prueba
#  Ejecuta las 17 instrucciones del set al menos una vez.
#
#  Valores iniciales (tablas de las diapositivas 26 y 27):
#    Banco:   $7=100  $8=125  $9=25  $10=220  $15=20  $16=24
#    Memoria: [21]=120  [23]=45  [24]=780
# ===========================================================================

# ---- Carga de la memoria y operaciones tipo R ----
        lw   $1, 1($15)         # $1  = MD[20+1] = 120
        lw   $2, $15, #3        # $2  = MD[20+3] = 45   (sintaxis de la diapo 26)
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
        sw   $3, 0($16)         # MD[24] = 165   (antes valia 780)
        nop

# ---- Ciclo de la diapositiva 28: suma 0 + 1 + ... + 9 ----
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

# ---- Comprobacion del sw ----
fin:    lw   $25, 0($16)        # $25 = MD[24] = 165
alto:   j    alto               # fin del programa