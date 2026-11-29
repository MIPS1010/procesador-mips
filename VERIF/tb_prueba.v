`timescale 1ns/1ns

module tb_prueba();

reg clk_tb;
reg rst_tb;
wire error_tb;
wire [1:0] causa_error_tb;

reg [8*200:1] esperado, programa;
reg [7:0] tipo [0:63];
integer idx [0:63];
integer val [0:63];
integer total, fd, r, k, fallas, ciclos, i, detenciones, ultimo, ciclo;
reg [7:0] t;
reg [8*200:1] linea;
integer a, v, error_esp, causa_esp, fo;

DatapathSegmentado dut (
	.clk(clk_tb),
	.rst(rst_tb),
	.error(error_tb),
	.causa_error(causa_error_tb));

initial clk_tb = 1'b0;
always #10 clk_tb = ~clk_tb;

initial begin detenciones = 0; ultimo = 0; ciclo = 0; end
always @(posedge clk_tb)
if (!rst_tb)
begin
	ciclo = ciclo + 1;
	if (dut.detener && !dut.PCSrc && !dut.congelar) detenciones = detenciones + 1;
	if ((dut.en_BR_WB && dut.AW_WB != 5'd0 && !dut.congelar) ||
	    (dut.MemWrite_MEM && !dut.ErrorDatos_MEM))
		ultimo = ciclo;
end

initial
begin
	if (!$value$plusargs("esperado=%s", esperado)) begin
		$display("Falta +esperado=<archivo .esp>");
		$stop;
	end
	if (!$value$plusargs("programa=%s", programa)) programa = "(por defecto)";
	if (!$value$plusargs("ciclos=%d", ciclos)) ciclos = 800;

	total = 0; error_esp = 0; causa_esp = 0;
	fd = $fopen(esperado, "r");
	if (fd == 0) begin
		$display("No se pudo abrir %0s", esperado);
		$stop;
	end
	while (!$feof(fd)) begin
		r = $fscanf(fd, " %c", t);
		if (r == 1) begin
			if (t == "#")
				r = $fgets(linea, fd);
			else begin
				r = $fscanf(fd, "%d %d", a, v);
				if (t == "E") begin
					error_esp = a; causa_esp = v;
				end else begin
					tipo[total] = t; idx[total] = a; val[total] = v;
					total = total + 1;
				end
			end
		end
	end
	$fclose(fd);

	rst_tb = 1'b1;
	#5;
	rst_tb = 1'b0;
	for (i = 0; i < ciclos; i = i + 1) @(posedge clk_tb);
	#1;

	fo = $fopen("VERIF/resultados/resumen_pruebas.txt", "a");
	fallas = 0;
	$display("=================================================================");
	$fdisplay(fo, "=================================================================");
	$display("Prueba:   %0s", esperado);
	$fdisplay(fo, "Prueba:   %0s", esperado);
	$display("Programa: %0s", programa);
	$fdisplay(fo, "Programa: %0s", programa);
	for (k = 0; k < total; k = k + 1) begin
		if (tipo[k] == "R") begin
			if ($signed(dut.BR.mem[idx[k]]) !== val[k]) begin
				$display("  FALLA  $%0d = %0d, se esperaba %0d", idx[k], $signed(dut.BR.mem[idx[k]]), val[k]);
				$fdisplay(fo, "  FALLA  $%0d = %0d, se esperaba %0d", idx[k], $signed(dut.BR.mem[idx[k]]), val[k]);
				fallas = fallas + 1;
			end else begin
				$display("  ok     $%0d = %0d", idx[k], val[k]);
				$fdisplay(fo, "  ok     $%0d = %0d", idx[k], val[k]);
			end
		end else if (tipo[k] == "M") begin
			if ($signed(dut.MD.mem[idx[k] / 4]) !== val[k]) begin
				$display("  FALLA  MD[%0d] = %0d, se esperaba %0d", idx[k], $signed(dut.MD.mem[idx[k] / 4]), val[k]);
				$fdisplay(fo, "  FALLA  MD[%0d] = %0d, se esperaba %0d", idx[k], $signed(dut.MD.mem[idx[k] / 4]), val[k]);
				fallas = fallas + 1;
			end else begin
				$display("  ok     MD[%0d] = %0d", idx[k], val[k]);
				$fdisplay(fo, "  ok     MD[%0d] = %0d", idx[k], val[k]);
			end
		end
	end
	if (error_tb !== error_esp[0] || (error_esp && causa_error_tb !== causa_esp[1:0])) begin
		$display("  FALLA  error = %0d (causa %0d), se esperaba error = %0d (causa %0d)", error_tb, causa_error_tb, error_esp, causa_esp);
		$fdisplay(fo, "  FALLA  error = %0d (causa %0d), se esperaba error = %0d (causa %0d)", error_tb, causa_error_tb, error_esp, causa_esp);
		fallas = fallas + 1;
	end else begin
		$display("  ok     error = %0d (causa %0d)", error_tb, causa_error_tb);
		$fdisplay(fo, "  ok     error = %0d (causa %0d)", error_tb, causa_error_tb);
	end
	$display("  Ultimo cambio de registro o memoria en el ciclo %0d; %0d ciclos detenido por riesgo", ultimo, detenciones);
	$fdisplay(fo, "  Ultimo cambio de registro o memoria en el ciclo %0d; %0d ciclos detenido por riesgo", ultimo, detenciones);
	if (total == 0) begin
		$display("  FALLA  no se leyo ninguna revision del archivo .esp");
		$fdisplay(fo, "  FALLA  no se leyo ninguna revision del archivo .esp");
		fallas = fallas + 1;
	end
	if (fallas == 0) begin
		$display("RESULTADO: PASA (%0d revisiones)", total + 1);
		$fdisplay(fo, "RESULTADO: PASA (%0d revisiones)", total + 1);
	end else begin
		$display("RESULTADO: FALLA (%0d de %0d revisiones)", fallas, total + 1);
		$fdisplay(fo, "RESULTADO: FALLA (%0d de %0d revisiones)", fallas, total + 1);
	end
	$fclose(fo);
	$stop;
end

endmodule
