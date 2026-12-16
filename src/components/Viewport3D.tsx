import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AppMode,
  AtmosphereState,
  COLOR_PALETTES,
  CONSTRUCTION_STAGES,
  ClimateMode,
  ColorPalette,
  CutawayMode,
  ElevationPreset,
  GraphicsQualityMode,
  INTERACTIVE_POSE_SPOTS,
  InteractivePoseSpot,
  ROOM_SPECS,
  StageCostBreakdown,
  WalkPosture,
  computeAtmosphereState,
  detectRoomAtPosition,
} from '../data/houseSpecs';
import { AtmosphereVisualParams, HouseSceneHandles, buildHouseScene } from '../three/houseBuilder';
import { ProceduralTextureSet, createProceduralTextureSet } from '../three/proceduralTextures';
import {
  CinematicPipeline,
  createCinematicPipeline,
  createInteriorRectLights,
  createVolumetricSunbeams,
} from '../three/cinematicEffects';

export interface SnapshotPlate {
  id: string;
  title: string;
  subtitle: string;
  dataUrl: string;
}

export interface Viewport3DProps {
  mode: AppMode;
  cutawayMode: CutawayMode;
  elevationPreset: ElevationPreset;
  presetTrigger: number;
  palette: ColorPalette;
  activeStageId: number;
  activeRoomId: string;
  simulationActive: boolean;
  tourCameraStyle: 'overview' | 'walkthrough';
  roomInteriorLookIdxByRoom: Record<string, number>;
  electricalTogglesByRoom: Record<string, Record<string, boolean>>;
  showDimensions: boolean;
  showBlueprint: boolean;
  explodedAmount: number; // 0 to 1
  sunAzimuthDeg: number; // 0 to 360
  climate: ClimateMode;
  graphicsQuality: GraphicsQualityMode;
  autoOrbit?: boolean;
  costRows: StageCostBreakdown[];
  onSelectRoom: (roomId: string) => void;
  onSelectStage: (stageId: number) => void;
  onWalkRoomChange?: (roomId: string) => void;
  onPoseChange?: (posture: WalkPosture, spot: InteractivePoseSpot | null) => void;
  onInteractiveActionToast?: (message: string) => void;
  onToggleApplianceFrom3D?: (roomId: string, applianceId: string) => void;
  onDoorsOpenStateChange?: (anyOpen: boolean) => void;
  onCancelAutoOrbit?: () => void;
}

export interface Viewport3DHandle {
  captureSnapshots: () => SnapshotPlate[];
  setWalkMoveInput: (forward: number, strafe: number) => void;
  enterPoseSpot: (spotId: string) => void;
  standUpFromPose: () => void;
  toggleAllDoors: () => boolean;
  switchWalkFloor: (floor: 'Ground Floor' | 'First Floor') => void;
  teleportWalkToRoom: (roomId: string) => void;
}

const ELEVATION_CAMERAS: Record<
  ElevationPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  'iso-front': { pos: [33, 15.5, 64], target: [4.5, 8.2, 0.5] },
  'front-east': { pos: [6.5, 13.5, 70], target: [6.5, 8.0, 0] },
  'rear-west': { pos: [6.5, 14, -62], target: [6.5, 11, 0] },
  'side-south': { pos: [-62, 14, 0], target: [6.5, 11, 0] },
  'side-north': { pos: [72, 14, 0], target: [6.5, 11, 0] },
  'top-plan': { pos: [6.5, 72, 0.01], target: [6.5, 2, 0] },
  'aerial-drone': { pos: [54, 36, 56], target: [5.5, 8.5, 0] },
};

const EYE_HEIGHT_FT = 5.35;

interface WallBox2D {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

// Calibrated 2D wall colliders (0.7ft player buffer around masonry, leaving all doorways & arches open)
const GF_WALL_BOXES: WallBox2D[] = [
  // Exterior Rear Wall (z = -20.75)
  { x0: -9.8, x1: 22.8, z0: -21.5, z1: -19.95 },
  // Exterior South Wall (x = -9.25)
  { x0: -10.0, x1: -8.5, z0: -21.5, z1: 20.5 },
  // Exterior North Wall rear/mid (x = 22.25, z: -21.2..9.4)
  { x0: 21.5, x1: 23.0, z0: -21.2, z1: 9.6 },
  // Exterior Kitchen Front Wall (z = 20.125, x: -9.6..7.1)
  { x0: -9.8, x1: 7.4, z0: 19.35, z1: 20.85 },
  // Kitchen / Parking Partition (x = 6.75, z: 9.0..20.1)
  { x0: 6.05, x1: 7.45, z0: 8.9, z1: 20.4 },
  // G2 Wall (z = 9.0) split around Kitchen Arch [1.25..5.25] & Main Entrance Door [8.25..12.25]
  { x0: -9.6, x1: 1.55, z0: 8.35, z1: 9.65 },
  { x0: 4.95, x1: 8.55, z0: 8.35, z1: 9.65 },
  { x0: 11.95, x1: 22.6, z0: 8.35, z1: 9.65 },
  // G3 Wall (z = -8.75) split around Bed 1 Door [-8.75..-5.75], T1 [10.05..12.55], T2 [18.75..21.25]
  { x0: -9.6, x1: -8.45, z0: -9.35, z1: -8.15 },
  { x0: -6.05, x1: 10.35, z0: -9.35, z1: -8.15 },
  { x0: 12.25, x1: 19.05, z0: -9.35, z1: -8.15 },
  { x0: 20.95, x1: 22.6, z0: -9.35, z1: -8.15 },
  // GF Toilet Dividers
  { x0: 9.1, x1: 10.28, z0: -21.0, z1: -8.75 },
  { x0: 15.48, x1: 16.64, z0: -21.0, z1: -8.75 },
];

const FF_WALL_BOXES: WallBox2D[] = [
  // Exterior Rear Wall (z = -20.75)
  { x0: -9.8, x1: 22.8, z0: -21.5, z1: -19.95 },
  // Exterior South Wall (x = -9.25)
  { x0: -10.0, x1: -8.5, z0: -21.5, z1: 20.5 },
  // Exterior North Wall (x = 22.25, z: -21.2..14.4)
  { x0: 21.5, x1: 23.0, z0: -21.2, z1: 14.5 },
  // Exterior Front Bed 5 Wall (z = 20.125, x: -9.6..7.1)
  { x0: -9.8, x1: 7.4, z0: 19.35, z1: 20.85 },
  // Toilet 3 East Outer Wall (colX.B = 7.125, z: 9..20.1) + bridge to Bed 4 balcony wall (z = 14.25)
  { x0: 6.55, x1: 7.75, z0: 9.0, z1: 20.1 },
  { x0: 7.1, x1: 10.2, z0: 13.6, z1: 14.9 },
  // Front Balcony Glass Guardrail (z = 19.7, x: 9.8..22.5) + Side Balustrade (x = 22.3, z: 14.2..20)
  { x0: 9.5, x1: 22.8, z0: 19.05, z1: 20.4 },
  { x0: 21.65, x1: 23.0, z0: 14.0, z1: 20.2 },
  // G3 Wall (z = -8.75) split around Bed 2 Door, FF T1, FF T2
  { x0: -9.6, x1: -8.45, z0: -9.35, z1: -8.15 },
  { x0: -6.05, x1: 10.35, z0: -9.35, z1: -8.15 },
  { x0: 12.25, x1: 19.05, z0: -9.35, z1: -8.15 },
  { x0: 20.95, x1: 22.6, z0: -9.35, z1: -8.15 },
  // FF Toilet 1 & 2 Dividers
  { x0: 9.1, x1: 10.28, z0: -21.0, z1: -8.75 },
  { x0: 15.48, x1: 16.64, z0: -21.0, z1: -8.75 },
  // Bed 3 & Bed 4 Z Wall (x = 9.8125) split at Bed 3 Door [z: -7.95..-4.95] & Bed 4 Door [z: 4.25..7.25]
  { x0: 9.2, x1: 10.42, z0: -8.75, z1: -7.65 },
  { x0: 9.2, x1: 10.42, z0: -5.25, z1: 4.55 },
  { x0: 9.2, x1: 10.42, z0: 6.95, z1: 14.5 },
  // Bed 3 / Bed 4 Divider (z = 3.625, x: 9.8..22.25)
  { x0: 9.8, x1: 22.5, z0: 3.0, z1: 4.25 },
  // Balcony Wall (z = 14.25, x: 10..22.6) split at Balcony Glass Door [x: 13.5..19.2]
  { x0: 9.8, x1: 13.8, z0: 13.6, z1: 14.9 },
  { x0: 18.9, x1: 22.6, z0: 13.6, z1: 14.9 },
  // Bed 5 Wall G2 (z = 9.0, x: -9.25..9.8) split at Bed 5 Door [x: -3.25..-0.25]
  { x0: -9.6, x1: -2.95, z0: 8.4, z1: 9.6 },
  { x0: -0.55, x1: 10.0, z0: 8.4, z1: 9.6 },
  // Bed 5 / Toilet 3 Divider (x = 2.9375, z: 9.0..19.75) split at Toilet 3 Door [z: 10.4..12.9]
  { x0: 2.35, x1: 3.55, z0: 9.0, z1: 10.7 },
  { x0: 2.35, x1: 3.55, z0: 12.6, z1: 20.0 },
];

function isBlockedAt(x: number, z: number, floorY: number): boolean {
  if (floorY >= 10.5) {
    if (x < -9.0 || x > 22.0 || z < -20.2 || z > 19.6) return true;
    for (let i = 0; i < FF_WALL_BOXES.length; i++) {
      const b = FF_WALL_BOXES[i];
      if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) return true;
    }
    return false;
  }
  // Ground Floor + Driveway/Yard walkable area
  if (x < -23.5 || x > 23.5 || z < -23.5 || z > 26.2) return true;
  for (let i = 0; i < GF_WALL_BOXES.length; i++) {
    const b = GF_WALL_BOXES[i];
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) return true;
  }
  return false;
}

