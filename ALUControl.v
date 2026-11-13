`timescale 1ns/1ns

module ALUControl(
    input [5:0] funct,
    input [2:0] ALUOp,
    output reg [2:0] ALUControl
);


always @(*)
begin
    case (ALUOp)
        3'b000: ALUControl = 3'b010; // ADD
        3'b001: ALUControl = 3'b110;
        3'b011: ALUControl = 3'b000; // AND
        3'b100: ALUControl = 3'b001; // OR
        3'b101: ALUControl = 3'b111; // SLT (
        3'b010:
            case (funct)
                6'b100000: ALUControl = 3'b010; // ADD
                6'b100010: ALUControl = 3'b110; // SUBTRACT
                6'b100100: ALUControl = 3'b000; // AND
                6'b100101: ALUControl = 3'b001; // OR
                6'b100111: ALUControl = 3'b100; // NOR
                6'b101010: ALUControl = 3'b111; // SLT (Set on Less Than)
                default:   ALUControl = 3'b010; // nop
            endcase
        end
        default: ALUControl = 3'b010;
    endcase
end

endmodule


