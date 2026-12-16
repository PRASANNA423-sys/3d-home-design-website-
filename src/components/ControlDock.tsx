import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudFog,
  CloudRain,
  CloudSun,
  Footprints,
  Layers,
  Lightbulb,
  Maximize2,
  MoonStar,
  Palette,
  PanelTop,
  PanelTopClose,
  Pause,
  Play,
  PlugZap,
  RotateCw,
  Ruler,
  Sparkles,
  Sun,
  Table2,
  UserCheck,
} from 'lucide-react';
import {
  AppMode,
  CLIMATE_PRESETS,
  COLOR_PALETTES,
  CONSTRUCTION_STAGES,
  COST_TIERS,
  ClimateMode,
  ColorPalette,
  CostTier,
  CurrencyCode,
  CutawayMode,
  ElevationPreset,
  GraphicsQualityMode,
  ROOM_SPECS,
  SUN_TIME_PRESETS,
  StageCostBreakdown,
  TOTAL_WIRE_SUMMARY,
  computeSunEnvironment,
  formatMoney,
  formatMoneyExact,
} from '../data/houseSpecs';

export type RoomTourSubTab = 'visit' | 'looks' | 'electric' | 'wiring';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  headerHidden: boolean;
  onToggleHeader: () => void;
  onEnterFullScreenView: () => void;
  mode: AppMode;
  cutawayMode: CutawayMode;
  onChangeCutaway: (c: CutawayMode) => void;
  elevationPreset: ElevationPreset;
  onSelectElevation: (e: ElevationPreset) => void;
  palette: ColorPalette;
  onSelectPalette: (p: ColorPalette) => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  showBlueprint: boolean;
  onToggleBlueprint: () => void;
  explodedAmount: number;
  onChangeExploded: (val: number) => void;
  sunAzimuthDeg: number;
  onChangeSun: (deg: number) => void;
  climate: ClimateMode;
  onChangeClimate: (c: ClimateMode) => void;
  graphicsQuality: GraphicsQualityMode;
  onChangeGraphicsQuality: (q: GraphicsQualityMode) => void;
  autoOrbit: boolean;
  onToggleAutoOrbit: () => void;
  // Room tour & simulation
  activeRoomId: string;
  onSelectRoom: (id: string) => void;
  autoTour: boolean;
  onToggleAutoTour: () => void;
  tourSubTab: RoomTourSubTab;
  onChangeTourSubTab: (tab: RoomTourSubTab) => void;
  simulationActive: boolean;
  onToggleSimulation: () => void;
  tourCameraStyle: 'overview' | 'walkthrough';
  onChangeTourCameraStyle: (style: 'overview' | 'walkthrough') => void;
  roomInteriorLookIdxByRoom: Record<string, number>;
  onSelectRoomLook: (roomId: string, lookIdx: number) => void;
  electricalTogglesByRoom: Record<string, Record<string, boolean>>;
  onToggleAppliance: (roomId: string, applianceId: string) => void;
  onSetAllRoomAppliances: (roomId: string, on: boolean) => void;
  onStartEyeWalk: () => void;
  // Stages
  activeStageId: number;
  onSelectStage: (id: number) => void;
  autoStagePlay: boolean;
  onToggleAutoStage: () => void;
  // Cost 3D
  costTier: CostTier;
  onChangeCostTier: (tier: CostTier) => void;
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
  includeExternal: boolean;
  onToggleExternal: () => void;
  costSummary: {
    totalCost: number;
    baseRate: number;
    builtUpArea: number;
    rows: StageCostBreakdown[];
  };
  onOpenFullSchedule: () => void;
}

const ELEVATION_OPTIONS: Array<{ id: ElevationPreset; label: string }> = [
  { id: 'iso-front', label: '3D Iso' },
  { id: 'front-east', label: 'Front (East)' },
  { id: 'side-south', label: 'South' },
  { id: 'rear-west', label: 'Rear (West)' },
  { id: 'side-north', label: 'North' },
  { id: 'top-plan', label: 'Top Plan' },
  { id: 'aerial-drone', label: 'Aerial' },
];

