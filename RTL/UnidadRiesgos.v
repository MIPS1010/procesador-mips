`timescale 1ns/1ns

module UnidadRiesgos(
	input [5:0] Op,
	input [4:0] rs,
	input [4:0] rt,
	input [4:0] AW_EX,
	input       en_BR_EX,
	input [4:0] AW_MEM,
	input       en_BR_MEM,
	output      detener
);

wire usa_rs = (Op != 6'b000010);
wire usa_rt = (Op == 6'b000000) | (Op == 6'b101011) | (Op == 6'b000100) | (Op == 6'b000101);

wire choca_EX  = en_BR_EX  && (AW_EX  != 5'd0) &&
                 ((usa_rs && rs == AW_EX)  || (usa_rt && rt == AW_EX));
wire choca_MEM = en_BR_MEM && (AW_MEM != 5'd0) &&
                 ((usa_rs && rs == AW_MEM) || (usa_rt && rt == AW_MEM));

assign detener = choca_EX | choca_MEM;

endmodule
