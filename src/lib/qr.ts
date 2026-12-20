// Generator QR Code 100% lokal (ISO 18004 Byte Mode, EC Level L, Versi 1-14 hingga ~458 byte)
// Mendukung encoding daftar barang lengkap langsung di dalam QR Code tanpa layanan online.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly: number[] = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return Uint8Array.from(poly);
}

function rsComputeEC(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

interface BlockGroup {
  count: number;
  dataBytes: number;
}

interface VersionSpec {
  version: number;
  size: number;
  totalDataBytes: number;
  ecPerBlock: number;
  groups: BlockGroup[];
  alignPositions: number[];
}

// Tabel EC Level L resmi ISO 18004 untuk Versi 1 s.d. 14
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, size: 21, totalDataBytes: 19, ecPerBlock: 7, groups: [{ count: 1, dataBytes: 19 }], alignPositions: [] },
  { version: 2, size: 25, totalDataBytes: 34, ecPerBlock: 10, groups: [{ count: 1, dataBytes: 34 }], alignPositions: [6, 18] },
  { version: 3, size: 29, totalDataBytes: 55, ecPerBlock: 15, groups: [{ count: 1, dataBytes: 55 }], alignPositions: [6, 22] },
  { version: 4, size: 33, totalDataBytes: 80, ecPerBlock: 20, groups: [{ count: 1, dataBytes: 80 }], alignPositions: [6, 26] },
  { version: 5, size: 37, totalDataBytes: 108, ecPerBlock: 26, groups: [{ count: 1, dataBytes: 108 }], alignPositions: [6, 30] },
  { version: 6, size: 41, totalDataBytes: 136, ecPerBlock: 18, groups: [{ count: 2, dataBytes: 68 }], alignPositions: [6, 34] },
  { version: 7, size: 45, totalDataBytes: 156, ecPerBlock: 20, groups: [{ count: 2, dataBytes: 78 }], alignPositions: [6, 22, 38] },
  { version: 8, size: 49, totalDataBytes: 194, ecPerBlock: 24, groups: [{ count: 2, dataBytes: 97 }], alignPositions: [6, 24, 42] },
  { version: 9, size: 53, totalDataBytes: 232, ecPerBlock: 30, groups: [{ count: 2, dataBytes: 116 }], alignPositions: [6, 26, 46] },
  { version: 10, size: 57, totalDataBytes: 274, ecPerBlock: 18, groups: [{ count: 2, dataBytes: 68 }, { count: 2, dataBytes: 69 }], alignPositions: [6, 28, 50] },
  { version: 11, size: 61, totalDataBytes: 324, ecPerBlock: 20, groups: [{ count: 4, dataBytes: 81 }], alignPositions: [6, 30, 54] },
  { version: 12, size: 65, totalDataBytes: 370, ecPerBlock: 24, groups: [{ count: 2, dataBytes: 92 }, { count: 2, dataBytes: 93 }], alignPositions: [6, 32, 58] },
  { version: 13, size: 69, totalDataBytes: 428, ecPerBlock: 26, groups: [{ count: 4, dataBytes: 107 }], alignPositions: [6, 34, 62] },
  { version: 14, size: 73, totalDataBytes: 461, ecPerBlock: 30, groups: [{ count: 3, dataBytes: 115 }, { count: 1, dataBytes: 116 }], alignPositions: [6, 26, 46, 66] },
];

// Format info untuk EC Level L (01) + Mask 0 (000) -> 0x77C4
const FORMAT_INFO_L_MASK0 = 0x77c4;

// Version Info 18-bit BCH untuk versi 7..14
const VERSION_INFO: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
  11: 0x0bbf6,
  12: 0x0c762,
  13: 0x0d847,
  14: 0x0e60d,
};

