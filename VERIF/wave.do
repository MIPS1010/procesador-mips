# Agrega las senales del procesador segmentado a la ventana Wave, ya con
# nombre y radix, separadas por etapa.
# Uso, en la consola de ModelSim (desde la raiz del repo):
#     vsim work.DatapathSegmentado_TB
#     do VERIF/wave.do
#     run -all
#     wave zoom full
onerror {resume}
set T /DatapathSegmentado_TB/dut

add wave -noupdate -divider {Reloj}
add wave -noupdate -label clk /DatapathSegmentado_TB/clk_tb
add wave -noupdate -label rst /DatapathSegmentado_TB/rst_tb

add wave -noupdate -divider {Control del pipeline}
add wave -noupdate -label detener        $T/detener
add wave -noupdate -label limpiar_IFID   $T/limpiar_IFID
add wave -noupdate -label limpiar_IDEX   $T/limpiar_IDEX
add wave -noupdate -label limpiar_EXMEM  $T/limpiar_EXMEM
add wave -noupdate -label en_PC          $T/en_PC
add wave -noupdate -label valido_ID      $T/valido_ID
add wave -noupdate -label valido_EX      $T/valido_EX
add wave -noupdate -label valido_MEM     $T/valido_MEM
add wave -noupdate -label valido_WB      $T/valido_WB
add wave -noupdate -label error          /DatapathSegmentado_TB/error_tb
add wave -noupdate -label causa_error    -radix binary /DatapathSegmentado_TB/causa_error_tb

add wave -noupdate -divider {IF}
add wave -noupdate -label PC           -radix unsigned    $T/PC_IF
add wave -noupdate -label Instruccion  -radix hexadecimal $T/instruccion_IF
add wave -noupdate -label Jump         $T/jump
add wave -noupdate -label PCSrc        $T/PCSrc
add wave -noupdate -label PC_siguiente -radix unsigned    $T/PC_siguiente

add wave -noupdate -divider {ID}
add wave -noupdate -label Instruccion_ID -radix hexadecimal $T/instruccion_ID
add wave -noupdate -label op        -radix binary   $T/op
add wave -noupdate -label rs        -radix unsigned $T/rs
add wave -noupdate -label rt        -radix unsigned $T/rt
add wave -noupdate -label DR1       -radix decimal  $T/DR1_ID
add wave -noupdate -label DR2       -radix decimal  $T/DR2_ID
add wave -noupdate -label Extendido -radix decimal  $T/Ext_ID
add wave -noupdate -label ExtCero   $T/ExtCero
add wave -noupdate -label WB_ID     -radix binary   $T/WB_ID
add wave -noupdate -label M_ID      -radix binary   $T/M_ID
add wave -noupdate -label EX_ID     -radix binary   $T/EX_ID

add wave -noupdate -divider {EX}
add wave -noupdate -label RegDst    $T/RegDst_EX
add wave -noupdate -label ALU_Src   $T/ALUSrc_EX
add wave -noupdate -label ALUOp     -radix binary   $T/ALUOp_EX
add wave -noupdate -label ALUctl    -radix binary   $T/ALUctl
add wave -noupdate -label A         -radix decimal  $T/DR1_EX
add wave -noupdate -label B         -radix decimal  $T/B_ALU
add wave -noupdate -label Resultado -radix decimal  $T/Resultado_EX
add wave -noupdate -label zf        $T/zero_EX
add wave -noupdate -label AW_EX     -radix unsigned $T/AW_EX

add wave -noupdate -divider {MEM}
add wave -noupdate -label Branch     $T/Branch_MEM
add wave -noupdate -label BranchNE   $T/BranchNE_MEM
add wave -noupdate -label BranchGTZ  $T/BranchGTZ_MEM
add wave -noupdate -label MemRead    $T/MemRead_MEM
add wave -noupdate -label MemWrite   $T/MemWrite_MEM
add wave -noupdate -label Address_In -radix unsigned $T/Resultado_MEM
add wave -noupdate -label Data_In    -radix decimal  $T/DR2_MEM
add wave -noupdate -label Data_Out   -radix decimal  $T/Data_out_MEM
add wave -noupdate -label DirBranch  -radix unsigned $T/DirBranch_MEM
add wave -noupdate -label ErrorDatos $T/ErrorDatos_MEM

add wave -noupdate -divider {WB}
add wave -noupdate -label en_BR    $T/en_BR_WB
add wave -noupdate -label MemToReg $T/MemtoReg_WB
add wave -noupdate -label AW       -radix unsigned $T/AW_WB
add wave -noupdate -label DW       -radix decimal  $T/DW

add wave -noupdate -divider {Arreglo en memoria (ordenamiento)}
add wave -noupdate -label {n}    -radix decimal $T/MD/mem\[0\]
add wave -noupdate -label {A[0]} -radix decimal $T/MD/mem\[1\]
add wave -noupdate -label {A[1]} -radix decimal $T/MD/mem\[2\]
add wave -noupdate -label {A[2]} -radix decimal $T/MD/mem\[3\]
add wave -noupdate -label {A[3]} -radix decimal $T/MD/mem\[4\]
add wave -noupdate -label {A[4]} -radix decimal $T/MD/mem\[5\]
add wave -noupdate -label {A[5]} -radix decimal $T/MD/mem\[6\]
add wave -noupdate -label {A[6]} -radix decimal $T/MD/mem\[7\]
add wave -noupdate -label {A[7]} -radix decimal $T/MD/mem\[8\]

# Banco de registros completo (se despliega con el +), para ver en que
# momento cambia cada registro.
add wave -noupdate -divider {Banco de registros}
add wave -noupdate -label {Registros} -radix decimal $T/BR/mem
update
