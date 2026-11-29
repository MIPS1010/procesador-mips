# Trazas de una instrucción de cada formato

Las tres instrucciones son del ordenamiento (`SRC/ordenamiento.asm`) con la entrada normal. Cada traza sigue a la instrucción por IF, ID, EX, MEM y WB. En cada ciclo muestra lo que pasa en su etapa: el PC y los 4 bytes, los campos, las señales de control, lo que entra al siguiente buffer, y el estado antes y después.

Para reproducirlas, desde la raíz del repo en ModelSim:

```
do VERIF/correr_trazas.do
```

O una sola: `vsim work.tb_traza +traza=<dirección>` y luego `run -all`. El ciclo n termina en el flanco de 10 + 20·(n−1) ns, así que en la ventana Wave se compara con el cursor en 20·n − 12 ns.

## Formato I: `lw $1, 0($0)` (dirección 0)

```
=== Traza de la instruccion en la direccion 0: 0x8c010000 ===
Estado antes: $1 = 0
Ciclo 1  IF   PC = 0  bytes mem[0..3] = 8c 01 00 00  ->  palabra 0x8c010000
           IF/ID recibe: PC+4 = 4, Instruccion = 0x8c010000, valido = 1
Ciclo 2  ID   campos: op=100011 rs=0 rt=1 rd=0 shamt=0 funct=000000  inmediato=0  index=65536
           control: RegDst=0 jump=0 Branch=0 BranchNE=0 BranchGTZ=0 MemRead=1 MemtoReg=1 ALUOp=000 MemWrite=0 ALUSrc=1 en_BR=1 ExtCero=0
           lee: DR1 = $0 = 0, DR2 = $1 = 0, Extendido = 0
           ID/EX recibe: WB=11 M=00010 EX=00001 PC+4=4 DR1=0 DR2=0 Ext=0 rt=1 rd=0 valido=1
Ciclo 3  EX   ALU: A = 0, B = 0 (ALUSrc=1), ALUctl = 010 -> Resultado = 0, zero = 1; destino AW = 1 (RegDst=0)
           direccion de salto = PC+4 + 4*Ext = 4
           EX/MEM recibe: WB=11 M=00010 DirBranch=4 zero=1 Resultado=0 DR2=0 AW=1 valido=1
Ciclo 4  MEM  MemRead=1 MemWrite=0 direccion=0 Data_in=0 Data_out=8 ErrorDatos=0 PCSrc=0
           MEM/WB recibe: WB=11 Data_out=8 Resultado=0 AW=1 valido=1
Ciclo 5  WB   en_BR=1 MemtoReg=1  DW = 8  ->  $1 (se escribe a la mitad del ciclo)
Estado despues: $1 = 8 (antes 0)
```

- **Ciclo 1 (IF):** los bytes `8c 01 00 00` de las direcciones 0 a 3 forman la palabra `0x8C010000`. Así se juntan los cuatro bytes en big-endian.
- **Ciclo 2 (ID):** opcode `100011` = `lw`. La unidad de control pone `ALUSrc = 1` (la ALU usa el inmediato), `MemRead = 1` y `MemtoReg = 1` (lo que se escribe viene de memoria), `en_BR = 1` y `RegDst = 0` (el destino es rt = `$1`). En el buffer van `WB = 11`, `M = 00010` y `EX = 00001`.
- **Ciclo 3 (EX):** la ALU suma base + desplazamiento = 0 + 0 = 0. Esa es la dirección efectiva.
- **Ciclo 4 (MEM):** lee la dirección 0, que guarda n = 8.
- **Ciclo 5 (WB):** `MemtoReg = 1` elige el dato de memoria y escribe 8 en `$1`.

## Formato R: `add $5, $1, $1` (dirección 8)

```
=== Traza de la instruccion en la direccion 8: 0x00212821 ===
Estado antes: $5 = 0
Ciclo 3  IF   PC = 8  bytes mem[8..11] = 00 21 28 21  ->  palabra 0x00212821
           IF/ID recibe: PC+4 = 12, Instruccion = 0x00212821, valido = 1
Ciclo 4  ID   campos: op=000000 rs=1 rt=1 rd=5 shamt=0 funct=100001  inmediato=10273  index=2172961
           control: RegDst=1 jump=0 Branch=0 BranchNE=0 BranchGTZ=0 MemRead=0 MemtoReg=0 ALUOp=010 MemWrite=0 ALUSrc=0 en_BR=1 ExtCero=0
           lee: DR1 = $1 = 0, DR2 = $1 = 0, Extendido = 10273
           DETENIDA por riesgo: lee un registro que una instruccion en EX o MEM todavia no escribe; a ID/EX entra una burbuja
Ciclo 5  ID   campos: op=000000 rs=1 rt=1 rd=5 shamt=0 funct=100001  inmediato=10273  index=2172961
           control: RegDst=1 jump=0 Branch=0 BranchNE=0 BranchGTZ=0 MemRead=0 MemtoReg=0 ALUOp=010 MemWrite=0 ALUSrc=0 en_BR=1 ExtCero=0
           lee: DR1 = $1 = 8, DR2 = $1 = 8, Extendido = 10273
           ID/EX recibe: WB=10 M=00000 EX=10100 PC+4=12 DR1=8 DR2=8 Ext=10273 rt=1 rd=5 valido=1
Ciclo 6  EX   ALU: A = 8, B = 8 (ALUSrc=0), ALUctl = 010 -> Resultado = 16, zero = 0; destino AW = 5 (RegDst=1)
           direccion de salto = PC+4 + 4*Ext = 41104
           EX/MEM recibe: WB=10 M=00000 DirBranch=41104 zero=0 Resultado=16 DR2=8 AW=5 valido=1
Ciclo 7  MEM  MemRead=0 MemWrite=0 direccion=16 Data_in=8 Data_out=0 ErrorDatos=0 PCSrc=0
           MEM/WB recibe: WB=10 Data_out=0 Resultado=16 AW=5 valido=1
Ciclo 8  WB   en_BR=1 MemtoReg=0  DW = 16  ->  $5 (se escribe a la mitad del ciclo)
Estado despues: $5 = 16 (antes 0)
```

