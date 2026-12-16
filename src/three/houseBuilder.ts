import * as THREE from 'three';
import {
  COLOR_PALETTES,
  ColorPalette,
  CONSTRUCTION_STAGES,
  GRID_COORDS,
  ROOM_SPECS,
  StageCostBreakdown,
  WalkPosture,
} from '../data/houseSpecs';
import { ProceduralTextureSet } from './proceduralTextures';
import {
  GeoCache,
  TreeHandle,
  add100DExteriorArchitecturalDetails,
  addACOutdoorUnit,
  addBookshelfUnit,
  addCeilingDownlightGrid,
  addDiningChandelier,
  addFramedWallArt,
  addIndoorPlant,
  addRooftopPergola,
  addRooftopSolarArray,
  addStaircaseHandrail,
  addStandingFloorLamp,
  addWindowCurtains,
  createDetailedCarGroup,
  createDetailedNeighborHouse,
  createDetailedTreeGroup,
  createPalmTreeGroup,
} from './architecturalDetails';
import { build8DInteriorLuxury } from './interiorLuxury';

export interface OpeningSpec {
  start: number;
  end: number;
  sill: number;
  head: number;
  kind: 'door' | 'window' | 'vent' | 'arch';
  sunshade?: boolean;
  label?: string;
  isGlassDoor?: boolean;
}

export interface InteractiveDoorRef {
  id: string;
  label: string;
  leafGroup: THREE.Group;
  closedRot: number;
  openRot: number;
  currentRot: number;
  targetRot: number;
  isOpen: boolean;
  centerPos: [number, number, number];
}

export interface HouseSceneMaterials {
  extMain: THREE.MeshStandardMaterial;
  extAccent: THREE.MeshStandardMaterial;
  sageAccent: THREE.MeshStandardMaterial;
  sageScoredMat: THREE.MeshStandardMaterial;
  compoundStone: THREE.MeshStandardMaterial;
  claddingWood: THREE.MeshStandardMaterial;
  groovedWoodMat: THREE.MeshStandardMaterial;
  gateWoodMat: THREE.MeshStandardMaterial;
  shrineMat: THREE.MeshStandardMaterial;
  parapetTrim: THREE.MeshStandardMaterial;
  windowFrame: THREE.MeshStandardMaterial;
  interiorWall: THREE.MeshStandardMaterial;
  floorTile: THREE.MeshPhysicalMaterial;
  terraceTile: THREE.MeshStandardMaterial;
  stonePlinth: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  steelRebar: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  plinthBeamMat: THREE.MeshStandardMaterial;
  roofBeamMat: THREE.MeshStandardMaterial;
  sunkenSlabMat: THREE.MeshStandardMaterial;
  roomHighlightMat: THREE.MeshStandardMaterial;
}

export interface CostTowerRef {
  stageId: number;
  group: THREE.Group;
  barMesh: THREE.Mesh;
  capMesh: THREE.Mesh;
  baseY: number;
  targetHeight: number;
}

export interface AtmosphereVisualParams {
  sunDir: THREE.Vector3;
  skyZenithHex: string;
  skyHorizonHex: string;
  sunGlowHex: string;
  overcast: number;
  mistDensity: number;
  cloudOpacity: number;
  cloudTintHex: string;
  cloudSpeed: number;
  rainIntensity: number;
  windStrength: number;
  wetness: number;
  nightLightsFactor: number;
  envMapIntensity: number;
  qualityTier: 'ultra' | 'balanced';
}

export interface HouseSceneHandles {
  root: THREE.Group;
  siteGroup: THREE.Group;
  neighborhoodGroup: THREE.Group;
  blueprintMesh: THREE.Mesh;
  stageGroups: {
    s1Excavation: THREE.Group;
    s2Footings: THREE.Group;
    s3Plinth: THREE.Group;
    s4GroundStructure: THREE.Group;
    s4GroundFurniture: THREE.Group;
    s5GFSlab: THREE.Group;
    s6FirstFloorStructure: THREE.Group;
    s6FirstFloorFurniture: THREE.Group;
    s6TerraceRoof: THREE.Group;
    s7ElevationAccents: THREE.Group;
  };
  dimensionsGroup: THREE.Group;
  roomHighlightMesh: THREE.Mesh;
  humanAvatarGroup: THREE.Group;
  roomSimLight: THREE.PointLight;
  walkEyeLight: THREE.PointLight;
  cost3DGroup: THREE.Group;
  costTowers: CostTowerRef[];
  clickableRooms: THREE.Mesh[];
  clickableTowers: THREE.Mesh[];
  interactiveTargets: THREE.Mesh[];
  doors: InteractiveDoorRef[];
  materials: HouseSceneMaterials;
  applyPalette: (palette: ColorPalette) => void;
  applyRoomInteriorLook: (roomId: string, lookIdx: number) => void;
  updateRoomElectricalState: (
    activeRoomId: string,
    togglesByRoom: Record<string, Record<string, boolean>>,
    simulationActive: boolean,
    cutawayMode: string,
    hideAvatarInEyeView?: boolean,
    isTourMode?: boolean,
  ) => void;
  setAvatarPoseState: (posture: WalkPosture, pos: [number, number, number], rotY: number) => void;
  toggleDoorOrGate: (id: string) => { label: string; isOpen: boolean } | null;
  setAllDoorsOpen: (open: boolean) => void;
  areDoorsOpen: () => boolean;
  stepOperateAnimations: (dt: number) => boolean;
  stepSimulationAnimations: (
    dt: number,
    togglesByRoom: Record<string, Record<string, boolean>>,
    simulationActive: boolean,
  ) => boolean;
  updateAtmosphereVisuals: (params: AtmosphereVisualParams) => void;
  stepAtmosphereAnimations: (
    dt: number,
    cloudSpeed: number,
    rainIntensity: number,
    windStrength: number,
    qualityTier: 'ultra' | 'balanced',
  ) => boolean;
  updateSunLightingState: (duskFactor: number) => void;
  updateCostTowers: (rows: StageCostBreakdown[], selectedStageId: number) => void;
  dispose: () => void;
}

function createMaterials(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): HouseSceneMaterials {
  const p = COLOR_PALETTES[0];
  return {
    extMain: new THREE.MeshStandardMaterial({
      color: p.exteriorMain,
      map: textures.stucco,
      normalMap: textures.stuccoNormal,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.82,
      metalness: 0.02,
    }),
    extAccent: new THREE.MeshStandardMaterial({
      color: p.exteriorAccent,
      map: textures.stucco,
      normalMap: textures.stuccoNormal,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughness: 0.78,
      metalness: 0.05,
    }),
    sageAccent: new THREE.MeshStandardMaterial({
      color: p.sageAccent,
      map: textures.stucco,
      normalMap: textures.stuccoNormal,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughness: 0.82,
      metalness: 0.03,
    }),
    sageScoredMat: new THREE.MeshStandardMaterial({
      color: p.sageAccent,
      map: textures.sageScored,
      normalMap: textures.stuccoNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.82,
      metalness: 0.02,
    }),
    compoundStone: new THREE.MeshStandardMaterial({
      color: '#e5e2dc',
      map: textures.compoundStone,
      normalMap: textures.compoundStoneNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.86,
      metalness: 0.02,
    }),
    claddingWood: new THREE.MeshStandardMaterial({
      color: p.claddingWood,
      map: textures.wood,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: textures.woodRoughness,
      roughness: 0.72,
      metalness: 0.02,
    }),
    groovedWoodMat: new THREE.MeshStandardMaterial({
      color: p.claddingWood,
      map: textures.groovedWood,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughnessMap: textures.woodRoughness,
      roughness: 0.68,
      metalness: 0.02,
    }),
    gateWoodMat: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.gateWood,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.56,
      metalness: 0.05,
    }),
    shrineMat: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.shrinePortrait,
      emissive: '#fbbf24',
      emissiveIntensity: 0.0,
      roughness: 0.42,
      metalness: 0.04,
    }),
    parapetTrim: new THREE.MeshStandardMaterial({
      color: p.parapetTrim,
      roughness: 0.58,
      metalness: 0.16,
    }),
    windowFrame: new THREE.MeshStandardMaterial({
      color: p.windowFrame,
      normalMap: textures.brushedMetalNormal,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughness: 0.32,
      metalness: 0.68,
    }),
    interiorWall: new THREE.MeshStandardMaterial({
      color: p.interiorWall,
      map: textures.stucco,
      normalMap: textures.stuccoNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughness: 0.88,
      metalness: 0.0,
    }),
    floorTile: new THREE.MeshPhysicalMaterial({
      color: p.floorTile,
      map: textures.floorTile,
      normalMap: textures.floorTileNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: textures.floorTileRoughness,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: isSoftwareGl ? 0.15 : 0.45,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.15,
    }),
    terraceTile: new THREE.MeshStandardMaterial({
      color: p.terraceTile,
      map: textures.terraceTile,
      normalMap: textures.terraceTileNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.74,
      metalness: 0.02,
    }),
    stonePlinth: new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      map: textures.stonePlinth,
      normalMap: textures.stonePlinthNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.stonePlinthRoughness,
      roughness: 0.84,
      metalness: 0.04,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: '#a3a8ae',
      map: textures.concrete,
      normalMap: textures.concreteNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.86,
      metalness: 0.04,
    }),
    brick: new THREE.MeshStandardMaterial({
      color: '#c97b63',
      map: textures.brick,
      normalMap: textures.brickNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.9,
      metalness: 0.02,
    }),
    steelRebar: new THREE.MeshStandardMaterial({
      color: '#6b7580',
      normalMap: textures.brushedMetalNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.28,
      metalness: 0.9,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#bce3f7',
      emissive: '#ffcf87',
      emissiveIntensity: 0.0,
      metalness: 0.14,
      roughness: 0.04,
      transmission: 0,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 0.36,
      ior: 1.52,
      reflectivity: 0.92,
      clearcoat: isSoftwareGl ? 0.4 : 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: isSoftwareGl ? 1.0 : 2.15,
    }),
    plinthBeamMat: new THREE.MeshStandardMaterial({
      color: '#d97706',
      map: textures.concrete,
      normalMap: textures.concreteNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.7,
      metalness: 0.08,
    }),
    roofBeamMat: new THREE.MeshStandardMaterial({
      color: '#0284c7',
      map: textures.concrete,
      normalMap: textures.concreteNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.68,
      metalness: 0.1,
    }),
    sunkenSlabMat: new THREE.MeshStandardMaterial({
      color: '#0d9488',
      map: textures.concrete,
      normalMap: textures.concreteNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.72,
      metalness: 0.08,
    }),
    roomHighlightMat: new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}

let activeGeoCache: GeoCache | null = null;

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  yCenter: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const geo = activeGeoCache ? activeGeoCache.box(w, h, d) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, yCenter, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function addRBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  yCenter: number,
  z: number,
  mat: THREE.Material,
  radius = 0.08,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const geo = activeGeoCache ? activeGeoCache.rbox(w, h, d, radius, 2) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, yCenter, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function tagInteractive(
  obj: THREE.Object3D,
  interactiveTargets: THREE.Mesh[],
  payload: Record<string, string>,
) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.layers.enable(2);
      Object.assign(m.userData, payload);
      interactiveTargets.push(m);
    }
  });
}

/**
 * Builds a wall segment along X or Z with exact 3D openings (doors, windows, vents)
 * plus frames, mullions, brushed door hardware, glass panes, and optional 1'-6" sunshade.
 */
function buildWallWithOpenings(
  parent: THREE.Group,
  axis: 'X' | 'Z',
  startCoord: number,
  endCoord: number,
  fixedCoord: number,
  thickness: number,
  baseY: number,
  height: number,
  wallMat: THREE.Material,
  mats: HouseSceneMaterials,
  openings: OpeningSpec[] = [],
  sunshadeSide: 1 | -1 = 1,
  doorCollector?: InteractiveDoorRef[],
  interactiveTargets?: THREE.Mesh[],
) {
  const totalLen = Math.abs(endCoord - startCoord);
  const dir = endCoord >= startCoord ? 1 : -1;
  const sorted = [...openings].sort((a, b) => a.start - b.start);

  const placeSpan = (s: number, e: number, y0: number, y1: number, mat: THREE.Material) => {
    const len = e - s;
    const h = y1 - y0;
    if (len <= 0.02 || h <= 0.02) return;
    const mid = startCoord + dir * ((s + e) * 0.5);
    const yc = baseY + (y0 + y1) * 0.5;
    if (axis === 'X') {
      addBox(parent, len, h, thickness, mid, yc, fixedCoord, mat);
    } else {
      addBox(parent, thickness, h, len, fixedCoord, yc, mid, mat);
    }
  };

  let cursor = 0;
  for (const op of sorted) {
    if (op.start > cursor) {
      placeSpan(cursor, op.start, 0, height, wallMat);
    }
    if (op.sill > 0.02) {
      placeSpan(op.start, op.end, 0, op.sill, wallMat);
    }
    if (op.head < height - 0.02) {
      placeSpan(op.start, op.end, op.head, height, wallMat);
    }

    const opLen = op.end - op.start;
    const opH = op.head - op.sill;
    const opMid = startCoord + dir * ((op.start + op.end) * 0.5);
    const opY = baseY + (op.sill + op.head) * 0.5;

    if (op.kind === 'window' || op.kind === 'vent') {
      const frameT = 0.14;
      const frameD = thickness + 0.12;
      if (axis === 'X') {
        // Projecting architectural stone sill
        if (op.kind === 'window') {
          addBox(parent, opLen + 0.36, 0.14, thickness + 0.34, opMid, baseY + op.sill - 0.04, fixedCoord + sunshadeSide * 0.08, mats.parapetTrim);
        }
        addBox(parent, opLen, frameT, frameD, opMid, baseY + op.sill + frameT * 0.5, fixedCoord, mats.windowFrame);
        addBox(parent, opLen, frameT, frameD, opMid, baseY + op.head - frameT * 0.5, fixedCoord, mats.windowFrame);
        addBox(parent, frameT, opH, frameD, opMid - opLen * 0.5 + frameT * 0.5, opY, fixedCoord, mats.windowFrame);
        addBox(parent, frameT, opH, frameD, opMid + opLen * 0.5 - frameT * 0.5, opY, fixedCoord, mats.windowFrame);
        if (opLen > 2.2) {
          addBox(parent, 0.09, opH, frameD * 0.72, opMid, opY, fixedCoord, mats.windowFrame);
        }
        if (opLen > 4.2) {
          addBox(parent, 0.07, opH, frameD * 0.68, opMid - opLen * 0.25, opY, fixedCoord, mats.windowFrame);
          addBox(parent, 0.07, opH, frameD * 0.68, opMid + opLen * 0.25, opY, fixedCoord, mats.windowFrame);
        }
        addBox(parent, opLen - 0.2, opH - 0.2, 0.08, opMid, opY, fixedCoord, mats.glass, false, false);
        if (op.sunshade) {
          addBox(
            parent,
            opLen + 0.84,
            0.22,
            1.55,
            opMid,
            baseY + op.head + 0.15,
            fixedCoord + sunshadeSide * (thickness * 0.5 + 0.78),
            mats.extAccent,
          );
          addBox(
            parent,
            opLen + 0.88,
            0.07,
            0.12,
            opMid,
            baseY + op.head + 0.02,
            fixedCoord + sunshadeSide * (thickness * 0.5 + 1.52),
            mats.parapetTrim,
            false,
            false,
          );
        }
      } else {
        if (op.kind === 'window') {
          addBox(parent, thickness + 0.34, 0.14, opLen + 0.36, fixedCoord + sunshadeSide * 0.08, baseY + op.sill - 0.04, opMid, mats.parapetTrim);
        }
        addBox(parent, frameD, frameT, opLen, fixedCoord, baseY + op.sill + frameT * 0.5, opMid, mats.windowFrame);
        addBox(parent, frameD, frameT, opLen, fixedCoord, baseY + op.head - frameT * 0.5, opMid, mats.windowFrame);
        addBox(parent, frameD, opH, frameT, fixedCoord, opY, opMid - opLen * 0.5 + frameT * 0.5, mats.windowFrame);
        addBox(parent, frameD, opH, frameT, fixedCoord, opY, opMid + opLen * 0.5 - frameT * 0.5, mats.windowFrame);
        if (opLen > 2.2) {
          addBox(parent, frameD * 0.72, opH, 0.09, fixedCoord, opY, opMid, mats.windowFrame);
        }
        if (opLen > 4.2) {
          addBox(parent, frameD * 0.68, opH, 0.07, fixedCoord, opY, opMid - opLen * 0.25, mats.windowFrame);
          addBox(parent, frameD * 0.68, opH, 0.07, fixedCoord, opY, opMid + opLen * 0.25, mats.windowFrame);
        }
        addBox(parent, 0.08, opH - 0.2, opLen - 0.2, fixedCoord, opY, opMid, mats.glass, false, false);
        if (op.sunshade) {
          addBox(
            parent,
            1.55,
            0.22,
            opLen + 0.84,
            fixedCoord + sunshadeSide * (thickness * 0.5 + 0.78),
            baseY + op.head + 0.15,
            opMid,
            mats.extAccent,
          );
          addBox(
            parent,
            0.12,
            0.07,
            opLen + 0.88,
            fixedCoord + sunshadeSide * (thickness * 0.5 + 1.52),
            baseY + op.head + 0.02,
            opMid,
            mats.parapetTrim,
            false,
            false,
          );
        }
      }
    } else if (op.kind === 'door') {
      const frameT = 0.16;
      const frameD = thickness + 0.14;
      const frameMat = op.isGlassDoor ? mats.windowFrame : mats.claddingWood;
      const leafMat = op.isGlassDoor ? mats.glass : mats.claddingWood;
      const doorLabel = op.label ?? 'Room Door';
      const doorId = `door-${doorCollector ? doorCollector.length : 0}`;
      if (axis === 'X') {
        addBox(parent, frameT, opH, frameD, opMid - opLen * 0.5 + frameT * 0.5, opY, fixedCoord, frameMat);
        addBox(parent, frameT, opH, frameD, opMid + opLen * 0.5 - frameT * 0.5, opY, fixedCoord, frameMat);
        addBox(parent, opLen + 0.14, frameT, frameD + 0.06, opMid, baseY + op.head - frameT * 0.5, fixedCoord, frameMat);
        const leafGroup = new THREE.Group();
        leafGroup.position.set(opMid - opLen * 0.45, baseY, fixedCoord);
        const initRot = 1.25;
        leafGroup.rotation.y = initRot;
        const leafW = opLen * 0.88;
        addBox(leafGroup, leafW, opH - 0.15, 0.15, leafW * 0.5, opH * 0.5, 0, leafMat, !op.isGlassDoor, true);
        if (!op.isGlassDoor) {
          // Architectural Shaker inset trim rails
          addBox(leafGroup, leafW * 0.74, 0.1, 0.19, leafW * 0.5, opH * 0.56, 0, mats.parapetTrim, false, false);
          addBox(leafGroup, leafW * 0.74, 0.1, 0.19, leafW * 0.5, opH * 0.16, 0, mats.parapetTrim, false, false);
        } else {
          // Aluminum top/bottom rails on balcony glass door
          addBox(leafGroup, leafW, 0.24, 0.18, leafW * 0.5, 0.14, 0, mats.windowFrame, false, false);
          addBox(leafGroup, leafW, 0.24, 0.18, leafW * 0.5, opH - 0.24, 0, mats.windowFrame, false, false);
        }
        // Brushed steel lever handle + escutcheon on both faces
        addBox(leafGroup, 0.42, 0.09, 0.34, opLen * 0.74, 3.2, 0, mats.steelRebar, false, false);
        parent.add(leafGroup);
        if (doorCollector) {
          doorCollector.push({
            id: doorId,
            label: doorLabel,
            leafGroup,
            closedRot: 0,
            openRot: 1.38,
            currentRot: initRot,
            targetRot: initRot,
            isOpen: true,
            centerPos: [opMid, baseY, fixedCoord],
          });
        }
        if (interactiveTargets) {
          tagInteractive(leafGroup, interactiveTargets, {
            interactiveType: 'door',
            interactiveId: doorId,
            doorId,
            interactiveLabel: doorLabel,
          });
        }
      } else {
        addBox(parent, frameD, opH, frameT, fixedCoord, opY, opMid - opLen * 0.5 + frameT * 0.5, frameMat);
        addBox(parent, frameD, opH, frameT, fixedCoord, opY, opMid + opLen * 0.5 - frameT * 0.5, frameMat);
        addBox(parent, frameD + 0.06, frameT, opLen + 0.14, fixedCoord, baseY + op.head - frameT * 0.5, opMid, frameMat);
        const leafGroup = new THREE.Group();
        leafGroup.position.set(fixedCoord, baseY, opMid - opLen * 0.45);
        const initRot = -1.25;
        leafGroup.rotation.y = initRot;
        const leafW = opLen * 0.88;
        addBox(leafGroup, 0.15, opH - 0.15, leafW, 0, opH * 0.5, leafW * 0.5, leafMat, !op.isGlassDoor, true);
        if (!op.isGlassDoor) {
          addBox(leafGroup, 0.19, 0.1, leafW * 0.74, 0, opH * 0.56, leafW * 0.5, mats.parapetTrim, false, false);
          addBox(leafGroup, 0.19, 0.1, leafW * 0.74, 0, opH * 0.16, leafW * 0.5, mats.parapetTrim, false, false);
        } else {
          addBox(leafGroup, 0.18, 0.24, leafW, 0, 0.14, leafW * 0.5, mats.windowFrame, false, false);
          addBox(leafGroup, 0.18, 0.24, leafW, 0, opH - 0.24, leafW * 0.5, mats.windowFrame, false, false);
        }
        addBox(leafGroup, 0.34, 0.09, 0.42, 0, 3.2, opLen * 0.74, mats.steelRebar, false, false);
        parent.add(leafGroup);
        if (doorCollector) {
          doorCollector.push({
            id: doorId,
            label: doorLabel,
            leafGroup,
            closedRot: 0,
            openRot: -1.38,
            currentRot: initRot,
            targetRot: initRot,
            isOpen: true,
            centerPos: [fixedCoord, baseY, opMid],
          });
        }
        if (interactiveTargets) {
          tagInteractive(leafGroup, interactiveTargets, {
            interactiveType: 'door',
            interactiveId: doorId,
            doorId,
            interactiveLabel: doorLabel,
          });
        }
      }
    }

    cursor = op.end;
  }

  if (cursor < totalLen) {
    placeSpan(cursor, totalLen, 0, height, wallMat);
  }
}



