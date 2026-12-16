import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ProceduralTextureSet } from './proceduralTextures';

/**
 * Pooled geometry cache to deduplicate repeated Box/RoundedBox/Cylinder/Sphere/Dodecahedron geometries
 * across structural frames, balusters, louvers, steps, furniture, and landscaping.
 */
export class GeoCache {
  private boxes = new Map<string, THREE.BoxGeometry>();
  private rboxes = new Map<string, RoundedBoxGeometry>();
  private cyls = new Map<string, THREE.CylinderGeometry>();
  private spheres = new Map<string, THREE.SphereGeometry>();
  private dodecas = new Map<string, THREE.DodecahedronGeometry>();

  box(w: number, h: number, d: number): THREE.BoxGeometry {
    const kw = Math.max(0.01, Math.round(w * 100) / 100);
    const kh = Math.max(0.01, Math.round(h * 100) / 100);
    const kd = Math.max(0.01, Math.round(d * 100) / 100);
    const key = `${kw}|${kh}|${kd}`;
    let geo = this.boxes.get(key);
    if (!geo) {
      geo = new THREE.BoxGeometry(kw, kh, kd);
      this.boxes.set(key, geo);
    }
    return geo;
  }

  rbox(w: number, h: number, d: number, radius = 0.08, segs = 3): RoundedBoxGeometry {
    const kw = Math.max(0.02, Math.round(w * 100) / 100);
    const kh = Math.max(0.02, Math.round(h * 100) / 100);
    const kd = Math.max(0.02, Math.round(d * 100) / 100);
    const kr = Math.min(radius, Math.min(kw, kh, kd) * 0.44);
    const key = `${kw}|${kh}|${kd}|${kr.toFixed(2)}|${segs}`;
    let geo = this.rboxes.get(key);
    if (!geo) {
      geo = new RoundedBoxGeometry(kw, kh, kd, segs, kr);
      this.rboxes.set(key, geo);
    }
    return geo;
  }

  cyl(rTop: number, rBot: number, h: number, segs = 12): THREE.CylinderGeometry {
    const key = `${rTop.toFixed(2)}|${rBot.toFixed(2)}|${h.toFixed(2)}|${segs}`;
    let geo = this.cyls.get(key);
    if (!geo) {
      geo = new THREE.CylinderGeometry(rTop, rBot, h, segs);
      this.cyls.set(key, geo);
    }
    return geo;
  }

  sphere(r: number, wSeg = 14, hSeg = 10): THREE.SphereGeometry {
    const key = `${r.toFixed(2)}|${wSeg}|${hSeg}`;
    let geo = this.spheres.get(key);
    if (!geo) {
      geo = new THREE.SphereGeometry(r, wSeg, hSeg);
      this.spheres.set(key, geo);
    }
    return geo;
  }

  dodeca(r: number, detail = 1): THREE.DodecahedronGeometry {
    const key = `${r.toFixed(2)}|${detail}`;
    let geo = this.dodecas.get(key);
    if (!geo) {
      geo = new THREE.DodecahedronGeometry(r, detail);
      this.dodecas.set(key, geo);
    }
    return geo;
  }

  disposeAll() {
    this.boxes.forEach((g) => g.dispose());
    this.rboxes.forEach((g) => g.dispose());
    this.cyls.forEach((g) => g.dispose());
    this.spheres.forEach((g) => g.dispose());
    this.dodecas.forEach((g) => g.dispose());
    this.boxes.clear();
    this.rboxes.clear();
    this.cyls.clear();
    this.spheres.clear();
    this.dodecas.clear();
  }
}

export interface TreeHandle {
  group: THREE.Group;
  crownGroup: THREE.Group;
  phase: number;
}

export function createDetailedTreeGroup(
  textures: ProceduralTextureSet,
  geo: GeoCache,
  x: number,
  z: number,
  scale = 1,
  phase = 0,
): TreeHandle {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: '#735746',
    map: textures.bark,
    normalMap: textures.barkNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.0,
  });
  const leafMat1 = new THREE.MeshStandardMaterial({
    color: '#467441',
    map: textures.foliage,
    normalMap: textures.foliageNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.78,
    metalness: 0.0,
  });
  const leafMat2 = new THREE.MeshStandardMaterial({
    color: '#5a8f4e',
    map: textures.foliage,
    normalMap: textures.foliageNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.74,
    metalness: 0.0,
  });

  // Root flare + main barked trunk + two primary upper branches
  const rootFlare = new THREE.Mesh(geo.cyl(0.42 * scale, 0.78 * scale, 0.95 * scale, 9), trunkMat);
  rootFlare.position.y = 0.48 * scale;
  g.add(rootFlare);

  const trunk = new THREE.Mesh(geo.cyl(0.24 * scale, 0.44 * scale, 5.2 * scale, 10), trunkMat);
  trunk.position.y = 2.6 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const brL = new THREE.Mesh(geo.cyl(0.11 * scale, 0.18 * scale, 2.2 * scale, 7), trunkMat);
  brL.position.set(-0.62 * scale, 4.7 * scale, 0.25 * scale);
  brL.rotation.z = 0.52;
  g.add(brL);

  const brR = new THREE.Mesh(geo.cyl(0.11 * scale, 0.17 * scale, 2.0 * scale, 7), trunkMat);
  brR.position.set(0.58 * scale, 4.8 * scale, -0.3 * scale);
  brR.rotation.z = -0.48;
  g.add(brR);

  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 4.4 * scale, 0);
  g.add(crownGroup);

  const lobes: Array<[number, number, number, number, number, number, boolean]> = [
    [0, 1.9 * scale, 0, 2.25 * scale, 1.15, 0.88, false],
    [-1.15 * scale, 1.3 * scale, 0.75 * scale, 1.65 * scale, 1.08, 0.9, true],
    [1.2 * scale, 1.15 * scale, 0.68 * scale, 1.72 * scale, 1.05, 0.88, true],
    [0.5 * scale, 1.55 * scale, -1.05 * scale, 1.58 * scale, 1.0, 0.92, false],
    [-0.7 * scale, 2.45 * scale, -0.45 * scale, 1.48 * scale, 1.05, 0.85, true],
    [0.15 * scale, 3.0 * scale, 0.2 * scale, 1.35 * scale, 1.1, 0.8, true],
  ];
  for (const [lx, ly, lz, rad, sx, sy, alt] of lobes) {
    const m = new THREE.Mesh(geo.dodeca(rad, 1), alt ? leafMat2 : leafMat1);
    m.position.set(lx, ly, lz);
    m.scale.set(sx, sy, sx);
    m.rotation.set(lx * 0.2, ly * 0.3, lz * 0.2);
    m.castShadow = true;
    m.receiveShadow = true;
    crownGroup.add(m);
  }

  return { group: g, crownGroup, phase };
}

