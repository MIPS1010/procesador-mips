# Pruebas

Todas las pruebas se reproducen desde la raíz del repo con `do VERIF/correr_pruebas.do` en ModelSim. Cada una es un `.asm` en `VERIF/pruebas/` con su archivo de esperados `.esp`. El banco `tb_prueba.v` corre el programa, compara registros, memoria y error contra el `.esp`, e imprime `PASA` o `FALLA`. El resumen queda en `VERIF/resultados/resumen_pruebas.txt`.

Una sola prueba:

```
vsim work.tb_prueba +programa=VERIF/pruebas/prueba_salto.txt +datos=VERIF/pruebas/datos_isa.txt +esperado=VERIF/pruebas/prueba_salto.esp
run -all
```

Si cambias un `.asm`, regenera las imágenes con `python3 VERIF/generar_imagenes.py`.

## Pruebas de la ISA y de integración

Datos de entrada: `VERIF/pruebas/datos_isa.txt`, las tablas de las diapositivas 26 y 27 (palabras 20 a 30, direcciones 80 a 120).

| Prueba | Qué demuestra | Qué se revisa | Resultado |
|---|---|---|---|
| `prueba_isa` | Un caso por instrucción (las 17) | 22 registros y MD[96] | PASA, 95 ciclos |
| `prueba_zero` | Escrituras a `$zero` | `addi $0,$0,5` y `add $0,...` no cambian `$0`; `$3 = 0 + 7 = 7` | PASA |
| `prueba_extension` | Extensión con signo y con ceros | `addi -1` → −1; `ori 65535` y `andi` → 65535; inmediatos 32767 y −32768; `lw` con desplazamiento −4 | PASA |
| `prueba_memoria` | `lw` y `sw` | Escribe 1234 en la dirección 200 y lo vuelve a leer; lee MD[84] = 120 | PASA |
| `prueba_ramas` | Ramas tomadas y no tomadas, y rama hacia atrás | `beq` y `bgtz` tomadas, `bne` y `beq` no tomadas, un `bne` que regresa 2 veces | PASA |
| `prueba_salto` | `j` que omite instrucciones con efecto visible | Las dos `addi $x, $0, 99` después del `j` no se ejecutan: `$5 = $6 = 0` | PASA |
| `prueba_riesgos` | Dependencias sin nops | Cadena de dependencias, `lw` seguido de su uso y branch con un registro recién calculado; 10 ciclos detenido | PASA |
| `prueba_acceso_invalido` | Acceso de datos inválido | `sw` a la dirección 82: `error = 1`, causa 2; MD[80] sigue en 500 y la instrucción siguiente no escribe | PASA |
| `prueba_pc_invalido` | Búsqueda fuera del programa | `j 1024`, fuera de los 512 bytes: `error = 1`, causa 1; la instrucción anterior sí termina | PASA |

La búsqueda de los cuatro bytes se ve en la traza de cualquier instrucción ([trazas.md](trazas.md)), que muestra `mem[PC..PC+3]` y la palabra que forman. También en la Memory List de `dut/MI/mem`.

## Errores del ensamblador

| Archivo | Mensaje que da |
|---|---|
| `VERIF/pruebas/error_etiqueta.asm` | `Error: linea 4: la etiqueta 'final' no esta definida` |
| `VERIF/pruebas/error_rango.asm` | `Error: linea 3: inmediato de ori = 70000 esta fuera de rango [0, 65535]` |

Se reproducen con `python3 VERIF/generar_imagenes.py`, que guarda los mensajes en `VERIF/resultados/`. También da error con mnemónicos o registros inválidos, etiquetas repetidas, offsets de branch que no caben en 16 bits y `j` fuera de región o desalineado.

## Algoritmo: ordenamiento por selección

Archivo: `SRC/ordenamiento.asm`. Ordena de menor a mayor un arreglo en la memoria de datos y termina en un autosalto (`fin: j fin`) con el resultado ya guardado. Usa un ciclo externo y uno interno, una decisión (`slt` + `beq`), `lw` y `sw`, e instrucciones R (`add`, `slt`), I (`addi`, `lw`, `sw`, `beq`, `bne`) y J (`j`). El `bne` del ciclo interno es la rama hacia atrás.

```
para i = 0 hasta n - 2:
    min = i
    para j = i + 1 hasta n - 1:
        si A[j] < A[min]: min = j
    si min != i: intercambiar A[i] y A[min]
fin: saltar a fin
```

| Dirección de datos | Contenido |
|---|---|
| 0 | n, cuántos números hay |
| 4 + 4k | A[k] |

| Registro | Uso |
|---|---|
| `$1` | n |
| `$2` | dirección de A[i] |
| `$3` | dirección de A[j] |
| `$4` | dirección de A[min] |
| `$5` | dirección justo después del último elemento, 4 + 4n |
| `$6`, `$7` | A[j] y A[min] |
| `$8` | resultado del `slt` |
| `$9` | dirección de A[n−1], límite del ciclo externo |
| `$10` | A[i] viejo, para el intercambio |

| Entrada | Archivo | Datos | Esperado | Observado | Ciclos |
|---|---|---|---|---|---|
| Normal, con negativos y un repetido | `SRC/datos/entrada_normal.txt` | 34, −5, 12, 0, 99, 7, −20, 12 | −20, −5, 0, 7, 12, 12, 34, 99 | −20, −5, 0, 7, 12, 12, 34, 99 | 609 |
| Borde: un solo elemento | `SRC/datos/entrada_borde.txt` | 42 | 42 (el ciclo no da ni una vuelta) | 42 | 20 |
| Orden inverso (más intercambios) | `SRC/datos/entrada_inversa.txt` | 60, 50, 40, 30, 20, 10 | 10, 20, 30, 40, 50, 60 | 10, 20, 30, 40, 50, 60 | 341 |

La columna Observado sale de `VERIF/resultados/resumen_pruebas.txt`. Los negativos de la entrada normal comprueban que `slt` compara con signo.

Para otra entrada: `python3 SRC/generar_datos.py SRC/datos/mi_entrada.txt 5 -3 8` y `vsim work.DatapathSegmentado_TB +datos=SRC/datos/mi_entrada.txt`.

## Cómo sabemos que las pruebas sí detectan fallas

Se rompió a propósito una parte del procesador y se volvió a correr la prueba que la cubre. En los cuatro casos dio `FALLA`:

| Se rompió | Prueba | Resultado |
|---|---|---|
| Unidad de riesgos (`detener` siempre en 0) | `prueba_riesgos` | FALLA, 6 de 9 revisiones |
| Descarte después del `j` | `prueba_salto` | FALLA, 1 de 5 |
| Extensión con ceros | `prueba_extension` | FALLA, 2 de 9 |
| Paro por acceso inválido | `prueba_acceso_invalido` | FALLA, 1 de 5 |
