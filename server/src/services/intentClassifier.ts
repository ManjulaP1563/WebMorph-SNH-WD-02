import { GoogleGenAI, Type } from '@google/genai';
import {
  DensityLevel,
  DomainId,
  IntentActionSpec,
  IntentMorphRequest,
  IntentMorphResponse,
  TopologyType,
} from '../types/schema.js';

const FINTECH_ALL_WIDGETS = [
  'total-revenue',
  'active-users',
  'settlement-queue',
  'failed-transactions',
  'core-server-cpu',
  'support-tickets',
  'api-latency',
  'webhook-health',
  'refund-rate',
  'regional-traffic',
];

const HEALTHCARE_ALL_WIDGETS = [
  'patient-throughput',
  'icu-occupancy',
  'er-intake-queue',
  'critical-vitals-alerts',
  'ventilator-utilization',
  'stat-lab-orders',
  'lab-turnaround',
  'telemetry-monitors',
  'readmission-rate',
  'ward-distribution',
];

function getTopologyDefaults(
  topology: TopologyType,
  domain: DomainId,
  hiddenPrefs: string[] = []
): Omit<IntentMorphResponse, 'intentName' | 'confidence' | 'reasoning' | 'source'> {
  const allWidgets = domain === 'fintech' ? FINTECH_ALL_WIDGETS : HEALTHCARE_ALL_WIDGETS;
  const isFintech = domain === 'fintech';

  if (topology === 'investigation') {
    const visibleWidgets = isFintech
      ? ['failed-transactions', 'api-latency', 'webhook-health', 'core-server-cpu']
      : ['critical-vitals-alerts', 'lab-turnaround', 'stat-lab-orders', 'telemetry-monitors'];
    const filtered = visibleWidgets.filter((w) => !hiddenPrefs.includes(w));
    const suppressedCount = Math.max(1, allWidgets.length - filtered.length);
    const actions: IntentActionSpec[] = isFintech
      ? [
          {
            id: 'failover-backup',
            label: 'Failover to Backup Processor',
            variant: 'primary',
            stepOrPriorityId: 'step-4',
            description: 'Route new payments to healthy backup gateway',
          },
          {
            id: 'retry-webhooks',
            label: 'Retry 47 Failed Webhooks',
            variant: 'secondary',
            stepOrPriorityId: 'step-4',
            description: 'Idempotent replay of failed webhook deliveries',
          },
        ]
      : [
          {
            id: 'dispatch-rapid-response',
            label: 'Dispatch Rapid Response Team',
            variant: 'primary',
            stepOrPriorityId: 'step-4',
            description: 'Deploy ICU Wing B rapid response clinicians',
          },
          {
            id: 'expedite-stat-labs',
            label: 'Expedite 11 STAT Labs',
            variant: 'secondary',
            stepOrPriorityId: 'step-4',
            description: 'Prioritize pending cardiac & lactate lab panels',
          },
        ];

    return {
      topology: 'investigation',
      density: 'balanced',
      cognitiveLoadReduction: `9 widgets → 4 sequential steps`,
      navItems: ['01 Scope Impact', '02 Root Cause', '03 Correlated Events', '04 Resolution'],
      visibleWidgets: filtered,
      suppressedCount,
      actions,
    };
  }

  if (topology === 'emergency') {
    const visibleWidgets = isFintech
      ? ['api-latency', 'core-server-cpu', 'webhook-health']
      : ['icu-occupancy', 'er-intake-queue', 'critical-vitals-alerts'];
    const suppressedCount = allWidgets.length - visibleWidgets.length;
    const actions: IntentActionSpec[] = isFintech
      ? [
          {
            id: 'enable-rate-limiter',
            label: 'Enable Rate Limiter',
            variant: 'danger',
            stepOrPriorityId: 'prio-latency',
            description: 'Protect upstream gateway services immediately',
          },
          {
            id: 'scale-nodes',
            label: 'Scale +4 Nodes',
            variant: 'secondary',
            stepOrPriorityId: 'prio-cpu',
            description: 'Add compute capacity to relieve cluster load',
          },
          {
            id: 'pause-non-critical-sync',
            label: 'Pause Non-Critical Sync',
            variant: 'secondary',
            stepOrPriorityId: 'prio-webhooks',
            description: 'Shed non-essential webhook queue traffic',
          },
        ]
      : [
          {
            id: 'dispatch-rapid-response',
            label: 'Dispatch Rapid Response',
            variant: 'danger',
            stepOrPriorityId: 'hc-prio-1',
            description: 'Deploy respiratory rapid response to ICU Bed 14',
          },
          {
            id: 'reallocate-icu-beds',
            label: 'Open +6 Overflow Beds',
            variant: 'secondary',
            stepOrPriorityId: 'hc-prio-2',
            description: 'Convert West Wing step-down bays to ICU overflow',
          },
          {
            id: 'expedite-stat-labs',
            label: 'Expedite STAT Lab Queue',
            variant: 'secondary',
            stepOrPriorityId: 'hc-prio-3',
            description: 'Prioritize urgent Troponin-I and ABG lab panels',
          },
        ];

    return {
      topology: 'emergency',
      density: 'high-contrast',
      cognitiveLoadReduction: `9 widgets → 3 critical priorities`,
      navItems: ['01 Critical Priority', '02 Capacity Action', '03 Traffic Shedding'],
      visibleWidgets,
      suppressedCount,
      actions,
    };
  }

  if (topology === 'executive') {
    const visibleWidgets = isFintech
      ? ['total-revenue', 'active-users', 'settlement-queue', 'refund-rate']
      : ['patient-throughput', 'icu-occupancy', 'readmission-rate', 'telemetry-monitors'];
    const filtered = visibleWidgets.filter((w) => !hiddenPrefs.includes(w));
    const suppressedCount = allWidgets.length - filtered.length;

    return {
      topology: 'executive',
      density: 'spacious',
      cognitiveLoadReduction: `9 widgets → 4 executive briefs`,
      navItems: ['Executive Summary', 'Growth & Volume', 'Settlement & Risk'],
      visibleWidgets: filtered,
      suppressedCount,
      actions: [],
    };
  }

  const visibleWidgets = allWidgets.filter((w) => !hiddenPrefs.includes(w));
  return {
    topology: 'overview',
    density: 'compact',
    cognitiveLoadReduction: `${visibleWidgets.length} live telemetry widgets`,
    navItems: ['Operations Overview', 'Telemetry Grid'],
    visibleWidgets,
    suppressedCount: hiddenPrefs.length,
    actions: [],
  };
}

