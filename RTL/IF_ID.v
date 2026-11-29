`timescale 1ns/1ns

module IF_ID(
	input clk,
	input rst,
	input en,
	input limpiar,
	input valido_in,
	input [31:0]  PC_mas4_in,
	input [31:0]  Instruccion_in,
	output reg         valido_out,
	output reg [31:0]  PC_mas4_out,
	output reg [31:0]  Instruccion_out
);

always @(posedge clk or posedge rst)
begin
	if (rst)
	begin
		valido_out      <= 1'b0;
		PC_mas4_out     <= 32'd0;
		Instruccion_out <= 32'd0;
	end
	else if (limpiar)
	begin
		valido_out      <= 1'b0;
		PC_mas4_out     <= 32'd0;
		Instruccion_out <= 32'd0;
	end
	else if (en)
	begin
		valido_out      <= valido_in;
		PC_mas4_out     <= PC_mas4_in;
		Instruccion_out <= Instruccion_in;
	end
end

endmodule
