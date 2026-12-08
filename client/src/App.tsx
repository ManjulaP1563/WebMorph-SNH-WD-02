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
import { SEED_TELEMETRY } from './data/seedTelemetry';
import { projectTelemetryForTimeframe } from './data/timeframeScaler';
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
} from './types/webmorph';
import { Header } from './components/Header';
import { ExplainabilityBanner } from './components/ExplainabilityBanner';
import { BehavioralSuggestionPill } from './components/BehavioralSuggestionPill';
import { CommandPalette } from './components/CommandPalette';
import { XRayInspector } from './components/XRayInspector';
import { DemoTour } from './components/DemoTour';
import { CompareView } from './components/CompareView';
import { EngineBenchmarksView } from './components/EngineBenchmarksView';
import {
  PendingRemediationAction,
  PolicySafetyModal,
} from './components/PolicySafetyModal';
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

function buildOptimisticMorphFallback(
  q: string,
  d: DomainId,
  u: UrgencyLevel,
  f: boolean
): IntentMorphResponse {
  const lower = q.toLowerCase();
  let topology: TopologyType = 'overview';
  let intentName = 'Operations Overview';
  let reasoning = 'Optimistic local intent routing active while backend wakes up.';
  let cognitiveLoadReduction = '10 live telemetry widgets';

  if (u === 'critical' || /\b(outage|emergenc|spike|overload|surge|urgent)/.test(lower)) {
    topology = 'emergency';
    intentName = 'Critical Emergency Triage';
    reasoning = 'Surfaced top 3 critical recovery priorities in high-contrast triage stack.';
    cognitiveLoadReduction = '9 widgets → 3 critical priorities';
  } else if (
    /\b(fail|investigat|root cause|trace|error|timeout|debug|webhook|vital|lab|triage|alert)/.test(
      lower
    )
  ) {
    topology = 'investigation';
    intentName = 'Incident Investigation';
    reasoning = 'Restructured workspace into a 4-stage sequential resolution pipeline.';
    cognitiveLoadReduction = '9 widgets → 4 sequential steps';
  } else if (/\b(exec|board|summar|brief|revenue|settlement|export|report)/.test(lower)) {
    topology = 'executive';
    intentName = 'Executive Leadership Brief';
    reasoning = 'Highlighted strategic KPIs and hid low-level diagnostic logs.';
    cognitiveLoadReduction = '9 widgets → 4 executive briefs';
  }

  return {
    intentName,
    confidence: 96,
    reasoning,
    cognitiveLoadReduction,
    topology,
    density: f ? 'high-contrast' : topology === 'executive' ? 'spacious' : 'balanced',
    navItems: [],
    visibleWidgets: [],
    suppressedCount: topology === 'overview' ? 0 : d === 'fintech' ? 6 : 6,
    actions: [],
    source: 'fallback',
  };
}