interface FurnitureMaterials {
  group: THREE.Group;
  woodMat: THREE.MeshPhysicalMaterial;
  fabricMat: THREE.MeshPhysicalMaterial;
  rugMat?: THREE.MeshPhysicalMaterial;
  lampShadeMats?: THREE.MeshStandardMaterial[];
}

function makeWoodFurnitureMat(textures: ProceduralTextureSet, hex: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    map: textures.wood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: textures.woodRoughness,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
  });
}

function makeFabricMat(textures: ProceduralTextureSet, hex: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    map: textures.fabric,
    normalMap: textures.fabricNormal,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughnessMap: textures.fabricRoughness,
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.82,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.45),
  });
}

function addFloorDecalShadow(
  parent: THREE.Object3D,
  textures: ProceduralTextureSet,
  w: number,
  d: number,
  x: number,
  y: number,
  z: number,
  opacity = 0.28,
) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  parent.add(m);
}

function createBedGroup(
  textures: ProceduralTextureSet,
  x: number,
  y: number,
  z: number,
  rotY = 0,
): FurnitureMaterials {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const woodMat = makeWoodFurnitureMat(textures, '#755038');
  const mattressMat = makeFabricMat(textures, '#f4efe6');
  const blanketMat = makeFabricMat(textures, '#5b6c82');
  const pillowMat = makeFabricMat(textures, '#fbfaf7');
  const runnerMat = makeFabricMat(textures, '#3f4c5e');
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.26, metalness: 0.88 });
  const lampShadeMat1 = new THREE.MeshStandardMaterial({
    color: '#fdf6e7',
    emissive: '#fbbf24',
    emissiveIntensity: 0.25,
    roughness: 0.72,
  });
  const lampShadeMat2 = lampShadeMat1.clone();

  addFloorDecalShadow(g, textures, 10.6, 8.2, 0, 0.035, -0.3, 0.26);

  // Beveled hardwood bed platform + cylindrical brass feet
  addRBox(g, 6.2, 0.58, 6.8, 0, 0.52, 0, woodMat, 0.08);
  for (const [lx, lz] of [[-2.8, -3.1], [2.8, -3.1], [-2.8, 3.1], [2.8, 3.1]]) {
    const leg = new THREE.Mesh(
      activeGeoCache ? activeGeoCache.cyl(0.11, 0.08, 0.26, 10) : new THREE.CylinderGeometry(0.11, 0.08, 0.26, 10),
      brassMat,
    );
    leg.position.set(lx, 0.13, lz);
    g.add(leg);
  }
  // Tall architectural headboard + vertical-tufted upholstered panels
  addRBox(g, 6.6, 3.55, 0.28, 0, 1.78, -3.4, woodMat, 0.07);
  for (const hx of [-1.95, -0.65, 0.65, 1.95]) {
    addRBox(g, 1.24, 2.25, 0.18, hx, 2.1, -3.22, blanketMat, 0.08);
  }
  // Plump rounded mattress + folded duvet + woven bed runner
  addRBox(g, 5.85, 0.74, 6.45, 0, 1.18, 0.1, mattressMat, 0.14);
  addRBox(g, 5.98, 0.38, 4.15, 0, 1.62, 1.25, blanketMat, 0.14);
  addRBox(g, 6.02, 0.16, 1.48, 0, 1.8, 2.45, runnerMat, 0.06);

  // Layered pillows + angled throw cushions
  addRBox(g, 2.25, 0.38, 1.35, -1.45, 1.74, -2.28, pillowMat, 0.16);
  addRBox(g, 2.25, 0.38, 1.35, 1.45, 1.74, -2.28, pillowMat, 0.16);
  const tc1 = addRBox(g, 1.5, 0.56, 0.56, -1.35, 1.92, -1.62, blanketMat, 0.14);
  tc1.rotation.x = -0.36;
  const tc2 = addRBox(g, 1.5, 0.56, 0.56, 1.35, 1.92, -1.62, blanketMat, 0.14);
  tc2.rotation.x = -0.36;

  // Two nightstands with beveled frames, drawer pulls & glowing bedside lamps
  for (const [nx, shadeMat] of [
    [-4.2, lampShadeMat1],
    [4.2, lampShadeMat2],
  ] as const) {
    addRBox(g, 1.62, 1.42, 1.55, nx, 0.72, -2.6, woodMat, 0.07);
    addBox(g, 0.45, 0.06, 0.08, nx, 1.05, -1.8, brassMat, false, false);
    const lampBase = new THREE.Mesh(
      activeGeoCache ? activeGeoCache.cyl(0.18, 0.24, 0.55, 12) : new THREE.CylinderGeometry(0.18, 0.24, 0.55, 12),
      brassMat,
    );
    lampBase.position.set(nx, 1.7, -2.6);
    g.add(lampBase);
    const shade = new THREE.Mesh(
      activeGeoCache ? activeGeoCache.cyl(0.32, 0.46, 0.62, 14) : new THREE.CylinderGeometry(0.32, 0.46, 0.62, 14),
      shadeMat,
    );
    shade.position.set(nx, 2.2, -2.6);
    g.add(shade);
  }

  return {
    group: g,
    woodMat,
    fabricMat: blanketMat,
    lampShadeMats: [lampShadeMat1, lampShadeMat2],
  };
}

function createSofaSetGroup(
  textures: ProceduralTextureSet,
  x: number,
  y: number,
  z: number,
  rotY = 0,
): FurnitureMaterials {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const fabricMat = makeFabricMat(textures, '#ded8ce');
  const accentPillowMat = makeFabricMat(textures, '#465B75');
  const frameMat = makeWoodFurnitureMat(textures, '#523c2c');
  const tableGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#cbd5e1',
    roughness: 0.05,
    metalness: 0.1,
    transparent: true,
    opacity: 0.48,
    clearcoat: 1.0,
    envMapIntensity: 1.65,
  });
  const ceramicVaseMat = new THREE.MeshPhysicalMaterial({
    color: '#e7dfd3',
    roughness: 0.18,
    clearcoat: 0.9,
  });
  const bookMatA = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65 });
  const bookMatB = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.65 });
  const rugMat = makeFabricMat(textures, '#8c7a6b');

  // Woven area rug with border trim (offset cleanly above floor)
  addRBox(g, 9.8, 0.05, 7.8, 0, 0.04, 0, rugMat, 0.02, false, true);
  addRBox(g, 9.2, 0.06, 7.2, 0, 0.045, 0, accentPillowMat, 0.02, false, true);
  addRBox(g, 8.7, 0.065, 6.7, 0, 0.05, 0, rugMat, 0.02, false, true);

  // 3-seater main sofa with timber plinth, tapered legs & plush rounded cushions
  addRBox(g, 7.8, 0.26, 3.05, 0, 0.34, 2.45, frameMat, 0.06);
  for (const [lx, lz] of [[-3.6, 1.1], [3.6, 1.1], [-3.6, 3.7], [3.6, 3.7]]) {
    const leg = new THREE.Mesh(
      activeGeoCache ? activeGeoCache.cyl(0.11, 0.07, 0.24, 10) : new THREE.CylinderGeometry(0.11, 0.07, 0.24, 10),
      frameMat,
    );
    leg.position.set(lx, 0.12, lz);
    g.add(leg);
  }
  for (const cx of [-2.28, 0, 2.28]) {
    addRBox(g, 2.18, 0.64, 2.68, cx, 0.8, 2.35, fabricMat, 0.18);
    const backCush = addRBox(g, 2.12, 1.18, 0.62, cx, 1.52, 3.35, fabricMat, 0.16);
    backCush.rotation.x = 0.1;
  }
  addRBox(g, 7.65, 1.85, 0.45, 0, 1.25, 3.72, fabricMat, 0.12);
  addRBox(g, 0.58, 1.75, 3.05, -3.6, 1.08, 2.45, fabricMat, 0.14);
  addRBox(g, 0.58, 1.75, 3.05, 3.6, 1.08, 2.45, fabricMat, 0.14);

  // Angled throw pillows
  const p1 = addRBox(g, 0.96, 0.9, 0.38, -2.75, 1.5, 2.75, accentPillowMat, 0.12);
  p1.rotation.set(-0.22, 0.3, 0.14);
  const p2 = addRBox(g, 0.96, 0.9, 0.38, 2.75, 1.5, 2.75, accentPillowMat, 0.12);
  p2.rotation.set(-0.22, -0.3, -0.14);

  // 2-seater side lounge sofa
  addRBox(g, 3.05, 0.26, 5.5, 4.35, 0.34, -0.5, frameMat, 0.06);
  for (const cz of [-1.75, 0.75]) {
    addRBox(g, 2.58, 0.64, 2.38, 4.25, 0.8, cz, fabricMat, 0.18);
    addRBox(g, 0.62, 1.18, 2.32, 5.15, 1.52, cz, fabricMat, 0.16);
  }
  addRBox(g, 0.45, 1.85, 5.4, 5.58, 1.25, -0.5, fabricMat, 0.12);
  const p3 = addRBox(g, 0.38, 0.86, 0.96, 4.7, 1.5, -2.4, accentPillowMat, 0.12);
  p3.rotation.set(0.14, 0.24, 0.22);

  // Coffee table with walnut plinth, tempered glass top, art books & sculpted vase
  addRBox(g, 3.5, 0.95, 1.9, -0.3, 0.52, -0.45, frameMat, 0.08);
  addRBox(g, 4.2, 0.14, 2.5, -0.3, 1.12, -0.45, frameMat, 0.05);
  addRBox(g, 3.85, 0.08, 2.15, -0.3, 1.23, -0.45, tableGlassMat, 0.03, false, true);
  addBox(g, 0.88, 0.08, 0.66, -1.05, 1.31, -0.35, bookMatA);
  addBox(g, 0.78, 0.07, 0.58, -1.02, 1.385, -0.33, bookMatB);
  const vase = new THREE.Mesh(
    activeGeoCache ? activeGeoCache.cyl(0.18, 0.26, 0.62, 14) : new THREE.CylinderGeometry(0.18, 0.26, 0.62, 14),
    ceramicVaseMat,
  );
  vase.position.set(0.35, 1.58, -0.48);
  vase.castShadow = true;
  g.add(vase);

  return { group: g, woodMat: frameMat, fabricMat, rugMat };
}

function createLoungeChairGroup(
  textures: ProceduralTextureSet,
  x: number,
  y: number,
  z: number,
  rotY = 0,
): FurnitureMaterials {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const woodMat = makeWoodFurnitureMat(textures, '#6d4c35');
  const fabricMat = makeFabricMat(textures, '#d3d9e1');

  addFloorDecalShadow(g, textures, 2.9, 2.7, 0, 0.035, 0, 0.24);
  for (const [lx, lz] of [[-0.95, -0.9], [0.95, -0.9], [-0.95, 0.9], [0.95, 0.9]]) {
    const leg = new THREE.Mesh(
      activeGeoCache ? activeGeoCache.cyl(0.09, 0.06, 1.05, 10) : new THREE.CylinderGeometry(0.09, 0.06, 1.05, 10),
      woodMat,
    );
    leg.position.set(lx, 0.525, lz);
    leg.castShadow = true;
    g.add(leg);
  }
  addRBox(g, 2.2, 0.2, 2.1, 0, 1.08, 0, woodMat, 0.06);
  addRBox(g, 2.05, 0.48, 1.9, 0, 1.38, 0.05, fabricMat, 0.16);
  const back = addRBox(g, 2.05, 1.55, 0.44, 0, 2.25, -0.78, fabricMat, 0.15);
  back.rotation.x = 0.1;
  addRBox(g, 0.24, 0.75, 2.0, -1.06, 1.72, 0, woodMat, 0.06);
  addRBox(g, 0.24, 0.75, 2.0, 1.06, 1.72, 0, woodMat, 0.06);
  return { group: g, woodMat, fabricMat };
}

function createDiningSetGroup(
  textures: ProceduralTextureSet,
  x: number,
  y: number,
  z: number,
): {
  group: THREE.Group;
  woodMat: THREE.MeshPhysicalMaterial;
  fabricMat: THREE.MeshPhysicalMaterial;
  chairMeshes: THREE.Mesh[];
} {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const woodMat = makeWoodFurnitureMat(textures, '#6b4423');
  const seatMat = makeFabricMat(textures, '#e7e2d8');
  const runnerMat = makeFabricMat(textures, '#465B75');
  const bowlMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.16, clearcoat: 0.85 });

  addFloorDecalShadow(g, textures, 8.0, 7.6, 0, 0.035, 0, 0.24);
  // Chamfered dining table + cylindrical legs + central linen runner & stoneware bowl
  addRBox(g, 4.0, 0.24, 6.4, 0, 2.52, 0, woodMat, 0.07);
  addRBox(g, 1.2, 0.04, 5.8, 0, 2.65, 0, runnerMat, 0.015, false, true);
  const bowl = new THREE.Mesh(
    activeGeoCache ? activeGeoCache.cyl(0.55, 0.3, 0.28, 16) : new THREE.CylinderGeometry(0.55, 0.3, 0.28, 16),
    bowlMat,
  );
  bowl.position.set(0, 2.8, 0);
  g.add(bowl);
  for (const [lx, lz] of [[-1.55, -2.65], [1.55, -2.65], [-1.55, 2.65], [1.55, 2.65]]) {
    const leg = new THREE.Mesh(
      activeGeoCache ? activeGeoCache.cyl(0.14, 0.09, 2.42, 10) : new THREE.CylinderGeometry(0.14, 0.09, 2.42, 10),
      woodMat,
    );
    leg.position.set(lx, 1.21, lz);
    leg.castShadow = true;
    g.add(leg);
  }

  // 6 upholstered dining chairs with beveled seats & backrests
  const chairMeshes: THREE.Mesh[] = [];
  const chairZ = [-1.85, 0, 1.85];
  for (const cz of chairZ) {
    for (const side of [-1, 1] as const) {
      chairMeshes.push(addRBox(g, 1.45, 0.24, 1.42, side * 2.35, 1.48, cz, seatMat, 0.09));
      addRBox(g, 1.4, 0.12, 1.38, side * 2.35, 1.34, cz, woodMat, 0.04);
      addBox(g, 0.16, 1.34, 0.16, side * 1.8, 0.67, cz - 0.55, woodMat);
      addBox(g, 0.16, 1.34, 0.16, side * 1.8, 0.67, cz + 0.55, woodMat);
      addBox(g, 0.16, 3.05, 0.16, side * 2.95, 1.52, cz - 0.55, woodMat);
      addBox(g, 0.16, 3.05, 0.16, side * 2.95, 1.52, cz + 0.55, woodMat);
      chairMeshes.push(addRBox(g, 0.22, 1.44, 1.35, side * 2.95, 2.35, cz, seatMat, 0.09));
    }
  }
  return { group: g, woodMat, fabricMat: seatMat, chairMeshes };
}

function createBathroomFixtures(
  textures: ProceduralTextureSet,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  mirrorGlowMats: THREE.MeshStandardMaterial[],
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    roughness: 0.1,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const vanityWoodMat = makeWoodFurnitureMat(textures, '#7c5338');
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#dce3ec',
    normalMap: textures.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.2, 0.2),
    roughness: 0.16,
    metalness: 0.94,
  });
  const showerGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#d2ebf7',
    roughness: 0.06,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
  });
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.92,
    roughness: 0.08,
  });
  const mirrorLedMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fde68a',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  mirrorGlowMats.push(mirrorLedMat);

  // Wall-hung WC + concealed cistern flush plate
  addBox(g, 1.35, 1.2, 1.95, -width * 0.24, 0.85, -depth * 0.34, ceramicMat);
  addBox(g, 1.55, 2.7, 0.65, -width * 0.24, 1.35, -depth * 0.43, ceramicMat);
  addBox(g, 0.55, 0.35, 0.08, -width * 0.24, 2.35, -depth * 0.39, chromeMat, false, false);

  // Floating timber vanity cabinet + white vessel basin + chrome mixer + backlit LED mirror
  addBox(g, 2.35, 1.15, 1.65, width * 0.2, 1.95, -depth * 0.35, vanityWoodMat);
  addBox(g, 2.4, 0.14, 1.72, width * 0.2, 2.58, -depth * 0.35, ceramicMat);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.54, 0.42, 18), ceramicMat);
  basin.position.set(width * 0.2, 2.84, -depth * 0.33);
  g.add(basin);
  addBox(g, 0.14, 0.65, 0.14, width * 0.2, 3.0, -depth * 0.42, chromeMat);
  addBox(g, 0.14, 0.12, 0.42, width * 0.2, 3.28, -depth * 0.36, chromeMat);

  // Backlit vanity mirror
  addBox(g, 2.15, 2.65, 0.08, width * 0.2, 4.7, -depth * 0.45, mirrorLedMat, false, false);
  addBox(g, 1.95, 2.45, 0.08, width * 0.2, 4.7, -depth * 0.43, mirrorMat, false, false);

  // Frameless glass shower screen & rain shower arm
  if (depth >= 8.0) {
    addBox(g, 0.08, 6.4, depth * 0.34, 0.0, 3.2, depth * 0.22, showerGlassMat, false, false);
    addBox(g, 0.1, 0.1, 1.2, width * 0.24, 6.8, depth * 0.36, chromeMat);
    const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 16), chromeMat);
    showerHead.position.set(width * 0.24, 6.72, depth * 0.28);
    g.add(showerHead);
  }
  return g;
}

function createCeilingFanGroup(
  textures: ProceduralTextureSet,
  x: number,
  y: number,
  z: number,
): {
  group: THREE.Group;
  rotor: THREE.Group;
} {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#222730',
    normalMap: textures.brushedMetalNormal,
    roughness: 0.28,
    metalness: 0.82,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4a359',
    roughness: 0.24,
    metalness: 0.88,
  });
  const bladeMat = makeWoodFurnitureMat(textures, '#5c4028');

  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.22, 16), bodyMat);
  canopy.position.y = 0.75;
  group.add(canopy);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 10), bodyMat);
  rod.position.y = 0.32;
  group.add(rod);

  const rotor = new THREE.Group();
  group.add(rotor);

  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.36, 20), bodyMat);
  rotor.add(motor);
  const trimRing = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 20), brassMat);
  trimRing.position.y = -0.14;
  rotor.add(trimRing);

  for (let i = 0; i < 3; i++) {
    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.y = (i * Math.PI * 2) / 3;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.16), brassMat);
    arm.position.set(0.68, 0.02, 0);
    bladeHolder.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.04, 0.44), bladeMat);
    blade.position.set(1.55, 0, 0);
    blade.rotation.x = 0.14;
    bladeHolder.add(blade);
    rotor.add(bladeHolder);
  }

  return { group, rotor };
}

