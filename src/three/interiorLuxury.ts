import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';
import { GeoCache } from './architecturalDetails';

export interface InteractiveTargetMeta {
  interactiveType: 'appliance' | 'pose' | 'door' | 'gate';
  interactiveId?: string;
  doorId?: string;
  roomId?: string;
  applianceId?: string;
  poseId?: string;
  interactiveLabel: string;
}

export interface LuxuryRoomBinding {
  floorZoneMat: THREE.MeshPhysicalMaterial;
  accentWallMat: THREE.MeshStandardMaterial;
  woodMats: THREE.MeshPhysicalMaterial[];
  fabricMats: THREE.MeshPhysicalMaterial[];
  rugMats: THREE.MeshPhysicalMaterial[];
  lightBulbs: THREE.MeshStandardMaterial[];
}

export interface LuxuryInteriorParams {
  s4GroundStructure: THREE.Group;
  s4GroundFurniture: THREE.Group;
  s6FirstFloorStructure: THREE.Group;
  s6FirstFloorFurniture: THREE.Group;
  roomBindings: Map<string, LuxuryRoomBinding>;
  textures: ProceduralTextureSet;
  geo: GeoCache;
  mats: {
    parapetTrim: THREE.MeshStandardMaterial;
    windowFrame: THREE.MeshStandardMaterial;
    interiorWall: THREE.MeshStandardMaterial;
    steelRebar: THREE.MeshStandardMaterial;
    glass: THREE.MeshPhysicalMaterial;
    claddingWood: THREE.MeshStandardMaterial;
    groovedWoodMat: THREE.MeshStandardMaterial;
    floorTile: THREE.MeshPhysicalMaterial;
  };
  levels: {
    gfFfl: number;
    gfRoofTop: number;
    ffRoofTop: number;
  };
  stairX: number;
  interactiveTargets: THREE.Mesh[];
  isSoftwareGl: boolean;
}

function addPart(
  parent: THREE.Object3D,
  geo: GeoCache,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo.box(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function tagPart(mesh: THREE.Object3D, list: THREE.Mesh[], meta: InteractiveTargetMeta) {
  mesh.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.layers.enable(2);
      Object.assign(m.userData, meta);
      list.push(m);
    }
  });
}

function addPopCoveCeiling(
  parent: THREE.Group,
  geo: GeoCache,
  cx: number,
  y: number,
  cz: number,
  outerW: number,
  outerD: number,
  rimW: number,
  ceilingMat: THREE.Material,
  coveLightMat: THREE.Material,
  roomId: string,
  interactiveTargets: THREE.Mesh[],
) {
  const g = new THREE.Group();
  const h = 0.28;
  const innerW = outerW - rimW * 2;
  const innerD = outerD - rimW * 2;

  // 4 gypsum soffit border bands forming recessed ceiling tray
  addPart(g, geo, outerW, h, rimW, cx, y, cz - (outerD - rimW) * 0.5, ceilingMat, false, true);
  addPart(g, geo, outerW, h, rimW, cx, y, cz + (outerD - rimW) * 0.5, ceilingMat, false, true);
  addPart(g, geo, rimW, h, innerD, cx - (outerW - rimW) * 0.5, y, cz, ceilingMat, false, true);
  addPart(g, geo, rimW, h, innerD, cx + (outerW - rimW) * 0.5, y, cz, ceilingMat, false, true);

  // Subtle recessed cove lip & continuous warm LED strip inside perimeter
  const stripT = 0.08;
  const stripY = y + 0.04;
  const s1 = addPart(g, geo, innerW, stripT, stripT, cx, stripY, cz - innerD * 0.5 + stripT * 0.5, coveLightMat, false, false);
  const s2 = addPart(g, geo, innerW, stripT, stripT, cx, stripY, cz + innerD * 0.5 - stripT * 0.5, coveLightMat, false, false);
  const s3 = addPart(g, geo, stripT, stripT, innerD, cx - innerW * 0.5 + stripT * 0.5, stripY, cz, coveLightMat, false, false);
  const s4 = addPart(g, geo, stripT, stripT, innerD, cx + innerW * 0.5 - stripT * 0.5, stripY, cz, coveLightMat, false, false);

  for (const s of [s1, s2, s3, s4]) {
    tagPart(s, interactiveTargets, {
      interactiveType: 'appliance',
      roomId,
      applianceId: 'light',
      interactiveLabel: 'Toggle Cove & Room Lights',
    });
  }
  parent.add(g);
}

