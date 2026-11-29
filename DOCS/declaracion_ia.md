# Declaración de uso de IA

Cubre la parte del procesador, a cargo de Leonardo Campos Flores. La parte del simulador web la declara VictorCarreon309.

**Herramienta:** Claude (Anthropic), en chat.

| Módulo o archivo | Para qué se usó | Qué se incorporó | Qué se descartó o cambió | Cómo se comprobó |
|---|---|---|---|---|
| Bloques básicos (`Mux2a1`, `Mux2a1_5`, `Sumador`, `SignExt`), `PC`, `ALU`, `ALUControl`, `UnidadControl`, `BancoRegistro` | Generar el código a partir del diagrama de la diapositiva 17 | Los módulos, transcritos a mano en ModelSim y adaptados a los nombres de puertos del equipo | `parameter` y el módulo ShiftLeft2, porque no se vieron en clase; los cambió Leonardo por muxes de ancho fijo y una concatenación | Compilar sin warnings y comparar los valores finales del programa de prueba contra los esperados |
| Buffers `IF_ID`, `ID_EX`, `EX_MEM`, `MEM_WB` | Generar los registros entre etapas según la figura 2; después agregar habilitación, limpieza y bit de válido | Los cuatro buffers | — | Mismos resultados que la versión de ciclo único (96 valores iguales); pruebas autoverificables |
| `DatapathSegmentado.v` | Revisar la conexión escrita por el equipo y, al final, agregar el control del pipeline | La detección de 3 errores de conexión (AW, `en_BR`, orden del grupo WB), que Leonardo corrigió; la versión final con riesgos y paro | La primera idea de resolver los saltos con nops, cambiada por descarte en hardware | Simulación en ModelSim; ventana Wave; pruebas |
| `UnidadRiesgos.v` y paro por error | Diseñar la detección de dependencias, el descarte en los saltos y el paro | Los módulos y su lógica | No se agregó unidad de adelantamiento (forwarding), para quedarse con el diagrama de la consigna | `prueba_riesgos`, `prueba_salto`, `prueba_acceso_invalido`, `prueba_pc_invalido`; prueba de mutación: con cada parte rota, su prueba falla |
| Memorias (`MemoriaROM.v`, `MemoriaRAM.v`) | Pasar a memoria de instrucciones por bytes (big-endian) y memoria de datos con dirección de byte | Los dos módulos | — | Trazas (bytes contra palabra) y pruebas |
| `decodificador.py`, `generar_datos.py`, `VERIF/generar_imagenes.py` | Escribir el ensamblador y las herramientas para generar imágenes | Los tres scripts | La inserción automática de nops quedó como opción (`--con-nops`) al pasar los riesgos a hardware | Salida comparada a mano con la codificación de la consigna (por ejemplo, `addiu $1, $0, 5` → `0x24010005`); pruebas de error |
| `ordenamiento.asm` y las tres entradas | Escribir el algoritmo que eligió el equipo | El programa y sus datos | — | Las tres entradas dan el resultado esperado |
| Pruebas (`VERIF/pruebas`, `tb_prueba.v`, `tb_traza.v`, scripts `.do`) | Escribir las pruebas que pide la consigna y los bancos de prueba | Todo | — | 12 de 12 pasan; las de mutación fallan donde deben |
| Documentación (`README.md`, `DOCS/`) | Redactar el README, la arquitectura, las tablas, las pruebas, las trazas, el cronograma y el registro de acuerdos | Los textos, revisados por Leonardo | — | Cada dato comparado contra el código y la simulación |
| Ficha individual (`DOCS/ficha_individual_Leonardo.md`) | Redactar la traza anotada y la conclusión a partir de lo que Leonardo contó de su corrección | El texto, revisado y ajustado por Leonardo | — | Leonardo reprodujo la traza en ModelSim y revisó la corrección contra su commit `db918d8` |

## Qué hizo Leonardo sin IA

- transcribió a mano en ModelSim la primera versión de los módulos y de los buffers;
- en la versión final (unidad de riesgos, paro por error, pruebas, trazas y documentación) copió los archivos generados con IA, los corrió en ModelSim y comparó sus resultados con los esperados;
- corrió todas las simulaciones y sacó las capturas;
- manejó el repositorio;
- integró los archivos con su compañero y resolvió el conflicto de push;
- decidió resolver los riesgos en hardware y usar el ordenamiento por selección.

Todo lo generado con IA se verificó con simulación y con las pruebas de `VERIF/`. La defensa individual se hace sin IA.
