import { createInitialFintechTelemetry } from '../data/fintechTelemetry.js';
import { createInitialHealthcareTelemetry } from '../data/healthcareTelemetry.js';
import { ActionReceipt, DomainId, TelemetryState, TimeframeId } from '../types/schema.js';

const telemetryStore: Record<DomainId, TelemetryState> = {
  fintech: createInitialFintechTelemetry(),
  healthcare: createInitialHealthcareTelemetry(),
};

const rollbackSnapshots = new Map<string, TelemetryState>();
const receiptHistory: Record<DomainId, ActionReceipt[]> = {
  fintech: [],
  healthcare: [],
};

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function nowTimeUtc(): string {
  return new Date().toISOString().slice(11, 19) + ' UTC';
}

export function getTelemetry(domain: DomainId, timeframe?: TimeframeId): TelemetryState {
  const base = telemetryStore[domain];
  if (!timeframe) return base;

  const next = deepClone(base);
  if (domain === 'fintech') {
    if (timeframe === '7d') {
      next.kpis.primaryMetric.value = '$612.4K';
      next.kpis.primaryMetric.delta = '9.4%';
      next.kpis.primaryMetric.deltaSub = '+$52.6K';
      next.kpis.primaryMetric.subtitle = 'vs. previous 7 days';
      next.kpis.primaryMetric.xLabels = ['DAY 1', 'DAY 4', 'TODAY'];
      next.kpis.secondaryUsers.value = '39.6K';
      next.kpis.queueMetric.value = '$118,450';
      next.kpis.queueMetric.subtitle = '15 transfers awaiting settlement';
      if (!base.incidentActive && base.kpis.alertCounter.count === 47) {
        next.kpis.alertCounter.count = 19;
        next.kpis.alertCounter.rateText = '0.31% failure rate';
      }
      if (!base.incidentActive && base.kpis.latencyMetric.valueMs === 142) {
        next.kpis.latencyMetric.valueMs = 134;
      }
    } else if (timeframe === '24h') {
      next.kpis.primaryMetric.value = '$94.8K';
      next.kpis.primaryMetric.delta = '14.6%';
      next.kpis.primaryMetric.deltaSub = '+$12.1K';
      next.kpis.primaryMetric.subtitle = 'vs. previous 24 hours';
      next.kpis.primaryMetric.xLabels = ['00:00', '12:00', 'NOW'];
      next.kpis.secondaryUsers.value = '14.8K';
      next.kpis.queueMetric.value = '$62,180';
      next.kpis.queueMetric.subtitle = '8 transfers awaiting settlement';
      if (!base.incidentActive && base.kpis.alertCounter.count === 47) {
        next.kpis.alertCounter.count = 7;
        next.kpis.alertCounter.rateText = '0.24% failure rate';
      }
      if (!base.incidentActive && base.kpis.latencyMetric.valueMs === 142) {
        next.kpis.latencyMetric.valueMs = 128;
      }
    }
  } else {
    if (timeframe === '30d') {
      next.kpis.primaryMetric.value = '5,840';
      next.kpis.primaryMetric.delta = '11.2%';
      next.kpis.primaryMetric.deltaSub = '+588 discharged';
      next.kpis.primaryMetric.subtitle = 'vs. previous 30 days';
      next.kpis.primaryMetric.xLabels = ['DAY 1', 'DAY 15', 'DAY 30'];
      if (!base.incidentActive && base.kpis.alertCounter.count === 14) {
        next.kpis.alertCounter.count = 42;
      }
    } else if (timeframe === '24h') {
      next.kpis.primaryMetric.value = '218';
      next.kpis.primaryMetric.delta = '6.8%';
      next.kpis.primaryMetric.deltaSub = '+14 discharged';
      next.kpis.primaryMetric.subtitle = 'vs. previous 24 hours';
      next.kpis.primaryMetric.xLabels = ['00:00', '12:00', 'NOW'];
      if (!base.incidentActive && base.kpis.alertCounter.count === 14) {
        next.kpis.alertCounter.count = 6;
      }
    }
  }

  return next;
}

export function getReceipts(domain: DomainId): ActionReceipt[] {
  return receiptHistory[domain];
}

export function resetTelemetry(domain: DomainId): TelemetryState {
  telemetryStore[domain] =
    domain === 'fintech' ? createInitialFintechTelemetry() : createInitialHealthcareTelemetry();
  receiptHistory[domain] = [];
  return telemetryStore[domain];
}

