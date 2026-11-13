`timescale 1ns/1ns

module ALU(
    input [31:0] A,
    input [31:0] B,
    input [2:0] ALUControl,
    output reg [31:0] Resultado,
    output Zero
);

assign Zero = (Resultado == 32'd0);

always @(*) 
begin
    case (ALUControl)
        3'b000: Resultado = A & B; // AND
        3'b001: Resultado = A | B; // OR
        3'b010: Resultado = A + B; // ADD
        3'b110: Resultado = A - B; // SUBTRACT
        3'b111: Resultado = ($signed(A) < $signed(B)) ? 32'd1 : 32'd0; // SLT (Set on Less Than)
        3'b100: Resultado = ~(A | B); // NOR
        default: Resultado = 32'd0; // Default case
    endcase
        
    end

endmodule