function computeFloorElevationAt(x: number, z: number, currentFloorY: number): number {
  if (currentFloorY >= 10.5) return 13.55;
  // Front entry steps connecting Parking (z>=12.2, y=0.25) to Hall (z<=9.0, y=3.0)
  if (x >= 7.6 && x <= 12.6 && z > 9.0 && z < 12.2) {
    const t = THREE.MathUtils.clamp((z - 9.0) / 3.2, 0, 1);
    return THREE.MathUtils.lerp(3.0, 0.25, t);
  }
  // Inside Ground Floor enclosed slab
  if (x >= -9.2 && x <= 22.2 && z >= -20.8 && z <= 20.0 && !(x >= 6.8 && z > 9.0)) {
    return 3.0;
  }
  // Covered Parking & Exterior Yard / Driveway
  return 0.25;
}

function getRoomSpawnPose(roomId: string): {
  pos: [number, number, number];
  floorY: number;
  yaw: number;
  pitch: number;
} {
  const room = ROOM_SPECS.find((r) => r.id === roomId) ?? ROOM_SPECS[0];
  const floorY = room.floor === 'First Floor' ? 13.55 : room.id === 'gf-parking' ? 0.25 : 3.0;
  const eyeX = room.humanPos[0];
  const eyeY = floorY + EYE_HEIGHT_FT;
  const eyeZ = room.humanPos[2];
  const dx = room.simCameraTarget[0] - eyeX;
  const dy = room.simCameraTarget[1] - eyeY;
  const dz = room.simCameraTarget[2] - eyeZ;
  const yaw = Math.atan2(-dx, -dz);
  const pitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.max(Math.hypot(dx, dz), 0.1)), -0.35, 0.25);
  return { pos: [eyeX, eyeY, eyeZ], floorY, yaw, pitch };
}

// Reusable math temporaries (Zero GC in loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _tgtColor = new THREE.Color();
const _tgtSunPos = new THREE.Vector3();
const _sunDirNorm = new THREE.Vector3();
const _doorWorldPos = new THREE.Vector3();
const _camForward = new THREE.Vector3();

function resolveQualityTier(
  requested: GraphicsQualityMode,
  isSoftwareGl: boolean,
  isMobileScreen: boolean,
): 'ultra' | 'balanced' {
  if (isSoftwareGl || requested === 'smooth') return 'balanced';
  if (requested === 'ultra') return 'ultra';
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const mem =
    typeof navigator !== 'undefined'
      ? (navigator as { deviceMemory?: number }).deviceMemory ?? 4
      : 4;
  if (isMobileScreen || cores <= 4 || mem <= 4) return 'balanced';
  return 'ultra';
}

function dampNum(
  cur: number,
  tgt: number,
  lambda: number,
  dt: number,
  instant: boolean,
): [number, boolean] {
  if (instant || Math.abs(cur - tgt) < 0.002) {
    return [tgt, false];
  }
  return [THREE.MathUtils.damp(cur, tgt, lambda, dt), true];
}

function dampColorHex(
  cur: THREE.Color,
  targetHex: string,
  lambda: number,
  dt: number,
  instant: boolean,
): boolean {
  _tgtColor.set(targetHex);
  const delta =
    Math.abs(cur.r - _tgtColor.r) +
    Math.abs(cur.g - _tgtColor.g) +
    Math.abs(cur.b - _tgtColor.b);
  if (instant || delta < 0.004) {
    cur.copy(_tgtColor);
    return false;
  }
  cur.r = THREE.MathUtils.damp(cur.r, _tgtColor.r, lambda, dt);
  cur.g = THREE.MathUtils.damp(cur.g, _tgtColor.g, lambda, dt);
  cur.b = THREE.MathUtils.damp(cur.b, _tgtColor.b, lambda, dt);
  return true;
}