export function simulateIncident(domain: DomainId): TelemetryState {
  const current = deepClone(telemetryStore[domain]);
  current.incidentActive = true;
  current.updatedAt = `Incident spike at ${nowTimeUtc()}`;

  if (domain === 'fintech') {
    current.severityLabel = 'SEV 1 · Live Payment Spike';
    current.kpis.alertCounter.count = 138;
    current.kpis.alertCounter.status = 'Critical surge';
    current.kpis.alertCounter.rateText = '1.14% failure rate';
    current.kpis.alertCounter.deltaText = '↑ 91 in last 5m';
    current.kpis.alertCounter.breakdown = [
      { label: 'Gateway timeout', count: 89, color: '#F43F5E' },
      { label: 'Declined', count: 31, color: '#9F1239' },
      { label: 'Other', count: 18, color: '#475569' },
    ];
    current.kpis.latencyMetric.valueMs = 890;
    current.kpis.latencyMetric.deltaText = '↑ 748ms';
    current.kpis.latencyMetric.deltaPositive = false;
    current.kpis.latencyMetric.p95 = 'P95 1,840ms';
    current.kpis.latencyMetric.p99 = 'P99 3,120ms';
    current.kpis.computeLoad.percentage = 94;
    current.kpis.computeLoad.status = 'CPU Overload';
    current.kpis.computeLoad.segmentsActive = 26;
    current.kpis.healthStrip.value = '93.2%';
    current.kpis.healthStrip.pendingText = '1,240 retries pending';
    current.investigation.totalFailed = 138;
    current.investigation.correlatedEvents.unshift({
      timestamp: nowTimeUtc(),
      message: 'Live incident spike: +91 gateway timeouts detected',
      tag: 'ALERT',
      service: 'processor-primary',
    });
    current.emergency.priorities[0].metricValue = '890ms';
    current.emergency.priorities[1].metricValue = '94%';
    current.emergency.priorities[2].metricValue = '1,240';
  } else {
    current.severityLabel = 'CODE RED · ICU Intake Surge';
    current.kpis.alertCounter.count = 29;
    current.kpis.alertCounter.status = 'Critical surge';
    current.kpis.alertCounter.rateText = '6.8% ICU flag rate';
    current.kpis.alertCounter.deltaText = '↑ 15 in last 10m';
    current.kpis.secondaryUsers.value = '96%';
    current.kpis.secondaryUsers.onlineText = '48 / 50 beds occupied';
    current.kpis.computeLoad.percentage = 91;
    current.kpis.computeLoad.status = 'High utilization';
    current.kpis.computeLoad.segmentsActive = 25;
    current.kpis.latencyMetric.valueMs = 34;
    current.kpis.latencyMetric.deltaText = '↑ 16m';
    current.kpis.latencyMetric.deltaPositive = false;
    current.investigation.totalFailed = 29;
    current.investigation.correlatedEvents.unshift({
      timestamp: nowTimeUtc(),
      message: 'Multiple EMS trauma arrivals pushing Cardiac ICU to 96%',
      tag: 'ALERT',
      service: 'icu-dispatch',
    });
    current.emergency.priorities[0].metricValue = '81%';
    current.emergency.priorities[1].metricValue = '99%';
    current.emergency.priorities[2].metricValue = '26';
  }

  telemetryStore[domain] = current;
  return current;
}