function encodeByteData(text: string): { spec: VersionSpec; codewords: Uint8Array } {
  const utf8 = new TextEncoder().encode(text);
  const spec =
    VERSION_SPECS.find((v) => {
      const hdrBytes = v.version >= 10 ? 3 : 2;
      return v.totalDataBytes >= utf8.length + hdrBytes;
    }) || VERSION_SPECS[VERSION_SPECS.length - 1];

  const charCountBits = spec.version >= 10 ? 16 : 8;
  const maxPayload = spec.totalDataBytes - (spec.version >= 10 ? 3 : 2);
  const payload = utf8.slice(0, maxPayload);

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, charCountBits);
  for (const b of payload) pushBits(b, 8);

  const maxBits = spec.totalDataBytes * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataBytes.push(byte);
  }
  const pads = [0xec, 0x11];
  let p = 0;
  while (dataBytes.length < spec.totalDataBytes) {
    dataBytes.push(pads[p++ % 2]);
  }

  // Bangun blok & interleave
  const blocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const g of spec.groups) {
    for (let c = 0; c < g.count; c++) {
      const slice = Uint8Array.from(dataBytes.slice(offset, offset + g.dataBytes));
      offset += g.dataBytes;
      blocks.push(slice);
      ecBlocks.push(rsComputeEC(slice, spec.ecPerBlock));
    }
  }

  const maxBlockLen = Math.max(...blocks.map((b) => b.length));
  const finalCodewords: number[] = [];
  for (let i = 0; i < maxBlockLen; i++) {
    for (const blk of blocks) {
      if (i < blk.length) finalCodewords.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      finalCodewords.push(ec[i]);
    }
  }

  return { spec, codewords: Uint8Array.from(finalCodewords) };
}

export function generateQrMatrix(text: string): boolean[][] {
  const { spec, codewords } = encodeByteData(text || 'TTM/WHS');
  const n = spec.size;
  const grid: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  const setModule = (r: number, c: number, val: number) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    grid[r][c] = val;
    reserved[r][c] = true;
  };

  const drawFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setModule(rr, cc, inOuter && (isBorder || isInner) ? 1 : 0);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  for (let i = 8; i < n - 8; i++) {
    setModule(6, i, i % 2 === 0 ? 1 : 0);
    setModule(i, 6, i % 2 === 0 ? 1 : 0);
  }

  setModule(4 * spec.version + 9, 8, 1);

  const pos = spec.alignPositions;
  for (const r of pos) {
    for (const c of pos) {
      if ((r === 6 && c === 6) || (r === 6 && c === n - 7) || (r === n - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const isEdge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
          const isCenter = dr === 0 && dc === 0;
          setModule(r + dr, c + dc, isEdge || isCenter ? 1 : 0);
        }
      }
    }
  }

  // Reserve format info
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][n - 1 - i] = true;
    reserved[n - 1 - i][8] = true;
  }

  // Version info (versi 7+)
  if (spec.version >= 7 && VERSION_INFO[spec.version]) {
    const vInfo = VERSION_INFO[spec.version];
    for (let i = 0; i < 18; i++) {
      const bit = (vInfo >> i) & 1;
      const r = Math.floor(i / 3);
      const c = (i % 3) + n - 11;
      setModule(r, c, bit);
      setModule(c, r, bit);
    }
  }

  // Place data bits
  const bitStream: number[] = [];
  for (const byte of codewords) {
    for (let b = 7; b >= 0; b--) bitStream.push((byte >> b) & 1);
  }

  let bitIdx = 0;
  let dirUp = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const row = dirUp ? n - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[row][c]) {
          const bit = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
          grid[row][c] = bit ^ ((row + c) % 2 === 0 ? 1 : 0);
        }
      }
    }
    dirUp = !dirUp;
  }

  // Tulis Format Info EC L Mask 0
  const fmt = FORMAT_INFO_L_MASK0;
  const getFmtBit = (idx: number) => (fmt >> idx) & 1;
  for (let i = 0; i < 6; i++) {
    grid[8][i] = getFmtBit(14 - i);
    grid[i][8] = getFmtBit(i);
  }
  grid[8][7] = getFmtBit(8);
  grid[8][8] = getFmtBit(7);
  grid[7][8] = getFmtBit(6);

  for (let i = 0; i < 7; i++) {
    grid[n - 1 - i][8] = getFmtBit(14 - i);
  }
  for (let i = 0; i < 8; i++) {
    grid[8][n - 8 + i] = getFmtBit(7 - i);
  }

  return grid.map((row) => row.map((cell) => cell === 1));
}
