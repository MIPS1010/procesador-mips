# Registro de problemas, responsables y acuerdos

| Fecha | Problema o decisión | Responsable | Acuerdo o solución |
|---|---|---|---|
| 11 nov | El profe pide que el procesador tenga buffers entre etapas | Leonardo | Pasar a 5 etapas con IF/ID, ID/EX, EX/MEM y MEM/WB, siguiendo la figura 2 de la consigna |
| 11 nov | Sin adelantamiento, las instrucciones dependientes leen valores viejos | Leonardo | Primera versión: el ensamblador mete los nops necesarios |
| 11 nov | `parameter` y el módulo ShiftLeft2 no se vieron en clase | Leonardo | Se cambian por dos muxes de ancho fijo y una concatenación `{..., 2'b00}` |
| 17 nov | Push rechazado: VictorCarreon309 había subido archivos con el mismo nombre | Los dos | Antes de cada push: `git pull --rebase origin main`. Nunca `git push --force` |
| 17 nov | Archivo `instruciones.txt` (con una c) y `$readmemb` buscando `instrucciones.txt` | Leonardo | Se regenera con el nombre correcto |
| 18 nov | 16 errores de puertos al cargar la simulación (nombres distintos entre módulos y datapath) | Leonardo | Se igualan los nombres en las instancias |
| 18 nov | El banco nunca escribía: `AW_ALU` sin declarar, `en_BR_WB` sin conectar, grupo WB al revés | Leonardo | Corregidas las tres conexiones; los resultados quedan bien |
| 18 nov | Llega la consigna revisada | Los dos | Modalidad web. Leonardo: procesador en Verilog y ensamblador. VictorCarreon309: simulador web y sitio. Algoritmo: ordenamiento por selección |
| 18 nov | ¿Riesgos con nops o en hardware? | Leonardo | En hardware: unidad de detección y descarte en saltos. El programa ya no necesita nops |
| 19 nov | Hay que seguir las mismas reglas en Verilog y en la web | Los dos | `DOCS/reglas_comunes.md` |
| 19–27 nov | La parte del procesador se atrasó | Leonardo | Se integra todo el 28 nov; prioridad a pruebas y algoritmo, que dan más puntos |
| 28 nov | Paro por búsqueda inválida: ¿congelar todo o dejar terminar lo de adentro? | Leonardo | Se deja de buscar y lo que ya estaba adentro termina. En un `lw`/`sw` inválido sí se congela todo |
| 28 nov | ¿Cómo comprobar que las pruebas sirven? | Leonardo | Se rompió a propósito cada parte y su prueba dio FALLA |
| 29 nov | La consigna pide el código que no es Verilog en `SRC` | Leonardo | El simulador web pasa a `SRC/web` y `netlify.toml` publica esa carpeta |
