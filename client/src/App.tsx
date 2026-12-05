import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  executeActionApi,
  fetchPreferences,
  fetchTelemetry,
  morphIntent,
  resetTelemetryApi,
  rollbackActionApi,
  simulateIncidentApi,
  updatePreferences,
} from './api/client';
import {
  ActionReceipt,
  DomainId,
  IntentMorphResponse,
  StoredPreferences,
  TelemetryState,
  TopologyType,
  UrgencyLevel,
  WidgetPreferences,
} from './types/webmorph';
import { Header } from './components/Header';
import { ExplainabilityBanner } from './components/ExplainabilityBanner';
import { BehavioralSuggestionPill } from './components/BehavioralSuggestionPill';
import { CommandPalette } from './components/CommandPalette';
import { XRayInspector } from './components/XRayInspector';
import { DemoTour } from './components/DemoTour';
import { OverviewGrid } from './components/layouts/OverviewGrid';
import { InvestigationPipeline } from './components/layouts/InvestigationPipeline';
import { EmergencyTriage } from './components/layouts/EmergencyTriage';
import { ExecutiveBrief } from './components/layouts/ExecutiveBrief';

const EMPTY_PREFS: WidgetPreferences = { pinned: [], hidden: [] };

const DOMAIN_TOPOLOGY_QUERIES: Record<DomainId, Record<TopologyType, string>> = {
  fintech: {
    overview: '',
    investigation: "Investigate today's failed transactions",
    emergency: 'Urgent Server Outage — Critical Triage',
    executive: 'Executive revenue and settlement summary',
  },
  healthcare: {
    overview: '',
    investigation: 'Investigate critical ICU vitals alerts',
    emergency: 'Critical ICU SpO2 Drop & Trauma Surge',
    executive: 'Executive hospital capacity brief',
  },
};

