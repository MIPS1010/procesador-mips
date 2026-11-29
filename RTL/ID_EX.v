`timescale 1ns/1ns

module ID_EX(
	input clk,
	input rst,
	input en,
	input limpiar,
	input valido_in,
	input [1:0]   WB_in,
	input [4:0]   M_in,
	input [4:0]   EX_in,
	input [31:0]  PC_mas4_in,
	input [31:0]  DR1_in,
	input [31:0]  DR2_in,
	input [31:0]  Ext_in,
	input [4:0]   rt_in,
	input [4:0]   rd_in,
	output reg         valido_out,
	output reg [1:0]   WB_out,
	output reg [4:0]   M_out,
	output reg [4:0]   EX_out,
	output reg [31:0]  PC_mas4_out,
	output reg [31:0]  DR1_out,
	output reg [31:0]  DR2_out,
	output reg [31:0]  Ext_out,
	output reg [4:0]   rt_out,
	output reg [4:0]   rd_out
);

always @(posedge clk or posedge rst)
begin
	if (rst)
	begin
		valido_out  <= 1'b0;
		WB_out      <= 2'd0;
		M_out       <= 5'd0;
		EX_out      <= 5'd0;
		PC_mas4_out <= 32'd0;
		DR1_out     <= 32'd0;
		DR2_out     <= 32'd0;
		Ext_out     <= 32'd0;
		rt_out      <= 5'd0;
		rd_out      <= 5'd0;
	end
	else if (limpiar)
	begin
		valido_out  <= 1'b0;
		WB_out      <= 2'd0;
		M_out       <= 5'd0;
		EX_out      <= 5'd0;
		PC_mas4_out <= 32'd0;
		DR1_out     <= 32'd0;
		DR2_out     <= 32'd0;
		Ext_out     <= 32'd0;
		rt_out      <= 5'd0;
		rd_out      <= 5'd0;
	end
	else if (en)
	begin
		valido_out  <= valido_in;
		WB_out      <= WB_in;
		M_out       <= M_in;
		EX_out      <= EX_in;
		PC_mas4_out <= PC_mas4_in;
		DR1_out     <= DR1_in;
		DR2_out     <= DR2_in;
		Ext_out     <= Ext_in;
		rt_out      <= rt_in;
		rd_out      <= rd_in;
	end
end

endmodule
