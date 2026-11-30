# Ficha individual: Victor Carreon

**Parte a mi cargo:** el ensamblador en Python (`decodificador.py`), el programa de pruebas (`programa.asm`) y el simulador web del pipeline desplegado en Netlify.


## Contribución verificable

- **Commit:** [86f97c0 — Add files via upload](https://github.com/MIPS1010/procesador-mips/commit/86f97c0ff60a901d440324227aaa187ac3532b76)
- **Qué hice:**
  - escribí un ensamblador en Python (`decodificador.py`) que traduce el programa a binario de 32 bits para cargarlo con `$readmemb`;
  - lo hice aceptar registros por número y por nombre, etiquetas, comentarios, inmediatos en decimal, hexadecimal y binario, y las pseudoinstrucciones `li` y `nop`;
  - hice que reporte los errores con número de línea (registro inválido, etiqueta repetida o indefinida, operando fuera de rango);
  - hice que inserte los NOPs que necesita el pipeline (2 o 1 por dependencia, 3 tras un branch, 1 tras un `j`) y que explique dónde los puso y por qué, con la opción `--sin-nops`;
  - armé `programa.asm`, que ejecuta las 17 instrucciones del set, junto con su imagen binaria.

- **Commit:** [010b652 — Add files via upload](https://github.com/MIPS1010/procesador-mips/commit/010b65202594468ecb996c62c5b34a6c7405c90d)
- **Qué hice:**
  - programé el simulador web de la ruta de datos segmentada de 5 etapas, con controles para reiniciar, avanzar por instrucción o por ciclo, y ejecutar de corrido;
  - hice que muestre PC, bytes, campos, señales de control, los cuatro buffers, registros y memoria de datos;
  - agregué el diagrama de ciclos (Gantt), el registro de eventos y los ejemplos listos para cargar;
  - publiqué el sitio en Netlify.





