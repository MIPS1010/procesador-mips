# Corre todas las pruebas autoverificables y el ordenamiento con sus tres
# entradas. En la consola de ModelSim, con el proyecto en la raiz del repo:
#     do VERIF/correr_pruebas.do
# Antes: Compile All. Si cambiaste algun .asm, primero en la terminal:
#     python3 VERIF/generar_imagenes.py
# Cada prueba imprime ok/FALLA por revision y al final PASA o FALLA.
# El resumen completo queda en VERIF/resultados/resumen_pruebas.txt
onbreak {resume}
onerror {resume}
file delete -force VERIF/resultados/resumen_pruebas.txt
set P VERIF/pruebas

foreach t {isa zero extension memoria ramas salto riesgos acceso_invalido pc_invalido} {
    vsim -quiet work.tb_prueba +programa=$P/prueba_$t.txt +datos=$P/datos_isa.txt +esperado=$P/prueba_$t.esp
    run -all
    quit -sim
}

foreach d {normal borde inversa} {
    vsim -quiet work.tb_prueba +programa=SRC/imagenes/ordenamiento.txt +datos=SRC/datos/entrada_$d.txt +esperado=$P/ordenamiento_$d.esp
    run -all
    quit -sim
}
echo "Listo. Resumen en VERIF/resultados/resumen_pruebas.txt"
