export interface TolaWasmEngine {
  fineMg(weightMg: number, finenessPpt: number): number;
  allowedWastageMg(issuedMg: number, normBps: number): number;
  netGoldMg(grossMg: number, stoneMg?: number, lacMg?: number, doriMg?: number, caratCtX100?: number): number;
  parseScaleFrameMg(asciiFrame: string): number | null;
  sha256Hex(utf8OrBytes: string | Uint8Array): string;
  computeChainHashHex(prevHashHex: string, seq: number, bodyHashHex: string): string;
  verifyEventEd25519Strict(
    pairId: string,
    bodyHashHex: string,
    readbackHashHex: string,
    pubkeyHex: string,
    sigHex: string,
  ): boolean;
}

export declare function instantiateTolaWasm(wasmBytes: BufferSource): Promise<TolaWasmEngine>;