export function createPalmTreeGroup(
  textures: ProceduralTextureSet,
  geo: GeoCache,
  x: number,
  z: number,
  height = 14.5,
  phase = 0,
): TreeHandle {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: '#826a58',
    map: textures.bark,
    normalMap: textures.barkNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.9,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    color: '#3f7637',
    map: textures.foliage,
    normalMap: textures.foliageNormal,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const frondLightMat = new THREE.MeshStandardMaterial({
    color: '#5a9448',
    map: textures.foliage,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  // Ringed curving slender palm trunk built from 4 segments
  const segH = height / 4;
  let curX = 0;
  let curY = 0;
  for (let s = 0; s < 4; s++) {
    const t = s / 3;
    const rBot = THREE.MathUtils.lerp(0.42, 0.22, t);
    const rTop = THREE.MathUtils.lerp(0.36, 0.18, t);
    const seg = new THREE.Mesh(geo.cyl(rTop, rBot, segH + 0.18, 10), trunkMat);
    const leanZ = s * 0.045;
    curX += s * 0.14;
    curY += segH * 0.5;
    seg.position.set(curX, curY, leanZ * 2.5);
    seg.rotation.z = -0.04 * (s + 1);
    seg.castShadow = true;
    g.add(seg);
    curY += segH * 0.5;
  }

  const crownGroup = new THREE.Group();
  crownGroup.position.set(curX + 0.2, height - 0.15, 0.28);
  g.add(crownGroup);

  // Heart shoot + 10 arching palm fronds arranged radially in 2 tiers
  const centerCore = new THREE.Mesh(geo.cyl(0.16, 0.24, 1.4, 8), frondMat);
  centerCore.position.y = 0.65;
  crownGroup.add(centerCore);

  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + (phase % 1.2);
    const isUpper = i % 2 === 0;
    const holder = new THREE.Group();
    holder.rotation.y = angle;
    holder.rotation.x = isUpper ? 0.38 : 0.72;

    // Tapered arching stem + 2 segmented feather blades
    const stemLen = isUpper ? 4.4 : 5.1;
    const rib = new THREE.Mesh(geo.rbox(0.12, 0.08, stemLen, 0.03, 1), trunkMat);
    rib.position.set(0, 0.2, stemLen * 0.45);
    rib.rotation.x = 0.12;
    holder.add(rib);

    const blade1 = new THREE.Mesh(
      geo.rbox(isUpper ? 1.55 : 1.75, 0.04, stemLen * 0.52, 0.02, 1),
      isUpper ? frondLightMat : frondMat,
    );
    blade1.position.set(0, 0.26, stemLen * 0.34);
    blade1.rotation.x = 0.08;
    blade1.castShadow = true;
    holder.add(blade1);

    const blade2 = new THREE.Mesh(
      geo.rbox(isUpper ? 1.1 : 1.25, 0.04, stemLen * 0.46, 0.02, 1),
      frondMat,
    );
    blade2.position.set(0, 0.05, stemLen * 0.74);
    blade2.rotation.x = 0.34;
    blade2.castShadow = true;
    holder.add(blade2);

    crownGroup.add(holder);
  }

  return { group: g, crownGroup, phase };
}

export function createDetailedCarGroup(geo: GeoCache): {
  group: THREE.Group;
  headLightMat: THREE.MeshStandardMaterial;
  tailLightMat: THREE.MeshStandardMaterial;
} {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: '#223247',
    metalness: 0.82,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.5,
  });
  const cabinGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#101926',
    metalness: 0.18,
    roughness: 0.04,
    clearcoat: 1.0,
    envMapIntensity: 1.7,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#15181c', roughness: 0.86, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#dde3ee', roughness: 0.18, metalness: 0.94 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: '#0c1016', roughness: 0.4, metalness: 0.55 });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fde68a',
    emissiveIntensity: 0.45,
    roughness: 0.12,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.4,
    roughness: 0.18,
  });

  const place = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    cast = true,
  ) => {
    const m = new THREE.Mesh(geo.box(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    car.add(m);
    return m;
  };

  // Lower chassis + sculpted hood + rear deck
  place(6.0, 1.35, 13.6, 0, 1.62, 0, bodyMat);
  place(5.7, 0.42, 4.1, 0, 2.45, 4.5, bodyMat);
  place(5.7, 0.42, 2.4, 0, 2.48, -5.2, bodyMat);

  // Raked windshield, cabin glazing & metallic roof
  const wind = place(5.1, 1.25, 0.25, 0, 3.1, 2.55, cabinGlassMat);
  wind.rotation.x = -0.58;
  const rearWin = place(5.0, 1.15, 0.25, 0, 3.12, -3.5, cabinGlassMat);
  rearWin.rotation.x = 0.55;
  place(5.1, 1.18, 5.2, 0, 3.15, -0.5, cabinGlassMat);
  place(4.95, 0.22, 5.4, 0, 3.82, -0.5, bodyMat);
  // Roof shark-fin antenna + chrome beltline
  place(0.18, 0.34, 0.65, 0, 4.05, -2.5, bodyMat, false);
  place(6.06, 0.1, 13.1, 0, 2.34, 0, rimMat, false);

  // Grille, skid bumpers, side mirrors & DRL lights
  place(3.5, 0.72, 0.16, 0, 1.48, 6.82, grilleMat, false);
  place(6.1, 0.44, 0.42, 0, 0.96, 6.66, rimMat);
  place(6.1, 0.44, 0.42, 0, 0.96, -6.66, rimMat);
  place(0.55, 0.32, 0.42, -2.92, 2.65, 2.0, bodyMat);
  place(0.55, 0.32, 0.42, 2.92, 2.65, 2.0, bodyMat);
  place(1.25, 0.32, 0.15, -2.15, 1.95, 6.84, headLightMat, false);
  place(1.25, 0.32, 0.15, 2.15, 1.95, 6.84, headLightMat, false);
  place(1.3, 0.28, 0.15, -2.1, 2.0, -6.84, tailLightMat, false);
  place(1.3, 0.28, 0.15, 2.1, 2.0, -6.84, tailLightMat, false);

  const wheelCoords: [number, number][] = [
    [-2.96, 4.1],
    [2.96, 4.1],
    [-2.96, -4.1],
    [2.96, -4.1],
  ];
  for (const [wx, wz] of wheelCoords) {
    const tire = new THREE.Mesh(geo.cyl(1.06, 1.06, 0.72, 20), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 1.06, wz);
    tire.castShadow = true;
    car.add(tire);

    const rim = new THREE.Mesh(geo.cyl(0.66, 0.66, 0.76, 14), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 1.06, wz);
    car.add(rim);
  }
  return { group: car, headLightMat, tailLightMat };
}

export function createDetailedNeighborHouse(
  textures: ProceduralTextureSet,
  geo: GeoCache,
  x: number,
  z: number,
  wallHex: string,
  accentHex: string,
  flipEastWest = false,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  if (flipEastWest) g.rotation.y = Math.PI;

  const plotMat = new THREE.MeshStandardMaterial({ color: '#4c6641', map: textures.grass, roughness: 0.92 });
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallHex,
    map: textures.stucco,
    normalMap: textures.stuccoNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.84,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.72 });
  const darkFrameMat = new THREE.MeshStandardMaterial({ color: '#27303d', roughness: 0.35, metalness: 0.6 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#6488a8',
    roughness: 0.08,
    metalness: 0.22,
    clearcoat: 1.0,
    envMapIntensity: 1.45,
  });
  const compMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', map: textures.stucco, roughness: 0.86 });

  const place = (w: number, h: number, d: number, px: number, py: number, pz: number, mat: THREE.Material, cast = true) => {
    const m = new THREE.Mesh(geo.box(w, h, d), mat);
    m.position.set(px, py, pz);
    m.castShadow = cast;
    m.receiveShadow = true;
    g.add(m);
  };

  place(50, 0.18, 51, 0, -0.1, 0, plotMat, false);
  place(50, 4.8, 0.6, 0, 2.4, -25.1, compMat);
  place(0.6, 4.8, 50.6, -24.7, 2.4, 0, compMat);
  place(0.6, 4.8, 50.6, 24.7, 2.4, 0, compMat);
  place(32, 4.8, 0.6, -8.5, 2.4, 25.1, compMat);
  // Gate pillars
  place(1.2, 6.0, 1.2, 7.6, 3.0, 25.1, trimMat);
  place(1.2, 6.0, 1.2, 23.8, 3.0, 25.1, trimMat);

  // Plinth + GF + FF + Parapet coping + Mumty
  place(31.5, 2.6, 38.2, 0, 1.3, -2, trimMat);
  place(30, 10.2, 36, 0, 7.7, -2, wallMat);
  place(30, 10.2, 34, 0, 17.9, -3, wallMat);
  // Front balcony projection + glass rail
  place(16.5, 0.7, 7, 6, 13.0, 16.5, trimMat);
  place(16.0, 3.0, 0.18, 6, 14.8, 19.8, glassMat, false);
  place(16.2, 0.2, 0.3, 6, 16.3, 19.8, darkFrameMat, false);
  // Terrace parapet & coping + rooftop stair mumty
  place(31, 2.8, 35, 0, 24.4, -3, wallMat);
  place(31.6, 0.3, 35.6, 0, 25.95, -3, trimMat);
  place(9, 6.2, 11, -7, 26.8, -6, trimMat);
  // Framed facade windows
  for (const [wx, wy, wz, ww, wh] of [
    [-6, 17.8, 14.1, 7.5, 4.2],
    [6, 17.8, 14.1, 9.0, 4.4],
    [-6, 8.0, 16.1, 7.5, 4.0],
  ]) {
    place(ww + 0.5, wh + 0.5, 0.38, wx, wy, wz - 0.05, darkFrameMat, false);
    place(ww, wh, 0.24, wx, wy, wz + 0.06, glassMat, false);
  }
  return g;
}

