#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Regenera todas las imagenes de memoria con el decodificador.
Correr desde la raiz del repo:

    python3 VERIF/generar_imagenes.py

  - SRC/ordenamiento.asm            -> SRC/imagenes/ordenamiento.txt
  - VERIF/pruebas/prueba_*.asm      -> VERIF/pruebas/prueba_*.txt
  - VERIF/pruebas/error_*.asm       -> el mensaje de error queda en
                                       VERIF/resultados/error_*.txt
"""
import glob
import os
import subprocess
import sys

DECO = os.path.join('SRC', 'decodificador.py')


def ensamblar(asm, salida):
    r = subprocess.run([sys.executable, DECO, asm, salida], capture_output=True, text=True)
    ultima = r.stdout.strip().splitlines()[-1] if r.stdout.strip() else ''
    print(f"{asm:42} -> {salida}   {ultima}")
    return r


def main():
    if not os.path.exists(DECO):
        print("Corre este script desde la raiz del repo")
        sys.exit(1)
    os.makedirs(os.path.join('SRC', 'imagenes'), exist_ok=True)
    os.makedirs(os.path.join('VERIF', 'resultados'), exist_ok=True)

    ensamblar(os.path.join('SRC', 'ordenamiento.asm'), os.path.join('SRC', 'imagenes', 'ordenamiento.txt'))
    for asm in sorted(glob.glob(os.path.join('VERIF', 'pruebas', 'prueba_*.asm'))):
        ensamblar(asm, asm[:-4] + '.txt')

    # Pruebas de diagnostico del ensamblador: deben fallar con un mensaje claro
    for asm in sorted(glob.glob(os.path.join('VERIF', 'pruebas', 'error_*.asm'))):
        r = subprocess.run([sys.executable, DECO, asm, os.devnull], capture_output=True, text=True)
        nombre = os.path.basename(asm)[:-4] + '.txt'
        destino = os.path.join('VERIF', 'resultados', nombre)
        with open(destino, 'w', encoding='utf-8') as f:
            f.write(f"$ python3 SRC/decodificador.py {asm}\n{r.stdout}")
        print(f"{asm:42} -> {destino}   {r.stdout.strip()}")


if __name__ == '__main__':
    main()
