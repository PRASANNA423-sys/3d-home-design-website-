import * as THREE from 'three';

export interface ProceduralTextureSet {
  concrete: THREE.CanvasTexture;
  concreteNormal: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  brickNormal: THREE.CanvasTexture;
  stucco: THREE.CanvasTexture;
  stuccoNormal: THREE.CanvasTexture;
  stonePlinth: THREE.CanvasTexture;
  stonePlinthNormal: THREE.CanvasTexture;
  stonePlinthRoughness: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  groovedWood: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  gateWood: THREE.CanvasTexture;
  sageScored: THREE.CanvasTexture;
  compoundStone: THREE.CanvasTexture;
  compoundStoneNormal: THREE.CanvasTexture;
  shrinePortrait: THREE.CanvasTexture;
  floorTile: THREE.CanvasTexture;
  floorTileNormal: THREE.CanvasTexture;
  floorTileRoughness: THREE.CanvasTexture;
  terraceTile: THREE.CanvasTexture;
  terraceTileNormal: THREE.CanvasTexture;
  granite: THREE.CanvasTexture;
  graniteRoughness: THREE.CanvasTexture;
  kitchenTile: THREE.CanvasTexture;
  kitchenTileNormal: THREE.CanvasTexture;
  fabric: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  fabricRoughness: THREE.CanvasTexture;
  curtainFabric: THREE.CanvasTexture;
  curtainNormal: THREE.CanvasTexture;
  brushedMetalNormal: THREE.CanvasTexture;
  tvScreen: THREE.CanvasTexture;
  wallArtA: THREE.CanvasTexture;
  wallArtB: THREE.CanvasTexture;
  bookshelf: THREE.CanvasTexture;
  solarPanel: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  foliage: THREE.CanvasTexture;
  foliageNormal: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  paver: THREE.CanvasTexture;
  paverNormal: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
  blueprintMat: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  cloudSoft: THREE.CanvasTexture;
  setMaxAnisotropy: (aniso: number) => void;
  dispose: () => void;
}