export function deterministicClassifyIntent(req: IntentMorphRequest): IntentMorphResponse {
  const q = (req.query || '').toLowerCase().trim();
  const hidden = req.preferences?.hidden ?? [];

  let topology: TopologyType = 'overview';
  let intentName = 'Operations Overview';
  let confidence = 94;
  let reasoning = 'Broad monitoring view showing balanced operational health across all signals.';

  if (req.urgency === 'critical') {
    topology = 'emergency';
    intentName = 'Critical Emergency Triage';
    confidence = 99;
    reasoning =
      req.domain === 'fintech'
        ? 'Critical urgency selected — stripped secondary charts to surface the top 3 immediate recovery priorities.'
        : 'Critical urgency selected — prioritized ICU SpO2 drop, Trauma Bay capacity, and STAT lab queue.';
  } else if (
    /\b(outage|emergenc|spike|overload|down|503|94%|890ms|code red|diversion|surge|urgent)/.test(
      q
    )
  ) {
    topology = 'emergency';
    intentName = 'Emergency Incident Triage';
    confidence = 97;
    reasoning =
      req.domain === 'fintech'
        ? 'Detected acute outage / latency spike keywords — suppressed non-essential telemetry into 3 high-contrast triage actions.'
        : 'Detected acute ICU surge / diversion keywords — surfaced top 3 critical clinical priorities.';
  } else if (
    /\b(fail|investigat|root cause|trace|error|timeout|debug|webhook|troubleshoot|incident|vital|lab|triage|alert)/.test(
      q
    )
  ) {
    topology = 'investigation';
    intentName = 'Incident Investigation';
    confidence = 98;
    reasoning =
      req.domain === 'fintech'
        ? 'Suppressed 6 revenue widgets and restructured into a 4-stage resolution pipeline.'
        : 'Suppressed general ward metrics and structured active clinical alerts into a 4-stage triage pipeline.';
  } else if (/\bcritical\b/.test(q)) {
    topology = 'emergency';
    intentName = 'Emergency Incident Triage';
    confidence = 96;
    reasoning =
      'Detected critical priority query — switched to high-contrast 3-item emergency triage stack.';
  } else if (
    /\b(exec|board|summar|brief|revenue|settlement|export|report|leadership|ceo|cfo|kpi)/.test(
      q
    )
  ) {
    topology = 'executive';
    intentName = 'Executive Leadership Brief';
    confidence = 96;
    reasoning =
      'Hid low-level server CPU and debug event streams to foreground strategic revenue, throughput, and risk posture.';
  } else if (q.length > 0 && /\b(overview|reset|home|dashboard|monitor)/.test(q)) {
    topology = 'overview';
    intentName = 'Operations Overview';
    confidence = 95;
    reasoning = 'Restored full 3-column bento overview with pinned and active operational widgets.';
  }

  const defaults = getTopologyDefaults(topology, req.domain, hidden);
  return {
    intentName,
    confidence,
    reasoning,
    ...defaults,
    density: req.focusMode ? 'high-contrast' : defaults.density,
    source: 'fallback',
  };
}