export function executeAction(
  domain: DomainId,
  actionId: string
): { telemetry: TelemetryState; receipt: ActionReceipt } {
  const before = deepClone(telemetryStore[domain]);
  const after = deepClone(before);
  const receiptId = `rcpt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  rollbackSnapshots.set(receiptId, before);

  let actionLabel = actionId;
  let summary = 'Action applied to live environment.';
  let metricsImpact: Array<{ metric: string; before: string; after: string }> = [];

  if (domain === 'fintech') {
    switch (actionId) {
      case 'failover-backup': {
        actionLabel = 'Failover to Backup Processor';
        after.severityLabel = 'SEV 3 · Mitigated (Backup Active)';
        after.incidentActive = false;
        after.kpis.alertCounter.count = 3;
        after.kpis.alertCounter.status = 'Recovering';
        after.kpis.alertCounter.rateText = '0.02% failure rate';
        after.kpis.alertCounter.deltaText = '↓ 44 resolved';
        after.kpis.latencyMetric.valueMs = 118;
        after.kpis.latencyMetric.deltaText = '↓ 24ms';
        after.kpis.latencyMetric.deltaPositive = true;
        after.investigation.totalFailed = 3;
        after.investigation.processorStatus = 'Backup processor active (99.98% healthy)';
        after.investigation.correlatedEvents.push({
          timestamp: nowTimeUtc(),
          message: 'Traffic routed to processor-backup v2.7.9',
          tag: 'RESOLVED',
          service: 'checkout-gw',
        });
        summary = 'Traffic shifted from processor-primary to healthy backup processor with zero dropped checkouts.';
        metricsImpact = [
          { metric: 'Failed Payments', before: String(before.investigation.totalFailed), after: '3' },
          { metric: 'API Latency', before: `${before.kpis.latencyMetric.valueMs}ms`, after: '118ms' },
        ];
        break;
      }
      case 'retry-webhooks': {
        actionLabel = 'Retry 47 Failed Webhooks';
        after.kpis.healthStrip.value = '99.9%';
        after.kpis.healthStrip.pendingText = '0 retries pending';
        after.kpis.healthStrip.bars = after.kpis.healthStrip.bars.map(() => 'ok');
        after.investigation.correlatedEvents.push({
          timestamp: nowTimeUtc(),
          message: 'Idempotent replay completed for failed webhooks',
          tag: 'RESOLVED',
          service: 'webhook-worker',
        });
        summary = 'Idempotently replayed queued webhook events with 100% endpoint acknowledgment.';
        metricsImpact = [
          { metric: 'Webhook Health', before: before.kpis.healthStrip.value, after: '99.9%' },
          { metric: 'Pending Retries', before: before.kpis.healthStrip.pendingText, after: '0 pending' },
        ];
        break;
      }
      case 'enable-rate-limiter': {
        actionLabel = 'Enable Rate Limiter';
        after.kpis.latencyMetric.valueMs = 164;
        after.kpis.latencyMetric.deltaText = '↓ 726ms';
        after.kpis.latencyMetric.deltaPositive = true;
        const prio = after.emergency.priorities.find((p) => p.actionId === actionId);
        if (prio) {
          prio.metricValue = '164ms';
          prio.metricTone = 'white';
          prio.completed = true;
          prio.critical = false;
        }
        summary = 'Adaptive token-bucket rate limiter enforced at edge gateway; upstream p95 stabilized.';
        metricsImpact = [
          { metric: 'Gateway Latency', before: '890ms', after: '164ms' },
        ];
        break;
      }
      case 'scale-nodes': {
        actionLabel = 'Scale +4 Nodes';
        after.kpis.computeLoad.percentage = 54;
        after.kpis.computeLoad.status = 'Scaled (+4 nodes)';
        after.kpis.computeLoad.segmentsActive = 15;
        after.kpis.computeLoad.footerLeft = '40 vCPUs';
        const prio = after.emergency.priorities.find((p) => p.actionId === actionId);
        if (prio) {
          prio.metricValue = '54%';
          prio.metricTone = 'white';
          prio.completed = true;
        }
        summary = 'Provisioned 4 additional compute nodes in us-east-1 production cluster.';
        metricsImpact = [
          { metric: 'Cluster CPU', before: '94%', after: '54%' },
        ];
        break;
      }
      case 'pause-non-critical-sync': {
        actionLabel = 'Pause Non-Critical Sync';
        after.kpis.healthStrip.pendingText = '18 priority pending';
        const prio = after.emergency.priorities.find((p) => p.actionId === actionId);
        if (prio) {
          prio.metricValue = '18';
          prio.completed = true;
        }
        summary = 'Deferred batch analytics & non-critical webhooks to clear immediate delivery queue.';
        metricsImpact = [
          { metric: 'Webhook Queue', before: '1,240 pending', after: '18 priority' },
        ];
        break;
      }
      default:
        summary = `Executed ${actionId} on FinTech workspace.`;
    }
  } else {
    // Healthcare Triage actions
    switch (actionId) {
      case 'dispatch-rapid-response': {
        actionLabel = 'Dispatch Rapid Response Team';
        after.severityLabel = 'TRIAGE 3 · RRT On-Site';
        after.incidentActive = false;
        after.kpis.alertCounter.count = 3;
        after.kpis.alertCounter.status = 'Stabilizing';
        after.investigation.totalFailed = 3;
        after.investigation.processorStatus = 'RRT Team Alpha active in Cardiac ICU Wing B';
        after.investigation.correlatedEvents.push({
          timestamp: nowTimeUtc(),
          message: 'Rapid Response Team Alpha arrived at Cardiac ICU Wing B',
          tag: 'RESOLVED',
          service: 'icu-ops',
        });
        const prio = after.emergency.priorities.find((p) => p.actionId === actionId);
        if (prio) {
          prio.metricValue = '96%';
          prio.metricTone = 'white';
          prio.completed = true;
          prio.critical = false;
        }
        summary = 'Dispatched Rapid Response Team Alpha and Respiratory Therapy to Wing B.';
        metricsImpact = [
          { metric: 'Active Vitals Alerts', before: String(before.investigation.totalFailed), after: '3' },
          { metric: 'Wing B SpO2', before: '84%', after: '96%' },
        ];
        break;
      }
      case 'expedite-stat-labs': {
        actionLabel = 'Expedite STAT Lab Queue';
        after.kpis.ticketQueue.count = 2;
        after.kpis.ticketQueue.status = 'STAT cleared';
        after.kpis.latencyMetric.valueMs = 11;
        const prio = after.emergency.priorities.find((p) => p.actionId === actionId);
        if (prio) {
          prio.metricValue = '2';
          prio.completed = true;
        }
        summary = 'Prioritized STAT Troponin-I & ABG panels to top of pathology analyzer queue.';
        metricsImpact = [
          { metric: 'Pending STAT Labs', before: String(before.kpis.ticketQueue.count), after: '2' },
          { metric: 'Turnaround', before: `${before.kpis.latencyMetric.valueMs}m`, after: '11m' },
        ];
        break;
      }
      case 'activate-diversion': {
        actionLabel = 'Activate EMS Diversion';
        const prio = after.emergency.priorities.find((p) => p.actionId === actionId);
        if (prio) {
          prio.metricValue = '82%';
          prio.metricTone = 'white';
          prio.completed = true;
          prio.critical = false;
        }
        after.kpis.secondaryUsers.value = '82%';
        summary = 'Regional EMS notified to divert non-walk-in cardiac transfers for 90 minutes.';
        metricsImpact = [{ metric: 'Projected ICU Load', before: '96%', after: '82%' }];
        break;
      }
      case 'reallocate-icu-beds': {
        actionLabel = 'Open +6 Overflow Beds';
        const prio = after.emergency.priorities.find((p) => p.actionId === actionId);
        if (prio) {
          prio.metricValue = '6';
          prio.metricTone = 'white';
          prio.completed = true;
        }
        after.kpis.queueMetric.value = '6';
        summary = 'Converted 6 West Wing step-down beds into telemetry-monitored ICU overflow.';
        metricsImpact = [{ metric: 'ER Patients Waiting', before: '19', after: '6' }];
        break;
      }
      case 'pause-elective-intake': {
        actionLabel = 'Pause Elective Intake';
        const prio = after.emergency.priorities.find((p) => p.actionId === actionId);
        if (prio) {
          prio.metricValue = '0';
          prio.completed = true;
        }
        summary = 'Deferred 12 non-urgent surgical admissions until ICU occupancy drops below 80%.';
        metricsImpact = [{ metric: 'Scheduled Elective Queue', before: '12', after: '0 (deferred)' }];
        break;
      }
      default:
        summary = `Executed ${actionId} on Healthcare triage workspace.`;
    }
  }

  after.updatedAt = `Updated ${nowTimeUtc()}`;
  telemetryStore[domain] = after;

  const receipt: ActionReceipt = {
    receiptId,
    actionId,
    actionLabel,
    domain,
    executedAt: nowTimeUtc(),
    status: 'executed',
    summary,
    metricsImpact,
    rollbackAvailable: true,
  };

  receiptHistory[domain].unshift(receipt);
  return { telemetry: after, receipt };
}

export function rollbackAction(
  domain: DomainId,
  receiptId: string
): { telemetry: TelemetryState; receipt: ActionReceipt | null } {
  const snapshot = rollbackSnapshots.get(receiptId);
  if (!snapshot) {
    return { telemetry: telemetryStore[domain], receipt: null };
  }

  telemetryStore[domain] = deepClone(snapshot);
  telemetryStore[domain].updatedAt = `Rolled back at ${nowTimeUtc()}`;
  rollbackSnapshots.delete(receiptId);

  const existing = receiptHistory[domain].find((r) => r.receiptId === receiptId) ?? null;
  if (existing) {
    existing.status = 'rolled_back';
    existing.rollbackAvailable = false;
  }

  return { telemetry: telemetryStore[domain], receipt: existing };
}
