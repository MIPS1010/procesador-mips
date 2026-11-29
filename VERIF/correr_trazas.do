# Trazas de una instruccion de cada formato, tomadas del ordenamiento con la
# entrada normal. En la consola de ModelSim, desde la raiz del repo:
#     do VERIF/correr_trazas.do
#   +traza=0   lw  $1, 0($0)    (formato I)
#   +traza=8   add $5, $1, $1   (formato R, se detiene un ciclo por riesgo)
#   +traza=92  j   externo      (formato J, descarta la instruccion de atras)
onbreak {resume}
onerror {resume}
foreach pc {0 8 92} {
    vsim -quiet work.tb_traza +traza=$pc
    run -all
    quit -sim
}
