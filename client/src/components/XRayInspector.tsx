import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Code2, Copy, Cpu, Eye, EyeOff, Pin, Sparkles, Terminal } from 'lucide-react';
import {
  DomainId,
  IntentMorphResponse,
  TelemetryState,
  TopologyType,
  UrgencyLevel,
  WidgetPreferences,
} from '../types/webmorph';

interface XRayInspectorProps {
  domain: DomainId;
  topology: TopologyType;
  urgency: UrgencyLevel;
  focusMode: boolean;
  telemetry: TelemetryState | null;
  intentResult: IntentMorphResponse | null;
  preferences: WidgetPreferences;
}

type WidgetDecision = 'PROMOTED' | 'RESIZED' | 'ACTIVE' | 'SUPPRESSED' | 'HIDDEN';

interface WidgetScoreEntry {
  id: string;
  label: string;
  score: number;
  decision: WidgetDecision;
  reason: string;
}

const LOW_PRIORITY_IDS = new Set([
  'support-tickets',
  'refund-rate',
  'regional-traffic',
  'stat-lab-orders',
  'readmission-rate',
  'ward-distribution',
]);

export const XRayInspector: React.FC<XRayInspectorProps> = ({
  domain,
  topology,
  urgency,
  focusMode,
  telemetry,
  intentResult,
  preferences,
}) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'both' | 'ast' | 'scoring'>('both');

  const allWidgets = useMemo(() => {
    if (!telemetry) return [];
    const { kpis } = telemetry;
    return [
      { id: kpis.primaryMetric.id, label: kpis.primaryMetric.title },
      { id: kpis.secondaryUsers.id, label: kpis.secondaryUsers.title },
      { id: kpis.queueMetric.id, label: kpis.queueMetric.title },
      { id: kpis.alertCounter.id, label: kpis.alertCounter.title },
      { id: kpis.computeLoad.id, label: kpis.computeLoad.title },
      { id: kpis.ticketQueue.id, label: kpis.ticketQueue.title },
      { id: kpis.latencyMetric.id, label: kpis.latencyMetric.title },
      { id: kpis.healthStrip.id, label: kpis.healthStrip.title },
      { id: kpis.rateMetric.id, label: kpis.rateMetric.title },
      { id: kpis.regionalTraffic.id, label: kpis.regionalTraffic.title },
    ];
  }, [telemetry]);

  const scoredWidgets: WidgetScoreEntry[] = useMemo(() => {
    if (!telemetry) return [];
    const { kpis } = telemetry;
    const isPinned = (id: string) => preferences.pinned.includes(id);
    const isHidden = (id: string) => preferences.hidden.includes(id);

    const investigationPrimary = new Set([
      kpis.alertCounter.id,
      kpis.latencyMetric.id,
      kpis.healthStrip.id,
    ]);
    const emergencyPrimary = new Set([
      kpis.latencyMetric.id,
      kpis.computeLoad.id,
      kpis.healthStrip.id,
      kpis.alertCounter.id,
      kpis.secondaryUsers.id,
      kpis.queueMetric.id,
    ]);
    const executivePrimary = new Set([
      kpis.primaryMetric.id,
      kpis.secondaryUsers.id,
      kpis.queueMetric.id,
      kpis.rateMetric.id,
    ]);

    return allWidgets
      .map((w): WidgetScoreEntry => {
        if (isHidden(w.id)) {
          return {
            id: w.id,
            label: w.label,
            score: 0,
            decision: 'HIDDEN',
            reason: 'Explicitly hidden via user preference (preferences.json).',
          };
        }

        const pinBoost = isPinned(w.id) ? 20 : 0;

        if (topology === 'investigation') {
          if (w.id === kpis.alertCounter.id) {
            return {
              id: w.id,
              label: w.label,
              score: Math.min(100, 98 + pinBoost),
              decision: 'PROMOTED',
              reason: 'Promoted to Stage 01 (Scope Impact) due to active failure/alert count.',
            };
          }
          if (w.id === kpis.latencyMetric.id || w.id === kpis.healthStrip.id) {
            return {
              id: w.id,
              label: w.label,
              score: Math.min(100, 91 + pinBoost),
              decision: 'RESIZED',
              reason: 'Morphed into sequential Root Cause / Correlated Event pipeline stage.',
            };
          }
          if (investigationPrimary.has(w.id)) {
            return {
              id: w.id,
              label: w.label,
              score: 88,
              decision: 'ACTIVE',
              reason: 'Retained as supporting diagnostic signal.',
            };
          }
          return {
            id: w.id,
            label: w.label,
            score: isPinned(w.id) ? 45 : 18,
            decision: 'SUPPRESSED',
            reason: 'Suppressed during Investigation to focus operator on 4-stage resolution.',
          };
        }

        if (topology === 'emergency') {
          const criticalTop =
            domain === 'fintech'
              ? [kpis.latencyMetric.id, kpis.computeLoad.id, kpis.healthStrip.id]
              : [kpis.alertCounter.id, kpis.secondaryUsers.id, kpis.ticketQueue.id];
          if (criticalTop.includes(w.id)) {
            return {
              id: w.id,
              label: w.label,
              score: 99,
              decision: 'PROMOTED',
              reason: 'Elevated to single-column Critical Triage card with enlarged CTA.',
            };
          }
          if (
            w.id === kpis.primaryMetric.id ||
            w.id === kpis.secondaryUsers.id ||
            w.id === kpis.rateMetric.id
          ) {
            return {
              id: w.id,
              label: w.label,
              score: 38,
              decision: 'RESIZED',
              reason: 'Collapsed into bottom Secondary metrics bar to prevent visual overload.',
            };
          }
          if (emergencyPrimary.has(w.id)) {
            return {
              id: w.id,
              label: w.label,
              score: 24,
              decision: 'SUPPRESSED',
              reason: 'Deferred during Critical urgency — "3 priorities. Everything else can wait."',
            };
          }
          return {
            id: w.id,
            label: w.label,
            score: 12,
            decision: 'SUPPRESSED',
            reason: 'Suppressed under Critical urgency triage filter.',
          };
        }

        if (topology === 'executive') {
          if (w.id === kpis.primaryMetric.id) {
            return {
              id: w.id,
              label: w.label,
              score: 97,
              decision: 'PROMOTED',
              reason: 'Promoted & expanded as primary leadership KPI in 2-column brief.',
            };
          }
          if (executivePrimary.has(w.id)) {
            return {
              id: w.id,
              label: w.label,
              score: 86,
              decision: 'RESIZED',
              reason: 'Reflowed into spacious Executive Brief summary column.',
            };
          }
          return {
            id: w.id,
            label: w.label,
            score: 15,
            decision: 'SUPPRESSED',
            reason: 'Low-level CPU/debug telemetry hidden for executive leadership clarity.',
          };
        }

        // Overview mode
        if (focusMode && LOW_PRIORITY_IDS.has(w.id) && !isPinned(w.id)) {
          return {
            id: w.id,
            label: w.label,
            score: 22,
            decision: 'SUPPRESSED',
            reason: 'Low-priority widget suppressed while Focus Mode is active.',
          };
        }

        if (isPinned(w.id)) {
          return {
            id: w.id,
            label: w.label,
            score: 98,
            decision: 'PROMOTED',
            reason: 'Pinned to top of column by operator preference (+20 priority).',
          };
        }

        if (w.id === kpis.alertCounter.id || w.id === kpis.latencyMetric.id) {
          return {
            id: w.id,
            label: w.label,
            score: telemetry.incidentActive ? 96 : 82,
            decision: telemetry.incidentActive ? 'PROMOTED' : 'ACTIVE',
            reason: telemetry.incidentActive
              ? 'Anomaly spike active — flagged for troubleshooting morph.'
              : 'Live operational health monitor.',
          };
        }

        return {
          id: w.id,
          label: w.label,
          score: 74,
          decision: 'ACTIVE',
          reason: 'Standard bento grid telemetry slot.',
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [allWidgets, domain, focusMode, preferences.hidden, preferences.pinned, telemetry, topology]);

  const compiledAst = useMemo(() => {
    const visibleWidgets = scoredWidgets
      .filter((w) => w.decision !== 'SUPPRESSED' && w.decision !== 'HIDDEN')
      .map((w) => w.id);
    const suppressedCount = scoredWidgets.length - visibleWidgets.length;

    return {
      compiler: 'strataui-layout-ast/v2',
      domain,
      urgency,
      focusMode,
      topology: intentResult?.topology ?? topology,
      density: focusMode
        ? 'high-contrast'
        : intentResult?.density ?? (topology === 'overview' ? 'compact' : 'balanced'),
      confidence: intentResult?.confidence ?? 95,
      cognitiveLoadReduction:
        intentResult?.cognitiveLoadReduction ??
        `${visibleWidgets.length} of ${scoredWidgets.length} widgets active`,
      visibleWidgets,
      suppressedCount,
      source: intentResult?.source ?? 'live-state',
      actions: intentResult?.actions?.map((a) => a.id) ?? [],
    };
  }, [domain, focusMode, intentResult, scoredWidgets, topology, urgency]);

  const astJsonString = useMemo(() => JSON.stringify(compiledAst, null, 2), [compiledAst]);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(astJsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const badgeStyle = (decision: WidgetDecision) => {
    switch (decision) {
      case 'PROMOTED':
        return 'bg-[#A3E635]/15 text-[#A3E635] border-[#A3E635]/40';
      case 'RESIZED':
        return 'bg-indigo-500/15 text-indigo-300 border-indigo-400/40';
      case 'ACTIVE':
        return 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/35';
      case 'HIDDEN':
        return 'bg-slate-800 text-slate-400 border-slate-700';
      case 'SUPPRESSED':
        return 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/35';
    }
  };

  const barColor = (decision: WidgetDecision) => {
    switch (decision) {
      case 'PROMOTED':
        return '#A3E635';
      case 'RESIZED':
        return '#818CF8';
      case 'ACTIVE':
        return '#10B981';
      default:
        return '#F43F5E';
    }
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.22 }}
      aria-label="X-Ray Layout Compiler Inspector"
      className="rounded-2xl border border-[#1F2937] bg-[#070A12] shadow-2xl flex flex-col overflow-hidden lg:sticky lg:top-24 lg:max-h-[calc(100vh-7.5rem)]"
    >
      {/* Terminal Top Bar */}
      <div className="px-4 py-3 border-b border-[#1F2937] bg-[#111827]/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-4 h-4 text-[#A3E635] shrink-0" />
          <span className="text-xs font-mono font-semibold text-white truncate">
            X-Ray Layout Compiler
          </span>
          <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-400/30 text-[10px] font-mono text-indigo-300">
            AST LIVE
          </span>
        </div>

        <div className="flex items-center gap-1 bg-[#0B0F19] border border-[#1F2937] rounded-md p-0.5 text-[10px] font-mono">
          {(['both', 'ast', 'scoring'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-2 py-0.5 rounded capitalize transition-colors ${
                activeTab === tab ? 'bg-[#1F2937] text-[#A3E635]' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* AST JSON Section */}
        {(activeTab === 'both' || activeTab === 'ast') && (
          <div className="rounded-xl border border-[#1F2937] bg-[#0B0F19] overflow-hidden">
            <div className="px-3 py-2 border-b border-[#1F2937] flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>compiled-layout.ast.json</span>
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 text-slate-400 hover:text-[#A3E635] transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-[#10B981]" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-3 text-[11px] leading-relaxed font-mono text-slate-200 overflow-x-auto">
              <code>{astJsonString}</code>
            </pre>
          </div>
        )}

        {/* Widget Scoring Breakdown */}
        {(activeTab === 'both' || activeTab === 'scoring') && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400 px-0.5">
              <span className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#A3E635]" />
                <span>Widget Scoring Breakdown</span>
              </span>
              <span className="text-slate-500">{scoredWidgets.length} nodes</span>
            </div>

            <div className="space-y-2">
              {scoredWidgets.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#1F2937] bg-[#111827]/75 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {preferences.pinned.includes(item.id) && (
                        <Pin className="w-3 h-3 text-[#A3E635] shrink-0" />
                      )}
                      {item.decision === 'HIDDEN' ? (
                        <EyeOff className="w-3 h-3 text-slate-500 shrink-0" />
                      ) : (
                        <Eye className="w-3 h-3 text-slate-400 shrink-0" />
                      )}
                      <span className="text-xs font-medium text-white truncate">{item.label}</span>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-mono shrink-0 ${badgeStyle(
                        item.decision
                      )}`}
                    >
                      {item.decision}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-[#1F2937] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${item.score}%`,
                          backgroundColor: barColor(item.decision),
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-300 tabular-nums w-8 text-right">
                      {item.score}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-snug">{item.reason}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer status */}
      <div className="px-4 py-2 border-t border-[#1F2937] bg-[#111827]/60 flex items-center justify-between text-[10px] font-mono text-slate-500">
        <span className="flex items-center gap-1.5 text-slate-400">
          <Sparkles className="w-3 h-3 text-indigo-400" />
          <span>Topology: {compiledAst.topology}</span>
        </span>
        <span>{compiledAst.cognitiveLoadReduction}</span>
      </div>
    </motion.aside>
  );
};