function addSlidingLuxuryWardrobe(
  parent: THREE.Group,
  geo: GeoCache,
  textures: ProceduralTextureSet,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rotY: number,
  woodMat: THREE.Material,
  tintedGlassMat: THREE.Material,
  brassMat: THREE.Material,
  frameMat: THREE.Material,
  bulbCollector?: THREE.MeshStandardMaterial[],
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // Main carcass
  addPart(g, geo, w, h, d * 0.86, 0, h * 0.5, -d * 0.05, woodMat, true, true);
  // Top & bottom anodized aluminum sliding rails
  addPart(g, geo, w + 0.06, 0.14, d * 0.96, 0, h - 0.07, 0.02, frameMat, false, false);
  addPart(g, geo, w + 0.06, 0.14, d * 0.96, 0, 0.07, 0.02, frameMat, false, false);

  // Two overlapping tinted glass sliding doors framed in dark anodized aluminum + brass pulls
  const doorW = w * 0.51;
  const doorH = h - 0.28;
  for (const [idx, dx] of [
    [0, -w * 0.245],
    [1, w * 0.245],
  ] as const) {
    const zOff = idx === 0 ? d * 0.41 : d * 0.45;
    addPart(g, geo, doorW, doorH, 0.05, dx, h * 0.5, zOff, tintedGlassMat, false, false);
    addPart(g, geo, 0.08, doorH, 0.07, dx - doorW * 0.49, h * 0.5, zOff, frameMat, false, false);
    addPart(g, geo, 0.08, doorH, 0.07, dx + doorW * 0.49, h * 0.5, zOff, frameMat, false, false);
    // Vertical brushed brass handle
    addPart(g, geo, 0.05, 1.35, 0.09, dx + (idx === 0 ? doorW * 0.42 : -doorW * 0.42), h * 0.46, zOff + 0.05, brassMat, false, false);
  }

  // Subtle internal warm wardrobe top sensor LED strip visible through tinted glass
  const innerLedMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 0.95,
    roughness: 0.3,
  });
  addPart(g, geo, w * 0.88, 0.05, 0.08, 0, h - 0.22, d * 0.34, innerLedMat, false, false);
  if (bulbCollector) bulbCollector.push(innerLedMat);

  // Subtle walnut side shelf accent
  const accentTrim = new THREE.MeshStandardMaterial({
    color: '#9c714d',
    map: textures.groovedWood,
    roughness: 0.5,
  });
  addPart(g, geo, 0.06, h, d * 0.92, -w * 0.51, h * 0.5, 0, accentTrim, false, false);
  addPart(g, geo, 0.06, h, d * 0.92, w * 0.51, h * 0.5, 0, accentTrim, false, false);

  parent.add(g);
}

function addStaircaseLuxuryUpgrade(
  parent: THREE.Group,
  geo: GeoCache,
  stairX: number,
  baseY: number,
  glassMat: THREE.Material,
  steelMat: THREE.Material,
  ledMat: THREE.Material,
) {
  const g = new THREE.Group();
  // Recessed warm LED step-nosing strips on lower flight (8 risers) and upper flight (8 risers)
  for (let i = 0; i < 8; i++) {
    // Lower flight treads move north->south from z=5.2 to z=-0.75
    addPart(
      g,
      geo,
      3.35,
      0.045,
      0.05,
      stairX,
      baseY + 0.66 + i * 0.65,
      5.2 - i * 0.85 + 0.45,
      ledMat,
      false,
      false,
    );
    // Upper flight treads move south->north from z=-1.0 to z=4.95
    addPart(
      g,
      geo,
      3.35,
      0.045,
      0.05,
      stairX,
      baseY + 5.83 + i * 0.625,
      -1.0 + i * 0.85 - 0.45,
      ledMat,
      false,
      false,
    );
  }

  // Frameless glass balustrade infill panels inside the open stairwell gap
  const glassPanel1 = new THREE.Mesh(geo.box(0.08, 2.3, 6.2), glassMat);
  glassPanel1.position.set(stairX + 1.65, baseY + 4.05, 2.1);
  glassPanel1.rotation.x = 0.65;
  g.add(glassPanel1);

  const glassPanel2 = new THREE.Mesh(geo.box(0.08, 2.3, 6.2), glassMat);
  glassPanel2.position.set(stairX - 1.65, baseY + 9.2, 2.1);
  glassPanel2.rotation.x = -0.65;
  g.add(glassPanel2);

  // Brushed steel glass spigot clamps along landing edge
  for (const lz of [-4.1, -2.3]) {
    addPart(g, geo, 0.14, 2.6, 0.14, stairX + 1.65, baseY + 6.9, lz, steelMat, false, false);
  }
  parent.add(g);
}

