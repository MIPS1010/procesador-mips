`timescale 1ns/1ns

module DatapathSegmentado_TB();

reg clk_tb;
reg rst_tb;
wire error_tb;
wire [1:0] causa_error_tb;

DatapathSegmentado dut (
	.clk(clk_tb),
	.rst(rst_tb),
	.error(error_tb),
	.causa_error(causa_error_tb));

initial clk_tb = 1'b0;
always #10 clk_tb = ~clk_tb;

initial
begin
	rst_tb = 1'b1;
	#5;
	rst_tb = 1'b0;

	#16000;

	$stop;
end

endmodule