export function addWindowCurtains(
  parent: THREE.Group,
  textures: ProceduralTextureSet,
  geo: GeoCache,
  x: number,
  yCenter: number,
  z: number,
  width: number,
  height: number,
  rotY: number,
  fabricBucket: THREE.MeshPhysicalMaterial[],
  rodMat: THREE.Material,
) {
  const g = new THREE.Group();
  g.position.set(x, yCenter, z);
  g.rotation.y = rotY;

  const curtainMat = new THREE.MeshPhysicalMaterial({
    color: '#d8d2c7',
    map: textures.curtainFabric,
    normalMap: textures.curtainNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.72,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color('#f8fafc'),
  });
  fabricBucket.push(curtainMat);

  const rod = new THREE.Mesh(geo.cyl(0.06, 0.06, width + 1.4, 8), rodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, height * 0.5 + 0.35, 0);
  g.add(rod);

  const panelW = Math.max(1.1, width * 0.24);
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(geo.box(panelW, height + 0.65, 0.26), curtainMat);
    p.position.set(side * (width * 0.5 + panelW * 0.12), -0.05, 0.08);
    p.castShadow = true;
    p.receiveShadow = true;
    g.add(p);
  }
  parent.add(g);
}

export function addFramedWallArt(
  parent: THREE.Group,
  artTex: THREE.CanvasTexture,
  geo: GeoCache,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rotY: number,
  frameMat: THREE.Material,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const frame = new THREE.Mesh(geo.box(w + 0.24, h + 0.24, 0.12), frameMat);
  g.add(frame);

  const canvasMat = new THREE.MeshStandardMaterial({
    map: artTex,
    roughness: 0.55,
    metalness: 0.02,
  });
  const art = new THREE.Mesh(geo.box(w, h, 0.04), canvasMat);
  art.position.z = 0.06;
  g.add(art);
  parent.add(g);
}

