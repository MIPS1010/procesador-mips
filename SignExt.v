`timescale 1ns/1ns

module SignExt (
    input [15:0] Entrada,
    output [31:0] Salida
);

assign Salida = {{16{Entrada[15]}}, Entrada};

endmodule