export async function classifyIntent(req: IntentMorphRequest): Promise<IntentMorphResponse> {
  // Always honor explicit Critical urgency immediately
  if (req.urgency === 'critical') {
    return deterministicClassifyIntent(req);
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return deterministicClassifyIntent(req);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are the intent classification engine for WebMorph, an adaptive operational interface.
Classify the user's intent into exactly one topology:
- "overview": general monitoring, dashboard reset, broad health check
- "investigation": debugging, tracing errors, failed payments, root cause analysis, latency/lab investigation
- "emergency": urgent server outage, critical spike, overload, code red, immediate triage
- "executive": leadership brief, board report, settlement/revenue export, high-level KPI summary

Context:
- Domain: ${req.domain}
- Query: "${req.query}"
- Urgency: ${req.urgency}
- FocusMode: ${req.focusMode}
- Viewport: ${req.viewport?.width ?? 1440}x${req.viewport?.height ?? 900}

Return concise JSON with topology, intentName, confidence (70-99), reasoning (1 crisp sentence), and density.`;

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Gemini timeout')), 4500)
    );

    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topology: {
                type: Type.STRING,
                enum: ['overview', 'investigation', 'emergency', 'executive'],
              },
              intentName: { type: Type.STRING },
              confidence: { type: Type.NUMBER },
              reasoning: { type: Type.STRING },
              density: {
                type: Type.STRING,
                enum: ['compact', 'balanced', 'spacious', 'high-contrast'],
              },
            },
            required: ['topology', 'intentName', 'confidence', 'reasoning', 'density'],
          },
        },
      }),
      timeoutPromise,
    ]);

    const text = response.text;
    if (!text) {
      return deterministicClassifyIntent(req);
    }

    const parsed = JSON.parse(text) as {
      topology: TopologyType;
      intentName: string;
      confidence: number;
      reasoning: string;
      density: DensityLevel;
    };

    const hidden = req.preferences?.hidden ?? [];
    const defaults = getTopologyDefaults(parsed.topology, req.domain, hidden);

    return {
      intentName: parsed.intentName || 'Adaptive Intent',
      confidence: Math.min(99, Math.max(70, Math.round(parsed.confidence || 95))),
      reasoning: parsed.reasoning || defaults.cognitiveLoadReduction,
      ...defaults,
      density: req.focusMode ? 'high-contrast' : parsed.density || defaults.density,
      source: 'gemini',
    };
  } catch {
    return deterministicClassifyIntent(req);
  }
}
