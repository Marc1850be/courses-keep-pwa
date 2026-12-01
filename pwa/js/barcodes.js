/**
 * Générateur vectoriel SVG autonome (100 % hors ligne, zéro dépendance)
 * pour les cartes de fidélité :
 *   - Codes-barres EAN-13 (ISO/IEC 15420) — ex. Delhaize, Carrefour
 *   - Codes-barres Code 128B (repli pour tout autre code-barres)
 *   - QR Code (ISO/IEC 18004, niveaux V1–V10, correction M) — ex. Comarkt / Xtra
 *
 * Rendu haute précision noir pur (#000000) sur fond blanc pur (#FFFFFF)
 * avec zones calmes réglementaires pour une lecture instantanée en caisse.
 */

(function (global) {
  'use strict';

  /* ==========================================================================
     1. EAN-13 (ISO/IEC 15420)
     ========================================================================== */
  const EAN_L = [
    '0001101', '0011001', '0010011', '0111101', '0100011',
    '0110001', '0101111', '0111011', '0110111', '0001011',
  ];
  const EAN_G = [
    '0100111', '0110011', '0011011', '0100001', '0011101',
    '0111001', '0000101', '0010001', '0001001', '0010111',
  ];
  const EAN_R = [
    '1110010', '1100110', '1101100', '1000010', '1011100',
    '1001110', '1010000', '1000100', '1001000', '1110100',
  ];
  const EAN_PARITY = [
    'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
    'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
  ];

  function isValidEan13(code) {
    const clean = String(code || '').replace(/\s+/g, '');
    if (!/^\d{13}$/.test(clean)) return false;
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += Number(clean[i]) * (i % 2 === 0 ? 1 : 3);
    }
    const check = (10 - (sum % 10)) % 10;
    return check === Number(clean[12]);
  }

  function encodeEan13Bits(code) {
    const clean = String(code || '').replace(/\s+/g, '');
    const first = Number(clean[0]);
    const parity = EAN_PARITY[first];
    let bits = '101'; // Garde gauche
    for (let i = 1; i <= 6; i++) {
      const d = Number(clean[i]);
      bits += parity[i - 1] === 'L' ? EAN_L[d] : EAN_G[d];
    }
    bits += '01010'; // Garde centrale
    for (let i = 7; i <= 12; i++) {
      bits += EAN_R[Number(clean[i])];
    }
    bits += '101'; // Garde droite
    return { bits, clean };
  }

  function renderEan13Svg(code) {
    const { bits, clean } = encodeEan13Bits(code);
    const quietLeft = 11;
    const quietRight = 11;
    const modW = 3;
    const totalW = (quietLeft + bits.length + quietRight) * modW;
    const barH = 128;
    const guardH = 142;
    const topPad = 14;
    const totalH = topPad + guardH + 34;

    const rects = [];
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] !== '1') continue;
      const isGuard = i < 3 || (i >= 45 && i < 50) || i >= 92;
      const h = isGuard ? guardH : barH;
      const x = (quietLeft + i) * modW;
      rects.push(`<rect x="${x}" y="${topPad}" width="${modW}" height="${h}" fill="#000000"/>`);
    }

    const formatted = `${clean[0]}  ${clean.slice(1, 7)}  ${clean.slice(7, 13)}`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" ` +
      `role="img" aria-label="Code-barres EAN-13 ${clean}" shape-rendering="crispEdges" ` +
      `style="width:100%;max-width:360px;height:auto;display:block;margin:0 auto;background:#FFFFFF;">` +
      `<rect width="${totalW}" height="${totalH}" fill="#FFFFFF"/>` +
      rects.join('') +
      `<text x="${totalW / 2}" y="${topPad + guardH + 24}" text-anchor="middle" ` +
      `font-family="'Courier New', ui-monospace, monospace" font-size="20" font-weight="700" ` +
      `letter-spacing="2" fill="#111111">${formatted}</text>` +
      `</svg>`
    );
  }

  /* ==========================================================================
     2. Code 128B (repli pour codes-barres non EAN-13)
     ========================================================================== */
  const C128_PATTERNS = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112',
  ];

  function renderCode128Svg(raw) {
    const clean = String(raw || '').trim();
    const codes = [104]; // Start B
    let checksum = 104;
    for (let i = 0; i < clean.length; i++) {
      const c = clean.charCodeAt(i);
      const val = c >= 32 && c <= 126 ? c - 32 : 0;
      codes.push(val);
      checksum += val * (i + 1);
    }
    codes.push(checksum % 103);
    codes.push(106); // Stop

    let bits = '';
    for (const code of codes) {
      const pat = C128_PATTERNS[code];
      let isBar = true;
      for (let i = 0; i < pat.length; i++) {
        bits += (isBar ? '1' : '0').repeat(Number(pat[i]));
        isBar = !isBar;
      }
    }

    const quiet = 10;
    const modW = 2.5;
    const totalW = Math.ceil((quiet * 2 + bits.length) * modW);
    const barH = 128;
    const topPad = 14;
    const totalH = topPad + barH + 38;
    const rects = [];
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] === '1') {
        rects.push(`<rect x="${(quiet + i) * modW}" y="${topPad}" width="${modW}" height="${barH}" fill="#000000"/>`);
      }
    }
    const safeText = clean.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" ` +
      `role="img" aria-label="Code-barres ${safeText}" shape-rendering="crispEdges" ` +
      `style="width:100%;max-width:360px;height:auto;display:block;margin:0 auto;background:#FFFFFF;">` +
      `<rect width="${totalW}" height="${totalH}" fill="#FFFFFF"/>` +
      rects.join('') +
      `<text x="${totalW / 2}" y="${topPad + barH + 26}" text-anchor="middle" ` +
      `font-family="'Courier New', ui-monospace, monospace" font-size="18" font-weight="700" ` +
      `letter-spacing="1.5" fill="#111111">${safeText}</text>` +
      `</svg>`
    );
  }

  /* ==========================================================================
     3. QR Code (ISO/IEC 18004, Mode Byte, Correction M, Versions 1 à 10)
     ========================================================================== */
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsCompute(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      for (let j = 0; j < ecLen - 1; j++) res[j] = res[j + 1];
      res[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  // Table ECC Level M (versions 1..10): [totalDataCodewords, ecPerBlock, [[numBlocks, dataPerBlock], ...], alignmentPositions]
  const QR_SPEC_M = {
    1:  [16,  10, [[1, 16]], []],
    2:  [28,  16, [[1, 28]], [6, 18]],
    3:  [44,  26, [[1, 44]], [6, 22]],
    4:  [64,  18, [[2, 32]], [6, 26]],
    5:  [86,  24, [[2, 43]], [6, 30]],
    6:  [108, 16, [[4, 27]], [6, 34]],
    7:  [124, 18, [[4, 31]], [6, 22, 38]],
    8:  [154, 22, [[2, 38], [2, 39]], [6, 24, 42]],
    9:  [182, 22, [[3, 36], [2, 37]], [6, 26, 46]],
    10: [216, 26, [[4, 43], [1, 44]], [6, 28, 50]],
  };

  function encodeQrMatrix(text) {
    const bytes = new TextEncoder().encode(String(text));
    let version = 1;
    while (version <= 10) {
      const countBits = version < 10 ? 8 : 16;
      const capBytes = QR_SPEC_M[version][0];
      if (4 + countBits + bytes.length * 8 <= capBytes * 8) break;
      version++;
    }
    if (version > 10) throw new Error('Texte QR trop long (> 213 octets).');

    const [totalData, ecLen, blockGroups, alignPos] = QR_SPEC_M[version];
    const bitBuf = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bitBuf.push((val >>> i) & 1);
    };

    pushBits(0b0100, 4); // Mode Byte
    pushBits(bytes.length, version < 10 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const maxBits = totalData * 8;
    const term = Math.min(4, maxBits - bitBuf.length);
    for (let i = 0; i < term; i++) bitBuf.push(0);
    while (bitBuf.length % 8 !== 0) bitBuf.push(0);

    const dataCodewords = [];
    for (let i = 0; i < bitBuf.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bitBuf[i + j];
      dataCodewords.push(b);
    }
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (dataCodewords.length < totalData) {
      dataCodewords.push(padBytes[pIdx++ % 2]);
    }

    // Découpage en blocs + Reed-Solomon
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const [count, len] of blockGroups) {
      for (let b = 0; b < count; b++) {
        const blk = dataCodewords.slice(offset, offset + len);
        offset += len;
        dataBlocks.push(blk);
        ecBlocks.push(rsCompute(blk, ecLen));
      }
    }

    const interleaved = [];
    const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) interleaved.push(blk[i]);
      }
    }
    for (let i = 0; i < ecLen; i++) {
      for (const ec of ecBlocks) interleaved.push(ec[i]);
    }

    const size = version * 4 + 17;
    const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, v) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        grid[r][c] = v ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const on =
            dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFunc(r, c, on ? 1 : 0);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Motifs d'alignement
    for (const r of alignPos) {
      for (const c of alignPos) {
        if (isFunc[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(r + dr, c + dc, on ? 1 : 0);
          }
        }
      }
    }

    // Lignes de timing
    for (let i = 8; i < size - 8; i++) {
      if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0 ? 1 : 0);
      if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0 ? 1 : 0);
    }

    // Module noir fixe + réservation format info
    setFunc(size - 8, 8, 1);
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        if (!isFunc[8][i]) setFunc(8, i, 0);
        if (!isFunc[i][8]) setFunc(i, 8, 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      if (!isFunc[8][size - 1 - i]) setFunc(8, size - 1 - i, 0);
      if (!isFunc[size - 1 - i][8]) setFunc(size - 1 - i, 8, 0);
    }

    // Version info (>= 7)
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const vBits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >>> i) & 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Placement des bits de données en zigzag
    const streamBits = [];
    for (const byte of interleaved) {
      for (let i = 7; i >= 0; i--) streamBits.push((byte >>> i) & 1);
    }
    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const row = upward ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!isFunc[row][c]) {
            grid[row][c] = bitIdx < streamBits.length ? streamBits[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Application du meilleur masque (0..7)
    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
    ];

    const writeFormat = (mGrid, maskId) => {
      // ECC Level M = 00
      const data5 = (0b00 << 3) | maskId;
      let rem = data5;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bits = ((data5 << 10) | rem) ^ 0x5412;

      for (let i = 0; i <= 5; i++) mGrid[i][8] = (bits >>> i) & 1;
      mGrid[7][8] = (bits >>> 6) & 1;
      mGrid[8][8] = (bits >>> 7) & 1;
      mGrid[8][7] = (bits >>> 8) & 1;
      for (let i = 9; i < 15; i++) mGrid[8][14 - i] = (bits >>> i) & 1;

      for (let i = 0; i < 8; i++) mGrid[8][size - 1 - i] = (bits >>> i) & 1;
      for (let i = 8; i < 15; i++) mGrid[size - 15 + i][8] = (bits >>> i) & 1;
      mGrid[size - 8][8] = 1;
    };

    const penaltyScore = (mGrid) => {
      let score = 0;
      let dark = 0;
      for (let r = 0; r < size; r++) {
        let runColor = mGrid[r][0], runLen = 1;
        for (let c = 1; c < size; c++) {
          if (mGrid[r][c] === runColor) {
            runLen++;
          } else {
            if (runLen >= 5) score += 3 + (runLen - 5);
            runColor = mGrid[r][c];
            runLen = 1;
          }
        }
        if (runLen >= 5) score += 3 + (runLen - 5);
      }
      for (let c = 0; c < size; c++) {
        let runColor = mGrid[0][c], runLen = 1;
        for (let r = 1; r < size; r++) {
          if (mGrid[r][c] === runColor) {
            runLen++;
          } else {
            if (runLen >= 5) score += 3 + (runLen - 5);
            runColor = mGrid[r][c];
            runLen = 1;
          }
        }
        if (runLen >= 5) score += 3 + (runLen - 5);
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = mGrid[r][c];
          if (v === mGrid[r][c + 1] && v === mGrid[r + 1][c] && v === mGrid[r + 1][c + 1]) score += 3;
        }
      }
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) if (mGrid[r][c]) dark++;
      }
      const ratio = Math.abs((dark * 100) / (size * size) - 50);
      score += Math.floor(ratio / 5) * 10;
      return score;
    };

    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const cand = grid.map((row) => Int8Array.from(row));
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && maskFn[m](r, c)) cand[r][c] ^= 1;
        }
      }
      writeFormat(cand, m);
      const sc = penaltyScore(cand);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = cand;
      }
    }
    return bestGrid;
  }

  function renderQrSvg(text) {
    const matrix = encodeQrMatrix(text);
    const size = matrix.length;
    const quiet = 4;
    const total = size + quiet * 2;
    let pathD = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) {
          pathD += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" ` +
      `role="img" aria-label="QR Code carte de fidélité" shape-rendering="crispEdges" ` +
      `style="width:100%;max-width:290px;height:auto;display:block;margin:0 auto;background:#FFFFFF;">` +
      `<rect width="${total}" height="${total}" fill="#FFFFFF"/>` +
      `<path d="${pathD}" fill="#000000"/>` +
      `</svg>`
    );
  }

  function renderLoyaltyCodeSvg(type, value) {
    const clean = String(value || '').trim();
    if (!clean) return '';
    if (type === 'qr') {
      return renderQrSvg(clean);
    }
    if (isValidEan13(clean)) {
      return renderEan13Svg(clean);
    }
    return renderCode128Svg(clean);
  }

  global.CoursesBarcodes = {
    isValidEan13,
    renderEan13Svg,
    renderCode128Svg,
    renderQrSvg,
    renderLoyaltyCodeSvg,
  };
})(window);
