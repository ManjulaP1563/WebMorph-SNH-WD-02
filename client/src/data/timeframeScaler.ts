import { TelemetryState, TimeframeId } from '../types/webmorph';

export const TIMEFRAME_LABELS: Record<TimeframeId, string> = {
  '24h': 'Last 24 hours',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
};

/**
 * Deterministically projects telemetry KPIs, sparklines, deltas, and queues
 * for the active timeframe ('24h' | '7d' | '30d') while preserving live incident spikes
 * or post-action mitigations.
 */
export function projectTelemetryForTimeframe(
  base: TelemetryState,
  timeframe: TimeframeId
): TelemetryState {
  const isBaseline = !base.incidentActive && !base.updatedAt.toLowerCase().includes('updated 1');
  const next: TelemetryState = {
    ...base,
    kpis: {
      ...base.kpis,
      primaryMetric: { ...base.kpis.primaryMetric },
      secondaryUsers: { ...base.kpis.secondaryUsers },
      queueMetric: {
        ...base.kpis.queueMetric,
        rows: base.kpis.queueMetric.rows.map((r) => ({ ...r })),
      },
      alertCounter: {
        ...base.kpis.alertCounter,
        breakdown: base.kpis.alertCounter.breakdown.map((b) => ({ ...b })),
      },
      computeLoad: { ...base.kpis.computeLoad },
      ticketQueue: {
        ...base.kpis.ticketQueue,
        items: base.kpis.ticketQueue.items.map((item) => ({ ...item })),
      },
      latencyMetric: { ...base.kpis.latencyMetric },
      healthStrip: {
        ...base.kpis.healthStrip,
        bars: [...base.kpis.healthStrip.bars],
      },
      rateMetric: { ...base.kpis.rateMetric },
      regionalTraffic: {
        ...base.kpis.regionalTraffic,
        regions: base.kpis.regionalTraffic.regions.map((r) => ({ ...r })),
      },
    },
    emergency: {
      ...base.emergency,
      priorities: base.emergency.priorities.map((p) => ({ ...p })),
      secondaryMetrics: base.emergency.secondaryMetrics.map((m) => ({ ...m })),
    },
    executive: {
      ...base.executive,
      highlights: base.executive.highlights.map((h) => ({ ...h })),
    },
  };

  if (base.domain === 'fintech') {
    if (timeframe === '30d') {
      return next;
    }

    if (timeframe === '7d') {
      next.kpis.primaryMetric.value = '$612.4K';
      next.kpis.primaryMetric.delta = '9.4%';
      next.kpis.primaryMetric.deltaSub = '+$52.6K';
      next.kpis.primaryMetric.subtitle = 'vs. previous 7 days';
      next.kpis.primaryMetric.series = [34, 38, 35, 44, 48, 46, 54, 58, 55, 63, 61, 68, 72, 76];
      next.kpis.primaryMetric.xLabels = ['DAY 1', 'DAY 4', 'TODAY'];

      next.kpis.secondaryUsers.value = '39.6K';
      next.kpis.secondaryUsers.delta = '6.1%';
      next.kpis.secondaryUsers.bars = [26, 32, 29, 38, 42, 40, 52, 58, 61, 68, 74, 86];

      next.kpis.queueMetric.value = '$118,450';
      next.kpis.queueMetric.subtitle = '15 transfers awaiting settlement';
      next.kpis.queueMetric.rows = [
        { col1: 'STL-8842', col2: '$54,200', col3: '14:30 UTC', status: 'normal' },
        { col1: 'STL-8841', col2: '$41,250', col3: '14:45 UTC', status: 'normal' },
        { col1: 'STL-8840', col2: '$23,000', col3: 'On hold', status: 'hold' },
      ];

      if (!base.incidentActive && base.kpis.alertCounter.count === 47) {
        next.kpis.alertCounter.count = 19;
        next.kpis.alertCounter.rateText = '0.31% failure rate';
        next.kpis.alertCounter.deltaText = '↑ 4 from prior 7d';
        next.kpis.alertCounter.breakdown = [
          { label: 'Insufficient funds', count: 11, color: '#F43F5E' },
          { label: 'Declined', count: 5, color: '#9F1239' },
          { label: 'Other', count: 3, color: '#475569' },
        ];
      }

      if (!base.incidentActive && base.kpis.computeLoad.percentage === 68) {
        next.kpis.computeLoad.percentage = 64;
        next.kpis.computeLoad.segmentsActive = 18;
      }

      next.kpis.ticketQueue.count = 14;
      next.kpis.ticketQueue.status = '2 high priority';

      if (!base.incidentActive && base.kpis.latencyMetric.valueMs === 142) {
        next.kpis.latencyMetric.valueMs = 134;
        next.kpis.latencyMetric.deltaText = '↓ 12ms';
        next.kpis.latencyMetric.series = [48, 46, 45, 42, 40, 39, 36, 35, 34, 32, 30, 27];
        next.kpis.latencyMetric.p50 = 'P50 91ms';
        next.kpis.latencyMetric.p95 = 'P95 224ms';
        next.kpis.latencyMetric.p99 = 'P99 352ms';
      }

      if (!base.incidentActive && base.kpis.healthStrip.value === '99.8%') {
        next.kpis.healthStrip.value = '99.9%';
        next.kpis.healthStrip.pendingText = '1 retry pending';
        next.kpis.healthStrip.leftLabel = '7 days ago';
      }

      next.kpis.rateMetric.value = '0.39%';
      next.kpis.rateMetric.deltaText = '↓ 0.05%';
      next.kpis.rateMetric.series = [50, 48, 46, 44, 41, 38, 37, 35, 32, 30, 28, 25];

      next.kpis.regionalTraffic.regions = [
        { name: 'North America', pct: 49.5 },
        { name: 'Europe', pct: 30.8 },
        { name: 'Asia Pacific', pct: 19.7 },
      ];

      next.emergency.secondaryMetrics = [
        { label: 'Revenue', value: '$612.4K' },
        { label: 'Active Users', value: '39.6K' },
        { label: 'Refunds', value: '0.39%' },
      ];

      if (isBaseline) {
        next.executive.highlights[0] = {
          label: 'Gross Settlement Volume',
          value: '$612.4K',
          trend: '+9.4% WoW',
          positive: true,
        };
        next.executive.highlights[1] = {
          label: 'Active Global Accounts',
          value: '39.6K',
          trend: '+6.1% WoW',
          positive: true,
        };
        next.executive.highlights[2] = {
          label: 'Net Refund Exposure',
          value: '0.39%',
          trend: 'Below 1.0% target',
          positive: true,
        };
      }
      return next;
    }

    // timeframe === '24h'
    next.kpis.primaryMetric.value = '$94.8K';
    next.kpis.primaryMetric.delta = '14.6%';
    next.kpis.primaryMetric.deltaSub = '+$12.1K';
    next.kpis.primaryMetric.subtitle = 'vs. previous 24 hours';
    next.kpis.primaryMetric.series = [20, 24, 29, 26, 33, 41, 38, 49, 54, 52, 60, 66, 71, 79];
    next.kpis.primaryMetric.xLabels = ['00:00', '12:00', 'NOW'];

    next.kpis.secondaryUsers.value = '14.8K';
    next.kpis.secondaryUsers.delta = '11.4%';
    next.kpis.secondaryUsers.bars = [16, 19, 22, 28, 35, 48, 56, 62, 70, 79, 85, 96];

    next.kpis.queueMetric.value = '$62,180';
    next.kpis.queueMetric.subtitle = '8 transfers awaiting settlement';
    next.kpis.queueMetric.rows = [
      { col1: 'STL-8842', col2: '$31,400', col3: '14:30 UTC', status: 'normal' },
      { col1: 'STL-8841', col2: '$19,780', col3: '14:45 UTC', status: 'normal' },
      { col1: 'STL-8840', col2: '$11,000', col3: 'On hold', status: 'hold' },
    ];

    if (!base.incidentActive && base.kpis.alertCounter.count === 47) {
      next.kpis.alertCounter.count = 7;
      next.kpis.alertCounter.rateText = '0.24% failure rate';
      next.kpis.alertCounter.deltaText = '↑ 2 in last 6h';
      next.kpis.alertCounter.breakdown = [
        { label: 'Insufficient funds', count: 4, color: '#F43F5E' },
        { label: 'Declined', count: 2, color: '#9F1239' },
        { label: 'Other', count: 1, color: '#475569' },
      ];
    }

    if (!base.incidentActive && base.kpis.computeLoad.percentage === 68) {
      next.kpis.computeLoad.percentage = 71;
      next.kpis.computeLoad.segmentsActive = 20;
    }

    next.kpis.ticketQueue.count = 6;
    next.kpis.ticketQueue.status = '1 high priority';

    if (!base.incidentActive && base.kpis.latencyMetric.valueMs === 142) {
      next.kpis.latencyMetric.valueMs = 128;
      next.kpis.latencyMetric.deltaText = '↓ 22ms';
      next.kpis.latencyMetric.series = [44, 42, 46, 40, 38, 36, 33, 31, 29, 28, 25, 22];
      next.kpis.latencyMetric.p50 = 'P50 86ms';
      next.kpis.latencyMetric.p95 = 'P95 208ms';
      next.kpis.latencyMetric.p99 = 'P99 318ms';
    }

    if (!base.incidentActive && base.kpis.healthStrip.value === '99.8%') {
      next.kpis.healthStrip.value = '99.94%';
      next.kpis.healthStrip.pendingText = '0 retries pending';
      next.kpis.healthStrip.leftLabel = '24 hours ago';
      next.kpis.healthStrip.bars = next.kpis.healthStrip.bars.map(() => 'ok');
    }

    next.kpis.rateMetric.value = '0.35%';
    next.kpis.rateMetric.deltaText = '↓ 0.11%';
    next.kpis.rateMetric.series = [46, 43, 40, 38, 35, 32, 31, 28, 26, 24, 21, 18];

    next.kpis.regionalTraffic.regions = [
      { name: 'North America', pct: 51.4 },
      { name: 'Europe', pct: 29.9 },
      { name: 'Asia Pacific', pct: 18.7 },
    ];

    next.emergency.secondaryMetrics = [
      { label: 'Revenue', value: '$94.8K' },
      { label: 'Active Users', value: '14.8K' },
      { label: 'Refunds', value: '0.35%' },
    ];

    if (isBaseline) {
      next.executive.highlights[0] = {
        label: 'Gross Settlement Volume',
        value: '$94.8K',
        trend: '+14.6% (24h)',
        positive: true,
      };
      next.executive.highlights[1] = {
        label: 'Active Global Accounts',
        value: '14.8K',
        trend: '+11.4% (24h)',
        positive: true,
      };
      next.executive.highlights[2] = {
        label: 'Net Refund Exposure',
        value: '0.35%',
        trend: 'Below 1.0% target',
        positive: true,
      };
    }

    return next;
  }

  // Healthcare Triage scaling across 30d / 7d (base) / 24h
  if (timeframe === '7d') {
    return next;
  }

  if (timeframe === '30d') {
    next.kpis.primaryMetric.value = '5,840';
    next.kpis.primaryMetric.delta = '11.2%';
    next.kpis.primaryMetric.deltaSub = '+588 discharged';
    next.kpis.primaryMetric.subtitle = 'vs. previous 30 days';
    next.kpis.primaryMetric.series = [20, 24, 26, 30, 34, 33, 39, 42, 46, 49, 53, 57, 61, 66];
    next.kpis.primaryMetric.xLabels = ['DAY 1', 'DAY 15', 'DAY 30'];

    if (!base.incidentActive && base.kpis.secondaryUsers.value === '86%') {
      next.kpis.secondaryUsers.value = '83%';
      next.kpis.secondaryUsers.onlineText = '41 / 50 beds avg';
      next.kpis.secondaryUsers.delta = '5.2%';
      next.kpis.secondaryUsers.bars = [48, 52, 56, 61, 65, 68, 72, 75, 78, 81, 82, 83];
    }

    if (base.kpis.queueMetric.value === '19') {
      next.kpis.queueMetric.value = '24';
      next.kpis.queueMetric.subtitle = 'patients in 30d intake roll';
    }

    if (!base.incidentActive && base.kpis.alertCounter.count === 14) {
      next.kpis.alertCounter.count = 42;
      next.kpis.alertCounter.rateText = '2.9% ICU flag rate';
      next.kpis.alertCounter.deltaText = '↑ 7 vs prior 30d';
      next.kpis.alertCounter.breakdown = [
        { label: 'SpO2 < 90%', count: 21, color: '#F43F5E' },
        { label: 'Tachycardia', count: 12, color: '#9F1239' },
        { label: 'Hypotension', count: 9, color: '#475569' },
      ];
    }

    if (!base.incidentActive && base.kpis.computeLoad.percentage === 72) {
      next.kpis.computeLoad.percentage = 69;
      next.kpis.computeLoad.segmentsActive = 19;
    }

    if (base.kpis.ticketQueue.count === 11) {
      next.kpis.ticketQueue.count = 31;
      next.kpis.ticketQueue.status = '5 stat priority';
    }

    if (!base.incidentActive && base.kpis.latencyMetric.valueMs === 18) {
      next.kpis.latencyMetric.valueMs = 20;
      next.kpis.latencyMetric.deltaText = '↓ 3m';
      next.kpis.latencyMetric.series = [48, 44, 42, 39, 37, 35, 32, 30, 27, 25, 22, 20];
      next.kpis.latencyMetric.p50 = 'P50 15m';
      next.kpis.latencyMetric.p95 = 'P95 28m';
      next.kpis.latencyMetric.p99 = 'P99 36m';
    }

    next.kpis.healthStrip.value = '99.2%';
    next.kpis.healthStrip.pendingText = '2 leads recalibrating';
    next.kpis.healthStrip.leftLabel = '30 days ago';

    next.kpis.rateMetric.value = '2.1%';
    next.kpis.rateMetric.deltaText = '↓ 0.2%';
    next.kpis.rateMetric.series = [58, 56, 54, 51, 49, 46, 44, 41, 38, 35, 32, 29];

    next.kpis.regionalTraffic.regions = [
      { name: 'Cardiac ICU', pct: 89.4 },
      { name: 'Trauma Wing', pct: 81.2 },
      { name: 'General Med', pct: 66.5 },
    ];

    next.emergency.secondaryMetrics = [
      { label: 'Hospital Census', value: '5,840' },
      { label: 'Telemetry Uptime', value: '99.2%' },
      { label: '48h Readmission', value: '2.1%' },
    ];

    next.executive.highlights[0] = {
      label: '30-Day Discharges',
      value: '5,840',
      trend: '+11.2% MoM',
      positive: true,
    };

    return next;
  }

  // Healthcare timeframe === '24h'
  next.kpis.primaryMetric.value = '218';
  next.kpis.primaryMetric.delta = '6.8%';
  next.kpis.primaryMetric.deltaSub = '+14 discharged';
  next.kpis.primaryMetric.subtitle = 'vs. previous 24 hours';
  next.kpis.primaryMetric.series = [18, 21, 25, 24, 30, 34, 38, 41, 45, 48, 52, 55, 58, 63];
  next.kpis.primaryMetric.xLabels = ['00:00', '12:00', 'NOW'];

  if (!base.incidentActive && base.kpis.secondaryUsers.value === '86%') {
    next.kpis.secondaryUsers.value = '88%';
    next.kpis.secondaryUsers.onlineText = '44 / 50 beds occupied';
    next.kpis.secondaryUsers.delta = '2.3%';
    next.kpis.secondaryUsers.bars = [62, 66, 68, 70, 74, 77, 80, 82, 84, 85, 87, 88];
  }

  if (base.kpis.queueMetric.value === '19') {
    next.kpis.queueMetric.value = '12';
    next.kpis.queueMetric.subtitle = 'patients in active ER bay';
  }

  if (!base.incidentActive && base.kpis.alertCounter.count === 14) {
    next.kpis.alertCounter.count = 6;
    next.kpis.alertCounter.rateText = '2.7% 24h flag rate';
    next.kpis.alertCounter.deltaText = '↑ 2 in last 4h';
    next.kpis.alertCounter.breakdown = [
      { label: 'SpO2 < 90%', count: 3, color: '#F43F5E' },
      { label: 'Tachycardia', count: 2, color: '#9F1239' },
      { label: 'Hypotension', count: 1, color: '#475569' },
    ];
  }

  if (!base.incidentActive && base.kpis.computeLoad.percentage === 72) {
    next.kpis.computeLoad.percentage = 74;
    next.kpis.computeLoad.segmentsActive = 21;
  }

  if (base.kpis.ticketQueue.count === 11) {
    next.kpis.ticketQueue.count = 5;
    next.kpis.ticketQueue.status = '2 stat priority';
  }

  if (!base.incidentActive && base.kpis.latencyMetric.valueMs === 18) {
    next.kpis.latencyMetric.valueMs = 15;
    next.kpis.latencyMetric.deltaText = '↓ 5m';
    next.kpis.latencyMetric.series = [34, 32, 30, 28, 27, 25, 24, 22, 20, 18, 16, 15];
    next.kpis.latencyMetric.p50 = 'P50 11m';
    next.kpis.latencyMetric.p95 = 'P95 21m';
    next.kpis.latencyMetric.p99 = 'P99 29m';
  }

  next.kpis.healthStrip.value = '99.7%';
  next.kpis.healthStrip.pendingText = '0 leads recalibrating';
  next.kpis.healthStrip.leftLabel = '24 hours ago';
  next.kpis.healthStrip.bars = next.kpis.healthStrip.bars.map(() => 'ok');

  next.kpis.rateMetric.value = '1.5%';
  next.kpis.rateMetric.deltaText = '↓ 0.4%';
  next.kpis.rateMetric.series = [42, 40, 38, 35, 33, 31, 29, 27, 25, 23, 21, 19];

  next.kpis.regionalTraffic.regions = [
    { name: 'Cardiac ICU', pct: 92.4 },
    { name: 'Trauma Wing', pct: 86.0 },
    { name: 'General Med', pct: 70.1 },
  ];

  next.emergency.secondaryMetrics = [
    { label: 'Hospital Census', value: '218' },
    { label: 'Telemetry Uptime', value: '99.7%' },
    { label: '48h Readmission', value: '1.5%' },
  ];

  next.executive.highlights[0] = {
    label: '24h Discharges',
    value: '218',
    trend: '+6.8% (24h)',
    positive: true,
  };

  return next;
}
