export type DomainId = 'fintech' | 'healthcare';
export type TopologyType = 'overview' | 'investigation' | 'emergency' | 'executive';
export type UrgencyLevel = 'all' | 'elevated' | 'critical';
export type DensityLevel = 'compact' | 'balanced' | 'spacious' | 'high-contrast';
export type TimeframeId = '24h' | '7d' | '30d';

export interface WidgetPreferences {
  pinned: string[];
  hidden: string[];
}

export interface StoredPreferences {
  modes: Record<string, WidgetPreferences>;
  updatedAt: string;
}

export interface IntentMorphRequest {
  query: string;
  domain: DomainId;
  urgency: UrgencyLevel;
  focusMode: boolean;
  viewport?: { width: number; height: number };
  preferences?: WidgetPreferences;
}

export interface IntentActionSpec {
  id: string;
  label: string;
  variant: 'primary' | 'danger' | 'secondary';
  stepOrPriorityId: string;
  description: string;
}

export interface IntentMorphResponse {
  intentName: string;
  confidence: number;
  reasoning: string;
  cognitiveLoadReduction: string;
  topology: TopologyType;
  density: DensityLevel;
  navItems: string[];
  visibleWidgets: string[];
  suppressedCount: number;
  actions: IntentActionSpec[];
  source: 'gemini' | 'fallback';
}

export interface FailedTransactionRow {
  id: string;
  errorCode: string;
  amount: string;
  timestamp: string;
  processor: string;
}

export interface RootCauseItem {
  label: string;
  percentage: number;
  count: number;
  color: 'indigo' | 'slate';
}

export interface CorrelatedEventRow {
  timestamp: string;
  message: string;
  tag: 'DEPLOY' | 'WARN' | 'ERROR' | 'ALERT' | 'RESOLVED';
  service: string;
}

export interface EmergencyPriorityItem {
  id: string;
  rank: string;
  title: string;
  critical: boolean;
  metricValue: string;
  metricUnit: string;
  metricTone: 'rose' | 'amber' | 'white';
  description: string;
  actionId: string;
  actionLabel: string;
  completed?: boolean;
}

export interface TelemetryState {
  domain: DomainId;
  updatedAt: string;
  incidentActive: boolean;
  incidentId: string;
  severityLabel: string;
  kpis: {
    primaryMetric: {
      id: string;
      title: string;
      value: string;
      delta: string;
      deltaSub: string;
      subtitle: string;
      series: number[];
      xLabels: [string, string, string];
    };
    secondaryUsers: {
      id: string;
      title: string;
      value: string;
      onlineText: string;
      geoText: string;
      delta: string;
      bars: number[];
    };
    queueMetric: {
      id: string;
      title: string;
      value: string;
      subtitle: string;
      status: string;
      columns: [string, string, string];
      rows: Array<{ col1: string; col2: string; col3: string; status?: 'normal' | 'hold' }>;
    };
    alertCounter: {
      id: string;
      title: string;
      count: number;
      unit: string;
      status: string;
      rateText: string;
      deltaText: string;
      breakdown: Array<{ label: string; count: number; color: string }>;
    };
    computeLoad: {
      id: string;
      title: string;
      percentage: number;
      subtitle: string;
      status: string;
      segmentsActive: number;
      footerLeft: string;
      footerMid: string;
      footerRight: string;
    };
    ticketQueue: {
      id: string;
      title: string;
      count: number;
      unit: string;
      status: string;
      items: Array<{ id: string; text: string; age: string; priority: 'high' | 'med' | 'low' }>;
    };
    latencyMetric: {
      id: string;
      title: string;
      valueMs: number;
      unit: string;
      deltaText: string;
      deltaPositive: boolean;
      series: number[];
      p50: string;
      p95: string;
      p99: string;
    };
    healthStrip: {
      id: string;
      title: string;
      value: string;
      unit: string;
      pendingText: string;
      leftLabel: string;
      bars: Array<'ok' | 'warn' | 'err'>;
    };
    rateMetric: {
      id: string;
      title: string;
      value: string;
      deltaText: string;
      targetText: string;
      series: number[];
    };
    regionalTraffic: {
      id: string;
      title: string;
      rightLabel: string;
      regions: Array<{ name: string; pct: number }>;
    };
  };
  investigation: {
    stepLabels: [string, string, string, string];
    stepSubtitles: [string, string, string, string];
    panelTitles: [string, string, string, string];
    failedRows: FailedTransactionRow[];
    totalFailed: number;
    failedUnitLabel: string;
    rowColumns: [string, string];
    rootCauses: RootCauseItem[];
    likelyCause: string;
    correlatedEvents: CorrelatedEventRow[];
    eventWindow: string;
    eventSummary: string;
    processorStatus: string;
    recoveryHeadline: string;
    recoveryDescription: string;
    primaryActionId: string;
    primaryActionLabel: string;
    secondaryActionId: string;
    secondaryActionLabel: string;
  };
  emergency: {
    priorities: EmergencyPriorityItem[];
    secondaryMetrics: Array<{ label: string; value: string }>;
  };
  executive: {
    headline: string;
    summaryParagraph: string;
    highlights: Array<{ label: string; value: string; trend: string; positive: boolean }>;
    recommendations: string[];
  };
}

export interface ActionExecuteRequest {
  domain: DomainId;
  actionId: string;
  topology: TopologyType;
}

export interface ActionRollbackRequest {
  domain: DomainId;
  receiptId: string;
}

export interface ActionReceipt {
  receiptId: string;
  actionId: string;
  actionLabel: string;
  domain: DomainId;
  executedAt: string;
  status: 'executed' | 'rolled_back';
  summary: string;
  metricsImpact: Array<{ metric: string; before: string; after: string }>;
  rollbackAvailable: boolean;
}
