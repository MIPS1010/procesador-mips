`timescale 1ns/1ns

module Mux2a1 (
    input [31:0] Entrada0,
    input [31:0] Entrada1,
    input Sel,
    output [31:0] Salida
);

assign Salida = (Sel) ? Entrada1 : Entrada0;

endmodule