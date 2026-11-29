# Arquitectura del procesador

Procesador MIPS de 32 bits segmentado en 5 etapas. Cada etapa trabaja con una instrucción distinta en el mismo ciclo, y entre etapas hay un buffer que guarda lo que necesita la siguiente. El diagrama está en [diagrama_datapath.svg](diagrama_datapath.svg).

## Etapas

| Etapa | Qué hace | Módulos |
|---|---|---|
| IF | Lee 4 bytes de la memoria de instrucciones en la dirección del PC y calcula PC + 4. Elige el siguiente PC: PC + 4, destino de `j` o destino de branch | `PC`, `MemoriaInstrucciones` (`MemoriaROM.v`), `Sumador`, `Mux5`, `Mux4` |
| ID | Separa los campos, genera las señales de control, lee dos registros, extiende el inmediato y arma la dirección del `j`. La unidad de riesgos decide si hay que detenerse | `UnidadControl`, `UnidadRiesgos`, `BancoRegistro`, `SignExt` |
| EX | La ALU opera; se elige la entrada B (registro o inmediato) y el registro destino (rt o rd); se calcula la dirección de branch | `Mux3`, `ALUControl`, `ALU`, `Mux2`, `Sumador` |
| MEM | Lee o escribe la memoria de datos y decide si el branch salta (`PCSrc`) | `MemoriaDatos` (`MemoriaRAM.v`) |
| WB | Elige qué se escribe (resultado de la ALU o dato de memoria) y lo escribe en el banco | `Mux1`, `BancoRegistro` |

## Cómo se arma la instrucción (cuatro bytes)

La memoria de instrucciones tiene 512 bytes, uno por dirección. En el mismo ciclo se leen los 4 bytes a partir del PC y se concatenan en big-endian: el de la dirección del PC es el más significativo.

```
Instruccion = { mem[PC], mem[PC+1], mem[PC+2], mem[PC+3] }
```

Ejemplo: el primer `lw $1, 0($0)` del ordenamiento ocupa las direcciones 0 a 3 con `8C 01 00 00`, que forman `0x8C010000`. Como la memoria se lee sin reloj, los 4 bytes están listos en el mismo ciclo de IF. Por eso no hace falta reunirlos en varios ciclos antes de ejecutar.

## Buffers

Los cuatro se escriben en el flanco de subida y tienen las mismas cuatro entradas de control:

| Control | Ancho | Qué hace |
|---|---|---|
| `rst` | 1 | Asíncrono: todo en 0 (equivale a un `nop`) y `valido` en 0 |
| `limpiar` | 1 | Síncrono, tiene prioridad sobre `en`: carga ceros. Se usa para una burbuja o para descartar una instrucción del camino equivocado |
| `en` | 1 | Habilitación: con 1 copia las entradas a las salidas; con 0 las conserva |
| `valido` | 1 | Viaja con la instrucción: 1 si es una instrucción real del programa; 0 en burbujas, descartadas y después del reset |

| Buffer | Campos (ancho en bits) | Total |
|---|---|---|
| IF/ID | `PC_mas4` (32), `Instruccion` (32), `valido` (1) | 65 |
| ID/EX | `WB` (2), `M` (5), `EX` (5), `PC_mas4` (32), `DR1` (32), `DR2` (32), `Ext` (32), `rt` (5), `rd` (5), `valido` (1) | 151 |
| EX/MEM | `WB` (2), `M` (5), `DirBranch` (32), `zero` (1), `ALU_result` (32), `DR2` (32), `Aw` (5), `valido` (1) | 110 |
| MEM/WB | `WB` (2), `Data_out` (32), `ALU_result` (32), `Aw` (5), `valido` (1) | 72 |

La instrucción viaja con su PC + 4 hasta EX, donde hace falta para el destino del branch. Los operandos A/B (`DR1`, `DR2`), el resultado de la ALU (que en `lw`/`sw` es la dirección efectiva) y el dato leído de memoria quedan guardados entre etapas, como pide la consigna.

### Grupos de control

La unidad de control genera las señales en ID, y estas viajan con la instrucción en tres grupos. Cada grupo se queda en la etapa donde se usa:

| Grupo | Bits | Se usa en |
|---|---|---|
| `EX` | `{RegDst, ALUOp[2:0], ALUSrc}` | EX |
| `M` | `{Branch, BranchNE, BranchGTZ, MemRead, MemWrite}` | MEM |
| `WB` | `{en_BR, MemtoReg}` | WB |

`jump` y `ExtCero` se usan en ID mismo y no entran a los buffers.

