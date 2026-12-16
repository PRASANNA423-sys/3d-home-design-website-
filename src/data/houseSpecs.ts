export type AppMode = 'model' | 'tour' | 'stages' | 'cost' | 'gallery';

export type CutawayMode = 'full' | 'ff-open' | 'gf-open' | 'structural';

export type ElevationPreset =
  | 'iso-front'
  | 'front-east'
  | 'rear-west'
  | 'side-south'
  | 'side-north'
  | 'top-plan'
  | 'aerial-drone';

export type CostTier = 'standard' | 'premium' | 'luxury';
export type CurrencyCode = 'INR' | 'USD';
export type WalkPosture = 'walk' | 'sit' | 'lay';

export interface InteractivePoseSpot {
  id: string;
  kind: 'bed' | 'chair';
  roomId: string;
  label: string;
  eyePos: [number, number, number];
  yaw: number;
  pitch: number;
  avatarPos: [number, number, number];
  avatarRotY: number;
  standExitPos: [number, number, number];
}

export interface ColorPalette {
  id: string;
  name: string;
  subtitle: string;
  exteriorMain: string;
  exteriorAccent: string;
  sageAccent: string;
  claddingWood: string;
  parapetTrim: string;
  windowFrame: string;
  interiorWall: string;
  floorTile: string;
  terraceTile: string;
}

export type SunTimePreset = 'morning' | 'noon' | 'sunset';

export interface SunEnvironmentState {
  preset: SunTimePreset;
  label: string;
  timeLabel: string;
  position: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  skyColor: string;
  duskFactor: number; // 0 = bright day, 1 = sunset/dusk streetlamps glow
}

export const SUN_TIME_PRESETS: Array<{
  id: SunTimePreset;
  label: string;
  timeLabel: string;
  azimuthDeg: number;
}> = [
  { id: 'morning', label: 'Morning', timeLabel: '7:30 AM · East', azimuthDeg: 45 },
  { id: 'noon', label: 'Noon', timeLabel: '12:30 PM · Zenith', azimuthDeg: 145 },
  { id: 'sunset', label: 'Sunset', timeLabel: '5:45 PM · West', azimuthDeg: 248 },
];

export function computeSunEnvironment(azimuthDeg: number): SunEnvironmentState {
  const deg = ((azimuthDeg % 360) + 360) % 360;
  const rad = (deg * Math.PI) / 180;
  const radPeak = ((deg - 145) * Math.PI) / 180;
  const arc = (Math.cos(radPeak) + 0.65) / 1.65;
  const sunHeight = Math.max(14, 15 + Math.pow(Math.max(0, arc), 1.45) * 66 + Math.sin(rad) * 5);
  const radius = Math.max(26, 72 - (sunHeight - 15) * 0.62);
  const sunX = Math.cos(rad) * radius;
  const sunZ = Math.sin(rad) * radius;

  // Determine nearest solar band
  let preset: SunTimePreset = 'morning';
  let label = 'Morning Sun';
  let timeLabel = '7:30 AM · East Shadows';
  let duskFactor = 0.08;

  if (deg >= 95 && deg < 200) {
    preset = 'noon';
    label = 'Midday Noon';
    timeLabel = '12:30 PM · Overhead';
    duskFactor = 0.0;
  } else if (deg >= 200 && deg < 320) {
    preset = 'sunset';
    label = 'Sunset Hour';
    timeLabel = '5:45 PM · West Shadows';
    duskFactor = 0.92;
  }

  // Smooth blend factors for light colors
  const noonWeight = Math.max(0, Math.cos(radPeak));
  const westWeight = Math.max(0, Math.cos(((deg - 248) * Math.PI) / 180));

  let sunColor = '#ffe4b8';
  let sunIntensity = 2.05;
  let hemiSkyColor = '#b8d8f8';
  let hemiGroundColor = '#3f382f';
  let hemiIntensity = 0.68;
  let skyColor = '#141d29';

  if (noonWeight > 0.55) {
    sunColor = '#fff7e8';
    sunIntensity = 2.45;
    hemiSkyColor = '#cfe6ff';
    hemiGroundColor = '#464138';
    hemiIntensity = 0.85;
    skyColor = '#192638';
  } else if (westWeight > 0.45) {
    sunColor = '#ff9c5c';
    sunIntensity = 1.72;
    hemiSkyColor = '#7e86c7';
    hemiGroundColor = '#3f2720';
    hemiIntensity = 0.52;
    skyColor = '#17131e';
  }

  return {
    preset,
    label,
    timeLabel,
    position: [sunX, sunHeight, sunZ],
    sunColor,
    sunIntensity,
    hemiSkyColor,
    hemiGroundColor,
    hemiIntensity,
    skyColor,
    duskFactor,
  };
}

export type GraphicsQualityMode = 'auto' | 'ultra' | 'smooth';

export type ClimateMode = 'clear' | 'breeze' | 'monsoon' | 'mist' | 'twilight';

export interface ClimatePresetMeta {
  id: ClimateMode;
  label: string;
  shortLabel: string;
  subtitle: string;
}

export const CLIMATE_PRESETS: ClimatePresetMeta[] = [
  {
    id: 'clear',
    label: 'Clear Sunny',
    shortLabel: 'Clear',
    subtitle: 'Crisp sky, bright solar shadows & dry architectural stone',
  },
  {
    id: 'breeze',
    label: 'Pleasant Breeze',
    shortLabel: 'Breeze',
    subtitle: 'Partly cloudy daylight, gentle wind sway & soft skylight',
  },
  {
    id: 'monsoon',
    label: 'Monsoon Rain',
    shortLabel: 'Monsoon',
    subtitle: 'Storm clouds, falling 3D rain, wet reflective roads & gusting trees',
  },
  {
    id: 'mist',
    label: 'Morning Mist',
    shortLabel: 'Mist',
    subtitle: 'Volumetric horizon fog, diffused silver-gold rays & dewy ground',
  },
  {
    id: 'twilight',
    label: 'Twilight Dusk',
    shortLabel: 'Twilight',
    subtitle: 'Cool evening indigo sky with warm architectural & street lighting',
  },
];

export interface AtmosphereState {
  climate: ClimateMode;
  climateLabel: string;
  sun: SunEnvironmentState;
  skyZenithHex: string;
  skyHorizonHex: string;
  sunGlowHex: string;
  fogHex: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  envMapIntensity: number;
  exposure: number;
  cloudOpacity: number;
  cloudTintHex: string;
  cloudSpeed: number;
  overcast: number;
  rainIntensity: number;
  windStrength: number;
  wetness: number;
  nightLightsFactor: number;
}

