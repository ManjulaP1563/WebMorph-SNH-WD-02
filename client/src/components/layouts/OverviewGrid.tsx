import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Pin,
  Plus,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { TelemetryState, TimeframeId, WidgetPreferences } from '../../types/webmorph';
import { TIMEFRAME_LABELS } from '../../data/timeframeScaler';
import {
  CpuSegmentMeter,
  HealthBarStrip,
  LineSpark,
  UserBarStrip,
} from '../charts/Sparklines';

interface OverviewGridProps {
  telemetry: TelemetryState;
  preferences: WidgetPreferences;
  timeframe: TimeframeId;
  onTimeframeChange: (tf: TimeframeId) => void;
  focusMode?: boolean;
  onTogglePin: (widgetId: string) => void;
  onToggleHide: (widgetId: string) => void;
  onRestoreAll: () => void;
  onAlertWidgetInteract: (widgetId: string) => void;
  onRefresh: () => void;
}

const LOW_PRIORITY_WIDGETS = new Set([
  'support-tickets',
  'refund-rate',
  'regional-traffic',
  'stat-lab-orders',
  'readmission-rate',
  'ward-distribution',
]);

interface CardChromeProps {
  id: string;
  layoutId: string;
  title: string;
  pinned: boolean;
  focusMode?: boolean;
  onPin: () => void;
  onHide: () => void;
  onClick?: () => void;
  highlightAlert?: boolean;
  children: React.ReactNode;
}

