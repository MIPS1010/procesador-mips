`timescale 1ns/1ns

module UnidadControl(
	input [5:0] Op,
	output reg RegDst,
	output reg jump,
	output reg Branch,
	output reg BranchNE,
	output reg BranchGTZ,
	output reg MemRead,
	output reg MemtoReg,
	output reg [2:0] ALUOp,
	output reg MemWrite,
	output reg ALUSrc,
	output reg en_BR,
	output reg ExtCero
);

always @(*)
begin
	RegDst = 0;  jump = 0;  Branch = 0;  BranchNE = 0;  BranchGTZ = 0;
	MemRead = 0; MemtoReg = 0; ALUOp = 3'b000; MemWrite = 0; ALUSrc = 0; en_BR = 0;
	ExtCero = 0;

	case (Op)
		6'b000000: begin
			RegDst = 1;  ALUOp = 3'b010;  en_BR = 1;
		end
		6'b100011: begin
			ALUSrc = 1;  MemRead = 1;  MemtoReg = 1;  en_BR = 1;  ALUOp = 3'b000;
		end
		6'b101011: begin
			ALUSrc = 1;  MemWrite = 1;  ALUOp = 3'b000;
		end
		6'b000100: begin
			Branch = 1;  ALUOp = 3'b001;
		end
		6'b000101: begin
			BranchNE = 1;  ALUOp = 3'b001;
		end
		6'b000111: begin
			BranchGTZ = 1;  ALUOp = 3'b001;
		end
		6'b001001, 6'b001000: begin
			ALUSrc = 1;  en_BR = 1;  ALUOp = 3'b000;
		end
		6'b001100: begin
			ALUSrc = 1;  en_BR = 1;  ALUOp = 3'b011;  ExtCero = 1;
		end
		6'b001101: begin
			ALUSrc = 1;  en_BR = 1;  ALUOp = 3'b100;  ExtCero = 1;
		end
		6'b001010: begin
			ALUSrc = 1;  en_BR = 1;  ALUOp = 3'b101;
		end
		6'b000010: begin
			jump = 1;
		end
		default: ;
	endcase
end

endmodule