export function computeAtmosphereState(
  azimuthDeg: number,
  climate: ClimateMode,
): AtmosphereState {
  const sun = computeSunEnvironment(azimuthDeg);
  const presetMeta = CLIMATE_PRESETS.find((c) => c.id === climate) ?? CLIMATE_PRESETS[0];

  // Base clear-sky atmospheric colors by solar time of day
  let skyZenithHex = '#2368be';
  let skyHorizonHex = '#e6f1fc';
  let sunGlowHex = '#fff0c7';
  let fogHex = '#d5e6f7';
  let baseSunColor = '#fff4de';
  let baseSunIntensity = 2.45;
  let baseHemiSky = '#b5dcff';
  let baseHemiGround = '#5a5042';
  let baseHemiIntensity = 0.88;
  let rimColor = '#a8d1ff';
  let rimIntensity = 0.45;
  let exposure = 1.08;

  if (sun.preset === 'noon') {
    skyZenithHex = '#1f64b5';
    skyHorizonHex = '#dceeff';
    sunGlowHex = '#fffbeb';
    fogHex = '#cde3f8';
    baseSunColor = '#fffcf5';
    baseSunIntensity = 2.68;
    baseHemiSky = '#cce8ff';
    baseHemiGround = '#60584b';
    baseHemiIntensity = 0.96;
    rimColor = '#c7e0ff';
    rimIntensity = 0.42;
    exposure = 1.07;
  } else if (sun.preset === 'sunset') {
    skyZenithHex = '#1e2d5a';
    skyHorizonHex = '#f08b53';
    sunGlowHex = '#ff9848';
    fogHex = '#7d524e';
    baseSunColor = '#ffa463';
    baseSunIntensity = 1.9;
    baseHemiSky = '#9493d1';
    baseHemiGround = '#483026';
    baseHemiIntensity = 0.65;
    rimColor = '#fda4af';
    rimIntensity = 0.52;
    exposure = 1.1;
  }

  switch (climate) {
    case 'clear':
      return {
        climate,
        climateLabel: presetMeta.label,
        sun,
        skyZenithHex,
        skyHorizonHex,
        sunGlowHex,
        fogHex,
        fogDensity: 0.0018,
        sunColor: baseSunColor,
        sunIntensity: baseSunIntensity,
        hemiSkyColor: baseHemiSky,
        hemiGroundColor: baseHemiGround,
        hemiIntensity: baseHemiIntensity,
        rimColor,
        rimIntensity,
        envMapIntensity: 1.05,
        exposure,
        cloudOpacity: 0.24,
        cloudTintHex: sun.preset === 'sunset' ? '#f6c3a4' : '#ffffff',
        cloudSpeed: 0.45,
        overcast: 0.05,
        rainIntensity: 0,
        windStrength: 0.18,
        wetness: 0,
        nightLightsFactor: sun.preset === 'sunset' ? 0.52 : 0.04,
      };

    case 'breeze':
      return {
        climate,
        climateLabel: presetMeta.label,
        sun,
        skyZenithHex: sun.preset === 'sunset' ? '#263459' : '#32689c',
        skyHorizonHex: sun.preset === 'sunset' ? '#d48660' : '#c7daea',
        sunGlowHex,
        fogHex: sun.preset === 'sunset' ? '#6a5256' : '#a6bdcf',
        fogDensity: 0.0032,
        sunColor: baseSunColor,
        sunIntensity: baseSunIntensity * 0.82,
        hemiSkyColor: baseHemiSky,
        hemiGroundColor: baseHemiGround,
        hemiIntensity: baseHemiIntensity * 1.05,
        rimColor,
        rimIntensity: rimIntensity * 1.1,
        envMapIntensity: 1.08,
        exposure: exposure * 1.02,
        cloudOpacity: 0.62,
        cloudTintHex: sun.preset === 'sunset' ? '#eab69b' : '#f1f5f9',
        cloudSpeed: 1.25,
        overcast: 0.26,
        rainIntensity: 0,
        windStrength: 0.68,
        wetness: 0,
        nightLightsFactor: sun.preset === 'sunset' ? 0.58 : 0.06,
      };

    case 'monsoon':
      return {
        climate,
        climateLabel: presetMeta.label,
        sun,
        skyZenithHex: '#1f2b3a',
        skyHorizonHex: '#516275',
        sunGlowHex: '#9bb0c4',
        fogHex: '#435263',
        fogDensity: 0.0068,
        sunColor: '#b9cde0',
        sunIntensity: 0.72,
        hemiSkyColor: '#7a90a8',
        hemiGroundColor: '#252b33',
        hemiIntensity: 0.88,
        rimColor: '#94a3b8',
        rimIntensity: 0.62,
        envMapIntensity: 1.35,
        exposure: 1.04,
        cloudOpacity: 0.92,
        cloudTintHex: '#6b7a8c',
        cloudSpeed: 1.85,
        overcast: 0.88,
        rainIntensity: 1.0,
        windStrength: 1.0,
        wetness: 1.0,
        nightLightsFactor: 0.62,
      };

    case 'mist':
      return {
        climate,
        climateLabel: presetMeta.label,
        sun,
        skyZenithHex: sun.preset === 'sunset' ? '#3a3b52' : '#6c8299',
        skyHorizonHex: sun.preset === 'sunset' ? '#b89b8d' : '#c9d4de',
        sunGlowHex: sun.preset === 'sunset' ? '#f5b889' : '#fff3d6',
        fogHex: sun.preset === 'sunset' ? '#9c8a84' : '#bcc8d4',
        fogDensity: 0.0115,
        sunColor: sun.preset === 'sunset' ? '#ffbe8a' : '#fff0d4',
        sunIntensity: 1.15,
        hemiSkyColor: '#c7d5e2',
        hemiGroundColor: '#4e4b45',
        hemiIntensity: 0.95,
        rimColor: '#cbd5e1',
        rimIntensity: 0.5,
        envMapIntensity: 0.95,
        exposure: 1.06,
        cloudOpacity: 0.52,
        cloudTintHex: '#d8e0e8',
        cloudSpeed: 0.35,
        overcast: 0.55,
        rainIntensity: 0,
        windStrength: 0.14,
        wetness: 0.38,
        nightLightsFactor: 0.25,
      };

    case 'twilight':
      return {
        climate,
        climateLabel: presetMeta.label,
        sun,
        skyZenithHex: '#0a1022',
        skyHorizonHex: '#2f2947',
        sunGlowHex: '#e87948',
        fogHex: '#151c2e',
        fogDensity: 0.0044,
        sunColor: '#9db8ff',
        sunIntensity: 0.58,
        hemiSkyColor: '#3f5387',
        hemiGroundColor: '#1b1824',
        hemiIntensity: 0.48,
        rimColor: '#60a5fa',
        rimIntensity: 0.65,
        envMapIntensity: 0.82,
        exposure: 1.12,
        cloudOpacity: 0.32,
        cloudTintHex: '#3c4566',
        cloudSpeed: 0.5,
        overcast: 0.15,
        rainIntensity: 0,
        windStrength: 0.22,
        wetness: 0.08,
        nightLightsFactor: 1.0,
      };
  }
}

export interface RoomInteriorLook {
  id: string;
  name: string;
  styleTag: string;
  wallHex: string;
  accentWallHex: string;
  floorHex: string;
  upholsteryHex: string;
  woodHex: string;
  rugHex: string;
  description: string;
}

export type ApplianceKind = 'light' | 'fan' | 'tv' | 'ac' | 'appliance';

export interface RoomApplianceSpec {
  id: string;
  kind: ApplianceKind;
  label: string;
  wattage: number;
  count: number;
  circuitType: 'lighting' | 'power16A';
  defaultOn: boolean;
}

export interface RoomWireEstimate {
  circuitCode: string;
  lightingPoints: number;
  fanPoints: number;
  socket6APoints: number;
  power16APoints: number;
  wire1SqMmFt: number;
  wire15SqMmFt: number;
  wire25SqMmFt: number;
  wire4SqMmFt: number;
  conduitPvcFt: number;
  modularBoxes: number;
  estimatedCostINR: number;
  estimatedCostUSD: number;
  routingNotes: string;
}

export interface RoomSpec {
  id: string;
  floor: 'Ground Floor' | 'First Floor' | 'Terrace';
  name: string;
  dimensions: string;
  areaSqFt: number;
  elevationLevel: string;
  finishes: string;
  description: string;
  cutawayMode: CutawayMode;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  simCameraPos: [number, number, number];
  simCameraTarget: [number, number, number];
  humanPos: [number, number, number];
  humanRotY: number;
  highlightBox: {
    center: [number, number, number];
    size: [number, number, number];
  };
  floorZoneRect: {
    x: number;
    z: number;
    w: number;
    d: number;
    yFloor: number;
  };
  interiorLooks: [RoomInteriorLook, RoomInteriorLook, RoomInteriorLook];
  appliances: RoomApplianceSpec[];
  wireEstimate: RoomWireEstimate;
}

export interface ConstructionStage {
  id: number;
  code: string;
  title: string;
  shortTitle: string;
  durationWeeks: number;
  paymentPercent: number;
  costSharePercent: number;
  elevationRange: string;
  materialsUsed: string[];
  structuralNotes: string[];
  clientExplanation: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  accentColor: string;
}

export const PLOT_SPECS = {
  plotWidthFt: 51,
  plotDepthFt: 51,
  plotAreaSqFt: 2601,
  buildingWidthFt: 33,
  buildingDepthFt: 42,
  plinthAreaPerFloorSqFt: 1386,
  totalBuiltUpSqFt: 2772,
  headroomSqFt: 148,
  setbacks: {
    frontEast: `5'-0"`,
    rearWest: `4'-0"`,
    leftSouth: `15'-6"`,
    rightNorth: `2'-6"`,
  },
  structuralGrades: {
    concrete: 'M20 (1:1.5:3) — Min 300 kg cement/m³',
    steel: 'TOR40 / Fe 500 & Fe 550D',
    soilSBC: '26 t/sq.m at 6\'-0" depth from NGL',
    nglToFfl: '3\'-0" Basement Height',
    footings: '6 × F1 (4\'-6" × 4\'-6"), 6 × F2 (5\'-0" × 5\'-6")',
    columns: '6 × C1 (9" × 1\'-3"), 6 × C2 (9" × 1\'-6")',
    plinthBeams: 'PB1, PB2, PB3 (9" × 1\'-3") + BB1 (9" × 6")',
    roofBeams: 'RB1 (9"×1\'-0"), RB2/RB3 (9"×1\'-3"), RB4/RB5 (9"×1\'-6"), CB1 (12"×5")',
  },
};

export const GRID_COORDS = {
  bLeft: -10.0,
  bRight: 23.0,
  bRear: -21.5,
  bFront: 20.5,
  colX: { A: -9.625, B: 7.125, C: 22.625 },
  colZ: { G1: 20.125, G2: 9.0, G3: -8.75, G4: -21.125 },
  levels: {
    excavationBottom: -5.5,
    pccTop: -4.75,
    footingTop: -3.25,
    ngl: 0.0,
    gfFfl: 3.0,
    gfRoofTop: 13.5,
    ffRoofTop: 24.0,
    parapetTop: 27.0,
    mumtyTop: 31.8,
  },
};

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'architect-signature',
    name: 'Signature Slate & Teak',
    subtitle: 'Crisp white C-frames, slate blue panels, sage accents & grooved teak',
    exteriorMain: '#F3F5F7',
    exteriorAccent: '#465B75',
    sageAccent: '#99A594',
    claddingWood: '#C97539',
    parapetTrim: '#1E242B',
    windowFrame: '#161A1F',
    interiorWall: '#F6F4EF',
    floorTile: '#E2DDD3',
    terraceTile: '#B7AEA0',
  },
  {
    id: 'travertine-teak',
    name: 'Travertine & Walnut',
    subtitle: 'Warm limestone stucco with dark walnut wood cladding',
    exteriorMain: '#EAE4D8',
    exteriorAccent: '#6B6257',
    sageAccent: '#B5AEA1',
    claddingWood: '#8A5632',
    parapetTrim: '#3C3935',
    windowFrame: '#2A2D32',
    interiorWall: '#F5F2EB',
    floorTile: '#DDD6C8',
    terraceTile: '#B9AEA0',
  },
  {
    id: 'coastal-slate',
    name: 'Coastal Chalk & Charcoal',
    subtitle: 'Mineral white frames with cool slate charcoal & ash wood',
    exteriorMain: '#F1F3F5',
    exteriorAccent: '#334155',
    sageAccent: '#94A3B8',
    claddingWood: '#7D6E5D',
    parapetTrim: '#1F2937',
    windowFrame: '#1E293B',
    interiorWall: '#F8FAFC',
    floorTile: '#E2E8F0',
    terraceTile: '#94A3B8',
  },
  {
    id: 'sandstone-terracotta',
    name: 'Sandstone & Cedar',
    subtitle: 'Sunlit sandstone frames with terracotta & rich cedar planks',
    exteriorMain: '#EFE4D2',
    exteriorAccent: '#9A543E',
    sageAccent: '#C5B8A5',
    claddingWood: '#874D2E',
    parapetTrim: '#423630',
    windowFrame: '#332924',
    interiorWall: '#FAF5EE',
    floorTile: '#E8DAC6',
    terraceTile: '#C2A88E',
  },
];

