import { Maximize2, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlDock, RoomTourSubTab } from './components/ControlDock';
import { CostScheduleModal } from './components/CostScheduleModal';
import { EyeWalkHud } from './components/EyeWalkHud';
import { ImageTourSheet } from './components/ImageTourSheet';
import { SnapshotPlate, Viewport3D, Viewport3DHandle } from './components/Viewport3D';
import {
  AppMode,
  COLOR_PALETTES,
  CONSTRUCTION_STAGES,
  ClimateMode,
  ColorPalette,
  CostTier,
  CurrencyCode,
  CutawayMode,
  ElevationPreset,
  GraphicsQualityMode,
  InteractivePoseSpot,
  PLOT_SPECS,
  ROOM_SPECS,
  WalkPosture,
  calculateStageCosts,
  computeAtmosphereState,
  formatMoney,
} from './data/houseSpecs';

const NAV_MODES: Array<{ id: AppMode; label: string }> = [
  { id: 'model', label: '3D Model' },
  { id: 'tour', label: 'Room Tour' },
  { id: 'stages', label: 'Build Stages' },
  { id: 'cost', label: 'Cost 3D' },
  { id: 'gallery', label: 'Image Tour' },
];

export default function App() {
  const viewportRef = useRef<Viewport3DHandle | null>(null);

  const [mode, setMode] = useState<AppMode>('model');
  const [cutawayMode, setCutawayMode] = useState<CutawayMode>('full');
  const [elevationPreset, setElevationPreset] = useState<ElevationPreset>('iso-front');
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [palette, setPalette] = useState<ColorPalette>(COLOR_PALETTES[0]);
  const [showDimensions, setShowDimensions] = useState(false);
  const [showBlueprint, setShowBlueprint] = useState(false);
  const [explodedAmount, setExplodedAmount] = useState(0);
  const [sunAzimuthDeg, setSunAzimuthDeg] = useState(45);
  const [climate, setClimate] = useState<ClimateMode>('clear');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQualityMode>('auto');
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);

  // Room Tour & Simulation state
  const [activeRoomId, setActiveRoomId] = useState<string>(ROOM_SPECS[0].id);
  const [autoTour, setAutoTour] = useState(false);
  const [tourSubTab, setTourSubTab] = useState<RoomTourSubTab>('visit');
  const [simulationActive, setSimulationActive] = useState(false);
  const [tourCameraStyle, setTourCameraStyle] = useState<'overview' | 'walkthrough'>('walkthrough');
  const [walkPosture, setWalkPosture] = useState<WalkPosture>('walk');
  const [activePoseSpot, setActivePoseSpot] = useState<InteractivePoseSpot | null>(null);
  const [allDoorsOpen, setAllDoorsOpen] = useState(false);
  const [eyeToast, setEyeToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [roomInteriorLookIdxByRoom, setRoomInteriorLookIdxByRoom] = useState<
    Record<string, number>
  >(() => Object.fromEntries(ROOM_SPECS.map((r) => [r.id, 0])));
  const [electricalTogglesByRoom, setElectricalTogglesByRoom] = useState<
    Record<string, Record<string, boolean>>
  >(() =>
    Object.fromEntries(
      ROOM_SPECS.map((r) => [r.id, Object.fromEntries(r.appliances.map((a) => [a.id, a.defaultOn]))]),
    ),
  );

  // Construction Stages state
  const [activeStageId, setActiveStageId] = useState<number>(7);
  const [autoStagePlay, setAutoStagePlay] = useState(false);

  // Cost 3D & Payment Calculator state
  const [costTier, setCostTier] = useState<CostTier>('premium');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [includeExternal, setIncludeExternal] = useState(true);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  // Separated Image Tour plates
  const [snapshotPlates, setSnapshotPlates] = useState<SnapshotPlate[]>([]);

  const costSummary = useMemo(
    () => calculateStageCosts(costTier, currency, includeExternal),
    [costTier, currency, includeExternal],
  );

  const atmosphere = useMemo(
    () => computeAtmosphereState(sunAzimuthDeg, climate),
    [sunAzimuthDeg, climate],
  );
  const sunEnv = atmosphere.sun;

  // Keyboard shortcuts: 'H' toggles Dock, 'F' toggles Full Screen View (Hide Header + Dock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k === 'h') {
        setDockCollapsed((v) => !v);
      } else if (k === 'f') {
        setHeaderHidden((prev) => {
          const next = !prev;
          setDockCollapsed(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Auto-Tour timer in Room Tour mode
  useEffect(() => {
    if (!autoTour || mode !== 'tour') return;
    const timer = window.setInterval(() => {
      setActiveRoomId((prev) => {
        const idx = ROOM_SPECS.findIndex((r) => r.id === prev);
        const next = (idx + 1) % ROOM_SPECS.length;
        return ROOM_SPECS[next].id;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoTour, mode]);

  // Auto-Build timer in Stages mode
  useEffect(() => {
    if (!autoStagePlay || mode !== 'stages') return;
    const timer = window.setInterval(() => {
      setActiveStageId((prev) => (prev >= 7 ? 1 : prev + 1));
    }, 3800);
    return () => window.clearInterval(timer);
  }, [autoStagePlay, mode]);

  const capturePlates = useCallback(() => {
    if (!viewportRef.current) return;
    const plates = viewportRef.current.captureSnapshots();
    setSnapshotPlates(plates);
  }, []);

  const handleSelectMode = (nextMode: AppMode) => {
    setAutoTour(false);
    setAutoStagePlay(false);
    if (nextMode !== 'model') {
      setAutoOrbit(false);
    }
    setMode(nextMode);
    if (nextMode === 'stages' && activeStageId === 7) {
      setActiveStageId(1);
    }
    if (nextMode === 'gallery') {
      setHeaderHidden(false);
      requestAnimationFrame(() => capturePlates());
    }
  };

  const handleSelectElevation = (preset: ElevationPreset) => {
    setElevationPreset(preset);
    setPresetTrigger((n) => n + 1);
  };

  const handleRoomPickFrom3D = (roomId: string) => {
    setAutoTour(false);
    setActiveRoomId(roomId);
    setMode('tour');
  };

  const handleStagePickFrom3D = (stageId: number) => {
    setAutoStagePlay(false);
    setActiveStageId(stageId);
  };

  const handleSelectRoomLook = useCallback((roomId: string, lookIdx: number) => {
    setRoomInteriorLookIdxByRoom((prev) => ({
      ...prev,
      [roomId]: lookIdx,
    }));
  }, []);

  const handleToggleAppliance = useCallback((roomId: string, applianceId: string) => {
    setElectricalTogglesByRoom((prev) => {
      const roomSpec = ROOM_SPECS.find((r) => r.id === roomId);
      const existing = prev[roomId] ?? {};
      const defaultState = roomSpec?.appliances.find((a) => a.id === applianceId)?.defaultOn ?? true;
      const curVal = existing[applianceId] ?? defaultState;
      return {
        ...prev,
        [roomId]: {
          ...existing,
          [applianceId]: !curVal,
        },
      };
    });
  }, []);

  const showEyeToast = useCallback((msg: string) => {
    setEyeToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setEyeToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const handleSetAllRoomAppliances = useCallback((roomId: string, on: boolean) => {
    const roomSpec = ROOM_SPECS.find((r) => r.id === roomId);
    if (!roomSpec) return;
    setElectricalTogglesByRoom((prev) => ({
      ...prev,
      [roomId]: Object.fromEntries(roomSpec.appliances.map((a) => [a.id, on])),
    }));
  }, []);

  const handleStartEyeWalk = useCallback(() => {
    setAutoTour(false);
    setAutoOrbit(false);
    setMode('tour');
    setSimulationActive(true);
    setTourCameraStyle('walkthrough');
    setDockCollapsed(true);
    setHeaderHidden(true);
    showEyeToast('Walk Pad / WASD · Drag to Look · Tap Options for Home Controls');
  }, [showEyeToast]);

  const handleEnterFullScreenView = useCallback(() => {
    setHeaderHidden(true);
    setDockCollapsed(true);
  }, []);

  const isEyeWalkMode =
    mode === 'tour' && simulationActive && tourCameraStyle === 'walkthrough';

  // Top-left minimal spec summary
  const activeRoom = ROOM_SPECS.find((r) => r.id === activeRoomId) ?? ROOM_SPECS[0];
  const activeLookIdx = roomInteriorLookIdxByRoom[activeRoom.id] ?? 0;
  const activeLook = activeRoom.interiorLooks[activeLookIdx] ?? activeRoom.interiorLooks[0];
  const activeRoomToggles = electricalTogglesByRoom[activeRoom.id] ?? {};
  const activeRoomWatts = activeRoom.appliances.reduce((sum, app) => {
    const isOn = activeRoomToggles[app.id] ?? app.defaultOn;
    return sum + (isOn ? app.wattage : 0);
  }, 0);

  const activeStage =
    CONSTRUCTION_STAGES.find((s) => s.id === activeStageId) ?? CONSTRUCTION_STAGES[0];
  const activeCostRow =
    costSummary.rows.find((r) => r.stage.id === activeStageId) ?? costSummary.rows[0];

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-[#10151d] text-slate-100 flex flex-col">
      {/* Top Navigation Bar (Hides cleanly for full-screen mobile/PC view experience) */}
      {(!headerHidden || mode === 'gallery') && (
        <header className="relative z-20 flex items-center justify-between gap-2.5 sm:gap-6 px-3 sm:px-6 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:py-3 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] bg-[#121721] border-b border-slate-800 shrink-0">
          {/* Zone 1: Single text element Brand wordmark */}
          <button
            type="button"
            onClick={() => handleSelectMode('model')}
            className="font-display text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] flex items-center"
          >
            Plot 51<span className="hidden sm:inline">&nbsp;Residence</span>
          </button>

          {/* Zone 2: 5 concise single-line nav links (touch-scrollable on narrow phones) */}
          <nav className="min-w-0 flex-1 flex items-center md:justify-center gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar">
            {NAV_MODES.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectMode(item.id)}
                  className={`min-h-[36px] flex items-center text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-amber-400 border-amber-400'
                      : 'text-slate-300 border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Hide Header / Full View + Cost Report */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {mode !== 'gallery' && (
              <button
                type="button"
                onClick={handleEnterFullScreenView}
                title="Hide Header & Dock for Full-Screen 3D View (F)"
                aria-label="Hide Header and Dock for Full-Screen View"
                className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-[#0c1017] hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden md:inline">Full View</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowScheduleModal(true)}
              className="min-h-[36px] px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cost Report
            </button>
          </div>
        </header>
      )}

      {/* Main 3D Viewport Area */}
      <main className="relative flex-1 min-h-0 w-full">
        <Viewport3D
          ref={viewportRef}
          mode={mode === 'gallery' ? 'model' : mode}
          cutawayMode={cutawayMode}
          elevationPreset={elevationPreset}
          presetTrigger={presetTrigger}
          palette={palette}
          activeStageId={activeStageId}
          activeRoomId={activeRoomId}
          simulationActive={simulationActive}
          tourCameraStyle={tourCameraStyle}
          roomInteriorLookIdxByRoom={roomInteriorLookIdxByRoom}
          electricalTogglesByRoom={electricalTogglesByRoom}
          showDimensions={showDimensions}
          showBlueprint={showBlueprint}
          explodedAmount={explodedAmount}
          sunAzimuthDeg={sunAzimuthDeg}
          climate={climate}
          graphicsQuality={graphicsQuality}
          autoOrbit={autoOrbit}
          costRows={costSummary.rows}
          onSelectRoom={handleRoomPickFrom3D}
          onSelectStage={handleStagePickFrom3D}
          onWalkRoomChange={setActiveRoomId}
          onPoseChange={(posture, spot) => {
            setWalkPosture(posture);
            setActivePoseSpot(spot);
          }}
          onInteractiveActionToast={showEyeToast}
          onToggleApplianceFrom3D={handleToggleAppliance}
          onDoorsOpenStateChange={setAllDoorsOpen}
          onCancelAutoOrbit={() => setAutoOrbit(false)}
        />

        {/* Floating Minimal Restore UI Button when Full-Screen View is active (outside Walk gesture mode) */}
        {mode !== 'gallery' && headerHidden && !(isEyeWalkMode && dockCollapsed) && (
          <button
            type="button"
            onClick={() => {
              setHeaderHidden(false);
              setDockCollapsed(false);
            }}
            className="absolute top-[max(0.65rem,env(safe-area-inset-top))] right-[max(0.65rem,env(safe-area-inset-right))] z-20 min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#121824]/92 border border-slate-600/90 text-slate-100 hover:border-amber-400 rounded-xl shadow-xl cursor-pointer"
            title="Show Top Header & Controls (F)"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
            <span>Show Menu</span>
          </button>
        )}

        {/* Minimal Top-Left Spec Badge (hidden when Header/Full-Screen view is hidden) */}
        {mode !== 'gallery' && !headerHidden && (
          <div className="pointer-events-none absolute top-2.5 left-[max(0.625rem,env(safe-area-inset-left))] right-[max(0.625rem,env(safe-area-inset-right))] sm:right-auto sm:top-4 sm:left-4 z-10 sm:max-w-md bg-[#131822]/94 border border-slate-700/80 rounded-xl px-3 py-1.5 sm:px-4 sm:py-2.5 shadow-lg">
            {mode === 'model' && (
              <>
                <div className="text-[10px] sm:text-[11px] text-slate-400 tabular-nums truncate">
                  51&apos;-0&quot; × 51&apos;-0&quot; Plot · 33&apos;-0&quot; × 42&apos;-0&quot; G+1 · 2,772 sq.ft
                </div>
                <div className="text-xs sm:text-sm font-semibold text-white mt-0.5 truncate">
                  {palette.name} · {atmosphere.climateLabel}
                </div>
                <div className="hidden sm:block text-[11px] text-slate-300 mt-0.5 tabular-nums">
                  {sunEnv.timeLabel} · Click any room in 3D for Room Tour
                </div>
              </>
            )}

            {mode === 'tour' && (
              <>
                <div className="text-[10px] sm:text-[11px] text-slate-400 tabular-nums truncate">
                  {activeRoom.floor} · {activeRoom.dimensions} · {activeRoom.areaSqFt} sq.ft ·{' '}
                  {activeRoom.wireEstimate.circuitCode}
                </div>
                <div className="text-xs sm:text-sm font-semibold text-amber-300 mt-0.5 truncate">
                  {activeRoom.name}
                </div>
                <div className="hidden sm:block text-[11px] text-slate-300 mt-0.5 tabular-nums truncate">
                  {activeLook.name} ({activeLook.styleTag}) ·{' '}
                  {simulationActive
                    ? `Human Simulation ON · ${activeRoomWatts.toLocaleString()} W Active`
                    : `${sunEnv.timeLabel}`}
                </div>
              </>
            )}

            {mode === 'stages' && (
              <>
                <div className="text-[10px] sm:text-[11px] text-slate-400 tabular-nums truncate">
                  {activeStage.code} of 7 · {activeStage.durationWeeks} Weeks ·{' '}
                  {PLOT_SPECS.structuralGrades.concrete.split('—')[0].trim()}
                </div>
                <div className="text-xs sm:text-sm font-semibold text-amber-300 mt-0.5 truncate">
                  {activeStage.shortTitle}
                </div>
                <div className="hidden sm:block text-[11px] text-slate-300 mt-0.5 truncate">
                  {activeStage.structuralNotes[0]}
                </div>
              </>
            )}

            {mode === 'cost' && (
              <>
                <div className="text-[10px] sm:text-[11px] text-slate-400 tabular-nums truncate">
                  3D Cost Towers · {activeCostRow.stage.code} ({activeCostRow.stage.costSharePercent}% Expense)
                </div>
                <div className="text-xs sm:text-sm font-semibold text-amber-300 mt-0.5 tabular-nums truncate">
                  {activeCostRow.stage.shortTitle}: {formatMoney(activeCostRow.stageCost, currency)}
                </div>
                <div className="hidden sm:block text-[11px] text-emerald-300 mt-0.5 tabular-nums">
                  Client Milestone Payment ({activeCostRow.stage.paymentPercent}%):{' '}
                  {formatMoney(activeCostRow.paymentMilestoneAmount, currency)} · Click any 3D tower
                </div>
              </>
            )}
          </div>
        )}

        {/* First-Person Eye-View Walkthrough & Operate HUD (Minimal Gesture Default + Options Drawer) */}
        {isEyeWalkMode && dockCollapsed && (
          <EyeWalkHud
            activeRoom={activeRoom}
            posture={walkPosture}
            activePoseSpot={activePoseSpot}
            allDoorsOpen={allDoorsOpen}
            electricalToggles={activeRoomToggles}
            toastMessage={eyeToast}
            headerHidden={headerHidden}
            onWalkMoveInput={(fwd, str) => viewportRef.current?.setWalkMoveInput(fwd, str)}
            onEnterPose={(spotId) => viewportRef.current?.enterPoseSpot(spotId)}
            onStandUp={() => viewportRef.current?.standUpFromPose()}
            onToggleAllDoors={() => viewportRef.current?.toggleAllDoors()}
            onSwitchFloor={(floor) => viewportRef.current?.switchWalkFloor(floor)}
            onToggleAppliance={handleToggleAppliance}
            onSwitchToOverview={() => {
              setTourCameraStyle('overview');
              setHeaderHidden(false);
              setDockCollapsed(false);
            }}
            onOpenMenuDock={() => {
              setHeaderHidden(false);
              setDockCollapsed(false);
            }}
            onToggleHeader={() => setHeaderHidden((v) => !v)}
          />
        )}

        {/* Unified Collapsible Bottom Control Dock (hidden completely when both Header & Dock are hidden) */}
        {mode !== 'gallery' && !(isEyeWalkMode && dockCollapsed) && !(headerHidden && dockCollapsed) && (
          <ControlDock
            collapsed={dockCollapsed}
            onToggleCollapse={() => setDockCollapsed((v) => !v)}
            headerHidden={headerHidden}
            onToggleHeader={() => setHeaderHidden((v) => !v)}
            onEnterFullScreenView={handleEnterFullScreenView}
            mode={mode}
            cutawayMode={cutawayMode}
            onChangeCutaway={setCutawayMode}
            elevationPreset={elevationPreset}
            onSelectElevation={handleSelectElevation}
            palette={palette}
            onSelectPalette={setPalette}
            showDimensions={showDimensions}
            onToggleDimensions={() => setShowDimensions((v) => !v)}
            showBlueprint={showBlueprint}
            onToggleBlueprint={() => setShowBlueprint((v) => !v)}
            explodedAmount={explodedAmount}
            onChangeExploded={setExplodedAmount}
            sunAzimuthDeg={sunAzimuthDeg}
            onChangeSun={setSunAzimuthDeg}
            climate={climate}
            onChangeClimate={setClimate}
            graphicsQuality={graphicsQuality}
            onChangeGraphicsQuality={setGraphicsQuality}
            autoOrbit={autoOrbit}
            onToggleAutoOrbit={() => setAutoOrbit((v) => !v)}
            activeRoomId={activeRoomId}
            onSelectRoom={(id) => {
              setAutoTour(false);
              setActiveRoomId(id);
            }}
            autoTour={autoTour}
            onToggleAutoTour={() => setAutoTour((v) => !v)}
            tourSubTab={tourSubTab}
            onChangeTourSubTab={setTourSubTab}
            simulationActive={simulationActive}
            onToggleSimulation={() => {
              setSimulationActive((v) => {
                const next = !v;
                if (next && tourCameraStyle === 'walkthrough') {
                  setDockCollapsed(true);
                  setHeaderHidden(true);
                }
                return next;
              });
            }}
            tourCameraStyle={tourCameraStyle}
            onChangeTourCameraStyle={(style) => {
              setTourCameraStyle(style);
              if (style === 'walkthrough' && simulationActive) {
                setDockCollapsed(true);
                setHeaderHidden(true);
              }
            }}
            roomInteriorLookIdxByRoom={roomInteriorLookIdxByRoom}
            onSelectRoomLook={handleSelectRoomLook}
            electricalTogglesByRoom={electricalTogglesByRoom}
            onToggleAppliance={handleToggleAppliance}
            onSetAllRoomAppliances={handleSetAllRoomAppliances}
            onStartEyeWalk={handleStartEyeWalk}
            activeStageId={activeStageId}
            onSelectStage={(id) => {
              setAutoStagePlay(false);
              setActiveStageId(id);
            }}
            autoStagePlay={autoStagePlay}
            onToggleAutoStage={() => setAutoStagePlay((v) => !v)}
            costTier={costTier}
            onChangeCostTier={setCostTier}
            currency={currency}
            onChangeCurrency={setCurrency}
            includeExternal={includeExternal}
            onToggleExternal={() => setIncludeExternal((v) => !v)}
            costSummary={costSummary}
            onOpenFullSchedule={() => setShowScheduleModal(true)}
          />
        )}
      </main>

      {/* Separated Image Tour & Architectural Plates Sheet */}
      {mode === 'gallery' && (
        <ImageTourSheet
          plates={snapshotPlates}
          onRefreshSnapshots={capturePlates}
          onClose={() => setMode('model')}
        />
      )}

      {/* Full Stage-by-Stage Cost & Payment Breakdown Modal */}
      {showScheduleModal && (
        <CostScheduleModal
          costTier={costTier}
          currency={currency}
          includeExternal={includeExternal}
          costSummary={costSummary}
          onClose={() => setShowScheduleModal(false)}
        />
      )}
    </div>
  );
}
