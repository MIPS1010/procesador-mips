# Prueba: escrituras a $zero. $0 siempre se lee como 0 y descarta escrituras.
        addi $0, $0, 5          # intenta escribir 5 en $0
        add  $1, $0, $0         # $1 = $0 + $0 = 0
        addi $2, $0, 7          # $2 = 7
        add  $0, $2, $2         # intenta escribir 14 en $0
        add  $3, $0, $2         # $3 = 0 + 7 = 7  (si $0 hubiera cambiado daria 21)
fin:    j    fin