export const ROOM_SPECS: RoomSpec[] = [
  {
    id: 'gf-hall',
    floor: 'Ground Floor',
    name: 'Hall, Dining & Pooja',
    dimensions: `31'-6" × 17'-0"`,
    areaSqFt: 535.5,
    elevationLevel: `+3'-0" FFL`,
    finishes: 'Italian-pattern vitrified tiles, recessed Pooja niche, teakwood double main door',
    description:
      'Expansive 31\'-6" wide open living and 6-seater dining hall spanning grids 2–3, anchored by a central Pooja unit and dog-leg RCC staircase along the South wall.',
    cutawayMode: 'gf-open',
    cameraPos: [1.5, 18.2, 7.8],
    cameraTarget: [11.5, 4.8, -1.5],
    simCameraPos: [8, 11.2, 7.2],
    simCameraTarget: [13.5, 6.2, -1.5],
    humanPos: [8.2, 3.0, 2.2],
    humanRotY: 0.75,
    highlightBox: { center: [6.5, 5.0, 0.25], size: [31.5, 3.0, 17.0] },
    floorZoneRect: { x: 6.5, z: 0.1, w: 31.2, d: 16.6, yFloor: 3.01 },
    interiorLooks: [
      {
        id: 'hall-teak-ivory',
        name: 'Warm Teak & Ivory',
        styleTag: 'Signature Modern',
        wallHex: '#f6f2e9',
        accentWallHex: '#3f4f63',
        floorHex: '#ebe4d8',
        upholsteryHex: '#d8cfc2',
        woodHex: '#7d4b2a',
        rugHex: '#8d7b6c',
        description: 'Cream plaster walls, slate-blue TV media panel, Burma teak joinery & beige linen.',
      },
      {
        id: 'hall-scandi-sage',
        name: 'Scandinavian Ash & Sage',
        styleTag: 'Airy Minimalist',
        wallHex: '#f3f6f4',
        accentWallHex: '#7c8f80',
        floorHex: '#dfe5df',
        upholsteryHex: '#cfd6cf',
        woodHex: '#b38b5d',
        rugHex: '#9ba69c',
        description: 'Soft sage feature wall, pale ash dining table, light oak TV console & woven wool rug.',
      },
      {
        id: 'hall-charcoal-marble',
        name: 'Charcoal & Travertine',
        styleTag: 'Luxury Penthouse',
        wallHex: '#ece9e4',
        accentWallHex: '#28303b',
        floorHex: '#d9d4cb',
        upholsteryHex: '#59616d',
        woodHex: '#463327',
        rugHex: '#3e444e',
        description: 'Deep charcoal acoustic media wall, dark walnut trim, steel-grey seating & stone floor.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '6 LED Downlights + Pooja Lamp', wattage: 84, count: 7, circuitType: 'lighting', defaultOn: true },
      { id: 'fan', kind: 'fan', label: '2 BLDC Ceiling Fans', wattage: 70, count: 2, circuitType: 'lighting', defaultOn: true },
      { id: 'tv', kind: 'tv', label: '55" Smart TV & Audio Unit', wattage: 145, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'ac', kind: 'ac', label: '2.0T Inverter Split AC', wattage: 1850, count: 1, circuitType: 'power16A', defaultOn: false },
    ],
    wireEstimate: {
      circuitCode: 'GF-DB / CKT-L1 & CKT-P1',
      lightingPoints: 9,
      fanPoints: 2,
      socket6APoints: 6,
      power16APoints: 2,
      wire1SqMmFt: 245,
      wire15SqMmFt: 195,
      wire25SqMmFt: 130,
      wire4SqMmFt: 85,
      conduitPvcFt: 165,
      modularBoxes: 7,
      estimatedCostINR: 34800,
      estimatedCostUSD: 420,
      routingNotes: 'Dual ceiling conduit loops from GF Main DB at Stair Lobby + concealed TV/Pooja chases.',
    },
  },
  {
    id: 'gf-kitchen',
    floor: 'Ground Floor',
    name: 'Modular Kitchen (SE)',
    dimensions: `16'-0" × 10'-9"`,
    areaSqFt: 172,
    elevationLevel: `+3'-0" FFL`,
    finishes: '1\'-10" RCC kitchen slab (Y10 @ 6" c/c), black granite counter, stainless sink',
    description:
      'Vastu-aligned South-East kitchen with dual windows on South and East elevations, L-shaped granite cooking platform, and direct access to the dining zone.',
    cutawayMode: 'gf-open',
    cameraPos: [5.2, 16.8, 10.2],
    cameraTarget: [-2.4, 4.8, 17.2],
    simCameraPos: [3.8, 10.6, 11.2],
    simCameraTarget: [-3.2, 6.0, 17.5],
    humanPos: [-0.8, 3.0, 14.2],
    humanRotY: 3.05,
    highlightBox: { center: [-1.25, 4.8, 14.75], size: [16.0, 3.0, 10.75] },
    floorZoneRect: { x: -1.25, z: 14.6, w: 15.6, d: 10.4, yFloor: 3.01 },
    interiorLooks: [
      {
        id: 'kit-noir-walnut',
        name: 'Noir Granite & Walnut',
        styleTag: 'Classic Chef',
        wallHex: '#f5f2ec',
        accentWallHex: '#374151',
        floorHex: '#dbd6cd',
        upholsteryHex: '#1f2937',
        woodHex: '#73492d',
        rugHex: '#4b5563',
        description: 'Matte walnut lower cabinetry, polished jet-black granite counter & satin tile.',
      },
      {
        id: 'kit-mint-quartz',
        name: 'Sage Glass & White Quartz',
        styleTag: 'Bright Contemporary',
        wallHex: '#f4f7f5',
        accentWallHex: '#84998b',
        floorHex: '#e6ebe7',
        upholsteryHex: '#f8fafc',
        woodHex: '#94a89a',
        rugHex: '#cbd5cd',
        description: 'Pastel sage modular shutters paired with pure white quartz slab & brushed chrome.',
      },
      {
        id: 'kit-terracotta-oak',
        name: 'Warm Oak & Terracotta',
        styleTag: 'Earthy Bistro',
        wallHex: '#f7f1e7',
        accentWallHex: '#9c563f',
        floorHex: '#e4d5c3',
        upholsteryHex: '#3c2e28',
        woodHex: '#b87643',
        rugHex: '#8a5844',
        description: 'Honey oak millwork, warm terracotta backsplash band & honed brown stone floor.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '4 Ceiling LED + Under-Cabinet Strip', wattage: 64, count: 5, circuitType: 'lighting', defaultOn: true },
      { id: 'fan', kind: 'fan', label: '1 Compact Ceiling Fan', wattage: 35, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'appliance', kind: 'appliance', label: 'Chimney Hood, Fridge & Mixer', wattage: 620, count: 3, circuitType: 'power16A', defaultOn: true },
    ],
    wireEstimate: {
      circuitCode: 'GF-DB / CKT-K1 (Heavy Load)',
      lightingPoints: 5,
      fanPoints: 1,
      socket6APoints: 4,
      power16APoints: 4,
      wire1SqMmFt: 115,
      wire15SqMmFt: 110,
      wire25SqMmFt: 145,
      wire4SqMmFt: 110,
      conduitPvcFt: 95,
      modularBoxes: 6,
      estimatedCostINR: 24500,
      estimatedCostUSD: 295,
      routingNotes: 'Dedicated 4.0 sq.mm radial for Induction/Oven/Fridge + Aqua-guard & Chimney 16A points.',
    },
  },
  {
    id: 'gf-parking',
    floor: 'Ground Floor',
    name: 'Covered Car Parking (NE)',
    dimensions: `15'-6" × 10'-4.5"`,
    areaSqFt: 161,
    elevationLevel: `+1'-6" Driveway`,
    finishes: 'Interlocking paver drive, 9"×1\'-6" C2 frame support, double main entry portico',
    description:
      'Dedicated covered car porch in the North-East bay between grids B–C and 1–2, sheltered directly beneath the First Floor Bed 4 and Balcony projection.',
    cutawayMode: 'gf-open',
    cameraPos: [26, 15, 29],
    cameraTarget: [14.5, 4.5, 14.5],
    simCameraPos: [22.5, 9.5, 24.5],
    simCameraTarget: [14.5, 4.5, 13.5],
    humanPos: [10.0, 0.2, 16.5],
    humanRotY: 0.4,
    highlightBox: { center: [14.8, 4.5, 15.0], size: [15.0, 3.0, 10.4] },
    floorZoneRect: { x: 14.75, z: 15.0, w: 14.5, d: 10.2, yFloor: 0.25 },
    interiorLooks: [
      {
        id: 'park-granite-porch',
        name: 'Charcoal Paver & Teak Soffit',
        styleTag: 'Architect Render',
        wallHex: '#edf0f2',
        accentWallHex: '#465B75',
        floorHex: '#7e858e',
        upholsteryHex: '#2c3e50',
        woodHex: '#c97539',
        rugHex: '#64748b',
        description: 'Interlocking charcoal pavers, slate portico fascia & warm recessed soffit lighting.',
      },
      {
        id: 'park-sandstone-court',
        name: 'Sandstone Cobble & Cedar',
        styleTag: 'Warm Courtyard',
        wallHex: '#f2eadc',
        accentWallHex: '#7b6b5d',
        floorHex: '#b4a591',
        upholsteryHex: '#3b424c',
        woodHex: '#8a5632',
        rugHex: '#948676',
        description: 'Warm desert sandstone cobbles paired with dark cedar ceiling panels.',
      },
      {
        id: 'park-industrial-slate',
        name: 'Brushed Concrete & Graphite',
        styleTag: 'Modern EV Bay',
        wallHex: '#e6eaee',
        accentWallHex: '#2b333e',
        floorHex: '#676f78',
        upholsteryHex: '#1e293b',
        woodHex: '#6c6359',
        rugHex: '#475569',
        description: 'Troweled basalt epoxy concrete finish with integrated EV wall-box trim.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '4 Portico Downlights + Gate Pillar Lamps', wattage: 72, count: 6, circuitType: 'lighting', defaultOn: true },
      { id: 'appliance', kind: 'appliance', label: 'EV Charger / Gate Motor (16A)', wattage: 2200, count: 1, circuitType: 'power16A', defaultOn: false },
    ],
    wireEstimate: {
      circuitCode: 'GF-DB / CKT-EXT & EV-1',
      lightingPoints: 6,
      fanPoints: 0,
      socket6APoints: 2,
      power16APoints: 2,
      wire1SqMmFt: 165,
      wire15SqMmFt: 85,
      wire25SqMmFt: 95,
      wire4SqMmFt: 90,
      conduitPvcFt: 120,
      modularBoxes: 4,
      estimatedCostINR: 19400,
      estimatedCostUSD: 235,
      routingNotes: 'Weatherproof armored conduit to compound gate pillars + dedicated 4.0 sq.mm EV charging line.',
    },
  },
  {
    id: 'gf-bed1',
    floor: 'Ground Floor',
    name: 'Master Bedroom 1 (SW)',
    dimensions: `18'-9" × 12'-0"`,
    areaSqFt: 225,
    elevationLevel: `+3'-0" FFL`,
    finishes: 'Matte wood-finish tile, cross-ventilated West & South windows with 1\'-6" sunshades',
    description:
      'Generous ground-floor master suite in the South-West corner with king bed layout, wardrobe wall, and direct entry to attached Toilet 1.',
    cutawayMode: 'gf-open',
    cameraPos: [-8.2, 17.2, -10.2],
    cameraTarget: [1.0, 4.8, -15.6],
    simCameraPos: [-6.5, 10.8, -10.5],
    simCameraTarget: [0.6, 5.8, -16.8],
    humanPos: [-4.6, 3.0, -13.2],
    humanRotY: 0.9,
    highlightBox: { center: [-0.2, 4.8, -14.75], size: [18.75, 3.0, 12.0] },
    floorZoneRect: { x: -0.2, z: -14.8, w: 18.4, d: 11.6, yFloor: 3.01 },
    interiorLooks: [
      {
        id: 'bed1-teak-linen',
        name: 'Ivory Plaster & Teak Suite',
        styleTag: 'Serene Classic',
        wallHex: '#f6f3eb',
        accentWallHex: '#5a6b7c',
        floorHex: '#e2dcd0',
        upholsteryHex: '#64748b',
        woodHex: '#6d4c35',
        rugHex: '#c7bfb2',
        description: 'Warm matte oak floors, slate headboard wall, plush cotton linen & brass sconces.',
      },
      {
        id: 'bed1-olive-walnut',
        name: 'Olive Sage & Dark Walnut',
        styleTag: 'Boutique Resort',
        wallHex: '#f2f4ef',
        accentWallHex: '#6f7e6d',
        floorHex: '#dcd7ca',
        upholsteryHex: '#526051',
        woodHex: '#4f3524',
        rugHex: '#a3ad9f',
        description: 'Earthy olive headboard feature, dark fluted walnut wardrobe & warm cove glow.',
      },
      {
        id: 'bed1-sand-taupe',
        name: 'Warm Taupe & Sandstone',
        styleTag: 'Calm Sanctuary',
        wallHex: '#f7f1e8',
        accentWallHex: '#927966',
        floorHex: '#e7dac8',
        upholsteryHex: '#a58f7c',
        woodHex: '#8d5b3a',
        rugHex: '#cdbba7',
        description: 'Monochromatic sand & taupe textures with full-height draped window accents.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '4 Ceiling LED + 2 Bedside Sconces', wattage: 62, count: 6, circuitType: 'lighting', defaultOn: true },
      { id: 'fan', kind: 'fan', label: '1 Silent BLDC Ceiling Fan', wattage: 32, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'tv', kind: 'tv', label: '43" Bedroom Wall TV', wattage: 95, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'ac', kind: 'ac', label: '1.5T Inverter Split AC', wattage: 1450, count: 1, circuitType: 'power16A', defaultOn: false },
    ],
    wireEstimate: {
      circuitCode: 'GF-DB / CKT-L2 & AC-1',
      lightingPoints: 6,
      fanPoints: 1,
      socket6APoints: 5,
      power16APoints: 1,
      wire1SqMmFt: 160,
      wire15SqMmFt: 135,
      wire25SqMmFt: 80,
      wire4SqMmFt: 65,
      conduitPvcFt: 110,
      modularBoxes: 5,
      estimatedCostINR: 21200,
      estimatedCostUSD: 256,
      routingNotes: 'Two-way fan/light bedside switching + concealed 4.0 sq.mm Split AC line to rear outer wall.',
    },
  },
  {
    id: 'gf-toilets',
    floor: 'Ground Floor',
    name: 'Attached & Common Toilets',
    dimensions: `2 × (6'-0" × 12'-0")`,
    areaSqFt: 144,
    elevationLevel: `+2'-10" Sunken`,
    finishes: 'Anti-skid ceramic tile, 6\'-0" dado, dual ventilator windows on West wall',
    description:
      'Twin side-by-side 6\'-0" × 12\'-0" bathrooms in the North-West quadrant: Toilet 1 serving Master Bed 1 and Toilet 2 serving the main living hall.',
    cutawayMode: 'gf-open',
    cameraPos: [15.8, 20.5, -10.2],
    cameraTarget: [16.0, 5.0, -16.2],
    simCameraPos: [16.0, 12.2, -7.8],
    simCameraTarget: [16.0, 5.2, -16.8],
    humanPos: [13.0, 3.0, -11.5],
    humanRotY: 3.1,
    highlightBox: { center: [16.0, 4.8, -14.75], size: [12.4, 3.0, 12.0] },
    floorZoneRect: { x: 16.0, z: -14.8, w: 12.0, d: 11.6, yFloor: 3.01 },
    interiorLooks: [
      {
        id: 'bath-gf-travertine',
        name: 'Warm Travertine Spa',
        styleTag: 'Hotel Stone',
        wallHex: '#f1ece2',
        accentWallHex: '#8d8070',
        floorHex: '#d5cdc0',
        upholsteryHex: '#f8fafc',
        woodHex: '#7c5338',
        rugHex: '#a3998b',
        description: 'Matte beige travertine dado tiles, warm vanity timber & chrome mixers.',
      },
      {
        id: 'bath-gf-slate',
        name: 'Nordic Grey Slate',
        styleTag: 'Crisp Minimal',
        wallHex: '#eef1f4',
        accentWallHex: '#4b5563',
        floorHex: '#cbd2d9',
        upholsteryHex: '#ffffff',
        woodHex: '#475569',
        rugHex: '#64748b',
        description: 'Anti-skid slate tiles with backlit mirror wall & brushed nickel fittings.',
      },
      {
        id: 'bath-gf-terrazzo',
        name: 'Sage Ceramic & Terrazzo',
        styleTag: 'Fresh Wellness',
        wallHex: '#f2f5f2',
        accentWallHex: '#6e8374',
        floorHex: '#dde3dd',
        upholsteryHex: '#f8fafc',
        woodHex: '#a58460',
        rugHex: '#8da192',
        description: 'Muted eucalyptus tile accent paired with speckled terrazzo floor & oak vanity.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '4 Mirror Vanity + Damp-Proof Downlights', wattage: 48, count: 4, circuitType: 'lighting', defaultOn: true },
      { id: 'appliance', kind: 'appliance', label: '2 × 25L Storage Geysers + Exhausts', wattage: 2100, count: 4, circuitType: 'power16A', defaultOn: false },
    ],
    wireEstimate: {
      circuitCode: 'GF-DB / CKT-BATH-1/2',
      lightingPoints: 4,
      fanPoints: 2,
      socket6APoints: 2,
      power16APoints: 2,
      wire1SqMmFt: 95,
      wire15SqMmFt: 75,
      wire25SqMmFt: 90,
      wire4SqMmFt: 80,
      conduitPvcFt: 72,
      modularBoxes: 4,
      estimatedCostINR: 16200,
      estimatedCostUSD: 195,
      routingNotes: 'Moisture-sealed 16A ELCB-protected geyser spurs + high-level exhaust points on West wall.',
    },
  },
  {
    id: 'ff-lounge',
    floor: 'First Floor',
    name: 'First Floor Family Lounge',
    dimensions: `18'-10.5" × 17'-0"`,
    areaSqFt: 321,
    elevationLevel: `+13'-6" FFL`,
    finishes: '5" Two-Way RCC slab (Y10 @ 6" c/c), open stairwell landing, lounge seating',
    description:
      'Central upper living hub connecting all four first-floor bedrooms with natural light from the West/South stairwell windows and access up to the roof terrace.',
    cutawayMode: 'ff-open',
    cameraPos: [10, 29, 15],
    cameraTarget: [0.2, 15.5, 0.2],
    simCameraPos: [-3.5, 20.8, 7.2],
    simCameraTarget: [2.2, 16.0, -1.5],
    humanPos: [3.2, 13.5, 4.0],
    humanRotY: -2.4,
    highlightBox: { center: [0.2, 15.5, 0.2], size: [18.875, 3.0, 17.0] },
    floorZoneRect: { x: 0.2, z: 0.1, w: 18.4, d: 16.5, yFloor: 13.56 },
    interiorLooks: [
      {
        id: 'lounge-slate-teak',
        name: 'Lounge Linen & Slate',
        styleTag: 'Family Hub',
        wallHex: '#f5f3ee',
        accentWallHex: '#465B75',
        floorHex: '#e3ded4',
        upholsteryHex: '#d5cdc0',
        woodHex: '#7a4d2c',
        rugHex: '#8c7a6b',
        description: 'Soft ivory upper lounge with slate accent paneling & warm L-sofa.',
      },
      {
        id: 'lounge-moss-oak',
        name: 'Sage Olive & Light Oak',
        styleTag: 'Reading Den',
        wallHex: '#f2f5f2',
        accentWallHex: '#778878',
        floorHex: '#dee4dc',
        upholsteryHex: '#bcc6bc',
        woodHex: '#a78057',
        rugHex: '#8d9b8e',
        description: 'Botanical green feature wall with natural oak shelving & wool floor rug.',
      },
      {
        id: 'lounge-mocha-gold',
        name: 'Mocha Suede & Walnut',
        styleTag: 'Evening Media',
        wallHex: '#eee8df',
        accentWallHex: '#3e332c',
        floorHex: '#d8cfc4',
        upholsteryHex: '#7c6b60',
        woodHex: '#523725',
        rugHex: '#5b4e46',
        description: 'Acoustic walnut paneling & rich mocha seating tailored for upper-level cinema.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '4 LED Ceiling Lights + Stair Sconces', wattage: 68, count: 6, circuitType: 'lighting', defaultOn: true },
      { id: 'fan', kind: 'fan', label: '1 Designer BLDC Ceiling Fan', wattage: 35, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'tv', kind: 'tv', label: '50" Lounge Media TV', wattage: 125, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'ac', kind: 'ac', label: '1.5T Inverter Split AC', wattage: 1450, count: 1, circuitType: 'power16A', defaultOn: false },
    ],
    wireEstimate: {
      circuitCode: 'FF-DB / CKT-L1 & LOUNGE-1',
      lightingPoints: 6,
      fanPoints: 1,
      socket6APoints: 4,
      power16APoints: 1,
      wire1SqMmFt: 175,
      wire15SqMmFt: 140,
      wire25SqMmFt: 85,
      wire4SqMmFt: 65,
      conduitPvcFt: 118,
      modularBoxes: 5,
      estimatedCostINR: 22400,
      estimatedCostUSD: 270,
      routingNotes: 'FF Sub-DB feeds off vertical 10 sq.mm riser shaft at Stairwell + two-way stairwell control.',
    },
  },
  {
    id: 'ff-bed2',
    floor: 'First Floor',
    name: 'First Floor Master Bed 2',
    dimensions: `18'-9" × 12'-0"`,
    areaSqFt: 225,
    elevationLevel: `+13'-6" FFL`,
    finishes: 'Aligned directly over GF Bed 1 along C1/C2 column grid, twin sunken baths adjacent',
    description:
      'Upper-level primary bedroom preserving the exact 18\'-9" × 12\'-0" structural bay, paired with two 6\'-0" × 12\'-0" sunken-slab toilets on the right.',
    cutawayMode: 'ff-open',
    cameraPos: [-8.2, 27.6, -10.2],
    cameraTarget: [0.5, 15.4, -15.4],
    simCameraPos: [-6.5, 21.2, -10.5],
    simCameraTarget: [0.5, 16.0, -16.8],
    humanPos: [-4.4, 13.5, -13.5],
    humanRotY: 0.85,
    highlightBox: { center: [-0.2, 15.5, -14.75], size: [18.75, 3.0, 12.0] },
    floorZoneRect: { x: -0.2, z: -14.8, w: 18.4, d: 11.6, yFloor: 13.56 },
    interiorLooks: [
      {
        id: 'bed2-emerald-walnut',
        name: 'Deep Sage & Walnut',
        styleTag: 'Executive Suite',
        wallHex: '#f3f5f1',
        accentWallHex: '#4f6356',
        floorHex: '#ddd7ca',
        upholsteryHex: '#5a6e60',
        woodHex: '#5c3c27',
        rugHex: '#929e92',
        description: 'Refined deep sage headboard wall with fluted walnut dressing niche.',
      },
      {
        id: 'bed2-slate-pearl',
        name: 'Pearl White & Slate Navy',
        styleTag: 'Contemporary Hotel',
        wallHex: '#f7f8fa',
        accentWallHex: '#334155',
        floorHex: '#e2e6eb',
        upholsteryHex: '#475569',
        woodHex: '#715643',
        rugHex: '#94a3b8',
        description: 'Crisp gallery white walls anchored by a matte slate bed backdrop.',
      },
      {
        id: 'bed2-clay-ash',
        name: 'Warm Clay & Honey Ash',
        styleTag: 'Cozy Retreat',
        wallHex: '#f8f2ea',
        accentWallHex: '#9d6b53',
        floorHex: '#e8dccb',
        upholsteryHex: '#b28771',
        woodHex: '#9f6c43',
        rugHex: '#c8b39e',
        description: 'Sunlit clay tones & blonde ash wood furniture with linen drapery.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '4 LED Downlights + Bedside Lamps', wattage: 60, count: 6, circuitType: 'lighting', defaultOn: true },
      { id: 'fan', kind: 'fan', label: '1 Silent BLDC Ceiling Fan', wattage: 32, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'tv', kind: 'tv', label: '43" Smart TV + Vanity Geyser Point', wattage: 95, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'ac', kind: 'ac', label: '1.5T Inverter Split AC', wattage: 1450, count: 1, circuitType: 'power16A', defaultOn: false },
    ],
    wireEstimate: {
      circuitCode: 'FF-DB / CKT-L2 & AC-2',
      lightingPoints: 6,
      fanPoints: 1,
      socket6APoints: 5,
      power16APoints: 1,
      wire1SqMmFt: 165,
      wire15SqMmFt: 135,
      wire25SqMmFt: 85,
      wire4SqMmFt: 70,
      conduitPvcFt: 112,
      modularBoxes: 5,
      estimatedCostINR: 21800,
      estimatedCostUSD: 264,
      routingNotes: 'Ceiling slab conduit dropped to headboard switchboards + twin adjacent toilet ELCB spurs.',
    },
  },
  {
    id: 'ff-bed3',
    floor: 'First Floor',
    name: 'East Bedroom 3 (North-Center)',
    dimensions: `12'-3" × 12'-0"`,
    areaSqFt: 147,
    elevationLevel: `+13'-6" FFL`,
    finishes: 'Supported by RB4 (9"×1\'-6") and CB1 (12"×5") concealed beam grid',
    description:
      'Quiet middle-right bedroom overlooking the North garden setback with a dedicated wardrobe alcove and direct entry from the family lounge.',
    cutawayMode: 'ff-open',
    cameraPos: [30, 28, -4],
    cameraTarget: [16.1, 15.5, -2.0],
    simCameraPos: [11.5, 20.8, 1.8],
    simCameraTarget: [17.0, 16.0, -3.5],
    humanPos: [12.0, 13.5, -2.6],
    humanRotY: 1.55,
    highlightBox: { center: [16.1, 15.5, -2.2], size: [12.25, 3.0, 12.0] },
    floorZoneRect: { x: 16.1, z: -2.5, w: 12.0, d: 11.8, yFloor: 13.56 },
    interiorLooks: [
      {
        id: 'bed3-sky-oak',
        name: 'Mist Blue & Natural Oak',
        styleTag: 'Guest / Study',
        wallHex: '#f4f6f9',
        accentWallHex: '#647d96',
        floorHex: '#e3e6eb',
        upholsteryHex: '#7189a3',
        woodHex: '#9d744f',
        rugHex: '#a9b8c7',
        description: 'Calm mist blue headboard feature with crisp white cabinetry & oak flooring.',
      },
      {
        id: 'bed3-sand-teak',
        name: 'Almond Cream & Teak',
        styleTag: 'Warm Heritage',
        wallHex: '#f6f1e6',
        accentWallHex: '#8d735b',
        floorHex: '#e4dacb',
        upholsteryHex: '#9f8772',
        woodHex: '#754829',
        rugHex: '#bfb09c',
        description: 'Soft almond plaster walls paired with full-height Burma teak grain accents.',
      },
      {
        id: 'bed3-mint-white',
        name: 'Eucalyptus Green & Chalk',
        styleTag: 'Youth Studio',
        wallHex: '#f3f6f4',
        accentWallHex: '#769182',
        floorHex: '#e2e8e4',
        upholsteryHex: '#5c7568',
        woodHex: '#b89469',
        rugHex: '#a8bbb0',
        description: 'Fresh eucalyptus backdrop suited for study desk & daytime garden views.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '3 Ceiling LED + Desk Task Light', wattage: 44, count: 4, circuitType: 'lighting', defaultOn: true },
      { id: 'fan', kind: 'fan', label: '1 Silent BLDC Ceiling Fan', wattage: 32, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'ac', kind: 'ac', label: '1.0T Inverter Split AC', wattage: 1150, count: 1, circuitType: 'power16A', defaultOn: false },
    ],
    wireEstimate: {
      circuitCode: 'FF-DB / CKT-L3 & AC-3',
      lightingPoints: 4,
      fanPoints: 1,
      socket6APoints: 4,
      power16APoints: 1,
      wire1SqMmFt: 120,
      wire15SqMmFt: 105,
      wire25SqMmFt: 70,
      wire4SqMmFt: 55,
      conduitPvcFt: 85,
      modularBoxes: 4,
      estimatedCostINR: 16800,
      estimatedCostUSD: 202,
      routingNotes: 'Short radial drop from FF-DB along Grid B partition wall + study desk 6A duplex sockets.',
    },
  },
  {
    id: 'ff-bed4-balcony',
    floor: 'First Floor',
    name: 'Front Bedroom 4 & Balcony',
    dimensions: `11'-6" × 10'-3" + 5'-6" Balcony`,
    areaSqFt: 184,
    elevationLevel: `+13'-6" FFL`,
    finishes: 'Toughened glass balcony balustrade, teak soffit louvers, East sunrise view',
    description:
      'Front-right bedroom opening onto the signature 5\'-6" deep East-facing balcony above the car porch, forming the primary architectural street elevation.',
    cutawayMode: 'ff-open',
    cameraPos: [30, 26, 26],
    cameraTarget: [15.5, 16.0, 14.0],
    simCameraPos: [12.0, 20.6, 17.5],
    simCameraTarget: [16.5, 16.2, 10.5],
    humanPos: [15.2, 13.5, 16.8],
    humanRotY: -2.8,
    highlightBox: { center: [15.5, 15.5, 13.5], size: [12.0, 3.0, 15.8] },
    floorZoneRect: { x: 16.0, z: 11.8, w: 11.8, d: 15.5, yFloor: 13.56 },
    interiorLooks: [
      {
        id: 'bed4-sunrise-slate',
        name: 'Sunrise Slate & Teak Deck',
        styleTag: 'Signature Balcony',
        wallHex: '#f4f5f7',
        accentWallHex: '#465B75',
        floorHex: '#dfd9ce',
        upholsteryHex: '#596e87',
        woodHex: '#c97539',
        rugHex: '#94a3b8',
        description: 'Echoes the exterior slate & grooved teak balcony C-frame seamlessly indoors.',
      },
      {
        id: 'bed4-coastal-linen',
        name: 'Coastal Chalk & Driftwood',
        styleTag: 'Breezy Terrace',
        wallHex: '#f8fafc',
        accentWallHex: '#7d8c99',
        floorHex: '#e6eaee',
        upholsteryHex: '#94a3b8',
        woodHex: '#a58c73',
        rugHex: '#cbd5e1',
        description: 'Light driftwood finishes opening onto the East sunrise glass balcony.',
      },
      {
        id: 'bed4-amber-espresso',
        name: 'Warm Cream & Espresso',
        styleTag: 'Suite Lounge',
        wallHex: '#f5efe6',
        accentWallHex: '#543f34',
        floorHex: '#dfd4c5',
        upholsteryHex: '#786254',
        woodHex: '#4a3222',
        rugHex: '#9e8878',
        description: 'Rich espresso wood accents contrasted by glowing balcony soffit downlights.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '3 Room LED + 4 Balcony Soffit Lights', wattage: 78, count: 7, circuitType: 'lighting', defaultOn: true },
      { id: 'fan', kind: 'fan', label: '1 Silent BLDC Ceiling Fan', wattage: 32, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'tv', kind: 'tv', label: '43" Sliding-Wall Smart TV', wattage: 95, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'ac', kind: 'ac', label: '1.5T Inverter Split AC', wattage: 1450, count: 1, circuitType: 'power16A', defaultOn: false },
    ],
    wireEstimate: {
      circuitCode: 'FF-DB / CKT-L4 & BALC-1',
      lightingPoints: 7,
      fanPoints: 1,
      socket6APoints: 4,
      power16APoints: 2,
      wire1SqMmFt: 155,
      wire15SqMmFt: 120,
      wire25SqMmFt: 85,
      wire4SqMmFt: 70,
      conduitPvcFt: 105,
      modularBoxes: 5,
      estimatedCostINR: 21500,
      estimatedCostUSD: 260,
      routingNotes: 'Includes 4 soffit LED loops embedded in 22\'-9" Balcony C-frame + weatherproof outdoor socket.',
    },
  },
  {
    id: 'ff-bed5-toilet3',
    floor: 'First Floor',
    name: 'Front Bedroom 5 & Toilet 3',
    dimensions: `12'-0" × 10'-9" + 4'-0" × 7'-0" Toilet`,
    areaSqFt: 157,
    elevationLevel: `+13'-6" FFL`,
    finishes: 'Sunken slab toilet (4\'-7.5" bay) above kitchen partition, East window bay',
    description:
      'Front-left bedroom situated above the Ground Floor Kitchen, paired with a compact 4\'-0" × 7\'-0" sunken-slab bathroom.',
    cutawayMode: 'ff-open',
    cameraPos: [-0.8, 27.2, 10.2],
    cameraTarget: [-3.2, 15.2, 16.4],
    simCameraPos: [-8.2, 20.6, 11.2],
    simCameraTarget: [-2.0, 15.8, 16.0],
    humanPos: [-0.2, 13.5, 12.2],
    humanRotY: 2.35,
    highlightBox: { center: [-1.25, 15.5, 14.75], size: [16.0, 3.0, 10.75] },
    floorZoneRect: { x: -1.4, z: 14.4, w: 15.4, d: 10.4, yFloor: 13.56 },
    interiorLooks: [
      {
        id: 'bed5-sage-box',
        name: 'Sage Box Frame & Ivory',
        styleTag: 'Elevation Match',
        wallHex: '#f5f6f3',
        accentWallHex: '#8d9b89',
        floorHex: '#e3e4dd',
        upholsteryHex: '#6c7c69',
        woodHex: '#8c5d3c',
        rugHex: '#a7b4a4',
        description: 'Carries the front 7\'-0" sage box window palette indoors with teak bed trim.',
      },
      {
        id: 'bed5-ochre-charcoal',
        name: 'Warm Ochre & Slate Grey',
        styleTag: 'Creative Loft',
        wallHex: '#f7f3eb',
        accentWallHex: '#b37a45',
        floorHex: '#e4ddd2',
        upholsteryHex: '#475569',
        woodHex: '#694328',
        rugHex: '#887b6f',
        description: 'Energetic ochre accent band paired with charcoal fabric & bright East window.',
      },
      {
        id: 'bed5-chalk-navy',
        name: 'Crisp Chalk & Deep Navy',
        styleTag: 'Classic Boy/Study',
        wallHex: '#f7f9fb',
        accentWallHex: '#2f4562',
        floorHex: '#dfe4eb',
        upholsteryHex: '#3f5878',
        woodHex: '#7d5b42',
        rugHex: '#8fa1b8',
        description: 'Clean navy headboard backdrop with matte ivory tiles & compact bath vanity.',
      },
    ],
    appliances: [
      { id: 'light', kind: 'light', label: '3 Room LED + Toilet 3 Vanity Light', wattage: 48, count: 4, circuitType: 'lighting', defaultOn: true },
      { id: 'fan', kind: 'fan', label: '1 Silent BLDC Ceiling Fan', wattage: 32, count: 1, circuitType: 'lighting', defaultOn: true },
      { id: 'ac', kind: 'ac', label: '1.0T Inverter Split AC + Geyser', wattage: 1650, count: 2, circuitType: 'power16A', defaultOn: false },
    ],
    wireEstimate: {
      circuitCode: 'FF-DB / CKT-L5 & BATH-3',
      lightingPoints: 4,
      fanPoints: 1,
      socket6APoints: 4,
      power16APoints: 2,
      wire1SqMmFt: 135,
      wire15SqMmFt: 110,
      wire25SqMmFt: 80,
      wire4SqMmFt: 65,
      conduitPvcFt: 92,
      modularBoxes: 5,
      estimatedCostINR: 18900,
      estimatedCostUSD: 228,
      routingNotes: 'Shared chase feeding Bed 5 7\'-0" window bay + 16A ELCB spur into Toilet 3 sunken slab.',
    },
  },
];

export const TOTAL_WIRE_SUMMARY = ROOM_SPECS.reduce(
  (acc, room) => {
    const w = room.wireEstimate;
    const totalRoomWatts = room.appliances.reduce((s, a) => s + a.wattage, 0);
    return {
      lightingPoints: acc.lightingPoints + w.lightingPoints,
      fanPoints: acc.fanPoints + w.fanPoints,
      socket6APoints: acc.socket6APoints + w.socket6APoints,
      power16APoints: acc.power16APoints + w.power16APoints,
      wire1SqMmFt: acc.wire1SqMmFt + w.wire1SqMmFt,
      wire15SqMmFt: acc.wire15SqMmFt + w.wire15SqMmFt,
      wire25SqMmFt: acc.wire25SqMmFt + w.wire25SqMmFt,
      wire4SqMmFt: acc.wire4SqMmFt + w.wire4SqMmFt,
      conduitPvcFt: acc.conduitPvcFt + w.conduitPvcFt,
      modularBoxes: acc.modularBoxes + w.modularBoxes,
      totalCostINR: acc.totalCostINR + w.estimatedCostINR,
      totalCostUSD: acc.totalCostUSD + w.estimatedCostUSD,
      connectedLoadWatts: acc.connectedLoadWatts + totalRoomWatts,
    };
  },
  {
    lightingPoints: 0,
    fanPoints: 0,
    socket6APoints: 0,
    power16APoints: 0,
    wire1SqMmFt: 0,
    wire15SqMmFt: 0,
    wire25SqMmFt: 0,
    wire4SqMmFt: 0,
    conduitPvcFt: 0,
    modularBoxes: 0,
    totalCostINR: 0,
    totalCostUSD: 0,
    connectedLoadWatts: 0,
  },
);

export const CONSTRUCTION_STAGES: ConstructionStage[] = [
  {
    id: 1,
    code: 'Stage 01',
    title: 'Site Clearing, Excavation & Sand/PCC Bed',
    shortTitle: 'Excavation & PCC',
    durationWeeks: 3,
    paymentPercent: 10,
    costSharePercent: 8,
    elevationRange: `-6'-0" to -4'-9" below NGL`,
    materialsUsed: [
      'Excavation for 12 isolated pits (6 × F1, 6 × F2)',
      'Removal of top 30–40 cm swelling clay soil',
      '5" compacted river sand/quarry dust cushion',
      '4" P.C.C. 1:3:6 lean concrete leveling bed',
    ],
    structuralNotes: [
      'Soil Bearing Capacity verified at 26 t/sq.m at 6\'-0" depth from NGL.',
      'Centerline grid A–B–C (32\'-3") & 1–2–3–4 (41\'-3") marked with lime & pegs.',
      'Excavated clay soil is strictly excluded from backfilling.',
    ],
    clientExplanation:
      'Before any concrete is poured, we strip the unstable topsoil, dig 12 deep foundation pits to hard strata at 5\'-6" to 6\'-0", compact the base, and pour a clean PCC bed so the structural footings sit level and dry.',
    cameraPos: [34, 24, 34],
    cameraTarget: [6.5, -2.5, 0],
    accentColor: '#D97706',
  },
  {
    id: 2,
    code: 'Stage 02',
    title: 'RCC Isolated Footings & Column Pedestals',
    shortTitle: 'Footings & Pedestals',
    durationWeeks: 4,
    paymentPercent: 15,
    costSharePercent: 14,
    elevationRange: `-4'-9" to +1'-9" (Pedestal)`,
    materialsUsed: [
      'F1 Footings (4\'-6" × 4\'-6", 1\'-4" deep): Y10 @ 6" c/c mesh',
      'F2 Footings (5\'-0" × 5\'-6", 1\'-6" deep): Y10 @ 5" c/c mesh',
      'C1 Columns (9" × 1\'-3"): 4-Y16 + 2-Y12 bars, Y8 ties',
      'C2 Columns (9" × 1\'-6"): 4-Y16 + 4-Y12 bars, Y8 ties',
    ],
    structuralNotes: [
      'M20 concrete (1:1.5:3, min 300 kg cement/m³) with 2" footing cover & 1" column cover.',
      'Fe 500/550D TOR steel with 47d tension anchorage & 50d lap length.',
      'Closer Y8 @ 4" c/c stirrup spacing at column-footing & beam junctions.',
    ],
    clientExplanation:
      'These 12 reinforced concrete pads and vertical steel cages form the skeleton anchoring your entire two-storey home. The larger F2 footings along Grids 2 and 3 carry the heaviest interior loads.',
    cameraPos: [32, 20, 32],
    cameraTarget: [6.5, -0.5, 0],
    accentColor: '#EA580C',
  },
  {
    id: 3,
    code: 'Stage 03',
    title: 'Plinth Beams, Basement Fill & Damp-Proof Slab',
    shortTitle: 'Plinth & Basement',
    durationWeeks: 3,
    paymentPercent: 12,
    costSharePercent: 11,
    elevationRange: `+1'-9" to +3'-0" FFL`,
    materialsUsed: [
      'PB1 (9"×1\'-3"): 3-12# top & bottom bars',
      'PB2 (9"×1\'-3"): 3-12# top, 3-16# bottom bars',
      'PB3 (9"×1\'-3"): 2-16#+1-12# top, 3-16# bottom',
      '3\'-0" compacted quarry dust fill + 4" PCC grade slab',
    ],
    structuralNotes: [
      'Belt beam BB1 (9" × 6") connects all 4.5" internal wall lines at basement level.',
      '2" M.Sand bed + 3" PCC 1:4:8 laid underneath every plinth beam.',
      'Finished Floor Level (FFL) raised +3\'-0" above NGL to protect from monsoon runoff.',
    ],
    clientExplanation:
      'Plinth beams tie all 12 columns together into a rigid frame at ground level, raising your home 3 feet above road level and sealing the floor against moisture and soil settlement.',
    cameraPos: [32, 22, 32],
    cameraTarget: [6.5, 2.5, 0],
    accentColor: '#CA8A04',
  },
  {
    id: 4,
    code: 'Stage 04',
    title: 'Ground Floor Columns, Brickwork, Lintels & Stair',
    shortTitle: 'Ground Masonry',
    durationWeeks: 5,
    paymentPercent: 18,
    costSharePercent: 16,
    elevationRange: `+3'-0" to +13'-6" GF Roof`,
    materialsUsed: [
      '9" external clay brick walls & 4.5" internal partitions',
      'Continuous 9"×6" RCC lintel band (2#10mm top/bottom)',
      '1\'-6" cantilevered RCC window sunshades (chajjas)',
      'Dog-leg RCC staircase Flight I & II (Y12 @ 6" c/c)',
    ],
    structuralNotes: [
      '2" thick RCC sill plates with 12" bearing provided at every window sill.',
      'Staircase dowels anchored into plinth with Section MLB (9"×1\'-3") landing beam.',
      '1\'-10" wide RCC kitchen platform slab cast at +2\'-8" counter height.',
    ],
    clientExplanation:
      'Your Ground Floor rooms take physical shape: the 31\'-6" × 17\'-0" Living Hall, 16\'-0" × 10\'-9" Kitchen, 18\'-9" × 12\'-0" Master Bed, Parking bay, and the two-flight staircase leading upstairs.',
    cameraPos: [36, 24, 34],
    cameraTarget: [6.5, 7.5, 0],
    accentColor: '#0284C7',
  },
  {
    id: 5,
    code: 'Stage 05',
    title: 'Ground Floor Roof Beams, Sunken Slabs & Slab Cast',
    shortTitle: 'GF Roof Slab',
    durationWeeks: 3,
    paymentPercent: 15,
    costSharePercent: 14,
    elevationRange: `+12'-0" to +13'-6" Deck`,
    materialsUsed: [
      'RB1 (9"×1\'-0"), RB2/RB3 (9"×1\'-3"), RB4/RB5 (9"×1\'-6")',
      'Concealed beams CB1 (12"×5") with 3-12Tor top & bottom',
      '5" & 6" Two-Way RCC slab (Y10 & Y8 @ 6" c/c)',
      '3 sunken toilet slabs (5\'-7.5" & 4\'-7.5" drops)',
    ],
    structuralNotes: [
      'Formwork removal: Slabs <=4.5m after 7 days; >4.5m after 14 days; Beams after 14–21 days.',
      'Cantilever props retained until curing completes; 20mm clear cover in slabs.',
      'Dedicated staircase cutout left open between Grid A2 and A3.',
    ],
    clientExplanation:
      'The first floor deck is poured monolithically in M20 concrete. Notice the three sunken bathroom bays depressed 5" below slab level so all drainage pipes stay hidden beneath the upper bathroom tiles.',
    cameraPos: [34, 28, 34],
    cameraTarget: [6.5, 11.5, 0],
    accentColor: '#0D9488',
  },
  {
    id: 6,
    code: 'Stage 06',
    title: 'First Floor Structure, Roof Slab & Terrace Parapet',
    shortTitle: 'First Floor & Terrace',
    durationWeeks: 6,
    paymentPercent: 15,
    costSharePercent: 18,
    elevationRange: `+13'-6" to +31'-9" Mumty`,
    materialsUsed: [
      'First Floor C1/C2 columns & 9"/4.5" brick masonry',
      '4 Bedrooms, Family Lounge, 3 Toilets & 5\'-6" Balcony slab',
      'FF Roof Beam & Two-Way RCC Terrace Roof Slab',
      '3\'-0" Parapet wall with drop pardi & Staircase Mumty',
    ],
    structuralNotes: [
      'Cantilever balcony slab reinforced from top of main beam (47d anchorage).',
      'Drop pardi & parapet cast monolithically with roof beam steel.',
      'Waterproofing screed & weather-course laid across the terrace deck.',
    ],
    clientExplanation:
      'The upper floor rises with 4 full bedrooms, the central family lounge, and the cantilevered 5\'-6" front balcony, crowned by the terrace slab, 3-foot parapet wall, and staircase headroom.',
    cameraPos: [38, 28, 38],
    cameraTarget: [6.5, 15.0, 0],
    accentColor: '#4F46E5',
  },
  {
    id: 7,
    code: 'Stage 07',
    title: 'MEP, Plastering, Flooring, Joinery & Elevation Finishes',
    shortTitle: 'Finishing & Handover',
    durationWeeks: 8,
    paymentPercent: 15,
    costSharePercent: 19,
    elevationRange: `Complete Turnkey Residence`,
    materialsUsed: [
      'Concealed plumbing, electrical conduits & sunken waterproofing',
      'Internal putty/emulsion & weatherproof exterior cladding',
      'Vitrified tile flooring, granite counters & sanitaryware',
      'Teakwood main door, UPVC windows, glass balcony & compound gate',
    ],
    structuralNotes: [
      'Brick-bat coba waterproofing tested for 48 hours in all 3 sunken toilets.',
      '51\'×51\' perimeter compound wall, driveway pavers & landscaping completed.',
      'Final architectural inspection & client key handover.',
    ],
    clientExplanation:
      'Every room comes alive with flooring, cabinetry, plumbing fixtures, teakwood and glass balcony railings, exterior architectural fins, compound wall, and landscaped setbacks ready for move-in.',
    cameraPos: [42, 26, 42],
    cameraTarget: [6.5, 12.0, 0],
    accentColor: '#059669',
  },
];

export const COST_TIERS: Record<
  CostTier,
  {
    label: string;
    ratePerSqFtINR: number;
    ratePerSqFtUSD: number;
    summary: string;
  }
> = {
  standard: {
    label: 'Standard Spec',
    ratePerSqFtINR: 1850,
    ratePerSqFtUSD: 24,
    summary: 'M20/Fe500 structure, standard vitrified tiles, flush doors, emulsion paint.',
  },
  premium: {
    label: 'Premium Spec',
    ratePerSqFtINR: 2350,
    ratePerSqFtUSD: 31,
    summary: 'Teakwood main entry, UPVC fenestration, Jaquar/Kohler sanitary, textured facade.',
  },
  luxury: {
    label: 'Luxury Turnkey',
    ratePerSqFtINR: 2950,
    ratePerSqFtUSD: 39,
    summary: 'Italian marble-look slabs, Burma teak louvers, smart lighting, modular kitchen.',
  },
};

export interface StageCostBreakdown {
  stage: ConstructionStage;
  stageCost: number;
  materialCost: number;
  laborCost: number;
  paymentMilestoneAmount: number;
  cumulativePayment: number;
  cumulativePercent: number;
}

export function calculateStageCosts(
  tier: CostTier,
  currency: CurrencyCode,
  includeCompoundAndExternal: boolean,
): {
  totalCost: number;
  baseRate: number;
  builtUpArea: number;
  externalAllowance: number;
  rows: StageCostBreakdown[];
} {
  const tierInfo = COST_TIERS[tier];
  const builtUpArea = PLOT_SPECS.totalBuiltUpSqFt + PLOT_SPECS.headroomSqFt; // 2,920 sq.ft total structural area
  const baseRate = currency === 'INR' ? tierInfo.ratePerSqFtINR : tierInfo.ratePerSqFtUSD;
  const buildingCost = builtUpArea * baseRate;
  const externalAllowance = includeCompoundAndExternal ? Math.round(buildingCost * 0.08) : 0;
  const totalCost = buildingCost + externalAllowance;

  let cumulativePayment = 0;
  let cumulativePercent = 0;

  const rows: StageCostBreakdown[] = CONSTRUCTION_STAGES.map((stage) => {
    const stageCost = Math.round((totalCost * stage.costSharePercent) / 100);
    const materialRatio = stage.id <= 3 ? 0.68 : stage.id <= 6 ? 0.64 : 0.62;
    const materialCost = Math.round(stageCost * materialRatio);
    const laborCost = stageCost - materialCost;
    const paymentMilestoneAmount = Math.round((totalCost * stage.paymentPercent) / 100);
    cumulativePayment += paymentMilestoneAmount;
    cumulativePercent += stage.paymentPercent;
    return {
      stage,
      stageCost,
      materialCost,
      laborCost,
      paymentMilestoneAmount,
      cumulativePayment,
      cumulativePercent,
    };
  });

  return {
    totalCost,
    baseRate,
    builtUpArea,
    externalAllowance,
    rows,
  };
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  if (currency === 'INR') {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    }
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2)} L`;
    }
    return `₹${amount.toLocaleString('en-IN')}`;
  }
  return `$${amount.toLocaleString('en-US')}`;
}

export function formatMoneyExact(amount: number, currency: CurrencyCode): string {
  if (currency === 'INR') {
    return `₹${amount.toLocaleString('en-IN')}`;
  }
  return `$${amount.toLocaleString('en-US')}`;
}

export const INTERACTIVE_POSE_SPOTS: InteractivePoseSpot[] = [
  {
    id: 'chair-gf-hall-sofa',
    kind: 'chair',
    roomId: 'gf-hall',
    label: 'Living Room 3-Seater Sofa',
    eyePos: [13.5, 6.15, 3.75],
    yaw: 0,
    pitch: 0.04,
    avatarPos: [13.5, 3.0, 3.65],
    avatarRotY: Math.PI,
    standExitPos: [9.2, 3.0, 3.8],
  },
  {
    id: 'chair-gf-dining',
    kind: 'chair',
    roomId: 'gf-hall',
    label: 'Dining Table Chair',
    eyePos: [1.15, 6.25, -1.0],
    yaw: Math.PI * 0.5,
    pitch: -0.06,
    avatarPos: [1.15, 3.0, -1.0],
    avatarRotY: -Math.PI * 0.5,
    standExitPos: [3.2, 3.0, -1.0],
  },
  {
    id: 'chair-gf-kitchen-bar',
    kind: 'chair',
    roomId: 'gf-kitchen',
    label: 'Kitchen Bistro Stool',
    eyePos: [4.8, 6.25, 12.6],
    yaw: 2.45,
    pitch: -0.06,
    avatarPos: [4.8, 3.0, 12.6],
    avatarRotY: -0.65,
    standExitPos: [2.8, 3.0, 12.2],
  },
  {
    id: 'bed-gf-1',
    kind: 'bed',
    roomId: 'gf-bed1',
    label: 'Master Bed 1 King Mattress',
    eyePos: [0.2, 5.25, -17.55],
    yaw: Math.PI,
    pitch: 0.22,
    avatarPos: [0.2, 4.7, -17.3],
    avatarRotY: 0,
    standExitPos: [-4.0, 3.0, -15.0],
  },
  {
    id: 'chair-gf-bed1',
    kind: 'chair',
    roomId: 'gf-bed1',
    label: 'Master Bed 1 Reading Chair',
    eyePos: [-6.1, 6.2, -17.65],
    yaw: -2.45,
    pitch: -0.04,
    avatarPos: [-6.2, 3.0, -17.8],
    avatarRotY: 0.65,
    standExitPos: [-4.6, 3.0, -15.5],
  },
  {
    id: 'chair-ff-lounge',
    kind: 'chair',
    roomId: 'ff-lounge',
    label: 'Family Lounge Sofa',
    eyePos: [-3.65, 16.65, 1.0],
    yaw: -Math.PI * 0.52,
    pitch: 0.04,
    avatarPos: [-3.65, 13.5, 1.0],
    avatarRotY: Math.PI * 0.5,
    standExitPos: [-1.2, 13.5, 2.2],
  },
  {
    id: 'bed-ff-2',
    kind: 'bed',
    roomId: 'ff-bed2',
    label: 'First Floor Master Bed 2',
    eyePos: [0.2, 15.75, -17.55],
    yaw: Math.PI,
    pitch: 0.22,
    avatarPos: [0.2, 15.2, -17.3],
    avatarRotY: 0,
    standExitPos: [-4.0, 13.5, -15.0],
  },
  {
    id: 'chair-ff-bed2',
    kind: 'chair',
    roomId: 'ff-bed2',
    label: 'Master Bed 2 Lounge Chair',
    eyePos: [-6.1, 16.7, -17.65],
    yaw: -2.45,
    pitch: -0.04,
    avatarPos: [-6.2, 13.5, -17.8],
    avatarRotY: 0.65,
    standExitPos: [-4.6, 13.5, -15.5],
  },
  {
    id: 'bed-ff-3',
    kind: 'bed',
    roomId: 'ff-bed3',
    label: 'East Bedroom 3 Bed',
    eyePos: [18.25, 15.75, -2.5],
    yaw: Math.PI * 0.5,
    pitch: 0.22,
    avatarPos: [18.0, 15.2, -2.5],
    avatarRotY: -Math.PI * 0.5,
    standExitPos: [12.8, 13.5, -2.5],
  },
  {
    id: 'chair-ff-bed3-study',
    kind: 'chair',
    roomId: 'ff-bed3',
    label: 'Bed 3 Study Desk Chair',
    eyePos: [13.0, 16.75, -5.2],
    yaw: 0,
    pitch: -0.1,
    avatarPos: [13.0, 13.5, -5.2],
    avatarRotY: Math.PI,
    standExitPos: [13.0, 13.5, -3.5],
  },
  {
    id: 'bed-ff-4',
    kind: 'bed',
    roomId: 'ff-bed4-balcony',
    label: 'Front Bedroom 4 Bed',
    eyePos: [18.25, 15.75, 9.0],
    yaw: Math.PI * 0.5,
    pitch: 0.22,
    avatarPos: [18.0, 15.2, 9.0],
    avatarRotY: -Math.PI * 0.5,
    standExitPos: [13.2, 13.5, 9.0],
  },
  {
    id: 'chair-ff-balcony',
    kind: 'chair',
    roomId: 'ff-bed4-balcony',
    label: 'Front Balcony Lounge Chair',
    eyePos: [11.8, 16.65, 17.6],
    yaw: Math.PI,
    pitch: -0.05,
    avatarPos: [11.8, 13.5, 17.6],
    avatarRotY: 0,
    standExitPos: [14.0, 13.5, 16.5],
  },
  {
    id: 'bed-ff-5',
    kind: 'bed',
    roomId: 'ff-bed5-toilet3',
    label: 'Front Bedroom 5 Bed',
    eyePos: [-3.2, 15.75, 16.55],
    yaw: 0,
    pitch: 0.22,
    avatarPos: [-3.2, 15.2, 16.3],
    avatarRotY: Math.PI,
    standExitPos: [-3.2, 13.5, 10.6],
  },
];

export function detectRoomAtPosition(x: number, floorY: number, z: number): string {
  const isFirstFloor = floorY >= 10.5;
  if (!isFirstFloor) {
    if (floorY < 1.8 || (x >= 7.2 && z >= 9.2)) return 'gf-parking';
    if (z <= -8.8) return x < 9.8 ? 'gf-bed1' : 'gf-toilets';
    if (z >= 9.0 && x < 7.2) return 'gf-kitchen';
    return 'gf-hall';
  }
  if (z <= -8.8 && x < 9.8) return 'ff-bed2';
  if (z >= 9.0 && x < 9.8) return 'ff-bed5-toilet3';
  if (x >= 9.8 && z < 3.6) return 'ff-bed3';
  if (x >= 9.8 && z >= 3.6) return 'ff-bed4-balcony';
  return 'ff-lounge';
}