const CUTAWAY_OPTIONS: Array<{ id: CutawayMode; label: string }> = [
  { id: 'full', label: 'Full Exterior' },
  { id: 'ff-open', label: 'First Floor' },
  { id: 'gf-open', label: 'Ground Floor' },
  { id: 'structural', label: 'RCC Frame' },
];

const TOUR_SUBTABS: Array<{ id: RoomTourSubTab; label: string }> = [
  { id: 'visit', label: 'Room Visit' },
  { id: 'looks', label: '3 Interior Looks' },
  { id: 'electric', label: 'Electricity Sim' },
  { id: 'wiring', label: 'Wire Work Est.' },
];

const GRAPHICS_OPTIONS: Array<{ id: GraphicsQualityMode; label: string; title: string }> = [
  { id: 'auto', label: 'Auto', title: 'Auto-tuned for this PC or Android GPU' },
  { id: 'ultra', label: 'Ultra HD', title: 'Maximum shadows, crisp textures & full weather particles' },
  { id: 'smooth', label: 'Smooth', title: 'Balanced DPR & shadows for ultra-fluid mobile FPS' },
];

function renderClimateIcon(mode: ClimateMode, active: boolean) {
  const cls = `w-3.5 h-3.5 shrink-0 ${active ? 'text-slate-950' : 'text-sky-300'}`;
  switch (mode) {
    case 'clear':
      return <Sun className={cls} />;
    case 'breeze':
      return <CloudSun className={cls} />;
    case 'monsoon':
      return <CloudRain className={cls} />;
    case 'mist':
      return <CloudFog className={cls} />;
    case 'twilight':
      return <MoonStar className={cls} />;
  }
}

