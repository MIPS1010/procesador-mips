# ===========================================================================
#  Ordenamiento por seleccion, de menor a mayor
#  Proyecto final de Arquitectura de Computadoras - procesador MIPS segmentado
#
#  Pseudocodigo:
#      para i = 0 hasta n - 2:
#          min = i
#          para j = i + 1 hasta n - 1:
#              si A[j] < A[min]: min = j
#          si min != i: intercambiar A[i] y A[min]
#      fin: saltar a fin
#
#  Mapa de datos (memoria de datos, direcciones de byte):
#      0          n, cuantos numeros hay
#      4 + 4k     A[k]
#
#  Mapa de registros:
#      $1   n
#      $2   direccion de A[i]
#      $3   direccion de A[j]
#      $4   direccion de A[min]
#      $5   direccion justo despues del ultimo elemento: 4 + 4n
#      $6   A[j]
#      $7   A[min]
#      $8   resultado del slt
#      $9   direccion de A[n-1], limite del ciclo externo
#      $10  A[i] viejo, para el intercambio
#
#  Punto final: el autosalto "fin". Ahi el arreglo ya esta ordenado en la
#  memoria de datos, en las mismas direcciones.
# ===========================================================================

        lw   $1, 0($0)          # $1 = n
        addi $2, $0, 4          # $2 = &A[0]
        add  $5, $1, $1         # $5 = 2n
        add  $5, $5, $5         # $5 = 4n
        addi $5, $5, 4          # $5 = 4 + 4n
        addi $9, $5, -4         # $9 = &A[n-1]

externo:
        slt  $8, $2, $9         # i < n - 1 ?
        beq  $8, $0, fin        # si no, ya termino
        add  $4, $2, $0         # min = i
        addi $3, $2, 4          # j = i + 1

interno:
        lw   $6, 0($3)          # A[j]
        lw   $7, 0($4)          # A[min]
        slt  $8, $6, $7         # A[j] < A[min] ?  (con signo)
        beq  $8, $0, siguiente  # si no, min no cambia
        add  $4, $3, $0         # min = j
siguiente:
        addi $3, $3, 4          # j = j + 1
        bne  $3, $5, interno    # mientras no pase del ultimo (rama hacia atras)

        beq  $4, $2, avanza     # si min == i no hay que intercambiar
        lw   $10, 0($2)         # A[i]
        lw   $7, 0($4)          # A[min]
        sw   $7, 0($2)          # A[i]   = A[min]
        sw   $10, 0($4)         # A[min] = A[i] viejo
avanza:
        addi $2, $2, 4          # i = i + 1
        j    externo

fin:    j    fin                # autosalto: resultado listo en la memoria
