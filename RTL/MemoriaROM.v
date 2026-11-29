`timescale 1ns/1ns

module MemoriaInstrucciones(
	input [31:0] Direccion,
	output [31:0] Instruccion
);

reg [7:0] mem [0:511];
wire [8:0] d = Direccion[8:0];
reg [8*200:1] archivo;
integer i;

assign Instruccion = {mem[d], mem[d + 9'd1], mem[d + 9'd2], mem[d + 9'd3]};

initial begin
	for (i = 0; i < 512; i = i + 1)
		mem[i] = 8'd0;
	if (!$value$plusargs("programa=%s", archivo))
		archivo = "SRC/imagenes/ordenamiento.txt";
	$readmemb(archivo, mem);
end

endmodule
