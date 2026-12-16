import { Download, ExternalLink, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { SnapshotPlate } from './Viewport3D';

interface ImageTourSheetProps {
  plates: SnapshotPlate[];
  onRefreshSnapshots: () => void;
  onClose: () => void;
}

export function ImageTourSheet({
  plates,
  onRefreshSnapshots,
  onClose,
}: ImageTourSheetProps) {
  const [zoomedItem, setZoomedItem] = useState<{
    title: string;
    subtitle: string;
    src: string;
  } | null>(null);

  const downloadImage = (src: string, filename: string) => {
    const a = document.createElement('a');
    a.href = src;
    a.download = filename;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#0d1118] text-slate-100 flex flex-col">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:py-4 border-b border-slate-800 shrink-0">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base sm:text-lg font-semibold text-white truncate">
            Separated Image Tour &amp; Architectural Plates
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-400 truncate">
            Live-rendered 3D elevations, floor cutaways, and attached CAD &amp; structural dataset sheets
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onRefreshSnapshots}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-Capture</span>
            <span className="hidden sm:inline">3D Views</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>3D View</span>
          </button>
        </div>
      </div>

      {/* Content Scroll Area */}
      <div className="flex-1 overflow-y-auto overscroll-contain studio-scroll p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Section 1: Attached Architectural CAD, Elevation Render & Structural Reference Dataset */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  01. Source Architectural Plan, Elevation CAD &amp; Structural Engineering Dataset
                </h3>
                <p className="text-xs text-slate-400">
                  51&apos;-0&quot; × 51&apos;-0&quot; Plot · Front Elevation CAD Measurements · Full 3D Render · 14-Sheet Structural Drawing Set
                </p>
              </div>
              <a
                href="/assets/aistudio/Structural_Details_-_30.03.26_ae9cdd2b.pdf"
                download="Structural_Details_Plot51.pdf"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Download Structural PDF (14 Pages)</span>
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="bg-[#141923] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
                <div className="p-3 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-200">
                    Front Elevation CAD Measurements Sheet
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setZoomedItem({
                        title: 'Front Elevation CAD Measurements',
                        subtitle:
                          '16\'-6" Frame · 22\'-9"×11\'-3" Balcony C-Frame · 3\'-3"×3\'-3" Shrine Parapet · 6\'-6"/12\'-3"/4\'/9\'-6"/4\'/10\' Compound Wall',
                        src: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_8.33.05_PM_f7d465a6.jpeg',
                      })
                    }
                    className="text-xs text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                  >
                    Inspect Full Screen
                  </button>
                </div>
                <div className="bg-[#0b0f16] p-2 flex-1 flex items-center justify-center min-h-[240px]">
                  <img
                    src="/assets/aistudio/WhatsApp_Image_2026-11-18_at_8.33.05_PM_f7d465a6.jpeg"
                    alt="Front Elevation CAD Measurements"
                    className="max-h-[300px] w-full object-contain cursor-zoom-in"
                    onClick={() =>
                      setZoomedItem({
                        title: 'Front Elevation CAD Measurements',
                        subtitle:
                          '16\'-6" Frame · 22\'-9"×11\'-3" Balcony C-Frame · 3\'-3"×3\'-3" Shrine Parapet · Compound & Gate Dimensions',
                        src: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_8.33.05_PM_f7d465a6.jpeg',
                      })
                    }
                  />
                </div>
              </div>

              <div className="bg-[#141923] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
                <div className="p-3 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-200">
                    Architect&apos;s Full 3D Exterior Render (Target Aesthetic)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setZoomedItem({
                        title: 'Architect 3D Exterior Architectural Render',
                        subtitle:
                          'Signature Slate Blue, Sage Grey, Crisp White C-Frames, Grooved Teak Cladding & Geometric Entry Gates',
                        src: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_8.33.06_PM_86159286.jpeg',
                      })
                    }
                    className="text-xs text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                  >
                    Inspect Full Screen
                  </button>
                </div>
                <div className="bg-[#0b0f16] p-2 flex-1 flex items-center justify-center min-h-[240px]">
                  <img
                    src="/assets/aistudio/WhatsApp_Image_2026-11-18_at_8.33.06_PM_86159286.jpeg"
                    alt="Architect Full 3D Exterior Render"
                    className="max-h-[300px] w-full object-contain cursor-zoom-in"
                    onClick={() =>
                      setZoomedItem({
                        title: 'Architect 3D Exterior Architectural Render',
                        subtitle:
                          'Signature Slate Blue, Sage Grey, Crisp White C-Frames, Grooved Teak Cladding & Geometric Entry Gates',
                        src: '/assets/aistudio/WhatsApp_Image_2026-11-18_at_8.33.06_PM_86159286.jpeg',
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              <div className="lg:col-span-2 bg-[#141923] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
                <div className="p-3 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-200">
                    Ground &amp; First Floor Architectural Split Plan (Original Blueprint)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setZoomedItem({
                        title: 'Ground & First Floor Architectural Plan',
                        subtitle: '51\'-0" × 51\'-0" Plot · 1,386 sq.ft per floor · Exact Room Measurements',
                        src: '/assets/aistudio/Screenshot_2026-11-18_190821_a48cf5b3.png',
                      })
                    }
                    className="text-xs text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                  >
                    Inspect Full Screen
                  </button>
                </div>
                <div className="bg-white p-2 flex-1 flex items-center justify-center min-h-[260px]">
                  <img
                    src="/assets/aistudio/Screenshot_2026-11-18_190821_a48cf5b3.png"
                    alt="Ground Floor and First Floor Architectural Plan"
                    className="max-h-[340px] w-auto object-contain cursor-zoom-in"
                    onClick={() =>
                      setZoomedItem({
                        title: 'Ground & First Floor Architectural Plan',
                        subtitle: '51\'-0" × 51\'-0" Plot · 1,386 sq.ft per floor',
                        src: '/assets/aistudio/Screenshot_2026-11-18_190821_a48cf5b3.png',
                      })
                    }
                  />
                </div>
              </div>

              <div className="bg-[#141923] border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-white">Verified Plan &amp; Elevation Alignment</h4>
                  <div className="space-y-2 text-xs text-slate-300 tabular-nums">
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Plot Dimensions</span>
                      <span>51&apos;-0&quot; × 51&apos;-0&quot; (2,601 sq.ft)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Building Footprint</span>
                      <span>33&apos;-0&quot; × 42&apos;-0&quot; (1,386 sq.ft)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Setbacks (E / W / S / N)</span>
                      <span>5&apos;-0&quot; / 4&apos;-0&quot; / 15&apos;-6&quot; / 2&apos;-6&quot;</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">GF Hall &amp; Dining</span>
                      <span>31&apos;-6&quot; × 17&apos;-0&quot;</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">GF Kitchen / Parking</span>
                      <span>16&apos;-0&quot;×10&apos;-9&quot; / 15&apos;-6&quot;×10&apos;-4.5&quot;</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Master Beds (GF &amp; FF)</span>
                      <span>18&apos;-9&quot; × 12&apos;-0&quot; + Twin 6&apos;×12&apos; Baths</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">FF Balcony C-Frame</span>
                      <span>22&apos;-9&quot; × 11&apos;-3&quot; (2&apos;-0&quot; fascia, 9&quot; slabs)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Left C-Frame &amp; Box</span>
                      <span>16&apos;-6&quot; Frame · 7&apos;-0&quot; Scored Box Window</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">Compound &amp; Gates</span>
                      <span>6&apos;-6&quot; / 12&apos;-3&quot; / 4&apos; / 9&apos;-6&quot; + 4&apos; &amp; 10&apos; Gates</span>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 pt-3 border-t border-slate-800">
                  Every 3D wall, column grid (A–C / 1–4), elevation C-frame, terrace shrine parapet, and geometric teak gate is modeled directly from these sheets.
                </p>
              </div>
            </div>
          </section>

          {/* Section 2: Rendered 3D Elevation & Cutaway Image Plates */}
          <section>
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-white">
                02. 3D Architectural Elevations & Floor Cutaway Tour Plates
              </h3>
              <p className="text-xs text-slate-400">
                Rendered live in your current facade color palette using the embedded offline Three.js engine
              </p>
            </div>

            {plates.length === 0 ? (
              <div className="bg-[#141923] border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
                Generating 3D elevation plates...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {plates.map((plate) => (
                  <div
                    key={plate.id}
                    className="bg-[#141923] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
                  >
                    <div
                      className="aspect-video bg-[#0b0f16] overflow-hidden cursor-zoom-in"
                      onClick={() =>
                        setZoomedItem({
                          title: plate.title,
                          subtitle: plate.subtitle,
                          src: plate.dataUrl,
                        })
                      }
                    >
                      <img
                        src={plate.dataUrl}
                        alt={plate.title}
                        className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-3.5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{plate.title}</div>
                        <div className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                          {plate.subtitle}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadImage(plate.dataUrl, `${plate.id}.png`)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 shrink-0 cursor-pointer"
                        title="Download PNG Plate"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Lightbox Modal */}
      {zoomedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-3 sm:p-6"
          onClick={() => setZoomedItem(null)}
        >
          <div
            className="max-w-6xl w-full bg-[#121721] border border-slate-700 rounded-xl overflow-hidden max-h-[90dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 shrink-0">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{zoomedItem.title}</div>
                <div className="text-xs text-slate-400 truncate">{zoomedItem.subtitle}</div>
              </div>
              <button
                type="button"
                onClick={() => setZoomedItem(null)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 cursor-pointer"
                aria-label="Close Lightbox"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 sm:p-3 bg-[#0b0f16] flex items-center justify-center flex-1 min-h-0 overflow-hidden">
              <img
                src={zoomedItem.src}
                alt={zoomedItem.title}
                className="max-h-[75dvh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