| Instrucción | RegDst | ALUSrc | ALUOp | MemRead | MemWrite | MemtoReg | en_BR | Branch / NE / GTZ | jump | ExtCero |
|---|---|---|---|---|---|---|---|---|---|---|
| Tipo R | 1 | 0 | 010 | 0 | 0 | 0 | 1 | 0 / 0 / 0 | 0 | 0 |
| `addi` | 0 | 1 | 000 | 0 | 0 | 0 | 1 | 0 / 0 / 0 | 0 | 0 |
| `andi` | 0 | 1 | 011 | 0 | 0 | 0 | 1 | 0 / 0 / 0 | 0 | 1 |
| `ori` | 0 | 1 | 100 | 0 | 0 | 0 | 1 | 0 / 0 / 0 | 0 | 1 |
| `slti` | 0 | 1 | 101 | 0 | 0 | 0 | 1 | 0 / 0 / 0 | 0 | 0 |
| `lw` | 0 | 1 | 000 | 1 | 0 | 1 | 1 | 0 / 0 / 0 | 0 | 0 |
| `sw` | X | 1 | 000 | 0 | 1 | X | 0 | 0 / 0 / 0 | 0 | 0 |
| `beq` | X | 0 | 001 | 0 | 0 | X | 0 | 1 / 0 / 0 | 0 | 0 |
| `bne` | X | 0 | 001 | 0 | 0 | X | 0 | 0 / 1 / 0 | 0 | 0 |
| `bgtz` | X | 0 | 001 | 0 | 0 | X | 0 | 0 / 0 / 1 | 0 | 0 |
| `j` | X | X | X | 0 | 0 | X | 0 | 0 / 0 / 0 | 1 | 0 |

Códigos de la ALU (`ALUctl`, 3 bits): `000` AND, `001` OR, `010` suma, `110` resta, `111` SLT con signo, `100` NOR. Con `ALUOp = 010` el ALU Control decide según el funct.

## Riesgos

**De datos.** La unidad de riesgos compara `rs` y `rt` de la instrucción en ID contra el registro destino de las instrucciones en EX y en MEM. Solo cuentan las que escriben (`en_BR = 1`) y cuyo destino no es `$0`. `rt` solo se compara si la instrucción lo lee (tipo R, `sw`, `beq`, `bne`). Si coincide:

- el PC y el IF/ID se quedan quietos (`en = 0`);
- al ID/EX entra una burbuja (`limpiar = 1`).

Contra WB no se compara: el banco escribe en el flanco de bajada, a la mitad del ciclo, así que la instrucción en ID ya lee el valor nuevo. No hay adelantamiento: una instrucción que usa el resultado de la anterior espera 2 ciclos, y 1 si hay otra instrucción en medio.

**De control (sin ranura de retardo).**

- Un branch se decide en MEM. Si salta (`PCSrc = 1`), se limpian IF/ID, ID/EX y EX/MEM, que traen las tres instrucciones del camino equivocado.
- Un `j` se decide en ID: se limpia IF/ID, que trae la instrucción que ya había entrado.

En los dos casos, la siguiente instrucción que se ejecuta es el destino.

## Paro por error

| Error | Cuándo | Qué hace |
|---|---|---|
| Búsqueda inválida (`causa_error = 01`) | PC no alineado a 4, o PC ≥ 512. No cuenta si en ese ciclo se toma un salto, porque esa instrucción se descarta | Deja de buscar: el PC se queda y a IF/ID entran burbujas. Las instrucciones que ya estaban adentro terminan |
| `lw`/`sw` inválido (`causa_error = 10`) | Dirección no alineada a 4, o ≥ 256 | La memoria no lee ni escribe y todo el pipeline se congela: esa instrucción y las de atrás ya no escriben nada |

En los dos casos la salida `error` queda en 1 hasta el siguiente `rst`. Las pruebas `prueba_pc_invalido` y `prueba_acceso_invalido` lo demuestran.

Limitación: si un branch quedara en los últimos 12 bytes de la memoria, la búsqueda del camino equivocado se saldría de la memoria antes de que el branch se decida. Los programas del proyecto miden menos de 140 bytes, así que no pasa.

## Memorias y archivos de imagen

| Memoria | Tamaño | Organización | Archivo por defecto | Cambiarlo al simular |
|---|---|---|---|---|
| Instrucciones | 512 bytes | 1 byte por dirección, big-endian | `SRC/imagenes/ordenamiento.txt` | `+programa=<archivo>` |
| Datos | 256 bytes = 64 palabras | Por palabras; índice = dirección / 4 | `SRC/datos/entrada_normal.txt` | `+datos=<archivo>` |
| Registros | 32 × 32 bits | En 0 con `rst`; `$0` siempre 0 | — | — |
