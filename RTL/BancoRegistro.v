`timescale 1ns/1ns

module BancoRegistro(
	input clk,
	input rst,
	input en_BR,
	input [4:0] AR1,
	input [4:0] AR2,
	input [4:0] AW,
	input [31:0] DW,
	output [31:0] DR1,
	output [31:0] DR2
);

reg [31:0] mem [0:31];
integer i;

assign DR1 = (AR1 == 5'd0) ? 32'd0 : mem[AR1];
assign DR2 = (AR2 == 5'd0) ? 32'd0 : mem[AR2];

always @(negedge clk or posedge rst)
begin
	if (rst)
	begin
		for (i = 0; i < 32; i = i + 1)
			mem[i] <= 32'd0;
	end
	else if (en_BR && AW != 5'd0)
		mem[AW] <= DW;
end

endmodule