function createTVUnitGroup(
  textures: ProceduralTextureSet,
  x: number,
  y: number,
  z: number,
  rotY = 0,
): {
  group: THREE.Group;
  woodMat: THREE.MeshPhysicalMaterial;
  screenMat: THREE.MeshStandardMaterial;
  biasLightMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const woodMat = makeWoodFurnitureMat(textures, '#74482a');
  const battenWoodMat = makeWoodFurnitureMat(textures, '#915c36');
  const acousticBackMat = new THREE.MeshStandardMaterial({
    color: '#1b2028',
    roughness: 0.88,
    metalness: 0.05,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: '#12151a',
    normalMap: textures.brushedMetalNormal,
    roughness: 0.26,
    metalness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.25, metalness: 0.88 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: '#0e1726',
    map: textures.tvScreen,
    emissive: '#ffffff',
    emissiveMap: textures.tvScreen,
    emissiveIntensity: 0.9,
    roughness: 0.1,
    metalness: 0.22,
  });
  const biasLightMat = new THREE.MeshStandardMaterial({
    color: '#fde68a',
    emissive: '#fbbf24',
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  // Beveled floating console + brass drawer pulls + soundbar
  addRBox(group, 6.4, 1.15, 1.38, 0, 1.22, 0, woodMat, 0.06);
  for (const hx of [-2.0, 0, 2.0]) {
    addBox(group, 0.55, 0.06, 0.08, hx, 1.32, 0.71, brassMat, false, false);
  }
  addRBox(group, 3.2, 0.24, 0.34, 0, 1.92, 0.22, bezelMat, 0.04);

  // Dark acoustic felt backing + genuine 3D vertical fluted walnut timber battens + warm LED bias halo
  addBox(group, 5.8, 4.5, 0.08, 0, 3.85, -0.52, acousticBackMat);
  for (let bx = -2.7; bx <= 2.7; bx += 0.27) {
    addBox(group, 0.11, 4.44, 0.09, bx, 3.85, -0.44, battenWoodMat, false, true);
  }
  addBox(group, 5.9, 4.6, 0.05, 0, 3.85, -0.58, biasLightMat, false, false);
  // Slim metallic-bezel TV + 4K screen
  addRBox(group, 4.6, 2.66, 0.12, 0, 4.02, -0.3, bezelMat, 0.02);
  addBox(group, 4.38, 2.46, 0.04, 0, 4.02, -0.22, screenMat, false, false);
  return { group, woodMat, screenMat, biasLightMat };
}

function createSplitACGroup(
  x: number,
  y: number,
  z: number,
  rotY = 0,
): { group: THREE.Group; ledMat: THREE.MeshStandardMaterial; louver: THREE.Mesh } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const casingMat = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });
  const ventMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.25 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#34d399',
    emissive: '#10b981',
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });

  addBox(group, 3.25, 0.96, 0.74, 0, 0, 0, casingMat);
  addBox(group, 2.95, 0.14, 0.12, 0, -0.36, 0.34, ventMat);
  const louver = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.05, 0.22), casingMat);
  louver.position.set(0, -0.38, 0.4);
  group.add(louver);
  addBox(group, 0.18, 0.08, 0.04, 1.2, -0.08, 0.38, ledMat, false, false);
  return { group, ledMat, louver };
}

interface AvatarRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
}

function createHumanResidentAvatar(): AvatarRig {
  const g = new THREE.Group();
  const bodyPivot = new THREE.Group();
  g.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#d4a27a', roughness: 0.65, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.75, metalness: 0.02 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: '#3b526b', roughness: 0.72, metalness: 0.05 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.82, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1f1b18', roughness: 0.9, metalness: 0.0 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#2b241f', roughness: 0.52, metalness: 0.08 });

  // Articulated legs pivoted at hip (y = 2.65) so resident can stand, sit on chairs, or lie on beds
  const makeLeg = (lx: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 2.65, 0);
    addBox(legPivot, 0.44, 2.45, 0.46, 0, -1.17, 0, trouserMat);
    addBox(legPivot, 0.42, 0.26, 0.82, 0, -2.52, 0.08, shoeMat);
    bodyPivot.add(legPivot);
    return legPivot;
  };
  const leftLegPivot = makeLeg(-0.3);
  const rightLegPivot = makeLeg(0.3);

  addBox(bodyPivot, 1.18, 1.85, 0.62, 0, 3.6, 0, jacketMat);
  addBox(bodyPivot, 0.48, 1.75, 0.65, 0, 3.62, 0.02, shirtMat);
  addBox(bodyPivot, 0.32, 1.65, 0.34, -0.78, 3.52, 0.04, jacketMat);
  addBox(bodyPivot, 0.32, 1.65, 0.34, 0.78, 3.52, 0.04, jacketMat);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.28, 12), skinMat);
  neck.position.set(0, 4.66, 0);
  bodyPivot.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), skinMat);
  head.position.set(0, 5.15, 0);
  head.scale.set(0.92, 1.05, 0.96);
  head.castShadow = true;
  bodyPivot.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.435, 14, 12), hairMat);
  hair.position.set(0, 5.26, -0.05);
  hair.scale.set(0.94, 0.88, 0.98);
  bodyPivot.add(hair);

  return { group: g, bodyPivot, leftLegPivot, rightLegPivot };
}



function createDimensionLine(
  parent: THREE.Group,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  label: string,
  colorHex = '#38bdf8',
  textOffset = new THREE.Vector3(0, 0.5, 0),
) {
  const mat = new THREE.LineBasicMaterial({ color: colorHex });
  const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
  parent.add(new THREE.Line(geo, mat));

  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 72;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(8, 8, 304, 56);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 304, 56);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 160, 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spriteMat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.position.copy(p1).add(p2).multiplyScalar(0.5).add(textOffset);
  sprite.scale.set(6.4, 1.45, 1);
  sprite.renderOrder = 20;
  parent.add(sprite);
}

/**
 * Procedural Atmospheric Sky Dome Shader (Rayleigh gradient + solar corona + horizon mist)
 */
