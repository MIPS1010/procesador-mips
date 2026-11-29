`timescale 1ns/1ns

module EX_MEM(
	input clk,
	input rst,
	input en,
	input limpiar,
	input valido_in,
	input [1:0]   WB_in,
	input [4:0]   M_in,
	input [31:0]  DirBranch_in,
	input         zero_in,
	input [31:0]  ALU_result_in,
	input [31:0]  DR2_in,
	input [4:0]   Aw_in,
	output reg         valido_out,
	output reg [1:0]   WB_out,
	output reg [4:0]   M_out,
	output reg [31:0]  DirBranch_out,
	output reg         zero_out,
	output reg [31:0]  ALU_result_out,
	output reg [31:0]  DR2_out,
	output reg [4:0]   Aw_out
);

always @(posedge clk or posedge rst)
begin
	if (rst)
	begin
		valido_out     <= 1'b0;
		WB_out         <= 2'd0;
		M_out          <= 5'd0;
		DirBranch_out  <= 32'd0;
		zero_out       <= 1'd0;
		ALU_result_out <= 32'd0;
		DR2_out        <= 32'd0;
		Aw_out         <= 5'd0;
	end
	else if (limpiar)
	begin
		valido_out     <= 1'b0;
		WB_out         <= 2'd0;
		M_out          <= 5'd0;
		DirBranch_out  <= 32'd0;
		zero_out       <= 1'd0;
		ALU_result_out <= 32'd0;
		DR2_out        <= 32'd0;
		Aw_out         <= 5'd0;
	end
	else if (en)
	begin
		valido_out     <= valido_in;
		WB_out         <= WB_in;
		M_out          <= M_in;
		DirBranch_out  <= DirBranch_in;
		zero_out       <= zero_in;
		ALU_result_out <= ALU_result_in;
		DR2_out        <= DR2_in;
		Aw_out         <= Aw_in;
	end
end

endmodule
