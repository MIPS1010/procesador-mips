`timescale 1ns/1ns

module MemoriaDatos(
	input clk,
	input MemWrite,
	input MemRead,
	input [31:0] direccion,
	input [31:0] Data_in,
	output [31:0] Data_out,
	output ErrorDatos
);

reg [31:0] mem [0:63];
reg [8*200:1] archivo;
integer i;

wire valido = (direccion[1:0] == 2'b00) && (direccion < 32'd256);
assign ErrorDatos = (MemRead | MemWrite) & ~valido;

assign Data_out = (MemRead && valido) ? mem[direccion[7:2]] : 32'd0;

always @(posedge clk)
begin
	if (MemWrite && valido)
		mem[direccion[7:2]] <= Data_in;
end

initial begin
	for (i = 0; i < 64; i = i + 1)
		mem[i] = 32'd0;
	if (!$value$plusargs("datos=%s", archivo))
		archivo = "SRC/datos/entrada_normal.txt";
	$readmemb(archivo, mem);
end

endmodule
