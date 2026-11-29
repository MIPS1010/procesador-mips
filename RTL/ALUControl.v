`timescale 1ns/1ns

module ALUControl(
	input [5:0] funct,
	input [2:0] ALUOp,
	output reg [2:0] ALUControl
);

always @(*)
begin
	case (ALUOp)
		3'b000: ALUControl = 3'b010;
		3'b001: ALUControl = 3'b110;
		3'b011: ALUControl = 3'b000;
		3'b100: ALUControl = 3'b001;
		3'b101: ALUControl = 3'b111;
		3'b010:
			case (funct)
				6'b100001, 6'b100000: ALUControl = 3'b010;
				6'b100011, 6'b100010: ALUControl = 3'b110;
				6'b100100: ALUControl = 3'b000;
				6'b100101: ALUControl = 3'b001;
				6'b100111: ALUControl = 3'b100;
				6'b101010: ALUControl = 3'b111;
				default:   ALUControl = 3'b010;
			endcase
		default: ALUControl = 3'b010;
	endcase
end

endmodule
