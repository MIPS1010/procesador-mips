`timescale 1ns/1ns

module DatapathSegmentado_TB();

    reg clk_tb;
    reg rst_tb;

    // Instantiate the DatapathSegmentado module
    DatapathSegmentado dut (
        .clk(clk_tb),
        .rst(rst_tb)
    );

    initial clk_tb = 1'b0;
    always #10 clk_tb = ~clk_tb; // 10ns clock period

    // Test sequence
    initial begin
        // Initialize inputs
        rst_tb = 1'b1;
        #5; // Wait for 10ns
        rst_tb = 1'b0;

        // Add your test cases here
        // For example, you can apply different instructions and observe the outputs

        #2600; // Wait for some time to observe the outputs
        $stop; // End simulation
    end

endmodule