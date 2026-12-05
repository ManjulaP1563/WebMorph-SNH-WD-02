import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, FileText, Sparkles, TrendingUp } from 'lucide-react';
import { TelemetryState } from '../../types/webmorph';
import { LineSpark, UserBarStrip } from '../charts/Sparklines';

interface ExecutiveBriefProps {
  telemetry: TelemetryState;
  focusMode?: boolean;
}

export const ExecutiveBrief: React.FC<ExecutiveBriefProps> = ({
  telemetry,
  focusMode = false,
}) => {
  const { kpis, executive } = telemetry;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] font-semibold text-white tracking-tight leading-tight">
            {executive.headline}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {telemetry.domain === 'fintech'
              ? 'Strategic KPIs and AI leadership narrative · Low-level CPU & debug logs hidden.'
              : 'Hospital census, ICU capacity, and clinical narrative · Low-level ward sensor logs hidden.'}
          </p>
        </div>

        {!focusMode && (
          <span className="px-3 py-1.5 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981] text-xs font-mono">
            Executive Density · Board Ready
          </span>
        )}
      </div>

      {/* Spacious 2-Column Leadership Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Auto-generated Executive Summary + Recommendations */}
        <div className="space-y-6">
          <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-[#111827] border border-indigo-500/35 p-6 shadow-[0_0_28px_rgba(99,102,241,0.08)]"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-300">
                    Auto-Generated Brief
                  </div>
                  <h2 className="text-base font-semibold text-white">Executive Summary</h2>
                </div>
              </div>
              <FileText className="w-4 h-4 text-slate-500" />
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{executive.summaryParagraph}</p>

            <div className="grid grid-cols-2 gap-3 mt-5 pt-5 border-t border-[#1F2937]">
              {executive.highlights.map((h) => (
                <div key={h.label} className="rounded-xl bg-[#0B0F19] border border-[#1F2937] p-3.5">
                  <div className="text-xs text-slate-400">{h.label}</div>
                  <div className="text-xl font-semibold text-white font-mono mt-1 tabular-nums">
                    {h.value}
                  </div>
                  <div
                    className={`text-[11px] font-mono mt-1 ${
                      h.positive ? 'text-[#A3E635]' : 'text-amber-400'
                    }`}
                  >
                    {h.trend}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            layout
            className="rounded-2xl bg-[#111827] border border-[#1F2937] p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-[#10B981]" />
              <h2 className="text-base font-semibold text-white">Leadership Recommendations</h2>
            </div>
            <ul className="space-y-3">
              {executive.recommendations.map((rec) => (
                <li key={rec} className="flex items-start gap-2.5 text-sm text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* Right Column: Morphed Revenue, Active Users, Settlement Queue */}
        <div className="space-y-6">
          <motion.div
            layout
            layoutId="card-revenue"
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="rounded-2xl bg-[#111827] border border-[#1F2937] p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs text-slate-400">{kpis.primaryMetric.title}</div>
                <div className="text-4xl font-semibold text-white tracking-tight tabular-nums mt-1">
                  {kpis.primaryMetric.value}
                </div>
                <div className="text-xs text-slate-500 mt-1">{kpis.primaryMetric.subtitle}</div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center px-2.5 py-1 rounded bg-[#A3E635]/15 text-[#A3E635] text-xs font-mono font-medium">
                  ↗ {kpis.primaryMetric.delta}
                </span>
                <div className="text-xs font-mono text-[#A3E635] mt-1.5">
                  {kpis.primaryMetric.deltaSub}
                </div>
              </div>
            </div>
            <div className="mt-5">
              <LineSpark data={kpis.primaryMetric.series} stroke="#A3E635" fill height={72} />
            </div>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <motion.div
              layout
              layoutId="card-users"
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className="rounded-2xl bg-[#111827] border border-[#1F2937] p-6"
            >
              <div className="text-xs text-slate-400">{kpis.secondaryUsers.title}</div>
              <div className="flex items-end justify-between gap-3 mt-2">
                <div>
                  <div className="text-3xl font-semibold text-white tabular-nums">
                    {kpis.secondaryUsers.value}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {kpis.secondaryUsers.onlineText}
                  </div>
                  <span className="inline-flex mt-2 px-2 py-0.5 rounded bg-[#A3E635]/15 text-[#A3E635] text-xs font-mono">
                    ↗ {kpis.secondaryUsers.delta}
                  </span>
                </div>
                <UserBarStrip bars={kpis.secondaryUsers.bars} />
              </div>
            </motion.div>

            <motion.div
              layout
              layoutId="card-settlement"
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className="rounded-2xl bg-[#111827] border border-[#1F2937] p-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{kpis.queueMetric.title}</span>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[11px] font-medium">
                  {kpis.queueMetric.status}
                </span>
              </div>
              <div className="text-3xl font-semibold text-white tabular-nums mt-2">
                {kpis.queueMetric.value}
              </div>
              <div className="text-xs text-slate-500 mt-1 mb-3">{kpis.queueMetric.subtitle}</div>
              <div className="space-y-1.5 pt-2 border-t border-[#1F2937] text-xs font-mono">
                {kpis.queueMetric.rows.map((r) => (
                  <div key={r.col1} className="flex justify-between">
                    <span className="text-slate-400">{r.col1}</span>
                    <span className="text-slate-200">{r.col2}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};
