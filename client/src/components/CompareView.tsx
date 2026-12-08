import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Columns2,
  MousePointerClick,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  DomainId,
  TelemetryState,
  TopologyType,
  WidgetPreferences,
} from '../types/webmorph';

interface CompareViewProps {
  telemetry: TelemetryState;
  topology: TopologyType;
  preferences: WidgetPreferences;
  executedCount: number;
  onQuickMorph: (target: TopologyType) => void;
  onExitCompare: () => void;
}

const TOPOLOGY_SAVINGS: Record<
  TopologyType,
  { staticClicks: number; morphedClicks: number; label: string; reductionPct: number }
> = {
  overview: { staticClicks: 9, morphedClicks: 8, label: 'Baseline Bento Grid', reductionPct: 11 },
  investigation: {
    staticClicks: 9,
    morphedClicks: 3,
    label: '4-Stage Investigation Pipeline',
    reductionPct: 67,
  },
  emergency: {
    staticClicks: 11,
    morphedClicks: 3,
    label: '3-Priority Critical Triage',
    reductionPct: 73,
  },
  executive: {
    staticClicks: 10,
    morphedClicks: 3,
    label: 'Executive Leadership Brief',
    reductionPct: 70,
  },
};

export const CompareView: React.FC<CompareViewProps> = ({
  telemetry,
  topology,
  preferences,
  executedCount,
  onQuickMorph,
  onExitCompare,
}) => {
  const { kpis } = telemetry;
  const stats = TOPOLOGY_SAVINGS[topology];
  const pinBonus = preferences.pinned.length > 0 && topology === 'overview' ? 1 : 0;
  const clicksSaved = Math.max(0, stats.staticClicks - stats.morphedClicks + pinBonus + executedCount);

  const staticCards: Array<{
    id: string;
    title: string;
    value: string;
    sub: string;
    alert?: boolean;
  }> = [
    { id: kpis.primaryMetric.id, title: kpis.primaryMetric.title, value: kpis.primaryMetric.value, sub: kpis.primaryMetric.delta },
    { id: kpis.secondaryUsers.id, title: kpis.secondaryUsers.title, value: kpis.secondaryUsers.value, sub: kpis.secondaryUsers.onlineText },
    { id: kpis.queueMetric.id, title: kpis.queueMetric.title, value: kpis.queueMetric.value, sub: kpis.queueMetric.status },
    { id: kpis.alertCounter.id, title: kpis.alertCounter.title, value: String(kpis.alertCounter.count), sub: kpis.alertCounter.status, alert: true },
    { id: kpis.computeLoad.id, title: kpis.computeLoad.title, value: `${kpis.computeLoad.percentage}%`, sub: kpis.computeLoad.status },
    { id: kpis.ticketQueue.id, title: kpis.ticketQueue.title, value: String(kpis.ticketQueue.count), sub: kpis.ticketQueue.status },
    { id: kpis.latencyMetric.id, title: kpis.latencyMetric.title, value: `${kpis.latencyMetric.valueMs}${kpis.latencyMetric.unit}`, sub: kpis.latencyMetric.p95, alert: kpis.latencyMetric.valueMs > 400 },
    { id: kpis.healthStrip.id, title: kpis.healthStrip.title, value: kpis.healthStrip.value, sub: kpis.healthStrip.pendingText },
    { id: kpis.rateMetric.id, title: kpis.rateMetric.title, value: kpis.rateMetric.value, sub: kpis.rateMetric.targetText },
    { id: kpis.regionalTraffic.id, title: kpis.regionalTraffic.title, value: `${kpis.regionalTraffic.regions[0]?.pct ?? 0}%`, sub: kpis.regionalTraffic.regions[0]?.name ?? '' },
  ];

  const morphedHighlights = (domain: DomainId) => {
    if (topology === 'investigation') {
      return [
        {
          rank: 'STAGE 01',
          title: telemetry.investigation.panelTitles[0],
          value: `${telemetry.investigation.totalFailed} ${telemetry.investigation.failedUnitLabel}`,
          note: 'Promoted to first screen column — zero scrolling or tab hunting.',
          tone: 'rose' as const,
        },
        {
          rank: 'STAGE 02',
          title: telemetry.investigation.panelTitles[1],
          value: `${telemetry.investigation.rootCauses[0]?.label} (${telemetry.investigation.rootCauses[0]?.percentage}%)`,
          note: telemetry.investigation.likelyCause,
          tone: 'cyan' as const,
        },
        {
          rank: 'STAGE 03',
          title: telemetry.investigation.panelTitles[2],
          value: telemetry.investigation.eventSummary,
          note: telemetry.investigation.eventWindow,
          tone: 'indigo' as const,
        },
        {
          rank: 'STAGE 04',
          title: telemetry.investigation.panelTitles[3],
          value: telemetry.investigation.primaryActionLabel,
          note: 'One-click guarded execution + automatic rollback snapshot.',
          tone: 'emerald' as const,
        },
      ];
    }

    if (topology === 'emergency') {
      return telemetry.emergency.priorities.map((p) => ({
        rank: `PRIORITY ${p.rank}`,
        title: p.title,
        value: `${p.metricValue} (${p.metricUnit})`,
        note: `Direct CTA: ${p.actionLabel}`,
        tone: (p.critical ? 'rose' : 'cyan') as 'rose' | 'cyan',
      }));
    }

    if (topology === 'executive') {
      return telemetry.executive.highlights.map((h, i) => ({
        rank: `KPI 0${i + 1}`,
        title: h.label,
        value: h.value,
        note: h.trend,
        tone: (h.positive ? 'emerald' : 'cyan') as 'emerald' | 'cyan',
      }));
    }

    // Overview: show pinned/alert priority order
    return [
      {
        rank: 'ALERT FOCUS',
        title: kpis.alertCounter.title,
        value: `${kpis.alertCounter.count} ${kpis.alertCounter.unit}`,
        note: domain === 'fintech' ? '3 clicks prompts Investigation Pipeline morph.' : '3 clicks prompts ICU Triage Pipeline morph.',
        tone: 'rose' as const,
      },
      {
        rank: 'LATENCY / SLA',
        title: kpis.latencyMetric.title,
        value: `${kpis.latencyMetric.valueMs}${kpis.latencyMetric.unit}`,
        note: kpis.latencyMetric.p95,
        tone: 'cyan' as const,
      },
      {
        rank: 'PRIMARY VOLUME',
        title: kpis.primaryMetric.title,
        value: kpis.primaryMetric.value,
        note: `↗ ${kpis.primaryMetric.delta} · ${preferences.pinned.length} pinned, ${preferences.hidden.length} hidden`,
        tone: 'emerald' as const,
      },
    ];
  };

  const morphedList = morphedHighlights(telemetry.domain);

  const toneClass = (tone: 'rose' | 'cyan' | 'indigo' | 'emerald') => {
    switch (tone) {
      case 'rose':
        return 'border-[#F43F5E]/50 bg-[#F43F5E]/10 text-[#F43F5E]';
      case 'cyan':
        return 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300';
      case 'indigo':
        return 'border-indigo-400/40 bg-indigo-500/10 text-indigo-300';
      case 'emerald':
        return 'border-[#10B981]/50 bg-[#10B981]/10 text-[#10B981]';
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      {/* Top Comparison Metrics Strip */}
      <div className="rounded-2xl border border-cyan-500/30 bg-[#111827] p-5 flex flex-wrap items-center justify-between gap-4 shadow-[0_0_28px_rgba(6,182,212,0.08)]">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 shrink-0">
            <Columns2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                Static vs. Morphed Comparison
              </span>
              <span className="px-2 py-0.5 rounded bg-[#A3E635]/15 text-[#A3E635] text-[10px] font-mono">
                {stats.label}
              </span>
            </div>
            <h1 className="text-xl font-semibold text-white mt-0.5">
              Side-by-side cognitive load &amp; interaction audit
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Live Clicks Saved Metric */}
          <div className="px-4 py-2 rounded-xl border border-[#A3E635]/40 bg-[#A3E635]/10 flex items-center gap-3">
            <MousePointerClick className="w-4 h-4 text-[#A3E635]" />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#A3E635]/80">
                Clicks Saved
              </div>
              <div className="text-lg font-mono font-bold text-[#A3E635] tabular-nums leading-tight">
                {clicksSaved} clicks{' '}
                <span className="text-xs font-normal text-slate-300">
                  ({stats.reductionPct}% reduction)
                </span>
              </div>
            </div>
          </div>

          {topology === 'overview' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onQuickMorph('investigation')}
                className="px-3 py-2 rounded-lg border border-indigo-400/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-xs font-medium text-indigo-200 transition-colors"
              >
                Preview Investigation
              </button>
              <button
                type="button"
                onClick={() => onQuickMorph('emergency')}
                className="px-3 py-2 rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/15 hover:bg-[#F43F5E]/25 text-xs font-medium text-[#F43F5E] transition-colors"
              >
                Preview Critical
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onExitCompare}
            className="px-3 py-2 rounded-lg border border-[#1F2937] bg-[#0B0F19] hover:border-slate-600 text-xs text-slate-200 transition-colors"
          >
            Exit Compare
          </button>
        </div>
      </div>

      {/* Side-by-Side Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left: Static Un-Morphed Grid */}
        <div className="rounded-2xl border border-[#1F2937] bg-[#0D121D] p-5">
          <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#1F2937]">
            <div>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-mono uppercase">
                Un-Morphed Static Grid
              </span>
              <h2 className="text-sm font-semibold text-slate-200 mt-1.5">
                Uniform 10-Widget Legacy Dashboard
              </h2>
            </div>
            <div className="text-right font-mono text-xs text-slate-400">
              <div>{stats.staticClicks} clicks to resolve</div>
              <div className="text-[11px] text-[#F43F5E]">0 prioritization</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {staticCards.map((card) => (
              <div
                key={card.id}
                className="rounded-lg border border-[#1F2937] bg-[#111827]/70 p-3 opacity-85"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] text-slate-400 truncate">{card.title}</span>
                  {card.alert && <AlertTriangle className="w-3 h-3 text-slate-500 shrink-0" />}
                </div>
                <div className="text-lg font-mono font-semibold text-slate-200 mt-1 tabular-nums">
                  {card.value}
                </div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">{card.sub}</div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-[#1F2937] text-xs text-slate-500 flex items-center justify-between">
            <span>Operator manually scans 10 equal-weight tiles &amp; opens sub-tabs</span>
            <span className="font-mono">~4.2s orient</span>
          </div>
        </div>

        {/* Right: StrataUI Prioritized Grid */}
        <div className="rounded-2xl border border-[#A3E635]/40 bg-[#111827] p-5 shadow-[0_0_24px_rgba(163,230,53,0.06)]">
          <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#1F2937]">
            <div>
              <span className="px-2 py-0.5 rounded bg-[#A3E635]/15 border border-[#A3E635]/30 text-[#A3E635] text-[10px] font-mono uppercase inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                StrataUI Prioritized Layout
              </span>
              <h2 className="text-sm font-semibold text-white mt-1.5">{stats.label}</h2>
            </div>
            <div className="text-right font-mono text-xs">
              <div className="text-[#10B981] font-semibold">
                {stats.morphedClicks} clicks to resolve
              </div>
              <div className="text-[11px] text-[#A3E635]">
                {10 - morphedList.length} distracting cards suppressed
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {morphedList.map((item) => (
              <div
                key={item.rank + item.title}
                className="rounded-xl border border-[#1F2937] bg-[#0B0F19] p-4 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded border text-[10px] font-mono ${toneClass(
                      item.tone
                    )}`}
                  >
                    {item.rank}
                  </span>
                  <h3 className="text-sm font-semibold text-white mt-1.5">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{item.note}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-mono font-semibold text-white tabular-nums">
                    {item.value}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#10B981] mt-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Focused
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-[#1F2937] text-xs text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#A3E635]" />
              <span>Intent-aligned hierarchy with inline remediation</span>
            </span>
            <span className="font-mono text-[#A3E635] flex items-center gap-1">
              <span>~0.8s orient</span>
              <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
