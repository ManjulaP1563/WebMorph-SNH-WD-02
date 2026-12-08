import { Router } from 'express';
import {
  ActionExecuteRequest,
  ActionRollbackRequest,
  DomainId,
  IntentMorphRequest,
  TimeframeId,
  WidgetPreferences,
} from '../types/schema.js';
import { classifyIntent } from '../services/intentClassifier.js';
import { readPreferences, saveModePreferences } from '../services/preferencesStore.js';
import {
  executeAction,
  getReceipts,
  getTelemetry,
  resetTelemetry,
  rollbackAction,
  simulateIncident,
} from '../services/actionEngine.js';

export const apiRouter = Router();

function parseDomain(raw: unknown): DomainId {
  return raw === 'healthcare' ? 'healthcare' : 'fintech';
}

function parseTimeframe(raw: unknown): TimeframeId | undefined {
  if (raw === '24h' || raw === '7d' || raw === '30d') return raw;
  return undefined;
}

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'webmorph-server', timestamp: new Date().toISOString() });
});

apiRouter.post('/intent/morph', async (req, res) => {
  try {
    const body = req.body as Partial<IntentMorphRequest>;
    const requestPayload: IntentMorphRequest = {
      query: typeof body.query === 'string' ? body.query : '',
      domain: parseDomain(body.domain),
      urgency:
        body.urgency === 'critical' || body.urgency === 'elevated' || body.urgency === 'all'
          ? body.urgency
          : 'elevated',
      focusMode: Boolean(body.focusMode),
      viewport: body.viewport ?? { width: 1440, height: 900 },
      preferences: body.preferences ?? { pinned: [], hidden: [] },
    };

    const result = await classifyIntent(requestPayload);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Intent classification failed', detail: String(error) });
  }
});

apiRouter.get('/telemetry', (req, res) => {
  const domain = parseDomain(req.query.domain);
  const timeframe = parseTimeframe(req.query.timeframe);
  res.json({
    telemetry: getTelemetry(domain, timeframe),
    receipts: getReceipts(domain),
    timeframe: timeframe ?? (domain === 'fintech' ? '30d' : '7d'),
  });
});

apiRouter.post('/telemetry/simulate-incident', (req, res) => {
  const domain = parseDomain(req.body?.domain);
  const telemetry = simulateIncident(domain);
  res.json({ telemetry, receipts: getReceipts(domain) });
});

apiRouter.post('/telemetry/reset', (req, res) => {
  const domain = parseDomain(req.body?.domain);
  const telemetry = resetTelemetry(domain);
  res.json({ telemetry, receipts: [] });
});

apiRouter.get('/preferences', async (_req, res) => {
  try {
    const prefs = await readPreferences();
    res.json(prefs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to read preferences', detail: String(error) });
  }
});

apiRouter.post('/preferences', async (req, res) => {
  try {
    const body = req.body as { modeKey?: string; preferences?: WidgetPreferences };
    if (!body.modeKey || !body.preferences) {
      res.status(400).json({ error: 'modeKey and preferences are required' });
      return;
    }
    const updated = await saveModePreferences(body.modeKey, {
      pinned: Array.isArray(body.preferences.pinned) ? body.preferences.pinned : [],
      hidden: Array.isArray(body.preferences.hidden) ? body.preferences.hidden : [],
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to save preferences', detail: String(error) });
  }
});

apiRouter.post('/actions/execute', (req, res) => {
  const body = req.body as Partial<ActionExecuteRequest>;
  const domain = parseDomain(body.domain);
  if (!body.actionId) {
    res.status(400).json({ error: 'actionId is required' });
    return;
  }
  const result = executeAction(domain, body.actionId);
  res.json({
    ...result,
    receipts: getReceipts(domain),
  });
});

apiRouter.post('/actions/rollback', (req, res) => {
  const body = req.body as Partial<ActionRollbackRequest>;
  const domain = parseDomain(body.domain);
  if (!body.receiptId) {
    res.status(400).json({ error: 'receiptId is required' });
    return;
  }
  const result = rollbackAction(domain, body.receiptId);
  res.json({
    ...result,
    receipts: getReceipts(domain),
  });
});