const CardChrome: React.FC<CardChromeProps> = ({
  layoutId,
  title,
  pinned,
  focusMode,
  onPin,
  onHide,
  onClick,
  highlightAlert,
  children,
}) => {
  return (
    <motion.div
      layout
      layoutId={layoutId}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      onClick={onClick}
      className={`rounded-xl bg-[#111827] border p-5 transition-colors relative group ${
        pinned
          ? 'border-[#A3E635]/60 shadow-[0_0_20px_rgba(163,230,53,0.1)]'
          : highlightAlert
            ? focusMode
              ? 'border-[#F43F5E]/60 hover:border-[#F43F5E] cursor-pointer'
              : 'border-[#1F2937] hover:border-[#F43F5E]/50 cursor-pointer'
            : focusMode
              ? 'border-slate-500/80 hover:border-slate-400'
              : 'border-[#1F2937] hover:border-slate-700'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3
            className={`font-medium ${
              focusMode ? 'text-[15px] text-white' : 'text-[13px] text-slate-300'
            }`}
          >
            {title}
          </h3>
          {pinned && (
            <span className="px-1.5 py-0.5 rounded bg-[#A3E635]/15 text-[#A3E635] text-[10px] font-mono">
              PINNED
            </span>
          )}
        </div>
        {!focusMode && (
          <div
            className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
          >
          <button
            type="button"
            onClick={onPin}
            title={pinned ? 'Unpin widget' : 'Pin widget'}
            aria-label={pinned ? `Unpin ${title}` : `Pin ${title}`}
            className={`p-1 rounded hover:bg-[#1F2937] transition-colors ${
              pinned ? 'text-[#A3E635]' : 'text-slate-500 hover:text-slate-200'
            }`}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onHide}
            title="Hide widget"
            aria-label={`Hide ${title}`}
            className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-[#1F2937] transition-colors"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
        )}
      </div>
      {children}
    </motion.div>
  );
};

export const OverviewGrid: React.FC<OverviewGridProps> = ({
  telemetry,
  preferences,
  timeframe,
  onTimeframeChange,
  focusMode = false,
  onTogglePin,
  onToggleHide,
  onRestoreAll,
  onAlertWidgetInteract,
  onRefresh,
}) => {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [timeframeOpen, setTimeframeOpen] = useState(false);
  const timeframeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (timeframeRef.current && !timeframeRef.current.contains(e.target as Node)) {
        setTimeframeOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const { kpis } = telemetry;
  const isHidden = (id: string) => preferences.hidden.includes(id);
  const isPinned = (id: string) => preferences.pinned.includes(id);

  const allWidgetDefs = useMemo(
    () => [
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
    ],
    [kpis]
  );

  const hiddenWidgets = useMemo(
    () => allWidgetDefs.filter((w) => preferences.hidden.includes(w.id)),
    [allWidgetDefs, preferences.hidden]
  );

  const sortCol = <T extends { id: string }>(items: T[]) => {
    return [...items]
      .filter((item) => {
        if (isHidden(item.id)) return false;
        if (focusMode && LOW_PRIORITY_WIDGETS.has(item.id) && !isPinned(item.id)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Number(isPinned(b.id)) - Number(isPinned(a.id)));
  };

  // Column 1 items
  const col1 = sortCol([
    {
      id: kpis.primaryMetric.id,
      node: (
        <CardChrome
          key={kpis.primaryMetric.id}
          id={kpis.primaryMetric.id}
          layoutId="card-revenue"
          title={kpis.primaryMetric.title}
          pinned={isPinned(kpis.primaryMetric.id)}
          focusMode={focusMode}
          onPin={() => onTogglePin(kpis.primaryMetric.id)}
          onHide={() => onToggleHide(kpis.primaryMetric.id)}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[32px] font-semibold text-white tracking-tight tabular-nums leading-none">
                {kpis.primaryMetric.value}
              </div>
              <div className="text-xs text-slate-500 mt-2">{kpis.primaryMetric.subtitle}</div>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#A3E635]/15 text-[#A3E635] text-xs font-mono font-medium">
                ↗ {kpis.primaryMetric.delta}
              </span>
              <div className="text-xs font-mono text-[#A3E635] mt-1.5">
                {kpis.primaryMetric.deltaSub}
              </div>
            </div>
          </div>
          <div className="mt-4">
            <LineSpark data={kpis.primaryMetric.series} stroke="#A3E635" fill height={56} />
            <div className="flex justify-between text-[10px] font-mono text-slate-600 mt-1">
              <span>{kpis.primaryMetric.xLabels[0]}</span>
              <span>{kpis.primaryMetric.xLabels[1]}</span>
              <span>{kpis.primaryMetric.xLabels[2]}</span>
            </div>
          </div>
        </CardChrome>
      ),
    },
    {
      id: kpis.secondaryUsers.id,
      node: (
        <CardChrome
          key={kpis.secondaryUsers.id}
          id={kpis.secondaryUsers.id}
          layoutId="card-users"
          title={kpis.secondaryUsers.title}
          pinned={isPinned(kpis.secondaryUsers.id)}
          focusMode={focusMode}
          onPin={() => onTogglePin(kpis.secondaryUsers.id)}
          onHide={() => onToggleHide(kpis.secondaryUsers.id)}
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="text-[30px] font-semibold text-white tracking-tight tabular-nums leading-none">
                {kpis.secondaryUsers.value}
              </div>
              <div className="text-xs text-slate-400 mt-2">{kpis.secondaryUsers.onlineText}</div>
              <div className="flex items-center gap-2 mt-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#A3E635]/15 text-[#A3E635] text-xs font-mono">
                  ↗ {kpis.secondaryUsers.delta}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-3 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#A3E635]" />
                {kpis.secondaryUsers.geoText}
              </div>
            </div>
            <UserBarStrip bars={kpis.secondaryUsers.bars} />
          </div>
        </CardChrome>
      ),
    },
    {
      id: kpis.queueMetric.id,
      node: (
        <CardChrome
          key={kpis.queueMetric.id}
          id={kpis.queueMetric.id}
          layoutId="card-settlement"
          title={kpis.queueMetric.title}
          pinned={isPinned(kpis.queueMetric.id)}
          focusMode={focusMode}
          onPin={() => onTogglePin(kpis.queueMetric.id)}
          onHide={() => onToggleHide(kpis.queueMetric.id)}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[28px] font-semibold text-white tracking-tight tabular-nums leading-none">
                {kpis.queueMetric.value}
              </div>
              <div className="text-xs text-slate-500 mt-1.5">{kpis.queueMetric.subtitle}</div>
            </div>
            <span className="px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[11px] font-medium">
              {kpis.queueMetric.status}
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-[#1F2937]">
            <div className="grid grid-cols-3 text-[10px] font-mono text-slate-500 uppercase tracking-wider pb-2">
              <span>{kpis.queueMetric.columns[0]}</span>
              <span>{kpis.queueMetric.columns[1]}</span>
              <span className="text-right">{kpis.queueMetric.columns[2]}</span>
            </div>
            <div className="space-y-1.5">
              {kpis.queueMetric.rows.map((row) => (
                <div key={row.col1} className="grid grid-cols-3 text-xs font-mono py-0.5">
                  <span className="text-slate-300 truncate">{row.col1}</span>
                  <span className="text-slate-200 tabular-nums">{row.col2}</span>
                  <span
                    className={`text-right ${
                      row.status === 'hold' ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  >
                    {row.col3}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardChrome>
      ),
    },
  ]);

  // Column 2 items
  const totalAlertCount = Math.max(
    kpis.alertCounter.breakdown.reduce((sum, b) => sum + b.count, 0),
    1
  );

  const col2 = sortCol([
    {
      id: kpis.alertCounter.id,
      node: (
        <CardChrome
          key={kpis.alertCounter.id}
          id={kpis.alertCounter.id}
          layoutId="card-failed-tx"
          title={kpis.alertCounter.title}
          pinned={isPinned(kpis.alertCounter.id)}
          focusMode={focusMode}
          onPin={() => onTogglePin(kpis.alertCounter.id)}
          onHide={() => onToggleHide(kpis.alertCounter.id)}
          highlightAlert
          onClick={() => onAlertWidgetInteract(kpis.alertCounter.id)}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-[34px] font-semibold text-[#F43F5E] tracking-tight tabular-nums leading-none">
                {kpis.alertCounter.count}
              </span>
              <span className="text-xs text-slate-400">{kpis.alertCounter.unit}</span>
            </div>
            <span className="px-2.5 py-1 rounded bg-[#F43F5E]/15 border border-[#F43F5E]/30 text-[#F43F5E] text-[11px] font-medium">
              {kpis.alertCounter.status}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs mt-3">
            <span className="text-slate-400">{kpis.alertCounter.rateText}</span>
            <span className="text-[#F43F5E] font-mono">{kpis.alertCounter.deltaText}</span>
          </div>

          <div className="flex h-2 rounded-full overflow-hidden gap-0.5 mt-3 bg-[#1F2937]">
            {kpis.alertCounter.breakdown.map((b) => (
              <div
                key={b.label}
                style={{
                  width: `${Math.round((b.count / totalAlertCount) * 100)}%`,
                  backgroundColor: b.color,
                }}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-[11px] text-slate-400">
            {kpis.alertCounter.breakdown.map((b) => (
              <span key={b.label} className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: b.color }} />
                <span>{b.label}</span>
                <span className="font-mono text-slate-200">{b.count}</span>
              </span>
            ))}
          </div>
          <div className="mt-2 text-[10px] font-mono text-slate-600 group-hover:text-indigo-400 transition-colors">
            Click to inspect alerts (3x triggers smart morph)
          </div>
        </CardChrome>
      ),
    },
    {
      id: kpis.computeLoad.id,
      node: (
        <CardChrome
          key={kpis.computeLoad.id}
          id={kpis.computeLoad.id}
          layoutId="card-cpu"
          title={kpis.computeLoad.title}
          pinned={isPinned(kpis.computeLoad.id)}
          focusMode={focusMode}
          onPin={() => onTogglePin(kpis.computeLoad.id)}
          onHide={() => onToggleHide(kpis.computeLoad.id)}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[32px] font-semibold text-white tracking-tight tabular-nums leading-none">
                {kpis.computeLoad.percentage}%
              </div>
              <div className="text-xs text-slate-500 mt-1.5">{kpis.computeLoad.subtitle}</div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded text-[11px] font-medium border ${
                kpis.computeLoad.percentage >= 85
                  ? 'bg-[#F43F5E]/15 border-[#F43F5E]/30 text-[#F43F5E]'
                  : 'bg-[#A3E635]/15 border-[#A3E635]/30 text-[#A3E635]'
              }`}
            >
              {kpis.computeLoad.status}
            </span>
          </div>

          <div className="mt-4">
            <CpuSegmentMeter
              active={kpis.computeLoad.segmentsActive}
              overloaded={kpis.computeLoad.percentage >= 85}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mt-3 pt-2 border-t border-[#1F2937]/70">
            <span>{kpis.computeLoad.footerLeft}</span>
            <span>{kpis.computeLoad.footerMid}</span>
            <span>{kpis.computeLoad.footerRight}</span>
          </div>
        </CardChrome>
      ),
    },
    {
      id: kpis.ticketQueue.id,
      node: (
        <CardChrome
          key={kpis.ticketQueue.id}
          id={kpis.ticketQueue.id}
          layoutId="card-tickets"
          title={kpis.ticketQueue.title}
          pinned={isPinned(kpis.ticketQueue.id)}
          onPin={() => onTogglePin(kpis.ticketQueue.id)}
          onHide={() => onToggleHide(kpis.ticketQueue.id)}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-[30px] font-semibold text-white tracking-tight tabular-nums leading-none">
                {kpis.ticketQueue.count}
              </span>
              <span className="text-xs text-slate-400">{kpis.ticketQueue.unit}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[11px] font-medium">
              {kpis.ticketQueue.status}
            </span>
          </div>

          <div className="mt-4 space-y-2.5 pt-3 border-t border-[#1F2937]">
            {kpis.ticketQueue.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      item.priority === 'high'
                        ? 'bg-[#F43F5E]'
                        : item.priority === 'med'
                          ? 'bg-amber-400'
                          : 'bg-slate-500'
                    }`}
                  />
                  <span className="font-mono text-slate-500 shrink-0">{item.id}</span>
                  <span className="text-slate-200 truncate">{item.text}</span>
                </div>
                <span className="text-[11px] font-mono text-slate-500 shrink-0">{item.age}</span>
              </div>
            ))}
          </div>
        </CardChrome>
      ),
    },
  ]);

  // Column 3 items
  const col3 = sortCol([
    {
      id: kpis.latencyMetric.id,
      node: (
        <CardChrome
          key={kpis.latencyMetric.id}
          id={kpis.latencyMetric.id}
          layoutId="card-latency"
          title={kpis.latencyMetric.title}
          pinned={isPinned(kpis.latencyMetric.id)}
          focusMode={focusMode}
          onPin={() => onTogglePin(kpis.latencyMetric.id)}
          onHide={() => onToggleHide(kpis.latencyMetric.id)}
          highlightAlert
          onClick={() => onAlertWidgetInteract(kpis.latencyMetric.id)}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-1">
                <span
                  className={`text-[30px] font-semibold tracking-tight tabular-nums leading-none ${
                    kpis.latencyMetric.valueMs > 400 ? 'text-[#F43F5E]' : 'text-white'
                  }`}
                >
                  {kpis.latencyMetric.valueMs}
                </span>
                <span className="text-xs text-slate-400">{kpis.latencyMetric.unit}</span>
              </div>
              <span
                className={`inline-flex mt-2 px-2 py-0.5 rounded text-[11px] font-mono ${
                  kpis.latencyMetric.deltaPositive
                    ? 'bg-[#A3E635]/15 text-[#A3E635]'
                    : 'bg-[#F43F5E]/15 text-[#F43F5E]'
                }`}
              >
                {kpis.latencyMetric.deltaText}
              </span>
            </div>
            <div className="w-36">
              <LineSpark
                data={kpis.latencyMetric.series}
                stroke={kpis.latencyMetric.valueMs > 400 ? '#F43F5E' : '#A3E635'}
                height={42}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mt-3 pt-2 border-t border-[#1F2937]/70">
            <span>{kpis.latencyMetric.p50}</span>
            <span>{kpis.latencyMetric.p95}</span>
            <span>{kpis.latencyMetric.p99}</span>
          </div>
        </CardChrome>
      ),
    },
    {
      id: kpis.healthStrip.id,
      node: (
        <CardChrome
          key={kpis.healthStrip.id}
          id={kpis.healthStrip.id}
          layoutId="card-webhooks"
          title={kpis.healthStrip.title}
          pinned={isPinned(kpis.healthStrip.id)}
          focusMode={focusMode}
          onPin={() => onTogglePin(kpis.healthStrip.id)}
          onHide={() => onToggleHide(kpis.healthStrip.id)}
        >
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-[28px] font-semibold text-white tracking-tight tabular-nums leading-none">
              {kpis.healthStrip.value}
            </span>
            <span className="text-xs text-slate-400">{kpis.healthStrip.unit}</span>
          </div>
          <HealthBarStrip bars={kpis.healthStrip.bars} />
          <div className="flex items-center justify-between text-[11px] mt-2.5">
            <span className="text-slate-500">{kpis.healthStrip.leftLabel}</span>
            <span className="font-mono text-amber-400">{kpis.healthStrip.pendingText}</span>
          </div>
        </CardChrome>
      ),
    },
    {
      id: kpis.rateMetric.id,
      node: (
        <CardChrome
          key={kpis.rateMetric.id}
          id={kpis.rateMetric.id}
          layoutId="card-refund"
          title={kpis.rateMetric.title}
          pinned={isPinned(kpis.rateMetric.id)}
          onPin={() => onTogglePin(kpis.rateMetric.id)}
          onHide={() => onToggleHide(kpis.rateMetric.id)}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-[28px] font-semibold text-white tracking-tight tabular-nums leading-none">
                  {kpis.rateMetric.value}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#A3E635]/15 text-[#A3E635] text-[11px] font-mono">
                  {kpis.rateMetric.deltaText}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1.5">{kpis.rateMetric.targetText}</div>
            </div>
            <div className="w-32">
              <LineSpark data={kpis.rateMetric.series} stroke="#818CF8" height={38} />
            </div>
          </div>
        </CardChrome>
      ),
    },
    {
      id: kpis.regionalTraffic.id,
      node: (
        <CardChrome
          key={kpis.regionalTraffic.id}
          id={kpis.regionalTraffic.id}
          layoutId="card-regional"
          title={kpis.regionalTraffic.title}
          pinned={isPinned(kpis.regionalTraffic.id)}
          onPin={() => onTogglePin(kpis.regionalTraffic.id)}
          onHide={() => onToggleHide(kpis.regionalTraffic.id)}
        >
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2.5">
            <span>REGION</span>
            <span>{kpis.regionalTraffic.rightLabel}</span>
          </div>
          <div className="space-y-2.5">
            {kpis.regionalTraffic.regions.map((r, i) => (
              <div key={r.name} className="grid grid-cols-[110px_1fr_44px] items-center gap-3 text-xs">
                <span className="text-slate-300 truncate">{r.name}</span>
                <div className="h-1.5 rounded-full bg-[#1F2937] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${r.pct}%`,
                      backgroundColor: i === 0 ? '#A3E635' : i === 1 ? '#84CC16' : '#65A30D',
                    }}
                  />
                </div>
                <span className="text-right font-mono text-slate-300 tabular-nums">{r.pct}%</span>
              </div>
            ))}
          </div>
        </CardChrome>
      ),
    },
  ]);

  return (
    <section>
      {/* Page Title Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] font-semibold text-white tracking-tight leading-tight">
            {telemetry.domain === 'fintech' ? 'Operations overview' : 'ICU & Ward overview'}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {focusMode
              ? 'Focus Mode active — high contrast with low-priority widgets hidden.'
              : telemetry.domain === 'fintech'
                ? 'Your financial infrastructure, in focus.'
                : 'Real-time ICU capacity, clinical vitals, and triage flow.'}
          </p>
        </div>

        {!focusMode && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRefresh}
              className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[#111827] transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{telemetry.updatedAt}</span>
            </button>

            <div className="relative" ref={timeframeRef}>
              <button
                type="button"
                onClick={() => setTimeframeOpen((open) => !open)}
                aria-label="Select Timeframe"
                aria-expanded={timeframeOpen}
                className="px-3 py-1.5 rounded-lg border border-[#1F2937] bg-[#111827] text-xs font-medium text-slate-200 flex items-center gap-2 hover:border-slate-600 transition-colors"
              >
                <span>{TIMEFRAME_LABELS[timeframe]}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {timeframeOpen && (
                <div
                  role="menu"
                  aria-label="Timeframe Options"
                  className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-[#1F2937] bg-[#111827] shadow-2xl p-1.5 z-40"
                >
                  {(['24h', '7d', '30d'] as TimeframeId[]).map((tf) => {
                    const active = timeframe === tf;
                    return (
                      <button
                        key={tf}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onTimeframeChange(tf);
                          setTimeframeOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                          active
                            ? 'bg-[#1F2937] text-white'
                            : 'text-slate-300 hover:bg-[#151E30] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0B0F19] text-[#A3E635]">
                            {tf}
                          </span>
                          <span>{TIMEFRAME_LABELS[tf]}</span>
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-[#A3E635]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCustomizeOpen((o) => !o)}
              className="px-3.5 py-1.5 rounded-lg bg-[#A3E635] hover:bg-[#bef264] text-[#0B0F19] text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <span>Customize</span>
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Customize / Hidden Widgets Bar */}
      {customizeOpen && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 rounded-xl border border-[#1F2937] bg-[#111827] p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <SlidersHorizontal className="w-4 h-4 text-[#A3E635]" />
            <span>
              Widget Preferences ({preferences.pinned.length} pinned · {hiddenWidgets.length} hidden
              — persisted to server JSON)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hiddenWidgets.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => onToggleHide(w.id)}
                className="px-2.5 py-1 rounded-md border border-[#1F2937] bg-[#0B0F19] hover:border-[#A3E635]/50 text-xs text-slate-300 flex items-center gap-1.5"
              >
                <Eye className="w-3 h-3 text-[#A3E635]" />
                <span>Restore {w.label}</span>
              </button>
            ))}
            {hiddenWidgets.length > 0 && (
              <button
                type="button"
                onClick={onRestoreAll}
                className="px-2.5 py-1 rounded-md bg-[#1F2937] hover:bg-slate-700 text-xs text-white"
              >
                Restore all
              </button>
            )}
            {hiddenWidgets.length === 0 && (
              <span className="text-xs text-slate-500">
                Use Pin or Hide icons on any card to customize this mode.
              </span>
            )}
          </div>
        </motion.div>
      )}

      {/* 3-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="space-y-4">{col1.map((c) => c.node)}</div>
        <div className="space-y-4">{col2.map((c) => c.node)}</div>
        <div className="space-y-4">{col3.map((c) => c.node)}</div>
      </div>
    </section>
  );
};