- **Ciclo 3 (IF):** palabra `0x00212821`. funct `100001` = 0x21, el código de `add` de la consigna.
- **Ciclo 4 (ID):** necesita `$1`, pero el `lw $1` de la dirección 0 todavía está en MEM y no lo ha escrito. La unidad de riesgos pone `detener = 1`: el PC y el IF/ID se quedan quietos y a ID/EX entra una burbuja. Se ve que en este ciclo `$1` todavía vale 0.
- **Ciclo 5 (ID otra vez):** el `lw` ya está en WB y escribe `$1 = 8` en la bajada del reloj, así que el `add` ya lee 8 y avanza. Es un solo ciclo detenido porque entre las dos había otra instrucción.
- **Ciclo 6 (EX):** `ALUOp = 010`, así que el ALU Control mira el funct y elige suma: 8 + 8 = 16. `RegDst = 1`: el destino es rd = `$5`.
- **Ciclo 7 (MEM):** no usa la memoria; el resultado solo pasa.
- **Ciclo 8 (WB):** `MemtoReg = 0` elige el resultado de la ALU y escribe 16 en `$5`.

La "dirección de salto" de EX es la del sumador del branch, que trabaja siempre. En un tipo R no se usa porque `PCSrc` queda en 0.

## Formato J: `j externo` (dirección 92)

```
=== Traza de la instruccion en la direccion 92: 0x08000006 ===
Ciclo 151  IF   PC = 92  bytes mem[92..95] = 08 00 00 06  ->  palabra 0x08000006
           IF/ID recibe: PC+4 = 96, Instruccion = 0x08000006, valido = 1
Ciclo 152  ID   campos: op=000010 rs=0 rt=0 rd=0 shamt=0 funct=000110  inmediato=6  index=6
           control: RegDst=0 jump=1 Branch=0 BranchNE=0 BranchGTZ=0 MemRead=0 MemtoReg=0 ALUOp=000 MemWrite=0 ALUSrc=0 en_BR=0 ExtCero=0
           lee: DR1 = $0 = 0, DR2 = $0 = 0, Extendido = 6
           j: el siguiente PC es 24 y se descarta la instruccion que ya entro a IF
           ID/EX recibe: WB=00 M=00000 EX=00000 PC+4=96 DR1=0 DR2=0 Ext=6 rt=0 rd=0 valido=1
Ciclo 153  EX   ALU: A = 0, B = 0 (ALUSrc=0), ALUctl = 010 -> Resultado = 0, zero = 1; destino AW = 0 (RegDst=0)
           direccion de salto = PC+4 + 4*Ext = 120
           EX/MEM recibe: WB=00 M=00000 DirBranch=120 zero=1 Resultado=0 DR2=0 AW=0 valido=1
Ciclo 154  MEM  MemRead=0 MemWrite=0 direccion=0 Data_in=0 Data_out=0 ErrorDatos=0 PCSrc=0
           MEM/WB recibe: WB=00 Data_out=0 Resultado=0 AW=0 valido=1
Ciclo 155  WB   en_BR=0  no escribe ningun registro
Estado despues: no escribe registros ni memoria
```

- **Ciclo 151 (IF):** bytes `08 00 00 06`. opcode `000010` = `j`, índice 6.
- **Ciclo 152 (ID):** `jump = 1`. La dirección es {PC+4[31:28], índice, 00} = 6 × 4 = 24, la etiqueta `externo`. En el mismo ciclo, el Mux5 manda 24 al PC y se limpia el IF/ID, que traía la instrucción de la dirección 96. Por eso no hay ranura de retardo: lo siguiente que se ejecuta es la instrucción en 24.
- **Ciclos 153 a 155:** el `j` sigue por EX, MEM y WB con todas sus señales en 0. No escribe registros ni memoria.

El `j` no lee registros, así que la unidad de riesgos nunca lo detiene.
