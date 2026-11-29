# Prueba del ensamblador: un inmediato fuera de rango.
# Se espera:  Error: linea 3: inmediato de ori = 70000 esta fuera de rango [0, 65535]
        ori  $1, $0, 70000