// Deterministic fast PRNG so procedural stone/wood/stucco variations never jitter across reloads
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tileable 2D value noise for seamless organic plaster, stone, grass, and bark
function makeTileableNoise(gridSize: number, seed: number) {
  const rng = mulberry32(seed);
  const grid = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  return (u: number, v: number): number => {
    const x = (((u % 1) + 1) % 1) * gridSize;
    const y = (((v % 1) + 1) % 1) * gridSize;
    const x0 = Math.floor(x) % gridSize;
    const y0 = Math.floor(y) % gridSize;
    const x1 = (x0 + 1) % gridSize;
    const y1 = (y0 + 1) % gridSize;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = grid[y0 * gridSize + x0];
    const b = grid[y0 * gridSize + x1];
    const c = grid[y1 * gridSize + x0];
    const d = grid[y1 * gridSize + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a tileable tangent-space normal map directly from a grayscale height canvas.
 * Kept in linear color space (NoColorSpace) for physically accurate micro-relief.
 */
function createNormalMapFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  maxAnisotropy: number,
  strength: number,
  repeatX: number,
  repeatY: number,
  sampleSize = 256,
): THREE.CanvasTexture {
  const tmpCanvas = document.createElement('canvas');
  tmpCanvas.width = sampleSize;
  tmpCanvas.height = sampleSize;
  const tmpCtx = tmpCanvas.getContext('2d')!;
  tmpCtx.drawImage(sourceCanvas, 0, 0, sampleSize, sampleSize);
  const srcData = tmpCtx.getImageData(0, 0, sampleSize, sampleSize).data;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = sampleSize;
  normalCanvas.height = sampleSize;
  const outCtx = normalCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(sampleSize, sampleSize);
  const dst = outImg.data;

  const sampleH = (x: number, y: number): number => {
    const wx = ((x % sampleSize) + sampleSize) % sampleSize;
    const wy = ((y % sampleSize) + sampleSize) % sampleSize;
    const idx = (wy * sampleSize + wx) * 4;
    return (srcData[idx] * 0.299 + srcData[idx + 1] * 0.587 + srcData[idx + 2] * 0.114) / 255;
  };

  for (let y = 0; y < sampleSize; y++) {
    for (let x = 0; x < sampleSize; x++) {
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const i = (y * sampleSize + x) * 4;
      dst[i] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return configureTexture(normalCanvas, maxAnisotropy, repeatX, repeatY, false);
}

function createConcreteMaps(maxAnisotropy: number, size: number) {
  const rng = mulberry32(101);
  const nLow = makeTileableNoise(8, 102);
  const nMid = makeTileableNoise(24, 103);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const fbm = nLow(u, v) * 0.55 + nMid(u, v) * 0.3 + rng() * 0.15;
      const shade = Math.round(134 + fbm * 42);
      const i = (y * size + x) * 4;
      d[i] = shade;
      d[i + 1] = shade + 1;
      d[i + 2] = shade + 3;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Formwork shuttering panel seams & subtle tie-cone pockets
  ctx.strokeStyle = 'rgba(55, 62, 70, 0.24)';
  ctx.lineWidth = 1.5;
  const step = Math.round(size / 4);
  for (let p = 0; p < size; p += step) {
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(65, 72, 80, 0.35)';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      ctx.beginPath();
      ctx.arc((col + 0.5) * (size / 2), (row + 0.5) * step, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, 3, 3, true),
    normal: createNormalMapFromCanvas(canvas, maxAnisotropy, 2.0, 3, 3, Math.min(256, size)),
  };
}

function createBrickMaps(maxAnisotropy: number, size: number) {
  const rng = mulberry32(204);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9c968d';
  ctx.fillRect(0, 0, size, size);

  const hSize = Math.min(256, size);
  const hCanvas = document.createElement('canvas');
  hCanvas.width = hSize;
  hCanvas.height = hSize;
  const hCtx = hCanvas.getContext('2d')!;
  hCtx.fillStyle = '#383838';
  hCtx.fillRect(0, 0, hSize, hSize);

  const rows = 16;
  const cols = 8;
  const bh = size / rows;
  const bw = size / cols;
  const mortar = Math.max(2, size * 0.007);
  const scaleH = hSize / size;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : bw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const v = Math.floor(rng() * 28) - 14;
      const rr = Math.min(255, Math.max(0, 170 + v));
      const gg = Math.min(255, Math.max(0, 86 + Math.floor(v * 0.6)));
      const bb = Math.min(255, Math.max(0, 62 + Math.floor(v * 0.4)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x + mortar * 0.5, y + mortar * 0.5, bw - mortar, bh - mortar);

      const hv = 192 + Math.floor(rng() * 44);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(
        (x + mortar * 0.5) * scaleH,
        (y + mortar * 0.5) * scaleH,
        (bw - mortar) * scaleH,
        (bh - mortar) * scaleH,
      );
    }
  }
  return {
    map: configureTexture(canvas, maxAnisotropy, 4, 3, true),
    normal: createNormalMapFromCanvas(hCanvas, maxAnisotropy, 2.3, 4, 3, hSize),
  };
}

function createStuccoMaps(maxAnisotropy: number, size: number) {
  const rng = mulberry32(305);
  const nCloud = makeTileableNoise(6, 306);
  const nFine = makeTileableNoise(32, 307);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  // Seamless plaster micro-troweling + subtle mineral speckles so walls never look flat
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const organic = nCloud(u, v) * 0.45 + nFine(u, v) * 0.35 + rng() * 0.2;
      const val = Math.round(229 + organic * 23);
      const i = (y * size + x) * 4;
      d[i] = val;
      d[i + 1] = val - 1;
      d[i + 2] = val - 3;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: configureTexture(canvas, maxAnisotropy, 4, 4, true),
    normal: createNormalMapFromCanvas(canvas, maxAnisotropy, 1.45, 4, 4, Math.min(256, size)),
  };
}

function createStonePlinthMaps(maxAnisotropy: number, size: number) {
  const rng = mulberry32(411);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const hSize = Math.min(256, size);
  const hCanvas = document.createElement('canvas');
  hCanvas.width = hSize;
  hCanvas.height = hSize;
  const hCtx = hCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = hSize;
  rCanvas.height = hSize;
  const rCtx = rCanvas.getContext('2d')!;

  ctx.fillStyle = '#262b33';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#2a2a2a';
  hCtx.fillRect(0, 0, hSize, hSize);
  rCtx.fillStyle = '#d0d0d0';
  rCtx.fillRect(0, 0, hSize, hSize);

  const rows = 10;
  const bh = size / rows;
  const sc = hSize / size;
  for (let r = 0; r < rows; r++) {
    let curX = -(r % 2) * (size * 0.14);
    while (curX < size) {
      const bw = size * (0.24 + rng() * 0.18);
      const shade = 52 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
      ctx.fillRect(curX + 2, r * bh + 2, bw - 4, bh - 4);

      const hv = 145 + Math.floor(rng() * 85);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect((curX + 2) * sc, (r * bh + 2) * sc, (bw - 4) * sc, (bh - 4) * sc);

      const rv = 155 + Math.floor(rng() * 55);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect((curX + 2) * sc, (r * bh + 2) * sc, (bw - 4) * sc, (bh - 4) * sc);

      curX += bw;
    }
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, 5, 1.5, true),
    normal: createNormalMapFromCanvas(hCanvas, maxAnisotropy, 2.4, 5, 1.5, hSize),
    roughness: configureTexture(rCanvas, maxAnisotropy, 5, 1.5, false),
  };
}

function createWoodMaps(maxAnisotropy: number, size: number) {
  const rng = mulberry32(509);
  const nGrain = makeTileableNoise(16, 510);
  const nFine = makeTileableNoise(48, 512);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  // Fine Burma teak grain + organic pore flecks (no harsh sinusoidal stripes)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n = nGrain(u * 2.5, v * 0.45);
      const streak = nFine(u * 1.4, v * 12);
      const ring = Math.sin((u * 14 + n * 2.8) * Math.PI) * 0.5 + 0.5;
      const t = THREE.MathUtils.clamp(ring * 0.35 + n * 0.4 + streak * 0.2 + rng() * 0.05, 0, 1);

      const r = Math.round(166 + t * 44);
      const g = Math.round(112 + t * 38);
      const b = Math.round(68 + t * 26);
      const i = (y * size + x) * 4;
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Crisp narrow plank bevel seams
  ctx.strokeStyle = 'rgba(42, 22, 8, 0.24)';
  ctx.lineWidth = 1.25;
  const plankStep = size / 8;
  for (let x = 0; x < size; x += plankStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  // Uniform satin timber roughness map (subtle pore variance, avoids plastic sheen)
  const rSize = Math.min(256, size);
  const rCanvas = document.createElement('canvas');
  rCanvas.width = rSize;
  rCanvas.height = rSize;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, rSize, rSize);
  for (let y = 0; y < rSize; y += 2) {
    const rv = 152 + Math.floor(rng() * 26);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, rSize, 2);
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, 2, 2, true),
    normal: createNormalMapFromCanvas(canvas, maxAnisotropy, 0.9, 2, 2, rSize),
    roughness: configureTexture(rCanvas, maxAnisotropy, 2, 2, false),
  };
}

