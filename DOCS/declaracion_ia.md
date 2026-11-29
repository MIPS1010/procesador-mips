# Declaración de uso de IA

Parte del procesador, a cargo de Leonardo Campos Flores. La parte del simulador web la declara Victor Carreon.

**Herramienta:** Claude (Anthropic).

| Módulo | Origen y uso de IA | Cómo lo comprobé |
|---|---|---|
| `Sumador`, `Mux2a1`, `Mux2a1_5`, `SignExt`, `PC`, `ALU`, `ALUControl`, `UnidadControl`, `BancoRegistro` y memorias | Vienen de las actividades anteriores del curso. La IA solo me ayudó a adaptarlos a esta consigna: memoria por bytes, códigos de la tabla, extensión con ceros y registros en 0 | Compilación en ModelSim y pruebas de `VERIF/` |
| Buffers `IF_ID`, `ID_EX`, `EX_MEM`, `MEM_WB` y `DatapathSegmentado` | Tema que no se vio en clase. La IA me ayudó a armar los buffers y a ubicar tres errores de conexión, que corregí yo en el commit `db918d8` | Simulación en ModelSim |
| Unidad de riesgos, descarte en saltos y paro por error | Tema que no se vio en clase. La IA me ayudó a diseñarlos | `prueba_riesgos`, `prueba_salto`, `prueba_acceso_invalido` y `prueba_pc_invalido` |
| Ensamblador y ordenamiento | La IA me ayudó a escribir el ensamblador, el programa y sus tres entradas | Listado comparado con la tabla de la consigna; las tres entradas dan el resultado esperado |
| Pruebas, trazas, README y `DOCS/` | La IA me ayudó a escribirlos y redactarlos a partir de lo que hice | 12 de 12 pruebas pasan en ModelSim; revisé cada dato contra la simulación |

**Lo que descarté:** `parameter` y el módulo ShiftLeft2, porque no se vieron en clase, y la primera versión que resolvía los riesgos con `nop`.

**Lo que hice yo:** armé los módulos a partir de las actividades del curso, transcribí y conecté en ModelSim la primera versión del procesador, corregí las conexiones del datapath, decidí resolver los riesgos en hardware y usar el ordenamiento por selección, corrí todas las simulaciones, saqué las capturas y manejé el repositorio.
