import {
  ActionReceipt,
  DomainId,
  IntentMorphResponse,
  StoredPreferences,
  TelemetryState,
  TimeframeId,
  TopologyType,
  UrgencyLevel,
  WidgetPreferences,
} from '../types/webmorph';

const API_BASE = ((import.meta as { env?: Record<string, string> }).env?.VITE_API_URL || '').replace(/\/$/, '');

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export function fetchTelemetry(domain: DomainId, timeframe?: TimeframeId) {
  const tfQuery = timeframe ? `&timeframe=${timeframe}` : '';
  return requestJson<{ telemetry: TelemetryState; receipts: ActionReceipt[]; timeframe?: TimeframeId }>(
    `/api/telemetry?domain=${domain}${tfQuery}`
  );
}

export function morphIntent(payload: {
  query: string;
  domain: DomainId;
  urgency: UrgencyLevel;
  focusMode: boolean;
  viewport: { width: number; height: number };
  preferences: WidgetPreferences;
}) {
  return requestJson<IntentMorphResponse>('/api/intent/morph', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchPreferences() {
  return requestJson<StoredPreferences>('/api/preferences');
}

export function updatePreferences(modeKey: string, preferences: WidgetPreferences) {
  return requestJson<StoredPreferences>('/api/preferences', {
    method: 'POST',
    body: JSON.stringify({ modeKey, preferences }),
  });
}

export function executeActionApi(domain: DomainId, actionId: string, topology: TopologyType) {
  return requestJson<{
    telemetry: TelemetryState;
    receipt: ActionReceipt;
    receipts: ActionReceipt[];
  }>('/api/actions/execute', {
    method: 'POST',
    body: JSON.stringify({ domain, actionId, topology }),
  });
}

export function rollbackActionApi(domain: DomainId, receiptId: string) {
  return requestJson<{
    telemetry: TelemetryState;
    receipt: ActionReceipt | null;
    receipts: ActionReceipt[];
  }>('/api/actions/rollback', {
    method: 'POST',
    body: JSON.stringify({ domain, receiptId }),
  });
}

export function simulateIncidentApi(domain: DomainId) {
  return requestJson<{ telemetry: TelemetryState; receipts: ActionReceipt[] }>(
    '/api/telemetry/simulate-incident',
    {
      method: 'POST',
      body: JSON.stringify({ domain }),
    }
  );
}

export function resetTelemetryApi(domain: DomainId) {
  return requestJson<{ telemetry: TelemetryState; receipts: ActionReceipt[] }>(
    '/api/telemetry/reset',
    {
      method: 'POST',
      body: JSON.stringify({ domain }),
    }
  );
}
