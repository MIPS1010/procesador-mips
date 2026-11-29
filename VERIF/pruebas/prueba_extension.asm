# Prueba: extension con signo (addi, lw, slti) y con ceros (andi, ori).
        addi $1, $0, -1         # con signo: $1 = -1 (0xFFFFFFFF)
        ori  $2, $0, 65535      # con ceros: $2 = 65535 (0x0000FFFF)
        andi $3, $1, 65535      # -1 AND 0x0000FFFF = 65535
        addi $4, $0, 32767      # mayor inmediato positivo
        addi $5, $0, -32768     # menor inmediato negativo
        slti $6, $1, 0          # -1 < 0 con signo -> 1
        addi $7, $0, 100
        lw   $8, -4($7)         # desplazamiento negativo: MD[96] = 780
fin:    j    fin