function createFloorTileMaps(
  maxAnisotropy: number,
  baseHex: string,
  groutHex: string,
  gridCount: number,
  repeat: number,
  size: number,
) {
  const rng = mulberry32(601 + gridCount * 17);
  const nCloud = makeTileableNoise(12, 602 + gridCount);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(baseHex);
  const step = size / gridCount;

  // Per-tile organic mineral warmth variance (gives realistic stone slab variation)
  for (let ty = 0; ty < gridCount; ty++) {
    for (let tx = 0; tx < gridCount; tx++) {
      const delta = (rng() - 0.5) * 0.045;
      const c = baseColor.clone().offsetHSL(0, 0, delta);
      ctx.fillStyle = `#${c.getHexString()}`;
      ctx.fillRect(tx * step, ty * step, step, step);
    }
  }

  // Soft cloudy travertine/Calacatta mineral washes (operate on a 256 proxy then upscale smoothly for speed)
  const cloudSize = Math.min(256, size);
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = cloudSize;
  cloudCanvas.height = cloudSize;
  const cloudCtx = cloudCanvas.getContext('2d')!;
  const cloudImg = cloudCtx.createImageData(cloudSize, cloudSize);
  const cd = cloudImg.data;
  for (let y = 0; y < cloudSize; y++) {
    for (let x = 0; x < cloudSize; x++) {
      const w = (nCloud((x / cloudSize) * 2.5, (y / cloudSize) * 2.5) - 0.5) * 28;
      const lum = Math.min(255, Math.max(0, Math.round(238 + w)));
      const i = (y * cloudSize + x) * 4;
      cd[i] = lum;
      cd[i + 1] = lum - 1;
      cd[i + 2] = lum - 3;
      cd[i + 3] = 52;
    }
  }
  cloudCtx.putImageData(cloudImg, 0, 0);
  ctx.drawImage(cloudCanvas, 0, 0, size, size);

  // Realistic multi-layered Italian marble veining: primary mineral ribbons + fine capillaries
  for (let i = 0; i < 64; i++) {
    const isWarmGold = i % 5 === 0;
    const isHighlight = i % 3 === 0;
    ctx.strokeStyle = isWarmGold
      ? 'rgba(176, 146, 108, 0.14)'
      : isHighlight
        ? 'rgba(255, 255, 255, 0.30)'
        : 'rgba(116, 118, 124, 0.14)';
    ctx.lineWidth = isWarmGold ? 1.4 + rng() * 1.6 : 0.6 + rng() * 2.1;
    ctx.beginPath();
    const sx = rng() * size;
    const sy = rng() * size;
    const mx1 = sx + (rng() - 0.2) * size * 0.22;
    const my1 = sy + (rng() - 0.5) * size * 0.24;
    const mx2 = sx + size * 0.28 + (rng() - 0.5) * size * 0.18;
    const my2 = sy + (rng() - 0.5) * size * 0.24;
    const ex = sx + size * 0.48;
    const ey = sy + (rng() - 0.5) * size * 0.16;
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(mx1, my1, mx2, my2, ex, ey);
    ctx.stroke();
  }

  const hSize = Math.min(512, size);
  const hCanvas = document.createElement('canvas');
  hCanvas.width = hSize;
  hCanvas.height = hSize;
  const hCtx = hCanvas.getContext('2d')!;
  hCtx.fillStyle = '#ececec';
  hCtx.fillRect(0, 0, hSize, hSize);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = hSize;
  rCanvas.height = hSize;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#303030';
  rCtx.fillRect(0, 0, hSize, hSize);

  // Subtle tile-by-tile roughness sheen variation
  const rStep = hSize / gridCount;
  for (let ty = 0; ty < gridCount; ty++) {
    for (let tx = 0; tx < gridCount; tx++) {
      const rv = 40 + Math.floor(rng() * 18);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(tx * rStep, ty * rStep, rStep, rStep);
    }
  }

  ctx.strokeStyle = groutHex;
  ctx.lineWidth = Math.max(2, size * 0.0042);
  hCtx.strokeStyle = '#282828';
  hCtx.lineWidth = Math.max(2, hSize * 0.006);
  rCtx.strokeStyle = '#e2e2e2';
  rCtx.lineWidth = Math.max(2, hSize * 0.006);

  const stepHalf = hSize / gridCount;
  for (let i = 0; i <= gridCount; i++) {
    const p = i * step;
    const ph = i * stepHalf;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();

    hCtx.beginPath();
    hCtx.moveTo(ph, 0);
    hCtx.lineTo(ph, hSize);
    hCtx.stroke();
    hCtx.beginPath();
    hCtx.moveTo(0, ph);
    hCtx.lineTo(hSize, ph);
    hCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(ph, 0);
    rCtx.lineTo(ph, hSize);
    rCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(0, ph);
    rCtx.lineTo(hSize, ph);
    rCtx.stroke();
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, repeat, repeat, true),
    normal: createNormalMapFromCanvas(hCanvas, maxAnisotropy, 1.55, repeat, repeat, hSize),
    roughness: configureTexture(rCanvas, maxAnisotropy, repeat, repeat, false),
  };
}

function createKitchenBacksplashMaps(maxAnisotropy: number) {
  const rng = mulberry32(640);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = 256;
  hCanvas.height = 256;
  const hCtx = hCanvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);
  hCtx.fillStyle = '#404040';
  hCtx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const bh = 256 / rows;
  const bw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : bw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const shade = 236 + Math.floor(rng() * 14);
      ctx.fillStyle = `rgb(${shade},${shade},${shade + 3})`;
      ctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
      hCtx.fillStyle = '#ededed';
      hCtx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }
  return {
    map: configureTexture(canvas, maxAnisotropy, 4, 2, true),
    normal: createNormalMapFromCanvas(hCanvas, maxAnisotropy, 1.7, 4, 2, 256),
  };
}