export function addIndoorPlant(
  parent: THREE.Group,
  textures: ProceduralTextureSet,
  geo: GeoCache,
  x: number,
  y: number,
  z: number,
  scale = 1,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const potMat = new THREE.MeshPhysicalMaterial({ color: '#ece7de', roughness: 0.32, clearcoat: 0.5 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.3, metalness: 0.75 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#3b2c20', roughness: 0.95 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#4d6b3c', roughness: 0.75 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: '#3f733b',
    map: textures.foliage,
    normalMap: textures.foliageNormal,
    roughness: 0.56,
  });

  const pot = new THREE.Mesh(geo.cyl(0.66 * scale, 0.44 * scale, 1.22 * scale, 16), potMat);
  pot.position.y = 0.61 * scale;
  pot.castShadow = true;
  g.add(pot);

  const brassBand = new THREE.Mesh(geo.cyl(0.68 * scale, 0.66 * scale, 0.1 * scale, 16), rimMat);
  brassBand.position.y = 1.15 * scale;
  g.add(brassBand);

  const soil = new THREE.Mesh(geo.cyl(0.6 * scale, 0.6 * scale, 0.08 * scale, 14), soilMat);
  soil.position.y = 1.2 * scale;
  g.add(soil);

  // Arching fiddle-leaf / paradise botanical stems instead of blocky spheres
  const leafSpecs: Array<[number, number, number, number]> = [
    [0, 0.32, 2.35, 0.62],
    [1.1, 0.45, 2.15, 0.58],
    [2.3, 0.4, 2.25, 0.55],
    [3.5, 0.48, 2.05, 0.52],
    [4.6, 0.35, 2.45, 0.6],
    [5.5, 0.52, 1.95, 0.5],
  ];
  for (const [ang, tilt, len, bladeR] of leafSpecs) {
    const holder = new THREE.Group();
    holder.position.y = 1.15 * scale;
    holder.rotation.y = ang;
    holder.rotation.x = tilt;
    const stem = new THREE.Mesh(geo.cyl(0.03 * scale, 0.055 * scale, len * scale, 6), stemMat);
    stem.position.y = len * 0.5 * scale;
    holder.add(stem);
    const blade = new THREE.Mesh(
      geo.rbox(bladeR * 1.15 * scale, 0.04 * scale, bladeR * 1.8 * scale, 0.02, 2),
      leafMat,
    );
    blade.position.set(0, len * scale, bladeR * 0.45 * scale);
    blade.rotation.x = 0.35;
    blade.castShadow = true;
    holder.add(blade);
    g.add(holder);
  }
  parent.add(g);
}

export function addBookshelfUnit(
  parent: THREE.Group,
  textures: ProceduralTextureSet,
  geo: GeoCache,
  x: number,
  y: number,
  z: number,
  rotY: number,
  woodMat: THREE.MeshPhysicalMaterial,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const bookMat = new THREE.MeshStandardMaterial({
    map: textures.bookshelf,
    roughness: 0.72,
    metalness: 0.02,
  });
  const body = new THREE.Mesh(geo.box(4.8, 6.8, 1.25), woodMat);
  body.position.y = 3.4;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const face = new THREE.Mesh(geo.box(4.4, 6.3, 0.08), bookMat);
  face.position.set(0, 3.4, 0.63);
  g.add(face);
  parent.add(g);
}

