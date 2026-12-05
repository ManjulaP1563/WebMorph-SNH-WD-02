import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronRight,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { ActionReceipt, TelemetryState } from '../../types/webmorph';

interface EmergencyTriageProps {
  telemetry: TelemetryState;
  receipts: ActionReceipt[];
  focusMode?: boolean;
  executingActionId: string | null;
  onExecuteAction: (actionId: string) => void;
  onRollbackReceipt: (receiptId: string) => void;
}

const PRIORITY_LAYOUT_IDS = ['card-latency', 'card-cpu', 'card-webhooks'];

export const EmergencyTriage: React.FC<EmergencyTriageProps> = ({
  telemetry,
  receipts,
  focusMode = false,
  executingActionId,
  onExecuteAction,
  onRollbackReceipt,
}) => {
  const [expandedSecondary, setExpandedSecondary] = useState(false);
  const { emergency } = telemetry;
  const latestReceipt = receipts[0] ?? null;

  const metricColor = (tone: 'rose' | 'amber' | 'white') => {
    if (tone === 'rose') return 'text-[#F43F5E]';
    if (tone === 'amber') return 'text-amber-400';
    return 'text-white';
  };

  return (
    <section className="max-w-4xl mx-auto pt-4 pb-16">
      <div className="mb-7">
        <h1 className="text-[30px] font-semibold text-white tracking-tight leading-tight">
          {telemetry.domain === 'fintech' ? 'Emergency triage' : 'Critical ICU triage'}
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          3 priorities. Everything else can wait.
        </p>
      </div>

      {/* 3 High-Contrast Triage Cards */}
      <div className="space-y-4">
        {emergency.priorities.map((prio, idx) => {
          const matchingReceipt = receipts.find(
            (r) => r.actionId === prio.actionId && r.status === 'executed'
          );
          const isExecuting = executingActionId === prio.actionId;

          return (
            <motion.div
              key={prio.id}
              layout
              layoutId={PRIORITY_LAYOUT_IDS[idx] ?? prio.id}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className={`rounded-2xl bg-[#111827] border p-6 sm:px-7 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6 transition-colors ${
                prio.critical && !prio.completed
                  ? 'border-[#F43F5E]/80 shadow-[0_0_32px_rgba(244,63,94,0.12)]'
                  : prio.completed
                    ? 'border-[#10B981]/50'
                    : focusMode
                      ? 'border-slate-500/80'
                      : 'border-[#1F2937]'
              }`}
            >
              <div>
                <div
                  className={`text-sm font-medium flex items-center gap-2 ${
                    prio.critical && !prio.completed
                      ? 'text-[#F43F5E]'
                      : prio.completed
                        ? 'text-[#10B981]'
                        : 'text-slate-100'
                  }`}
                >
                  <span className="font-mono text-xs opacity-80">{prio.rank}</span>
                  <span>{prio.title}</span>
                  {prio.completed && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#10B981]/15 text-[#10B981] text-[11px] font-mono">
                      <CheckCircle2 className="w-3 h-3" /> MITIGATED
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-3 mt-2.5">
                  <span
                    className={`text-4xl font-semibold tracking-tight font-mono tabular-nums ${metricColor(
                      prio.metricTone
                    )}`}
                  >
                    {prio.metricValue}
                  </span>
                  <span className="text-sm text-slate-400">{prio.metricUnit}</span>
                </div>

                <p className="text-xs sm:text-sm text-slate-400 mt-2">{prio.description}</p>
              </div>

              <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-2">
                {matchingReceipt ? (
                  <button
                    type="button"
                    onClick={() => onRollbackReceipt(matchingReceipt.receiptId)}
                    className="min-w-[205px] px-5 py-3 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Rollback Action</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={executingActionId !== null}
                    onClick={() => onExecuteAction(prio.actionId)}
                    className={`min-w-[205px] px-5 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${
                      prio.critical
                        ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white shadow-[0_0_24px_rgba(244,63,94,0.28)]'
                        : 'bg-[#1F2937] hover:bg-[#293548] border border-slate-600/60 text-white'
                    }`}
                  >
                    {isExecuting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{prio.actionLabel}</span>
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Auditable Post-Action Receipt */}
      <AnimatePresence>
        {latestReceipt && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-5 rounded-xl border border-[#1F2937] bg-[#111827] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className={`w-4 h-4 ${
                  latestReceipt.status === 'executed' ? 'text-[#10B981]' : 'text-amber-400'
                }`}
              />
              <div>
                <span className="font-medium text-white">{latestReceipt.actionLabel}</span>
                <span className="text-slate-400 ml-2">{latestReceipt.summary}</span>
              </div>
            </div>
            {latestReceipt.rollbackAvailable && latestReceipt.status === 'executed' && (
              <button
                type="button"
                onClick={() => onRollbackReceipt(latestReceipt.receiptId)}
                className="px-3 py-1 rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Undo</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Collapsed Secondary Metrics Bar (Frame 3) */}
      <div className="mt-10 rounded-xl border border-[#1F2937] bg-[#0B0F19]">
        <button
          type="button"
          onClick={() => setExpandedSecondary((v) => !v)}
          className="w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs hover:bg-[#111827]/70 rounded-xl transition-colors"
        >
          <div className="flex flex-wrap items-center gap-6">
            <span className="text-slate-400 flex items-center gap-1.5 font-medium">
              <span>Secondary metrics</span>
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform ${
                  expandedSecondary ? 'rotate-90' : ''
                }`}
              />
            </span>
            {emergency.secondaryMetrics.map((m) => (
              <span key={m.label} className="text-slate-500">
                {m.label}{' '}
                <strong className="font-mono font-medium text-slate-200 ml-1">{m.value}</strong>
              </span>
            ))}
          </div>
          <span className="text-slate-500 font-mono">
            {expandedSecondary ? 'Expanded' : 'Collapsed'}
          </span>
        </button>

        <AnimatePresence>
          {expandedSecondary && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-[#1F2937]"
            >
              <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="rounded-lg bg-[#111827] border border-[#1F2937] p-3">
                  <div className="text-slate-500">{telemetry.kpis.primaryMetric.title}</div>
                  <div className="text-lg font-mono text-white mt-1">
                    {telemetry.kpis.primaryMetric.value}
                  </div>
                </div>
                <div className="rounded-lg bg-[#111827] border border-[#1F2937] p-3">
                  <div className="text-slate-500">{telemetry.kpis.secondaryUsers.title}</div>
                  <div className="text-lg font-mono text-white mt-1">
                    {telemetry.kpis.secondaryUsers.value}
                  </div>
                </div>
                <div className="rounded-lg bg-[#111827] border border-[#1F2937] p-3">
                  <div className="text-slate-500">{telemetry.kpis.rateMetric.title}</div>
                  <div className="text-lg font-mono text-white mt-1">
                    {telemetry.kpis.rateMetric.value}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
