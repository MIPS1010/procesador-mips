# Prueba del ensamblador: una etiqueta que no existe.
# Se espera:  Error: linea 4: la etiqueta 'final' no esta definida
        addi $1, $0, 1
        beq  $1, $0, final
fin:    j    fin
