#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera una imagen de la memoria de datos para el ordenamiento: 64 palabras
de 32 bits, una por renglon en binario, lista para $readmemb.

  palabra 0 (direccion 0)          = n, cuantos numeros hay
  palabra 1 en adelante (dir 4...) = los numeros, A[k] en la direccion 4 + 4k

Uso (desde la raiz del repo):
    python3 SRC/generar_datos.py SRC/datos/entrada_normal.txt 34 -5 12 0 99 7 -20 12
"""
import sys

PALABRAS = 64


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    salida = sys.argv[1]
    numeros = [int(x) for x in sys.argv[2:]]
    if len(numeros) > PALABRAS - 1:
        print(f"Error: caben como maximo {PALABRAS - 1} numeros")
        sys.exit(1)
    for x in numeros:
        if not -2**31 <= x < 2**31:
            print(f"Error: {x} no cabe en 32 bits con signo")
            sys.exit(1)
    palabras = [len(numeros)] + numeros
    with open(salida, 'w', encoding='utf-8') as f:
        f.write(f"{len(numeros) & 0xFFFFFFFF:032b}  // dir   0: n = {len(numeros)}\n")
        for k, x in enumerate(numeros):
            f.write(f"{x & 0xFFFFFFFF:032b}  // dir {4 + 4 * k:3d}: A[{k}] = {x}\n")
        f.write("// --- resto de la memoria: ceros ---\n")
        for _ in range(PALABRAS - len(palabras)):
            f.write("0" * 32 + "\n")
    print(f"{salida}: n = {len(numeros)}, datos = {numeros}")


if __name__ == '__main__':
    main()
