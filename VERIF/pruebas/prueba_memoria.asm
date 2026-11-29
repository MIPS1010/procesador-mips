# Prueba: lw y sw con direcciones de byte alineadas a 4.
        addi $1, $0, 200        # direccion 200 (palabra 50)
        addi $2, $0, 1234
        sw   $2, 0($1)          # MD[200] = 1234
        lw   $3, 0($1)          # $3 = 1234: lee lo que se acaba de escribir
        sw   $3, 4($1)          # MD[204] = 1234
        lw   $4, 84($0)         # $4 = MD[84] = 120 (dato de la diapositiva 26)
fin:    j    fin