export function addCeilingDownlightGrid(
  parent: THREE.Group,
  geo: GeoCache,
  points: Array<[number, number, number]>,
  lightBucket: THREE.MeshStandardMaterial[],
  interactiveTargets: THREE.Mesh[],
  roomId: string,
) {
  const trimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3, metalness: 0.6 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff7e0',
    emissive: '#fbbf24',
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  lightBucket.push(bulbMat);

  for (const [x, y, z] of points) {
    const ring = new THREE.Mesh(geo.cyl(0.46, 0.46, 0.06, 12), trimMat);
    ring.position.set(x, y, z);
    parent.add(ring);
    const lens = new THREE.Mesh(geo.cyl(0.32, 0.32, 0.07, 12), bulbMat);
    lens.position.set(x, y - 0.015, z);
    lens.layers.enable(2);
    Object.assign(lens.userData, {
      interactiveType: 'appliance',
      roomId,
      applianceId: 'light',
      interactiveLabel: 'Toggle Room Lighting',
    });
    interactiveTargets.push(lens);
    parent.add(lens);
  }
}

export function addDiningChandelier(
  parent: THREE.Group,
  geo: GeoCache,
  x: number,
  yCeiling: number,
  z: number,
  lightBucket: THREE.MeshStandardMaterial[],
  brassMat: THREE.Material,
) {
  const g = new THREE.Group();
  g.position.set(x, yCeiling, z);

  const canopy = new THREE.Mesh(geo.rbox(0.55, 0.1, 3.8, 0.03, 2), brassMat);
  g.add(canopy);

  const frostedGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#fffcf2',
    roughness: 0.28,
    metalness: 0.02,
    transparent: true,
    opacity: 0.82,
    clearcoat: 0.65,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fbbf24',
    emissiveIntensity: 1.55,
    roughness: 0.18,
  });
  lightBucket.push(bulbMat);

  for (const dz of [-1.45, 0, 1.45]) {
    const cord = new THREE.Mesh(geo.cyl(0.028, 0.028, 2.0, 6), brassMat);
    cord.position.set(0, -1.0, dz);
    g.add(cord);
    const collar = new THREE.Mesh(geo.cyl(0.11, 0.14, 0.18, 12), brassMat);
    collar.position.set(0, -1.96, dz);
    g.add(collar);
    const bulb = new THREE.Mesh(geo.sphere(0.16, 10, 8), bulbMat);
    bulb.position.set(0, -2.25, dz);
    g.add(bulb);
    const globe = new THREE.Mesh(geo.sphere(0.36, 16, 12), frostedGlassMat);
    globe.position.set(0, -2.25, dz);
    g.add(globe);
  }
  parent.add(g);
}

export function addStandingFloorLamp(
  parent: THREE.Group,
  geo: GeoCache,
  x: number,
  y: number,
  z: number,
  lightBucket: THREE.MeshStandardMaterial[],
  brassMat: THREE.Material,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const base = new THREE.Mesh(geo.cyl(0.62, 0.68, 0.14, 14), brassMat);
  base.position.y = 0.07;
  g.add(base);

  const pole = new THREE.Mesh(geo.cyl(0.06, 0.07, 5.2, 8), brassMat);
  pole.position.y = 2.65;
  pole.castShadow = true;
  g.add(pole);

  const shadeMat = new THREE.MeshStandardMaterial({
    color: '#faf5e8',
    emissive: '#fbbf24',
    emissiveIntensity: 1.25,
    roughness: 0.68,
  });
  lightBucket.push(shadeMat);
  const shade = new THREE.Mesh(geo.cyl(0.48, 0.68, 0.95, 16), shadeMat);
  shade.position.y = 5.35;
  g.add(shade);
  parent.add(g);
}

export function addStaircaseHandrail(
  parent: THREE.Group,
  geo: GeoCache,
  baseY: number,
  stairX: number,
  woodMat: THREE.Material,
  steelMat: THREE.Material,
) {
  // Flight 1 (z: 5.2 -> -1.6, y: baseY -> baseY + 5.2) along right open edge (stairX + 1.65)
  const railX1 = stairX + 1.65;
  for (let i = 0; i < 8; i += 2) {
    const sy = baseY + 0.65 + i * 0.65;
    const sz = 5.2 - i * 0.85;
    const post = new THREE.Mesh(geo.cyl(0.05, 0.05, 2.8, 8), steelMat);
    post.position.set(railX1, sy + 1.4, sz);
    parent.add(post);
  }
  const rail1 = new THREE.Mesh(geo.box(0.16, 0.14, 8.6), woodMat);
  rail1.position.set(railX1, baseY + 5.65, 2.2);
  rail1.rotation.x = 0.62;
  parent.add(rail1);

  // Flight 2 (z: -1.0 -> 5.0, y: baseY + 5.5 -> baseY + 10.5) along left open edge (stairX - 1.65)
  const railX2 = stairX - 1.65;
  for (let i = 0; i < 8; i += 2) {
    const sy = baseY + 5.6 + i * 0.625;
    const sz = -1.0 + i * 0.85;
    const post = new THREE.Mesh(geo.cyl(0.05, 0.05, 2.8, 8), steelMat);
    post.position.set(railX2, sy + 1.4, sz);
    parent.add(post);
  }
  const rail2 = new THREE.Mesh(geo.box(0.16, 0.14, 8.2), woodMat);
  rail2.position.set(railX2, baseY + 10.2, 2.0);
  rail2.rotation.x = -0.6;
  parent.add(rail2);
}

