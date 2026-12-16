import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BedDouble,
  ChevronDown,
  DoorClosed,
  DoorOpen,
  Eye,
  Footprints,
  Lightbulb,
  PanelTop,
  SlidersHorizontal,
  Sofa,
} from 'lucide-react';
import {
  INTERACTIVE_POSE_SPOTS,
  InteractivePoseSpot,
  RoomSpec,
  WalkPosture,
} from '../data/houseSpecs';

interface EyeWalkHudProps {
  activeRoom: RoomSpec;
  posture: WalkPosture;
  activePoseSpot: InteractivePoseSpot | null;
  allDoorsOpen: boolean;
  electricalToggles: Record<string, boolean>;
  toastMessage: string | null;
  headerHidden: boolean;
  onWalkMoveInput: (forward: number, strafe: number) => void;
  onEnterPose: (spotId: string) => void;
  onStandUp: () => void;
  onToggleAllDoors: () => void;
  onSwitchFloor: (floor: 'Ground Floor' | 'First Floor') => void;
  onToggleAppliance: (roomId: string, applianceId: string) => void;
  onSwitchToOverview: () => void;
  onOpenMenuDock: () => void;
  onToggleHeader: () => void;
}

export function EyeWalkHud(props: EyeWalkHudProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  // Gesture-only minimal mode by default; all operate/view buttons live inside Options
  const [optionsOpen, setOptionsOpen] = useState(false);

  const roomBedSpot = INTERACTIVE_POSE_SPOTS.find(
    (s) => s.roomId === props.activeRoom.id && s.kind === 'bed',
  );
  const roomChairSpot = INTERACTIVE_POSE_SPOTS.find(
    (s) => s.roomId === props.activeRoom.id && s.kind === 'chair',
  );
  const targetFloor: 'Ground Floor' | 'First Floor' =
    props.activeRoom.floor === 'Ground Floor' ? 'First Floor' : 'Ground Floor';

  const updatePadFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0.001) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    const strafe = Math.abs(dx) < 4 ? 0 : dx / maxR;
    const forward = Math.abs(dy) < 4 ? 0 : -dy / maxR;
    props.onWalkMoveInput(forward, strafe);
  };

  const resetPad = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    props.onWalkMoveInput(0, 0);
  };

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-[15] ${
        props.headerHidden ? 'top-0' : 'top-14'
      }`}
    >
      {/* Subtle Feedback Toast (auto-clears) */}
      {props.toastMessage && (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 bg-[#111722]/94 border border-amber-400/70 text-amber-200 text-xs font-medium px-3.5 py-1.5 rounded-lg shadow-xl whitespace-nowrap max-w-[90vw] truncate ${
            props.headerHidden ? 'top-[max(0.75rem,env(safe-area-inset-top))]' : 'top-3'
          }`}
        >
          {props.toastMessage}
        </div>
      )}

      {/* Bottom-Left Walk Control Gesture Pad (Shown cleanly for touch & mouse awareness) */}
      <div className="pointer-events-auto absolute left-[max(0.75rem,env(safe-area-inset-left))] bottom-[max(0.85rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-1">
        <div
          ref={padRef}
          onPointerDown={(e) => {
            if (activePointerId.current !== null) return;
            e.stopPropagation();
            activePointerId.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updatePadFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            e.stopPropagation();
            updatePadFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            e.stopPropagation();
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            resetPad();
          }}
          onPointerCancel={(e) => {
            if (activePointerId.current === e.pointerId) {
              resetPad();
            }
          }}
          className="relative w-[96px] h-[96px] sm:w-[112px] sm:h-[112px] rounded-full bg-[#111722]/78 border-2 border-slate-500/75 shadow-2xl touch-none select-none flex items-center justify-center cursor-grab active:cursor-grabbing"
          aria-label="Walk Control Gesture Pad"
        >
          <span className="absolute top-1.5 text-[9px] font-semibold tracking-wider text-slate-300">
            FWD
          </span>
          <span className="absolute bottom-1.5 text-[9px] font-semibold tracking-wider text-slate-400">
            BACK
          </span>
          <span className="absolute left-2 text-[9px] font-semibold text-slate-400">L</span>
          <span className="absolute right-2 text-[9px] font-semibold text-slate-400">R</span>
          <div className="w-9 h-9 rounded-full border border-slate-600/70 pointer-events-none" />
          <div
            className="absolute w-10 h-10 rounded-full bg-amber-400 border-2 border-slate-950 shadow-lg pointer-events-none flex items-center justify-center text-slate-950"
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          >
            <Footprints className="w-4 h-4" />
          </div>
        </div>
        <div className="text-[10px] font-medium text-slate-200 bg-[#111722]/85 border border-slate-700/80 px-2 py-0.5 rounded whitespace-nowrap">
          <span className="sm:hidden">Move · Drag Look</span>
          <span className="hidden sm:inline">Move / WASD · Drag Look</span>
        </div>
      </div>

      {/* Bottom-Right Minimal Options Toggle + Collapsible Operate Drawer */}
      <div className="pointer-events-auto absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.85rem,env(safe-area-inset-bottom))] flex flex-col items-end gap-2 max-w-[calc(100vw-130px)] sm:max-w-[400px]">
        {optionsOpen && (
          <div className="flex flex-col items-end gap-1.5 w-full">
            {/* Current Room Label */}
            <div className="text-[11px] font-medium text-amber-300 bg-[#121824]/95 border border-slate-700/90 px-2.5 py-1 rounded-lg max-w-full truncate shadow-lg">
              {props.activeRoom.floor} · {props.activeRoom.name}
            </div>

            {/* Posture, Doors & Floor Actions */}
            <div className="flex flex-wrap justify-end gap-1.5 bg-[#121824]/96 border border-slate-700/90 rounded-xl p-1.5 shadow-2xl">
              {roomBedSpot && (
                <button
                  type="button"
                  onClick={() =>
                    props.posture === 'lay' && props.activePoseSpot?.id === roomBedSpot.id
                      ? props.onStandUp()
                      : props.onEnterPose(roomBedSpot.id)
                  }
                  className={`min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    props.posture === 'lay'
                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                      : 'bg-[#0c1017] border-slate-700 text-slate-100 hover:border-amber-400'
                  }`}
                >
                  <BedDouble className="w-3.5 h-3.5" />
                  <span>{props.posture === 'lay' ? 'Get Up' : 'Lay on Bed'}</span>
                </button>
              )}

              {roomChairSpot && (
                <button
                  type="button"
                  onClick={() =>
                    props.posture === 'sit' && props.activePoseSpot?.id === roomChairSpot.id
                      ? props.onStandUp()
                      : props.onEnterPose(roomChairSpot.id)
                  }
                  className={`min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    props.posture === 'sit'
                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                      : 'bg-[#0c1017] border-slate-700 text-slate-100 hover:border-amber-400'
                  }`}
                >
                  <Sofa className="w-3.5 h-3.5" />
                  <span>{props.posture === 'sit' ? 'Stand Up' : 'Sit Chair'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={props.onToggleAllDoors}
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  props.allDoorsOpen
                    ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-semibold'
                    : 'bg-[#0c1017] border-slate-700 text-slate-200 hover:border-slate-500'
                }`}
              >
                {props.allDoorsOpen ? (
                  <DoorOpen className="w-3.5 h-3.5" />
                ) : (
                  <DoorClosed className="w-3.5 h-3.5" />
                )}
                <span>{props.allDoorsOpen ? 'Shut Doors' : 'Open Doors'}</span>
              </button>

              <button
                type="button"
                onClick={() => props.onSwitchFloor(targetFloor)}
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-[#0c1017] border border-slate-700 text-slate-200 hover:border-sky-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {targetFloor === 'First Floor' ? (
                  <ArrowUp className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <ArrowDown className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>{targetFloor === 'First Floor' ? 'Upstairs' : 'Downstairs'}</span>
              </button>
            </div>

            {/* Room Electrical & UI Navigation */}
            <div className="flex flex-wrap justify-end gap-1.5 bg-[#121824]/96 border border-slate-700/90 rounded-xl p-1.5 shadow-2xl">
              {props.activeRoom.appliances.map((app) => {
                const isOn = props.electricalToggles[app.id] ?? app.defaultOn;
                const shortName =
                  app.kind === 'light'
                    ? 'Light'
                    : app.kind === 'fan'
                      ? 'Fan'
                      : app.kind === 'tv'
                        ? 'TV'
                        : app.kind === 'ac'
                          ? 'AC'
                          : 'Power';
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => props.onToggleAppliance(props.activeRoom.id, app.id)}
                    className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isOn
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-[#0c1017] border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Lightbulb
                      className={`w-3 h-3 ${isOn ? 'text-amber-300' : 'text-slate-500'}`}
                    />
                    <span>{shortName}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={props.onSwitchToOverview}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-[#0c1017] border border-slate-700 text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                <span>Overview</span>
              </button>

              <button
                type="button"
                onClick={props.onToggleHeader}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-[#0c1017] border border-slate-700 text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PanelTop className="w-3 h-3" />
                <span>{props.headerHidden ? 'Show Header' : 'Hide Header'}</span>
              </button>

              <button
                type="button"
                onClick={props.onOpenMenuDock}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 text-slate-950 hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Rooms / Dock</span>
              </button>
            </div>
          </div>
        )}

        {/* Always-minimal bottom-right action strip: Stand Up (only when seated/lying) + Options Toggle */}
        <div className="flex items-center gap-1.5">
          {props.posture !== 'walk' && (
            <button
              type="button"
              onClick={props.onStandUp}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl shadow-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Footprints className="w-3.5 h-3.5" />
              <span>Stand Up</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setOptionsOpen((v) => !v)}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#121824]/92 border border-slate-600/90 text-slate-100 hover:border-amber-400 rounded-xl shadow-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            {optionsOpen ? (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
                <span>Hide Options</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                <span>Options</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
