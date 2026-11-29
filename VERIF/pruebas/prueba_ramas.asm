# Prueba: ramas tomadas y no tomadas, y una rama hacia atras.
        addi $1, $0, 5
        addi $2, $0, 5
        beq  $1, $2, b1         # TOMADA (5 = 5)
        addi $10, $0, 1         # no se ejecuta
b1:     bne  $1, $2, malo       # NO tomada (5 = 5)
        addi $11, $0, 1         # si se ejecuta
        bgtz $1, b2             # TOMADA (5 > 0)
        addi $12, $0, 1         # no se ejecuta
b2:     addi $4, $0, 3
atras:  addi $3, $3, 1          # cuenta 1, 2, 3
        bne  $3, $4, atras      # rama hacia atras: tomada 2 veces, no tomada 1
        beq  $1, $0, malo       # NO tomada (5 != 0)
        addi $13, $0, 1         # si se ejecuta
        j    fin
malo:   addi $20, $0, 99        # solo si alguna rama falla
fin:    j    fin
