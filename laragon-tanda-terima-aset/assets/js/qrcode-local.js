// Generator QR Code 100% Lokal Offline (ISO 18004 Byte Mode, EC Level L, Versi 1-14 hingga ~458 byte)
// Mendukung encoding nomor dokumen, pihak terkait, serta daftar barang lengkap tanpa layanan internet/CDN.
(function (global) {
  'use strict';

  var GF_EXP = new Uint8Array(512);
  var GF_LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) {
      GF_EXP[j] = GF_EXP[j - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1).fill(0);
      var root = GF_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return Uint8Array.from(poly);
  }

  function rsComputeEC(data, ecCount) {
    var gen = rsGeneratorPoly(ecCount);
    var res = new Uint8Array(data.length + ecCount);
    res.set(data, 0);
    for (var i = 0; i < data.length; i++) {
      var coef = res[i];
      if (coef !== 0) {
        for (var j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  var VERSION_SPECS = [
    { version: 1, size: 21, totalDataBytes: 19, ecPerBlock: 7, groups: [{ count: 1, dataBytes: 19 }], align: [] },
    { version: 2, size: 25, totalDataBytes: 34, ecPerBlock: 10, groups: [{ count: 1, dataBytes: 34 }], align: [6, 18] },
    { version: 3, size: 29, totalDataBytes: 55, ecPerBlock: 15, groups: [{ count: 1, dataBytes: 55 }], align: [6, 22] },
    { version: 4, size: 33, totalDataBytes: 80, ecPerBlock: 20, groups: [{ count: 1, dataBytes: 80 }], align: [6, 26] },
    { version: 5, size: 37, totalDataBytes: 108, ecPerBlock: 26, groups: [{ count: 1, dataBytes: 108 }], align: [6, 30] },
    { version: 6, size: 41, totalDataBytes: 136, ecPerBlock: 18, groups: [{ count: 2, dataBytes: 68 }], align: [6, 34] },
    { version: 7, size: 45, totalDataBytes: 156, ecPerBlock: 20, groups: [{ count: 2, dataBytes: 78 }], align: [6, 22, 38] },
    { version: 8, size: 49, totalDataBytes: 194, ecPerBlock: 24, groups: [{ count: 2, dataBytes: 97 }], align: [6, 24, 42] },
    { version: 9, size: 53, totalDataBytes: 232, ecPerBlock: 30, groups: [{ count: 2, dataBytes: 116 }], align: [6, 26, 46] },
    { version: 10, size: 57, totalDataBytes: 274, ecPerBlock: 18, groups: [{ count: 2, dataBytes: 68 }, { count: 2, dataBytes: 69 }], align: [6, 28, 50] },
    { version: 11, size: 61, totalDataBytes: 324, ecPerBlock: 20, groups: [{ count: 4, dataBytes: 81 }], align: [6, 30, 54] },
    { version: 12, size: 65, totalDataBytes: 370, ecPerBlock: 24, groups: [{ count: 2, dataBytes: 92 }, { count: 2, dataBytes: 93 }], align: [6, 32, 58] },
    { version: 13, size: 69, totalDataBytes: 428, ecPerBlock: 26, groups: [{ count: 4, dataBytes: 107 }], align: [6, 34, 62] },
    { version: 14, size: 73, totalDataBytes: 461, ecPerBlock: 30, groups: [{ count: 3, dataBytes: 115 }, { count: 1, dataBytes: 116 }], align: [6, 26, 46, 66] }
  ];

  var VERSION_INFO = {
    7: 0x07c94,
    8: 0x085bc,
    9: 0x09a99,
    10: 0x0a4d3,
    11: 0x0bbf6,
    12: 0x0c762,
    13: 0x0d847,
    14: 0x0e60d
  };

  function encodeUtf8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    var utf8 = unescape(encodeURIComponent(str));
    var arr = new Uint8Array(utf8.length);
    for (var i = 0; i < utf8.length; i++) arr[i] = utf8.charCodeAt(i);
    return arr;
  }

  function generateQrMatrix(text) {
    var utf8 = encodeUtf8(String(text || 'TTM/WHS'));
    var spec = null;
    for (var s = 0; s < VERSION_SPECS.length; s++) {
      var cand = VERSION_SPECS[s];
      var hdrBytes = cand.version >= 10 ? 3 : 2;
      if (cand.totalDataBytes >= utf8.length + hdrBytes) {
        spec = cand;
        break;
      }
    }
    if (!spec) spec = VERSION_SPECS[VERSION_SPECS.length - 1];

    var charCountBits = spec.version >= 10 ? 16 : 8;
    var maxPayload = spec.totalDataBytes - (spec.version >= 10 ? 3 : 2);
    var payload = utf8.slice(0, maxPayload);

    var bits = [];
    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    }

    pushBits(4, 4); // Byte mode
    pushBits(payload.length, charCountBits);
    for (var i = 0; i < payload.length; i++) pushBits(payload[i], 8);

    var maxBits = spec.totalDataBytes * 8;
    pushBits(0, Math.min(4, maxBits - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    var dataBytes = [];
    for (var b = 0; b < bits.length; b += 8) {
      var val = 0;
      for (var k = 0; k < 8; k++) val = (val << 1) | bits[b + k];
      dataBytes.push(val);
    }
    var pads = [0xec, 0x11];
    var p = 0;
    while (dataBytes.length < spec.totalDataBytes) dataBytes.push(pads[p++ % 2]);

    var blocks = [];
    var ecBlocks = [];
    var offset = 0;
    for (var g = 0; g < spec.groups.length; g++) {
      var grp = spec.groups[g];
      for (var c = 0; c < grp.count; c++) {
        var slice = Uint8Array.from(dataBytes.slice(offset, offset + grp.dataBytes));
        offset += grp.dataBytes;
        blocks.push(slice);
        ecBlocks.push(rsComputeEC(slice, spec.ecPerBlock));
      }
    }

    var maxBlockLen = 0;
    for (var bi = 0; bi < blocks.length; bi++) {
      if (blocks[bi].length > maxBlockLen) maxBlockLen = blocks[bi].length;
    }
    var codewords = [];
    for (var wi = 0; wi < maxBlockLen; wi++) {
      for (var b2 = 0; b2 < blocks.length; b2++) {
        if (wi < blocks[b2].length) codewords.push(blocks[b2][wi]);
      }
    }
    for (var ei = 0; ei < spec.ecPerBlock; ei++) {
      for (var e2 = 0; e2 < ecBlocks.length; e2++) {
        codewords.push(ecBlocks[e2][ei]);
      }
    }

    var n = spec.size;
    var grid = Array.from({ length: n }, function () { return new Array(n).fill(0); });
    var reserved = Array.from({ length: n }, function () { return new Array(n).fill(false); });

    function setMod(r, c, v) {
      if (r < 0 || c < 0 || r >= n || c >= n) return;
      grid[r][c] = v;
      reserved[r][c] = true;
    }

    function drawFinder(r0, c0) {
      for (var r = -1; r <= 7; r++) {
        for (var c = -1; c <= 7; c++) {
          var rr = r0 + r, cc = c0 + c;
          if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
          var inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          var isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          var isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setMod(rr, cc, inOuter && (isBorder || isInner) ? 1 : 0);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    for (var t = 8; t < n - 8; t++) {
      setMod(6, t, t % 2 === 0 ? 1 : 0);
      setMod(t, 6, t % 2 === 0 ? 1 : 0);
    }

    setMod(4 * spec.version + 9, 8, 1);

    for (var ar = 0; ar < spec.align.length; ar++) {
      for (var ac = 0; ac < spec.align.length; ac++) {
        var rPos = spec.align[ar], cPos = spec.align[ac];
        if ((rPos === 6 && cPos === 6) || (rPos === 6 && cPos === n - 7) || (rPos === n - 7 && cPos === 6)) continue;
        for (var dr = -2; dr <= 2; dr++) {
          for (var dc = -2; dc <= 2; dc++) {
            var edge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
            setMod(rPos + dr, cPos + dc, edge || (dr === 0 && dc === 0) ? 1 : 0);
          }
        }
      }
    }

    for (var fi = 0; fi < 9; fi++) {
      if (fi !== 6) {
        reserved[8][fi] = true;
        reserved[fi][8] = true;
      }
    }
    for (var fj = 0; fj < 8; fj++) {
      reserved[8][n - 1 - fj] = true;
      reserved[n - 1 - fj][8] = true;
    }

    if (spec.version >= 7 && VERSION_INFO[spec.version]) {
      var vInfo = VERSION_INFO[spec.version];
      for (var vi = 0; vi < 18; vi++) {
        var vBit = (vInfo >> vi) & 1;
        var vr = Math.floor(vi / 3);
        var vc = (vi % 3) + n - 11;
        setMod(vr, vc, vBit);
        setMod(vc, vr, vBit);
      }
    }

    var stream = [];
    for (var ci = 0; ci < codewords.length; ci++) {
      for (var bit = 7; bit >= 0; bit--) stream.push((codewords[ci] >> bit) & 1);
    }

    var bitIdx = 0;
    var dirUp = true;
    for (var col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var step = 0; step < n; step++) {
        var row = dirUp ? n - 1 - step : step;
        for (var dc2 = 0; dc2 < 2; dc2++) {
          var cc2 = col - dc2;
          if (!reserved[row][cc2]) {
            var valBit = bitIdx < stream.length ? stream[bitIdx++] : 0;
            grid[row][cc2] = valBit ^ ((row + cc2) % 2 === 0 ? 1 : 0);
          }
        }
      }
      dirUp = !dirUp;
    }

    var fmt = 0x77c4;
    for (var m = 0; m < 6; m++) {
      grid[8][m] = (fmt >> (14 - m)) & 1;
      grid[m][8] = (fmt >> m) & 1;
    }
    grid[8][7] = (fmt >> 8) & 1;
    grid[8][8] = (fmt >> 7) & 1;
    grid[7][8] = (fmt >> 6) & 1;
    for (var m2 = 0; m2 < 7; m2++) grid[n - 1 - m2][8] = (fmt >> (14 - m2)) & 1;
    for (var m3 = 0; m3 < 8; m3++) grid[8][n - 8 + m3] = (fmt >> (7 - m3)) & 1;

    return grid;
  }

  global.renderLocalQrSvg = function (container, text, size) {
    if (!container) return;
    var matrix = generateQrMatrix(text);
    var n = matrix.length;
    var px = size || 128;
    var quiet = 3;
    var vb = n + quiet * 2;
    var rects = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (matrix[r][c] === 1) {
          rects += '<rect x="' + (c + quiet) + '" y="' + (r + quiet) + '" width="1" height="1" fill="#0F172A"/>';
        }
      }
    }
    container.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 ' + vb + ' ' + vb + '" shape-rendering="crispEdges">' +
      '<rect width="' + vb + '" height="' + vb + '" fill="#FFFFFF"/>' +
      rects +
      '</svg>';
  };
})(window);
