`timescale 1ns/1ns

module PC (
    input clk,
    input rst,
    input [31:0] PC_in,
    output reg [31:0] PC_out
);

always @(posedge clk or posedge rst) 
begin
    
    if (rst)
        PC_out <= 32'd0;  // Reset the PC to 0
    else
        PC_out <= PC_in; // Update the PC with the input value
    
    end

endmodule