`timescale 1ns/1ns

module MemoriaDatos(
    input clk,
    input MemWrite,
    input MemRead,
    input [31:0] direccion,
    input [31:0] Data_in,
    output [31:0] Data_out
);

reg [31:0] mem [0:63]; // Memoria de datos de 64 palabras de 32 bits

assign Data_out = (MemRead) ? mem[direccion[5:0]] : 32'd0; // Acceso a la memoria usando los bits 5 a 0 de la dirección

always @(posedge clk) begin
    if (MemWrite)
        mem[direccion[5:0]] <= Data_in;
end

initial begin
    $readmemb("memoria.txt", mem); // Cargar datos desde un archivo de texto
end

endmodule