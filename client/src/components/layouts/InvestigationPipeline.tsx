import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { ActionReceipt, TelemetryState } from '../../types/webmorph';

interface InvestigationPipelineProps {
  telemetry: TelemetryState;
  receipts: ActionReceipt[];
  focusMode?: boolean;
  executingActionId: string | null;
  onExecuteAction: (actionId: string) => void;
  onRollbackReceipt: (receiptId: string) => void;
}

export const InvestigationPipeline: React.FC<InvestigationPipelineProps> = ({
  telemetry,
  receipts,
  focusMode = false,
  executingActionId,
  onExecuteAction,
  onRollbackReceipt,
}) => {
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [showAllRows, setShowAllRows] = useState(false);

  const { investigation } = telemetry;
  const activeReceipts = receipts.filter((r) => r.status === 'executed');
  const latestReceipt = receipts[0] ?? null;

  const tagColor = (tag: string) => {
    switch (tag) {
      case 'DEPLOY':
        return 'text-sky-400';
      case 'WARN':
        return 'text-amber-400';
      case 'RESOLVED':
        return 'text-[#10B981]';
      default:
        return 'text-[#F43F5E]';
    }
  };

  const dotColor = (tag: string) => {
    switch (tag) {
      case 'DEPLOY':
        return 'bg-sky-400';
      case 'WARN':
        return 'bg-amber-400';
      case 'RESOLVED':
        return 'bg-[#10B981]';
      default:
        return 'bg-[#F43F5E]';
    }
  };

  const stepDim = (idx: number) =>
    activeStep !== null && activeStep !== idx ? 'opacity-60 hover:opacity-100' : 'opacity-100';

  return (
    <section>
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-[28px] font-semibold text-white tracking-tight leading-tight">
            {telemetry.domain === 'fintech'
              ? 'Incident investigation'
              : 'Clinical triage investigation'}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {telemetry.domain === 'fintech'
              ? 'Follow the evidence. Resolve with confidence.'
              : 'Follow bedside signals. Stabilize high-acuity patients.'}
          </p>
        </div>

        {!focusMode && (
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-md border border-[#1F2937] bg-[#111827] text-xs font-mono text-slate-300">
              {telemetry.incidentId}
            </span>
            <span className="px-3 py-1 rounded-md border border-[#F43F5E]/40 bg-[#F43F5E]/15 text-xs font-medium text-[#F43F5E]">
              {telemetry.severityLabel}
            </span>
            <span className="text-xs text-slate-400 pl-1">Today</span>
          </div>
        )}
      </div>

      {/* Task-specific Step Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <button
          type="button"
          onClick={() => setActiveStep(null)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
            activeStep === null
              ? 'bg-[#1F2937] border-slate-600 text-white'
              : 'bg-[#111827] border-[#1F2937] text-slate-400 hover:text-slate-200'
          }`}
        >
          All 4 Stages
        </button>
        {investigation.stepSubtitles.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setActiveStep(activeStep === idx ? null : idx)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-2 ${
              activeStep === idx
                ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                : 'bg-[#111827] border-[#1F2937] text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="font-mono text-[11px] opacity-75">0{idx + 1}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* 4-Stage Horizontal Pipeline */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] gap-3 items-stretch">
        {/* STEP 01 */}
        <motion.div
          layout
          layoutId="card-failed-tx"
          transition={{ type: 'spring', stiffness: 310, damping: 28 }}
          className={`rounded-xl bg-[#111827] border border-[#1F2937] p-5 flex flex-col justify-between transition-opacity ${stepDim(
            0
          )}`}
        >
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-7 h-7 rounded-md bg-[#1F2937] text-xs font-mono text-slate-200 flex items-center justify-center">
                01
              </span>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  STEP 1
                </div>
                <div className="text-xs text-slate-400">{investigation.stepLabels[0]}</div>
              </div>
            </div>

            <h2 className="text-[15px] font-semibold text-white mb-3">
              {investigation.panelTitles[0]}
            </h2>

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-semibold text-[#F43F5E] tabular-nums">
                  {investigation.totalFailed}
                </span>
                <span className="text-xs text-slate-400">{investigation.failedUnitLabel}</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-[#F43F5E]/15 border border-[#F43F5E]/30 text-[11px] font-mono text-[#F43F5E]">
                Live
              </span>
            </div>

            <div className="border-t border-[#1F2937] pt-3">
              <div className="flex justify-between text-[10px] font-mono uppercase tracking-wider text-slate-500 pb-2">
                <span>{investigation.rowColumns[0]}</span>
                <span>{investigation.rowColumns[1]}</span>
              </div>
              <div className="space-y-1.5">
                {(showAllRows
                  ? investigation.failedRows
                  : investigation.failedRows.slice(0, 5)
                ).map((row, idx) => (
                  <div
                    key={row.id}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-mono ${
                      idx === 0
                        ? 'bg-[#F43F5E]/10 border border-[#F43F5E]/20'
                        : 'bg-[#0B0F19]/60'
                    }`}
                  >
                    <span className="text-slate-200">{row.id}</span>
                    <span
                      className={
                        row.errorCode.includes('TIMEOUT') || row.errorCode.includes('SPO2')
                          ? 'text-[#F43F5E]'
                          : 'text-slate-400'
                      }
                    >
                      {row.errorCode}
                    </span>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-slate-500 mt-3">
                Showing {investigation.failedRows.length} of {investigation.totalFailed}{' '}
                {investigation.failedUnitLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAllRows((v) => !v)}
            className="mt-4 pt-3 border-t border-[#1F2937] flex items-center justify-between text-xs text-slate-300 hover:text-white transition-colors"
          >
            <span>{showAllRows ? 'Collapse list' : `View all ${investigation.failedUnitLabel}`}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
          </button>
        </motion.div>

        <div className="hidden xl:flex items-center justify-center text-slate-600">
          <ArrowRight className="w-4 h-4" />
        </div>

        {/* STEP 02 */}
        <motion.div
          layout
          layoutId="card-latency"
          transition={{ type: 'spring', stiffness: 310, damping: 28 }}
          className={`rounded-xl bg-[#111827] border border-[#1F2937] p-5 flex flex-col justify-between transition-opacity ${stepDim(
            1
          )}`}
        >
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-7 h-7 rounded-md bg-[#1F2937] text-xs font-mono text-slate-200 flex items-center justify-center">
                02
              </span>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  STEP 2
                </div>
                <div className="text-xs text-slate-400">{investigation.stepLabels[1]}</div>
              </div>
            </div>

            <h2 className="text-[15px] font-semibold text-white mb-3">
              {investigation.panelTitles[1]}
            </h2>

            <div className="flex items-baseline justify-between mb-1">
              <span className="text-lg font-semibold text-white">
                {investigation.rootCauses[0]?.label}
              </span>
              <span className="text-2xl font-semibold font-mono text-indigo-300 tabular-nums">
                {investigation.rootCauses[0]?.percentage}%
              </span>
            </div>
            <div className="text-xs text-slate-400 mb-5">
              Primary cause · {investigation.rootCauses[0]?.count} of {investigation.totalFailed}{' '}
              events
            </div>

            <div className="space-y-3.5">
              {investigation.rootCauses.map((cause) => (
                <div key={cause.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-300">{cause.label}</span>
                    <span className="font-mono text-slate-300 tabular-nums">
                      {cause.percentage}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1F2937] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${cause.percentage}%`,
                        backgroundColor: cause.color === 'indigo' ? '#818CF8' : '#475569',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-[#1F2937] bg-[#0B0F19]/80 p-3.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1">
              Likely Cause
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{investigation.likelyCause}</p>
          </div>
        </motion.div>

        <div className="hidden xl:flex items-center justify-center text-slate-600">
          <ArrowRight className="w-4 h-4" />
        </div>

        {/* STEP 03 */}
        <motion.div
          layout
          layoutId="card-webhooks"
          transition={{ type: 'spring', stiffness: 310, damping: 28 }}
          className={`rounded-xl bg-[#111827] border border-[#1F2937] p-5 flex flex-col justify-between transition-opacity ${stepDim(
            2
          )}`}
        >
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-7 h-7 rounded-md bg-[#1F2937] text-xs font-mono text-slate-200 flex items-center justify-center">
                03
              </span>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  STEP 3
                </div>
                <div className="text-xs text-slate-400">{investigation.stepLabels[2]}</div>
              </div>
            </div>

            <h2 className="text-[15px] font-semibold text-white mb-2">
              {investigation.panelTitles[2]}
            </h2>
            <div className="text-xs font-mono text-slate-200">{investigation.eventWindow}</div>
            <div className="text-xs text-slate-500 mt-0.5 mb-4">{investigation.eventSummary}</div>

            <div className="border-t border-[#1F2937] pt-3 space-y-3">
              {investigation.correlatedEvents.map((ev, idx) => (
                <div key={`${ev.timestamp}-${idx}`} className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${dotColor(ev.tag)}`}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-slate-400">{ev.timestamp}</div>
                      <div className="text-xs font-mono text-slate-200 truncate">{ev.message}</div>
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono font-semibold shrink-0 ${tagColor(ev.tag)}`}>
                    {ev.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#1F2937] flex items-center justify-between text-xs text-slate-400">
            <span>Full event stream synced</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
          </div>
        </motion.div>

        <div className="hidden xl:flex items-center justify-center text-slate-600">
          <ArrowRight className="w-4 h-4" />
        </div>

        {/* STEP 04 */}
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 310, damping: 28 }}
          className={`rounded-xl bg-[#111827] border border-[#10B981]/35 p-5 flex flex-col justify-between transition-opacity ${stepDim(
            3
          )}`}
        >
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-7 h-7 rounded-md bg-[#10B981]/20 border border-[#10B981]/40 text-xs font-mono text-[#10B981] flex items-center justify-center">
                04
              </span>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  STEP 4
                </div>
                <div className="text-xs text-slate-400">{investigation.stepLabels[3]}</div>
              </div>
            </div>

            <h2 className="text-[15px] font-semibold text-white mb-3">
              {investigation.panelTitles[3]}
            </h2>

            <div className="px-3 py-1.5 rounded-md bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#10B981] mb-4">
              {investigation.processorStatus}
            </div>

            <h3 className="text-sm font-semibold text-white">{investigation.recoveryHeadline}</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              {investigation.recoveryDescription}
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                disabled={executingActionId !== null}
                onClick={() => onExecuteAction(investigation.primaryActionId)}
                className="w-full py-2.5 px-4 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-[#04140e] font-semibold text-xs flex items-center justify-center gap-2 transition-colors shadow-[0_0_20px_rgba(16,185,129,0.2)]"
              >
                {executingActionId === investigation.primaryActionId && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>{investigation.primaryActionLabel}</span>
              </button>

              <button
                type="button"
                disabled={executingActionId !== null}
                onClick={() => onExecuteAction(investigation.secondaryActionId)}
                className="w-full py-2.5 px-4 rounded-lg border border-[#10B981]/35 bg-[#10B981]/5 hover:bg-[#10B981]/15 disabled:opacity-60 text-[#10B981] font-medium text-xs flex items-center justify-center gap-2 transition-colors"
              >
                {executingActionId === investigation.secondaryActionId && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>{investigation.secondaryActionLabel}</span>
              </button>
            </div>

            <div className="mt-4 space-y-1.5 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#10B981]" />
                <span>
                  {telemetry.domain === 'fintech'
                    ? 'Idempotent retries enabled'
                    : 'Real-time bedside telemetry synced'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Automatic rollback available</span>
              </div>
            </div>

            {/* Post-action auditable receipt */}
            {latestReceipt && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-lg border border-[#1F2937] bg-[#0B0F19] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-medium text-white">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${
                        latestReceipt.status === 'executed' ? 'text-[#10B981]' : 'text-amber-400'
                      }`}
                    />
                    {latestReceipt.actionLabel}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {latestReceipt.receiptId}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{latestReceipt.summary}</p>
                {latestReceipt.metricsImpact.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {latestReceipt.metricsImpact.map((m) => (
                      <div
                        key={m.metric}
                        className="flex justify-between font-mono text-[11px] text-slate-300"
                      >
                        <span>{m.metric}</span>
                        <span>
                          <span className="text-slate-500 line-through mr-1.5">{m.before}</span>
                          <span className="text-[#10B981]">{m.after}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {latestReceipt.rollbackAvailable && latestReceipt.status === 'executed' && (
                  <button
                    type="button"
                    onClick={() => onRollbackReceipt(latestReceipt.receiptId)}
                    className="mt-2.5 w-full py-1.5 px-2.5 rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Rollback / Undo Action</span>
                  </button>
                )}
                {latestReceipt.status === 'rolled_back' && (
                  <div className="mt-2 text-[11px] font-mono text-amber-400">
                    Rolled back — pre-action telemetry restored.
                  </div>
                )}
              </motion.div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#1F2937] text-[11px] text-slate-500">
            {activeReceipts.length > 0
              ? `${activeReceipts.length} resolution action(s) applied`
              : 'Actions require operator confirmation'}
          </div>
        </motion.div>
      </div>

      {/* Bottom Investigation Footer */}
      {!focusMode && (
        <div className="mt-6 pt-3 border-t border-[#1F2937]/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-[#A3E635]" />
              {telemetry.domain === 'fintech'
                ? 'Investigation session active'
                : 'Clinical triage session active'}
            </span>
            <span>
              {activeReceipts.length > 0
                ? `Live mitigation active · ${activeReceipts.length} audit receipt(s) recorded`
                : 'Read-only analysis · No production changes applied'}
            </span>
          </div>
          <span className="font-mono text-[11px]">Evidence synced · {telemetry.updatedAt}</span>
        </div>
      )}
    </section>
  );
};
