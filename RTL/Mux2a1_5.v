`timescale 1ns/1ns

module Mux2a1_5 (
    input [4:0] Entrada0,
    input [4:0] Entrada1,
    input Sel,
    output [4:0] Salida
);

assign Salida = (Sel) ? Entrada1 : Entrada0;

endmodule