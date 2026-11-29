# Prueba: busqueda fuera del programa. El j manda el PC a 1024, fuera de los
# 512 bytes de la memoria de instrucciones: el procesador deja de buscar,
# termina lo que ya estaba adentro y se detiene.
        addi $1, $0, 3          # anterior al j: si termina
        j    1024
        addi $2, $0, 9          # el j la descarta