function createGraniteMaps(maxAnisotropy: number) {
  const rng = mulberry32(701);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2028';
  ctx.fillRect(0, 0, 256, 256);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 256;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#2e2e2e';
  rCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4800; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const pick = rng();
    if (pick < 0.65) {
      const v = 32 + Math.floor(rng() * 44);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
      ctx.fillRect(x, y, 2, 2);
    } else if (pick < 0.92) {
      const v = 90 + Math.floor(rng() * 55);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    } else {
      ctx.fillStyle = 'rgba(218, 232, 248, 0.78)';
      ctx.fillRect(x, y, 1.5, 1.5);
      rCtx.fillStyle = '#141414';
      rCtx.fillRect(x, y, 2, 2);
    }
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, 3, 2, true),
    roughness: configureTexture(rCanvas, maxAnisotropy, 3, 2, false),
  };
}

function createFabricMaps(maxAnisotropy: number) {
  const rng = mulberry32(801);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ececec';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 4) {
    const v = 225 + ((y / 4) % 2) * 14 + Math.floor(rng() * 8);
    ctx.fillStyle = `rgb(${v},${v - 1},${v - 3})`;
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 4) {
    const v = 216 + ((x / 4) % 2) * 16 + Math.floor(rng() * 8);
    ctx.fillStyle = `rgba(${v},${v},${v - 2},0.55)`;
    ctx.fillRect(x, 0, 2, 256);
  }

  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 256;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    rCtx.fillStyle = (y / 4) % 2 === 0 ? '#e4e4e4' : '#c4c4c4';
    rCtx.fillRect(0, y, 256, 2);
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, 6, 6, true),
    normal: createNormalMapFromCanvas(canvas, maxAnisotropy, 1.9, 6, 6, 256),
    roughness: configureTexture(rCanvas, maxAnisotropy, 6, 6, false),
  };
}

function createCurtainMaps(maxAnisotropy: number) {
  const rng = mulberry32(820);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  for (let x = 0; x < 256; x++) {
    const pleat = Math.sin((x / 256) * Math.PI * 12) * 0.5 + 0.5;
    const v = Math.round(186 + pleat * 58 + (rng() - 0.5) * 6);
    ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
    ctx.fillRect(x, 0, 1, 256);
  }
  return {
    map: configureTexture(canvas, maxAnisotropy, 1, 1, true),
    normal: createNormalMapFromCanvas(canvas, maxAnisotropy, 2.8, 1, 1, 256),
  };
}

function createBrushedMetalNormal(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = mulberry32(850);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 112 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  return createNormalMapFromCanvas(canvas, maxAnisotropy, 1.15, 2, 2, 256);
}

function createTvScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, 576);
  sky.addColorStop(0, '#0b1630');
  sky.addColorStop(0.36, '#1e4e8c');
  sky.addColorStop(0.58, '#f08a4b');
  sky.addColorStop(0.72, '#412e47');
  sky.addColorStop(1, '#09111f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 576);

  const sunGrad = ctx.createRadialGradient(690, 290, 12, 690, 290, 210);
  sunGrad.addColorStop(0, 'rgba(255, 250, 224, 0.96)');
  sunGrad.addColorStop(0.3, 'rgba(251, 191, 36, 0.42)');
  sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0.0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, 1024, 576);

  // Layered distant alpine ridges
  ctx.fillStyle = '#243554';
  ctx.beginPath();
  ctx.moveTo(0, 395);
  ctx.lineTo(180, 275);
  ctx.lineTo(355, 335);
  ctx.lineTo(545, 240);
  ctx.lineTo(745, 325);
  ctx.lineTo(920, 260);
  ctx.lineTo(1024, 300);
  ctx.lineTo(1024, 430);
  ctx.lineTo(0, 430);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#111b2d';
  ctx.beginPath();
  ctx.moveTo(0, 425);
  ctx.lineTo(145, 345);
  ctx.lineTo(295, 385);
  ctx.lineTo(485, 315);
  ctx.lineTo(665, 390);
  ctx.lineTo(860, 340);
  ctx.lineTo(1024, 385);
  ctx.lineTo(1024, 435);
  ctx.lineTo(0, 435);
  ctx.closePath();
  ctx.fill();

  // Mirror lake reflection
  const lake = ctx.createLinearGradient(0, 420, 0, 576);
  lake.addColorStop(0, '#1e3554');
  lake.addColorStop(0.5, '#132238');
  lake.addColorStop(1, '#09111f');
  ctx.fillStyle = lake;
  ctx.fillRect(0, 420, 1024, 156);

  ctx.fillStyle = 'rgba(253, 212, 130, 0.26)';
  for (let y = 432; y < 560; y += 10) {
    const w = 190 - (y - 432) * 0.85;
    ctx.fillRect(690 - w * 0.5, y, w, 3);
  }

  const tex = configureTexture(canvas, maxAnisotropy, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createWallArtTexture(maxAnisotropy: number, variant: 'A' | 'B'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = variant === 'A' ? '#f4efe6' : '#e6ebe9';
  ctx.fillRect(0, 0, 256, 192);

  // Inner gallery passe-partout mat border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 232, 168);

  if (variant === 'A') {
    // Mid-century terracotta + slate sun arch abstraction
    const sunGrad = ctx.createRadialGradient(148, 74, 6, 148, 74, 46);
    sunGrad.addColorStop(0, '#f59e0b');
    sunGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(148, 74, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(96, 152, 62, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#9a5b3e';
    ctx.beginPath();
    ctx.arc(166, 156, 48, Math.PI, 0);
    ctx.fill();
  } else {
    // Serene botanical sage & gold geometric linework
    ctx.fillStyle = '#4f6d5a';
    ctx.beginPath();
    ctx.ellipse(94, 98, 28, 52, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f8f79';
    ctx.beginPath();
    ctx.ellipse(148, 88, 26, 48, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4a359';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 96, 54, 0.3, Math.PI * 1.45);
    ctx.stroke();
  }

  const tex = configureTexture(canvas, maxAnisotropy, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createBookshelfTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = mulberry32(870);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d221b';
  ctx.fillRect(0, 0, 256, 256);

  // Curated designer book palette (espresso, linen, navy, terracotta, warm taupe, gold trim)
  const spinePalette = ['#e7e2d8', '#334155', '#786254', '#5c493c', '#9c6244', '#cbd5e1', '#1e293b'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = shelf * 64;
    let x = 10;
    let emptySpot = 0;
    while (x < 238) {
      if (emptySpot === 0 && rng() < 0.28 && x > 50 && x < 190) {
        // Leave curated open shelf niche with ceramic pot
        ctx.fillStyle = '#dfd8cc';
        ctx.beginPath();
        ctx.ellipse(x + 16, sy + 45, 9, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        x += 36;
        emptySpot = 1;
        continue;
      }
      const bw = 8 + Math.floor(rng() * 8);
      const bh = 34 + Math.floor(rng() * 14);
      ctx.fillStyle = spinePalette[Math.floor(rng() * spinePalette.length)];
      ctx.fillRect(x, sy + 56 - bh, bw, bh);
      ctx.fillStyle = 'rgba(212, 163, 89, 0.35)';
      ctx.fillRect(x + 1, sy + 62 - bh, bw - 2, 2);
      x += bw + 1;
    }
    ctx.fillStyle = '#744b2c';
    ctx.fillRect(0, sy + 56, 256, 8);
  }
  return configureTexture(canvas, maxAnisotropy, 1, 1, true);
}

function createSolarPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1e38';
  ctx.fillRect(0, 0, 256, 256);

  const cols = 6;
  const rows = 10;
  const cw = 256 / cols;
  const ch = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#0f284a' : '#122e54';
      ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
      ctx.strokeStyle = 'rgba(180, 210, 240, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(c * cw + cw * 0.5, r * ch + 2);
      ctx.lineTo(c * cw + cw * 0.5, (r + 1) * ch - 2);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 252, 252);
  return configureTexture(canvas, maxAnisotropy, 1, 1, true);
}

function createBarkMaps(maxAnisotropy: number) {
  const rng = mulberry32(901);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4c382c';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 2) {
    const ridge = Math.sin(x * 0.25) * 14 + (rng() - 0.5) * 18;
    const r = Math.min(255, Math.max(0, Math.round(78 + ridge)));
    const g = Math.min(255, Math.max(0, Math.round(58 + ridge * 0.75)));
    const b = Math.min(255, Math.max(0, Math.round(44 + ridge * 0.55)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, 0, 2, 256);
  }
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = 'rgba(24, 16, 12, 0.35)';
    ctx.fillRect(rng() * 256, rng() * 256, 2, 16 + rng() * 26);
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, 2, 3, true),
    normal: createNormalMapFromCanvas(canvas, maxAnisotropy, 2.4, 2, 3, 256),
  };
}

function createFoliageMaps(maxAnisotropy: number) {
  const rng = mulberry32(915);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#335d31';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const lx = rng() * 256;
    const ly = rng() * 256;
    const radX = 5 + rng() * 7;
    const radY = 3 + rng() * 4;
    const g = 88 + Math.floor(rng() * 58);
    const r = Math.round(g * 0.58);
    const b = Math.round(g * 0.44);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.ellipse(lx, ly, radX, radY, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, 2, 2, true),
    normal: createNormalMapFromCanvas(canvas, maxAnisotropy, 1.85, 2, 2, 256),
  };
}

function createGrassTexture(maxAnisotropy: number, size: number): THREE.CanvasTexture {
  const rng = mulberry32(930);
  const nLawn = makeTileableNoise(12, 931);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#568144';
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const patch = nLawn((x / size) * 3, (y / size) * 3);
      const blade = rng() * 0.42;
      const g = Math.round(108 + patch * 34 + blade * 28);
      const r = Math.round(68 + patch * 22 + blade * 16);
      const b = Math.round(50 + patch * 14 + blade * 10);
      const i = (y * size + x) * 4;
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return configureTexture(canvas, maxAnisotropy, 14, 14, true);
}

function createPaverMaps(maxAnisotropy: number, size: number) {
  const rng = mulberry32(950);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#565c64';
  ctx.fillRect(0, 0, size, size);

  const hSize = Math.min(256, size);
  const hCanvas = document.createElement('canvas');
  hCanvas.width = hSize;
  hCanvas.height = hSize;
  const hCtx = hCanvas.getContext('2d')!;
  hCtx.fillStyle = '#343434';
  hCtx.fillRect(0, 0, hSize, hSize);

  const rows = 8;
  const cols = 4;
  const bw = size / cols;
  const bh = size / rows;
  const sc = hSize / size;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : bw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const shade = 124 + Math.floor(rng() * 32);
      ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 5})`;
      ctx.fillRect(c * bw + off + 3, r * bh + 3, bw - 6, bh - 6);

      const hv = 198 + Math.floor(rng() * 32);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(
        (c * bw + off + 3) * sc,
        (r * bh + 3) * sc,
        (bw - 6) * sc,
        (bh - 6) * sc,
      );
    }
  }
  return {
    map: configureTexture(canvas, maxAnisotropy, 3, 3, true),
    normal: createNormalMapFromCanvas(hCanvas, maxAnisotropy, 2.0, 3, 3, hSize),
  };
}

function createAsphaltMaps(maxAnisotropy: number) {
  const rng = mulberry32(970);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const img = ctx.createImageData(256, 256);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const speck = rng() < 0.14 ? 58 + Math.floor(rng() * 32) : 34 + Math.floor(rng() * 18);
    d[i] = speck;
    d[i + 1] = speck + 2;
    d[i + 2] = speck + 6;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: configureTexture(canvas, maxAnisotropy, 18, 4, true),
    normal: createNormalMapFromCanvas(canvas, maxAnisotropy, 1.5, 18, 4, 256),
  };
}

function createBlueprintMatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const pxPerFt = 1024 / 51;

  ctx.fillStyle = '#0d1b2a';
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
  ctx.lineWidth = 1;
  for (let ft = 0; ft <= 51; ft++) {
    const p = ft * pxPerFt;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 1016, 1016);

  const bx = 15.5 * pxPerFt;
  const bz = 4.0 * pxPerFt;
  const bw = 33.0 * pxPerFt;
  const bd = 42.0 * pxPerFt;

  ctx.fillStyle = 'rgba(14, 116, 144, 0.22)';
  ctx.fillRect(bx, bz, bw, bd);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, bz, bw, bd);

  const gridX = [15.875, 32.625, 48.125];
  const gridZ = [4.375, 16.75, 34.5, 45.625];
  const xLabels = ['A', 'B', 'C'];
  const zLabels = ['4', '3', '2', '1'];

  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 1.5;

  gridX.forEach((gx, idx) => {
    const x = gx * pxPerFt;
    ctx.beginPath();
    ctx.moveTo(x, 22);
    ctx.lineTo(x, 1002);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(xLabels[idx], x - 6, 36);
  });

  gridZ.forEach((gz, idx) => {
    const y = gz * pxPerFt;
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(1002, y);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(zLabels[idx], 26, y + 6);
  });
  ctx.setLineDash([]);

  const drawRoomLabel = (
    xFt: number,
    zFt: number,
    wFt: number,
    dFt: number,
    title: string,
    dim: string,
  ) => {
    const rx = xFt * pxPerFt;
    const rz = zFt * pxPerFt;
    const rw = wFt * pxPerFt;
    const rd = dFt * pxPerFt;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, rz, rw, rd);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, rx + rw / 2, rz + rd / 2 - 6);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '14px monospace';
    ctx.fillText(dim, rx + rw / 2, rz + rd / 2 + 15);
  };

  drawRoomLabel(16.25, 4.75, 18.75, 12.0, 'MASTER BED', `18'-9" × 12'-0"`);
  drawRoomLabel(35.375, 4.75, 6.0, 12.0, 'TOILET 1', `6'-0"×12'-0"`);
  drawRoomLabel(41.75, 4.75, 6.0, 12.0, 'TOILET 2', `6'-0"×12'-0"`);
  drawRoomLabel(16.25, 17.125, 31.5, 17.0, 'HALL & DINING', `31'-6" × 17'-0"`);
  drawRoomLabel(16.25, 34.5, 16.0, 10.75, 'KITCHEN', `16'-0" × 10'-9"`);
  drawRoomLabel(32.625, 34.875, 15.1, 10.375, 'PARKING', `15'-6" × 10'-4.5"`);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`SETBACK 15'-6"`, 7.75 * pxPerFt, 25.5 * pxPerFt);
  ctx.fillText(`SETBACK 4'-0"`, 32 * pxPerFt, 2.2 * pxPerFt);
  ctx.fillText(`FRONT SETBACK 5'-0"`, 32 * pxPerFt, 48.8 * pxPerFt);
  ctx.fillText(`51'-0" × 51'-0" PLOT  |  BUILT FOOTPRINT 33'-0" × 42'-0" (1,386 SQ.FT/FLOOR)`, 512, 996);

  const tex = configureTexture(canvas, maxAnisotropy, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 28, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCloudSoftTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const lobes: Array<[number, number, number, number]> = [
    [128, 134, 96, 0.72],
    [82, 144, 62, 0.56],
    [176, 142, 64, 0.56],
    [110, 102, 58, 0.58],
    [152, 108, 54, 0.54],
  ];
  for (const [cx, cy, r, alpha] of lobes) {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    grad.addColorStop(0.55, `rgba(255, 255, 255, ${alpha * 0.45})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGroovedWoodTexture(maxAnisotropy: number, size: number): THREE.CanvasTexture {
  const rng = mulberry32(980);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2dcc4';
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal teak grain without sinusoidal stripes
  for (let y = 0; y < size; y += 2) {
    const tone = 234 + Math.floor(rng() * 18);
    ctx.fillStyle = `rgb(${tone},${tone - 14},${tone - 32})`;
    ctx.fillRect(0, y, size, 2);
  }

  // Sharp narrow shadow reveals matching architect's tongue-and-groove teak planks
  ctx.fillStyle = 'rgba(48, 25, 11, 0.72)';
  const grooveStep = Math.round(size / 8);
  for (let y = 0; y < size; y += grooveStep) {
    ctx.fillRect(0, y, size, Math.max(2, Math.round(size * 0.005)));
  }
  return configureTexture(canvas, maxAnisotropy, 1, 2, true);
}

function createGateWoodTexture(maxAnisotropy: number, size: number): THREE.CanvasTexture {
  const rng = mulberry32(990);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d99a5b';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 2) {
    const v = Math.floor(rng() * 14);
    ctx.fillStyle = `rgb(${212 + v},${144 + v},${84 + Math.floor(v * 0.6)})`;
    ctx.fillRect(x, 0, 2, size);
  }

  ctx.strokeStyle = '#2a1d14';
  ctx.lineWidth = Math.max(2, size * 0.008);
  const cols = 4;
  const cw = size / cols;
  for (let c = 0; c < cols; c++) {
    const x = c * cw;
    ctx.strokeRect(x, 0, cw, size);
    const ratios = c % 2 === 0 ? [0.23, 0.56, 0.8] : [0.18, 0.41, 0.7];
    for (const ratio of ratios) {
      const ry = ratio * size;
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x + cw, ry);
      ctx.stroke();
    }
  }
  return configureTexture(canvas, maxAnisotropy, 1, 1, true);
}

function createSageScoredTexture(maxAnisotropy: number, size: number): THREE.CanvasTexture {
  const rng = mulberry32(995);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7ede4';
  ctx.fillRect(0, 0, size, size);

  const pts = Math.round((size * size) / 48);
  for (let i = 0; i < pts; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = 224 + Math.floor(rng() * 20);
    ctx.fillStyle = `rgb(${v},${v + 2},${v - 2})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Architect's diagonal V/Y geometric stucco groove motif on left FF volume
  ctx.strokeStyle = 'rgba(34, 42, 38, 0.58)';
  ctx.lineWidth = Math.max(2.5, size * 0.006);
  const segs: Array<[number, number, number, number]> = [
    [0.05, 0.08, 0.95, 0.48],
    [0.95, 0.48, 0.12, 0.92],
    [0.52, 0.28, 0.05, 0.74],
    [0.58, 0.68, 0.95, 0.94],
  ];
  for (const [x0, y0, x1, y1] of segs) {
    ctx.beginPath();
    ctx.moveTo(x0 * size, y0 * size);
    ctx.lineTo(x1 * size, y1 * size);
    ctx.stroke();
  }

  const tex = configureTexture(canvas, maxAnisotropy, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createCompoundStoneMaps(maxAnisotropy: number, size: number) {
  const rng = mulberry32(998);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const hSize = Math.min(256, size);
  const hCanvas = document.createElement('canvas');
  hCanvas.width = hSize;
  hCanvas.height = hSize;
  const hCtx = hCanvas.getContext('2d')!;

  ctx.fillStyle = '#dde2d9';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#e5e5e5';
  hCtx.fillRect(0, 0, hSize, hSize);

  const rows = 2;
  const cols = 3;
  const bw = size / cols;
  const bh = size / rows;
  const sh = hSize / rows;
  const sw = hSize / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = 224 + Math.floor(rng() * 14);
      ctx.fillStyle = `rgb(${shade},${shade + 3},${shade - 3})`;
      ctx.fillRect(c * bw + 3, r * bh + 3, bw - 6, bh - 6);

      const hv = 210 + Math.floor(rng() * 25);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(c * sw + 2, r * sh + 2, sw - 4, sh - 4);
    }
  }

  ctx.strokeStyle = 'rgba(42, 48, 44, 0.56)';
  ctx.lineWidth = Math.max(2, size * 0.005);
  ctx.strokeRect(1, 1, size - 2, size - 2);
  for (let c = 1; c < cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * bw, 0);
    ctx.lineTo(c * bw, size);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, bh);
  ctx.lineTo(size, bh);
  ctx.stroke();

  const map = configureTexture(canvas, maxAnisotropy, 1, 1, true);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  return {
    map,
    normal: createNormalMapFromCanvas(hCanvas, maxAnisotropy, 1.4, 1, 1, hSize),
  };
}

function createShrinePortraitTexture(
  maxAnisotropy: number,
  onAsyncLoad?: () => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 118, 12, 128, 128, 125);
  grad.addColorStop(0, '#fde68a');
  grad.addColorStop(0.5, '#d97706');
  grad.addColorStop(1, '#451a03');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(128, 94, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.moveTo(86, 200);
  ctx.quadraticCurveTo(128, 118, 170, 200);
  ctx.closePath();
  ctx.fill();

  const tex = configureTexture(canvas, maxAnisotropy, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;

  const img = new Image();
  img.onload = () => {
    const sx = Math.round(img.width * 0.715);
    const sy = Math.round(img.height * 0.115);
    const sw = Math.round(img.width * 0.052);
    const sh = Math.round(img.height * 0.075);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 256, 256);
    tex.needsUpdate = true;
    onAsyncLoad?.();
  };
  img.src = '/assets/aistudio/WhatsApp_Image_2026-11-18_at_8.33.06_PM_86159286.jpeg';

  return tex;
}

export function createProceduralTextureSet(
  renderer: THREE.WebGLRenderer,
  onAsyncLoad?: () => void,
): ProceduralTextureSet {
  const maxSupportedAniso = Math.max(1, renderer.capabilities.getMaxAnisotropy());
  const maxAniso = Math.min(8, maxSupportedAniso);
  const isCompact = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 768;
  const texSize = isCompact ? 256 : 512;
  const heroTexSize = isCompact ? 512 : 1024;

  const concreteMaps = createConcreteMaps(maxAniso, texSize);
  const brickMaps = createBrickMaps(maxAniso, texSize);
  const stuccoMaps = createStuccoMaps(maxAniso, texSize);
  const stonePlinthMaps = createStonePlinthMaps(maxAniso, texSize);
  const woodMaps = createWoodMaps(maxAniso, texSize);
  const groovedWood = createGroovedWoodTexture(maxAniso, heroTexSize);
  const gateWood = createGateWoodTexture(maxAniso, heroTexSize);
  const sageScored = createSageScoredTexture(maxAniso, heroTexSize);
  const compoundStoneMaps = createCompoundStoneMaps(maxAniso, texSize);
  const shrinePortrait = createShrinePortraitTexture(maxAniso, onAsyncLoad);
  const floorTileMaps = createFloorTileMaps(maxAniso, '#eee9df', '#c6beb3', 4, 5, heroTexSize);
  const terraceTileMaps = createFloorTileMaps(maxAniso, '#bdb4a6', '#8d8478', 6, 6, texSize);
  const graniteMaps = createGraniteMaps(maxAniso);
  const kitchenTileMaps = createKitchenBacksplashMaps(maxAniso);
  const fabricMaps = createFabricMaps(maxAniso);
  const curtainMaps = createCurtainMaps(maxAniso);
  const brushedMetalNormal = createBrushedMetalNormal(maxAniso);
  const tvScreen = createTvScreenTexture(maxAniso);
  const wallArtA = createWallArtTexture(maxAniso, 'A');
  const wallArtB = createWallArtTexture(maxAniso, 'B');
  const bookshelf = createBookshelfTexture(maxAniso);
  const solarPanel = createSolarPanelTexture(maxAniso);
  const barkMaps = createBarkMaps(maxAniso);
  const foliageMaps = createFoliageMaps(maxAniso);
  const grass = createGrassTexture(maxAniso, texSize);
  const paverMaps = createPaverMaps(maxAniso, texSize);
  const asphaltMaps = createAsphaltMaps(maxAniso);
  const blueprintMat = createBlueprintMatTexture(maxAniso);
  const contactShadow = createContactShadowTexture();
  const cloudSoft = createCloudSoftTexture();

  const allTextures: THREE.CanvasTexture[] = [
    concreteMaps.map,
    concreteMaps.normal,
    brickMaps.map,
    brickMaps.normal,
    stuccoMaps.map,
    stuccoMaps.normal,
    stonePlinthMaps.map,
    stonePlinthMaps.normal,
    stonePlinthMaps.roughness,
    woodMaps.map,
    woodMaps.normal,
    woodMaps.roughness,
    groovedWood,
    gateWood,
    sageScored,
    compoundStoneMaps.map,
    compoundStoneMaps.normal,
    shrinePortrait,
    floorTileMaps.map,
    floorTileMaps.normal,
    floorTileMaps.roughness,
    terraceTileMaps.map,
    terraceTileMaps.normal,
    terraceTileMaps.roughness,
    graniteMaps.map,
    graniteMaps.roughness,
    kitchenTileMaps.map,
    kitchenTileMaps.normal,
    fabricMaps.map,
    fabricMaps.normal,
    fabricMaps.roughness,
    curtainMaps.map,
    curtainMaps.normal,
    brushedMetalNormal,
    tvScreen,
    wallArtA,
    wallArtB,
    bookshelf,
    solarPanel,
    barkMaps.map,
    barkMaps.normal,
    foliageMaps.map,
    foliageMaps.normal,
    grass,
    paverMaps.map,
    paverMaps.normal,
    asphaltMaps.map,
    asphaltMaps.normal,
    blueprintMat,
    contactShadow,
    cloudSoft,
  ];

  const setMaxAnisotropy = (aniso: number) => {
    const clamped = Math.min(maxSupportedAniso, Math.max(1, aniso));
    for (const tex of allTextures) {
      if (tex !== contactShadow && tex !== cloudSoft) {
        tex.anisotropy = clamped;
        tex.needsUpdate = true;
      }
    }
  };

  return {
    concrete: concreteMaps.map,
    concreteNormal: concreteMaps.normal,
    brick: brickMaps.map,
    brickNormal: brickMaps.normal,
    stucco: stuccoMaps.map,
    stuccoNormal: stuccoMaps.normal,
    stonePlinth: stonePlinthMaps.map,
    stonePlinthNormal: stonePlinthMaps.normal,
    stonePlinthRoughness: stonePlinthMaps.roughness,
    wood: woodMaps.map,
    groovedWood,
    woodNormal: woodMaps.normal,
    woodRoughness: woodMaps.roughness,
    gateWood,
    sageScored,
    compoundStone: compoundStoneMaps.map,
    compoundStoneNormal: compoundStoneMaps.normal,
    shrinePortrait,
    floorTile: floorTileMaps.map,
    floorTileNormal: floorTileMaps.normal,
    floorTileRoughness: floorTileMaps.roughness,
    terraceTile: terraceTileMaps.map,
    terraceTileNormal: terraceTileMaps.normal,
    granite: graniteMaps.map,
    graniteRoughness: graniteMaps.roughness,
    kitchenTile: kitchenTileMaps.map,
    kitchenTileNormal: kitchenTileMaps.normal,
    fabric: fabricMaps.map,
    fabricNormal: fabricMaps.normal,
    fabricRoughness: fabricMaps.roughness,
    curtainFabric: curtainMaps.map,
    curtainNormal: curtainMaps.normal,
    brushedMetalNormal,
    tvScreen,
    wallArtA,
    wallArtB,
    bookshelf,
    solarPanel,
    bark: barkMaps.map,
    barkNormal: barkMaps.normal,
    foliage: foliageMaps.map,
    foliageNormal: foliageMaps.normal,
    grass,
    paver: paverMaps.map,
    paverNormal: paverMaps.normal,
    asphalt: asphaltMaps.map,
    asphaltNormal: asphaltMaps.normal,
    blueprintMat,
    contactShadow,
    cloudSoft,
    setMaxAnisotropy,
    dispose: () => {
      for (const tex of allTextures) {
        tex.dispose();
      }
    },
  };
}
