`timescale 1ns/1ns

module tb_traza();

reg clk_tb;
reg rst_tb;
wire error_tb;
wire [1:0] causa_error_tb;
integer pc_traza, etapa, ciclo, destino, dir_mem;
reg [31:0] palabra, antes_reg, antes_mem;
reg [5:0] op_t;
reg es_sw, escribe;

DatapathSegmentado dut (
	.clk(clk_tb),
	.rst(rst_tb),
	.error(error_tb),
	.causa_error(causa_error_tb));

initial clk_tb = 1'b0;
always #10 clk_tb = ~clk_tb;

initial begin
	if (!$value$plusargs("traza=%d", pc_traza)) pc_traza = 0;
	etapa = 0;
	ciclo = 0;
	rst_tb = 1'b1;
	#5;
	rst_tb = 1'b0;
	#4000;
	if (etapa != 6) $display("La instruccion en %0d no termino en 200 ciclos (etapa %0d)", pc_traza, etapa);
	$stop;
end

always @(posedge clk_tb)
if (!rst_tb && etapa != 6)
begin
	ciclo = ciclo + 1;
	case (etapa)
	0, 1: if (dut.PC_IF == pc_traza && !dut.sin_busqueda) begin
		if (etapa == 0) begin
			palabra = dut.instruccion_IF;
			op_t = palabra[31:26];
			es_sw = (op_t == 6'b101011);
			escribe = (op_t == 6'b000000) || (op_t == 6'b100011) || (op_t == 6'b001001) ||
			          (op_t == 6'b001000) || (op_t == 6'b001100) || (op_t == 6'b001101) || (op_t == 6'b001010);
			destino = (op_t == 6'b000000) ? palabra[15:11] : palabra[20:16];
			antes_reg = dut.BR.mem[destino];
			$display("=== Traza de la instruccion en la direccion %0d: 0x%h ===", pc_traza, palabra);
			if (escribe && destino != 0)
				$display("Estado antes: $%0d = %0d", destino, $signed(antes_reg));
		end
		$display("Ciclo %0d  IF   PC = %0d  bytes mem[%0d..%0d] = %h %h %h %h  ->  palabra 0x%h",
			ciclo, dut.PC_IF, dut.PC_IF, dut.PC_IF + 3,
			dut.MI.mem[dut.PC_IF], dut.MI.mem[dut.PC_IF + 1], dut.MI.mem[dut.PC_IF + 2], dut.MI.mem[dut.PC_IF + 3],
			dut.instruccion_IF);
		if (dut.limpiar_IFID) begin
			$display("           descartada: un salto cambio el PC; se espera la siguiente vez");
			etapa = 0;
		end else if (dut.en_IFID) begin
			$display("           IF/ID recibe: PC+4 = %0d, Instruccion = 0x%h, valido = 1", dut.PC_mas4_IF, dut.instruccion_IF);
			etapa = 2;
		end else begin
			$display("           detenida en IF (el pipeline espera por un riesgo)");
			etapa = 1;
		end
	end
	2: begin
		$display("Ciclo %0d  ID   campos: op=%b rs=%0d rt=%0d rd=%0d shamt=%0d funct=%b  inmediato=%0d  index=%0d",
			ciclo, dut.op, dut.rs, dut.rt, dut.rd, dut.instruccion_ID[10:6], dut.instruccion_ID[5:0],
			$signed(dut.Inmediate), dut.Index);
		$display("           control: RegDst=%b jump=%b Branch=%b BranchNE=%b BranchGTZ=%b MemRead=%b MemtoReg=%b ALUOp=%b MemWrite=%b ALUSrc=%b en_BR=%b ExtCero=%b",
			dut.RegDst, dut.jump, dut.Branch, dut.BranchNE, dut.BranchGTZ, dut.MemRead, dut.MemtoReg,
			dut.ALUOp, dut.MemWrite, dut.ALUSrc, dut.en_BR, dut.ExtCero);
		$display("           lee: DR1 = $%0d = %0d, DR2 = $%0d = %0d, Extendido = %0d",
			dut.rs, $signed(dut.DR1_ID), dut.rt, $signed(dut.DR2_ID), $signed(dut.Ext_ID));
		if (dut.PCSrc) begin
			$display("           descartada: un branch anterior se tomo");
			etapa = 0;
		end else if (dut.detener) begin
			$display("           DETENIDA por riesgo: lee un registro que una instruccion en EX o MEM todavia no escribe; a ID/EX entra una burbuja");
		end else begin
			if (dut.jump)
				$display("           j: el siguiente PC es %0d y se descarta la instruccion que ya entro a IF", dut.DirJump);
			$display("           ID/EX recibe: WB=%b M=%b EX=%b PC+4=%0d DR1=%0d DR2=%0d Ext=%0d rt=%0d rd=%0d valido=1",
				dut.WB_ID, dut.M_ID, dut.EX_ID, dut.PC_mas4_ID, $signed(dut.DR1_ID), $signed(dut.DR2_ID),
				$signed(dut.Ext_ID), dut.rt, dut.rd);
			etapa = 3;
		end
	end
	3: begin
		$display("Ciclo %0d  EX   ALU: A = %0d, B = %0d (ALUSrc=%b), ALUctl = %b -> Resultado = %0d, zero = %b; destino AW = %0d (RegDst=%b)",
			ciclo, $signed(dut.DR1_EX), $signed(dut.B_ALU), dut.ALUSrc_EX, dut.ALUctl, $signed(dut.Resultado_EX),
			dut.zero_EX, dut.AW_EX, dut.RegDst_EX);
		$display("           direccion de salto = PC+4 + 4*Ext = %0d", dut.DirBranch_EX);
		if (dut.PCSrc) begin
			$display("           descartada: un branch anterior se tomo");
			etapa = 0;
		end else begin
			$display("           EX/MEM recibe: WB=%b M=%b DirBranch=%0d zero=%b Resultado=%0d DR2=%0d AW=%0d valido=1",
				dut.WB_EX, dut.M_EX, dut.DirBranch_EX, dut.zero_EX, $signed(dut.Resultado_EX),
				$signed(dut.DR2_EX), dut.AW_EX);
			etapa = 4;
		end
	end
	4: begin
		dir_mem = dut.Resultado_MEM;
		$display("Ciclo %0d  MEM  MemRead=%b MemWrite=%b direccion=%0d Data_in=%0d Data_out=%0d ErrorDatos=%b PCSrc=%b",
			ciclo, dut.MemRead_MEM, dut.MemWrite_MEM, dut.Resultado_MEM, $signed(dut.DR2_MEM),
			$signed(dut.Data_out_MEM), dut.ErrorDatos_MEM, dut.PCSrc);
		if (dut.PCSrc) $display("           branch tomado: el PC va a %0d y se limpian IF/ID, ID/EX y EX/MEM", dut.DirBranch_MEM);
		if (es_sw) begin
			antes_mem = dut.MD.mem[dir_mem / 4];
			$display("           sw: MD[%0d] antes = %0d", dir_mem, $signed(antes_mem));
		end
		$display("           MEM/WB recibe: WB=%b Data_out=%0d Resultado=%0d AW=%0d valido=1",
			dut.WB_MEM, $signed(dut.Data_out_MEM), $signed(dut.Resultado_MEM), dut.AW_MEM);
		etapa = 5;
	end
	5: begin
		if (dut.en_BR_WB && dut.AW_WB != 0)
			$display("Ciclo %0d  WB   en_BR=%b MemtoReg=%b  DW = %0d  ->  $%0d (se escribe a la mitad del ciclo)",
				ciclo, dut.en_BR_WB, dut.MemtoReg_WB, $signed(dut.DW), dut.AW_WB);
		else
			$display("Ciclo %0d  WB   en_BR=%b  no escribe ningun registro",
				ciclo, dut.en_BR_WB);
		if (escribe && destino != 0)
			$display("Estado despues: $%0d = %0d (antes %0d)", destino, $signed(dut.BR.mem[destino]), $signed(antes_reg));
		else if (es_sw)
			$display("Estado despues: MD[%0d] = %0d (antes %0d)", dir_mem, $signed(dut.MD.mem[dir_mem / 4]), $signed(antes_mem));
		else
			$display("Estado despues: no escribe registros ni memoria");
		etapa = 6;
	end
	endcase
end

endmodule
