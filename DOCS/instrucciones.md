# Tabla de instrucciones

Codificación MIPS de la consigna. Las marcadas como extra amplían el conjunto mínimo; cada una está en el ensamblador y tiene su prueba.

| Instrucción | Tipo | Opcode / funct (hex) | Operación | Inmediato | Prueba |
|---|---|---|---|---|---|
| `add $rd, $rs, $rt` | R | 00 / 21 | rd = rs + rt (módulo 2³²) | | isa, riesgos |
| `sub $rd, $rs, $rt` | R | 00 / 23 | rd = rs − rt (módulo 2³²) | | isa |
| `and $rd, $rs, $rt` | R | 00 / 24 | AND bit a bit | | isa |
| `or $rd, $rs, $rt` | R | 00 / 25 | OR bit a bit | | isa |
| `slt $rd, $rs, $rt` | R | 00 / 2A | rd = 1 si rs < rt con signo, si no 0 | | isa, ordenamiento |
| `nor $rd, $rs, $rt` (extra) | R | 00 / 27 | NOT (rs OR rt) | | isa |
| `addi $rt, $rs, imm` | I | 09 | rt = rs + imm (módulo 2³²). También acepta `addiu` | con signo, −32768 a 32767 | isa, extensión |
| `ori $rt, $rs, imm` | I | 0D | OR con el inmediato | con ceros, 0 a 65535 | isa, extensión |
| `andi $rt, $rs, imm` (extra) | I | 0C | AND con el inmediato | con ceros, 0 a 65535 | isa, extensión |
| `slti $rt, $rs, imm` (extra) | I | 0A | rt = 1 si rs < imm con signo | con signo | isa, extensión |
| `lw $rt, desp($rs)` | I | 23 | rt = MD[rs + desp] | con signo | isa, memoria |
| `sw $rt, desp($rs)` | I | 2B | MD[rs + desp] = rt | con signo | isa, memoria |
| `beq $rs, $rt, etiqueta` | I | 04 | salta si rs = rt | con signo, en palabras | isa, ramas |
| `bne $rs, $rt, etiqueta` (extra) | I | 05 | salta si rs ≠ rt | con signo, en palabras | isa, ramas, ordenamiento |
| `bgtz $rs, etiqueta` (extra) | I | 07 | salta si rs > 0 (rt = 0) | con signo, en palabras | isa, ramas |
| `j etiqueta` | J | 02 | PC = {PC+4[31:28], índice, 00} | | isa, salto |
| `nop` | | 00000000 | no hace nada (escribe en `$0`) | | isa |

Pseudoinstrucción del ensamblador: `li $rt, imm` se traduce como `addi $rt, $0, imm`.

El hardware también acepta los códigos 0x20 (`add`), 0x22 (`sub`) y 0x08 (`addi`) de la primera versión. El ensamblador ya genera los de la tabla.

## Campos

| Formato | Campos (del bit 31 al 0) |
|---|---|
| R | opcode (6), rs (5), rt (5), rd (5), shamt (5) = 0, funct (6) |
| I | opcode (6), rs (5), rt (5), inmediato (16) |
| J | opcode (6), índice (26) |

## Siguiente PC

- Secuencial: PC + 4.
- Branch: destino = PC + 4 + 4 × inmediato. El ensamblador calcula el inmediato como (dirección de la etiqueta − (PC + 4)) / 4 y revisa que quepa en 16 bits con signo.
- `j`: {PC+4[31:28], índice, 00}. El ensamblador guarda los bits [27:2] del destino, rechaza destinos que no sean múltiplo de 4 y revisa que el destino esté en la misma región de 256 MiB que PC + 4.
