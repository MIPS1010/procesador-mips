# Reglas comunes del procesador

Las siguen el procesador en Verilog y el simulador web, para que los dos den los mismos resultados con el mismo programa. Si el simulador web se aparta de alguna, hay que anotarlo en el registro de acuerdos.

Acordadas por: _______________ y _______________ · Fecha: ___________

## Instrucciones

| Instrucción | Tipo | Opcode / funct (hex) | Operación | Inmediato |
|---|---|---|---|---|
| `add $rd, $rs, $rt` | R | 00 / 21 | rs + rt | |
| `sub $rd, $rs, $rt` | R | 00 / 23 | rs − rt | |
| `and $rd, $rs, $rt` | R | 00 / 24 | rs AND rt | |
| `or $rd, $rs, $rt` | R | 00 / 25 | rs OR rt | |
| `nor $rd, $rs, $rt` (extra) | R | 00 / 27 | NOT (rs OR rt) | |
| `slt $rd, $rs, $rt` | R | 00 / 2A | 1 si rs < rt con signo | |
| `addi $rt, $rs, imm` (también `addiu`) | I | 09 | rs + imm | con signo, −32768 a 32767 |
| `andi $rt, $rs, imm` (extra) | I | 0C | rs AND imm | con ceros, 0 a 65535 |
| `ori $rt, $rs, imm` | I | 0D | rs OR imm | con ceros, 0 a 65535 |
| `slti $rt, $rs, imm` (extra) | I | 0A | 1 si rs < imm con signo | con signo |
| `lw $rt, desp($rs)` | I | 23 | rt = MD[rs + desp] | con signo |
| `sw $rt, desp($rs)` | I | 2B | MD[rs + desp] = rt | con signo |
| `beq $rs, $rt, etiqueta` | I | 04 | salta si rs = rt | con signo, en palabras |
| `bne $rs, $rt, etiqueta` | I | 05 | salta si rs ≠ rt | con signo, en palabras |
| `bgtz $rs, etiqueta` (extra) | I | 07 | salta si rs > 0 | con signo, en palabras |
| `j etiqueta` | J | 02 | salta a {PC+4[31:28], índice, 00} | |
| `nop` | | 00000000 | no hace nada | |

## Memorias y registros

- Memoria de instrucciones: 512 bytes, un byte por dirección, big-endian. La instrucción es `mem[PC]`, `mem[PC+1]`, `mem[PC+2]`, `mem[PC+3]`, del byte más al menos significativo. El PC inicia en 0.
- Memoria de datos: 256 bytes (64 palabras). La dirección es de byte (rs + desplazamiento), alineada a 4; la palabra es dirección / 4.
- Registros: 32 de 32 bits, todos en 0 al reiniciar. `$0` siempre vale 0 y no se escribe.

## Siguiente PC y riesgos

- Normal: PC + 4.
- Branch (`beq`, `bne`, `bgtz`): destino = PC + 4 + 4 × inmediato. Se decide en MEM.
- `j`: se decide en ID.
- Sin ranura de retardo: al tomar un salto se descartan las instrucciones que entraron detrás; la siguiente que se ejecuta es el destino.
- Dependencias: si la instrucción en ID lee un registro que todavía escribe una instrucción en EX o en MEM, el pipeline se detiene y entra una burbuja. Con la que está en WB no hace falta, porque el banco escribe a la mitad del ciclo y ID ya lee el valor nuevo.

## Paro por error

El procesador se detiene y lo marca si:

- el PC está desalineado o se sale de los 512 bytes;
- un `lw` o `sw` está desalineado o se sale de los 256 bytes.

La instrucción que falla no escribe nada.

## Algoritmo

Ordenamiento por selección, de menor a mayor. Se usa el mismo `.asm` y las mismas tres entradas en los dos: normal (con negativos y un repetido), borde (un solo elemento) y orden inverso.

## Archivos que comparten

- Programa: `SRC/ordenamiento.asm`.
- Entradas: `SRC/datos/entrada_normal.txt`, `entrada_borde.txt` y `entrada_inversa.txt` (también como listas: 34, −5, 12, 0, 99, 7, −20, 12 · 42 · 60, 50, 40, 30, 20, 10).
- Imagen de bytes que genera el ensamblador: `SRC/imagenes/ordenamiento.txt`. La web puede cargar esta misma imagen o ensamblar el `.asm` por su cuenta; en los dos casos los bytes deben salir iguales.

## Resultados para comparar con la web

| Entrada | Resultado | Ciclo del último cambio |
|---|---|---|
| Normal | −20, −5, 0, 7, 12, 12, 34, 99 | 609 |
| Borde | 42 | 20 |
| Inversa | 10, 20, 30, 40, 50, 60 | 341 |