export function addRooftopSolarArray(
  parent: THREE.Group,
  textures: ProceduralTextureSet,
  geo: GeoCache,
  baseY: number,
  steelMat: THREE.Material,
) {
  const g = new THREE.Group();
  const panelMat = new THREE.MeshPhysicalMaterial({
    map: textures.solarPanel,
    roughness: 0.16,
    metalness: 0.25,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
  });

  // 4-panel monocrystalline array on North-West terrace bay
  for (let c = 0; c < 4; c++) {
    const px = 2.2 + c * 4.2;
    const pz = -13.5;
    const legF = new THREE.Mesh(geo.box(0.16, 1.1, 0.16), steelMat);
    legF.position.set(px, baseY + 0.55, pz + 1.4);
    g.add(legF);
    const legB = new THREE.Mesh(geo.box(0.16, 2.2, 0.16), steelMat);
    legB.position.set(px, baseY + 1.1, pz - 1.4);
    g.add(legB);

    const frame = new THREE.Mesh(geo.box(3.85, 0.16, 5.4), steelMat);
    frame.position.set(px, baseY + 1.65, pz);
    frame.rotation.x = 0.34;
    frame.castShadow = true;
    g.add(frame);

    const cell = new THREE.Mesh(geo.box(3.65, 0.06, 5.2), panelMat);
    cell.position.set(px, baseY + 1.72, pz);
    cell.rotation.x = 0.34;
    g.add(cell);
  }
  parent.add(g);
}

export function addRooftopPergola(
  parent: THREE.Group,
  geo: GeoCache,
  baseY: number,
  woodMat: THREE.Material,
  steelMat: THREE.Material,
) {
  const g = new THREE.Group();
  const cx = 14.5;
  const cz = -1.5;
  const pergH = 6.5;
  // 4 sleek matte charcoal steel posts
  for (const [px, pz] of [
    [cx - 5.2, cz - 4.0],
    [cx + 5.2, cz - 4.0],
    [cx - 5.2, cz + 4.0],
    [cx + 5.2, cz + 4.0],
  ]) {
    const post = new THREE.Mesh(geo.box(0.28, pergH, 0.28), steelMat);
    post.position.set(px, baseY + pergH * 0.5, pz);
    post.castShadow = true;
    g.add(post);
  }
  // Longitudinal steel edge beams
  for (const pz of [cz - 4.0, cz + 4.0]) {
    const beam = new THREE.Mesh(geo.box(11.2, 0.3, 0.28), steelMat);
    beam.position.set(cx, baseY + pergH, pz);
    beam.castShadow = true;
    g.add(beam);
  }
  // 10 crisp warm honey-oak rafters casting natural architectural sun stripes
  for (let i = -4.5; i <= 4.5; i += 1.0) {
    const rafter = new THREE.Mesh(geo.box(0.22, 0.36, 9.0), woodMat);
    rafter.position.set(cx + i * 1.18, baseY + pergH + 0.26, cz);
    rafter.castShadow = true;
    g.add(rafter);
  }
  parent.add(g);
}

export function addACOutdoorUnit(
  parent: THREE.Group,
  geo: GeoCache,
  x: number,
  y: number,
  z: number,
  rotY: number,
  casingMat: THREE.Material,
  darkMat: THREE.Material,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const body = new THREE.Mesh(geo.box(2.7, 1.9, 1.0), casingMat);
  body.castShadow = true;
  g.add(body);
  const fanGrille = new THREE.Mesh(geo.cyl(0.68, 0.68, 0.08, 14), darkMat);
  fanGrille.rotation.x = Math.PI / 2;
  fanGrille.position.set(-0.35, 0, 0.51);
  g.add(fanGrille);
  parent.add(g);
}

export interface Exterior100DParams {
  s7ElevationAccents: THREE.Group;
  s6TerraceRoof: THREE.Group;
  siteGroup: THREE.Group;
  geo: GeoCache;
  textures: ProceduralTextureSet;
  mats: {
    extMain: THREE.MeshStandardMaterial;
    extAccent: THREE.MeshStandardMaterial;
    claddingWood: THREE.MeshStandardMaterial;
    groovedWoodMat: THREE.MeshStandardMaterial;
    windowFrame: THREE.MeshStandardMaterial;
    stonePlinth: THREE.MeshStandardMaterial;
    steelRebar: THREE.MeshStandardMaterial;
    parapetTrim: THREE.MeshStandardMaterial;
  };
  sconceMat: THREE.MeshStandardMaterial;
  levels: {
    gfFfl: number;
    gfRoofTop: number;
    ffRoofTop: number;
  };
  bounds: {
    bLeft: number;
    bRight: number;
    bFront: number;
    bRear: number;
  };
}

