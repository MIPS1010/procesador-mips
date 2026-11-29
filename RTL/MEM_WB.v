`timescale 1ns/1ns

module MEM_WB(
	input clk,
	input rst,
	input en,
	input limpiar,
	input valido_in,
	input [1:0]   WB_in,
	input [31:0]  Data_out_in,
	input [31:0]  ALU_result_in,
	input [4:0]   Aw_in,
	output reg         valido_out,
	output reg [1:0]   WB_out,
	output reg [31:0]  Data_out_out,
	output reg [31:0]  ALU_result_out,
	output reg [4:0]   Aw_out
);

always @(posedge clk or posedge rst)
begin
	if (rst)
	begin
		valido_out     <= 1'b0;
		WB_out         <= 2'd0;
		Data_out_out   <= 32'd0;
		ALU_result_out <= 32'd0;
		Aw_out         <= 5'd0;
	end
	else if (limpiar)
	begin
		valido_out     <= 1'b0;
		WB_out         <= 2'd0;
		Data_out_out   <= 32'd0;
		ALU_result_out <= 32'd0;
		Aw_out         <= 5'd0;
	end
	else if (en)
	begin
		valido_out     <= valido_in;
		WB_out         <= WB_in;
		Data_out_out   <= Data_out_in;
		ALU_result_out <= ALU_result_in;
		Aw_out         <= Aw_in;
	end
end

endmodule
