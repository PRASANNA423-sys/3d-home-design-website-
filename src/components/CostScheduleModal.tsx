import { Printer, X } from 'lucide-react';
import {
  COST_TIERS,
  CostTier,
  CurrencyCode,
  PLOT_SPECS,
  StageCostBreakdown,
  formatMoney,
  formatMoneyExact,
} from '../data/houseSpecs';

interface CostScheduleModalProps {
  costTier: CostTier;
  currency: CurrencyCode;
  includeExternal: boolean;
  costSummary: {
    totalCost: number;
    baseRate: number;
    builtUpArea: number;
    externalAllowance: number;
    rows: StageCostBreakdown[];
  };
  onClose: () => void;
}

export function CostScheduleModal({
  costTier,
  currency,
  includeExternal,
  costSummary,
  onClose,
}: CostScheduleModalProps) {
  const totalWeeks = costSummary.rows.reduce((acc, r) => acc + r.stage.durationWeeks, 0);

  return (
    <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-2.5 sm:p-6 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))]">
      <div className="bg-[#111620] border border-slate-700 rounded-xl max-w-5xl w-full max-h-[92dvh] flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 border-b border-slate-800 shrink-0">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base sm:text-lg font-semibold text-white">
              Stage-by-Stage Construction Cost &amp; Client Payment Schedule
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400">
              Plot 51&apos;×51&apos; G+1 Residence · {costSummary.builtUpArea.toLocaleString()} sq.ft Built-up ·{' '}
              {COST_TIERS[costTier].label} ({formatMoneyExact(costSummary.baseRate, currency)}/sq.ft)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
              <span className="hidden sm:inline">Report</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              aria-label="Close Schedule"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-4 py-3 sm:px-6 sm:py-4 bg-[#0c1017] border-b border-slate-800 shrink-0 tabular-nums">
          <div>
            <div className="text-[11px] text-slate-400">Estimated Total Budget</div>
            <div className="text-base sm:text-lg font-semibold text-amber-300">
              {formatMoney(costSummary.totalCost, currency)}
            </div>
            <div className="text-[11px] text-slate-500">
              {formatMoneyExact(costSummary.totalCost, currency)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Structural &amp; Built-Up Area</div>
            <div className="text-base sm:text-lg font-semibold text-white">
              {costSummary.builtUpArea.toLocaleString()} sq.ft
            </div>
            <div className="text-[11px] text-slate-500">GF 1,386 + FF 1,386 + Mumty 148</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Estimated Timeline</div>
            <div className="text-base sm:text-lg font-semibold text-white">{totalWeeks} Weeks</div>
            <div className="text-[11px] text-slate-500">~{Math.round(totalWeeks / 4.3)} Months</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Compound &amp; External Works</div>
            <div className="text-base sm:text-lg font-semibold text-emerald-300">
              {includeExternal ? formatMoney(costSummary.externalAllowance, currency) : 'Excluded'}
            </div>
            <div className="text-[11px] text-slate-500">
              {includeExternal ? "51'×51' Boundary, Gate & Pavers" : 'House Structure Only'}
            </div>
          </div>
        </div>

        {/* Stage Table */}
        <div className="flex-1 overflow-auto overscroll-contain studio-scroll p-4 sm:p-6">
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[640px] text-left border-collapse text-xs tabular-nums">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Stage</th>
                  <th className="py-2.5 px-3 font-medium">Duration</th>
                  <th className="py-2.5 px-3 font-medium text-right">Material Cost</th>
                  <th className="py-2.5 px-3 font-medium text-right">Labor Cost</th>
                  <th className="py-2.5 px-3 font-medium text-right">Stage Expense</th>
                  <th className="py-2.5 px-3 font-medium text-right">Payment %</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Milestone Payment</th>
                </tr>
              </thead>
            <tbody className="divide-y divide-slate-800/80">
              {costSummary.rows.map((row) => (
                <tr key={row.stage.id} className="hover:bg-slate-800/40">
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-white">
                      {row.stage.code} · {row.stage.title}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {row.stage.elevationRange}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                    {row.stage.durationWeeks} wks
                  </td>
                  <td className="py-3 px-3 text-right text-slate-300 whitespace-nowrap">
                    {formatMoneyExact(row.materialCost, currency)}
                  </td>
                  <td className="py-3 px-3 text-right text-slate-300 whitespace-nowrap">
                    {formatMoneyExact(row.laborCost, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-white whitespace-nowrap">
                    {formatMoneyExact(row.stageCost, currency)}
                  </td>
                  <td className="py-3 px-3 text-right text-amber-300 font-medium whitespace-nowrap">
                    {row.stage.paymentPercent}%
                  </td>
                  <td className="py-3 pl-3 text-right font-semibold text-emerald-300 whitespace-nowrap">
                    {formatMoneyExact(row.paymentMilestoneAmount, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-700 font-semibold text-white">
                <td className="py-3 pr-3">Total Project Estimate</td>
                <td className="py-3 px-3">{totalWeeks} wks</td>
                <td className="py-3 px-3 text-right">
                  {formatMoneyExact(
                    costSummary.rows.reduce((a, r) => a + r.materialCost, 0),
                    currency,
                  )}
                </td>
                <td className="py-3 px-3 text-right">
                  {formatMoneyExact(
                    costSummary.rows.reduce((a, r) => a + r.laborCost, 0),
                    currency,
                  )}
                </td>
                <td className="py-3 px-3 text-right text-amber-300">
                  {formatMoneyExact(costSummary.totalCost, currency)}
                </td>
                <td className="py-3 px-3 text-right">100%</td>
                <td className="py-3 pl-3 text-right text-emerald-300">
                  {formatMoneyExact(costSummary.totalCost, currency)}
                </td>
              </tr>
            </tfoot>
          </table>
          </div>

          {/* Engineering Notes Footer */}
          <div className="mt-6 pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-400">
            <div>
              <div className="font-semibold text-slate-200 mb-1">Structural Specification Basis</div>
              <ul className="space-y-1">
                <li>• Concrete: {PLOT_SPECS.structuralGrades.concrete}</li>
                <li>• Steel: {PLOT_SPECS.structuralGrades.steel}</li>
                <li>• Foundation: {PLOT_SPECS.structuralGrades.footings}</li>
                <li>• Soil SBC: {PLOT_SPECS.structuralGrades.soilSBC}</li>
              </ul>
            </div>
            <div>
              <div className="font-semibold text-slate-200 mb-1">Material Tier Notes</div>
              <p>{COST_TIERS[costTier].summary}</p>
              <p className="mt-1">
                Formwork de-shuttering follows IS 456: Slabs ≤4.5m (7 days), Slabs &gt;4.5m (14 days), Beams up to 6m (14 days).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
