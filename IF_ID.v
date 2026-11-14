`timescale 1ns/1ns

module IF_ID(
    input clk,
    input rst,
    input [31:0] PC_mas4_in,
    input [31:0] Instruccion_in,
    output reg [31:0] PC_mas4_out,
    output reg [31:0] Instruccion_out
);

always @(posedge clk or posedge rst)
begin
    if (rst)
    begin
        PC_mas4_out <= 32'd0;
        Instruccion_out <= 32'd0;
    end
    else
    begin
        PC_mas4_out <= PC_mas4_in;
        Instruccion_out <= Instruccion_in;
    

    end
end 

endmodule