export function App() {
  const [domain, setDomain] = useState<DomainId>('fintech');
  const [timeframe, setTimeframe] = useState<TimeframeId>('30d');
  const [topology, setTopology] = useState<TopologyType>('overview');
  const [urgency, setUrgency] = useState<UrgencyLevel>('elevated');
  const [focusMode, setFocusMode] = useState(false);
  const [xrayMode, setXrayMode] = useState(false);
  const [workspaceView, setWorkspaceView] = useState<'workspace' | 'benchmarks'>('workspace');
  const [compareMode, setCompareMode] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'waking' | 'live' | 'offline'>('waking');
  const [activeRoleLabel, setActiveRoleLabel] = useState('On-Call SRE');

  const [query, setQuery] = useState('');
  const [isMorphing, setIsMorphing] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  // Instant 0ms optimistic seed telemetry for both domains
  const [telemetryByDomain, setTelemetryByDomain] = useState<Record<DomainId, TelemetryState>>(
    () => ({
      fintech: SEED_TELEMETRY.fintech,
      healthcare: SEED_TELEMETRY.healthcare,
    })
  );
  const [receiptsByDomain, setReceiptsByDomain] = useState<Record<DomainId, ActionReceipt[]>>({
    fintech: [],
    healthcare: [],
  });

  const [executingActionId, setExecutingActionId] = useState<string | null>(null);
  const [pendingPolicyAction, setPendingPolicyAction] =
    useState<PendingRemediationAction | null>(null);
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

  const rawTelemetry = telemetryByDomain[domain];
  const telemetry = useMemo(
    () => projectTelemetryForTimeframe(rawTelemetry, timeframe),
    [rawTelemetry, timeframe]
  );
  const receipts = receiptsByDomain[domain] ?? [];

  const modeKey = `${domain}:${topology}`;
  const activeModePrefs: WidgetPreferences = useMemo(
    () => storedPrefs.modes[modeKey] ?? EMPTY_PREFS,
    [storedPrefs.modes, modeKey]
  );

  const loadDomainData = useCallback(async (targetDomain: DomainId, syncTimeframe?: TimeframeId) => {
    try {
      const [baseRes, prefsRes] = await Promise.all([
        fetchTelemetry(targetDomain),
        fetchPreferences(),
      ]);
      // Also notify /api/telemetry with the active timeframe when switched
      if (syncTimeframe) {
        void fetchTelemetry(targetDomain, syncTimeframe).catch(() => undefined);
      }
      if (baseRes?.telemetry?.kpis?.primaryMetric?.xLabels && baseRes?.telemetry?.kpis?.queueMetric?.columns) {
        setTelemetryByDomain((prev) => ({ ...prev, [targetDomain]: baseRes.telemetry }));
      }
      if (Array.isArray(baseRes?.receipts)) {
        setReceiptsByDomain((prev) => ({ ...prev, [targetDomain]: baseRes.receipts }));
      }
      if (prefsRes && typeof prefsRes === 'object' && prefsRes.modes) {
        setStoredPrefs(prefsRes);
      }
      setBackendStatus('live');
    } catch (err) {
      console.warn('Backend still waking or unavailable, using optimistic seed:', err);
      setBackendStatus((prev) => (prev === 'live' ? 'offline' : 'offline'));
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
        setBackendStatus('live');
        setSuggestionPill((prev) => ({ ...prev, visible: false }));
      } catch {
        const fallback = buildOptimisticMorphFallback(q, d, u, f);
        setIntentResult(fallback);
        setTopology(fallback.topology);
        setSuggestionPill((prev) => ({ ...prev, visible: false }));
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
    if (workspaceView !== 'workspace') setWorkspaceView('workspace');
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
    if (workspaceView !== 'workspace') setWorkspaceView('workspace');
    setUrgency(roleUrgency);
    setQuery(roleQuery);
    void runMorph({ nextQuery: roleQuery, nextUrgency: roleUrgency });
  };

  const handleResetWorkspace = async () => {
    setWorkspaceView('workspace');
    setCompareMode(false);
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
      setBackendStatus('live');
    } catch {
      setTelemetryByDomain((prev) => ({ ...prev, [domain]: SEED_TELEMETRY[domain] }));
      setReceiptsByDomain((prev) => ({ ...prev, [domain]: [] }));
    }
  };

  const handleForceTopology = (nextTopology: TopologyType) => {
    if (workspaceView !== 'workspace') setWorkspaceView('workspace');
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
  const persistPrefs = useCallback(
    async (next: WidgetPreferences) => {
      setStoredPrefs((prev) => ({
        ...prev,
        modes: { ...prev.modes, [modeKey]: next },
      }));
      try {
        const saved = await updatePreferences(modeKey, next);
        setStoredPrefs(saved);
        setBackendStatus('live');
      } catch (err) {
        console.warn('Preference persistence queued locally:', err);
      }
    },
    [modeKey]
  );

  const handleTimeframeChange = useCallback(
    (nextTf: TimeframeId) => {
      setTimeframe(nextTf);
      void loadDomainData(domain, nextTf);
    },
    [domain, loadDomainData]
  );

  const handleTogglePin = useCallback(
    (widgetId: string) => {
      const isPinned = activeModePrefs.pinned.includes(widgetId);
      const pinned = isPinned
        ? activeModePrefs.pinned.filter((id) => id !== widgetId)
        : [...activeModePrefs.pinned, widgetId];
      void persistPrefs({ pinned, hidden: activeModePrefs.hidden });
    },
    [activeModePrefs, persistPrefs]
  );

  const handleToggleHide = useCallback(
    (widgetId: string) => {
      const isHidden = activeModePrefs.hidden.includes(widgetId);
      const hidden = isHidden
        ? activeModePrefs.hidden.filter((id) => id !== widgetId)
        : [...activeModePrefs.hidden, widgetId];
      const pinned = activeModePrefs.pinned.filter((id) => id !== widgetId);
      void persistPrefs({ pinned, hidden });
    },
    [activeModePrefs, persistPrefs]
  );

  const handleRestoreAll = useCallback(() => {
    void persistPrefs({ pinned: activeModePrefs.pinned, hidden: [] });
  }, [activeModePrefs.pinned, persistPrefs]);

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
      setBackendStatus('live');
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
      setBackendStatus('live');
    } catch (err) {
      console.error('Action execution failed:', err);
    } finally {
      setExecutingActionId(null);
      setPendingPolicyAction(null);
    }
  };

  // Opens the Policy & Safety Check modal before executing card remediation actions
  const requestActionWithPolicy = (actionId: string) => {
    const emergencyMatch = telemetry.emergency.priorities.find((p) => p.actionId === actionId);
    let actionLabel = emergencyMatch?.actionLabel ?? actionId;
    let critical = emergencyMatch?.critical ?? false;

    if (actionId === telemetry.investigation.primaryActionId) {
      actionLabel = telemetry.investigation.primaryActionLabel;
    } else if (actionId === telemetry.investigation.secondaryActionId) {
      actionLabel = telemetry.investigation.secondaryActionLabel;
    }

    setPendingPolicyAction({ actionId, actionLabel, critical });
  };

  const handleRollbackReceipt = async (receiptId: string) => {
    try {
      const res = await rollbackActionApi(domain, receiptId);
      setTelemetryByDomain((prev) => ({ ...prev, [domain]: res.telemetry }));
      setReceiptsByDomain((prev) => ({ ...prev, [domain]: res.receipts }));
      setBackendStatus('live');
    } catch (err) {
      console.error('Rollback failed:', err);
    }
  };

  // Guided 60-Second Evaluator Demo Tour orchestrator
  const applyTourStep = useCallback(
    async (stepIdx: number) => {
      setTourStep(stepIdx);
      setWorkspaceView('workspace');
      setCompareMode(false);
      setSuggestionPill((prev) => ({ ...prev, visible: false }));

      if (stepIdx === 0) {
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
          // keep seed
        }
      } else if (stepIdx === 1) {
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
          // keep seed
        }
        await runMorph({
          nextDomain: 'fintech',
          nextUrgency: 'elevated',
          nextFocusMode: false,
          nextQuery: q,
        });
      } else if (stepIdx === 2) {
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
          // keep seed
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
        onSubmitQuery={(q) => {
          if (workspaceView !== 'workspace') setWorkspaceView('workspace');
          void runMorph({ nextQuery: q });
        }}
        onOpenCommandPalette={() => setCommandOpen(true)}
        urgency={urgency}
        onUrgencyChange={handleUrgencyChange}
        onSelectRole={handleSelectRole}
        focusMode={focusMode}
        onToggleFocusMode={handleToggleFocusMode}
        xrayMode={xrayMode}
        onToggleXrayMode={setXrayMode}
        workspaceView={workspaceView}
        onChangeWorkspaceView={setWorkspaceView}
        compareMode={compareMode}
        onToggleCompareMode={() => setCompareMode((prev) => !prev)}
        backendStatus={backendStatus}
        onActiveRoleLabelChange={setActiveRoleLabel}
        topology={topology}
        incidentActive={Boolean(telemetry?.incidentActive)}
        onSimulateIncident={() => void handleSimulateIncident()}
        onResetWorkspace={() => void handleResetWorkspace()}
        isMorphing={isMorphing}
      />

      <main
        className={`flex-1 w-full mx-auto px-6 py-6 ${
          xrayMode && workspaceView === 'workspace' ? 'max-w-[1720px]' : 'max-w-[1440px]'
        }`}
      >
        {workspaceView === 'benchmarks' ? (
          <EngineBenchmarksView
            domain={domain}
            topology={topology}
            urgency={urgency}
            focusMode={focusMode}
            activeRoleLabel={activeRoleLabel}
            intentResult={intentResult}
            backendStatus={backendStatus}
            onReturnToWorkspace={() => setWorkspaceView('workspace')}
          />
        ) : (
          <div
            className={xrayMode ? 'flex flex-col lg:flex-row gap-6 items-start' : 'w-full'}
          >
            {/* Left 70% (or 100% when Live UI): Morphing Workspace or Compare View */}
            <div className={xrayMode ? 'w-full lg:w-[70%] min-w-0' : 'w-full'}>
              <AnimatePresence>
                {intentResult &&
                  !compareMode &&
                  !focusMode &&
                  topology !== 'overview' &&
                  topology !== 'emergency' && (
                    <ExplainabilityBanner
                      intentResult={intentResult}
                      onResetOverview={() => void handleForceTopology('overview')}
                    />
                  )}
              </AnimatePresence>

              {compareMode ? (
                <CompareView
                  telemetry={telemetry}
                  topology={topology}
                  preferences={activeModePrefs}
                  executedCount={receipts.filter((r) => r.status === 'executed').length}
                  onQuickMorph={(target) => void handleForceTopology(target)}
                  onExitCompare={() => setCompareMode(false)}
                />
              ) : (
                <LayoutGroup>
                  <motion.div layout transition={{ duration: 0.25 }}>
                    {topology === 'overview' && (
                      <OverviewGrid
                        telemetry={telemetry}
                        preferences={activeModePrefs}
                        timeframe={timeframe}
                        onTimeframeChange={handleTimeframeChange}
                        focusMode={focusMode}
                        onTogglePin={handleTogglePin}
                        onToggleHide={handleToggleHide}
                        onRestoreAll={handleRestoreAll}
                        onAlertWidgetInteract={handleAlertWidgetInteract}
                        onRefresh={() => void loadDomainData(domain, timeframe)}
                      />
                    )}

                    {topology === 'investigation' && (
                      <InvestigationPipeline
                        telemetry={telemetry}
                        receipts={receipts}
                        focusMode={focusMode}
                        executingActionId={executingActionId}
                        onExecuteAction={requestActionWithPolicy}
                        onRollbackReceipt={(id) => void handleRollbackReceipt(id)}
                      />
                    )}

                    {topology === 'emergency' && (
                      <EmergencyTriage
                        telemetry={telemetry}
                        receipts={receipts}
                        focusMode={focusMode}
                        executingActionId={executingActionId}
                        onExecuteAction={requestActionWithPolicy}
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
        )}
      </main>

      <PolicySafetyModal
        pendingAction={pendingPolicyAction}
        domain={domain}
        activeRoleLabel={activeRoleLabel}
        isExecuting={executingActionId !== null}
        onConfirm={() => {
          if (pendingPolicyAction) {
            void handleExecuteAction(pendingPolicyAction.actionId);
          }
        }}
        onCancel={() => setPendingPolicyAction(null)}
      />

      <BehavioralSuggestionPill
        visible={
          suggestionPill.visible &&
          !focusMode &&
          tourStep === null &&
          workspaceView === 'workspace'
        }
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
          setWorkspaceView('workspace');
          setQuery(q);
          void runMorph({ nextQuery: q });
        }}
        onForceTopology={handleForceTopology}
      />
    </div>
  );
}

export default App;