export function build8DInteriorLuxury(params: LuxuryInteriorParams) {
  const {
    s4GroundStructure,
    s4GroundFurniture,
    s6FirstFloorStructure,
    s6FirstFloorFurniture,
    roomBindings,
    textures,
    geo,
    mats,
    levels,
    stairX,
    interactiveTargets,
    isSoftwareGl,
  } = params;

  const ceilingPopMat = new THREE.MeshStandardMaterial({
    color: '#f7f5f0',
    map: textures.stucco,
    roughness: 0.78,
    metalness: 0.02,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#dfb25b',
    roughness: 0.22,
    metalness: 0.9,
  });

  const tintedGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#2d3748',
    roughness: 0.08,
    metalness: 0.18,
    transparent: true,
    opacity: 0.58,
    clearcoat: isSoftwareGl ? 0.25 : 0.95,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.5,
  });

  const skirtingMat = new THREE.MeshStandardMaterial({
    color: '#d8d2c7',
    roughness: 0.42,
    metalness: 0.06,
  });

  const marbleTopMat = new THREE.MeshPhysicalMaterial({
    color: '#f4f1ea',
    map: textures.floorTile,
    normalMap: textures.floorTileNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.2,
    metalness: 0.04,
    clearcoat: isSoftwareGl ? 0.2 : 0.78,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.35,
  });

  const makeCoveLedMat = (roomId: string) => {
    const m = new THREE.MeshStandardMaterial({
      color: '#fff6dc',
      emissive: '#fbbf24',
      emissiveIntensity: 1.45,
      roughness: 0.25,
    });
    roomBindings.get(roomId)?.lightBulbs.push(m);
    return m;
  };

  // =========================================================================
  // 1. POP COVE CEILINGS + CONTINUOUS WARM LED COVE LIGHTING (ALL MAJOR ROOMS)
  // =========================================================================
  addPopCoveCeiling(s4GroundFurniture, geo, 7.0, levels.gfFfl + 9.08, 0.0, 28.4, 15.6, 2.0, ceilingPopMat, makeCoveLedMat('gf-hall'), 'gf-hall', interactiveTargets);
  addPopCoveCeiling(s4GroundFurniture, geo, -1.0, levels.gfFfl + 9.08, 14.1, 15.2, 10.0, 1.5, ceilingPopMat, makeCoveLedMat('gf-kitchen'), 'gf-kitchen', interactiveTargets);
  addPopCoveCeiling(s4GroundFurniture, geo, 0.1, levels.gfFfl + 9.08, -14.5, 17.2, 10.6, 1.6, ceilingPopMat, makeCoveLedMat('gf-bed1'), 'gf-bed1', interactiveTargets);

  const ffBaseY = levels.gfRoofTop;
  addPopCoveCeiling(s6FirstFloorFurniture, geo, 2.3, ffBaseY + 9.08, 0.0, 13.4, 15.6, 1.6, ceilingPopMat, makeCoveLedMat('ff-lounge'), 'ff-lounge', interactiveTargets);
  addPopCoveCeiling(s6FirstFloorFurniture, geo, 0.1, ffBaseY + 9.08, -14.5, 17.2, 10.6, 1.6, ceilingPopMat, makeCoveLedMat('ff-bed2'), 'ff-bed2', interactiveTargets);
  addPopCoveCeiling(s6FirstFloorFurniture, geo, 16.0, ffBaseY + 9.08, -2.5, 11.0, 10.8, 1.4, ceilingPopMat, makeCoveLedMat('ff-bed3'), 'ff-bed3', interactiveTargets);
  addPopCoveCeiling(s6FirstFloorFurniture, geo, 16.0, ffBaseY + 9.08, 8.9, 11.0, 9.2, 1.4, ceilingPopMat, makeCoveLedMat('ff-bed4-balcony'), 'ff-bed4-balcony', interactiveTargets);
  addPopCoveCeiling(s6FirstFloorFurniture, geo, -3.2, ffBaseY + 9.08, 14.1, 11.0, 9.8, 1.4, ceilingPopMat, makeCoveLedMat('ff-bed5-toilet3'), 'ff-bed5-toilet3', interactiveTargets);

  // =========================================================================
  // 2. ARCHITECTURAL MARBLE SKIRTING TRIMS (GF HALL, BED 1, FF LOUNGE, BED 2)
  // =========================================================================
  for (const [parent, by] of [
    [s4GroundFurniture, levels.gfFfl],
    [s6FirstFloorFurniture, ffBaseY],
  ] as const) {
    // South & north hall/lounge skirting strips
    addPart(parent, geo, 18.0, 0.28, 0.07, 11.5, by + 0.14, -8.32, skirtingMat, false, true);
    addPart(parent, geo, 15.0, 0.28, 0.07, 0.0, by + 0.14, -20.58, skirtingMat, false, true);
  }

  // =========================================================================
  // 3. GF HALL: FLUTED SLAT FEATURE WALL + POOJA JALI/BELLS/DIYAS + DECOR
  // =========================================================================
  const gfHall = roomBindings.get('gf-hall');
  if (gfHall) {
    // Fluted acoustic walnut wall panels flanking the TV feature wall
    for (const fx of [7.7, 19.3]) {
      addPart(s4GroundFurniture, geo, 1.35, 8.2, 0.14, fx, levels.gfFfl + 4.1, -8.14, mats.groovedWoodMat, true, true);
      addPart(s4GroundFurniture, geo, 0.06, 8.2, 0.16, fx + (fx < 10 ? 0.68 : -0.68), levels.gfFfl + 4.1, -8.14, brassMat, false, false);
    }

    // Pooja Mandir CNC brass side jali pilasters, hanging bells & illuminated twin brass diyas
    for (const jx of [2.15, 5.85]) {
      addPart(s4GroundFurniture, geo, 0.12, 5.2, 0.95, jx, levels.gfFfl + 4.0, -7.75, brassMat, true, false);
    }
    const diyaGlowMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });
    gfHall.lightBulbs.push(diyaGlowMat);

    for (const dx of [3.05, 4.95]) {
      // Brass oil diya base + warm glowing flame tip
      const diyaBase = new THREE.Mesh(geo.cyl(0.18, 0.1, 0.14, 12), brassMat);
      diyaBase.position.set(dx, levels.gfFfl + 1.42, -7.28);
      s4GroundFurniture.add(diyaBase);
      const flame = new THREE.Mesh(geo.cyl(0.01, 0.06, 0.18, 8), diyaGlowMat);
      flame.position.set(dx, levels.gfFfl + 1.56, -7.28);
      s4GroundFurniture.add(flame);

      // Hanging brass temple bell suspended from mandir canopy
      const chain = new THREE.Mesh(geo.cyl(0.015, 0.015, 0.45, 6), brassMat);
      chain.position.set(dx, levels.gfFfl + 6.4, -7.35);
      s4GroundFurniture.add(chain);
      const bell = new THREE.Mesh(geo.cyl(0.03, 0.16, 0.28, 12), brassMat);
      bell.position.set(dx, levels.gfFfl + 6.1, -7.35);
      s4GroundFurniture.add(bell);
    }

    // Coffee table hardcover books & brass sculptural tray in GF Living Hall
    const bookMatA = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
    const bookMatB = new THREE.MeshStandardMaterial({ color: '#d6cfc4', roughness: 0.6 });
    addPart(s4GroundFurniture, geo, 0.95, 0.1, 0.72, 13.85, levels.gfFfl + 1.32, 1.05, bookMatA, false, true);
    addPart(s4GroundFurniture, geo, 0.84, 0.09, 0.64, 13.85, levels.gfFfl + 1.42, 1.05, bookMatB, false, true);
    addPart(s4GroundFurniture, geo, 1.15, 0.05, 0.85, 12.6, levels.gfFfl + 1.3, 1.12, brassMat, false, true);
  }

  // =========================================================================
  // 4. GF KITCHEN: WATERFALL MARBLE BREAKFAST PENINSULA + UNDER-CABINET LEDs
  // =========================================================================
  const gfKit = roomBindings.get('gf-kitchen');
  if (gfKit) {
    // Calacatta marble waterfall breakfast counter next to bistro stool (4.8, 12.6)
    const islX = 3.15;
    const islZ = 14.3;
    const islWood = new THREE.MeshPhysicalMaterial({
      color: '#6b452b',
      map: textures.groovedWood,
      normalMap: textures.woodNormal,
      roughness: 0.45,
      clearcoat: 0.3,
    });
    gfKit.woodMats.push(islWood);

    addPart(s4GroundFurniture, geo, 3.2, 2.7, 1.35, islX, levels.gfFfl + 1.35, islZ, islWood, true, true);
    addPart(s4GroundFurniture, geo, 3.55, 0.16, 1.65, islX, levels.gfFfl + 2.78, islZ, marbleTopMat, true, true);
    // Waterfall vertical marble slab on west end of peninsula
    addPart(s4GroundFurniture, geo, 0.16, 2.86, 1.65, islX - 1.7, levels.gfFfl + 1.43, islZ, marbleTopMat, true, true);
    // Espresso bar & ceramic mugs on peninsula
    addPart(s4GroundFurniture, geo, 0.78, 0.82, 0.68, islX - 0.85, levels.gfFfl + 3.27, islZ + 0.1, mats.windowFrame, true, false);
    addPart(s4GroundFurniture, geo, 0.24, 0.24, 0.24, islX + 0.35, levels.gfFfl + 2.98, islZ - 0.1, ceilingPopMat, false, false);
    addPart(s4GroundFurniture, geo, 0.24, 0.24, 0.24, islX + 0.72, levels.gfFfl + 2.98, islZ + 0.12, ceilingPopMat, false, false);

    // Under-cabinet warm task LED light strips beneath GF Kitchen wall cabinets
    const underCabLedMat = makeCoveLedMat('gf-kitchen');
    const uc1 = addPart(s4GroundFurniture, geo, 4.9, 0.06, 0.14, -6.2, levels.gfFfl + 5.28, 19.05, underCabLedMat, false, false);
    const uc2 = addPart(s4GroundFurniture, geo, 3.9, 0.06, 0.14, 2.2, levels.gfFfl + 5.28, 19.05, underCabLedMat, false, false);
    for (const uc of [uc1, uc2]) {
      tagPart(uc, interactiveTargets, {
        interactiveType: 'appliance',
        roomId: 'gf-kitchen',
        applianceId: 'light',
        interactiveLabel: 'Toggle Kitchen Task Lights',
      });
    }

    // Brushed brass bar pulls on base & upper kitchen cabinetry
    for (const px of [-7.5, -5.2, -3.0, 0.6, 2.8, 4.6]) {
      addPart(s4GroundFurniture, geo, 0.48, 0.05, 0.08, px, levels.gfFfl + 2.25, 17.62, brassMat, false, false);
    }
  }

  // =========================================================================
  // 5. BEDROOMS: FLUTED SLIDING GLASS WARDROBES + HEADBOARD HALO PANELS
  // =========================================================================
  const gfBed1 = roomBindings.get('gf-bed1');
  if (gfBed1) {
    // Fluted glass sliding doors + warm internal LED on GF Bed 1 wardrobe (8.2, -15.0)
    addPart(s4GroundFurniture, geo, 0.06, 6.65, 3.15, 7.06, levels.gfFfl + 3.5, -16.6, tintedGlassMat, false, false);
    addPart(s4GroundFurniture, geo, 0.06, 6.65, 3.15, 7.02, levels.gfFfl + 3.5, -13.4, tintedGlassMat, false, false);
    addPart(s4GroundFurniture, geo, 0.08, 1.4, 0.06, 6.97, levels.gfFfl + 3.3, -15.02, brassMat, false, false);
    addPart(s4GroundFurniture, geo, 0.08, 1.4, 0.06, 6.97, levels.gfFfl + 3.3, -14.88, brassMat, false, false);
    // Fluted teak headboard vertical panel + soft warm LED halo behind bed1
    addPart(s4GroundFurniture, geo, 6.8, 5.2, 0.12, 0.2, levels.gfFfl + 4.4, -20.34, mats.groovedWoodMat, true, true);
    const halo1 = makeCoveLedMat('gf-bed1');
    addPart(s4GroundFurniture, geo, 6.9, 0.08, 0.08, 0.2, levels.gfFfl + 7.02, -20.32, halo1, false, false);
  }

  const ffBed2 = roomBindings.get('ff-bed2');
  if (ffBed2) {
    addPart(s6FirstFloorFurniture, geo, 0.06, 6.65, 3.15, 7.06, ffBaseY + 3.5, -16.6, tintedGlassMat, false, false);
    addPart(s6FirstFloorFurniture, geo, 0.06, 6.65, 3.15, 7.02, ffBaseY + 3.5, -13.4, tintedGlassMat, false, false);
    addPart(s6FirstFloorFurniture, geo, 0.08, 1.4, 0.06, 6.97, ffBaseY + 3.3, -15.02, brassMat, false, false);
    addPart(s6FirstFloorFurniture, geo, 0.08, 1.4, 0.06, 6.97, ffBaseY + 3.3, -14.88, brassMat, false, false);
    addPart(s6FirstFloorFurniture, geo, 6.8, 5.2, 0.12, 0.2, ffBaseY + 4.4, -20.34, mats.groovedWoodMat, true, true);
    const halo2 = makeCoveLedMat('ff-bed2');
    addPart(s6FirstFloorFurniture, geo, 6.9, 0.08, 0.08, 0.2, ffBaseY + 7.02, -20.32, halo2, false, false);
  }

  const ffBed3 = roomBindings.get('ff-bed3');
  if (ffBed3) {
    const w3Mat = new THREE.MeshPhysicalMaterial({ color: '#6b4932', map: textures.wood, roughness: 0.45, clearcoat: 0.28 });
    ffBed3.woodMats.push(w3Mat);
    addSlidingLuxuryWardrobe(
      s6FirstFloorFurniture,
      geo,
      textures,
      19.5,
      ffBaseY,
      2.45,
      3.8,
      7.0,
      1.7,
      Math.PI,
      w3Mat,
      tintedGlassMat,
      brassMat,
      mats.windowFrame,
      ffBed3.lightBulbs,
    );
  }

  const ffBed4 = roomBindings.get('ff-bed4-balcony');
  if (ffBed4) {
    const w4Mat = new THREE.MeshPhysicalMaterial({ color: '#6b4932', map: textures.wood, roughness: 0.45, clearcoat: 0.28 });
    ffBed4.woodMats.push(w4Mat);
    addSlidingLuxuryWardrobe(
      s6FirstFloorFurniture,
      geo,
      textures,
      18.8,
      ffBaseY,
      4.75,
      4.2,
      7.0,
      1.6,
      0,
      w4Mat,
      tintedGlassMat,
      brassMat,
      mats.windowFrame,
      ffBed4.lightBulbs,
    );
    // FF Front Balcony outdoor marble coffee table + warm glowing lantern
    addPart(s6FirstFloorFurniture, geo, 2.2, 0.14, 1.5, 14.0, ffBaseY + 1.25, 18.0, marbleTopMat, true, true);
    addPart(s6FirstFloorFurniture, geo, 1.7, 1.15, 1.0, 14.0, ffBaseY + 0.58, 18.0, mats.windowFrame, true, true);
    addPart(s6FirstFloorFurniture, geo, 0.36, 0.58, 0.36, 14.0, ffBaseY + 1.62, 18.0, makeCoveLedMat('ff-bed4-balcony'), false, false);
  }

  const ffBed5 = roomBindings.get('ff-bed5-toilet3');
  if (ffBed5) {
    const w5Mat = new THREE.MeshPhysicalMaterial({ color: '#6b4932', map: textures.wood, roughness: 0.45, clearcoat: 0.28 });
    ffBed5.woodMats.push(w5Mat);
    addSlidingLuxuryWardrobe(
      s6FirstFloorFurniture,
      geo,
      textures,
      -8.15,
      ffBaseY,
      12.4,
      4.2,
      7.0,
      1.6,
      Math.PI / 2,
      w5Mat,
      tintedGlassMat,
      brassMat,
      mats.windowFrame,
      ffBed5.lightBulbs,
    );
  }

  // =========================================================================
  // 6. GF & FF STAIRCASES: GLASS BALUSTRADE + RECESSED WARM LED STEP NOSINGS
  // =========================================================================
  addStaircaseLuxuryUpgrade(
    s4GroundStructure,
    geo,
    stairX,
    levels.gfFfl,
    mats.glass,
    mats.steelRebar,
    makeCoveLedMat('gf-hall'),
  );
  addStaircaseLuxuryUpgrade(
    s6FirstFloorStructure,
    geo,
    stairX,
    ffBaseY,
    mats.glass,
    mats.steelRebar,
    makeCoveLedMat('ff-lounge'),
  );
}
