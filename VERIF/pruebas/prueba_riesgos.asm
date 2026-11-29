# Prueba: dependencias sin nops. La unidad de riesgos detiene el pipeline.
        addi $1, $0, 10
        addi $2, $1, 5          # usa $1 de inmediato: $2 = 15
        add  $3, $2, $1         # usa $2 y $1: $3 = 25
        sw   $3, 0($0)          # MD[0] = 25 (usa $3 de inmediato)
        lw   $4, 0($0)          # $4 = 25
        add  $5, $4, $4         # usa el dato del lw de inmediato: $5 = 50
        beq  $5, $5, sigue      # usa $5 recien calculado; TOMADA
        addi $6, $0, 1          # no se ejecuta
sigue:  addi $7, $5, 1          # $7 = 51
fin:    j    fin
