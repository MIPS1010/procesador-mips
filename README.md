# Procesador MIPS segmentado

Procesador MIPS de 32 bits con pipeline de 5 etapas, escrito en Verilog y simulado en ModelSim. Un ensamblador en Python convierte el programa en una imagen de memoria; el procesador la carga y la ejecuta. El programa principal es un ordenamiento por selección. El simulador web del equipo muestra la misma ruta de datos en el navegador.

Proyecto final de Arquitectura de Computadoras (CUCEI, Universidad de Guadalajara), modalidad B: simulador web interactivo.

- Versión evaluable: etiqueta [`v1.0`](https://github.com/MIPS1010/procesador-mips/tree/v1.0)
- Simulador web: [mips1010.netlify.app](https://mips1010.netlify.app/)

## Equipo

| Integrante | Parte |
|---|---|
| Leonardo Campos Flores | Procesador en Verilog, versión final del ensamblador (imagen por bytes), pruebas y trazas |
| Victor Carreon | Primera versión del ensamblador, simulador web y sitio del reporte |

## Cómo funciona

Del programa al resultado:

```mermaid
flowchart LR
    A["ordenamiento.asm"] --> B["decodificador.py"]
    B --> C["imagen de memoria<br/>1 byte por renglón"]
    C --> E["Memoria de instrucciones"]
    D["entrada_normal.txt"] --> F["Memoria de datos"]
    E --> P["Procesador<br/>segmentado"]
    F --> P
    P --> R["arreglo ordenado<br/>en la memoria de datos"]
```

El procesador divide cada instrucción en 5 etapas. Entre una etapa y la siguiente hay un buffer que guarda lo que la instrucción necesita para seguir. Así, en cada ciclo hay hasta 5 instrucciones trabajando a la vez, una en cada etapa:

```mermaid
flowchart LR
    IF["<b>IF</b><br/>PC<br/>Memoria de instrucciones<br/>Sumador PC + 4"]
    ID["<b>ID</b><br/>Unidad de control<br/>Banco de registros<br/>Extensión de signo<br/>Unidad de riesgos"]
    EX["<b>EX</b><br/>ALU y ALUControl<br/>Sumador de branch"]
    MEM["<b>MEM</b><br/>Memoria de datos<br/>Decisión del branch"]
    WB["<b>WB</b><br/>Mux1"]
    IF --> B1[["IF/ID"]] --> ID --> B2[["ID/EX"]] --> EX --> B3[["EX/MEM"]] --> MEM --> B4[["MEM/WB"]] --> WB
    WB -. "dato a escribir" .-> ID
    MEM -. "dirección de branch" .-> IF
    ID -. "dirección de j, detener" .-> IF
```

| Etapa | Qué hace |
|---|---|
| IF | Lee los 4 bytes de la instrucción, de `mem[PC]` a `mem[PC+3]`, y calcula PC + 4 |
| ID | Decodifica la instrucción, lee el banco de registros, extiende el inmediato y resuelve el `j` |
| EX | La ALU opera y se calcula la dirección de los branch |
| MEM | Lee o escribe la memoria de datos y decide si el branch se toma |
| WB | Escribe el resultado en el banco de registros |

Las flechas punteadas regresan hacia atrás:
- el dato que se escribe en el banco;
- las direcciones de salto que cambian el PC;
- la señal `detener` de la unidad de riesgos.

## Módulos

| Módulo | Archivo | Etapa | Qué hace |
|---|---|---|---|
| `PC` | `RTL/PC.v` | IF | Guarda la dirección de la instrucción actual |
| `Sumador` | `RTL/Sumador.v` | IF y EX | Suma de 32 bits: PC + 4 y la dirección de branch |
| `MemoriaInstrucciones` | `RTL/MemoriaROM.v` | IF | 512 bytes con el programa |
| `Mux2a1` | `RTL/Mux2a1.v` | Varias | Multiplexor de 32 bits: Mux1, Mux3, Mux4 y Mux5 |
| `Mux2a1_5` | `RTL/Mux2a1_5.v` | EX | Multiplexor de 5 bits: Mux2, el registro destino |
| `IF_ID`, `ID_EX`, `EX_MEM`, `MEM_WB` | `RTL/*.v` | Entre etapas | Buffers del pipeline |
| `UnidadControl` | `RTL/UnidadControl.v` | ID | Saca las señales de control a partir del opcode |
| `BancoRegistro` | `RTL/BancoRegistro.v` | ID y WB | 32 registros de 32 bits |
| `SignExt` | `RTL/SignExt.v` | ID | Extiende el inmediato de 16 a 32 bits |
| `UnidadRiesgos` | `RTL/UnidadRiesgos.v` | ID | Detecta dependencias y detiene el pipeline |
| `ALUControl` | `RTL/ALUControl.v` | EX | Elige la operación de la ALU |
| `ALU` | `RTL/ALU.v` | EX | Hace la operación y dice si el resultado es cero |
| `MemoriaDatos` | `RTL/MemoriaRAM.v` | MEM | 64 palabras de datos |
| `DatapathSegmentado` | `RTL/DatapathSegmentado.v` | Todas | Conecta todo y controla los buffers |

### PC

Registro de 32 bits que guarda la dirección de la instrucción que se está buscando.
- **Reset:** se pone en 0, así que el programa empieza en la dirección 0.
- **Cada flanco de subida:** carga la siguiente dirección, solo si `en = 1`.
- **Con `en = 0`:** conserva su valor. Así se detiene el pipeline cuando hay un riesgo o un error.

### Memoria de instrucciones

Arreglo de 512 bytes: cada dirección guarda un byte. La instrucción de 32 bits se arma juntando 4 bytes en big-endian, es decir, el más significativo en la dirección más baja:

```
Instruccion = {mem[PC], mem[PC+1], mem[PC+2], mem[PC+3]}
```

Por ejemplo, `addiu $t0, $zero, 5` es `0x24080005`, y en las direcciones 0 a 3 se guardan 24, 08, 00 y 05.

Al iniciar, lee el archivo que genera el ensamblador. Por defecto es `SRC/imagenes/ordenamiento.txt`; se cambia con `+programa=<archivo>`.

### Banco de registros

32 registros de 32 bits.

| Puerto | Qué es |
|---|---|
| `AR1`, `AR2` | Registros que se leen (rs y rt) |
| `DR1`, `DR2` | Lo que tienen esos registros |
| `AW` | Registro donde se escribe (rd o rt) |
| `DW` | Dato que se escribe |
| `en_BR` | 1 = escribir |

- **Lectura:** es inmediata, no espera al reloj.
- **`$0`:** siempre se lee como 0 y las escrituras a él se descartan.
- **Reset:** pone los 32 registros en 0.
- **Escritura:** se hace en el **flanco de bajada**, a la mitad del ciclo. Así, en el mismo ciclo en que una instrucción está en WB, la que está en ID ya lee el valor nuevo. Eso ahorra un ciclo de espera en cada dependencia.

### Unidad de control

Recibe el opcode (bits 31 a 26) y saca las señales de control:

| Instrucción | RegDst | ALUSrc | MemtoReg | en_BR | MemRead | MemWrite | Branch | jump | ALUOp | ExtCero |
|---|---|---|---|---|---|---|---|---|---|---|
| Tipo R | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 010 | 0 |
| `lw` | 0 | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 000 | 0 |
| `sw` | 0 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 000 | 0 |
| `beq` | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 001 | 0 |
| `addi` | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 000 | 0 |
| `ori` | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 100 | 1 |
| `j` | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 000 | 0 |

`bne` y `bgtz` funcionan igual que `beq`, pero con sus propias señales, `BranchNE` y `BranchGTZ`.

Las señales viajan con su instrucción en tres grupos:
- **WB** = {en_BR, MemtoReg};
- **M** = {Branch, BranchNE, BranchGTZ, MemRead, MemWrite};
- **EX** = {RegDst, ALUOp, ALUSrc}.

Cada grupo se queda en la etapa donde se usa.

### Extensión de signo

Convierte el inmediato de 16 bits en uno de 32:
- **Con signo** (`addi`, `lw`, `sw`, `beq`): copia el bit 15 hacia arriba, así que `0xFFFD` queda como −3.
- **Con ceros** (`ori` y `andi`, con `ExtCero = 1`): rellena con ceros, así que `0xFFFF` queda como 65535.

### ALU y ALUControl

La ALU recibe A y B de 32 bits y un código de 3 bits que dice qué hacer. También saca `Zero = 1` cuando el resultado es 0; los branch lo usan para comparar.

| ALUControl | Operación | La usan |
|---|---|---|
| 000 | A AND B | `and`, `andi` |
| 001 | A OR B | `or`, `ori` |
| 010 | A + B | `add`, `addi`, `lw`, `sw` |
| 110 | A − B | `sub`, `beq`, `bne`, `bgtz` |
| 111 | 1 si A < B con signo, si no 0 | `slt`, `slti` |
| 100 | NOR | `nor` |

ALUControl decide el código:
- Con `ALUOp` de la unidad de control.
- En tipo R (`ALUOp = 010`), con el campo funct: 21 suma, 23 resta, 24 AND, 25 OR, 27 NOR, 2A SLT.

El `slt` compara con signo para que −20 quede antes que 7 en el ordenamiento.

### Memoria de datos

64 palabras de 32 bits (256 bytes). Recibe una dirección de byte y usa la palabra `direccion / 4`. Escribe en el flanco de subida si `MemWrite = 1`.

Revisa cada acceso: la dirección debe ser múltiplo de 4 y menor que 256. Si no, prende `ErrorDatos`, no lee ni escribe, y el procesador se detiene.

Al iniciar, carga `SRC/datos/entrada_normal.txt`; se cambia con `+datos=<archivo>`.

### Multiplexores y sumadores

| Mux | Lo controla | Con 0 deja pasar | Con 1 deja pasar |
|---|---|---|---|
| Mux5 | `jump` | PC + 4 | Dirección de `j` = {PC+4[31:28], índice, 00} |
| Mux4 | `PCSrc` | Lo que sale de Mux5 | Dirección de branch |
| Mux2 | `RegDst` | rt (tipo I) | rd (tipo R) |
| Mux3 | `ALUSrc` | DR2 (registro) | Inmediato extendido |
| Mux1 | `MemtoReg` | Resultado de la ALU | Dato de la memoria |

- **Sumador del PC:** calcula PC + 4.
- **Sumador de branch:** calcula PC + 4 + inmediato × 4.
- **PCSrc** se calcula en MEM:
    - `beq` salta si `Zero = 1`;
    - `bne`, si `Zero = 0`;
    - `bgtz`, si rs es mayor que 0.

### Buffers

| Buffer | Bits | Qué guarda |
|---|---|---|
| IF/ID | 65 | PC + 4, la instrucción y el bit de válido |
| ID/EX | 151 | Control WB, M y EX (12); PC + 4, DR1, DR2 e inmediato extendido (128); rt y rd (10); válido (1) |
| EX/MEM | 110 | Control WB y M (7); dirección de branch (32); zero (1); resultado de la ALU (32); DR2 (32); registro destino (5); válido (1) |
| MEM/WB | 72 | Control WB (2); dato de memoria (32); resultado de la ALU (32); registro destino (5); válido (1) |

Los cuatro funcionan igual en cada flanco de subida:
- `rst = 1`: todo a 0;
- `limpiar = 1`: todo a 0, es decir, una burbuja que no escribe nada;
- `en = 1`: carga lo que viene de la etapa anterior;
- `en = 0`: conserva lo que tenía.

El bit de válido viaja con la instrucción y dice si es real o una burbuja.

### Unidad de riesgos

Un riesgo de datos pasa cuando una instrucción necesita un registro que otra de más adelante todavía no escribe. La unidad compara rs y rt de la instrucción en ID contra el registro destino de las instrucciones en EX y MEM:

```mermaid
flowchart LR
    A["Instrucción en ID<br/>lee rs o rt"] --> B{"¿EX o MEM<br/>lo escribe?"}
    B -- "no" --> C["Avanza normal"]
    B -- "sí" --> D["detener = 1"]
    D --> E["PC e IF/ID quietos<br/>(en = 0)"]
    D --> F["Burbuja en ID/EX<br/>(limpiar = 1)"]
```

- **Cuándo cuenta:** solo si esa instrucción de adelante sí escribe (`en_BR = 1`) y su destino no es `$0`.
- **Qué registros revisa:** rs se revisa en todas las instrucciones menos `j`. rt solo en tipo R, `sw`, `beq` y `bne`, porque en `addi` y `lw` rt es el destino.
- **Contra WB no compara:** el banco escribe a la mitad del ciclo, así que ya da el valor nuevo.

Ejemplo con el inicio del ordenamiento. El `add` necesita `$1`, que todavía está en el `lw`:

| Instrucción | Ciclo 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| `lw $1, 0($0)` | IF | ID | EX | MEM | WB | | | |
| `addi $2, $0, 4` | | IF | ID | EX | MEM | WB | | |
| `add $5, $1, $1` | | | IF | ID (detenida) | ID | EX | MEM | WB |

- **Ciclo 4:** el `lw` está en MEM, así que el `add` se queda en ID y a EX entra una burbuja.
- **Ciclo 5:** el `lw` escribe `$1` a la mitad del ciclo y el `add` ya lo lee.

La regla: 2 ciclos de espera si la instrucción que escribe va justo antes, 1 si hay otra en medio y 0 si hay dos o más.

### DatapathSegmentado

Es el módulo principal.
- **Entradas:** `clk` y `rst`.
- **Salidas:** `error` y `causa_error`.

Conecta todos los módulos y decide cada ciclo qué hace cada buffer:

| Situación | Qué pasa |
|---|---|
| Riesgo de datos | PC e IF/ID quietos; burbuja en ID/EX |
| `j` en ID | Se limpia IF/ID: se descarta 1 instrucción |
| Branch tomado en MEM | Se limpian IF/ID, ID/EX y EX/MEM: se descartan 3 instrucciones |
| Búsqueda inválida | Ya no se busca; lo que estaba adentro termina |
| Acceso de datos inválido | Se congela todo; la instrucción que falló no escribe |

No hay ranura de retardo: después de un salto, lo siguiente que se ejecuta es el destino. Por eso el programa no necesita `nop`.

## Instrucciones

Formatos, del bit 31 al 0:

```
R  | op (6) | rs (5) | rt (5) | rd (5) | shamt (5) | funct (6) |
I  | op (6) | rs (5) | rt (5) |         inmediato (16)         |
J  | op (6) |                  índice (26)                     |
```

| Tipo | Instrucción | Opcode / funct (hex) |
|---|---|---|
| R | `add`, `sub`, `and`, `or`, `slt` | 00 / 21, 23, 24, 25, 2A |
| I | `addi` (también `addiu`), `ori` | 09, 0D |
| I | `lw`, `sw` | 23, 2B |
| I | `beq` | 04 |
| J | `j` | 02 |

Además: `nor`, `andi`, `slti`, `bne`, `bgtz` y `nop`. Tabla completa en [DOCS/instrucciones.md](DOCS/instrucciones.md).

## Paro por error

- **Búsqueda inválida:** si el PC está desalineado o es ≥ 512, el procesador deja de buscar instrucciones y termina las que ya estaban adentro.
- **Acceso de datos inválido:** si un `lw` o un `sw` usa una dirección desalineada o ≥ 256, se congela todo y esa instrucción no escribe nada.

En los dos casos se prende `error`. `causa_error` dice cuál fue: `01` es búsqueda y `10` es datos.

## Programa: ordenamiento por selección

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
| `$2`, `$3`, `$4` | Direcciones de A[i], A[j] y A[min] |
| `$5` | Dirección justo después del último elemento, 4 + 4n |
| `$6`, `$7` | A[j] y A[min] |
| `$8` | Resultado del `slt` |
| `$9` | Dirección de A[n−1], límite del ciclo externo |
| `$10` | A[i] viejo, para el intercambio |

El arreglo ordenado queda en las mismas direcciones y el programa termina en el autosalto `fin: j fin`. Usa instrucciones R (`add`, `slt`), I (`addi`, `lw`, `sw`, `beq`, `bne`) y J (`j`).

| Entrada | Datos | Resultado | Último cambio |
|---|---|---|---|
| Normal | 34, −5, 12, 0, 99, 7, −20, 12 | −20, −5, 0, 7, 12, 12, 34, 99 | Ciclo 609 |
| Borde (un elemento) | 42 | 42 | Ciclo 20 |
| Inversa | 60, 50, 40, 30, 20, 10 | 10, 20, 30, 40, 50, 60 | Ciclo 341 |

## Carpetas

| Carpeta | Contenido |
|---|---|
| `RTL/` | Verilog del procesador |
| `VERIF/` | Testbench principal, banco autoverificable (`tb_prueba.v`), trazas (`tb_traza.v`), pruebas `.asm` con sus resultados esperados `.esp`, scripts de ModelSim y resultados |
| `SRC/` | Ensamblador (`decodificador.py`), generador de datos, el programa (`ordenamiento.asm`), sus entradas e imagen de memoria, y el simulador web (`web/`) |
| `DOCS/` | Arquitectura, instrucciones, pruebas, trazas, reglas comunes, cronograma, registro de acuerdos, declaración de uso de IA, fichas individuales, diagrama del datapath y capturas |

## Requisitos

- ModelSim Intel FPGA Starter Edition 2020.1
- Python 3, sin bibliotecas extra
- Un navegador, para el simulador web

## Cómo correrlo

Todo se hace desde la raíz del repo: el proyecto de ModelSim va aquí y las rutas de las memorias son relativas a esta carpeta.

**1. Generar la imagen de memoria**

```
python3 SRC/decodificador.py SRC/ordenamiento.asm SRC/imagenes/ordenamiento.txt
```

Imprime el listado con la dirección, la palabra en hex, los campos y la instrucción. Guarda la imagen con un byte por renglón. Para regenerar todas las imágenes (programa y pruebas) de una vez:

```
python3 VERIF/generar_imagenes.py
```

**2. Compilar en ModelSim**

1. File → New → Project, con la raíz del repo como ubicación.
2. Add Existing File con todos los `.v` de `RTL/` y de `VERIF/`.
3. Compile All. Son 20 archivos y deben compilar sin errores.

**3. Cargar y correr el programa**

```
vsim work.DatapathSegmentado_TB
do VERIF/wave.do
run -all
wave zoom full
```

El arreglo ordenado se ve al final de la Wave, en "Arreglo en memoria", y los registros en "Banco de registros". Otro programa u otros datos:

```
python3 SRC/generar_datos.py SRC/datos/mi_entrada.txt 5 -3 8 1
vsim work.DatapathSegmentado_TB +programa=SRC/imagenes/ordenamiento.txt +datos=SRC/datos/mi_entrada.txt
```

**4. Reproducir las pruebas**

```
do VERIF/correr_pruebas.do
```

Corre las 9 pruebas y el ordenamiento con sus 3 entradas. Cada una imprime `RESULTADO: PASA` o `FALLA`, y el resumen queda en `VERIF/resultados/resumen_pruebas.txt`.

**5. Trazas de una instrucción R, I y J**

```
do VERIF/correr_trazas.do
```

Para cualquier otra instrucción: `vsim work.tb_traza +traza=<dirección>` y `run -all`. La traza imprime el PC, los bytes, la palabra, los campos, el control, los buffers y el estado antes y después.

**6. Simulador web**

Abre `SRC/web/index.html` en el navegador, o sírvelo localmente:

```
python3 -m http.server 8000 -d SRC/web
```

y entra a `http://localhost:8000`. Para publicarlo, Netlify lee `netlify.toml` de la raíz y sirve la carpeta `SRC/web`.

## Pruebas

| Prueba | Qué demuestra |
|---|---|
| `prueba_isa` | Un caso por cada instrucción |
| `prueba_zero` | Las escrituras a `$0` se descartan |
| `prueba_extension` | Extensión con signo y con ceros |
| `prueba_memoria` | `lw` y `sw` |
| `prueba_ramas` | Ramas tomadas y no tomadas, y una rama hacia atrás |
| `prueba_salto` | Un `j` que omite instrucciones con efecto visible |
| `prueba_riesgos` | Dependencias sin `nop` |
| `prueba_acceso_invalido` | Un `sw` desalineado detiene el procesador |
| `prueba_pc_invalido` | Una búsqueda fuera de memoria detiene el procesador |
| `error_etiqueta`, `error_rango` | Diagnósticos del ensamblador con número de línea |

Detalle de cada una en [DOCS/pruebas.md](DOCS/pruebas.md).

## Comprobación

Capturas de ModelSim Intel FPGA Starter Edition 2020.1.

**Compilación:** los 20 archivos compilan sin errores.

![Compilación en ModelSim](DOCS/capturas/01_compilacion.png)

**Ordenamiento:** al terminar, el arreglo en memoria queda −20, −5, 0, 7, 12, 12, 34, 99, sin error. En la Wave se ven los intercambios a lo largo del tiempo.

![Ordenamiento en la Wave](DOCS/capturas/02_ordenamiento_wave.png)

**Riesgos y descarte**, de 0 a 800 ns:
- `detener` se prende cada vez que una instrucción necesita un registro que todavía no se escribe, y `en_PC` baja al mismo tiempo;
- cerca de los 760 ns un branch tomado prende `limpiar_IFID`, `limpiar_IDEX` y `limpiar_EXMEM`.

![Riesgos en la Wave](DOCS/capturas/03_riesgos_wave.png)

**Pruebas:** las 12 dan `PASA`. Es el resumen que deja `do VERIF/correr_pruebas.do` en `VERIF/resultados/resumen_pruebas.txt`.

![Resumen de las pruebas](DOCS/capturas/04_pruebas.png)

Salida en ModelSim de las tres entradas del ordenamiento: el último cambio ocurre en los ciclos 609, 20 y 341.

![Pruebas del ordenamiento en ModelSim](DOCS/capturas/04b_pruebas_modelsim.png)

**Trazas:** recorrido por las 5 etapas del `add` (R), que se detiene un ciclo por riesgo, y del `j` (J), que descarta la instrucción que ya había entrado. Las tres trazas completas, con la del `lw` (I), están en `VERIF/resultados/traza_I_lw.txt`, `traza_R_add.txt` y `traza_J_j.txt`.

![Trazas del add y del j](DOCS/capturas/05_trazas.png)

**Ensamblador:** el listado del ordenamiento, con la dirección, la palabra en hex y los campos de cada instrucción, y un error con su número de línea.

![Ensamblador](DOCS/capturas/06_ensamblador.png)

La salida completa de ModelSim, con la compilación, las 12 pruebas y las 3 trazas, está en [VERIF/resultados/modelsim_transcript.txt](VERIF/resultados/modelsim_transcript.txt).
### Capturas del simulador y ensamblador web

El simulador web tiene su propio ensamblador: resuelve los riesgos insertando `nop`, mientras que el procesador en Verilog los resuelve en hardware. Estas capturas se tomaron antes de ajustar el simulador web a las codificaciones de la consigna (`add` 0x21, `sub` 0x23, `addi` 0x09); por eso muestran los códigos anteriores (0x20, 0x22 y 0x08).

- **Ensamblado de instrucciones Tipo R :** Traducción a código máquina de 32 bits para operaciones aritmético-lógicas (`add`, `sub`, `and`, `or`, `nor`, `slt`), mostrando la inserción automática de `NOP` por dependencia de datos en `$9` y retardo tras el salto `j`.
  ![Instrucciones tipo R](DOCS/capturas/01_tipo_%20r.png)

- **Ensamblado de instrucciones Tipo I :** Codificación de instrucciones con operando inmediato, acceso a memoria y salto condicional (`addi`, `andi`, `ori`, `slti`, `lw`, `sw`, `beq`), resolviendo riesgos de datos y de control mediante `NOP` de protección.
  ![Instrucciones tipo I](DOCS/capturas/02_tipo_l.png)

- **Ensamblado de instrucciones Tipo J :** Prueba de saltos incondicionales (`j`) hacia adelante y hacia atrás entre etiquetas (`bloque_a`, `bloque_b`), incluyendo el `NOP` de retardo tras cada salto resuelto en etapa ID.
  ![Instrucciones tipo J](DOCS/capturas/03_tipo_J.png)

- **Ejecución en Ciclo 1 :** Primera instrucción (`0x2008000A`, `addi $t0, $0, 10`) ingresando a la etapa de búsqueda (IF) con `PC = 0x0000` y calculando `PC + 4 = 0x0004`.
  ![Ciclo 1](DOCS/capturas/ciclo_1.png)

- **Ejecución en Ciclo 2 :** Avance de la primera instrucción a decodificación (ID) con extensión de signo del inmediato (`10`), mientras la segunda instrucción (`0x08000007`, `j bloque_a`) entra a búsqueda (IF).
  ![Ciclo 2](DOCS/capturas/ciclo_2.png)

- **Ejecución en Ciclo 5 :** Flujo activo en las cinco etapas del *pipeline* simultáneamente; la primera instrucción alcanza la etapa de escritura (WB) preparando el dato `10` para guardarse en el banco de registros.
  ![Ciclo 5](DOCS/capturas/ciclo_5.png)

- **Estado tras ejecución completa :** Vista final del banco de registros (`$0`–`$31`) y la memoria de datos (RAM de 64 palabras), verificando que el valor `10` (`0x0000000A`) quedó almacenado correctamente en `$8` (`$t0`).
  ![Ejecución completa](DOCS/capturas/ejecucion_completa.png)
## Documentación

- [Arquitectura](DOCS/arquitectura.md) y [diagrama del datapath](DOCS/diagrama_datapath.png)
- [Instrucciones](DOCS/instrucciones.md): codificación y señales de control de cada una
- [Pruebas](DOCS/pruebas.md) y [trazas](DOCS/trazas.md)
- [Reglas comunes](DOCS/reglas_comunes.md): lo que comparten el procesador y el simulador web
- [Cronograma](DOCS/cronograma.md) y [registro de acuerdos](DOCS/registro_acuerdos.md)
- [Declaración de uso de IA](DOCS/declaracion_ia.md)
- [Ficha individual de Leonardo](DOCS/ficha_individual_Leonardo.md)
- [Ficha individual — Victor Carreon](DOCS/Ficha_individual_de_Victor.md)

## Referencias

- Patterson y Hennessy, *Computer Organization and Design*, 5.ª edición, capítulo 4.
- MIPS Technologies, *MIPS32 Architecture for Programmers*, volumen II.
- MIPS 101, Nanyang Technological University.
