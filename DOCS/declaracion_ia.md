# Declaración de uso de IA

Parte del procesador, a cargo de Leonardo Campos Flores. La parte del simulador web la declara Victor Carreon.

**Herramienta:** Claude (Anthropic).

| Módulo | Origen y uso de IA | Cómo lo comprobé |
|---|---|---|
| `Sumador`, `Mux2a1`, `Mux2a1_5`, `SignExt`, `PC`, `ALU`, `ALUControl`, `UnidadControl`, `BancoRegistro` y memorias | Vienen de las actividades anteriores del curso. La IA solo me ayudó a adaptarlos a esta consigna: memoria por bytes, códigos de la tabla, extensión con ceros y registros en 0 | Compilación en ModelSim y pruebas de `VERIF/` |
| Buffers `IF_ID`, `ID_EX`, `EX_MEM`, `MEM_WB` y `DatapathSegmentado` | Tema que no se vio en clase. La IA me ayudó a armar los buffers y a ubicar tres errores de conexión, que corregí yo en el commit `db918d8` | Simulación en ModelSim |
| Unidad de riesgos, descarte en saltos y paro por error | Tema que no se vio en clase. La IA me ayudó a diseñarlos | `prueba_riesgos`, `prueba_salto`, `prueba_acceso_invalido` y `prueba_pc_invalido` |
| Ensamblador y ordenamiento | La primera versión del ensamblador es de Victor (commit `86f97c0`). La IA me ayudó a adaptarla a la imagen por bytes y a los códigos de la consigna, y a escribir el ordenamiento y sus tres entradas | Listado comparado con la tabla de la consigna; las tres entradas dan el resultado esperado |
| Pruebas, trazas, README y `DOCS/` | La IA me ayudó a escribirlos y redactarlos a partir de lo que hice | 12 de 12 pruebas pasan en ModelSim; revisé cada dato contra la simulación |

**Lo que descarté:** `parameter` y el módulo ShiftLeft2, porque no se vieron en clase, y la primera versión que resolvía los riesgos con `nop`.

**Lo que hice yo:** armé los módulos a partir de las actividades del curso, transcribí y conecté en ModelSim la primera versión del procesador, corregí las conexiones del datapath, decidí resolver los riesgos en hardware y usar el ordenamiento por selección, corrí todas las simulaciones, saqué las capturas y manejé el repositorio.



## Declaración de uso de IA

Parte correspondiente al simulador web y visualización interactiva ([mips1010.netlify.app](https://mips1010.netlify.app/)), a cargo de **Victor Carreon**. La parte del diseño en hardware la declara Leonardo Campos Flores.

**Herramienta:** Gemini y Antigravity.

| Módulo | Origen y uso de IA | Cómo lo comprobé |
| :--- | :--- | :--- |
| Motor de ejecución MIPS (`Decodificador`, `ALU`, `Registros`, `Memoria`) | Desarrollado desde cero por mí con base en la arquitectura vista en clase. La IA solo se utilizó para **comprobar el funcionamiento** de casos borde y validar el flujo de datos entre etapas. | Ejecución paso a paso de programas de prueba (como ordenamiento y saltos) comparando los valores de los registros contra ModelSim. |
| Depuración y manejo de riesgos (`Stalls`, `Forwarding`, `Branch`) | Lógica base programada por mí. Usé la IA como apoyo para **purgar fallas** de sincronización en los ciclos de reloj y detectar errores de actualización en el *pipeline* al ocurrir saltos. | Pruebas de estrés con instrucciones dependientes consecutivas y verificación visual ciclo por ciclo en la interfaz web. |
| Diagrama de ciclos y visualización (`Timeline`, `Datapath`) | Diseño estructural propio. La IA me asistió para generar la lógica de renderizado del **diagrama de ciclos** y ajustar el posicionamiento responsivo de los bloques visuales. | Inspección visual en distintos navegadores y validación de que cada etapa (`IF`, `ID`, `EX`, `MEM`, `WB`) coincidiera con el ciclo real. |
| Ensamblador integrado y carga de código | Traductor de instrucciones a binario/hexadecimal desarrollado por mí. La IA ayudó a **optimizar expresiones regulares** para limpiar comentarios y detectar errores de sintaxis. | Validación cruzada con el ensamblador del proyecto en hardware y pruebas con código malformado para asegurar mensajes de error claros. |
| Documentación y despliegue (`README` y guía en web) | Redacción base propia; la IA apoyó en estructurar y **pulir la redacción** de las instrucciones de uso y notas técnicas dentro de la interfaz. | Revisión manual de toda la documentación y pruebas de despliegue en producción en Netlify. |

**Lo que descarté:** Sugerencias de la IA para usar librerías externas pesadas de gráficos o *frameworks* complejos para el diagrama de ciclos, optando por una implementación ligera y controlada por mí para mantener el rendimiento del simulador.

**Lo que hice yo:** Diseñé y programé desde cero la arquitectura del simulador web, construí la interfaz de usuario, implementé la lógica de ejecución instrucción por instrucción, conecté la visualización del *datapath* con los estados internos, realicé todas las pruebas de depuración, configuré el repositorio y desplegué la aplicación en Netlify.
