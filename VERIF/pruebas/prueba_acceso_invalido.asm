# Prueba: acceso de datos invalido. sw a la direccion 82 (no es multiplo de 4):
# el procesador se detiene, la memoria no cambia y lo que sigue no se ejecuta.
        addi $1, $0, 82         # direccion desalineada
        addi $2, $0, 5
        sw   $2, 0($1)          # INVALIDO: aqui se detiene
        addi $3, $0, 9          # ya no escribe: el procesador esta detenido
fin:    j    fin
