`timescale 1ns/1ns

module MemoriaInstrucciones(
    input [31:0] Direccion,
    output [31:0] Instruccion
);

reg [31:0] mem [0:255]; // Memoria de instrucciones de 256 palabras de 32 bits

assign Instruccion = mem[Direccion[8:2]]; // Acceso a la memoria usando los bits 8 a 2 de la dirección

initial begin
    $readmemb("instrucciones.txt", mem); // Cargar instrucciones desde un archivo de texto

end

endmodule