export const Viewport3D = forwardRef<Viewport3DHandle, Viewport3DProps>(
  function Viewport3D(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;

    const [webglError, setWebglError] = useState<string | null>(null);
    const [sceneReady, setSceneReady] = useState(false);
    const [retryToken, setRetryToken] = useState(0);

    const engineRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      sunLight: THREE.DirectionalLight;
      hemiLight: THREE.HemisphereLight;
      rimLight: THREE.DirectionalLight;
      house: HouseSceneHandles;
      textures: ProceduralTextureSet;
      isSoftwareGl: boolean;
      qualityTier: 'ultra' | 'balanced';
      cameraGoalPos: THREE.Vector3 | null;
      cameraGoalTarget: THREE.Vector3 | null;
      walk: {
        active: boolean;
        x: number;
        y: number;
        z: number;
        floorY: number;
        yaw: number;
        pitch: number;
        posture: WalkPosture;
        spotId: string | null;
        kbForward: number;
        kbBack: number;
        kbLeft: number;
        kbRight: number;
        padForward: number;
        padStrafe: number;
        targetEyePos: THREE.Vector3 | null;
        targetYaw: number | null;
        targetPitch: number | null;
        suppressRoomTeleportFor: string | null;
        lastRoomId: string;
        onStairClimb: boolean;
      };
      requestRender: () => void;
      applyQualitySettings: (q: GraphicsQualityMode) => void;
      markAtmosphereDirty: () => void;
      applyVisibilityState: (
        mode: AppMode,
        cutaway: CutawayMode,
        stageId: number,
        roomId: string,
        showDim: boolean,
        showBp: boolean,
      ) => void;
      enterPoseSpot: (spotId: string) => void;
      standUpFromPose: () => void;
      teleportWalkToRoom: (roomId: string) => void;
      switchWalkFloor: (floor: 'Ground Floor' | 'First Floor') => void;
    } | null>(null);

    // Initialize WebGL Scene once (re-runs only on explicit retry)
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;
      setSceneReady(false);

      const isMobileScreen = Math.min(window.innerWidth, window.innerHeight) < 768;

      const createRenderer = (): THREE.WebGLRenderer | null => {
        const attempts: THREE.WebGLRendererParameters[] = [
          {
            antialias: !isMobileScreen,
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
          },
          {
            antialias: false,
            powerPreference: 'low-power',
            failIfMajorPerformanceCaveat: false,
          },
        ];

        for (const opts of attempts) {
          try {
            return new THREE.WebGLRenderer(opts);
          } catch {
            // Try next fallback configuration
          }
        }

        try {
          const canvas = document.createElement('canvas');
          const gl =
            canvas.getContext('webgl2', { antialias: false, failIfMajorPerformanceCaveat: false }) ||
            canvas.getContext('webgl', { antialias: false, failIfMajorPerformanceCaveat: false }) ||
            canvas.getContext('experimental-webgl', { antialias: false });
          if (gl) {
            return new THREE.WebGLRenderer({
              canvas,
              context: gl as WebGLRenderingContext,
              antialias: false,
            });
          }
        } catch {
          // Handled below
        }
        return null;
      };

      const renderer = createRenderer();
      if (!renderer) {
        setWebglError(
          'WebGL graphics context could not be initialized. Please reload or close other heavy 3D tabs.',
        );
        return;
      }

      setWebglError(null);

      const isSoftwareGl = (() => {
        try {
          const gl = renderer.getContext();
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
          const gpu = String(gl.getParameter(param) ?? '');
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return false;
        }
      })();

      let qualityTier = resolveQualityTier(
        propsRef.current.graphicsQuality,
        isSoftwareGl,
        isMobileScreen,
      );

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      const getMaxDpr = (tier: 'ultra' | 'balanced') =>
        isSoftwareGl
          ? 1
          : tier === 'ultra'
            ? isMobileScreen
              ? 1.75
              : 2
            : isMobileScreen
              ? 1.15
              : 1.35;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getMaxDpr(qualityTier)));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1));
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglError('3D graphics context was interrupted. Tap Retry below to restore.');
      };
      const handleContextRestored = () => {
        setWebglError(null);
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      const initAtmo = computeAtmosphereState(
        propsRef.current.sunAzimuthDeg,
        propsRef.current.climate,
      );
      scene.background = new THREE.Color(initAtmo.fogHex);
      scene.fog = new THREE.FogExp2(initAtmo.fogHex, initAtmo.fogDensity);

      let envMap: THREE.Texture | null = null;
      if (!isSoftwareGl) {
        try {
          const pmremGenerator = new THREE.PMREMGenerator(renderer);
          const roomEnv = new RoomEnvironment();
          envMap = pmremGenerator.fromScene(roomEnv, 0.04).texture;
          scene.environment = envMap;
          roomEnv.dispose();
          pmremGenerator.dispose();
        } catch {
          envMap = null;
        }
      }

      const computeResponsiveFov = (aspect: number) => {
        if (aspect >= 1.1) return 42;
        return Math.min(62, Math.max(42, 42 + (1.1 - aspect) * 34));
      };

      const initAspect = container.clientWidth / Math.max(container.clientHeight, 1);
      const camera = new THREE.PerspectiveCamera(
        computeResponsiveFov(initAspect),
        initAspect,
        0.35,
        380,
      );
      camera.position.set(33, 15.5, 64);

      renderer.domElement.style.touchAction = 'none';
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minDistance = 8;
      controls.maxDistance = 145;
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
      controls.target.set(4.5, 8.2, 0.5);
      controls.update();

      const hemiLight = new THREE.HemisphereLight(
        initAtmo.hemiSkyColor,
        initAtmo.hemiGroundColor,
        initAtmo.hemiIntensity,
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(initAtmo.sunColor, initAtmo.sunIntensity);
      sunLight.position.set(...initAtmo.sun.position);
      sunLight.castShadow = !isSoftwareGl;
      const getShadowSize = (tier: 'ultra' | 'balanced') =>
        isSoftwareGl ? 512 : tier === 'ultra' ? (isMobileScreen ? 1536 : 2048) : 1024;
      const initShadowSize = getShadowSize(qualityTier);
      sunLight.shadow.mapSize.set(initShadowSize, initShadowSize);
      sunLight.shadow.radius = qualityTier === 'ultra' ? 2.4 : 1.5;
      sunLight.shadow.camera.near = 6;
      sunLight.shadow.camera.far = 210;
      sunLight.shadow.camera.left = -46;
      sunLight.shadow.camera.right = 54;
      sunLight.shadow.camera.top = 50;
      sunLight.shadow.camera.bottom = -50;
      sunLight.shadow.bias = -0.00035;
      sunLight.shadow.normalBias = 0.02;
      sunLight.target.position.set(5, 5, 2);
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight(initAtmo.rimColor, initAtmo.rimIntensity);
      rimLight.position.set(-40, 28, -45);
      scene.add(rimLight);

      const bounceLight = new THREE.DirectionalLight('#dbeafe', 0.28);
      bounceLight.position.set(-34, 18, 42);
      scene.add(bounceLight);

      const textures = createProceduralTextureSet(renderer, () => requestRender());
      textures.setMaxAnisotropy(
        isSoftwareGl ? 1 : qualityTier === 'ultra' ? (isMobileScreen ? 4 : 8) : isMobileScreen ? 2 : 4,
      );
      const house = buildHouseScene(textures, isSoftwareGl);
      scene.add(house.root);

      // Volumetric sunbeams + soft RectAreaLight interior reflections + Ultra-tier EffectComposer
      const sunbeamRig = createVolumetricSunbeams();
      scene.add(sunbeamRig.group);
      const interiorRectRig = isSoftwareGl ? null : createInteriorRectLights();
      if (interiorRectRig) {
        scene.add(interiorRectRig.group);
      }

      let cinematicPipeline: CinematicPipeline | null = null;
      const syncComposerTier = (tier: 'ultra' | 'balanced') => {
        const wantComposer = !isSoftwareGl && tier === 'ultra';
        if (wantComposer && !cinematicPipeline) {
          cinematicPipeline = createCinematicPipeline(
            renderer,
            scene,
            camera,
            container.clientWidth,
            Math.max(container.clientHeight, 1),
            renderer.getPixelRatio(),
          );
        } else if (!wantComposer && cinematicPipeline) {
          cinematicPipeline.dispose();
          cinematicPipeline = null;
        }
      };
      syncComposerTier(qualityTier);

      try {
        renderer.compile(scene, camera);
      } catch {
        // Safe fallback if driver blocks eager pre-compile
      }

      const initSpawn = getRoomSpawnPose(propsRef.current.activeRoomId);
      const walk = {
        active: false,
        x: initSpawn.pos[0],
        y: initSpawn.pos[1],
        z: initSpawn.pos[2],
        floorY: initSpawn.floorY,
        yaw: initSpawn.yaw,
        pitch: initSpawn.pitch,
        posture: 'walk' as WalkPosture,
        spotId: null as string | null,
        kbForward: 0,
        kbBack: 0,
        kbLeft: 0,
        kbRight: 0,
        padForward: 0,
        padStrafe: 0,
        targetEyePos: null as THREE.Vector3 | null,
        targetYaw: null as number | null,
        targetPitch: null as number | null,
        suppressRoomTeleportFor: null as string | null,
        lastRoomId: propsRef.current.activeRoomId,
        onStairClimb: false,
      };

      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let firstFrameDone = false;
      let lastTickTime = performance.now();
      let disposed = false;

      let cameraGoalPos: THREE.Vector3 | null = null;
      let cameraGoalTarget: THREE.Vector3 | null = null;
      let currentExploded = 0;

      const curAtmo = {
        skyZenith: new THREE.Color(initAtmo.skyZenithHex),
        skyHorizon: new THREE.Color(initAtmo.skyHorizonHex),
        sunGlow: new THREE.Color(initAtmo.sunGlowHex),
        fogColor: new THREE.Color(initAtmo.fogHex),
        sunColor: new THREE.Color(initAtmo.sunColor),
        hemiSky: new THREE.Color(initAtmo.hemiSkyColor),
        hemiGround: new THREE.Color(initAtmo.hemiGroundColor),
        rimColor: new THREE.Color(initAtmo.rimColor),
        cloudTint: new THREE.Color(initAtmo.cloudTintHex),
        sunPos: new THREE.Vector3(...initAtmo.sun.position),
        fogDensity: initAtmo.fogDensity,
        sunIntensity: initAtmo.sunIntensity,
        hemiIntensity: initAtmo.hemiIntensity,
        rimIntensity: initAtmo.rimIntensity,
        envMapIntensity: initAtmo.envMapIntensity,
        exposure: initAtmo.exposure,
        cloudOpacity: initAtmo.cloudOpacity,
        cloudSpeed: initAtmo.cloudSpeed,
        overcast: initAtmo.overcast,
        rainIntensity: initAtmo.rainIntensity,
        windStrength: initAtmo.windStrength,
        wetness: initAtmo.wetness,
        nightLightsFactor: initAtmo.nightLightsFactor,
        mistDensity: initAtmo.climate === 'mist' ? 1 : initAtmo.climate === 'monsoon' ? 0.35 : 0.08,
      };
      let cachedAtmoKey = `${propsRef.current.sunAzimuthDeg}|${propsRef.current.climate}`;
      let targetAtmo: AtmosphereState = initAtmo;
      let atmosphereVisualsDirty = true;

      const atmoVisualParams: AtmosphereVisualParams = {
        sunDir: _sunDirNorm.copy(curAtmo.sunPos).normalize(),
        skyZenithHex: initAtmo.skyZenithHex,
        skyHorizonHex: initAtmo.skyHorizonHex,
        sunGlowHex: initAtmo.sunGlowHex,
        overcast: curAtmo.overcast,
        mistDensity: curAtmo.mistDensity,
        cloudOpacity: curAtmo.cloudOpacity,
        cloudTintHex: initAtmo.cloudTintHex,
        cloudSpeed: curAtmo.cloudSpeed,
        rainIntensity: curAtmo.rainIntensity,
        windStrength: curAtmo.windStrength,
        wetness: curAtmo.wetness,
        nightLightsFactor: curAtmo.nightLightsFactor,
        envMapIntensity: curAtmo.envMapIntensity,
        qualityTier,
      };

      const afterDraw = (cb: () => void, throttled = false) => {
        const delayMs = isSoftwareGl && throttled ? 320 : 16;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, delayMs);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!sync) {
          frameId = window.setTimeout(cb, delayMs);
          return;
        }
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, delayMs);
          }
        };
        frameId = window.setTimeout(poll, 8);
      };

      const standUpFromPose = () => {
        if (walk.posture === 'walk') return;
        const spot = INTERACTIVE_POSE_SPOTS.find((s) => s.id === walk.spotId);
        if (spot) {
          walk.floorY = spot.standExitPos[1];
          walk.targetEyePos = new THREE.Vector3(
            spot.standExitPos[0],
            spot.standExitPos[1] + EYE_HEIGHT_FT,
            spot.standExitPos[2],
          );
          house.setAvatarPoseState('walk', spot.standExitPos, walk.yaw);
        } else {
          walk.targetEyePos = new THREE.Vector3(walk.x, walk.floorY + EYE_HEIGHT_FT, walk.z);
        }
        walk.posture = 'walk';
        walk.spotId = null;
        walk.targetPitch = -0.02;
        propsRef.current.onPoseChange?.('walk', null);
        propsRef.current.onInteractiveActionToast?.('Standing — Free Walk Active');
        requestRender();
      };

      const enterPoseSpot = (spotId: string) => {
        const spot = INTERACTIVE_POSE_SPOTS.find((s) => s.id === spotId);
        if (!spot) return;
        const nextPosture: WalkPosture = spot.kind === 'bed' ? 'lay' : 'sit';
        walk.posture = nextPosture;
        walk.spotId = spot.id;
        walk.floorY = spot.standExitPos[1];
        walk.targetEyePos = new THREE.Vector3(...spot.eyePos);
        walk.targetYaw = spot.yaw;
        walk.targetPitch = spot.pitch;
        walk.onStairClimb = false;

        house.setAvatarPoseState(nextPosture, spot.avatarPos, spot.avatarRotY);

        if (propsRef.current.activeRoomId !== spot.roomId) {
          walk.suppressRoomTeleportFor = spot.roomId;
          walk.lastRoomId = spot.roomId;
          propsRef.current.onWalkRoomChange?.(spot.roomId);
        }
        propsRef.current.onPoseChange?.(nextPosture, spot);
        propsRef.current.onInteractiveActionToast?.(
          nextPosture === 'lay' ? `Lying on ${spot.label}` : `Seated on ${spot.label}`,
        );
        requestRender();
      };

      const teleportWalkToRoom = (roomId: string) => {
        const sp = getRoomSpawnPose(roomId);
        walk.posture = 'walk';
        walk.spotId = null;
        walk.onStairClimb = false;
        walk.floorY = sp.floorY;
        walk.targetEyePos = new THREE.Vector3(...sp.pos);
        walk.targetYaw = sp.yaw;
        walk.targetPitch = sp.pitch;
        walk.lastRoomId = roomId;
        const room = ROOM_SPECS.find((r) => r.id === roomId);
        if (room) {
          house.setAvatarPoseState('walk', room.humanPos, room.humanRotY);
        }
        propsRef.current.onPoseChange?.('walk', null);
        requestRender();
      };

      const switchWalkFloor = (floor: 'Ground Floor' | 'First Floor') => {
        const targetRoom = floor === 'First Floor' ? 'ff-lounge' : 'gf-hall';
        walk.posture = 'walk';
        walk.spotId = null;
        walk.onStairClimb = false;
        if (floor === 'First Floor') {
          walk.floorY = 13.55;
          walk.targetEyePos = new THREE.Vector3(-4.2, 13.55 + EYE_HEIGHT_FT, 6.2);
          walk.targetYaw = -Math.PI * 0.65;
          walk.targetPitch = -0.04;
        } else {
          walk.floorY = 3.0;
          walk.targetEyePos = new THREE.Vector3(-4.2, 3.0 + EYE_HEIGHT_FT, 6.2);
          walk.targetYaw = -Math.PI * 0.45;
          walk.targetPitch = -0.04;
        }
        walk.suppressRoomTeleportFor = targetRoom;
        walk.lastRoomId = targetRoom;
        propsRef.current.onWalkRoomChange?.(targetRoom);
        propsRef.current.onPoseChange?.('walk', null);
        propsRef.current.onInteractiveActionToast?.(
          floor === 'First Floor'
            ? 'Walked Upstairs to First Floor Lounge'
            : 'Walked Downstairs to Ground Floor Hall',
        );
        requestRender();
      };

      const requestRender = () => {
        if (disposed || document.hidden || renderer.getContext().isContextLost()) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame((now) => {
          if (disposed || renderer.getContext().isContextLost()) {
            renderBusy = false;
            return;
          }
          renderDirty = false;
          const dt = Math.min((now - lastTickTime) / 1000, 0.08);
          lastTickTime = now;

          let needsAnotherFrame = false;

          // 1) First-Person Eye-View Walkthrough OR Orbit Camera Transitions
          if (walk.active) {
            const forwardInput = THREE.MathUtils.clamp(
              walk.kbForward - walk.kbBack + walk.padForward,
              -1,
              1,
            );
            const strafeInput = THREE.MathUtils.clamp(
              walk.kbRight - walk.kbLeft + walk.padStrafe,
              -1,
              1,
            );
            const hasMoveInput =
              Math.abs(forwardInput) > 0.04 || Math.abs(strafeInput) > 0.04;

            // Walking immediately stands user up from chair/bed
            if (hasMoveInput && walk.posture !== 'walk') {
              standUpFromPose();
            }

            if (hasMoveInput && walk.posture === 'walk') {
              walk.targetEyePos = null;
              walk.targetYaw = null;
              walk.targetPitch = null;

              const speed = 11.5; // ft/s natural brisk indoor pace
              const fx = -Math.sin(walk.yaw);
              const fz = -Math.cos(walk.yaw);
              const rx = Math.cos(walk.yaw);
              const rz = -Math.sin(walk.yaw);

              let mx = fx * forwardInput + rx * strafeInput;
              let mz = fz * forwardInput + rz * strafeInput;
              const mag = Math.hypot(mx, mz);
              if (mag > 1) {
                mx /= mag;
                mz /= mag;
              }
              const stepX = mx * speed * dt;
              const stepZ = mz * speed * dt;

              // Sliding collision resolution X then Z
              const candX = walk.x + stepX;
              if (!isBlockedAt(candX, walk.z, walk.floorY)) {
                walk.x = candX;
              }
              const candZ = walk.z + stepZ;
              if (!isBlockedAt(walk.x, candZ, walk.floorY)) {
                walk.z = candZ;
              }

              // Dog-leg staircase climb/descent trigger along West stairwell (x: -9.0..-5.3, z: -4.2..5.5)
              if (walk.x >= -9.1 && walk.x <= -5.2 && walk.z >= -4.2 && walk.z <= 5.4) {
                if (!walk.onStairClimb && walk.z > 3.8 && stepZ < -0.01) {
                  walk.onStairClimb = true;
                }
                if (walk.onStairClimb) {
                  const prog = THREE.MathUtils.clamp((5.4 - walk.z) / 8.0, 0, 1);
                  const startingUpper = walk.floorY >= 10.5;
                  walk.floorY = startingUpper
                    ? THREE.MathUtils.lerp(13.55, 8.3, prog)
                    : THREE.MathUtils.lerp(3.0, 8.3, prog);
                  if (walk.z <= -2.2) {
                    const destFloor = startingUpper ? 'Ground Floor' : 'First Floor';
                    walk.onStairClimb = false;
                    switchWalkFloor(destFloor);
                  }
                }
              } else {
                walk.onStairClimb = false;
                const targetFloorY = computeFloorElevationAt(walk.x, walk.z, walk.floorY);
                walk.floorY = THREE.MathUtils.damp(walk.floorY, targetFloorY, 10, dt);
              }

              const targetY = walk.floorY + EYE_HEIGHT_FT;
              walk.y = THREE.MathUtils.damp(walk.y, targetY, 12, dt);

              // Auto-swing closed doors open gently when walking directly through their doorway
              for (const door of house.doors) {
                if (!door.isOpen) {
                  door.leafGroup.getWorldPosition(_doorWorldPos);
                  if (
                    Math.abs(walk.floorY - _doorWorldPos.y) < 5.0 &&
                    Math.hypot(walk.x - _doorWorldPos.x, walk.z - _doorWorldPos.z) < 2.25
                  ) {
                    door.isOpen = true;
                    door.targetRot = door.openRot;
                    propsRef.current.onDoorsOpenStateChange?.(true);
                    propsRef.current.onInteractiveActionToast?.(`Opened ${door.label}`);
                  }
                }
              }

              // Live room detection while walking across doorways
              const detected = detectRoomAtPosition(walk.x, walk.floorY, walk.z);
              if (detected !== walk.lastRoomId) {
                walk.lastRoomId = detected;
                walk.suppressRoomTeleportFor = detected;
                propsRef.current.onWalkRoomChange?.(detected);
              }

              needsAnotherFrame = true;
            } else if (walk.targetEyePos) {
              // Smooth camera glide to pose spot / room teleport
              if (isSoftwareGl) {
                walk.x = walk.targetEyePos.x;
                walk.y = walk.targetEyePos.y;
                walk.z = walk.targetEyePos.z;
                if (walk.targetYaw !== null) walk.yaw = walk.targetYaw;
                if (walk.targetPitch !== null) walk.pitch = walk.targetPitch;
                walk.targetEyePos = null;
                walk.targetYaw = null;
                walk.targetPitch = null;
              } else {
                walk.x = THREE.MathUtils.damp(walk.x, walk.targetEyePos.x, 7.5, dt);
                walk.y = THREE.MathUtils.damp(walk.y, walk.targetEyePos.y, 7.5, dt);
                walk.z = THREE.MathUtils.damp(walk.z, walk.targetEyePos.z, 7.5, dt);
                if (walk.targetYaw !== null) {
                  // Shortest angular delta wrap
                  let diff = ((walk.targetYaw - walk.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
                  if (diff < -Math.PI) diff += Math.PI * 2;
                  walk.yaw += diff * (1 - Math.exp(-7.5 * dt));
                }
                if (walk.targetPitch !== null) {
                  walk.pitch = THREE.MathUtils.damp(walk.pitch, walk.targetPitch, 7.5, dt);
                }

                const distSq =
                  (walk.x - walk.targetEyePos.x) ** 2 +
                  (walk.y - walk.targetEyePos.y) ** 2 +
                  (walk.z - walk.targetEyePos.z) ** 2;
                if (distSq < 0.008) {
                  walk.x = walk.targetEyePos.x;
                  walk.y = walk.targetEyePos.y;
                  walk.z = walk.targetEyePos.z;
                  if (walk.targetYaw !== null) walk.yaw = walk.targetYaw;
                  if (walk.targetPitch !== null) walk.pitch = walk.targetPitch;
                  walk.targetEyePos = null;
                  walk.targetYaw = null;
                  walk.targetPitch = null;
                } else {
                  needsAnotherFrame = true;
                }
              }
            }

            camera.position.set(walk.x, walk.y, walk.z);
            camera.rotation.order = 'YXZ';
            camera.rotation.set(walk.pitch, walk.yaw, 0);

            // Keep comfortable Eye-View fill light gently near player indoors
            house.walkEyeLight.position.set(walk.x, walk.y + 1.4, walk.z);
            house.walkEyeLight.intensity = walk.floorY >= 1.5 ? 10.5 : 3.0;
          } else {
            house.walkEyeLight.intensity = 0;

            if (engineRef.current?.cameraGoalPos && engineRef.current?.cameraGoalTarget) {
              const gPos = engineRef.current.cameraGoalPos;
              const gTgt = engineRef.current.cameraGoalTarget;
              if (isSoftwareGl) {
                camera.position.copy(gPos);
                controls.target.copy(gTgt);
                engineRef.current.cameraGoalPos = null;
                engineRef.current.cameraGoalTarget = null;
              } else {
                const lambda = 6.5;
                camera.position.x = THREE.MathUtils.damp(camera.position.x, gPos.x, lambda, dt);
                camera.position.y = THREE.MathUtils.damp(camera.position.y, gPos.y, lambda, dt);
                camera.position.z = THREE.MathUtils.damp(camera.position.z, gPos.z, lambda, dt);
                controls.target.x = THREE.MathUtils.damp(controls.target.x, gTgt.x, lambda, dt);
                controls.target.y = THREE.MathUtils.damp(controls.target.y, gTgt.y, lambda, dt);
                controls.target.z = THREE.MathUtils.damp(controls.target.z, gTgt.z, lambda, dt);

                if (
                  camera.position.distanceTo(gPos) < 0.08 &&
                  controls.target.distanceTo(gTgt) < 0.08
                ) {
                  camera.position.copy(gPos);
                  controls.target.copy(gTgt);
                  engineRef.current.cameraGoalPos = null;
                  engineRef.current.cameraGoalTarget = null;
                } else {
                  needsAnotherFrame = true;
                }
              }
            }
            const shouldAutoOrbit =
              Boolean(propsRef.current.autoOrbit) &&
              propsRef.current.mode === 'model' &&
              !isSoftwareGl &&
              !engineRef.current?.cameraGoalPos;
            controls.autoRotate = shouldAutoOrbit;
            controls.autoRotateSpeed = 0.65;
            if (shouldAutoOrbit) {
              needsAnotherFrame = true;
            }
            controls.update();
          }

          // 2) Smooth Exploded View Layer Separation
          const targetExploded = walk.active ? 0 : propsRef.current.explodedAmount;
          if (Math.abs(currentExploded - targetExploded) > 0.002) {
            currentExploded = isSoftwareGl
              ? targetExploded
              : THREE.MathUtils.damp(currentExploded, targetExploded, 7.0, dt);
            needsAnotherFrame = !isSoftwareGl;
          } else {
            currentExploded = targetExploded;
          }
          const sg = house.stageGroups;
          sg.s5GFSlab.position.y = currentExploded * 5.0;
          sg.s6FirstFloorStructure.position.y = currentExploded * 11.0;
          sg.s6FirstFloorFurniture.position.y = currentExploded * 11.0;
          sg.s6TerraceRoof.position.y = currentExploded * 21.0;
          sg.s7ElevationAccents.position.y = currentExploded * 7.0;

          // 3) Smooth 3D Cost Tower Height Damping
          if (house.cost3DGroup.visible) {
            for (const tower of house.costTowers) {
              const curH = tower.barMesh.scale.y;
              if (Math.abs(curH - tower.targetHeight) > 0.03) {
                const nextH = isSoftwareGl
                  ? tower.targetHeight
                  : THREE.MathUtils.damp(curH, tower.targetHeight, 8.0, dt);
                tower.barMesh.scale.y = nextH;
                tower.capMesh.position.y = tower.baseY + nextH + 0.2;
                if (!isSoftwareGl) needsAnotherFrame = true;
              } else {
                tower.barMesh.scale.y = tower.targetHeight;
                tower.capMesh.position.y = tower.baseY + tower.targetHeight + 0.2;
              }
            }
          }

          // 4) Smooth Climate & Time-of-Day Atmosphere Interpolation
          const nextAtmoKey = `${propsRef.current.sunAzimuthDeg}|${propsRef.current.climate}`;
          if (nextAtmoKey !== cachedAtmoKey) {
            cachedAtmoKey = nextAtmoKey;
            targetAtmo = computeAtmosphereState(
              propsRef.current.sunAzimuthDeg,
              propsRef.current.climate,
            );
            atmosphereVisualsDirty = true;
          }

          let atmoTransitioning = false;
          const atmoLambda = 4.2;
          const instantAtmo = isSoftwareGl;
          if (dampColorHex(curAtmo.skyZenith, targetAtmo.skyZenithHex, atmoLambda, dt, instantAtmo))
            atmoTransitioning = true;
          if (dampColorHex(curAtmo.skyHorizon, targetAtmo.skyHorizonHex, atmoLambda, dt, instantAtmo))
            atmoTransitioning = true;
          if (dampColorHex(curAtmo.sunGlow, targetAtmo.sunGlowHex, atmoLambda, dt, instantAtmo))
            atmoTransitioning = true;
          if (dampColorHex(curAtmo.fogColor, targetAtmo.fogHex, atmoLambda, dt, instantAtmo))
            atmoTransitioning = true;
          if (dampColorHex(curAtmo.sunColor, targetAtmo.sunColor, atmoLambda, dt, instantAtmo))
            atmoTransitioning = true;
          if (dampColorHex(curAtmo.hemiSky, targetAtmo.hemiSkyColor, atmoLambda, dt, instantAtmo))
            atmoTransitioning = true;
          if (dampColorHex(curAtmo.hemiGround, targetAtmo.hemiGroundColor, atmoLambda, dt, instantAtmo))
            atmoTransitioning = true;
          if (dampColorHex(curAtmo.rimColor, targetAtmo.rimColor, atmoLambda, dt, instantAtmo))
            atmoTransitioning = true;
          if (dampColorHex(curAtmo.cloudTint, targetAtmo.cloudTintHex, atmoLambda, dt, instantAtmo))
            atmoTransitioning = true;

          _tgtSunPos.set(...targetAtmo.sun.position);
          if (instantAtmo || curAtmo.sunPos.distanceToSquared(_tgtSunPos) < 0.01) {
            curAtmo.sunPos.copy(_tgtSunPos);
          } else {
            curAtmo.sunPos.x = THREE.MathUtils.damp(curAtmo.sunPos.x, _tgtSunPos.x, 5.2, dt);
            curAtmo.sunPos.y = THREE.MathUtils.damp(curAtmo.sunPos.y, _tgtSunPos.y, 5.2, dt);
            curAtmo.sunPos.z = THREE.MathUtils.damp(curAtmo.sunPos.z, _tgtSunPos.z, 5.2, dt);
            atmoTransitioning = true;
          }

          let c: boolean;
          [curAtmo.fogDensity, c] = dampNum(curAtmo.fogDensity, targetAtmo.fogDensity, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.sunIntensity, c] = dampNum(curAtmo.sunIntensity, targetAtmo.sunIntensity, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.hemiIntensity, c] = dampNum(curAtmo.hemiIntensity, targetAtmo.hemiIntensity, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.rimIntensity, c] = dampNum(curAtmo.rimIntensity, targetAtmo.rimIntensity, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.envMapIntensity, c] = dampNum(curAtmo.envMapIntensity, targetAtmo.envMapIntensity, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.exposure, c] = dampNum(curAtmo.exposure, targetAtmo.exposure, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.cloudOpacity, c] = dampNum(curAtmo.cloudOpacity, targetAtmo.cloudOpacity, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.cloudSpeed, c] = dampNum(curAtmo.cloudSpeed, targetAtmo.cloudSpeed, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.overcast, c] = dampNum(curAtmo.overcast, targetAtmo.overcast, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.rainIntensity, c] = dampNum(curAtmo.rainIntensity, targetAtmo.rainIntensity, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.windStrength, c] = dampNum(curAtmo.windStrength, targetAtmo.windStrength, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.wetness, c] = dampNum(curAtmo.wetness, targetAtmo.wetness, 3.0, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          [curAtmo.nightLightsFactor, c] = dampNum(curAtmo.nightLightsFactor, targetAtmo.nightLightsFactor, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;
          const targetMist =
            targetAtmo.climate === 'mist' ? 1 : targetAtmo.climate === 'monsoon' ? 0.35 : 0.08;
          [curAtmo.mistDensity, c] = dampNum(curAtmo.mistDensity, targetMist, atmoLambda, dt, instantAtmo);
          if (c) atmoTransitioning = true;

          if (atmoTransitioning || atmosphereVisualsDirty) {
            atmosphereVisualsDirty = false;
            (scene.background as THREE.Color).copy(curAtmo.fogColor);
            if (scene.fog instanceof THREE.FogExp2) {
              scene.fog.color.copy(curAtmo.fogColor);
              scene.fog.density = curAtmo.fogDensity;
            }
            sunLight.position.copy(curAtmo.sunPos);
            sunLight.color.copy(curAtmo.sunColor);
            sunLight.intensity = curAtmo.sunIntensity;
            hemiLight.color.copy(curAtmo.hemiSky);
            hemiLight.groundColor.copy(curAtmo.hemiGround);
            hemiLight.intensity = curAtmo.hemiIntensity;
            rimLight.color.copy(curAtmo.rimColor);
            rimLight.intensity = curAtmo.rimIntensity;
            renderer.toneMappingExposure = curAtmo.exposure;
            scene.environmentIntensity = curAtmo.envMapIntensity;

            atmoVisualParams.sunDir.copy(curAtmo.sunPos).normalize();
            atmoVisualParams.skyZenithHex = `#${curAtmo.skyZenith.getHexString()}`;
            atmoVisualParams.skyHorizonHex = `#${curAtmo.skyHorizon.getHexString()}`;
            atmoVisualParams.sunGlowHex = `#${curAtmo.sunGlow.getHexString()}`;
            atmoVisualParams.overcast = curAtmo.overcast;
            atmoVisualParams.mistDensity = curAtmo.mistDensity;
            atmoVisualParams.cloudOpacity = curAtmo.cloudOpacity;
            atmoVisualParams.cloudTintHex = `#${curAtmo.cloudTint.getHexString()}`;
            atmoVisualParams.cloudSpeed = curAtmo.cloudSpeed;
            atmoVisualParams.rainIntensity = curAtmo.rainIntensity;
            atmoVisualParams.windStrength = curAtmo.windStrength;
            atmoVisualParams.wetness = curAtmo.wetness;
            atmoVisualParams.nightLightsFactor = curAtmo.nightLightsFactor;
            atmoVisualParams.envMapIntensity = curAtmo.envMapIntensity;
            atmoVisualParams.qualityTier = qualityTier;
            house.updateAtmosphereVisuals(atmoVisualParams);
          }
          if (atmoTransitioning && !isSoftwareGl) {
            needsAnotherFrame = true;
          }

          // 5) Step Weather Motion (Rain, Clouds, Foliage Sway)
          const weatherMoving = house.stepAtmosphereAnimations(
            dt,
            curAtmo.cloudSpeed,
            curAtmo.rainIntensity,
            curAtmo.windStrength,
            qualityTier,
          );
          if (weatherMoving && !isSoftwareGl) {
            needsAnotherFrame = true;
          }

          // 6) Step Doors & Main Gate Swing/Slide + Room Electrical Simulations
          const operateMoving = house.stepOperateAnimations(dt);
          if (operateMoving && !isSoftwareGl) {
            needsAnotherFrame = true;
          }

          const simActive =
            propsRef.current.mode === 'tour' && propsRef.current.simulationActive;
          const spinning = house.stepSimulationAnimations(
            dt,
            propsRef.current.electricalTogglesByRoom,
            simActive,
          );
          if (spinning || (simActive && !isSoftwareGl)) {
            needsAnotherFrame = true;
          }

          // 7) Update 100D/8D Volumetric Sunbeams, Interior Softboxes & Cinematic Post-Processing
          const clearFactor = Math.max(0, 1 - curAtmo.overcast * 1.15) * (1 - curAtmo.nightLightsFactor * 0.85);
          sunbeamRig.update(
            atmoVisualParams.sunDir,
            qualityTier === 'ultra' && !isSoftwareGl && propsRef.current.mode !== 'stages'
              ? clearFactor * (0.45 + curAtmo.sunIntensity * 0.25)
              : 0,
            atmoVisualParams.sunGlowHex,
          );
          if (interiorRectRig) {
            const gfLights = !simActive || (propsRef.current.electricalTogglesByRoom['gf-hall']?.light ?? true);
            const ffLights = !simActive || (propsRef.current.electricalTogglesByRoom['ff-lounge']?.light ?? true);
            interiorRectRig.update(
              gfLights,
              ffLights,
              curAtmo.nightLightsFactor,
              qualityTier === 'ultra' && propsRef.current.mode !== 'stages',
            );
          }

          if (cinematicPipeline && qualityTier === 'ultra' && !isSoftwareGl) {
            const sunsetFactor =
              propsRef.current.sunAzimuthDeg >= 195 && propsRef.current.sunAzimuthDeg <= 315
                ? 1
                : curAtmo.nightLightsFactor * 0.5;
            cinematicPipeline.updateAtmosphere(sunsetFactor, curAtmo.nightLightsFactor);
            cinematicPipeline.render();
          } else {
            renderer.render(scene, camera);
          }
          if (!firstFrameDone) {
            firstFrameDone = true;
            setSceneReady(true);
          }

          const done = () => {
            renderBusy = false;
            if (renderDirty || needsAnotherFrame) {
              requestRender();
            }
          };

          const softwareIdleLoop =
            isSoftwareGl &&
            needsAnotherFrame &&
            !renderDirty &&
            !engineRef.current?.cameraGoalPos &&
            !walk.targetEyePos &&
            Math.abs(walk.kbForward - walk.kbBack + walk.padForward) <= 0.04 &&
            Math.abs(walk.kbRight - walk.kbLeft + walk.padStrafe) <= 0.04;
          if (isSoftwareGl) afterDraw(done, softwareIdleLoop);
          else done();
        });
      };

      const applyVisibilityState = (
        mode: AppMode,
        cutaway: CutawayMode,
        stageId: number,
        roomId: string,
        showDim: boolean,
        showBp: boolean,
      ) => {
        const sg = house.stageGroups;
        const isFirstPersonWalk =
          mode === 'tour' &&
          propsRef.current.simulationActive &&
          propsRef.current.tourCameraStyle === 'walkthrough';

        // Keep structural cyan/amber coding strictly for Build Stages & RCC Frame so exterior views stay photorealistic
        const showStructuralColors = mode === 'stages' || cutaway === 'structural';
        house.materials.roofBeamMat.color.set(showStructuralColors ? '#0284c7' : '#e2e6ec');
        house.materials.plinthBeamMat.color.set(showStructuralColors ? '#d97706' : '#c8c3ba');

        house.dimensionsGroup.visible = showDim && !isFirstPersonWalk;
        house.blueprintMesh.visible = showBp || (mode === 'stages' && stageId <= 3);
        house.cost3DGroup.visible = mode === 'cost';

        if (mode === 'stages') {
          sg.s1Excavation.visible = stageId >= 1;
          sg.s2Footings.visible = stageId >= 2;
          sg.s3Plinth.visible = stageId >= 3;
          sg.s4GroundStructure.visible = stageId >= 4;
          sg.s4GroundFurniture.visible = stageId >= 7;
          sg.s5GFSlab.visible = stageId >= 5;
          sg.s6FirstFloorStructure.visible = stageId >= 6;
          sg.s6FirstFloorFurniture.visible = stageId >= 7;
          sg.s6TerraceRoof.visible = stageId >= 6;
          sg.s7ElevationAccents.visible = stageId >= 7;
          house.roomHighlightMesh.visible = false;
          return;
        }

        sg.s1Excavation.visible = cutaway === 'structural';
        sg.s2Footings.visible = cutaway === 'structural';
        sg.s3Plinth.visible = true;

        // Inside true Eye-View walkthrough, keep ceilings/roof/stairs overhead!
        const effectiveCutaway = isFirstPersonWalk
          ? 'full'
          : mode === 'tour'
            ? ROOM_SPECS.find((r) => r.id === roomId)?.cutawayMode ?? cutaway
            : cutaway;

        if (effectiveCutaway === 'gf-open') {
          sg.s4GroundStructure.visible = true;
          sg.s4GroundFurniture.visible = true;
          sg.s5GFSlab.visible = false;
          sg.s6FirstFloorStructure.visible = false;
          sg.s6FirstFloorFurniture.visible = false;
          sg.s6TerraceRoof.visible = false;
          sg.s7ElevationAccents.visible = false;
        } else if (effectiveCutaway === 'ff-open') {
          sg.s4GroundStructure.visible = true;
          sg.s4GroundFurniture.visible = true;
          sg.s5GFSlab.visible = true;
          sg.s6FirstFloorStructure.visible = true;
          sg.s6FirstFloorFurniture.visible = true;
          sg.s6TerraceRoof.visible = false;
          sg.s7ElevationAccents.visible = false;
        } else if (effectiveCutaway === 'structural') {
          sg.s4GroundStructure.visible = true;
          sg.s4GroundFurniture.visible = false;
          sg.s5GFSlab.visible = true;
          sg.s6FirstFloorStructure.visible = true;
          sg.s6FirstFloorFurniture.visible = false;
          sg.s6TerraceRoof.visible = false;
          sg.s7ElevationAccents.visible = false;
        } else {
          sg.s4GroundStructure.visible = true;
          sg.s4GroundFurniture.visible = true;
          sg.s5GFSlab.visible = true;
          sg.s6FirstFloorStructure.visible = true;
          sg.s6FirstFloorFurniture.visible = true;
          sg.s6TerraceRoof.visible = true;
          sg.s7ElevationAccents.visible = true;
        }

        if (mode === 'tour' && !isFirstPersonWalk) {
          const r = ROOM_SPECS.find((item) => item.id === roomId);
          if (r) {
            house.roomHighlightMesh.visible = true;
            house.roomHighlightMesh.position.set(...r.highlightBox.center);
            house.roomHighlightMesh.scale.set(...r.highlightBox.size);
          } else {
            house.roomHighlightMesh.visible = false;
          }
        } else {
          house.roomHighlightMesh.visible = false;
        }
      };

      const onControlsStart = () => {
        if (engineRef.current) {
          engineRef.current.cameraGoalPos = null;
          engineRef.current.cameraGoalTarget = null;
        }
        if (propsRef.current.autoOrbit) {
          propsRef.current.onCancelAutoOrbit?.();
        }
      };
      const onControlsChange = () => requestRender();
      controls.addEventListener('start', onControlsStart);
      controls.addEventListener('change', onControlsChange);

      // Keyboard WASD / Arrow Walk + E Interact + Space/Esc Stand Up
      const onKeyDown = (e: KeyboardEvent) => {
        if (!walk.active) return;
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        const k = e.key.toLowerCase();
        if (k === 'w' || e.key === 'ArrowUp') {
          walk.kbForward = 1;
          requestRender();
        } else if (k === 's' || e.key === 'ArrowDown') {
          walk.kbBack = 1;
          requestRender();
        } else if (k === 'a' || e.key === 'ArrowLeft') {
          walk.kbLeft = 1;
          requestRender();
        } else if (k === 'd' || e.key === 'ArrowRight') {
          walk.kbRight = 1;
          requestRender();
        } else if (k === ' ' || e.key === 'Escape') {
          if (walk.posture !== 'walk') {
            e.preventDefault();
            standUpFromPose();
          }
        } else if (k === 'e') {
          // Interact with nearest door or furniture spot within 7.5 ft
          let bestDoorId: string | null = null;
          let bestDist = 7.5;
          for (const d of house.doors) {
            d.leafGroup.getWorldPosition(_doorWorldPos);
            if (Math.abs(walk.floorY - _doorWorldPos.y) < 5.0) {
              const dist = Math.hypot(walk.x - _doorWorldPos.x, walk.z - _doorWorldPos.z);
              if (dist < bestDist) {
                bestDist = dist;
                bestDoorId = d.id;
              }
            }
          }
          if (bestDoorId) {
            const res = house.toggleDoorOrGate(bestDoorId);
            if (res) {
              propsRef.current.onDoorsOpenStateChange?.(house.areDoorsOpen());
              propsRef.current.onInteractiveActionToast?.(
                `${res.isOpen ? 'Opened' : 'Closed'} ${res.label}`,
              );
              requestRender();
            }
            return;
          }
          const nearSpot = INTERACTIVE_POSE_SPOTS.find(
            (s) =>
              Math.abs(s.standExitPos[1] - walk.floorY) < 4.5 &&
              Math.hypot(s.avatarPos[0] - walk.x, s.avatarPos[2] - walk.z) < 8.5,
          );
          if (nearSpot) {
            enterPoseSpot(nearSpot.id);
          }
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if (k === 'w' || e.key === 'ArrowUp') walk.kbForward = 0;
        else if (k === 's' || e.key === 'ArrowDown') walk.kbBack = 0;
        else if (k === 'a' || e.key === 'ArrowLeft') walk.kbLeft = 0;
        else if (k === 'd' || e.key === 'ArrowRight') walk.kbRight = 0;
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      // Raycasting + Eye-View 360° Pointer Look
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;
      let lookPointerId: number | null = null;
      let lastLookX = 0;
      let lastLookY = 0;

      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
        if (walk.active && lookPointerId === null) {
          lookPointerId = e.pointerId;
          lastLookX = e.clientX;
          lastLookY = e.clientY;
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!walk.active || lookPointerId !== e.pointerId) return;
        const dx = e.clientX - lastLookX;
        const dy = e.clientY - lastLookY;
        lastLookX = e.clientX;
        lastLookY = e.clientY;
        const sens = e.pointerType === 'touch' ? 0.0052 : 0.0034;
        walk.yaw -= dx * sens;
        walk.pitch = THREE.MathUtils.clamp(walk.pitch - dy * sens, -1.22, 1.15);
        walk.targetYaw = null;
        walk.targetPitch = null;
        requestRender();
      };

      const clearLookPointer = (e: PointerEvent) => {
        if (lookPointerId === e.pointerId) {
          lookPointerId = null;
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        clearLookPointer(e);
        const tapSlop = e.pointerType === 'touch' ? 12 : 6;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > tapSlop) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        if (propsRef.current.mode === 'cost') {
          raycaster.layers.set(1);
          const hits = raycaster.intersectObjects(house.clickableTowers, false);
          if (hits.length > 0 && hits[0].object.userData.stageId) {
            propsRef.current.onSelectStage(hits[0].object.userData.stageId);
          }
          return;
        }

        // In First-Person Eye View, raycast Layer 2 (doors, gate, beds, chairs, fans, TVs, ACs, lights)
        if (walk.active) {
          raycaster.layers.set(2);
          const hits = raycaster.intersectObjects(house.interactiveTargets, false);
          if (hits.length > 0) {
            const ud = hits[0].object.userData;
            if (ud.interactiveType === 'door' || ud.interactiveType === 'gate') {
              const targetId = ud.doorId || ud.interactiveId;
              if (targetId) {
                const res = house.toggleDoorOrGate(targetId);
                if (res) {
                  propsRef.current.onDoorsOpenStateChange?.(house.areDoorsOpen());
                  propsRef.current.onInteractiveActionToast?.(
                    `${res.isOpen ? 'Opened' : 'Closed'} ${res.label}`,
                  );
                  requestRender();
                }
                return;
              }
            }
            if (ud.interactiveType === 'pose' && ud.poseId) {
              enterPoseSpot(ud.poseId);
              return;
            }
            if (ud.interactiveType === 'appliance' && ud.roomId && ud.applianceId) {
              propsRef.current.onToggleApplianceFrom3D?.(ud.roomId, ud.applianceId);
              propsRef.current.onInteractiveActionToast?.(ud.interactiveLabel || 'Toggled Appliance');
              requestRender();
              return;
            }
          }
          return;
        }

        raycaster.layers.set(1);
        const hits = raycaster.intersectObjects(house.clickableRooms, false);
        if (hits.length > 0 && hits[0].object.userData.roomId) {
          propsRef.current.onSelectRoom(hits[0].object.userData.roomId);
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointercancel', clearLookPointer);

      let lastResizeW = container.clientWidth;
      let lastResizeH = Math.max(container.clientHeight, 1);
      let lastResizeDpr = renderer.getPixelRatio();

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth;
        const h = Math.max(container.clientHeight, 1);
        const dpr = renderer.getPixelRatio();
        if (w <= 0 || h <= 0) return;
        if (w === lastResizeW && h === lastResizeH && dpr === lastResizeDpr) return;
        lastResizeW = w;
        lastResizeH = h;
        lastResizeDpr = dpr;

        const aspect = w / h;
        camera.aspect = aspect;
        camera.fov = computeResponsiveFov(aspect);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        cinematicPipeline?.setSize(w, h, dpr);
        // Synchronously paint resized backbuffer so toggling Header/Dock never flashes blank canvas
        if (firstFrameDone && !disposed && !renderer.getContext().isContextLost()) {
          if (cinematicPipeline && qualityTier === 'ultra' && !isSoftwareGl) {
            cinematicPipeline.render();
          } else {
            renderer.render(scene, camera);
          }
        } else {
          requestRender();
        }
      };
      window.addEventListener('resize', handleResize);
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      const applyQualitySettings = (requested: GraphicsQualityMode) => {
        qualityTier = resolveQualityTier(requested, isSoftwareGl, isMobileScreen);
        if (engineRef.current) {
          engineRef.current.qualityTier = qualityTier;
        }
        const dpr = Math.min(window.devicePixelRatio || 1, getMaxDpr(qualityTier));
        const w = container.clientWidth;
        const h = Math.max(container.clientHeight, 1);
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h);
        lastResizeW = w;
        lastResizeH = h;
        lastResizeDpr = dpr;
        syncComposerTier(qualityTier);
        cinematicPipeline?.setSize(w, h, dpr);
        textures.setMaxAnisotropy(
          isSoftwareGl
            ? 1
            : qualityTier === 'ultra'
              ? isMobileScreen
                ? 4
                : 8
              : isMobileScreen
                ? 2
                : 4,
        );
        const targetShadowSize = getShadowSize(qualityTier);
        if (!isSoftwareGl && sunLight.shadow.mapSize.x !== targetShadowSize) {
          sunLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
          if (sunLight.shadow.map) {
            sunLight.shadow.map.dispose();
            sunLight.shadow.map = null;
          }
        }
        sunLight.shadow.radius = qualityTier === 'ultra' ? 2.4 : 1.5;
        atmosphereVisualsDirty = true;
        requestRender();
      };

      const markAtmosphereDirty = () => {
        atmosphereVisualsDirty = true;
        requestRender();
      };

      engineRef.current = {
        renderer,
        scene,
        camera,
        controls,
        sunLight,
        hemiLight,
        rimLight,
        house,
        textures,
        isSoftwareGl,
        qualityTier,
        cameraGoalPos,
        cameraGoalTarget,
        walk,
        requestRender,
        applyQualitySettings,
        markAtmosphereDirty,
        applyVisibilityState,
        enterPoseSpot,
        standUpFromPose,
        teleportWalkToRoom,
        switchWalkFloor,
      };

      // Initial state sync
      const p = propsRef.current;
      house.applyPalette(p.palette || COLOR_PALETTES[0]);
      scene.environmentIntensity = initAtmo.envMapIntensity;
      renderer.toneMappingExposure = initAtmo.exposure;
      house.updateAtmosphereVisuals(atmoVisualParams);
      for (const room of ROOM_SPECS) {
        house.applyRoomInteriorLook(room.id, p.roomInteriorLookIdxByRoom[room.id] ?? 0);
      }
      house.updateRoomElectricalState(
        p.activeRoomId,
        p.electricalTogglesByRoom,
        p.mode === 'tour' && p.simulationActive,
        p.cutawayMode,
        false,
        p.mode === 'tour',
      );
      house.updateCostTowers(p.costRows, p.activeStageId);
      applyVisibilityState(
        p.mode,
        p.cutawayMode,
        p.activeStageId,
        p.activeRoomId,
        p.showDimensions,
        p.showBlueprint,
      );
      requestRender();

      const onVisibilityChange = () => {
        if (!document.hidden) {
          lastTickTime = performance.now();
          requestRender();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        resizeObserver.disconnect();
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        controls.removeEventListener('start', onControlsStart);
        controls.removeEventListener('change', onControlsChange);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', clearLookPointer);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        controls.dispose();
        sunLight.shadow.map?.dispose();
        cinematicPipeline?.dispose();
        sunbeamRig.dispose();
        interiorRectRig?.dispose();
        house.dispose();
        textures.dispose();
        envMap?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [retryToken]);

    // React to Auto-Orbit Showcase toggle
    useEffect(() => {
      engineRef.current?.requestRender();
    }, [props.autoOrbit]);

    // React to Palette Changes
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.house.applyPalette(props.palette);
      eng.requestRender();
    }, [props.palette]);

    // React to Sun Azimuth & Climate Atmosphere Changes
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.markAtmosphereDirty();
    }, [props.sunAzimuthDeg, props.climate]);

    // React to Adaptive Graphics Quality Changes
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.applyQualitySettings(props.graphicsQuality);
    }, [props.graphicsQuality]);

    // React to Room Interior Look Changes
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      for (const room of ROOM_SPECS) {
        eng.house.applyRoomInteriorLook(
          room.id,
          props.roomInteriorLookIdxByRoom[room.id] ?? 0,
        );
      }
      eng.requestRender();
    }, [props.roomInteriorLookIdxByRoom]);

    // React to Room Electrical Simulation Toggles & Eye-View Avatar Visibility
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      const simActive = props.mode === 'tour' && props.simulationActive;
      const isEyeWalk = simActive && props.tourCameraStyle === 'walkthrough';
      eng.house.updateRoomElectricalState(
        props.activeRoomId,
        props.electricalTogglesByRoom,
        simActive,
        props.cutawayMode,
        isEyeWalk,
        props.mode === 'tour',
      );
      eng.requestRender();
    }, [
      props.mode,
      props.simulationActive,
      props.tourCameraStyle,
      props.activeRoomId,
      props.electricalTogglesByRoom,
      props.cutawayMode,
    ]);

    // React to Cost Rows & Active Stage in Cost 3D
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.house.updateCostTowers(props.costRows, props.activeStageId);
      eng.requestRender();
    }, [props.costRows, props.activeStageId]);

    // React to Visibility, Cutaway, Dimensions, Blueprint, Exploded, Simulation Walk Style
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.applyVisibilityState(
        props.mode,
        props.cutawayMode,
        props.activeStageId,
        props.activeRoomId,
        props.showDimensions,
        props.showBlueprint,
      );
      eng.requestRender();
    }, [
      props.mode,
      props.cutawayMode,
      props.activeStageId,
      props.activeRoomId,
      props.showDimensions,
      props.showBlueprint,
      props.explodedAmount,
      props.simulationActive,
      props.tourCameraStyle,
    ]);

    // React to Mode / Elevation / Room Tour / Walk Mode Activation
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      const isWalk =
        props.mode === 'tour' &&
        props.simulationActive &&
        props.tourCameraStyle === 'walkthrough';

      if (isWalk) {
        const enteringWalk = !eng.walk.active;
        eng.walk.active = true;
        eng.controls.enabled = false;
        eng.cameraGoalPos = null;
        eng.cameraGoalTarget = null;

        if (eng.walk.suppressRoomTeleportFor === props.activeRoomId) {
          eng.walk.suppressRoomTeleportFor = null;
        } else if (enteringWalk || eng.walk.lastRoomId !== props.activeRoomId) {
          const sp = getRoomSpawnPose(props.activeRoomId);
          if (enteringWalk) {
            // Instant/smooth place at eye position in active room
            eng.walk.x = sp.pos[0];
            eng.walk.y = sp.pos[1];
            eng.walk.z = sp.pos[2];
            eng.walk.floorY = sp.floorY;
            eng.walk.yaw = sp.yaw;
            eng.walk.pitch = sp.pitch;
            eng.walk.posture = 'walk';
            eng.walk.spotId = null;
            eng.walk.targetEyePos = null;
            eng.walk.lastRoomId = props.activeRoomId;
            propsRef.current.onPoseChange?.('walk', null);
          } else {
            eng.teleportWalkToRoom(props.activeRoomId);
          }
        }
        if (eng.isSoftwareGl) {
          eng.camera.position.set(eng.walk.x, eng.walk.y, eng.walk.z);
          eng.camera.rotation.order = 'YXZ';
          eng.camera.rotation.set(eng.walk.pitch, eng.walk.yaw, 0);
        }
        eng.requestRender();
        return;
      }

      // Leaving First-Person Walk back to OrbitControls
      if (eng.walk.active) {
        eng.walk.active = false;
        eng.walk.kbForward = 0;
        eng.walk.kbBack = 0;
        eng.walk.kbLeft = 0;
        eng.walk.kbRight = 0;
        eng.walk.padForward = 0;
        eng.walk.padStrafe = 0;
        eng.camera.getWorldDirection(_camForward);
        eng.controls.target
          .copy(eng.camera.position)
          .addScaledVector(_camForward, 10);
        eng.controls.enabled = true;
      }

      if (props.mode === 'tour') {
        const room = ROOM_SPECS.find((r) => r.id === props.activeRoomId);
        if (room) {
          const useWalk = props.simulationActive && props.tourCameraStyle === 'walkthrough';
          _targetPos.set(...(useWalk ? room.simCameraPos : room.cameraPos));
          _targetLook.set(...(useWalk ? room.simCameraTarget : room.cameraTarget));
          eng.cameraGoalPos = _targetPos.clone();
          eng.cameraGoalTarget = _targetLook.clone();
        }
      } else if (props.mode === 'stages') {
        const stage = CONSTRUCTION_STAGES.find((s) => s.id === props.activeStageId);
        if (stage) {
          _targetPos.set(...stage.cameraPos);
          _targetLook.set(...stage.cameraTarget);
          eng.cameraGoalPos = _targetPos.clone();
          eng.cameraGoalTarget = _targetLook.clone();
        }
      } else if (props.mode === 'cost') {
        eng.cameraGoalPos = new THREE.Vector3(-48, 28, 34);
        eng.cameraGoalTarget = new THREE.Vector3(-12, 8, 0);
      } else {
        const cam = ELEVATION_CAMERAS[props.elevationPreset];
        eng.cameraGoalPos = new THREE.Vector3(...cam.pos);
        eng.cameraGoalTarget = new THREE.Vector3(...cam.target);
      }

      if (eng.isSoftwareGl && eng.cameraGoalPos && eng.cameraGoalTarget) {
        eng.camera.position.copy(eng.cameraGoalPos);
        eng.controls.target.copy(eng.cameraGoalTarget);
        eng.controls.update();
        eng.cameraGoalPos = null;
        eng.cameraGoalTarget = null;
      }

      eng.requestRender();
    }, [
      props.mode,
      props.elevationPreset,
      props.presetTrigger,
      props.activeRoomId,
      props.activeStageId,
      props.simulationActive,
      props.tourCameraStyle,
    ]);

    // Imperative API for EyeWalkHud + Separated Image Tour
    useImperativeHandle(ref, () => ({
      setWalkMoveInput: (forward: number, strafe: number) => {
        const eng = engineRef.current;
        if (!eng) return;
        eng.walk.padForward = forward;
        eng.walk.padStrafe = strafe;
        if (Math.abs(forward) > 0.04 || Math.abs(strafe) > 0.04) {
          eng.requestRender();
        }
      },
      enterPoseSpot: (spotId: string) => {
        engineRef.current?.enterPoseSpot(spotId);
      },
      standUpFromPose: () => {
        engineRef.current?.standUpFromPose();
      },
      toggleAllDoors: () => {
        const eng = engineRef.current;
        if (!eng) return false;
        const nextOpen = !eng.house.areDoorsOpen();
        eng.house.setAllDoorsOpen(nextOpen);
        propsRef.current.onDoorsOpenStateChange?.(nextOpen);
        propsRef.current.onInteractiveActionToast?.(
          nextOpen
            ? 'All Doors & Main Driveway Gate Opened'
            : 'All Doors & Main Gate Closed',
        );
        eng.requestRender();
        return nextOpen;
      },
      switchWalkFloor: (floor: 'Ground Floor' | 'First Floor') => {
        engineRef.current?.switchWalkFloor(floor);
      },
      teleportWalkToRoom: (roomId: string) => {
        engineRef.current?.teleportWalkToRoom(roomId);
      },
      captureSnapshots: (): SnapshotPlate[] => {
        const eng = engineRef.current;
        if (!eng) return [];
        const { renderer, scene, camera, controls, house, applyVisibilityState } = eng;
        const savedPos = camera.position.clone();
        const savedQuat = camera.quaternion.clone();
        const savedTarget = controls.target.clone();
        const wasWalk = eng.walk.active;
        eng.walk.active = false;
        house.walkEyeLight.intensity = 0;

        const p = propsRef.current;

        const shotSpecs: Array<{
          id: string;
          title: string;
          subtitle: string;
          pos: [number, number, number];
          target: [number, number, number];
          cutaway: CutawayMode;
          bp: boolean;
        }> = [
          {
            id: 'snap-iso',
            title: '3D Perspective Hero Elevation',
            subtitle: 'Complete G+1 Residence · 33\'-0" × 42\'-0" on 51\'×51\' Plot',
            pos: [33, 15.5, 64],
            target: [4.5, 8.2, 0.5],
            cutaway: 'full',
            bp: false,
          },
          {
            id: 'snap-east',
            title: 'Front (East) Elevation',
            subtitle: 'Main Entrance, 15\'-6" Parking Porch & 5\'-6" Glass Balcony',
            pos: [6.5, 13.5, 70],
            target: [6.5, 8.0, 0],
            cutaway: 'full',
            bp: false,
          },
          {
            id: 'snap-south',
            title: 'Left (South) Garden Elevation',
            subtitle: '15\'-6" Landscaped Setback & Stairwell Window Bay',
            pos: [-60, 14, 0],
            target: [6.5, 11, 0],
            cutaway: 'full',
            bp: false,
          },
          {
            id: 'snap-gf',
            title: 'Ground Floor 3D Cutaway Plan',
            subtitle: 'Hall (31\'-6"×17\'-0"), Kitchen (16\'-0"×10\'-9"), Bed 1 (18\'-9"×12\'-0")',
            pos: [6.5, 56, 20],
            target: [6.5, 3, 0],
            cutaway: 'gf-open',
            bp: true,
          },
          {
            id: 'snap-ff',
            title: 'First Floor 3D Cutaway Plan',
            subtitle: '4 Bedrooms, Lounge (18\'-10.5"×17\'-0"), 3 Sunken Toilets & Balcony',
            pos: [6.5, 58, 22],
            target: [6.5, 13.5, 0],
            cutaway: 'ff-open',
            bp: false,
          },
          {
            id: 'snap-frame',
            title: 'Structural RCC Column & Beam Frame',
            subtitle: '12 Footings (F1/F2), 12 Columns (C1/C2), Plinth & Roof Beams',
            pos: [40, 28, 42],
            target: [6.5, 9, 0],
            cutaway: 'structural',
            bp: true,
          },
        ];

        const plates: SnapshotPlate[] = [];
        const savedExplodeY = {
          s5: house.stageGroups.s5GFSlab.position.y,
          s6: house.stageGroups.s6FirstFloorStructure.position.y,
          s6f: house.stageGroups.s6FirstFloorFurniture.position.y,
          s6t: house.stageGroups.s6TerraceRoof.position.y,
          s7: house.stageGroups.s7ElevationAccents.position.y,
        };
        house.stageGroups.s5GFSlab.position.y = 0;
        house.stageGroups.s6FirstFloorStructure.position.y = 0;
        house.stageGroups.s6FirstFloorFurniture.position.y = 0;
        house.stageGroups.s6TerraceRoof.position.y = 0;
        house.stageGroups.s7ElevationAccents.position.y = 0;

        for (const s of shotSpecs) {
          applyVisibilityState('model', s.cutaway, 7, p.activeRoomId, false, s.bp);
          camera.position.set(...s.pos);
          camera.lookAt(...s.target);
          camera.updateMatrixWorld();
          renderer.render(scene, camera);
          plates.push({
            id: s.id,
            title: s.title,
            subtitle: s.subtitle,
            dataUrl: renderer.domElement.toDataURL('image/png'),
          });
        }

        // Restore exact live state
        house.stageGroups.s5GFSlab.position.y = savedExplodeY.s5;
        house.stageGroups.s6FirstFloorStructure.position.y = savedExplodeY.s6;
        house.stageGroups.s6FirstFloorFurniture.position.y = savedExplodeY.s6f;
        house.stageGroups.s6TerraceRoof.position.y = savedExplodeY.s6t;
        house.stageGroups.s7ElevationAccents.position.y = savedExplodeY.s7;
        eng.walk.active = wasWalk;
        applyVisibilityState(
          p.mode,
          p.cutawayMode,
          p.activeStageId,
          p.activeRoomId,
          p.showDimensions,
          p.showBlueprint,
        );
        camera.position.copy(savedPos);
        camera.quaternion.copy(savedQuat);
        controls.target.copy(savedTarget);
        if (!wasWalk) controls.update();
        eng.requestRender();

        return plates;
      },
    }));

    return (
      <div className="relative w-full h-full bg-[#10151d] touch-none select-none">
        <div ref={mountRef} className="w-full h-full touch-none" />
        {!sceneReady && !webglError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0e131b]/90 z-10 transition-opacity duration-300">
            <div className="flex flex-col items-center gap-3 px-6 py-5 rounded-2xl bg-[#131822]/95 border border-slate-700/80 shadow-2xl">
              <div className="w-8 h-8 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
              <div className="text-xs font-semibold tracking-wide text-slate-100">
                Building 3D Architectural Model &amp; PBR Materials…
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                51&apos;-0&quot; × 51&apos;-0&quot; Plot · G+1 Residence
              </div>
            </div>
          </div>
        )}
        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/95 p-6 text-center z-20">
            <div className="max-w-md border border-slate-700 bg-slate-900 p-6 rounded-xl">
              <h2 className="text-lg font-semibold text-white mb-2">3D Viewport Notice</h2>
              <p className="text-sm text-slate-300 mb-4">{webglError}</p>
              <button
                type="button"
                onClick={() => setRetryToken((t) => t + 1)}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg cursor-pointer"
              >
                Retry 3D Viewport
              </button>
            </div>
          </div>
        )}
      </div>
    );
  },
);