export function App() {
  const [domain, setDomain] = useState<DomainId>('fintech');
  const [topology, setTopology] = useState<TopologyType>('overview');
  const [urgency, setUrgency] = useState<UrgencyLevel>('elevated');
  const [focusMode, setFocusMode] = useState(false);
  const [xrayMode, setXrayMode] = useState(false);
  const [query, setQuery] = useState('');
  const [isMorphing, setIsMorphing] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const [telemetryByDomain, setTelemetryByDomain] = useState<
    Partial<Record<DomainId, TelemetryState>>
  >({});
  const [receiptsByDomain, setReceiptsByDomain] = useState<Record<DomainId, ActionReceipt[]>>({
    fintech: [],
    healthcare: [],
  });

  const [executingActionId, setExecutingActionId] = useState<string | null>(null);
  const [intentResult, setIntentResult] = useState<IntentMorphResponse | null>(null);
  const [storedPrefs, setStoredPrefs] = useState<StoredPreferences>({
    modes: {},
    updatedAt: '',
  });

  // Guided 60-Second Evaluator Demo Tour state
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [tourPlaying, setTourPlaying] = useState(false);

  // Implicit behavioral intent tracking (3+ clicks on alert widgets)
  const [alertClickCount, setAlertClickCount] = useState(0);
  const [suggestionPill, setSuggestionPill] = useState<{
    visible: boolean;
    message: string;
    ctaLabel: string;
    targetQuery: string;
  }>({
    visible: false,
    message: '',
    ctaLabel: 'Morph Now',
    targetQuery: '',
  });

  const telemetry = telemetryByDomain[domain] ?? null;
  const receipts = receiptsByDomain[domain] ?? [];

  const modeKey = `${domain}:${topology}`;
  const activeModePrefs: WidgetPreferences = useMemo(
    () => storedPrefs.modes[modeKey] ?? EMPTY_PREFS,
    [storedPrefs.modes, modeKey]
  );

  const loadDomainData = useCallback(async (targetDomain: DomainId) => {
    try {
      const [telRes, prefsRes] = await Promise.all([
        fetchTelemetry(targetDomain),
        fetchPreferences(),
      ]);
      setTelemetryByDomain((prev) => ({ ...prev, [targetDomain]: telRes.telemetry }));
      setReceiptsByDomain((prev) => ({ ...prev, [targetDomain]: telRes.receipts }));
      setStoredPrefs(prefsRes);
    } catch (err) {
      console.error('Failed to load WebMorph data:', err);
    }
  }, []);

  useEffect(() => {
    void loadDomainData('fintech');
    void loadDomainData('healthcare');
  }, [loadDomainData]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const runMorph = useCallback(
    async (opts: {
      nextQuery?: string;
      nextDomain?: DomainId;
      nextUrgency?: UrgencyLevel;
      nextFocusMode?: boolean;
    }) => {
      const q = opts.nextQuery ?? query;
      const d = opts.nextDomain ?? domain;
      const u = opts.nextUrgency ?? urgency;
      const f = opts.nextFocusMode ?? focusMode;

      setIsMorphing(true);
      try {
        const res = await morphIntent({
          query: q,
          domain: d,
          urgency: u,
          focusMode: f,
          viewport: { width: window.innerWidth, height: window.innerHeight },
          preferences: storedPrefs.modes[`${d}:${topology}`] ?? EMPTY_PREFS,
        });
        setIntentResult(res);
        setTopology(res.topology);
        setSuggestionPill((prev) => ({ ...prev, visible: false }));
      } catch (err) {
        console.error('Intent morph failed:', err);
      } finally {
        setIsMorphing(false);
      }
    },
    [domain, focusMode, query, storedPrefs.modes, topology, urgency]
  );

  const handleDomainChange = (nextDomain: DomainId) => {
    if (nextDomain === domain) return;
    setDomain(nextDomain);
    setAlertClickCount(0);
    setSuggestionPill((prev) => ({ ...prev, visible: false }));
    void loadDomainData(nextDomain);

    if (topology !== 'overview') {
      const domainQuery = DOMAIN_TOPOLOGY_QUERIES[nextDomain][topology];
      setQuery(domainQuery);
      void runMorph({ nextDomain, nextQuery: domainQuery });
    } else if (query.trim()) {
      setQuery('');
    }
  };

  const handleUrgencyChange = (nextUrgency: UrgencyLevel) => {
    setUrgency(nextUrgency);
    if (nextUrgency === 'critical') {
      const emergencyQuery = DOMAIN_TOPOLOGY_QUERIES[domain].emergency;
      setQuery(emergencyQuery);
      void runMorph({
        nextUrgency: 'critical',
        nextQuery: emergencyQuery,
      });
    } else if (topology === 'emergency') {
      setQuery('');
      setTopology('overview');
      setIntentResult(null);
    }
  };

  const handleToggleFocusMode = () => {
    setFocusMode((prev) => !prev);
  };

  const handleSelectRole = (roleQuery: string, roleUrgency: UrgencyLevel) => {
    setUrgency(roleUrgency);
    setQuery(roleQuery);
    void runMorph({ nextQuery: roleQuery, nextUrgency: roleUrgency });
  };

  const handleResetWorkspace = async () => {
    setUrgency('elevated');
    setFocusMode(false);
    setQuery('');
    setTopology('overview');
    setIntentResult(null);
    setAlertClickCount(0);
    setSuggestionPill((prev) => ({ ...prev, visible: false }));
    try {
      const res = await resetTelemetryApi(domain);
      setTelemetryByDomain((prev) => ({ ...prev, [domain]: res.telemetry }));
      setReceiptsByDomain((prev) => ({ ...prev, [domain]: res.receipts }));
    } catch {
      // keep UI clean even if offline
    }
  };

  const handleForceTopology = (nextTopology: TopologyType) => {
    if (nextTopology === 'overview') {
      setUrgency('elevated');
      setQuery('');
      setTopology('overview');
      setIntentResult(null);
      return;
    }

    const nextQ = DOMAIN_TOPOLOGY_QUERIES[domain][nextTopology];
    const nextUrg: UrgencyLevel = nextTopology === 'emergency' ? 'critical' : 'elevated';
    setQuery(nextQ);
    setUrgency(nextUrg);
    void runMorph({ nextQuery: nextQ, nextUrgency: nextUrg });
  };

  // Pin / Hide persistence
  const persistPrefs = async (next: WidgetPreferences) => {
    setStoredPrefs((prev) => ({
      ...prev,
      modes: { ...prev.modes, [modeKey]: next },
    }));
    try {
      const saved = await updatePreferences(modeKey, next);
      setStoredPrefs(saved);
    } catch (err) {
      console.error('Failed to persist preferences:', err);
    }
  };

  const handleTogglePin = (widgetId: string) => {
    const isPinned = activeModePrefs.pinned.includes(widgetId);
    const pinned = isPinned
      ? activeModePrefs.pinned.filter((id) => id !== widgetId)
      : [...activeModePrefs.pinned, widgetId];
    void persistPrefs({ pinned, hidden: activeModePrefs.hidden });
  };

  const handleToggleHide = (widgetId: string) => {
    const isHidden = activeModePrefs.hidden.includes(widgetId);
    const hidden = isHidden
      ? activeModePrefs.hidden.filter((id) => id !== widgetId)
      : [...activeModePrefs.hidden, widgetId];
    const pinned = activeModePrefs.pinned.filter((id) => id !== widgetId);
    void persistPrefs({ pinned, hidden });
  };

  const handleRestoreAll = () => {
    void persistPrefs({ pinned: activeModePrefs.pinned, hidden: [] });
  };

  const handleAlertWidgetInteract = () => {
    if (topology !== 'overview') return;
    const nextCount = alertClickCount + 1;
    setAlertClickCount(nextCount);
    if (nextCount >= 3) {
      const targetQuery = DOMAIN_TOPOLOGY_QUERIES[domain].investigation;
      setSuggestionPill({
        visible: true,
        message:
          domain === 'fintech'
            ? 'Detected troubleshooting focus — Morph into Investigation Pipeline?'
            : 'Detected clinical alert focus — Morph into ICU Triage Pipeline?',
        ctaLabel: 'Morph Now',
        targetQuery,
      });
    }
  };

  const handleSimulateIncident = async () => {
    try {
      const res = await simulateIncidentApi(domain);
      setTelemetryByDomain((prev) => ({ ...prev, [domain]: res.telemetry }));
      setReceiptsByDomain((prev) => ({ ...prev, [domain]: res.receipts }));
      const targetQuery = DOMAIN_TOPOLOGY_QUERIES[domain].investigation;
      setSuggestionPill({
        visible: true,
        message:
          domain === 'fintech'
            ? 'Live spike detected (890ms / 138 failed payments) — Morph UI to resolve?'
            : 'ICU surge detected (81% SpO2 / 99% trauma bay) — Morph UI to triage?',
        ctaLabel: 'Morph Now',
        targetQuery,
      });
    } catch (err) {
      console.error('Failed to simulate incident:', err);
    }
  };

  const handleExecuteAction = async (actionId: string) => {
    setExecutingActionId(actionId);
    try {
      const res = await executeActionApi(domain, actionId, topology);
      setTelemetryByDomain((prev) => ({ ...prev, [domain]: res.telemetry }));
      setReceiptsByDomain((prev) => ({ ...prev, [domain]: res.receipts }));
    } catch (err) {
      console.error('Action execution failed:', err);
    } finally {
      setExecutingActionId(null);
    }
  };

  const handleRollbackReceipt = async (receiptId: string) => {
    try {
      const res = await rollbackActionApi(domain, receiptId);
      setTelemetryByDomain((prev) => ({ ...prev, [domain]: res.telemetry }));
      setReceiptsByDomain((prev) => ({ ...prev, [domain]: res.receipts }));
    } catch (err) {
      console.error('Rollback failed:', err);
    }
  };

  // Guided 60-Second Evaluator Demo Tour orchestrator
  const applyTourStep = useCallback(
    async (stepIdx: number) => {
      setTourStep(stepIdx);
      setSuggestionPill((prev) => ({ ...prev, visible: false }));

      if (stepIdx === 0) {
        // Step 1: Dense Overview Bento Grid (FinTech)
        setDomain('fintech');
        setFocusMode(false);
        setUrgency('elevated');
        setQuery('');
        setTopology('overview');
        setIntentResult(null);
        try {
          const resetRes = await resetTelemetryApi('fintech');
          setTelemetryByDomain((prev) => ({ ...prev, fintech: resetRes.telemetry }));
          setReceiptsByDomain((prev) => ({ ...prev, fintech: resetRes.receipts }));
        } catch {
          // ignore
        }
      } else if (stepIdx === 1) {
        // Step 2: Simulated Incident + Morph into 4-Step Investigation Pipeline
        setDomain('fintech');
        setFocusMode(false);
        setUrgency('elevated');
        const q = DOMAIN_TOPOLOGY_QUERIES.fintech.investigation;
        setQuery(q);
        try {
          const simRes = await simulateIncidentApi('fintech');
          setTelemetryByDomain((prev) => ({ ...prev, fintech: simRes.telemetry }));
          setReceiptsByDomain((prev) => ({ ...prev, fintech: simRes.receipts }));
        } catch {
          // ignore
        }
        await runMorph({
          nextDomain: 'fintech',
          nextUrgency: 'elevated',
          nextFocusMode: false,
          nextQuery: q,
        });
      } else if (stepIdx === 2) {
        // Step 3: Execute Failover to Backup Processor -> Auditable Receipt & Rollback
        setDomain('fintech');
        setTopology('investigation');
        setExecutingActionId('failover-backup');
        try {
          const res = await executeActionApi('fintech', 'failover-backup', 'investigation');
          setTelemetryByDomain((prev) => ({ ...prev, fintech: res.telemetry }));
          setReceiptsByDomain((prev) => ({ ...prev, fintech: res.receipts }));
        } finally {
          setExecutingActionId(null);
        }
      } else if (stepIdx === 3) {
        // Step 4: Critical Urgency Triage + Domain Switch to Healthcare ICU
        setDomain('healthcare');
        setFocusMode(false);
        setUrgency('critical');
        const q = DOMAIN_TOPOLOGY_QUERIES.healthcare.emergency;
        setQuery(q);
        try {
          const hcRes = await resetTelemetryApi('healthcare');
          setTelemetryByDomain((prev) => ({ ...prev, healthcare: hcRes.telemetry }));
          setReceiptsByDomain((prev) => ({ ...prev, healthcare: hcRes.receipts }));
        } catch {
          // ignore
        }
        await runMorph({
          nextDomain: 'healthcare',
          nextUrgency: 'critical',
          nextFocusMode: false,
          nextQuery: q,
        });
      }
    },
    [runMorph]
  );

  const handleStartTour = () => {
    setTourPlaying(true);
    void applyTourStep(0);
  };

  const handleExitTour = () => {
    setTourPlaying(false);
    setTourStep(null);
  };

  return (
    <div
      className={`min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col ${
        focusMode ? 'focus-mode-active' : ''
      }`}
    >
      <Header
        domain={domain}
        onDomainChange={handleDomainChange}
        query={query}
        onQueryChange={setQuery}
        onSubmitQuery={(q) => void runMorph({ nextQuery: q })}
        onOpenCommandPalette={() => setCommandOpen(true)}
        urgency={urgency}
        onUrgencyChange={handleUrgencyChange}
        onSelectRole={handleSelectRole}
        focusMode={focusMode}
        onToggleFocusMode={handleToggleFocusMode}
        xrayMode={xrayMode}
        onToggleXrayMode={setXrayMode}
        topology={topology}
        incidentActive={Boolean(telemetry?.incidentActive)}
        onSimulateIncident={() => void handleSimulateIncident()}
        onResetWorkspace={() => void handleResetWorkspace()}
        isMorphing={isMorphing}
      />

      <main
        className={`flex-1 w-full mx-auto px-6 py-6 ${
          xrayMode ? 'max-w-[1720px]' : 'max-w-[1440px]'
        }`}
      >
        <div
          className={
            xrayMode ? 'flex flex-col lg:flex-row gap-6 items-start' : 'w-full'
          }
        >
          {/* Left 70% (or 100% when Live UI): Morphing Workspace */}
          <div className={xrayMode ? 'w-full lg:w-[70%] min-w-0' : 'w-full'}>
            <AnimatePresence>
              {intentResult &&
                !focusMode &&
                topology !== 'overview' &&
                topology !== 'emergency' && (
                  <ExplainabilityBanner
                    intentResult={intentResult}
                    onResetOverview={() => void handleForceTopology('overview')}
                  />
                )}
            </AnimatePresence>

            {!telemetry || telemetry.domain !== domain ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-44 rounded-xl bg-[#111827] border border-[#1F2937] animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <LayoutGroup>
                <motion.div layout transition={{ duration: 0.25 }}>
                  {topology === 'overview' && (
                    <OverviewGrid
                      telemetry={telemetry}
                      preferences={activeModePrefs}
                      focusMode={focusMode}
                      onTogglePin={handleTogglePin}
                      onToggleHide={handleToggleHide}
                      onRestoreAll={handleRestoreAll}
                      onAlertWidgetInteract={handleAlertWidgetInteract}
                      onRefresh={() => void loadDomainData(domain)}
                    />
                  )}

                  {topology === 'investigation' && (
                    <InvestigationPipeline
                      telemetry={telemetry}
                      receipts={receipts}
                      focusMode={focusMode}
                      executingActionId={executingActionId}
                      onExecuteAction={(id) => void handleExecuteAction(id)}
                      onRollbackReceipt={(id) => void handleRollbackReceipt(id)}
                    />
                  )}

                  {topology === 'emergency' && (
                    <EmergencyTriage
                      telemetry={telemetry}
                      receipts={receipts}
                      focusMode={focusMode}
                      executingActionId={executingActionId}
                      onExecuteAction={(id) => void handleExecuteAction(id)}
                      onRollbackReceipt={(id) => void handleRollbackReceipt(id)}
                    />
                  )}

                  {topology === 'executive' && (
                    <ExecutiveBrief telemetry={telemetry} focusMode={focusMode} />
                  )}
                </motion.div>
              </LayoutGroup>
            )}
          </div>

          {/* Right 30%: X-Ray Layout Compiler Split-Screen Inspector */}
          <AnimatePresence>
            {xrayMode && (
              <div className="w-full lg:w-[30%] shrink-0">
                <XRayInspector
                  domain={domain}
                  topology={topology}
                  urgency={urgency}
                  focusMode={focusMode}
                  telemetry={telemetry}
                  intentResult={intentResult}
                  preferences={activeModePrefs}
                />
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <BehavioralSuggestionPill
        visible={suggestionPill.visible && !focusMode && tourStep === null}
        message={suggestionPill.message}
        ctaLabel={suggestionPill.ctaLabel}
        onMorphNow={() => {
          setQuery(suggestionPill.targetQuery);
          void runMorph({ nextQuery: suggestionPill.targetQuery });
        }}
        onDismiss={() => setSuggestionPill((prev) => ({ ...prev, visible: false }))}
      />

      <DemoTour
        activeStep={tourStep}
        isPlaying={tourPlaying}
        onStartTour={handleStartTour}
        onSelectStep={(idx) => void applyTourStep(idx)}
        onTogglePlay={() => setTourPlaying((p) => !p)}
        onExitTour={handleExitTour}
      />

      <CommandPalette
        open={commandOpen}
        domain={domain}
        onClose={() => setCommandOpen(false)}
        onSubmitIntent={(q) => {
          setQuery(q);
          void runMorph({ nextQuery: q });
        }}
        onForceTopology={handleForceTopology}
      />
    </div>
  );
}

export default App;
