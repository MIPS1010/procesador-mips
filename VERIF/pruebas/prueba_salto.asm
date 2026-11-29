# Prueba: j sin ranura de retardo. Las instrucciones despues del j
# no tienen efecto: el destino es la siguiente que se ejecuta.
        addi $1, $0, 1
        j    destino
        addi $5, $0, 99         # el j la omite: $5 sigue en 0
        addi $6, $0, 99         # tambien se omite
destino:
        addi $7, $0, 7
fin:    j    fin