function createSkyDome(): {
  mesh: THREE.Mesh;
  uniforms: {
    uZenithColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uOvercast: { value: number };
    uNightFactor: { value: number };
    uMistDensity: { value: number };
  };
} {
  const uniforms = {
    uZenithColor: { value: new THREE.Color('#2a629d') },
    uHorizonColor: { value: new THREE.Color('#d9bfa5') },
    uSunColor: { value: new THREE.Color('#ffdf9e') },
    uSunDir: { value: new THREE.Vector3(0.5, 0.5, 0.5).normalize() },
    uOvercast: { value: 0.05 },
    uNightFactor: { value: 0.0 },
    uMistDensity: { value: 0.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uOvercast;
      uniform float uNightFactor;
      uniform float uMistDensity;
      varying vec3 vWorldDir;

      void main() {
        float dirLen = length(vWorldDir);
        vec3 dir = dirLen > 1e-5 ? (vWorldDir / dirLen) : vec3(0.0, 1.0, 0.0);
        float h = clamp(dir.y, -0.15, 1.0);
        float grad = pow(max(clamp(h, 0.0, 1.0), 1e-4), 0.52);
        vec3 sky = mix(uHorizonColor, uZenithColor, grad);

        // Solar glow & crisp solar disc attenuated by overcast/night
        float sunLen = length(uSunDir);
        vec3 sunDirN = sunLen > 1e-5 ? (uSunDir / sunLen) : vec3(0.0, 1.0, 0.0);
        float sunCos = max(dot(dir, sunDirN), 0.0);
        float halo = pow(max(sunCos, 1e-4), 10.0) * 0.42 * (1.0 - uOvercast * 0.8) * (1.0 - uNightFactor * 0.75);
        float disc = smoothstep(0.9982, 0.9994, sunCos) * 1.15 * (1.0 - uOvercast * 0.92) * (1.0 - uNightFactor * 0.85);
        sky += uSunColor * (halo + disc);

        // Horizon mist veil
        float horizonBand = exp(-abs(h) * mix(9.0, 3.2, uMistDensity));
        sky = mix(sky, uHorizonColor, horizonBand * (0.28 + uMistDensity * 0.65));

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(275, 28, 18), mat);
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

export function buildHouseScene(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): HouseSceneHandles {
  const geoCache = new GeoCache();
  activeGeoCache = geoCache;
  const root = new THREE.Group();
  const mats = createMaterials(textures, isSoftwareGl);
  const { bLeft, bRight, bRear, bFront, colX, colZ, levels } = GRID_COORDS;
  const wall9 = 0.75;
  const wall45 = 0.375;
  const doors: InteractiveDoorRef[] = [];
  const interactiveTargets: THREE.Mesh[] = [];

  // =========================================================================
  // 0. SKY DOME, VOLUMETRIC CLOUDS & 3D RAIN SYSTEM
  // =========================================================================
  const skyDome = createSkyDome();
  root.add(skyDome.mesh);

  const cloudGroup = new THREE.Group();
  root.add(cloudGroup);
  const cloudMat = new THREE.MeshBasicMaterial({
    map: textures.cloudSoft,
    color: '#ffffff',
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cloudData: Array<{ mesh: THREE.Mesh; baseX: number; speedMult: number; y: number; z: number }> = [];
  const cloudGeo = new THREE.PlaneGeometry(52, 28);
  for (let i = 0; i < 18; i++) {
    const cm = new THREE.Mesh(cloudGeo, cloudMat);
    const angle = (i / 18) * Math.PI * 2;
    const rad = 55 + (i % 3) * 42;
    const cx = Math.cos(angle) * rad;
    const cz = Math.sin(angle) * rad;
    const cy = 68 + (i % 4) * 7.5;
    cm.position.set(cx, cy, cz);
    cm.rotation.x = Math.PI / 2;
    const sc = 0.85 + (i % 5) * 0.22;
    cm.scale.set(sc, sc * 0.8, 1);
    cloudGroup.add(cm);
    cloudData.push({ mesh: cm, baseX: cx, speedMult: 0.65 + (i % 4) * 0.25, y: cy, z: cz });
  }

  // Single-draw-call pooled 3D Rain Streaks
  const MAX_RAIN_STREAKS = 360;
  const rainPositions = new Float32Array(MAX_RAIN_STREAKS * 6);
  const rainSeeds = new Float32Array(MAX_RAIN_STREAKS * 3);
  for (let i = 0; i < MAX_RAIN_STREAKS; i++) {
    const rx = -38 + Math.random() * 92;
    const ry = Math.random() * 44;
    const rz = -38 + Math.random() * 96;
    rainSeeds[i * 3] = rx;
    rainSeeds[i * 3 + 1] = ry;
    rainSeeds[i * 3 + 2] = rz;

    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.18;
    rainPositions[i * 6 + 4] = ry - 1.85;
    rainPositions[i * 6 + 5] = rz - 0.1;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: '#cbd5e1',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  root.add(rainLines);

  // =========================================================================
  // 1. SITE & PLOT GROUND (51' x 51' PLOT + NEIGHBORHOOD + DISTANT TREE LINE)
  // =========================================================================
  const siteGroup = new THREE.Group();
  root.add(siteGroup);

  const outerGroundMat = new THREE.MeshStandardMaterial({
    color: '#4a6b3e',
    map: textures.grass,
    roughness: 0.94,
    metalness: 0.0,
  });
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(560, 560), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.22;
  outerGround.receiveShadow = true;
  siteGroup.add(outerGround);

  // Soft radial contact shadow under the building
  const contactShadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(72, 72),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    }),
  );
  contactShadowMesh.rotation.x = -Math.PI / 2;
  contactShadowMesh.position.set(6.5, -0.05, 0);
  siteGroup.add(contactShadowMesh);

  // 51' x 51' Plot Lawn
  const lawnMat = new THREE.MeshStandardMaterial({
    color: '#5a7a4a',
    map: textures.grass,
    roughness: 0.92,
    metalness: 0.0,
  });
  const plotBase = new THREE.Mesh(new THREE.BoxGeometry(51, 0.2, 51), lawnMat);
  plotBase.position.set(0, -0.1, 0);
  plotBase.receiveShadow = true;
  siteGroup.add(plotBase);

  // East Front Paver Driveway leading to the Parking Bay
  const paverMat = new THREE.MeshStandardMaterial({
    color: '#888e96',
    map: textures.paver,
    normalMap: textures.paverNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.84,
    metalness: 0.04,
  });
  addBox(siteGroup, 16.5, 0.22, 16.5, 14.75, 0.02, 17.25, paverMat, false, true);

  // Neighborhood Road, Pedestrian Sidewalk, Curbs & Adjacent Residences
  const neighborhoodGroup = new THREE.Group();
  siteGroup.add(neighborhoodGroup);

  const curbMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.85 });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: '#8f96a0',
    map: textures.paver,
    normalMap: textures.paverNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.88,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    color: '#343a44',
    map: textures.asphalt,
    normalMap: textures.asphaltNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.88,
    metalness: 0.05,
  });
  const laneStripeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 });

  // Glossy Rain Puddle Patches on Road & Driveway (fade in with wetness)
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: '#24303f',
    roughness: 0.04,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    envMapIntensity: 2.0,
  });
  const puddleSpecs: Array<[number, number, number, number, number]> = [
    [-12, 0.03, 36.5, 9.5, 5.2],
    [18, 0.03, 45.2, 11.0, 4.8],
    [34, 0.03, 35.8, 8.2, 4.4],
    [14.8, 0.145, 22.0, 6.2, 4.2],
  ];
  for (const [px, py, pz, pw, pd] of puddleSpecs) {
    const pMesh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 18), puddleMat);
    pMesh.rotation.x = -Math.PI / 2;
    pMesh.scale.set(pw, pd, 1);
    pMesh.position.set(px, py, pz);
    neighborhoodGroup.add(pMesh);
  }

  // Pedestrian Sidewalk & Curb along East Front
  addBox(neighborhoodGroup, 260, 0.16, 4.6, 0, -0.06, 27.8, sidewalkMat, false, true);
  addBox(neighborhoodGroup, 260, 0.22, 0.55, 0, -0.03, 30.25, curbMat, false, true);
  // 22'-0" Wide Residential Asphalt Avenue
  addBox(neighborhoodGroup, 260, 0.14, 22, 0, -0.13, 41.5, roadMat, false, true);
  addBox(neighborhoodGroup, 260, 0.22, 0.55, 0, -0.03, 52.6, curbMat, false, true);
  for (let lx = -110; lx <= 110; lx += 14) {
    addBox(neighborhoodGroup, 7.5, 0.04, 0.35, lx, -0.04, 41.5, laneStripeMat, false, false);
  }

  // Streetlamp Poles with Sunset/Monsoon/Twilight-reactive LEDs
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.36, metalness: 0.8 });
  const streetLampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 0.2,
    roughness: 0.2,
  });
  for (const slx of [-48, -14, 28, 68]) {
    const poleGroup = new THREE.Group();
    poleGroup.position.set(slx, 0, 29.4);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.4, 12), lampPoleMat);
    base.position.y = 0.7;
    base.castShadow = true;
    poleGroup.add(base);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 15.5, 12), lampPoleMat);
    mast.position.y = 8.4;
    mast.castShadow = true;
    poleGroup.add(mast);
    addBox(poleGroup, 0.24, 0.22, 3.6, 0, 15.8, 1.6, lampPoleMat);
    addBox(poleGroup, 0.7, 0.2, 1.4, 0, 15.65, 3.2, streetLampGlowMat, false, false);
    neighborhoodGroup.add(poleGroup);
  }

  // Adjacent Neighbor Houses
  neighborhoodGroup.add(createDetailedNeighborHouse(textures, geoCache, -56, 0, '#dfd8cc', '#5b6673', false));
  neighborhoodGroup.add(createDetailedNeighborHouse(textures, geoCache, 56, 0, '#e2e5e8', '#687467', false));
  neighborhoodGroup.add(createDetailedNeighborHouse(textures, geoCache, -36, 80, '#dcd5ca', '#4f5d6b', true));
  neighborhoodGroup.add(createDetailedNeighborHouse(textures, geoCache, 26, 80, '#e5e0d8', '#6e655c', true));

  // Street, Setback & Tropical Palm Trees (tracked for realistic wind sway)
  const treeHandles: TreeHandle[] = [];
  const placeTree = (parent: THREE.Group, tx: number, tz: number, sc: number, ph: number) => {
    const th = createDetailedTreeGroup(textures, geoCache, tx, tz, sc, ph);
    parent.add(th.group);
    treeHandles.push(th);
  };
  const placePalm = (parent: THREE.Group, tx: number, tz: number, h: number, ph: number) => {
    const phandle = createPalmTreeGroup(textures, geoCache, tx, tz, h, ph);
    parent.add(phandle.group);
    treeHandles.push(phandle);
  };
  placePalm(neighborhoodGroup, -31.5, 22.8, 17.5, 0.4);
  placePalm(neighborhoodGroup, 31.5, 22.8, 16.5, 1.5);
  placePalm(neighborhoodGroup, -37.0, 24.5, 13.5, 2.2);
  placeTree(neighborhoodGroup, -78, 18.0, 1.3, 2.5);
  placeTree(neighborhoodGroup, 78, 14.0, 1.25, 3.1);
  placeTree(neighborhoodGroup, -62, 56.0, 1.2, 4.0);
  placeTree(neighborhoodGroup, -4, 56.5, 1.1, 4.8);
  placeTree(neighborhoodGroup, 54, 56.0, 1.3, 5.5);

  // Distant Horizon Grove Ring (InstancedMesh — single draw call for lush horizon perimeter)
  const groveCount = 32;
  const groveGeo = new THREE.DodecahedronGeometry(4.2, 1);
  const groveMat = new THREE.MeshStandardMaterial({ color: '#375835', roughness: 0.88, metalness: 0.0 });
  const groveInst = new THREE.InstancedMesh(groveGeo, groveMat, groveCount);
  const _dummy = new THREE.Object3D();
  const _groveCol = new THREE.Color();
  for (let i = 0; i < groveCount; i++) {
    const ang = (i / groveCount) * Math.PI * 2;
    const rad = 112 + (i % 3) * 18;
    _dummy.position.set(Math.cos(ang) * rad, 3.2 + (i % 2) * 1.4, Math.sin(ang) * rad);
    const sc = 0.85 + (i % 4) * 0.25;
    _dummy.scale.set(sc * 1.15, sc * 1.35, sc * 1.15);
    _dummy.rotation.y = ang;
    _dummy.updateMatrix();
    groveInst.setMatrixAt(i, _dummy.matrix);
    _groveCol.setHSL(0.31 + (i % 3) * 0.015, 0.28, 0.24 + (i % 4) * 0.03);
    groveInst.setColorAt(i, _groveCol);
  }
  groveInst.instanceMatrix.needsUpdate = true;
  if (groveInst.instanceColor) groveInst.instanceColor.needsUpdate = true;
  groveInst.computeBoundingSphere();
  neighborhoodGroup.add(groveInst);

  // Architectural Blueprint Overlay Mat
  const blueprintMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(51, 51),
    new THREE.MeshBasicMaterial({
      map: textures.blueprintMat,
      transparent: true,
      opacity: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  blueprintMesh.rotation.x = -Math.PI / 2;
  blueprintMesh.position.set(0, 0.08, 0);
  blueprintMesh.visible = false;
  siteGroup.add(blueprintMesh);

  // Landscaped Trees & Tropical Palms in the 15'-6" South garden setback + Stepping stone pathway
  placePalm(siteGroup, -21.5, 19.5, 14.5, 0.9);
  placeTree(siteGroup, -18.5, 10.5, 1.0, 0.8);
  placeTree(siteGroup, -19.5, -3.5, 1.2, 2.1);
  placeTree(siteGroup, -17.8, -16.5, 0.95, 3.7);
  placePalm(siteGroup, 24.1, 22.8, 15.0, 2.8);
  for (let pz = 20.5; pz >= -15.5; pz -= 3.6) {
    addBox(siteGroup, 2.5, 0.14, 1.9, -13.6, 0.05, pz, paverMat, false, true);
  }
  const gardenBollardGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  for (const bz of [16.5, 2.0, -12.5]) {
    addBox(siteGroup, 0.34, 1.8, 0.34, -15.4, 0.9, bz, lampPoleMat);
    addBox(siteGroup, 0.38, 0.3, 0.38, -15.4, 1.88, bz, gardenBollardGlowMat, false, false);
  }

  // =========================================================================
  // 2. STAGE GROUPS (1 THROUGH 7)
  // =========================================================================
  const s1Excavation = new THREE.Group();
  const s2Footings = new THREE.Group();
  const s3Plinth = new THREE.Group();
  const s4GroundStructure = new THREE.Group();
  const s4GroundFurniture = new THREE.Group();
  const s5GFSlab = new THREE.Group();
  const s6FirstFloorStructure = new THREE.Group();
  const s6FirstFloorFurniture = new THREE.Group();
  const s6TerraceRoof = new THREE.Group();
  const s7ElevationAccents = new THREE.Group();

  root.add(
    s1Excavation,
    s2Footings,
    s3Plinth,
    s4GroundStructure,
    s4GroundFurniture,
    s5GFSlab,
    s6FirstFloorStructure,
    s6FirstFloorFurniture,
    s6TerraceRoof,
    s7ElevationAccents,
  );

  const columnNodes: Array<{
    id: string;
    x: number;
    z: number;
    colW: number;
    colD: number;
    footW: number;
    footD: number;
    footH: number;
    isC2: boolean;
  }> = [];

  const xKeys: Array<['A' | 'B' | 'C', number]> = [
    ['A', colX.A],
    ['B', colX.B],
    ['C', colX.C],
  ];
  const zKeys: Array<['1' | '2' | '3' | '4', number, boolean]> = [
    ['1', colZ.G1, false],
    ['2', colZ.G2, true],
    ['3', colZ.G3, true],
    ['4', colZ.G4, false],
  ];

  for (const [xk, xv] of xKeys) {
    for (const [zk, zv, isC2] of zKeys) {
      columnNodes.push({
        id: `${xk}${zk}`,
        x: xv,
        z: zv,
        colW: isC2 ? 0.75 : 1.25,
        colD: isC2 ? 1.5 : 0.75,
        footW: isC2 ? 5.0 : 4.5,
        footD: isC2 ? 5.5 : 4.5,
        footH: isC2 ? 1.5 : 1.333,
        isC2,
      });
    }
  }

  // --- STAGE 1: EXCAVATION PITS, SAND FILL & PCC ---
  const sandMat = new THREE.MeshStandardMaterial({ color: '#c2a77d', roughness: 0.96, metalness: 0.0 });
  const pccMat = new THREE.MeshStandardMaterial({
    color: '#8d949b',
    map: textures.concrete,
    normalMap: textures.concreteNormal,
    roughness: 0.9,
    metalness: 0.02,
  });
  const pitWallMat = new THREE.MeshStandardMaterial({ color: '#4d3b2c', roughness: 0.95, metalness: 0.0 });

  for (const col of columnNodes) {
    addBox(s1Excavation, col.footW + 0.6, 0.16, col.footD + 0.6, col.x, -5.42, col.z, pitWallMat, false, true);
    addBox(s1Excavation, col.footW + 0.4, 0.42, col.footD + 0.4, col.x, -5.15, col.z, sandMat, false, true);
    addBox(s1Excavation, col.footW + 0.25, 0.34, col.footD + 0.25, col.x, -4.77, col.z, pccMat, true, true);
  }

  // --- STAGE 2: RCC FOOTINGS, REBAR CAGES & COLUMN PEDESTALS ---
  for (const col of columnNodes) {
    addBox(
      s2Footings,
      col.footW,
      col.footH,
      col.footD,
      col.x,
      -4.6 + col.footH * 0.5,
      col.z,
      mats.concrete,
    );
    for (let r = -1.5; r <= 1.5; r += 1.0) {
      addBox(s2Footings, col.footW - 0.3, 0.06, 0.06, col.x, -4.55, col.z + r, mats.steelRebar, false, false);
      addBox(s2Footings, 0.06, 0.06, col.footD - 0.3, col.x + r, -4.55, col.z, mats.steelRebar, false, false);
    }
    const pedBottom = -4.6 + col.footH;
    const pedTop = 3.0;
    const pedH = pedTop - pedBottom;
    addBox(s2Footings, col.colW, pedH, col.colD, col.x, pedBottom + pedH * 0.5, col.z, mats.concrete);
    const rx = col.colW * 0.35;
    const rz = col.colD * 0.35;
    const rodCorners: [number, number][] = [
      [-rx, -rz],
      [rx, -rz],
      [-rx, rz],
      [rx, rz],
    ];
    for (const [dx, dz] of rodCorners) {
      addBox(s2Footings, 0.07, 2.2, 0.07, col.x + dx, 4.1, col.z + dz, mats.steelRebar, false, false);
    }
  }

  // --- STAGE 3: PLINTH BEAMS & BASEMENT SLAB (inset 0.2ft from outer masonry to eliminate Z-fighting) ---
  const pbH = 1.25;
  const pbY = levels.gfFfl - pbH * 0.5;
  for (const gz of [colZ.G1, colZ.G2, colZ.G3, colZ.G4]) {
    addBox(s3Plinth, colX.C - colX.A - 0.24, pbH, 0.56, (colX.A + colX.C) * 0.5, pbY, gz, mats.plinthBeamMat);
  }
  for (const gx of [colX.A, colX.B, colX.C]) {
    addBox(s3Plinth, 0.56, pbH, colZ.G1 - colZ.G4 - 0.24, gx, pbY, (colZ.G1 + colZ.G4) * 0.5, mats.plinthBeamMat);
  }
  const basementFillMat = new THREE.MeshStandardMaterial({ color: '#7a7267', roughness: 0.92, metalness: 0.0 });
  addBox(s3Plinth, 32.8, 2.65, 30.8, 6.5, 1.325, -6.1, basementFillMat, true, true);
  addBox(s3Plinth, 17.5, 2.65, 11.2, -1.25, 1.325, 14.9, basementFillMat, true, true);
  addBox(s3Plinth, 32.8, 0.35, 30.8, 6.5, 2.825, -6.1, mats.floorTile, false, true);
  addBox(s3Plinth, 17.5, 0.35, 11.2, -1.25, 2.825, 14.9, mats.floorTile, false, true);
  for (let s = 0; s < 4; s++) {
    addBox(s3Plinth, 4.4, 0.65, 1.1, 10.2, 0.35 + s * 0.65, 11.8 - s * 0.9, mats.concrete);
    addBox(s3Plinth, 4.44, 0.08, 0.16, 10.2, 0.69 + s * 0.65, 12.28 - s * 0.9, mats.stonePlinth, false, false);
  }
  // Split-face natural stone plinth cladding belt around exposed basement faces
  addBox(s3Plinth, 32.9, 2.75, 0.12, 6.5, 1.375, -21.55, mats.stonePlinth, false, true);
  addBox(s3Plinth, 0.12, 2.75, 42.1, -9.96, 1.375, -0.5, mats.stonePlinth, false, true);
  addBox(s3Plinth, 0.12, 2.75, 30.9, 22.96, 1.375, -6.1, mats.stonePlinth, false, true);
  addBox(s3Plinth, 17.6, 2.75, 0.12, -1.25, 1.375, 20.56, mats.stonePlinth, false, true);
  addBox(s3Plinth, 10.4, 2.75, 0.12, 17.7, 1.375, 9.36, mats.stonePlinth, false, true);

  // --- STAGE 4: GROUND FLOOR COLUMNS, MASONRY WALLS & STAIRCASE ---
  const gfWallH = levels.gfRoofTop - levels.gfFfl;

  for (const col of columnNodes) {
    addBox(s4GroundStructure, col.colW, gfWallH, col.colD, col.x, levels.gfFfl + gfWallH * 0.5, col.z, mats.concrete);
  }

  buildWallWithOpenings(
    s4GroundStructure,
    'X',
    bLeft,
    bRight,
    colZ.G4,
    wall9,
    levels.gfFfl,
    gfWallH,
    mats.extMain,
    mats,
    [
      { start: 6.5, end: 11.5, sill: 3.0, head: 7.0, kind: 'window', sunshade: true },
      { start: 21.8, end: 23.8, sill: 5.0, head: 7.0, kind: 'vent', sunshade: true },
      { start: 28.0, end: 30.0, sill: 5.0, head: 7.0, kind: 'vent', sunshade: true },
    ],
    -1,
  );

  buildWallWithOpenings(
    s4GroundStructure,
    'Z',
    bRear,
    bFront,
    colX.A,
    wall9,
    levels.gfFfl,
    gfWallH,
    mats.extMain,
    mats,
    [
      { start: 4.0, end: 8.5, sill: 3.0, head: 7.0, kind: 'window', sunshade: true },
      { start: 15.5, end: 19.0, sill: 3.5, head: 7.5, kind: 'window', sunshade: true },
      { start: 24.5, end: 28.0, sill: 3.5, head: 7.5, kind: 'window', sunshade: true },
      { start: 33.5, end: 37.5, sill: 3.2, head: 7.0, kind: 'window', sunshade: true },
    ],
    -1,
  );

  buildWallWithOpenings(
    s4GroundStructure,
    'Z',
    bRear,
    colZ.G2 + 0.375,
    colX.C,
    wall9,
    levels.gfFfl,
    gfWallH,
    mats.extMain,
    mats,
    [{ start: 18.0, end: 24.5, sill: 2.8, head: 7.0, kind: 'window', sunshade: true }],
    1,
  );

  buildWallWithOpenings(
    s4GroundStructure,
    'X',
    bLeft,
    colX.B + 0.375,
    colZ.G1,
    wall9,
    levels.gfFfl,
    gfWallH,
    mats.sageAccent,
    mats,
    [{ start: 5.5, end: 11.2, sill: 4.5, head: 8.6, kind: 'window', sunshade: false }],
    1,
  );
  addBox(s4GroundStructure, 3.6, 5.2, 0.25, -8.2, levels.gfFfl + 6.8, colZ.G1 + 0.42, mats.extAccent);
  // Crisp horizontal slate architectural reveals on left GF front wall
  for (const ry of [3.2, 4.4, 5.6, 6.8]) {
    addBox(s4GroundStructure, 3.2, 0.14, 0.12, -8.2, levels.gfFfl + ry, colZ.G1 + 0.56, mats.windowFrame, false, false);
  }
  addBox(s4GroundStructure, 0.22, 9.6, 0.24, 2.2, levels.gfFfl + 4.8, colZ.G1 + 0.44, mats.extMain);
  addBox(s4GroundStructure, 0.22, 9.6, 0.24, 2.65, levels.gfFfl + 4.8, colZ.G1 + 0.44, mats.extMain);

  buildWallWithOpenings(s4GroundStructure, 'Z', colZ.G2, bFront, colX.B, wall9, levels.gfFfl, gfWallH, mats.extMain, mats, []);

  buildWallWithOpenings(
    s4GroundStructure,
    'X',
    -9.25,
    22.25,
    colZ.G2,
    wall9,
    levels.gfFfl,
    gfWallH,
    mats.extAccent,
    mats,
    [
      { start: 10.5, end: 14.5, sill: 0, head: 7.5, kind: 'arch' },
      { start: 17.5, end: 21.5, sill: 0, head: 7.5, kind: 'door', label: 'Main Entrance Door' },
      { start: 23.5, end: 29.0, sill: 3.0, head: 7.0, kind: 'window', sunshade: true },
    ],
    1,
    doors,
    interactiveTargets,
  );

  buildWallWithOpenings(
    s4GroundStructure,
    'X',
    -9.25,
    22.25,
    colZ.G3,
    wall45,
    levels.gfFfl,
    gfWallH,
    mats.interiorWall,
    mats,
    [
      { start: 0.5, end: 3.5, sill: 0, head: 7.0, kind: 'door', label: 'Master Bed 1 Door' },
      { start: 19.3, end: 21.8, sill: 0, head: 7.0, kind: 'door', label: 'Toilet 1 Door' },
      { start: 28.0, end: 30.5, sill: 0, head: 7.0, kind: 'door', label: 'Toilet 2 Door' },
    ],
    1,
    doors,
    interactiveTargets,
  );

  buildWallWithOpenings(s4GroundStructure, 'Z', -20.75, -8.75, 9.6875, wall45, levels.gfFfl, gfWallH, mats.interiorWall, mats, []);
  buildWallWithOpenings(s4GroundStructure, 'Z', -20.75, -8.75, 16.0625, wall45, levels.gfFfl, gfWallH, mats.interiorWall, mats, []);

  const stairGroup = new THREE.Group();
  const stairX = -7.3;
  for (let i = 0; i < 8; i++) {
    addBox(stairGroup, 3.6, 0.65, 0.9, stairX, levels.gfFfl + 0.325 + i * 0.65, 5.2 - i * 0.85, mats.concrete);
    addBox(stairGroup, 3.64, 0.07, 0.94, stairX, levels.gfFfl + 0.68 + i * 0.65, 5.2 - i * 0.85, mats.floorTile, false, true);
  }
  addBox(stairGroup, 3.8, 0.5, 3.4, stairX, 8.2, -3.2, mats.concrete);
  for (let i = 0; i < 8; i++) {
    addBox(stairGroup, 3.6, 0.65, 0.9, stairX, 8.5 + i * 0.625, -1.0 + i * 0.85, mats.concrete);
    addBox(stairGroup, 3.64, 0.07, 0.94, stairX, 8.85 + i * 0.625, -1.0 + i * 0.85, mats.floorTile, false, true);
  }
  addStaircaseHandrail(stairGroup, geoCache, levels.gfFfl, stairX, mats.claddingWood, mats.steelRebar);
  s4GroundStructure.add(stairGroup);

  // --- GROUND FLOOR FURNITURE, PBR MATERIALS & ELECTRICAL FIXTURES ---
  const roomBindings = new Map<
    string,
    {
      floorZoneMat: THREE.MeshPhysicalMaterial;
      accentWallMat: THREE.MeshStandardMaterial;
      woodMats: THREE.MeshPhysicalMaterial[];
      fabricMats: THREE.MeshPhysicalMaterial[];
      rugMats: THREE.MeshPhysicalMaterial[];
      lightBulbs: THREE.MeshStandardMaterial[];
      fanRotors: THREE.Group[];
      tvScreens: THREE.MeshStandardMaterial[];
      acLeds: THREE.MeshStandardMaterial[];
      acLouvers: THREE.Mesh[];
      lightCenter: [number, number, number];
    }
  >();

  const ensureRoomBinding = (room: (typeof ROOM_SPECS)[number]) => {
    const existing = roomBindings.get(room.id);
    if (existing) return existing;
    const look0 = room.interiorLooks[0];
    const isBathOrPark = room.id === 'gf-toilets' || room.id === 'gf-parking';
    const floorZoneMat = new THREE.MeshPhysicalMaterial({
      color: look0.floorHex,
      map: room.id === 'gf-parking' ? textures.paver : textures.floorTile,
      normalMap: room.id === 'gf-parking' ? textures.paverNormal : textures.floorTileNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: room.id === 'gf-parking' ? null : textures.floorTileRoughness,
      roughness: isBathOrPark ? 0.68 : 0.36,
      metalness: 0.04,
      clearcoat: isBathOrPark || isSoftwareGl ? 0.1 : 0.45,
      clearcoatRoughness: 0.16,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const accentWallMat = new THREE.MeshStandardMaterial({
      color: look0.accentWallHex,
      map: textures.stucco,
      normalMap: textures.stuccoNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.78,
      metalness: 0.04,
    });
    const binding = {
      floorZoneMat,
      accentWallMat,
      woodMats: [] as THREE.MeshPhysicalMaterial[],
      fabricMats: [] as THREE.MeshPhysicalMaterial[],
      rugMats: [] as THREE.MeshPhysicalMaterial[],
      lightBulbs: [] as THREE.MeshStandardMaterial[],
      fanRotors: [] as THREE.Group[],
      tvScreens: [] as THREE.MeshStandardMaterial[],
      acLeds: [] as THREE.MeshStandardMaterial[],
      acLouvers: [] as THREE.Mesh[],
      lightCenter: [room.floorZoneRect.x, room.floorZoneRect.yFloor + 6.2, room.floorZoneRect.z] as [
        number,
        number,
        number,
      ],
    };
    roomBindings.set(room.id, binding);

    const targetParent = room.floor === 'Ground Floor' ? s4GroundFurniture : s6FirstFloorFurniture;
    const r = room.floorZoneRect;
    addBox(targetParent, r.w, 0.04, r.d, r.x, r.yFloor, r.z, floorZoneMat, false, true);
    return binding;
  };

  for (const room of ROOM_SPECS) {
    ensureRoomBinding(room);
  }

  const addWallSconce = (
    parent: THREE.Group,
    roomId: string,
    x: number,
    y: number,
    z: number,
    w = 1.4,
    h = 0.28,
    d = 0.24,
  ) => {
    const rb = roomBindings.get(roomId)!;
    const housingMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      normalMap: textures.brushedMetalNormal,
      roughness: 0.3,
      metalness: 0.72,
    });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fbbf24',
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    addBox(parent, w + 0.14, h + 0.08, d, x, y, z, housingMat, false, false);
    const bulbMesh = addBox(parent, w, h, d + 0.06, x, y - 0.04, z, bulbMat, false, false);
    tagInteractive(bulbMesh, interactiveTargets, {
      interactiveType: 'appliance',
      roomId,
      applianceId: 'light',
      interactiveLabel: 'Toggle Room Light',
    });
    rb.lightBulbs.push(bulbMat);
  };

  // --- GF HALL, DINING & POOJA ---
  const gfHallBind = roomBindings.get('gf-hall')!;
  addBox(s4GroundFurniture, 10.5, 8.2, 0.22, 13.5, levels.gfFfl + 4.1, -8.25, gfHallBind.accentWallMat);
  // Composite Pooja Mandir with stepped teak plinth, shrine backplate & brass diya bell trim
  const poojaWoodMat = makeWoodFurnitureMat(textures, '#7d4b2a');
  const poojaBrassMat = new THREE.MeshStandardMaterial({ color: '#e5b85b', roughness: 0.22, metalness: 0.9 });
  addBox(s4GroundFurniture, 4.0, 1.35, 1.55, 4.0, levels.gfFfl + 0.68, -7.75, poojaWoodMat);
  addBox(s4GroundFurniture, 3.8, 5.4, 1.2, 4.0, levels.gfFfl + 4.0, -7.9, poojaWoodMat);
  addBox(s4GroundFurniture, 2.2, 2.8, 0.12, 4.0, levels.gfFfl + 4.1, -7.25, mats.shrineMat, false, false);
  addBox(s4GroundFurniture, 3.9, 0.22, 1.45, 4.0, levels.gfFfl + 6.75, -7.8, poojaBrassMat);
  gfHallBind.woodMats.push(poojaWoodMat);

  const dining = createDiningSetGroup(textures, -1.2, levels.gfFfl, -1.0);
  s4GroundFurniture.add(dining.group);
  gfHallBind.woodMats.push(dining.woodMat);
  gfHallBind.fabricMats.push(dining.fabricMat);
  for (const cm of dining.chairMeshes) {
    tagInteractive(cm, interactiveTargets, {
      interactiveType: 'pose',
      poseId: 'chair-gf-dining',
      interactiveLabel: 'Sit in Dining Chair',
    });
  }

  const hallSofa = createSofaSetGroup(textures, 13.5, levels.gfFfl, 1.5, 0);
  s4GroundFurniture.add(hallSofa.group);
  gfHallBind.woodMats.push(hallSofa.woodMat);
  gfHallBind.fabricMats.push(hallSofa.fabricMat);
  if (hallSofa.rugMat) gfHallBind.rugMats.push(hallSofa.rugMat);
  tagInteractive(hallSofa.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'chair-gf-hall-sofa',
    interactiveLabel: 'Sit on Living Sofa',
  });

  const hallTV = createTVUnitGroup(textures, 13.5, levels.gfFfl, -7.5, 0);
  s4GroundFurniture.add(hallTV.group);
  gfHallBind.woodMats.push(hallTV.woodMat);
  gfHallBind.tvScreens.push(hallTV.screenMat);
  gfHallBind.lightBulbs.push(hallTV.biasLightMat);
  tagInteractive(hallTV.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'gf-hall',
    applianceId: 'tv',
    interactiveLabel: 'Toggle 55" Smart TV',
  });

  const hallFan1 = createCeilingFanGroup(textures, -1.2, levels.gfFfl + 7.2, -1.0);
  const hallFan2 = createCeilingFanGroup(textures, 13.5, levels.gfFfl + 7.2, 1.0);
  s4GroundFurniture.add(hallFan1.group, hallFan2.group);
  gfHallBind.fanRotors.push(hallFan1.rotor, hallFan2.rotor);
  tagInteractive(hallFan1.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'gf-hall',
    applianceId: 'fan',
    interactiveLabel: 'Toggle Ceiling Fan',
  });
  tagInteractive(hallFan2.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'gf-hall',
    applianceId: 'fan',
    interactiveLabel: 'Toggle Ceiling Fan',
  });

  const hallAC = createSplitACGroup(21.6, levels.gfFfl + 7.8, 1.5, -Math.PI / 2);
  s4GroundFurniture.add(hallAC.group);
  gfHallBind.acLeds.push(hallAC.ledMat);
  gfHallBind.acLouvers.push(hallAC.louver);
  tagInteractive(hallAC.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'gf-hall',
    applianceId: 'ac',
    interactiveLabel: 'Toggle 2.0T Split AC',
  });
  addWallSconce(s4GroundFurniture, 'gf-hall', 4.0, levels.gfFfl + 6.6, -7.3, 1.6, 0.26, 0.28);
  addWallSconce(s4GroundFurniture, 'gf-hall', 13.5, levels.gfFfl + 7.6, -8.0, 4.2, 0.22, 0.28);
  addWallSconce(s4GroundFurniture, 'gf-hall', -1.2, levels.gfFfl + 7.5, -8.1, 2.8, 0.22, 0.28);
  // Architectural interior layering for GF Hall & Dining
  addWindowCurtains(s4GroundFurniture, textures, geoCache, -8.65, levels.gfFfl + 5.5, -3.5, 3.6, 4.0, Math.PI / 2, gfHallBind.fabricMats, mats.steelRebar);
  addWindowCurtains(s4GroundFurniture, textures, geoCache, 17.0, levels.gfFfl + 5.0, 8.35, 5.5, 4.0, Math.PI, gfHallBind.fabricMats, mats.steelRebar);
  addFramedWallArt(s4GroundFurniture, textures.wallArtA, geoCache, -2.5, levels.gfFfl + 5.3, -8.35, 3.6, 2.4, 0, mats.windowFrame);
  addBookshelfUnit(s4GroundFurniture, textures, geoCache, 20.9, levels.gfFfl, -5.2, -Math.PI / 2, poojaWoodMat);
  gfHallBind.woodMats.push(poojaWoodMat);
  addDiningChandelier(s4GroundFurniture, geoCache, -1.2, levels.gfFfl + 8.7, -1.0, gfHallBind.lightBulbs, poojaBrassMat);
  addStandingFloorLamp(s4GroundFurniture, geoCache, 19.8, levels.gfFfl, 3.4, gfHallBind.lightBulbs, poojaBrassMat);
  addIndoorPlant(s4GroundFurniture, textures, geoCache, 7.2, levels.gfFfl, 6.2, 1.05);
  addCeilingDownlightGrid(
    s4GroundFurniture,
    geoCache,
    [
      [-3.5, levels.gfFfl + 9.04, -3.5],
      [1.2, levels.gfFfl + 9.04, 2.5],
      [9.0, levels.gfFfl + 9.04, -3.5],
      [18.0, levels.gfFfl + 9.04, -3.5],
      [9.0, levels.gfFfl + 9.04, 4.5],
      [18.0, levels.gfFfl + 9.04, 4.5],
    ],
    gfHallBind.lightBulbs,
    interactiveTargets,
    'gf-hall',
  );

  // --- GF MODULAR KITCHEN ---
  const gfKitBind = roomBindings.get('gf-kitchen')!;
  const kitCounterMat = new THREE.MeshPhysicalMaterial({
    color: '#202630',
    map: textures.granite,
    roughnessMap: textures.graniteRoughness,
    roughness: 0.22,
    metalness: 0.14,
    clearcoat: isSoftwareGl ? 0.25 : 0.85,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.4,
  });
  const kitCabWoodMat = makeWoodFurnitureMat(textures, '#73492d');
  const kitUppersMat = makeFabricMat(textures, '#dbe2e8'); // matte satin upper shutters
  const stainlessMat = new THREE.MeshStandardMaterial({
    color: '#d4dce6',
    normalMap: textures.brushedMetalNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.22,
    metalness: 0.9,
  });
  gfKitBind.fabricMats.push(kitUppersMat);
  gfKitBind.woodMats.push(kitCabWoodMat);
  // Lower modular base cabinets + L-shaped polished granite slab
  addBox(s4GroundFurniture, 15.6, 2.7, 2.0, -1.4, levels.gfFfl + 1.35, 18.7, kitCabWoodMat);
  addBox(s4GroundFurniture, 15.6, 0.16, 2.1, -1.4, levels.gfFfl + 2.76, 18.7, kitCounterMat);
  addBox(s4GroundFurniture, 2.0, 2.7, 8.2, -8.2, levels.gfFfl + 1.35, 13.8, kitCabWoodMat);
  addBox(s4GroundFurniture, 2.1, 0.16, 8.2, -8.2, levels.gfFfl + 2.76, 13.8, kitCounterMat);
  // Backsplash accent & upper wall cabinets
  addBox(s4GroundFurniture, 14.5, 4.2, 0.2, -1.4, levels.gfFfl + 5.2, 19.65, gfKitBind.accentWallMat);
  addBox(s4GroundFurniture, 5.2, 2.2, 1.2, -6.2, levels.gfFfl + 6.4, 19.0, kitUppersMat);
  addBox(s4GroundFurniture, 4.2, 2.2, 1.2, 2.2, levels.gfFfl + 6.4, 19.0, kitUppersMat);
  // Glass 4-burner hob, SS double sink + curved gooseneck faucet, chimney hood & double-door fridge
  addBox(s4GroundFurniture, 2.6, 0.12, 1.4, -1.5, levels.gfFfl + 2.88, 18.7, mats.windowFrame);
  addBox(s4GroundFurniture, 2.1, 0.14, 1.55, -8.2, levels.gfFfl + 2.86, 14.2, stainlessMat);
  addBox(s4GroundFurniture, 0.12, 0.85, 0.12, -8.9, levels.gfFfl + 3.25, 14.2, stainlessMat);
  addBox(s4GroundFurniture, 0.45, 0.1, 0.12, -8.7, levels.gfFfl + 3.65, 14.2, stainlessMat);
  addBox(s4GroundFurniture, 2.9, 1.2, 1.55, -1.5, levels.gfFfl + 5.9, 18.9, stainlessMat);
  addBox(s4GroundFurniture, 0.9, 2.4, 0.9, -1.5, levels.gfFfl + 7.4, 19.1, stainlessMat);
  addBox(s4GroundFurniture, 2.45, 6.0, 2.25, 5.2, levels.gfFfl + 3.0, 18.2, stainlessMat);
  addBox(s4GroundFurniture, 0.08, 5.8, 0.08, 5.2, levels.gfFfl + 3.0, 17.06, mats.windowFrame, false, false);
  const kitStool = createLoungeChairGroup(textures, 4.8, levels.gfFfl, 12.6, -0.65);
  s4GroundFurniture.add(kitStool.group);
  gfKitBind.woodMats.push(kitStool.woodMat);
  gfKitBind.fabricMats.push(kitStool.fabricMat);
  tagInteractive(kitStool.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'chair-gf-kitchen-bar',
    interactiveLabel: 'Sit in Kitchen Bistro Chair',
  });
  const kitFan = createCeilingFanGroup(textures, -1.2, levels.gfFfl + 7.2, 14.2);
  s4GroundFurniture.add(kitFan.group);
  gfKitBind.fanRotors.push(kitFan.rotor);
  tagInteractive(kitFan.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'gf-kitchen',
    applianceId: 'fan',
    interactiveLabel: 'Toggle Kitchen Fan',
  });
  // Glossy patterned ceramic tile backsplash & counter appliances
  const kitTileMat = new THREE.MeshPhysicalMaterial({
    color: '#f1f5f9',
    map: textures.kitchenTile,
    normalMap: textures.kitchenTileNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.24,
    clearcoat: isSoftwareGl ? 0.2 : 0.75,
  });
  addBox(s4GroundFurniture, 14.5, 2.6, 0.08, -1.4, levels.gfFfl + 4.15, 19.52, kitTileMat, false, true);
  // Microwave & electric kettle on counter
  addBox(s4GroundFurniture, 1.6, 0.95, 1.1, 1.8, levels.gfFfl + 3.32, 18.8, mats.windowFrame);
  addBox(s4GroundFurniture, 0.65, 0.72, 0.65, -5.8, levels.gfFfl + 3.2, 18.6, stainlessMat);
  addIndoorPlant(s4GroundFurniture, textures, geoCache, -8.1, levels.gfFfl + 2.84, 17.6, 0.42);
  addWallSconce(s4GroundFurniture, 'gf-kitchen', -1.4, levels.gfFfl + 5.2, 19.4, 4.5, 0.16, 0.22);
  addCeilingDownlightGrid(
    s4GroundFurniture,
    geoCache,
    [
      [-5.2, levels.gfFfl + 9.04, 14.5],
      [2.8, levels.gfFfl + 9.04, 14.5],
    ],
    gfKitBind.lightBulbs,
    interactiveTargets,
    'gf-kitchen',
  );

  // --- GF MASTER BED 1 (SW) ---
  const gfBed1Bind = roomBindings.get('gf-bed1')!;
  addBox(s4GroundFurniture, 10.0, 7.6, 0.22, 0.2, levels.gfFfl + 4.0, -20.5, gfBed1Bind.accentWallMat);
  const bed1 = createBedGroup(textures, 0.2, levels.gfFfl, -15.5, 0);
  s4GroundFurniture.add(bed1.group);
  gfBed1Bind.woodMats.push(bed1.woodMat);
  gfBed1Bind.fabricMats.push(bed1.fabricMat);
  bed1.lampShadeMats?.forEach((m) => gfBed1Bind.lightBulbs.push(m));
  tagInteractive(bed1.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'bed-gf-1',
    interactiveLabel: 'Lay Down on Master Bed 1',
  });
  const bed1Chair = createLoungeChairGroup(textures, -6.2, levels.gfFfl, -17.8, 0.65);
  s4GroundFurniture.add(bed1Chair.group);
  gfBed1Bind.woodMats.push(bed1Chair.woodMat);
  gfBed1Bind.fabricMats.push(bed1Chair.fabricMat);
  tagInteractive(bed1Chair.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'chair-gf-bed1',
    interactiveLabel: 'Sit in Reading Chair',
  });
  const bed1WardrobeMat = makeWoodFurnitureMat(textures, '#6d4c35');
  addBox(s4GroundFurniture, 2.2, 7.0, 6.5, 8.2, levels.gfFfl + 3.5, -15.0, bed1WardrobeMat);
  addBox(s4GroundFurniture, 0.08, 6.8, 0.06, 7.08, levels.gfFfl + 3.5, -15.0, mats.windowFrame, false, false);
  gfBed1Bind.woodMats.push(bed1WardrobeMat);
  const bed1TV = createTVUnitGroup(textures, 0.2, levels.gfFfl, -9.5, Math.PI);
  s4GroundFurniture.add(bed1TV.group);
  gfBed1Bind.woodMats.push(bed1TV.woodMat);
  gfBed1Bind.tvScreens.push(bed1TV.screenMat);
  gfBed1Bind.lightBulbs.push(bed1TV.biasLightMat);
  tagInteractive(bed1TV.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'gf-bed1',
    applianceId: 'tv',
    interactiveLabel: 'Toggle Bedroom TV',
  });
  const bed1Fan = createCeilingFanGroup(textures, 0.2, levels.gfFfl + 7.2, -15.0);
  s4GroundFurniture.add(bed1Fan.group);
  gfBed1Bind.fanRotors.push(bed1Fan.rotor);
  tagInteractive(bed1Fan.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'gf-bed1',
    applianceId: 'fan',
    interactiveLabel: 'Toggle Ceiling Fan',
  });
  const bed1AC = createSplitACGroup(-8.8, levels.gfFfl + 7.8, -14.5, Math.PI / 2);
  s4GroundFurniture.add(bed1AC.group);
  gfBed1Bind.acLeds.push(bed1AC.ledMat);
  gfBed1Bind.acLouvers.push(bed1AC.louver);
  tagInteractive(bed1AC.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'gf-bed1',
    applianceId: 'ac',
    interactiveLabel: 'Toggle Split AC',
  });
  addWallSconce(s4GroundFurniture, 'gf-bed1', -3.6, levels.gfFfl + 5.2, -20.3, 0.65, 0.9, 0.3);
  addWallSconce(s4GroundFurniture, 'gf-bed1', 4.0, levels.gfFfl + 5.2, -20.3, 0.65, 0.9, 0.3);
  addWindowCurtains(s4GroundFurniture, textures, geoCache, -8.65, levels.gfFfl + 5.0, -14.5, 4.5, 4.0, Math.PI / 2, gfBed1Bind.fabricMats, mats.steelRebar);
  addWindowCurtains(s4GroundFurniture, textures, geoCache, -0.2, levels.gfFfl + 5.0, -20.1, 5.0, 4.0, 0, gfBed1Bind.fabricMats, mats.steelRebar);
  addFramedWallArt(s4GroundFurniture, textures.wallArtB, geoCache, 0.2, levels.gfFfl + 5.4, -20.3, 3.8, 2.2, 0, mats.windowFrame);
  addIndoorPlant(s4GroundFurniture, textures, geoCache, -7.5, levels.gfFfl, -10.6, 0.88);
  addCeilingDownlightGrid(
    s4GroundFurniture,
    geoCache,
    [
      [-4.2, levels.gfFfl + 9.04, -18.0],
      [4.5, levels.gfFfl + 9.04, -18.0],
      [-4.2, levels.gfFfl + 9.04, -11.5],
      [4.5, levels.gfFfl + 9.04, -11.5],
    ],
    gfBed1Bind.lightBulbs,
    interactiveTargets,
    'gf-bed1',
  );
  addACOutdoorUnit(s4GroundStructure, geoCache, -9.95, levels.gfFfl + 2.2, -14.5, -Math.PI / 2, mats.extMain, mats.windowFrame);

  // --- GF TOILETS ---
  const gfBathBind = roomBindings.get('gf-toilets')!;
  addBox(s4GroundFurniture, 11.4, 6.4, 0.16, 16.0, levels.gfFfl + 3.2, -20.6, gfBathBind.accentWallMat);
  s4GroundFurniture.add(createBathroomFixtures(textures, 12.8, levels.gfFfl, -15.0, 5.5, 11.0, gfBathBind.lightBulbs));
  s4GroundFurniture.add(createBathroomFixtures(textures, 19.2, levels.gfFfl, -15.0, 5.5, 11.0, gfBathBind.lightBulbs));
  const geyserMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.22, clearcoat: 0.6 });
  const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2.0, 14), geyserMat);
  g1.position.set(14.5, levels.gfFfl + 6.8, -19.5);
  const g2 = g1.clone();
  g2.position.set(20.8, levels.gfFfl + 6.8, -19.5);
  s4GroundFurniture.add(g1, g2);
  addWallSconce(s4GroundFurniture, 'gf-toilets', 12.8, levels.gfFfl + 5.8, -20.3, 1.8, 0.2, 0.2);
  addWallSconce(s4GroundFurniture, 'gf-toilets', 19.2, levels.gfFfl + 5.8, -20.3, 1.8, 0.2, 0.2);

  // --- GF PARKING BAY ---
  const gfParkBind = roomBindings.get('gf-parking')!;
  const parkedCar = createDetailedCarGroup(geoCache);
  parkedCar.group.position.set(14.8, 0.15, 15.5);
  s4GroundFurniture.add(parkedCar.group);
  addFloorDecalShadow(s4GroundFurniture, textures, 9.0, 14.5, 14.8, 0.135, 15.5, 0.42);
  addBox(s4GroundFurniture, 1.1, 1.8, 0.5, 8.2, 4.4, 15.0, gfParkBind.accentWallMat);
  // Flush portico pier sconce + flush soffit ceiling fixture (replaces floating bar in portico)
  addWallSconce(s4GroundFurniture, 'gf-parking', 7.8, 7.6, 9.48, 2.2, 0.2, 0.2);
  addWallSconce(s4GroundFurniture, 'gf-parking', 14.8, levels.gfRoofTop - 1.24, 14.8, 1.8, 0.14, 0.6);

  // --- STAGE 5: GF ROOF BEAMS, TWO-WAY SLAB & 3 SUNKEN SLABS (inset 0.25ft from outer skin to prevent Z-fighting) ---
  const slabY = levels.gfRoofTop - 0.25;
  for (const gz of [colZ.G1, colZ.G2, colZ.G3, colZ.G4]) {
    addBox(s5GFSlab, colX.C - colX.A - 0.24, 1.15, 0.54, (colX.A + colX.C) * 0.5, levels.gfRoofTop - 0.625, gz, mats.roofBeamMat);
  }
  for (const gx of [colX.A, colX.B, colX.C]) {
    addBox(s5GFSlab, 0.54, 1.15, colZ.G1 - colZ.G4 - 0.24, gx, levels.gfRoofTop - 0.625, (colZ.G1 + colZ.G4) * 0.5, mats.roofBeamMat);
  }
  addBox(s5GFSlab, 15.2, 0.42, 0.9, 14.8, levels.gfRoofTop - 0.25, 3.6, mats.roofBeamMat);

  addBox(s5GFSlab, 19.1, 0.45, 12.1, -0.2, slabY, -15.05, mats.concrete);
  addBox(s5GFSlab, 12.3, 0.45, 12.1, 16.25, slabY - 0.42, -15.05, mats.sunkenSlabMat);
  addBox(s5GFSlab, 27.1, 0.45, 17.5, 9.2, slabY, 0.1, mats.concrete);
  addBox(s5GFSlab, 12.2, 0.45, 11.1, -3.55, slabY, 14.65, mats.concrete);
  addBox(s5GFSlab, 4.4, 0.45, 11.1, 4.9, slabY - 0.42, 14.65, mats.sunkenSlabMat);
  addBox(s5GFSlab, 15.3, 0.5, 11.1, 14.95, slabY, 14.65, mats.concrete);
  // First-floor vitrified floor tile panels cut cleanly around the dog-leg stairwell void (x: -9.75..-4.6, z: -6.5..6.2)
  addBox(s5GFSlab, 27.35, 0.08, 41.5, 9.075, levels.gfRoofTop + 0.04, -0.5, mats.floorTile, false, true);
  addBox(s5GFSlab, 5.15, 0.08, 14.75, -7.175, levels.gfRoofTop + 0.04, -13.875, mats.floorTile, false, true);
  addBox(s5GFSlab, 5.15, 0.08, 14.05, -7.175, levels.gfRoofTop + 0.04, 13.225, mats.floorTile, false, true);

  // --- STAGE 6: FIRST FLOOR STRUCTURE, ROOMS, BALCONY & TERRACE ROOF ---
  const ffWallH = levels.ffRoofTop - levels.gfRoofTop;
  const ffBaseY = levels.gfRoofTop;

  for (const col of columnNodes) {
    addBox(s6FirstFloorStructure, col.colW, ffWallH, col.colD, col.x, ffBaseY + ffWallH * 0.5, col.z, mats.concrete);
  }

  buildWallWithOpenings(
    s6FirstFloorStructure,
    'X',
    bLeft,
    bRight,
    colZ.G4,
    wall9,
    ffBaseY,
    ffWallH,
    mats.extMain,
    mats,
    [
      { start: 6.5, end: 11.5, sill: 3.0, head: 7.0, kind: 'window', sunshade: true },
      { start: 21.8, end: 23.8, sill: 5.0, head: 7.0, kind: 'vent', sunshade: true },
      { start: 28.0, end: 30.0, sill: 5.0, head: 7.0, kind: 'vent', sunshade: true },
    ],
    -1,
  );

  buildWallWithOpenings(
    s6FirstFloorStructure,
    'Z',
    bRear,
    bFront,
    colX.A,
    wall9,
    ffBaseY,
    ffWallH,
    mats.extMain,
    mats,
    [
      { start: 4.0, end: 8.5, sill: 3.0, head: 7.0, kind: 'window', sunshade: true },
      { start: 15.5, end: 19.0, sill: 3.5, head: 7.5, kind: 'window', sunshade: true },
      { start: 24.5, end: 28.0, sill: 3.5, head: 7.5, kind: 'window', sunshade: true },
      { start: 33.5, end: 37.5, sill: 3.0, head: 7.0, kind: 'window', sunshade: true },
    ],
    -1,
  );

  buildWallWithOpenings(
    s6FirstFloorStructure,
    'Z',
    bRear,
    14.4,
    colX.C,
    wall9,
    ffBaseY,
    ffWallH,
    mats.extMain,
    mats,
    [
      { start: 15.0, end: 20.5, sill: 3.0, head: 7.0, kind: 'window', sunshade: true },
      { start: 27.5, end: 32.0, sill: 3.0, head: 7.0, kind: 'window', sunshade: true },
    ],
    1,
  );

  buildWallWithOpenings(
    s6FirstFloorStructure,
    'X',
    bLeft,
    colX.B + 0.375,
    colZ.G1,
    wall9,
    ffBaseY,
    ffWallH,
    mats.extAccent,
    mats,
    [{ start: 4.2, end: 9.6, sill: 3.0, head: 8.6, kind: 'window', sunshade: false }],
    1,
  );
  // Enclose Toilet 3 East wall (prevents bathroom vanity showing onto front balcony) + bridge to Bed 4 balcony wall
  buildWallWithOpenings(
    s6FirstFloorStructure,
    'Z',
    9.0,
    colZ.G1,
    colX.B,
    wall9,
    ffBaseY,
    ffWallH,
    mats.extAccent,
    mats,
    [],
    1,
  );
  buildWallWithOpenings(
    s6FirstFloorStructure,
    'X',
    colX.B,
    10.2,
    14.25,
    wall9,
    ffBaseY,
    ffWallH,
    mats.extAccent,
    mats,
    [],
    1,
  );

  buildWallWithOpenings(
    s6FirstFloorStructure,
    'X',
    -9.25,
    22.25,
    colZ.G3,
    wall45,
    ffBaseY,
    ffWallH,
    mats.interiorWall,
    mats,
    [
      { start: 0.5, end: 3.5, sill: 0, head: 7.0, kind: 'door', label: 'Master Bed 2 Door' },
      { start: 19.3, end: 21.8, sill: 0, head: 7.0, kind: 'door', label: 'FF Toilet 1 Door' },
      { start: 28.0, end: 30.5, sill: 0, head: 7.0, kind: 'door', label: 'FF Toilet 2 Door' },
    ],
    1,
    doors,
    interactiveTargets,
  );
  buildWallWithOpenings(s6FirstFloorStructure, 'Z', -20.75, -8.75, 9.6875, wall45, ffBaseY, ffWallH, mats.interiorWall, mats, []);
  buildWallWithOpenings(s6FirstFloorStructure, 'Z', -20.75, -8.75, 16.0625, wall45, ffBaseY, ffWallH, mats.interiorWall, mats, []);

  buildWallWithOpenings(
    s6FirstFloorStructure,
    'Z',
    -8.75,
    14.4,
    9.8125,
    wall45,
    ffBaseY,
    ffWallH,
    mats.interiorWall,
    mats,
    [
      { start: 0.8, end: 3.8, sill: 0, head: 7.0, kind: 'door', label: 'East Bed 3 Door' },
      { start: 13.0, end: 16.0, sill: 0, head: 7.0, kind: 'door', label: 'Front Bed 4 Door' },
    ],
    1,
    doors,
    interactiveTargets,
  );
  buildWallWithOpenings(s6FirstFloorStructure, 'X', 10.0, 22.25, 3.625, wall45, ffBaseY, ffWallH, mats.interiorWall, mats, []);
  buildWallWithOpenings(
    s6FirstFloorStructure,
    'X',
    10.0,
    22.6,
    14.25,
    wall9,
    ffBaseY,
    ffWallH,
    mats.extAccent,
    mats,
    [{ start: 3.5, end: 9.2, sill: 0.0, head: 7.2, kind: 'door', label: 'Balcony Glass Door', isGlassDoor: true }],
    1,
    doors,
    interactiveTargets,
  );
  buildWallWithOpenings(
    s6FirstFloorStructure,
    'X',
    -9.25,
    9.8,
    colZ.G2,
    wall45,
    ffBaseY,
    ffWallH,
    mats.interiorWall,
    mats,
    [{ start: 6.0, end: 9.0, sill: 0, head: 7.0, kind: 'door', label: 'Front Bed 5 Door' }],
    1,
    doors,
    interactiveTargets,
  );
  buildWallWithOpenings(
    s6FirstFloorStructure,
    'Z',
    9.0,
    19.75,
    2.9375,
    wall45,
    ffBaseY,
    ffWallH,
    mats.interiorWall,
    mats,
    [{ start: 1.4, end: 3.9, sill: 0, head: 7.0, kind: 'door', label: 'Toilet 3 Door' }],
    1,
    doors,
    interactiveTargets,
  );

  const ffStair = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    addBox(ffStair, 3.6, 0.65, 0.9, stairX, ffBaseY + 0.325 + i * 0.65, 5.2 - i * 0.85, mats.concrete);
    addBox(ffStair, 3.64, 0.07, 0.94, stairX, ffBaseY + 0.68 + i * 0.65, 5.2 - i * 0.85, mats.floorTile, false, true);
  }
  addBox(ffStair, 3.8, 0.5, 3.4, stairX, ffBaseY + 5.2, -3.2, mats.concrete);
  for (let i = 0; i < 8; i++) {
    addBox(ffStair, 3.6, 0.65, 0.9, stairX, ffBaseY + 5.5 + i * 0.625, -1.0 + i * 0.85, mats.concrete);
    addBox(ffStair, 3.64, 0.07, 0.94, stairX, ffBaseY + 5.85 + i * 0.625, -1.0 + i * 0.85, mats.floorTile, false, true);
  }
  addStaircaseHandrail(ffStair, geoCache, ffBaseY, stairX, mats.claddingWood, mats.steelRebar);
  s6FirstFloorStructure.add(ffStair);

  // --- FIRST FLOOR FURNITURE, PBR MATERIALS & ELECTRICAL FIXTURES ---
  const ffBed2Bind = roomBindings.get('ff-bed2')!;
  addBox(s6FirstFloorFurniture, 10.0, 7.6, 0.22, 0.2, ffBaseY + 4.0, -20.5, ffBed2Bind.accentWallMat);
  const bed2 = createBedGroup(textures, 0.2, ffBaseY, -15.5, 0);
  s6FirstFloorFurniture.add(bed2.group);
  ffBed2Bind.woodMats.push(bed2.woodMat);
  ffBed2Bind.fabricMats.push(bed2.fabricMat);
  bed2.lampShadeMats?.forEach((m) => ffBed2Bind.lightBulbs.push(m));
  tagInteractive(bed2.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'bed-ff-2',
    interactiveLabel: 'Lay Down on Master Bed 2',
  });
  const bed2Chair = createLoungeChairGroup(textures, -6.2, ffBaseY, -17.8, 0.65);
  s6FirstFloorFurniture.add(bed2Chair.group);
  ffBed2Bind.woodMats.push(bed2Chair.woodMat);
  ffBed2Bind.fabricMats.push(bed2Chair.fabricMat);
  tagInteractive(bed2Chair.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'chair-ff-bed2',
    interactiveLabel: 'Sit in Lounge Chair',
  });
  const bed2WardrobeMat = makeWoodFurnitureMat(textures, '#5c3c27');
  addBox(s6FirstFloorFurniture, 2.2, 7.0, 6.5, 8.2, ffBaseY + 3.5, -15.0, bed2WardrobeMat);
  ffBed2Bind.woodMats.push(bed2WardrobeMat);
  const bed2TV = createTVUnitGroup(textures, 0.2, ffBaseY, -9.5, Math.PI);
  s6FirstFloorFurniture.add(bed2TV.group);
  ffBed2Bind.woodMats.push(bed2TV.woodMat);
  ffBed2Bind.tvScreens.push(bed2TV.screenMat);
  ffBed2Bind.lightBulbs.push(bed2TV.biasLightMat);
  tagInteractive(bed2TV.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed2',
    applianceId: 'tv',
    interactiveLabel: 'Toggle Bed 2 TV',
  });
  const bed2Fan = createCeilingFanGroup(textures, 0.2, ffBaseY + 7.2, -15.0);
  s6FirstFloorFurniture.add(bed2Fan.group);
  ffBed2Bind.fanRotors.push(bed2Fan.rotor);
  tagInteractive(bed2Fan.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed2',
    applianceId: 'fan',
    interactiveLabel: 'Toggle Ceiling Fan',
  });
  const bed2AC = createSplitACGroup(-8.8, ffBaseY + 7.8, -14.5, Math.PI / 2);
  s6FirstFloorFurniture.add(bed2AC.group);
  ffBed2Bind.acLeds.push(bed2AC.ledMat);
  ffBed2Bind.acLouvers.push(bed2AC.louver);
  tagInteractive(bed2AC.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed2',
    applianceId: 'ac',
    interactiveLabel: 'Toggle Split AC',
  });
  addWallSconce(s6FirstFloorFurniture, 'ff-bed2', -3.6, ffBaseY + 5.2, -20.3, 0.65, 0.9, 0.3);
  addWallSconce(s6FirstFloorFurniture, 'ff-bed2', 4.0, ffBaseY + 5.2, -20.3, 0.65, 0.9, 0.3);
  addWindowCurtains(s6FirstFloorFurniture, textures, geoCache, -8.65, ffBaseY + 5.0, -14.5, 4.5, 4.0, Math.PI / 2, ffBed2Bind.fabricMats, mats.steelRebar);
  addWindowCurtains(s6FirstFloorFurniture, textures, geoCache, -0.2, ffBaseY + 5.0, -20.1, 5.0, 4.0, 0, ffBed2Bind.fabricMats, mats.steelRebar);
  addFramedWallArt(s6FirstFloorFurniture, textures.wallArtA, geoCache, 0.2, ffBaseY + 5.4, -20.3, 3.8, 2.2, 0, mats.windowFrame);
  addIndoorPlant(s6FirstFloorFurniture, textures, geoCache, -7.5, ffBaseY, -10.6, 0.85);
  addCeilingDownlightGrid(
    s6FirstFloorFurniture,
    geoCache,
    [
      [-4.2, ffBaseY + 9.04, -18.0],
      [4.5, ffBaseY + 9.04, -18.0],
      [-4.2, ffBaseY + 9.04, -11.5],
      [4.5, ffBaseY + 9.04, -11.5],
    ],
    ffBed2Bind.lightBulbs,
    interactiveTargets,
    'ff-bed2',
  );
  addACOutdoorUnit(s6FirstFloorStructure, geoCache, -9.95, ffBaseY + 2.2, -14.5, -Math.PI / 2, mats.extMain, mats.windowFrame);

  const ffLoungeBind = roomBindings.get('ff-lounge')!;
  addBox(s6FirstFloorFurniture, 0.22, 8.0, 9.5, 9.45, ffBaseY + 4.0, -2.0, ffLoungeBind.accentWallMat);
  const loungeSofa = createSofaSetGroup(textures, 0.5, ffBaseY, 0.5, Math.PI);
  s6FirstFloorFurniture.add(loungeSofa.group);
  ffLoungeBind.woodMats.push(loungeSofa.woodMat);
  ffLoungeBind.fabricMats.push(loungeSofa.fabricMat);
  if (loungeSofa.rugMat) ffLoungeBind.rugMats.push(loungeSofa.rugMat);
  tagInteractive(loungeSofa.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'chair-ff-lounge',
    interactiveLabel: 'Sit on Family Lounge Sofa',
  });
  const loungeTV = createTVUnitGroup(textures, 8.9, ffBaseY, -1.0, -Math.PI / 2);
  s6FirstFloorFurniture.add(loungeTV.group);
  ffLoungeBind.woodMats.push(loungeTV.woodMat);
  ffLoungeBind.tvScreens.push(loungeTV.screenMat);
  ffLoungeBind.lightBulbs.push(loungeTV.biasLightMat);
  tagInteractive(loungeTV.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-lounge',
    applianceId: 'tv',
    interactiveLabel: 'Toggle Lounge 50" TV',
  });
  const loungeFan = createCeilingFanGroup(textures, 1.5, ffBaseY + 7.2, 0.2);
  s6FirstFloorFurniture.add(loungeFan.group);
  ffLoungeBind.fanRotors.push(loungeFan.rotor);
  tagInteractive(loungeFan.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-lounge',
    applianceId: 'fan',
    interactiveLabel: 'Toggle Lounge Fan',
  });
  const loungeAC = createSplitACGroup(1.5, ffBaseY + 7.8, -8.2, 0);
  s6FirstFloorFurniture.add(loungeAC.group);
  ffLoungeBind.acLeds.push(loungeAC.ledMat);
  ffLoungeBind.acLouvers.push(loungeAC.louver);
  tagInteractive(loungeAC.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-lounge',
    applianceId: 'ac',
    interactiveLabel: 'Toggle Lounge AC',
  });
  addWallSconce(s6FirstFloorFurniture, 'ff-lounge', 9.2, ffBaseY + 7.4, -1.0, 0.25, 0.24, 3.6);
  addWindowCurtains(s6FirstFloorFurniture, textures, geoCache, -8.65, ffBaseY + 5.5, -3.5, 3.6, 4.0, Math.PI / 2, ffLoungeBind.fabricMats, mats.steelRebar);
  addFramedWallArt(s6FirstFloorFurniture, textures.wallArtB, geoCache, -1.2, ffBaseY + 5.2, -8.35, 3.6, 2.4, 0, mats.windowFrame);
  addBookshelfUnit(s6FirstFloorFurniture, textures, geoCache, 6.2, ffBaseY, 7.6, Math.PI, loungeTV.woodMat);
  addStandingFloorLamp(s6FirstFloorFurniture, geoCache, 7.6, ffBaseY, -6.5, ffLoungeBind.lightBulbs, poojaBrassMat);
  addIndoorPlant(s6FirstFloorFurniture, textures, geoCache, -4.0, ffBaseY, -7.2, 0.85);
  addCeilingDownlightGrid(
    s6FirstFloorFurniture,
    geoCache,
    [
      [-1.5, ffBaseY + 9.04, -4.0],
      [5.5, ffBaseY + 9.04, -4.0],
      [-1.5, ffBaseY + 9.04, 4.5],
      [5.5, ffBaseY + 9.04, 4.5],
    ],
    ffLoungeBind.lightBulbs,
    interactiveTargets,
    'ff-lounge',
  );

  const ffBed3Bind = roomBindings.get('ff-bed3')!;
  addBox(s6FirstFloorFurniture, 0.22, 7.6, 8.5, 22.0, ffBaseY + 3.8, -2.5, ffBed3Bind.accentWallMat);
  const bed3 = createBedGroup(textures, 16.2, ffBaseY, -2.5, -Math.PI / 2);
  s6FirstFloorFurniture.add(bed3.group);
  ffBed3Bind.woodMats.push(bed3.woodMat);
  ffBed3Bind.fabricMats.push(bed3.fabricMat);
  bed3.lampShadeMats?.forEach((m) => ffBed3Bind.lightBulbs.push(m));
  tagInteractive(bed3.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'bed-ff-3',
    interactiveLabel: 'Lay Down on Bed 3',
  });
  // Study desk & interactive study chair in Bed 3
  const studyWoodMat = makeWoodFurnitureMat(textures, '#9d744f');
  addBox(s6FirstFloorFurniture, 4.4, 0.16, 1.9, 13.0, ffBaseY + 2.45, -7.2, studyWoodMat);
  addBox(s6FirstFloorFurniture, 0.18, 2.4, 1.7, 11.0, ffBaseY + 1.2, -7.2, studyWoodMat);
  addBox(s6FirstFloorFurniture, 0.18, 2.4, 1.7, 15.0, ffBaseY + 1.2, -7.2, studyWoodMat);
  ffBed3Bind.woodMats.push(studyWoodMat);
  const studyChair = createLoungeChairGroup(textures, 13.0, ffBaseY, -5.2, Math.PI);
  s6FirstFloorFurniture.add(studyChair.group);
  ffBed3Bind.woodMats.push(studyChair.woodMat);
  ffBed3Bind.fabricMats.push(studyChair.fabricMat);
  tagInteractive(studyChair.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'chair-ff-bed3-study',
    interactiveLabel: 'Sit in Study Chair',
  });
  const bed3Fan = createCeilingFanGroup(textures, 16.0, ffBaseY + 7.2, -2.5);
  s6FirstFloorFurniture.add(bed3Fan.group);
  ffBed3Bind.fanRotors.push(bed3Fan.rotor);
  tagInteractive(bed3Fan.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed3',
    applianceId: 'fan',
    interactiveLabel: 'Toggle Ceiling Fan',
  });
  const bed3AC = createSplitACGroup(16.0, ffBaseY + 7.8, 3.1, Math.PI);
  s6FirstFloorFurniture.add(bed3AC.group);
  ffBed3Bind.acLeds.push(bed3AC.ledMat);
  ffBed3Bind.acLouvers.push(bed3AC.louver);
  tagInteractive(bed3AC.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed3',
    applianceId: 'ac',
    interactiveLabel: 'Toggle Split AC',
  });
  addWallSconce(s6FirstFloorFurniture, 'ff-bed3', 21.8, ffBaseY + 5.2, -5.6, 0.28, 0.85, 0.65);
  addWallSconce(s6FirstFloorFurniture, 'ff-bed3', 21.8, ffBaseY + 5.2, 0.6, 0.28, 0.85, 0.65);
  addWindowCurtains(s6FirstFloorFurniture, textures, geoCache, 21.65, ffBaseY + 5.0, -3.5, 5.2, 4.0, -Math.PI / 2, ffBed3Bind.fabricMats, mats.steelRebar);
  addFramedWallArt(s6FirstFloorFurniture, textures.wallArtA, geoCache, 21.82, ffBaseY + 5.3, -2.5, 3.4, 2.2, -Math.PI / 2, mats.windowFrame);
  addIndoorPlant(s6FirstFloorFurniture, textures, geoCache, 11.4, ffBaseY, 1.8, 0.82);
  addCeilingDownlightGrid(
    s6FirstFloorFurniture,
    geoCache,
    [
      [13.0, ffBaseY + 9.04, -5.5],
      [19.0, ffBaseY + 9.04, -5.5],
      [13.0, ffBaseY + 9.04, 0.8],
      [19.0, ffBaseY + 9.04, 0.8],
    ],
    ffBed3Bind.lightBulbs,
    interactiveTargets,
    'ff-bed3',
  );
  addACOutdoorUnit(s6FirstFloorStructure, geoCache, 22.95, ffBaseY + 2.2, -2.5, Math.PI / 2, mats.extMain, mats.windowFrame);

  const ffBed4Bind = roomBindings.get('ff-bed4-balcony')!;
  addBox(s6FirstFloorFurniture, 0.22, 7.6, 8.0, 22.0, ffBaseY + 3.8, 9.0, ffBed4Bind.accentWallMat);
  const bed4 = createBedGroup(textures, 16.2, ffBaseY, 9.0, -Math.PI / 2);
  s6FirstFloorFurniture.add(bed4.group);
  ffBed4Bind.woodMats.push(bed4.woodMat);
  ffBed4Bind.fabricMats.push(bed4.fabricMat);
  bed4.lampShadeMats?.forEach((m) => ffBed4Bind.lightBulbs.push(m));
  tagInteractive(bed4.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'bed-ff-4',
    interactiveLabel: 'Lay Down on Bed 4',
  });
  const balconyChair1 = createLoungeChairGroup(textures, 11.8, ffBaseY, 17.6, 0);
  const balconyChair2 = createLoungeChairGroup(textures, 16.2, ffBaseY, 17.6, -0.35);
  s6FirstFloorFurniture.add(balconyChair1.group, balconyChair2.group);
  ffBed4Bind.woodMats.push(balconyChair1.woodMat, balconyChair2.woodMat);
  ffBed4Bind.fabricMats.push(balconyChair1.fabricMat, balconyChair2.fabricMat);
  tagInteractive(balconyChair1.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'chair-ff-balcony',
    interactiveLabel: 'Sit on Balcony Lounge Chair',
  });
  tagInteractive(balconyChair2.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'chair-ff-balcony',
    interactiveLabel: 'Sit on Balcony Lounge Chair',
  });
  const bed4TV = createTVUnitGroup(textures, 10.6, ffBaseY, 9.0, Math.PI / 2);
  s6FirstFloorFurniture.add(bed4TV.group);
  ffBed4Bind.woodMats.push(bed4TV.woodMat);
  ffBed4Bind.tvScreens.push(bed4TV.screenMat);
  ffBed4Bind.lightBulbs.push(bed4TV.biasLightMat);
  tagInteractive(bed4TV.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed4-balcony',
    applianceId: 'tv',
    interactiveLabel: 'Toggle Bed 4 Smart TV',
  });
  const bed4Fan = createCeilingFanGroup(textures, 16.0, ffBaseY + 7.2, 9.0);
  s6FirstFloorFurniture.add(bed4Fan.group);
  ffBed4Bind.fanRotors.push(bed4Fan.rotor);
  tagInteractive(bed4Fan.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed4-balcony',
    applianceId: 'fan',
    interactiveLabel: 'Toggle Ceiling Fan',
  });
  const bed4AC = createSplitACGroup(16.0, ffBaseY + 7.8, 4.1, 0);
  s6FirstFloorFurniture.add(bed4AC.group);
  ffBed4Bind.acLeds.push(bed4AC.ledMat);
  ffBed4Bind.acLouvers.push(bed4AC.louver);
  tagInteractive(bed4AC.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed4-balcony',
    applianceId: 'ac',
    interactiveLabel: 'Toggle Split AC',
  });
  addWallSconce(s6FirstFloorFurniture, 'ff-bed4-balcony', 21.8, ffBaseY + 5.4, 9.0, 0.28, 0.4, 2.2);
  addWindowCurtains(s6FirstFloorFurniture, textures, geoCache, 16.3, ffBaseY + 4.4, 13.7, 5.6, 5.2, Math.PI, ffBed4Bind.fabricMats, mats.steelRebar);
  addFramedWallArt(s6FirstFloorFurniture, textures.wallArtB, geoCache, 21.82, ffBaseY + 5.3, 9.0, 3.4, 2.2, -Math.PI / 2, mats.windowFrame);
  addCeilingDownlightGrid(
    s6FirstFloorFurniture,
    geoCache,
    [
      [13.0, ffBaseY + 9.04, 6.2],
      [19.0, ffBaseY + 9.04, 6.2],
      [13.0, ffBaseY + 9.04, 11.5],
      [19.0, ffBaseY + 9.04, 11.5],
    ],
    ffBed4Bind.lightBulbs,
    interactiveTargets,
    'ff-bed4-balcony',
  );
  addACOutdoorUnit(s6FirstFloorStructure, geoCache, 22.95, ffBaseY + 2.2, 9.0, Math.PI / 2, mats.extMain, mats.windowFrame);

  const ffBed5Bind = roomBindings.get('ff-bed5-toilet3')!;
  addBox(s6FirstFloorFurniture, 8.8, 7.6, 0.22, -3.2, ffBaseY + 3.8, 19.6, ffBed5Bind.accentWallMat);
  const bed5 = createBedGroup(textures, -3.2, ffBaseY, 14.5, Math.PI);
  s6FirstFloorFurniture.add(bed5.group);
  ffBed5Bind.woodMats.push(bed5.woodMat);
  ffBed5Bind.fabricMats.push(bed5.fabricMat);
  bed5.lampShadeMats?.forEach((m) => ffBed5Bind.lightBulbs.push(m));
  tagInteractive(bed5.group, interactiveTargets, {
    interactiveType: 'pose',
    poseId: 'bed-ff-5',
    interactiveLabel: 'Lay Down on Bed 5',
  });
  const bed5Fan = createCeilingFanGroup(textures, -3.2, ffBaseY + 7.2, 14.5);
  s6FirstFloorFurniture.add(bed5Fan.group);
  ffBed5Bind.fanRotors.push(bed5Fan.rotor);
  tagInteractive(bed5Fan.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed5-toilet3',
    applianceId: 'fan',
    interactiveLabel: 'Toggle Ceiling Fan',
  });
  const bed5AC = createSplitACGroup(-8.8, ffBaseY + 7.8, 14.5, Math.PI / 2);
  s6FirstFloorFurniture.add(bed5AC.group);
  ffBed5Bind.acLeds.push(bed5AC.ledMat);
  ffBed5Bind.acLouvers.push(bed5AC.louver);
  tagInteractive(bed5AC.group, interactiveTargets, {
    interactiveType: 'appliance',
    roomId: 'ff-bed5-toilet3',
    applianceId: 'ac',
    interactiveLabel: 'Toggle Split AC',
  });
  addWallSconce(s6FirstFloorFurniture, 'ff-bed5-toilet3', -3.2, ffBaseY + 6.4, 19.4, 2.6, 0.22, 0.24);
  addWindowCurtains(s6FirstFloorFurniture, textures, geoCache, -2.5, ffBaseY + 5.8, 19.4, 5.4, 4.8, Math.PI, ffBed5Bind.fabricMats, mats.steelRebar);
  addFramedWallArt(s6FirstFloorFurniture, textures.wallArtA, geoCache, 2.35, ffBaseY + 5.3, 16.2, 3.2, 2.1, -Math.PI / 2, mats.windowFrame);
  addIndoorPlant(s6FirstFloorFurniture, textures, geoCache, 1.4, ffBaseY, 10.6, 0.78);
  addCeilingDownlightGrid(
    s6FirstFloorFurniture,
    geoCache,
    [
      [-6.0, ffBaseY + 9.04, 11.8],
      [0.2, ffBaseY + 9.04, 11.8],
      [-6.0, ffBaseY + 9.04, 17.5],
      [0.2, ffBaseY + 9.04, 17.5],
    ],
    ffBed5Bind.lightBulbs,
    interactiveTargets,
    'ff-bed5-toilet3',
  );

  s6FirstFloorFurniture.add(createBathroomFixtures(textures, 12.8, ffBaseY, -15.0, 5.5, 11.0, ffBed2Bind.lightBulbs));
  s6FirstFloorFurniture.add(createBathroomFixtures(textures, 19.2, ffBaseY, -15.0, 5.5, 11.0, ffBed2Bind.lightBulbs));
  s6FirstFloorFurniture.add(createBathroomFixtures(textures, 5.1, ffBaseY, 16.0, 3.6, 6.6, ffBed5Bind.lightBulbs));

  // 8D Immersive Interior Luxury Upgrades (POP cove LEDs, marble skirting, Pooja jali/diyas, waterfall peninsula, glass wardrobes, stair LEDs)
  build8DInteriorLuxury({
    s4GroundStructure,
    s4GroundFurniture,
    s6FirstFloorStructure,
    s6FirstFloorFurniture,
    roomBindings,
    textures,
    geo: geoCache,
    mats,
    levels: {
      gfFfl: levels.gfFfl,
      gfRoofTop: levels.gfRoofTop,
      ffRoofTop: levels.ffRoofTop,
    },
    stairX,
    interactiveTargets,
    isSoftwareGl,
  });

  // --- TERRACE ROOF SLAB, PARAPET & STAIRCASE MUMTY (inset inside exterior skin to prevent Z-fighting) ---
  addBox(s6TerraceRoof, 32.5, 0.55, 21.1, 6.5, levels.ffRoofTop - 0.28, -10.75, mats.terraceTile);
  addBox(s6TerraceRoof, 27.0, 0.55, 20.1, 9.3, levels.ffRoofTop - 0.28, 10.2, mats.terraceTile);
  addBox(s6TerraceRoof, 5.4, 0.55, 8.9, -7.25, levels.ffRoofTop - 0.28, 15.85, mats.terraceTile);

  const pH = 3.0;
  const pY = levels.ffRoofTop + pH * 0.5;
  addBox(s6TerraceRoof, 33.4, pH, 0.5, 6.5, pY, bRear + 0.25, mats.extMain);
  addBox(s6TerraceRoof, 0.5, pH, 42.2, bLeft + 0.25, pY, -0.5, mats.extMain);
  addBox(s6TerraceRoof, 0.5, pH, 36.2, bRight - 0.25, pY, -3.5, mats.extMain);
  addBox(s6TerraceRoof, 33.6, 0.22, 0.7, 6.5, levels.parapetTop + 0.1, bRear + 0.25, mats.parapetTrim);
  addBox(s6TerraceRoof, 0.7, 0.22, 42.4, bLeft + 0.25, levels.parapetTop + 0.1, -0.5, mats.parapetTrim);
  addBox(s6TerraceRoof, 0.7, 0.22, 36.4, bRight - 0.25, levels.parapetTop + 0.1, -3.5, mats.parapetTrim);

  addBox(s6TerraceRoof, 6.6, 1.3, 0.5, 9.75, levels.ffRoofTop + 0.65, bFront - 0.25, mats.sageAccent);
  for (let bx = 6.8; bx <= 12.7; bx += 0.35) {
    addBox(s6TerraceRoof, 0.1, 2.2, 0.1, bx, levels.ffRoofTop + 2.4, bFront - 0.25, mats.parapetTrim);
  }
  addBox(s6TerraceRoof, 6.6, 0.14, 0.2, 9.75, levels.ffRoofTop + 3.5, bFront - 0.25, mats.parapetTrim);

  addBox(s6TerraceRoof, 10.0, 3.6, 0.65, 18.0, levels.ffRoofTop + 2.2, bFront - 0.25, mats.extAccent);
  addBox(s6TerraceRoof, 0.65, 3.6, 6.0, bRight - 0.325, levels.ffRoofTop + 2.2, 17.5, mats.extAccent);
  addBox(s6TerraceRoof, 3.35, 3.35, 0.45, 18.0, levels.ffRoofTop + 2.45, bFront + 0.12, mats.sageAccent);
  addBox(s6TerraceRoof, 2.55, 2.55, 0.12, 18.0, levels.ffRoofTop + 2.45, bFront + 0.36, mats.shrineMat, false, false);

  addBox(s6TerraceRoof, 6.4, 5.2, 12.2, -6.8, levels.ffRoofTop + 2.6, 0.4, mats.extMain);
  addBox(s6TerraceRoof, 7.2, 0.5, 13.0, -6.8, levels.ffRoofTop + 5.4, 0.4, mats.extMain);

  addBox(s6TerraceRoof, 4.2, 1.4, 4.2, -6.8, levels.ffRoofTop + 6.3, -2.0, mats.steelRebar);
  // Steel tank stand legs + cross-braces + overhead tank top hatch & supply riser pipe
  for (const [tx, tz] of [[-8.6, -3.8], [-5.0, -3.8], [-8.6, -0.2], [-5.0, -0.2]]) {
    addBox(s6TerraceRoof, 0.24, 1.8, 0.24, tx, levels.ffRoofTop + 6.3, tz, mats.windowFrame);
  }
  const tankMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.15 });
  const tank = new THREE.Mesh(geoCache.cyl(1.75, 1.75, 3.8, 24), tankMat);
  tank.position.set(-6.8, levels.ffRoofTop + 8.9, -2.0);
  tank.castShadow = true;
  s6TerraceRoof.add(tank);
  addBox(s6TerraceRoof, 1.1, 0.18, 1.1, -6.8, levels.ffRoofTop + 10.88, -2.0, mats.parapetTrim, false, false);
  addBox(s6TerraceRoof, 0.22, 6.2, 0.22, -4.6, levels.ffRoofTop + 3.8, -2.0, mats.steelRebar, false, false);
  // Rooftop Pergola Lounge & Monocrystalline Solar Array
  addRooftopPergola(s6TerraceRoof, geoCache, levels.ffRoofTop, mats.claddingWood, mats.windowFrame);
  addRooftopSolarArray(s6TerraceRoof, textures, geoCache, levels.ffRoofTop, mats.steelRebar);

  // --- STAGE 7: EXACT FRONT ELEVATION FRAMES, CLADDING, BALCONY, COMPOUND WALL & GATES ---
  const sconceMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Crisp GF portico lintel fascia + signature warm teakwood band (positioned cleanly BELOW balcony glass!)
  addBox(s7ElevationAccents, 33.4, 0.56, 1.55, 6.5, levels.gfRoofTop - 1.62, bFront + 0.35, mats.extMain);
  addBox(s7ElevationAccents, 0.9, 10.5, 1.2, bRight - 0.35, levels.gfFfl + 5.25, bFront + 0.25, mats.extMain);
  addBox(s7ElevationAccents, 0.72, 1.35, 11.4, bRight - 0.36, levels.gfRoofTop - 0.675, 14.8, mats.extMain);
  addBox(s7ElevationAccents, 31.8, 1.52, 0.28, 6.8, levels.gfRoofTop - 0.62, bFront + 0.14, mats.groovedWoodMat);

  addBox(s7ElevationAccents, 0.85, 11.8, 1.35, bLeft + 0.35, ffBaseY + 5.9, bFront + 0.35, mats.extMain);
  addBox(s7ElevationAccents, 16.6, 0.85, 1.35, -1.7, ffBaseY + 11.4, bFront + 0.35, mats.extMain);

  addBox(s7ElevationAccents, 3.7, 10.8, 0.25, -7.35, ffBaseY + 5.4, bFront + 0.05, mats.extAccent);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col <= row; col++) {
      addBox(
        s7ElevationAccents,
        0.22,
        0.22,
        0.12,
        -8.6 + col * 0.36,
        ffBaseY + 10.1 - row * 0.36,
        bFront + 0.2,
        mats.extMain,
        false,
        false,
      );
    }
  }

  addBox(s7ElevationAccents, 3.6, 7.0, 0.45, -7.6, ffBaseY + 6.2, bFront + 0.3, mats.sageScoredMat);
  addBox(s7ElevationAccents, 5.8, 0.45, 1.25, -2.9, ffBaseY + 9.48, bFront + 0.55, mats.sageAccent);
  addBox(s7ElevationAccents, 5.8, 0.45, 1.25, -2.9, ffBaseY + 2.92, bFront + 0.55, mats.sageAccent);
  addBox(s7ElevationAccents, 0.45, 7.0, 1.25, -5.58, ffBaseY + 6.2, bFront + 0.55, mats.sageAccent);
  addBox(s7ElevationAccents, 0.45, 7.0, 1.25, -0.22, ffBaseY + 6.2, bFront + 0.55, mats.sageAccent);

  addBox(s7ElevationAccents, 0.8, 11.25, 1.75, 0.65, ffBaseY + 5.9, bFront + 0.48, mats.extMain);
  addBox(s7ElevationAccents, 23.4, 0.75, 2.2, 11.95, ffBaseY + 0.65, bFront + 0.65, mats.extMain);
  addBox(s7ElevationAccents, 23.4, 0.75, 2.4, 11.95, ffBaseY + 11.15, bFront + 0.75, mats.extMain);
  addBox(s7ElevationAccents, 0.6, 11.25, 6.2, bRight + 0.15, ffBaseY + 5.9, 17.6, mats.sageAccent);
  addBox(s7ElevationAccents, 0.7, 5.4, 1.4, bRight + 0.18, ffBaseY + 5.6, 17.2, mats.windowFrame);

  addBox(s7ElevationAccents, 4.4, 9.75, 0.35, 3.2, ffBaseY + 5.9, bFront - 0.15, mats.extAccent);
  addBox(s7ElevationAccents, 0.24, 9.75, 0.45, 2.8, ffBaseY + 5.9, bFront + 0.08, mats.extMain);
  addBox(s7ElevationAccents, 0.24, 9.75, 0.45, 3.35, ffBaseY + 5.9, bFront + 0.08, mats.extMain);

  addBox(s7ElevationAccents, 17.3, 1.72, 0.55, 14.05, ffBaseY + 10.0, bFront - 0.1, mats.sageAccent);
  // Full-depth grooved teakwood soffit ceiling over front balcony terrace
  addBox(s7ElevationAccents, 22.8, 0.12, 6.2, 11.95, ffBaseY + 10.74, 17.5, mats.groovedWoodMat, false, true);

  for (const lx of [3.1, 8.8, 15.2, 20.8]) {
    addBox(s7ElevationAccents, 0.45, 0.08, 0.45, lx, ffBaseY + 10.68, bFront + 1.1, sconceMat, false, false);
  }

  addBox(s7ElevationAccents, 16.8, 3.25, 0.14, 14.0, ffBaseY + 2.65, bFront + 0.65, mats.glass, false, false);
  addBox(s7ElevationAccents, 17.0, 0.16, 0.24, 14.0, ffBaseY + 4.3, bFront + 0.65, mats.windowFrame);
  for (const sx of [7.2, 11.6, 16.4, 21.0]) {
    addBox(s7ElevationAccents, 0.2, 0.55, 0.24, sx, ffBaseY + 1.25, bFront + 0.65, mats.windowFrame);
  }

  const potMat = new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.7 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#4d7c3f', roughness: 0.8 });
  for (const [px, pz] of [
    [6.6, 19.2],
    [21.2, 18.8],
  ]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.5, 1.3, 12), potMat);
    pot.position.set(px, ffBaseY + 1.65, pz);
    s7ElevationAccents.add(pot);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), shrubMat);
    bush.position.set(px, ffBaseY + 2.7, pz);
    s7ElevationAccents.add(bush);
  }

  // Compound wall & gates
  const compH = 5.5;
  addBox(s7ElevationAccents, 51.0, compH, 0.6, 0, compH * 0.5, -25.2, mats.extMain);
  addBox(s7ElevationAccents, 0.6, compH, 51.0, -25.2, compH * 0.5, 0, mats.extMain);
  addBox(s7ElevationAccents, 0.6, compH, 51.0, 25.2, compH * 0.5, 0, mats.extMain);

  addBox(s7ElevationAccents, 6.5, 7.0, 0.9, -22.25, 3.5, 25.2, mats.extMain);
  addBox(s7ElevationAccents, 12.25, 6.25, 0.75, -12.875, 3.125, 25.2, mats.compoundStone);
  addBox(s7ElevationAccents, 2.5, 6.75, 0.95, -5.5, 3.375, 25.2, mats.extMain);
  addBox(s7ElevationAccents, 9.5, 5.6, 0.65, 0.5, 2.8, 24.9, mats.extAccent);
  addBox(s7ElevationAccents, 9.5, 0.85, 0.72, 0.5, 4.35, 24.92, mats.groovedWoodMat);

  addBox(s7ElevationAccents, 0.95, 6.5, 1.0, 5.7, 3.25, 25.2, mats.extMain);
  addBox(s7ElevationAccents, 0.95, 6.5, 1.0, 10.7, 3.25, 25.2, mats.extMain);
  addBox(s7ElevationAccents, 0.95, 6.5, 1.0, 22.1, 3.25, 25.2, mats.extMain);
  // Stone pillar coping caps + brushed intercom/mailbox post beside pedestrian gate
  for (const px of [5.7, 10.7, 22.1]) {
    addBox(s7ElevationAccents, 1.18, 0.22, 1.24, px, 6.61, 25.2, mats.stonePlinth, false, false);
  }
  addBox(s7ElevationAccents, 0.42, 4.2, 0.38, 4.9, 2.1, 25.6, mats.windowFrame);
  addBox(s7ElevationAccents, 0.52, 0.85, 0.18, 4.9, 3.8, 25.75, mats.steelRebar, false, false);

  const slidingGateGroup = new THREE.Group();
  addBox(slidingGateGroup, 5.1, 5.6, 0.22, 13.85, 2.9, 25.2, mats.gateWoodMat);
  addBox(slidingGateGroup, 5.1, 5.6, 0.22, 19.05, 2.9, 25.2, mats.gateWoodMat);
  addBox(slidingGateGroup, 10.45, 0.18, 0.28, 16.45, 5.74, 25.2, mats.windowFrame);
  addBox(slidingGateGroup, 10.45, 0.18, 0.28, 16.45, 0.14, 25.2, mats.windowFrame);
  for (let gx = 11.6; gx <= 21.3; gx += 0.9) {
    addBox(slidingGateGroup, 0.1, 5.4, 0.28, gx, 2.9, 25.2, mats.windowFrame, false, false);
  }
  s7ElevationAccents.add(slidingGateGroup);
  addBox(s7ElevationAccents, 4.0, 5.6, 0.22, 8.2, 2.9, 25.2, mats.gateWoodMat);
  tagInteractive(slidingGateGroup, interactiveTargets, {
    interactiveType: 'gate',
    interactiveId: 'main-gate',
    doorId: 'main-gate',
    interactiveLabel: 'Slide Main Driveway Gate',
  });

  addBox(s7ElevationAccents, 3.0, 5.2, 0.75, 24.0, 2.6, 25.2, mats.sageAccent);
  addBox(s7ElevationAccents, 3.4, 4.2, 2.4, 24.2, 2.1, 26.8, shrubMat);

  for (const sx of [-23.5, -21.2, -19.0, -3.2, -1.3, 0.6, 2.5, 4.3]) {
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), shrubMat);
    shrub.position.set(sx, 0.95, 26.35);
    shrub.scale.set(1.15, 0.85, 0.9);
    shrub.castShadow = true;
    s7ElevationAccents.add(shrub);
  }
  for (const ux of [-16.0, -10.5, -2.0, 1.2, 3.8]) {
    addBox(s7ElevationAccents, 0.4, 0.12, 0.2, ux, 0.35, 25.65, sconceMat, false, false);
  }

  // 100D Exterior Photorealistic Architectural & Landscape Layering
  add100DExteriorArchitecturalDetails({
    s7ElevationAccents,
    s6TerraceRoof,
    siteGroup,
    geo: geoCache,
    textures,
    mats,
    sconceMat,
    levels: {
      gfFfl: levels.gfFfl,
      gfRoofTop: levels.gfRoofTop,
      ffRoofTop: levels.ffRoofTop,
    },
    bounds: {
      bLeft,
      bRight,
      bFront,
      bRear,
    },
  });

  // =========================================================================
  // 3. ARCHITECTURAL 3D DIMENSION LINES
  // =========================================================================
  const dimensionsGroup = new THREE.Group();
  dimensionsGroup.visible = false;
  root.add(dimensionsGroup);

  createDimensionLine(dimensionsGroup, new THREE.Vector3(-25.5, 0.5, 27.5), new THREE.Vector3(25.5, 0.5, 27.5), `PLOT WIDTH: 51'-0"`, '#38bdf8');
  createDimensionLine(dimensionsGroup, new THREE.Vector3(-27.8, 0.5, -25.5), new THREE.Vector3(-27.8, 0.5, 25.5), `PLOT DEPTH: 51'-0"`, '#38bdf8');
  createDimensionLine(dimensionsGroup, new THREE.Vector3(bLeft, 27.8, bFront + 2.2), new THREE.Vector3(bRight, 27.8, bFront + 2.2), `BUILT WIDTH: 33'-0"`, '#fbbf24');
  createDimensionLine(dimensionsGroup, new THREE.Vector3(bRight + 2.5, 27.8, bRear), new THREE.Vector3(bRight + 2.5, 27.8, bFront), `BUILT DEPTH: 42'-0"`, '#fbbf24');
  createDimensionLine(dimensionsGroup, new THREE.Vector3(-25.5, 1.2, 0), new THREE.Vector3(bLeft, 1.2, 0), `SOUTH SETBACK 15'-6"`, '#34d399');
  createDimensionLine(dimensionsGroup, new THREE.Vector3(bRight + 4.5, 0, bFront), new THREE.Vector3(bRight + 4.5, levels.ffRoofTop, bFront), `G+1 HEIGHT 24'-0"`, '#f472b6', new THREE.Vector3(3.8, 0, 0));

  // =========================================================================
  // 4. INTERACTIVE ROOM HIGHLIGHT, HUMAN RESIDENT AVATAR & CLICKABLE PROXIES
  // =========================================================================
  const roomHighlightMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats.roomHighlightMat);
  roomHighlightMesh.visible = false;
  root.add(roomHighlightMesh);

  const avatarRig = createHumanResidentAvatar();
  const humanAvatarGroup = avatarRig.group;
  humanAvatarGroup.visible = false;
  root.add(humanAvatarGroup);

  const roomSimLight = new THREE.PointLight('#fff0d4', 0, 32, 1.25);
  roomSimLight.castShadow = false;
  root.add(roomSimLight);

  const walkEyeLight = new THREE.PointLight('#fff7eb', 0, 24, 1.35);
  walkEyeLight.castShadow = false;
  root.add(walkEyeLight);

  const clickableRooms: THREE.Mesh[] = [];
  for (const room of ROOM_SPECS) {
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(...room.highlightBox.size),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    proxy.position.set(...room.highlightBox.center);
    proxy.userData.roomId = room.id;
    proxy.layers.set(1);
    root.add(proxy);
    clickableRooms.push(proxy);
  }

  // =========================================================================
  // 5. 3D STAGE COST & PAYMENT ESTIMATION TOWERS
  // =========================================================================
  const cost3DGroup = new THREE.Group();
  cost3DGroup.visible = false;
  cost3DGroup.position.set(-28.0, 0, 0);
  root.add(cost3DGroup);

  const plinthMat = new THREE.MeshStandardMaterial({ color: '#141922', roughness: 0.45, metalness: 0.2 });
  addBox(cost3DGroup, 14.0, 0.9, 44.0, 0, 0.45, 0, plinthMat);

  const costTowers: CostTowerRef[] = [];
  const clickableTowers: THREE.Mesh[] = [];

  CONSTRUCTION_STAGES.forEach((stage, idx) => {
    const tz = -18.0 + idx * 6.0;
    const towerGroup = new THREE.Group();
    towerGroup.position.set(0, 0.9, tz);
    cost3DGroup.add(towerGroup);

    addBox(towerGroup, 5.2, 0.3, 4.4, 0, 0.15, 0, mats.parapetTrim);

    const barGeo = new THREE.BoxGeometry(3.8, 1.0, 3.2);
    barGeo.translate(0, 0.5, 0);
    const barMat = new THREE.MeshPhysicalMaterial({
      color: stage.accentColor,
      roughness: 0.24,
      metalness: 0.25,
      clearcoat: isSoftwareGl ? 0.2 : 0.6,
    });
    const barMesh = new THREE.Mesh(barGeo, barMat);
    barMesh.position.y = 0.3;
    barMesh.castShadow = true;
    barMesh.receiveShadow = true;
    barMesh.userData.stageId = stage.id;
    barMesh.layers.set(1);
    towerGroup.add(barMesh);
    clickableTowers.push(barMesh);

    const capMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: stage.accentColor,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.5,
    });
    const capMesh = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.35, 3.5), capMat);
    capMesh.position.y = 1.3;
    towerGroup.add(capMesh);

    costTowers.push({
      stageId: stage.id,
      group: towerGroup,
      barMesh,
      capMesh,
      baseY: 0.3,
      targetHeight: 8,
    });
  });

  // =========================================================================
  // 6. DYNAMIC STATE, CLIMATE & ANIMATION CONTROLLERS
  // =========================================================================
  const applyPalette = (palette: ColorPalette) => {
    mats.extMain.color.set(palette.exteriorMain);
    mats.extAccent.color.set(palette.exteriorAccent);
    mats.sageAccent.color.set(palette.sageAccent);
    mats.sageScoredMat.color.set(palette.sageAccent);
    mats.claddingWood.color.set(palette.claddingWood);
    mats.groovedWoodMat.color.set(palette.claddingWood);
    mats.parapetTrim.color.set(palette.parapetTrim);
    mats.windowFrame.color.set(palette.windowFrame);
    mats.interiorWall.color.set(palette.interiorWall);
    mats.floorTile.color.set(palette.floorTile);
    mats.terraceTile.color.set(palette.terraceTile);
  };

  const _sheenTmp = new THREE.Color();
  const applyRoomInteriorLook = (roomId: string, lookIdx: number) => {
    const room = ROOM_SPECS.find((r) => r.id === roomId);
    const rb = roomBindings.get(roomId);
    if (!room || !rb) return;
    const look = room.interiorLooks[lookIdx] ?? room.interiorLooks[0];
    rb.floorZoneMat.color.set(look.floorHex);
    rb.accentWallMat.color.set(look.accentWallHex);
    rb.woodMats.forEach((m) => m.color.set(look.woodHex));
    rb.fabricMats.forEach((m) => {
      m.color.set(look.upholsteryHex);
      _sheenTmp.set(look.upholsteryHex).lerp(new THREE.Color('#ffffff'), 0.45);
      m.sheenColor.copy(_sheenTmp);
    });
    rb.rugMats.forEach((m) => {
      m.color.set(look.rugHex);
      _sheenTmp.set(look.rugHex).lerp(new THREE.Color('#ffffff'), 0.35);
      m.sheenColor.copy(_sheenTmp);
    });
  };

  let avatarBaseY = 3.0;
  let avatarCurrentPosture: WalkPosture = 'walk';
  const setAvatarPoseState = (
    posture: WalkPosture,
    pos: [number, number, number],
    rotY: number,
  ) => {
    avatarCurrentPosture = posture;
    avatarBaseY = pos[1];
    humanAvatarGroup.position.set(pos[0], pos[1], pos[2]);
    humanAvatarGroup.rotation.y = rotY;
    if (posture === 'walk') {
      avatarRig.bodyPivot.rotation.set(0, 0, 0);
      avatarRig.bodyPivot.position.set(0, 0, 0);
      avatarRig.leftLegPivot.rotation.x = 0;
      avatarRig.rightLegPivot.rotation.x = 0;
    } else if (posture === 'sit') {
      avatarRig.bodyPivot.rotation.set(0, 0, 0);
      avatarRig.bodyPivot.position.set(0, -1.05, 0.15);
      avatarRig.leftLegPivot.rotation.x = -Math.PI * 0.48;
      avatarRig.rightLegPivot.rotation.x = -Math.PI * 0.48;
    } else {
      // Lying flat horizontally on bed mattress
      avatarRig.bodyPivot.rotation.set(Math.PI * 0.5, 0, 0);
      avatarRig.bodyPivot.position.set(0, 0.45, -1.45);
      avatarRig.leftLegPivot.rotation.x = 0;
      avatarRig.rightLegPivot.rotation.x = 0;
    }
  };

  let gateIsOpen = false;
  let gateTargetX = 0;
  let gateCurX = 0;

  const toggleDoorOrGate = (id: string): { label: string; isOpen: boolean } | null => {
    if (id === 'main-gate') {
      gateIsOpen = !gateIsOpen;
      gateTargetX = gateIsOpen ? -9.5 : 0;
      return { label: 'Main Driveway Gate', isOpen: gateIsOpen };
    }
    const door = doors.find((d) => d.id === id);
    if (!door) return null;
    door.isOpen = !door.isOpen;
    door.targetRot = door.isOpen ? door.openRot : door.closedRot;
    return { label: door.label, isOpen: door.isOpen };
  };

  const setAllDoorsOpen = (open: boolean) => {
    for (const d of doors) {
      d.isOpen = open;
      d.targetRot = open ? d.openRot : d.closedRot;
    }
    gateIsOpen = open;
    gateTargetX = open ? -9.5 : 0;
  };

  const areDoorsOpen = () => doors.some((d) => d.isOpen);

  const stepOperateAnimations = (dt: number): boolean => {
    let moving = false;
    for (const d of doors) {
      if (Math.abs(d.currentRot - d.targetRot) > 0.005) {
        d.currentRot = THREE.MathUtils.damp(d.currentRot, d.targetRot, 8.5, dt);
        d.leafGroup.rotation.y = d.currentRot;
        moving = true;
      } else {
        d.currentRot = d.targetRot;
        d.leafGroup.rotation.y = d.targetRot;
      }
    }
    if (Math.abs(gateCurX - gateTargetX) > 0.02) {
      gateCurX = THREE.MathUtils.damp(gateCurX, gateTargetX, 6.5, dt);
      slidingGateGroup.position.x = gateCurX;
      moving = true;
    } else {
      gateCurX = gateTargetX;
      slidingGateGroup.position.x = gateTargetX;
    }
    return moving;
  };

  const updateRoomElectricalState = (
    activeRoomId: string,
    togglesByRoom: Record<string, Record<string, boolean>>,
    simulationActive: boolean,
    _cutawayMode: string,
    hideAvatarInEyeView = false,
    isTourMode = false,
  ) => {
    for (const room of ROOM_SPECS) {
      const rb = roomBindings.get(room.id);
      if (!rb) continue;
      const roomToggles = togglesByRoom[room.id] ?? {};
      const lightsOn = simulationActive && (roomToggles.light ?? true);
      const tvOn = simulationActive && (roomToggles.tv ?? true);
      const acOn = simulationActive && (roomToggles.ac ?? false);

      rb.lightBulbs.forEach((m) => {
        m.emissiveIntensity = lightsOn ? 1.85 : 0.08;
      });
      rb.tvScreens.forEach((m) => {
        m.emissiveIntensity = tvOn ? 1.05 : 0.02;
        m.color.set(tvOn ? '#ffffff' : '#11161f');
      });
      rb.acLeds.forEach((m) => {
        m.emissiveIntensity = acOn ? 1.65 : 0.0;
      });
      rb.acLouvers.forEach((mesh) => {
        mesh.rotation.x = acOn ? 0.55 : 0.0;
      });
    }

    const activeRoom = ROOM_SPECS.find((r) => r.id === activeRoomId);
    const activeBinding = activeRoom ? roomBindings.get(activeRoom.id) : undefined;
    if (activeRoom && activeBinding && (simulationActive || isTourMode)) {
      roomSimLight.position.set(...activeBinding.lightCenter);
      if (simulationActive) {
        humanAvatarGroup.visible = !hideAvatarInEyeView;
        if (avatarCurrentPosture === 'walk') {
          setAvatarPoseState('walk', activeRoom.humanPos, activeRoom.humanRotY);
        }
        const activeLightOn = togglesByRoom[activeRoom.id]?.light ?? true;
        roomSimLight.intensity = activeLightOn ? (hideAvatarInEyeView ? 38 : 28) : 0;
      } else {
        humanAvatarGroup.visible = false;
        roomSimLight.intensity = 22;
      }
    } else {
      humanAvatarGroup.visible = false;
      roomSimLight.intensity = 0;
    }
  };

  let simClockSec = 0;
  const stepSimulationAnimations = (
    dt: number,
    togglesByRoom: Record<string, Record<string, boolean>>,
    simulationActive: boolean,
  ): boolean => {
    if (!simulationActive) return false;
    let anySpinning = false;
    simClockSec += dt;

    for (const room of ROOM_SPECS) {
      const rb = roomBindings.get(room.id);
      if (!rb || rb.fanRotors.length === 0) continue;
      const fanOn = togglesByRoom[room.id]?.fan ?? true;
      if (fanOn) {
        anySpinning = true;
        for (const rotor of rb.fanRotors) {
          rotor.rotation.y = (rotor.rotation.y + dt * 7.2) % (Math.PI * 2);
        }
      }
    }

    if (humanAvatarGroup.visible && avatarCurrentPosture === 'walk') {
      humanAvatarGroup.position.y = avatarBaseY + Math.sin(simClockSec * 2.2) * 0.03;
    }
    return anySpinning;
  };

  const updateAtmosphereVisuals = (params: AtmosphereVisualParams) => {
    skyDome.uniforms.uZenithColor.value.set(params.skyZenithHex);
    skyDome.uniforms.uHorizonColor.value.set(params.skyHorizonHex);
    skyDome.uniforms.uSunColor.value.set(params.sunGlowHex);
    skyDome.uniforms.uSunDir.value.copy(params.sunDir).normalize();
    skyDome.uniforms.uOvercast.value = params.overcast;
    skyDome.uniforms.uNightFactor.value = params.nightLightsFactor;
    skyDome.uniforms.uMistDensity.value = params.mistDensity;

    // Cloud deck
    cloudMat.color.set(params.cloudTintHex);
    cloudMat.opacity = params.cloudOpacity;
    const activeClouds = params.qualityTier === 'ultra' ? cloudData.length : 10;
    for (let i = 0; i < cloudData.length; i++) {
      cloudData[i].mesh.visible = i < activeClouds && params.cloudOpacity > 0.02;
    }

    // Rain visibility & streak count
    const showRain = params.rainIntensity > 0.03;
    rainLines.visible = showRain;
    rainMat.opacity = params.rainIntensity * 0.58;
    const activeStreaks =
      params.qualityTier === 'ultra'
        ? Math.round(MAX_RAIN_STREAKS * Math.min(1, params.rainIntensity + 0.15))
        : Math.round(180 * Math.min(1, params.rainIntensity + 0.15));
    rainGeo.setDrawRange(0, activeStreaks * 2);

    // Wetness PBR transformation (road, driveway, terrace, stone)
    const w = THREE.MathUtils.clamp(params.wetness, 0, 1);
    roadMat.roughness = THREE.MathUtils.lerp(0.88, 0.14, w);
    roadMat.envMapIntensity = THREE.MathUtils.lerp(0.7, 2.2, w) * params.envMapIntensity;
    sidewalkMat.roughness = THREE.MathUtils.lerp(0.88, 0.22, w);
    sidewalkMat.envMapIntensity = THREE.MathUtils.lerp(0.8, 1.75, w) * params.envMapIntensity;
    paverMat.roughness = THREE.MathUtils.lerp(0.84, 0.18, w);
    paverMat.envMapIntensity = THREE.MathUtils.lerp(0.85, 1.9, w) * params.envMapIntensity;
    mats.terraceTile.roughness = THREE.MathUtils.lerp(0.76, 0.22, w);
    mats.terraceTile.envMapIntensity = THREE.MathUtils.lerp(0.8, 1.65, w) * params.envMapIntensity;
    mats.extMain.roughness = THREE.MathUtils.lerp(0.82, 0.44, w * 0.7);
    mats.extAccent.roughness = THREE.MathUtils.lerp(0.78, 0.4, w * 0.7);
    puddleMat.opacity = w * 0.72;

    // Warm night/dusk architectural & street lights + subtle warm interior window glow
    const night = THREE.MathUtils.clamp(params.nightLightsFactor, 0, 1);
    streetLampGlowMat.emissiveIntensity = 0.15 + night * 2.5;
    gardenBollardGlowMat.emissiveIntensity = 0.2 + night * 2.1;
    sconceMat.emissiveIntensity = 0.25 + night * 1.9;
    parkedCar.headLightMat.emissiveIntensity = 0.25 + night * 1.45;
    parkedCar.tailLightMat.emissiveIntensity = 0.25 + night * 1.15;
    mats.glass.emissiveIntensity = night * 0.28;
    mats.shrineMat.emissiveIntensity = night * 0.12;
  };

  let atmoClockSec = 0;
  const stepAtmosphereAnimations = (
    dt: number,
    cloudSpeed: number,
    rainIntensity: number,
    windStrength: number,
    qualityTier: 'ultra' | 'balanced',
  ): boolean => {
    atmoClockSec += dt;
    let activeMotion = false;

    // 1) Cloud drift
    if (cloudMat.opacity > 0.03 && cloudSpeed > 0.05) {
      activeMotion = true;
      for (const c of cloudData) {
        if (!c.mesh.visible) continue;
        c.mesh.position.x += dt * cloudSpeed * c.speedMult * 1.8;
        if (c.mesh.position.x > 165) {
          c.mesh.position.x = -165;
        }
      }
    }

    // 2) Rain fall (zero-GC buffer update)
    if (rainLines.visible && rainIntensity > 0.03) {
      activeMotion = true;
      const posAttr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = qualityTier === 'ultra' ? MAX_RAIN_STREAKS : 180;
      const fallSpeed = 36 + windStrength * 14;
      const windX = -5.5 * windStrength;
      const windZ = -2.2 * windStrength;

      for (let i = 0; i < count; i++) {
        const idx = i * 6;
        let x = arr[idx] + windX * dt;
        let y = arr[idx + 1] - fallSpeed * dt;
        let z = arr[idx + 2] + windZ * dt;

        if (y < 0.2) {
          y = 40 + (i % 7) * 0.6;
          x = rainSeeds[i * 3];
          z = rainSeeds[i * 3 + 2];
        }
        arr[idx] = x;
        arr[idx + 1] = y;
        arr[idx + 2] = z;
        arr[idx + 3] = x + windX * 0.045;
        arr[idx + 4] = y - 1.9;
        arr[idx + 5] = z + windZ * 0.045;
      }
      posAttr.needsUpdate = true;
    }

    // 3) Foliage wind sway
    if (windStrength > 0.25) {
      activeMotion = true;
      const amp = 0.015 + windStrength * 0.042;
      const freq = 1.6 + windStrength * 1.8;
      for (const th of treeHandles) {
        th.crownGroup.rotation.z = Math.sin(atmoClockSec * freq + th.phase) * amp;
        th.crownGroup.rotation.x = Math.cos(atmoClockSec * (freq * 0.8) + th.phase) * amp * 0.7;
      }
    } else {
      for (const th of treeHandles) {
        th.crownGroup.rotation.z = 0;
        th.crownGroup.rotation.x = 0;
      }
    }

    return activeMotion;
  };

  const updateSunLightingState = (duskFactor: number) => {
    streetLampGlowMat.emissiveIntensity = 0.15 + duskFactor * 2.2;
    sconceMat.emissiveIntensity = 0.6 + duskFactor * 1.5;
  };

  const updateCostTowers = (rows: StageCostBreakdown[], selectedStageId: number) => {
    const maxCost = Math.max(...rows.map((r) => r.stageCost), 1);
    for (const tower of costTowers) {
      const row = rows.find((r) => r.stage.id === tower.stageId);
      if (!row) continue;
      const normalized = row.stageCost / maxCost;
      tower.targetHeight = 4.0 + normalized * 18.0;

      const isSelected = tower.stageId === selectedStageId;
      const barMat = tower.barMesh.material as THREE.MeshPhysicalMaterial;
      const capMat = tower.capMesh.material as THREE.MeshStandardMaterial;
      barMat.emissive.set(isSelected ? row.stage.accentColor : '#000000');
      barMat.emissiveIntensity = isSelected ? 0.35 : 0.0;
      capMat.emissiveIntensity = isSelected ? 1.2 : 0.35;
    }
  };

  const dispose = () => {
    const uniqueGeos = new Set<THREE.BufferGeometry>();
    const uniqueMats = new Set<THREE.Material>();
    const uniqueTex = new Set<THREE.Texture>();
    root.traverse((obj) => {
      if (
        (obj as THREE.Mesh).isMesh ||
        (obj as THREE.LineSegments).isLineSegments ||
        (obj as THREE.Points).isPoints
      ) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) uniqueGeos.add(mesh.geometry);
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => uniqueMats.add(m));
        } else if (mesh.material) {
          uniqueMats.add(mesh.material);
        }
      } else if ((obj as THREE.Sprite).isSprite) {
        const sprite = obj as THREE.Sprite;
        if (sprite.material) uniqueMats.add(sprite.material);
      }
    });
    uniqueMats.forEach((m) => {
      const matAny = m as unknown as Record<string, unknown>;
      for (const key of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'emissiveMap']) {
        const tex = matAny[key];
        if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
          uniqueTex.add(tex as THREE.Texture);
        }
      }
      m.dispose();
    });
    uniqueTex.forEach((t) => t.dispose());
    uniqueGeos.forEach((g) => g.dispose());
    geoCache.disposeAll();
  };

  activeGeoCache = null;

  return {
    root,
    siteGroup,
    neighborhoodGroup,
    blueprintMesh,
    stageGroups: {
      s1Excavation,
      s2Footings,
      s3Plinth,
      s4GroundStructure,
      s4GroundFurniture,
      s5GFSlab,
      s6FirstFloorStructure,
      s6FirstFloorFurniture,
      s6TerraceRoof,
      s7ElevationAccents,
    },
    dimensionsGroup,
    roomHighlightMesh,
    humanAvatarGroup,
    roomSimLight,
    walkEyeLight,
    cost3DGroup,
    costTowers,
    clickableRooms,
    clickableTowers,
    interactiveTargets,
    doors,
    materials: mats,
    applyPalette,
    applyRoomInteriorLook,
    updateRoomElectricalState,
    setAvatarPoseState,
    toggleDoorOrGate,
    setAllDoorsOpen,
    areDoorsOpen,
    stepOperateAnimations,
    stepSimulationAnimations,
    updateAtmosphereVisuals,
    stepAtmosphereAnimations,
    updateSunLightingState,
    updateCostTowers,
    dispose,
  };
}
