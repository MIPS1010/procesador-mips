`timescale 1ns/1ns

module DatapathSegmentado(
    input clk,
    input rst
);

wire [31:0] PC_IF, PC_mas4_IF, instruccion_IF;
wire [31:0] SalidaMux5, PC_siguiente;


wire [31:0] PC_mas4_ID, instruccion_ID;
wire RegDst, jump, Brach, BranchNE, BranchGTZ;
wire MemRead, MemtoReg, MemWrite, ALUSrc, en_BR;
wire [2:0] ALUOp;
wire [1:0] WB_ID;
wire [4:0] M_ID, EX_ID;
wire [31:0] DR1_ID, DR2_ID, Ext_ID;
wire [31:0] DirJump;


wire [1:0] WB_EX;
wire [4:0] M_EX, EX_EX;
wire [31:0] PC_mas4_EX, DR1_EX, DR2_EX, Ext_EX;
wire [4:0] rt_EX, rd_EX, AW_EX;
wire [31:0] B_ALU, Resultado_EX, Desplazamiento, DirBranch_EX;
wire [2:0] ALUctl;
wire zero_EX;


wire [1:0] WB_MEM;
wire [4:0] M_MEM;
wire [31:0] DirBranch_MEM, Resultado_MEM, DR2_MEM, Data_out_MEM;
wire [4:0] AW_MEM;
wire zero_MEM, PCSrc_MEM;


wire [1:0] WB_WB;
wire [31:0] Resultado_WB, Data_out_WB, DW;
wire [4:0] AW_WB;


wire [5:0] op   =  instruccion_ID[31:26];
wire [4:0] rs   =  instruccion_ID[25:21];
wire [4:0] rt   =  instruccion_ID[20:16];
wire [4:0] rd   =  instruccion_ID[15:11];
wire [15:0] Inmediate =  instruccion_ID[15:0];
wire [25:0] Index =  instruccion_ID[25:0];


wire RegDst_EX = EX_EX[4];
wire [2:0] ALUOp_EX = EX_EX[3:1];
wire ALUSrc_EX = EX_EX[0];
wire Branch_MEM = M_MEM[4];
wire BranchNE_MEM = M_MEM[3];
wire BranchGTZ_MEM = M_MEM[2];
wire MemRead_MEM = M_MEM[1];
wire MemWrite_MEM = M_MEM[0];
wire en_BR_MEM = WB_MEM[1];
wire MemtoReg_WB = WB_WB[0];


PC pc(
    .clk(clk),
    .rst(rst),
    .PC_in(PC_siguiente),
    .PC_out(PC_IF)
);


Sumador sumaPC(
    .A(PC_IF),
    .B(32'd4),
    .Resultado(PC_mas4_IF)
);


MemoriaInstrucciones MI(
    .Direccion(PC_IF),
    .Instruccion(instruccion_IF)
);

Mux2a1 Mux5(
    .Entrada0(PC_mas4_IF),
    .Entrada1(DirJump),
    .Sel(jump),
    .Salida(SalidaMux5)
);

Mux2a1 Mux4(
    .Entrada0(SalidaMux5),
    .Entrada1(DirBranch_MEM),
    .Sel(PCSrc),
    .Salida(PC_siguiente)
);

IF_ID buf_IF_ID(
    .clk(clk),
    .rst(rst),
    .PC_mas4_in(PC_mas4_IF),
    .Instruccion_in(instruccion_IF),
    .PC_mas4_out(PC_mas4_ID),
    .Instruccion_out(instruccion_ID)
);

UnidadControl UC(
    .Op(op),
    .RegDst(RegDst),
    .jump(jump),
    .Branch(Branch),
    .BranchNE(BranchNE),
    .BranchGTZ(BranchGTZ),
    .MemRead(MemRead),
    .MemtoReg(MemtoReg),
    .ALUOp(ALUOp),
    .MemWrite(MemWrite),
    .ALUSrc(ALUSrc),
    .en_BR(en_BR)
);

assign WB_ID = {MemtoReg, en_BR};
assign M_ID = {Branch, BranchNE, BranchGTZ, MemRead, MemWrite};
assign EX_ID = {RegDst, ALUOp, ALUSrc};

BancoRegistro BR(
    .clk(clk),
    .en_BR(en_BR_WB),
    .AR1(rs),
    .AR2(rt),
    .AW(AW_WB),
    .DW(DW),
    .DR1(DR1_ID),
    .DR2(DR2_ID)
);

SignExt SE(
    .Entrada(Inmediate),
    .Salida(Ext_ID)
);

assign DirJump = {PC_mas4_ID[31:28], Index, 2'b00};

ID_EX buf_ID_EX(
    .clk(clk),
    .rst(rst),
    .WB_in(WB_ID),
    .M_in(M_ID),
    .EX_in(EX_ID),
    .PC_mas4_in(PC_mas4_ID),
    .DR1_in(DR1_ID),
    .DR2_in(DR2_ID),
    .Ext_in(Ext_ID),
    .rt_in(rt),
    .rd_in(rd),
    .WB_out(WB_EX),
    .M_out(M_EX),
    .EX_out(EX_EX),
    .PC_mas4_out(PC_mas4_EX),
    .DR1_out(DR1_EX),
    .DR2_out(DR2_EX),
    .Ext_out(Ext_EX),
    .rt_out(rt_EX),
    .rd_out(rd_EX)
);

Mux2a1_5 Mux2(
    .Entrada0(rt_EX),
    .Entrada1(rd_EX),
    .Sel(RegDst_EX),
    .Salida(AW_ALU)
);

Mux2a1 Mux3(
    .Entrada0(DR2_EX),
    .Entrada1(Ext_EX),
    .Sel(ALUSrc_EX),
    .Salida(B_ALU)
);

ALUControl AC(
    .ALUOp(ALUOp_EX),
    .funct(Ext_EX[5:0]),
    .ALUControl(ALUctl)
);

ALU alu(
    .A(DR1_EX),
    .B(B_ALU),
    .ALUControl(ALUctl),
    .Resultado(Resultado_EX),
    .Zero(zero_EX)
);

assign Desplazamiento = {Ext_EX[29:0], 2'b00};

Sumador sumaBranch(
    .A(PC_mas4_EX),
    .B(Desplazamiento),
    .Resultado(DirBranch_EX)
);

EX_MEM buf_EX_MEM(
    .clk(clk),
    .rst(rst),
    .WB_in(WB_EX),
    .M_in(M_EX),
    .DirBranch_in(DirBranch_EX),
    .zero_in(zero_EX),
    .ALU_result_in(Resultado_EX),
    .DR2_in(DR2_EX),
    .Aw_in(AW_ALU),
    .WB_out(WB_MEM),
    .M_out(M_MEM),
    .DirBranch_out(DirBranch_MEM),
    .zero_out(zero_MEM),
    .ALU_result_out(Resultado_MEM),
    .DR2_out(DR2_MEM),
    .Aw_out(AW_MEM)
);

MemoriaDatos MD(
    .clk(clk),
    .MemRead(MemRead_MEM),
    .MemWrite(MemWrite_MEM),
    .direccion(Resultado_MEM),
    .Data_in(DR2_MEM),
    .Data_out(Data_out_MEM)
);

assign PCSrc = (Branch_MEM & zero_MEM) | (BranchNE_MEM & ~zero_MEM) | (BranchGTZ_MEM & ~zero_MEM & ~Resultado_MEM[31]);

MEM_WB buf_MEM_WB(
    .clk(clk),
    .rst(rst),
    .WB_in(WB_MEM),
    .ALU_result_in(Resultado_MEM),
    .Data_out_in(Data_out_MEM),
    .Aw_in(AW_MEM),
    .WB_out(WB_WB),
    .ALU_result_out(Resultado_WB),
    .Data_out_out(Data_out_WB),
    .Aw_out(AW_WB)
);

Mux2a1 Mux1(
    .Entrada0(Resultado_WB),
    .Entrada1(Data_out_WB),
    .Sel(MemtoReg_WB),
    .Salida(DW)
);

endmodule

