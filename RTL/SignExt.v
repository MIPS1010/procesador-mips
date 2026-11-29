`timescale 1ns/1ns

module SignExt(
	input [15:0] Entrada,
	input ExtCero,
	output [31:0] Salida
);

assign Salida = ExtCero ? {16'b0, Entrada} : {{16{Entrada[15]}}, Entrada};

endmodule
