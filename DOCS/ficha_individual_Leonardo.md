# Ficha individual: Leonardo Campos Flores

**Parte a mi cargo:** el procesador en Verilog, el ensamblador, las pruebas y el repositorio.

## Contribución verificable

- **Commit:** [db918d8 — Corrige conexiones del datapath y ajusta wave.do a los nombres de las señales](https://github.com/MIPS1010/procesador-mips/commit/db918d823ff545aef117e491090c8b6c99181cc2)
- **Qué hice:**
  - transcribí y conecté en ModelSim los módulos, los cuatro buffers y el datapath segmentado, y corregí sus conexiones;
  - en la versión final integré la unidad de riesgos, el paro por error, la memoria por bytes, el ensamblador, el ordenamiento por selección, las pruebas y las trazas;
  - organicé el repositorio en RTL, VERIF, SRC y DOCS.

## Traza anotada

Traza de `add $5, $1, $1`, en la dirección 8 del ordenamiento. Se reproduce con:

```
vsim work.tb_traza +traza=8
run -all
```

| Ciclo | Etapa | Qué pasa |
|---|---|---|
| 3 | IF | `PC = 8`. Lee los bytes `00 21 28 21` y forma la palabra `0x00212821` |
| 4 | ID | Campos: op = 000000, rs = 1, rt = 1, rd = 5, funct = 100001 (`add`). El `lw $1` todavía está en MEM, así que la unidad de riesgos pone `detener = 1`: el `add` se queda en ID y a ID/EX entra una burbuja |
| 5 | ID | El `lw` está en WB y escribe `$1 = 8` en la bajada del reloj. El `add` ya lee `DR1 = DR2 = 8` y pasa a ID/EX con `RegDst = 1`, `ALUOp = 010` y `en_BR = 1` |
| 6 | EX | `ALUctl = 010` (suma): 8 + 8 = 16. Mux2 elige rd, así que el destino es `$5` |
| 7 | MEM | No usa la memoria (`MemRead = MemWrite = 0`); el resultado sigue a MEM/WB |
| 8 | WB | `MemtoReg = 0`: Mux1 deja pasar el resultado de la ALU y se escribe `$5 = 16` |

La salida de ModelSim está en [capturas/05_trazas.png](capturas/05_trazas.png).

Se detiene un solo ciclo porque entre el `lw` y el `add` hay otra instrucción, el `addi`. Si fueran seguidas, serían 2 ciclos. El detalle completo está en [trazas.md](trazas.md).

## Conclusión: la corrección del datapath

Cuando conecté el datapath segmentado, la simulación corría, pero el banco de registros nunca guardaba los resultados y en la Wave la señal `AW_EX` salía en `z`. Con ayuda de la IA ubiqué tres errores de conexión, y los corregí en `DatapathSegmentado.v`:

1. La salida del Mux2, que es el registro destino, iba a un cable `AW_ALU` que no estaba declarado. Verilog lo crea de 1 bit, así que el destino llegaba recortado al buffer EX/MEM, y `AW_EX` se quedaba sin conectar.
2. El grupo WB se armaba como `{MemtoReg, en_BR}`, pero después se leía como `{en_BR, MemtoReg}`, así que las dos señales quedaban cruzadas.
3. El banco usaba como habilitación `en_BR_WB`, que nunca se asignaba: el bit se estaba sacando del buffer de MEM en lugar del de WB.

Lo comprobé volviendo a simular. El programa de prueba terminó con `$3 = 165`, `$25 = 165`, `$26 = 45` y `MD[24] = 165`, que eran los valores esperados.

Aprendí que en un procesador segmentado cada señal de control tiene que viajar con su instrucción y leerse en la etapa correcta. Un bit cruzado en un buffer no marca error al compilar; solo se nota al simular. Desde entonces reviso en la Wave las señales intermedias de cada etapa, como `AW` y `en_BR`, y no solo el resultado final.