export function ControlDock(props: ControlDockProps) {
  const activeRoomIdx = ROOM_SPECS.findIndex((r) => r.id === props.activeRoomId);
  const activeRoom = ROOM_SPECS[Math.max(0, activeRoomIdx)];
  const activeLookIdx = props.roomInteriorLookIdxByRoom[activeRoom.id] ?? 0;
  const activeRoomToggles = props.electricalTogglesByRoom[activeRoom.id] ?? {};
  const sunEnv = computeSunEnvironment(props.sunAzimuthDeg);

  const activeRoomLiveWatts = activeRoom.appliances.reduce(
    (sum, app) => sum + ((activeRoomToggles[app.id] ?? app.defaultOn) ? app.wattage : 0),
    0,
  );
  const totalHouseLiveWatts = ROOM_SPECS.reduce((houseSum, rm) => {
    const rt = props.electricalTogglesByRoom[rm.id] ?? {};
    return (
      houseSum +
      rm.appliances.reduce((s, app) => s + ((rt[app.id] ?? app.defaultOn) ? app.wattage : 0), 0)
    );
  }, 0);

  const activeStage =
    CONSTRUCTION_STAGES.find((s) => s.id === props.activeStageId) ?? CONSTRUCTION_STAGES[0];
  const activeCostRow =
    props.costSummary.rows.find((r) => r.stage.id === props.activeStageId) ??
    props.costSummary.rows[0];

  const stepRoom = (delta: number) => {
    const nextIdx = (activeRoomIdx + delta + ROOM_SPECS.length) % ROOM_SPECS.length;
    props.onSelectRoom(ROOM_SPECS[nextIdx].id);
  };

  const stepStage = (delta: number) => {
    const nextId = Math.min(7, Math.max(1, props.activeStageId + delta));
    props.onSelectStage(nextId);
  };

  return (
    <div
      className={`fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-0.75rem)] sm:w-[min(1040px,96vw)] max-w-[calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right))] transition-transform duration-200 ease-out pointer-events-none ${
        props.collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Hide Header / Full Screen Handle */}
      <div className="flex flex-wrap justify-center items-center gap-1.5 mb-1 pointer-events-auto">
        <button
          type="button"
          onClick={props.onToggleCollapse}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:py-1 min-h-[34px] text-xs font-medium text-slate-200 bg-[#141a24] border border-slate-700/80 rounded-t-lg hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={props.collapsed ? 'Show Controls' : 'Hide Controls'}
        >
          {props.collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>
            {props.collapsed ? 'Show Dock' : 'Hide Dock'}
            <span className="hidden sm:inline"> (H)</span>
          </span>
        </button>

        <button
          type="button"
          onClick={props.onToggleHeader}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 min-h-[34px] text-xs font-medium text-slate-200 bg-[#141a24] border border-slate-700/80 rounded-t-lg hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title={props.headerHidden ? 'Show Header & Spec Card' : 'Hide Header & Spec Card'}
        >
          {props.headerHidden ? <PanelTop className="w-3.5 h-3.5 text-amber-400" /> : <PanelTopClose className="w-3.5 h-3.5" />}
          <span>{props.headerHidden ? 'Show Header' : 'Hide Header'}</span>
        </button>

        {!props.collapsed && (
          <button
            type="button"
            onClick={props.onEnterFullScreenView}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 min-h-[34px] text-xs font-medium text-amber-200 bg-[#141a24] border border-amber-500/40 rounded-t-lg hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Hide Header & Dock for Full 3D Screen (F)"
          >
            <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Full View</span>
          </button>
        )}
      </div>

      {/* Main Dock Surface (Solid dark slate — zero backdrop-blur over WebGL, bounded mobile height) */}
      <div className="pointer-events-auto bg-[#131822]/96 border border-slate-700/90 rounded-xl shadow-2xl px-3 py-2.5 sm:px-4 sm:py-3 text-slate-100 max-h-[42dvh] sm:max-h-[48dvh] overflow-y-auto overscroll-contain studio-scroll">
        {props.mode === 'model' && (
          <div className="flex flex-col gap-2.5">
            {/* Row 1: Elevations & Floor Cutaway */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-3">
              <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar max-w-full">
                {ELEVATION_OPTIONS.map((el) => (
                  <button
                    key={el.id}
                    type="button"
                    onClick={() => props.onSelectElevation(el.id)}
                    className={`min-h-[34px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      props.elevationPreset === el.id
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    {el.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar max-w-full">
                {CUTAWAY_OPTIONS.map((cut) => (
                  <button
                    key={cut.id}
                    type="button"
                    onClick={() => props.onChangeCutaway(cut.id)}
                    className={`min-h-[34px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      props.cutawayMode === cut.id
                        ? 'bg-slate-100 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    {cut.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2: Color Palettes, Explode, Sun Time-of-Day Shadows & Plan Overlays */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pt-2 border-t border-slate-800/90">
              {/* Exterior & Interior Color Palettes */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
                <span className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
                  Palette
                </span>
                <div className="flex items-center gap-1.5">
                  {COLOR_PALETTES.map((pal) => {
                    const active = pal.id === props.palette.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => props.onSelectPalette(pal)}
                        title={`${pal.name} — ${pal.subtitle}`}
                        className={`min-h-[34px] sm:min-h-0 flex items-center gap-1.5 px-2.5 sm:px-2 py-1 rounded-md border text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-slate-800 text-white'
                            : 'border-slate-700/80 bg-[#0c1017] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-white/20 shrink-0"
                          style={{ backgroundColor: pal.exteriorMain }}
                        />
                        <span
                          className="w-2.5 h-3.5 rounded-sm border border-white/20 shrink-0"
                          style={{ backgroundColor: pal.claddingWood }}
                        />
                        <span className="hidden md:inline">{pal.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time-of-Day Shadow Casting + Explode + Blueprint */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 max-w-full">
                <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar max-w-full">
                  <Sun className="w-3.5 h-3.5 text-amber-400 ml-1.5 mr-0.5 shrink-0" />
                  {SUN_TIME_PRESETS.map((preset) => {
                    const isActive = sunEnv.preset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => props.onChangeSun(preset.azimuthDeg)}
                        title={preset.timeLabel}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  <input
                    type="range"
                    min={0}
                    max={355}
                    step={5}
                    value={props.sunAzimuthDeg}
                    onChange={(e) => props.onChangeSun(parseInt(e.target.value, 10))}
                    title={`Sun Azimuth ${props.sunAzimuthDeg}° (${sunEnv.timeLabel})`}
                    className="w-16 mx-1.5 accent-amber-500 cursor-pointer"
                  />
                </div>

                <label className="flex items-center gap-1.5 text-xs text-slate-300 whitespace-nowrap shrink-0">
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Explode</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={props.explodedAmount}
                    onChange={(e) => props.onChangeExploded(parseFloat(e.target.value))}
                    className="w-16 accent-amber-500 cursor-pointer"
                  />
                </label>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={props.onToggleBlueprint}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      props.showBlueprint
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-[#0c1017] border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    Floor Plan
                  </button>
                  <button
                    type="button"
                    onClick={props.onToggleDimensions}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      props.showDimensions
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-[#0c1017] border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Measures</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Row 3: Realistic Climate Transformation & Graphics Quality (PC / Android) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-800/90">
              <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar max-w-full">
                <span className="text-[11px] font-medium text-slate-400 px-1.5 whitespace-nowrap shrink-0">
                  Climate
                </span>
                {CLIMATE_PRESETS.map((cl) => {
                  const active = props.climate === cl.id;
                  return (
                    <button
                      key={cl.id}
                      type="button"
                      onClick={() => props.onChangeClimate(cl.id)}
                      title={`${cl.label} — ${cl.subtitle}`}
                      className={`min-h-[34px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-sky-400 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                      }`}
                    >
                      {renderClimateIcon(cl.id, active)}
                      <span>{cl.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 max-w-full shrink-0">
                <button
                  type="button"
                  onClick={props.onToggleAutoOrbit}
                  title="Cinematic Showcase Orbit"
                  className={`min-h-[34px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    props.autoOrbit
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-[#0c1017] border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <RotateCw className={`w-3.5 h-3.5 ${props.autoOrbit ? 'animate-spin text-amber-400' : 'text-slate-400'}`} />
                  <span>Showcase</span>
                </button>

                <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar max-w-full shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 ml-1.5 mr-0.5 shrink-0" />
                  <span className="text-[11px] font-medium text-slate-400 pr-1 whitespace-nowrap shrink-0">
                    3D Quality
                  </span>
                  {GRAPHICS_OPTIONS.map((gq) => {
                    const active = props.graphicsQuality === gq.id;
                    return (
                      <button
                        key={gq.id}
                        type="button"
                        onClick={() => props.onChangeGraphicsQuality(gq.id)}
                        title={gq.title}
                        className={`min-h-[32px] sm:min-h-0 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                        }`}
                      >
                        {gq.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {props.mode === 'tour' && (
          <div className="flex flex-col gap-2.5">
            {/* Top Bar inside Room Tour Dock: Sub-Tabs + Simulation Mode Switch + Step Controls */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 pb-2 border-b border-slate-800/90">
              <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar max-w-full">
                {TOUR_SUBTABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => props.onChangeTourSubTab(tab.id)}
                    className={`min-h-[34px] sm:min-h-0 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      props.tourSubTab === tab.id
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={props.onToggleSimulation}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    props.simulationActive
                      ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                      : 'bg-[#0c1017] border-slate-700 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{props.simulationActive ? 'Simulation ON' : 'Human Sim'}</span>
                </button>

                {props.simulationActive && (
                  <div className="flex items-center gap-1 bg-[#0c1017] p-0.5 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => props.onChangeTourCameraStyle('walkthrough')}
                      className={`min-h-[32px] px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        props.tourCameraStyle === 'walkthrough'
                          ? 'bg-slate-100 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Eye View
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onChangeTourCameraStyle('overview')}
                      className={`min-h-[32px] px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        props.tourCameraStyle === 'overview'
                          ? 'bg-slate-100 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Overview
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => stepRoom(-1)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center p-1.5 rounded-lg bg-[#0c1017] border border-slate-700 text-slate-200 hover:bg-slate-800 cursor-pointer"
                    aria-label="Previous Room"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={props.onToggleAutoTour}
                    className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      props.autoTour
                        ? 'bg-amber-500 border-amber-400 text-slate-950 font-semibold'
                        : 'bg-[#0c1017] border-slate-700 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {props.autoTour ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{props.autoTour ? 'Pause' : 'Walk'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => stepRoom(1)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center p-1.5 rounded-lg bg-[#0c1017] border border-slate-700 text-slate-200 hover:bg-slate-800 cursor-pointer"
                    aria-label="Next Room"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Sub-Tab Body */}
            {props.tourSubTab === 'visit' && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span>{activeRoom.floor}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-amber-300">{activeRoom.dimensions}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{activeRoom.areaSqFt} sq.ft</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeRoom.elevationLevel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-300">
                      Look: {activeRoom.interiorLooks[activeLookIdx].name}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-white mt-0.5 truncate">
                    {activeRoom.name}
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">{activeRoom.description}</p>
                </div>

                {/* Quick Eye-View Walk Launch + Sun Shadow + Climate Switcher */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={props.onStartEyeWalk}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Footprints className="w-3.5 h-3.5" />
                    <span>Walk &amp; Operate Home</span>
                  </button>

                  <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800">
                    <Sun className="w-3.5 h-3.5 text-amber-400 ml-1" />
                    {SUN_TIME_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => props.onChangeSun(preset.azimuthDeg)}
                        className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          sunEnv.preset === preset.id
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar max-w-full">
                    {CLIMATE_PRESETS.map((cl) => {
                      const active = props.climate === cl.id;
                      return (
                        <button
                          key={cl.id}
                          type="button"
                          onClick={() => props.onChangeClimate(cl.id)}
                          title={cl.label}
                          className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-sky-400 text-slate-950 font-semibold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {renderClimateIcon(cl.id, active)}
                          <span>{cl.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {props.tourSubTab === 'looks' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {activeRoom.interiorLooks.map((look, idx) => {
                  const selected = activeLookIdx === idx;
                  return (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => props.onSelectRoomLook(activeRoom.id, idx)}
                      className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-800 border-amber-400 text-white'
                          : 'bg-[#0c1017] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">
                          <Palette className="w-3 h-3 inline mr-1.5 text-amber-400" />
                          {idx + 1}. {look.name}
                        </span>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                          {look.styleTag}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{look.description}</p>
                      <div className="flex items-center gap-1.5 mt-2">
                        {[
                          { c: look.wallHex, label: 'Wall' },
                          { c: look.accentWallHex, label: 'Accent' },
                          { c: look.floorHex, label: 'Floor' },
                          { c: look.woodHex, label: 'Wood' },
                          { c: look.upholsteryHex, label: 'Fabric' },
                        ].map((sw) => (
                          <span
                            key={sw.label}
                            title={sw.label}
                            className="w-4 h-3 rounded-sm border border-white/25"
                            style={{ backgroundColor: sw.c }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {props.tourSubTab === 'electric' && (
              <div className="flex flex-col gap-2">
                {!props.simulationActive ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0c1017] border border-slate-800 rounded-lg px-3 py-2.5">
                    <div className="text-xs text-slate-300">
                      Electricity simulation controls (Lights, Ceiling Fans, TV Unit &amp; AC) operate inside{' '}
                      <strong className="text-white font-semibold">Human Simulation Mode</strong> during room-by-room visits.
                    </div>
                    <button
                      type="button"
                      onClick={props.onToggleSimulation}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <PlugZap className="w-3.5 h-3.5" />
                      <span>Activate Room Power Simulation</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-slate-300 tabular-nums">
                        <span className="font-semibold text-white">{activeRoom.name} Load:</span>
                        <span className="font-mono-tabular text-emerald-300 font-semibold">
                          {activeRoomLiveWatts.toLocaleString()} W Active
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-slate-400">
                          Whole House Running: {totalHouseLiveWatts.toLocaleString()} W
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => props.onSetAllRoomAppliances(activeRoom.id, true)}
                          className="px-2 py-1 text-[11px] font-medium bg-emerald-500/20 border border-emerald-400/70 text-emerald-200 rounded hover:bg-emerald-500/30 cursor-pointer"
                        >
                          All ON
                        </button>
                        <button
                          type="button"
                          onClick={() => props.onSetAllRoomAppliances(activeRoom.id, false)}
                          className="px-2 py-1 text-[11px] font-medium bg-[#0c1017] border border-slate-700 text-slate-300 rounded hover:text-white cursor-pointer"
                        >
                          All OFF
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {activeRoom.appliances.map((app) => {
                        const isOn = activeRoomToggles[app.id] ?? app.defaultOn;
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => props.onToggleAppliance(activeRoom.id, app.id)}
                            className={`flex items-center justify-between gap-2 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                              isOn
                                ? 'bg-slate-800 border-emerald-400/80 text-white'
                                : 'bg-[#0c1017] border-slate-800 text-slate-400 hover:border-slate-600'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate flex items-center gap-1.5">
                                <Lightbulb
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isOn ? 'text-amber-400' : 'text-slate-500'
                                  }`}
                                />
                                <span className="truncate">{app.label}</span>
                              </div>
                              <div className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                                {app.wattage} W · {app.circuitType === 'power16A' ? '16A Power' : '6A Lighting'}
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                isOn ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {isOn ? 'ON' : 'OFF'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {props.tourSubTab === 'wiring' && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-300 tabular-nums">
                    <span className="font-semibold text-amber-300">
                      {activeRoom.wireEstimate.circuitCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Room Electrical Est:{' '}
                      <strong className="text-white font-semibold font-mono-tabular">
                        {formatMoneyExact(
                          props.currency === 'INR'
                            ? activeRoom.wireEstimate.estimatedCostINR
                            : activeRoom.wireEstimate.estimatedCostUSD,
                          props.currency,
                        )}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-400 font-mono-tabular">
                      Full House Wire Total:{' '}
                      {formatMoney(
                        props.currency === 'INR'
                          ? TOTAL_WIRE_SUMMARY.totalCostINR
                          : TOTAL_WIRE_SUMMARY.totalCostUSD,
                        props.currency,
                      )}{' '}
                      ({TOTAL_WIRE_SUMMARY.conduitPvcFt} ft conduit)
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-[#0c1017] p-0.5 rounded border border-slate-800">
                    {(['INR', 'USD'] as CurrencyCode[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => props.onChangeCurrency(c)}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                          props.currency === c
                            ? 'bg-slate-100 text-slate-950 font-semibold'
                            : 'text-slate-300'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs bg-[#0c1017] border border-slate-800 rounded-lg p-2 tabular-nums">
                  <div>
                    <div className="text-[10px] text-slate-400">1.0 sq.mm Light</div>
                    <div className="font-mono-tabular font-semibold text-white">
                      {activeRoom.wireEstimate.wire1SqMmFt} ft
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">1.5 sq.mm Sockets</div>
                    <div className="font-mono-tabular font-semibold text-white">
                      {activeRoom.wireEstimate.wire15SqMmFt} ft
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">2.5 sq.mm Neutral/Sub</div>
                    <div className="font-mono-tabular font-semibold text-white">
                      {activeRoom.wireEstimate.wire25SqMmFt} ft
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">4.0 sq.mm AC/Power</div>
                    <div className="font-mono-tabular font-semibold text-amber-300">
                      {activeRoom.wireEstimate.wire4SqMmFt} ft
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">PVC Conduit / Boxes</div>
                    <div className="font-mono-tabular font-semibold text-white">
                      {activeRoom.wireEstimate.conduitPvcFt} ft / {activeRoom.wireEstimate.modularBoxes} box
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Points (L/F/6A/16A)</div>
                    <div className="font-mono-tabular font-semibold text-emerald-300">
                      {activeRoom.wireEstimate.lightingPoints}/{activeRoom.wireEstimate.fanPoints}/
                      {activeRoom.wireEstimate.socket6APoints}/{activeRoom.wireEstimate.power16APoints}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 line-clamp-2 sm:truncate">
                  {activeRoom.wireEstimate.routingNotes}
                </div>
              </div>
            )}

            {/* Room-by-Room Navigation Strip */}
            <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar">
              {ROOM_SPECS.map((room, idx) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => props.onSelectRoom(room.id)}
                  className={`min-h-[34px] sm:min-h-0 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    room.id === props.activeRoomId
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  {idx + 1}. {room.name.split('(')[0].trim()}
                </button>
              ))}
            </div>
          </div>
        )}

        {props.mode === 'stages' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex-1 min-w-[240px]">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-amber-300">{activeStage.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeStage.elevationRange}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{activeStage.durationWeeks} weeks</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-emerald-300">
                    {activeStage.paymentPercent}% milestone
                  </span>
                </div>
                <div className="text-sm font-semibold text-white mt-0.5">{activeStage.title}</div>
                <p className="text-xs text-slate-300 mt-0.5">{activeStage.clientExplanation}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-[11px] text-slate-400">
                  {activeStage.materialsUsed.slice(0, 3).map((m) => (
                    <span key={m} className="truncate max-w-[300px]">
                      • {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => stepStage(-1)}
                  disabled={props.activeStageId <= 1}
                  className="p-1.5 rounded-lg bg-[#0c1017] border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  aria-label="Previous Stage"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={props.onToggleAutoStage}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    props.autoStagePlay
                      ? 'bg-amber-500 border-amber-400 text-slate-950 font-semibold'
                      : 'bg-[#0c1017] border-slate-700 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {props.autoStagePlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{props.autoStagePlay ? 'Pause Build' : 'Animate Build'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => stepStage(1)}
                  disabled={props.activeStageId >= 7}
                  className="p-1.5 rounded-lg bg-[#0c1017] border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  aria-label="Next Stage"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex md:grid md:grid-cols-7 gap-1.5 md:gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar">
              {CONSTRUCTION_STAGES.map((st) => {
                const isActive = st.id === props.activeStageId;
                const isDone = st.id < props.activeStageId;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => props.onSelectStage(st.id)}
                    className={`min-h-[36px] md:min-h-0 min-w-[112px] md:min-w-0 shrink-0 px-2.5 md:px-2 py-1.5 text-xs font-medium rounded-md transition-colors truncate cursor-pointer ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : isDone
                          ? 'bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                    }`}
                  >
                    {st.id}. {st.shortTitle}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {props.mode === 'cost' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-amber-300">
                    {activeCostRow.stage.code}: {activeCostRow.stage.shortTitle}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    Stage Cost: {formatMoney(activeCostRow.stageCost, props.currency)} (
                    {activeCostRow.stage.costSharePercent}%)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-emerald-300">
                    Payment Due: {formatMoney(activeCostRow.paymentMilestoneAmount, props.currency)} (
                    {activeCostRow.stage.paymentPercent}%)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 mt-1 text-xs text-slate-200 tabular-nums">
                  <span>
                    Total Turnkey:{' '}
                    <strong className="text-white font-semibold">
                      {formatMoney(props.costSummary.totalCost, props.currency)}
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    Rate: {formatMoney(props.costSummary.baseRate, props.currency)}/sq.ft ×{' '}
                    {props.costSummary.builtUpArea.toLocaleString()} sq.ft
                  </span>
                  <span className="text-slate-400">
                    Materials {formatMoney(activeCostRow.materialCost, props.currency)} · Labor{' '}
                    {formatMoney(activeCostRow.laborCost, props.currency)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800">
                  {(Object.keys(COST_TIERS) as CostTier[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => props.onChangeCostTier(t)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        props.costTier === t
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {COST_TIERS[t].label.split(' ')[0]}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800">
                  {(['INR', 'USD'] as CurrencyCode[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => props.onChangeCurrency(c)}
                      className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        props.currency === c
                          ? 'bg-slate-100 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {c === 'INR' ? '₹ INR' : '$ USD'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={props.onToggleExternal}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    props.includeExternal
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-[#0c1017] border-slate-700 text-slate-300'
                  }`}
                >
                  + Compound & Gate
                </button>

                <button
                  type="button"
                  onClick={props.onOpenFullSchedule}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 text-slate-950 hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>Full Payment Schedule</span>
                </button>
              </div>
            </div>

            {/* Clickable 3D Cost Tower Selector */}
            <div className="flex md:grid md:grid-cols-7 gap-1.5 md:gap-1 bg-[#0c1017] p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar">
              {props.costSummary.rows.map((row) => {
                const isSelected = row.stage.id === props.activeStageId;
                return (
                  <button
                    key={row.stage.id}
                    type="button"
                    onClick={() => props.onSelectStage(row.stage.id)}
                    className={`min-w-[84px] md:min-w-0 shrink-0 px-2.5 md:px-2 py-1.5 md:py-1 text-left rounded-md transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800 border border-amber-400 text-white'
                        : 'hover:bg-slate-800/50 text-slate-300 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] gap-1">
                      <span className="font-semibold">S{row.stage.id}</span>
                      <span className="font-mono-tabular text-amber-300">
                        {row.stage.paymentPercent}%
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-tabular truncate text-slate-200">
                      {formatMoney(row.stageCost, props.currency)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