export function add100DExteriorArchitecturalDetails(params: Exterior100DParams) {
  const {
    s7ElevationAccents,
    s6TerraceRoof,
    siteGroup,
    geo,
    textures,
    mats,
    sconceMat,
    levels,
    bounds: { bLeft, bRight, bFront, bRear },
  } = params;

  const ffBaseY = levels.gfRoofTop;

  const bronzeJaliMat = new THREE.MeshStandardMaterial({
    color: '#8c673e',
    normalMap: textures.brushedMetalNormal,
    roughness: 0.34,
    metalness: 0.78,
  });

  const pipeMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.42,
    metalness: 0.35,
  });

  const brassFixtureMat = new THREE.MeshStandardMaterial({
    color: '#d4a359',
    roughness: 0.24,
    metalness: 0.88,
  });

  const curbStoneMat = new THREE.MeshStandardMaterial({
    color: '#9ca3af',
    map: textures.stonePlinth,
    normalMap: textures.stonePlinthNormal,
    roughness: 0.82,
  });

  const hedgeMat = new THREE.MeshStandardMaterial({
    color: '#3f6e34',
    roughness: 0.82,
    metalness: 0.02,
  });

  const addM = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true,
  ) => {
    const mesh = new THREE.Mesh(geo.box(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // -------------------------------------------------------------------------
  // 1. CNC LASER-CUT BRONZE JALI PRIVACY SCREEN (EAST BALCONY RETURN & ENTRY)
  // -------------------------------------------------------------------------
  const jaliGroup = new THREE.Group();
  addM(jaliGroup, 0.16, 8.8, 0.16, bRight + 0.15, ffBaseY + 5.7, 14.3, mats.windowFrame);
  addM(jaliGroup, 0.16, 8.8, 0.16, bRight + 0.15, ffBaseY + 5.7, 19.6, mats.windowFrame);
  addM(jaliGroup, 0.16, 0.18, 5.4, bRight + 0.15, ffBaseY + 10.1, 16.95, mats.windowFrame);
  addM(jaliGroup, 0.16, 0.18, 5.4, bRight + 0.15, ffBaseY + 1.3, 16.95, mats.windowFrame);
  for (let pz = 14.85; pz <= 19.15; pz += 0.72) {
    addM(jaliGroup, 0.08, 8.6, 0.1, bRight + 0.15, ffBaseY + 5.7, pz, bronzeJaliMat, true, false);
  }
  for (let py = ffBaseY + 2.3; py <= ffBaseY + 9.3; py += 1.4) {
    addM(jaliGroup, 0.08, 0.09, 5.1, bRight + 0.15, py, 16.95, bronzeJaliMat, false, false);
  }
  s7ElevationAccents.add(jaliGroup);

  // -------------------------------------------------------------------------
  // 2. CAR PORTICO RECESSED TEAKWOOD SOFFIT CEILING + WARM COVE LED STRIPS
  // -------------------------------------------------------------------------
  const soffitY = levels.gfRoofTop - 1.15;
  addM(s7ElevationAccents, 13.8, 0.08, 9.2, 14.8, soffitY, 14.8, mats.groovedWoodMat, false, true);
  // 4 flush portico LED downlights integrated into soffit ceiling
  for (const [lx, lz] of [
    [11.2, 12.2],
    [18.4, 12.2],
    [11.2, 17.5],
    [18.4, 17.5],
  ]) {
    addM(s7ElevationAccents, 0.48, 0.05, 0.48, lx, soffitY - 0.04, lz, sconceMat, false, false);
  }

  // -------------------------------------------------------------------------
  // 3. ARCHITECTURAL UP/DOWN BRASS FACADE SCONCES & COMPOUND WALL LIGHT CONES
  // -------------------------------------------------------------------------
  const sconceAnchors: Array<[number, number, number]> = [
    [bRight - 0.35, levels.gfFfl + 5.8, bFront + 0.92],
    [0.65, ffBaseY + 5.6, bFront + 1.42],
    [bLeft + 0.35, ffBaseY + 5.6, bFront + 1.12],
    [5.7, 4.8, 25.76],
    [10.7, 4.8, 25.76],
    [22.1, 4.8, 25.76],
  ];
  for (const [sx, sy, sz] of sconceAnchors) {
    addM(s7ElevationAccents, 0.3, 0.56, 0.24, sx, sy, sz, brassFixtureMat, true, false);
    addM(s7ElevationAccents, 0.26, 0.06, 0.2, sx, sy + 0.3, sz, sconceMat, false, false);
    addM(s7ElevationAccents, 0.26, 0.06, 0.2, sx, sy - 0.3, sz, sconceMat, false, false);
  }

  // Soft warm architectural uplight wash triangles along front compound wall (matching 8.33.06 PM.jpeg)
  const washMat = new THREE.MeshBasicMaterial({
    color: '#ffe5a8',
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const [ux, uz] of [
    [-16.2, 25.64],
    [-10.2, 25.64],
    [-2.2, 25.3],
    [2.6, 25.3],
  ]) {
    const wash = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.6, 4, 1, true), washMat);
    wash.position.set(ux, 2.25, uz);
    wash.rotation.z = Math.PI;
    wash.scale.set(1.2, 1.0, 0.12);
    s7ElevationAccents.add(wash);
  }

  // -------------------------------------------------------------------------
  // 4. SEAMLESS CORNER RAINWATER DOWNSPOUTS + SPLASH STONES
  // -------------------------------------------------------------------------
  for (const [dx, dz] of [
    [bLeft - 0.22, bRear + 0.45],
    [bRight + 0.22, bRear + 0.45],
    [bLeft - 0.22, 6.8],
  ]) {
    const pipe = new THREE.Mesh(geo.cyl(0.14, 0.14, levels.ffRoofTop - 0.4, 10), pipeMat);
    pipe.position.set(dx, levels.ffRoofTop * 0.5, dz);
    pipe.castShadow = true;
    s7ElevationAccents.add(pipe);

    // Wall mounting collars
    for (const cy of [4.0, 12.0, 20.0]) {
      addM(s7ElevationAccents, 0.36, 0.12, 0.36, dx, cy, dz, mats.windowFrame, false, false);
    }
    // Concrete splash block at grade
    addM(s7ElevationAccents, 0.85, 0.18, 1.35, dx, 0.09, dz, curbStoneMat, false, true);
  }

  // -------------------------------------------------------------------------
  // 5. MOTORIZED SLIDING GATE V-TRACK, SAFETY BEACON & HOUSE NUMBER PLAQUE
  // -------------------------------------------------------------------------
  addM(s7ElevationAccents, 11.4, 0.1, 0.24, 16.3, 0.05, 25.2, mats.steelRebar, false, true);
  // Amber gate safety beacon atop gate pillar
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const beaconCap = new THREE.Mesh(geo.cyl(0.16, 0.2, 0.32, 12), beaconMat);
  beaconCap.position.set(10.7, 6.86, 25.2);
  s7ElevationAccents.add(beaconCap);
  // Brushed stainless "PLOT 51" address plaque with engraved slate backing
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 256;
  plaqueCanvas.height = 128;
  const pCtx = plaqueCanvas.getContext('2d');
  if (pCtx) {
    pCtx.fillStyle = '#1e293b';
    pCtx.fillRect(0, 0, 256, 128);
    pCtx.strokeStyle = '#d4a359';
    pCtx.lineWidth = 6;
    pCtx.strokeRect(8, 8, 240, 112);
    pCtx.fillStyle = '#f8fafc';
    pCtx.font = 'bold 46px Georgia, serif';
    pCtx.textAlign = 'center';
    pCtx.fillText('PLOT 51', 128, 72);
    pCtx.fillStyle = '#cbd5e1';
    pCtx.font = '600 18px sans-serif';
    pCtx.fillText('33 × 42 RESIDENCE', 128, 102);
  }
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.32, metalness: 0.4 });
  addM(s7ElevationAccents, 1.35, 0.68, 0.08, 3.6, 4.4, 25.28, plaqueMat, false, false);

  // -------------------------------------------------------------------------
  // 6. ROOFTOP PERGOLA OUTDOOR LOUNGE (UNDER PERGOLA AT cx=14.5, cz=-1.5)
  // -------------------------------------------------------------------------
  const rBaseY = levels.ffRoofTop;
  const loungeCushionMat = new THREE.MeshPhysicalMaterial({
    color: '#e5dfd3',
    map: textures.fabric,
    roughness: 0.84,
    sheen: 0.6,
  });
  const loungePillowMat = new THREE.MeshPhysicalMaterial({
    color: '#465B75',
    map: textures.fabric,
    roughness: 0.85,
  });
  // Outdoor teak L-bench sofa
  addM(s6TerraceRoof, 7.2, 0.85, 2.5, 14.2, rBaseY + 0.425, -4.1, mats.claddingWood, true, true);
  addM(s6TerraceRoof, 6.8, 0.42, 2.1, 14.2, rBaseY + 1.05, -4.0, loungeCushionMat, true, true);
  addM(s6TerraceRoof, 6.8, 1.1, 0.45, 14.2, rBaseY + 1.6, -5.05, loungeCushionMat, true, true);
  addM(s6TerraceRoof, 2.5, 0.85, 4.6, 17.8, rBaseY + 0.425, -1.5, mats.claddingWood, true, true);
  addM(s6TerraceRoof, 2.1, 0.42, 4.2, 17.7, rBaseY + 1.05, -1.5, loungeCushionMat, true, true);
  addM(s6TerraceRoof, 0.45, 1.1, 4.2, 18.75, rBaseY + 1.6, -1.5, loungeCushionMat, true, true);
  // Accent pillows
  addM(s6TerraceRoof, 0.9, 0.8, 0.35, 11.8, rBaseY + 1.55, -4.5, loungePillowMat);
  addM(s6TerraceRoof, 0.9, 0.8, 0.35, 16.8, rBaseY + 1.55, -4.5, loungePillowMat);
  // Slatted teak coffee table & twin solar terrace lanterns
  addM(s6TerraceRoof, 3.4, 0.95, 2.1, 13.8, rBaseY + 0.48, -1.1, mats.claddingWood, true, true);
  addM(s6TerraceRoof, 0.42, 0.65, 0.42, 13.2, rBaseY + 1.28, -1.1, sconceMat, false, false);
  // Terrace corner stone planters
  for (const [px, pz] of [
    [10.2, -4.4],
    [18.4, 2.0],
  ]) {
    addM(s6TerraceRoof, 1.5, 1.35, 1.5, px, rBaseY + 0.68, pz, curbStoneMat, true, true);
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), hedgeMat);
    shrub.position.set(px, rBaseY + 1.85, pz);
    shrub.castShadow = true;
    s6TerraceRoof.add(shrub);
  }

  // -------------------------------------------------------------------------
  // 7. SITE LANDSCAPING CURB EDGING, ORNAMENTAL BOXWOOD & STREET STORM GRATES
  // -------------------------------------------------------------------------
  // Raised granite curb edging separating South Garden Lawn from driveway pavers
  addM(siteGroup, 0.36, 0.28, 34.0, 5.35, 0.14, 7.8, curbStoneMat, false, true);
  addM(siteGroup, 19.6, 0.28, 0.36, -15.2, 0.14, 15.2, curbStoneMat, false, true);

  // Crisp ornamental boxwood hedge row along South garden walk
  for (let hz = 16.2; hz <= 23.6; hz += 1.5) {
    const bx = new THREE.Mesh(geo.box(1.15, 0.95, 1.25), hedgeMat);
    bx.position.set(4.5, 0.48, hz);
    bx.castShadow = true;
    bx.receiveShadow = true;
    siteGroup.add(bx);
  }

  // Street curb storm-drain cast-iron grates along South-East road edge
  for (const gx of [-18.0, 2.0, 22.0]) {
    addM(siteGroup, 2.6, 0.06, 1.0, gx, 0.19, 29.4, mats.windowFrame, false, true);
  }
}

