import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  ChevronDown,
  Code2,
  Columns2,
  Cpu,
  Eye,
  Flame,
  LayoutGrid,
  Mic,
  MicOff,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { DomainId, TopologyType, UrgencyLevel } from '../types/webmorph';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface HeaderProps {
  domain: DomainId;
  onDomainChange: (domain: DomainId) => void;
  query: string;
  onQueryChange: (q: string) => void;
  onSubmitQuery: (q: string) => void;
  onOpenCommandPalette: () => void;
  urgency: UrgencyLevel;
  onUrgencyChange: (u: UrgencyLevel) => void;
  onSelectRole: (roleQuery: string, roleUrgency: UrgencyLevel) => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  xrayMode: boolean;
  onToggleXrayMode: (xray: boolean) => void;
  workspaceView: 'workspace' | 'benchmarks';
  onChangeWorkspaceView: (view: 'workspace' | 'benchmarks') => void;
  compareMode: boolean;
  onToggleCompareMode: () => void;
  backendStatus: 'waking' | 'live' | 'offline';
  onActiveRoleLabelChange?: (label: string) => void;
  topology: TopologyType;
  incidentActive: boolean;
  onSimulateIncident: () => void;
  onResetWorkspace: () => void;
  isMorphing: boolean;
}

const QUICK_INTENTS: Record<DomainId, Array<{ label: string; query: string }>> = {
  fintech: [
    { label: 'Review failed payments', query: "Investigate today's failed transactions" },
    { label: 'Trace an API request', query: 'Trace API latency and gateway timeout' },
    { label: 'Export settlement report', query: 'Executive revenue and settlement summary' },
  ],
  healthcare: [
    { label: 'Review critical vitals', query: 'Investigate critical ICU vitals alerts' },
    { label: 'Trace STAT lab delays', query: 'Trace STAT lab turnaround root cause' },
    { label: 'Export ICU capacity brief', query: 'Executive hospital capacity brief' },
  ],
};

interface RoleOption {
  id: string;
  label: string;
  hint: string;
  query: string;
  urgency: UrgencyLevel;
  topology: TopologyType;
}

const ROLE_OPTIONS: Record<DomainId, RoleOption[]> = {
  fintech: [
    {
      id: 'on-call-sre',
      label: 'On-Call SRE',
      hint: 'Overview / Investigation',
      query: "Investigate today's failed transactions",
      urgency: 'elevated',
      topology: 'investigation',
    },
    {
      id: 'incident-commander',
      label: 'Incident Commander',
      hint: 'Critical Triage',
      query: 'Urgent Server Outage — Critical Triage',
      urgency: 'critical',
      topology: 'emergency',
    },
    {
      id: 'vp-executive',
      label: 'VP Executive',
      hint: 'Executive Brief',
      query: 'Executive revenue and settlement summary',
      urgency: 'all',
      topology: 'executive',
    },
  ],
  healthcare: [
    {
      id: 'charge-nurse',
      label: 'Charge Nurse',
      hint: 'ICU Overview',
      query: 'Show ICU & ward operations overview',
      urgency: 'elevated',
      topology: 'overview',
    },
    {
      id: 'rapid-response-lead',
      label: 'Rapid Response Lead',
      hint: 'Critical Triage',
      query: 'Critical ICU SpO2 Drop & Trauma Surge',
      urgency: 'critical',
      topology: 'emergency',
    },
    {
      id: 'medical-director',
      label: 'Medical Director',
      hint: 'Hospital Executive Brief',
      query: 'Executive hospital capacity brief',
      urgency: 'all',
      topology: 'executive',
    },
  ],
};

export const Header: React.FC<HeaderProps> = ({
  domain,
  onDomainChange,
  query,
  onQueryChange,
  onSubmitQuery,
  onOpenCommandPalette,
  urgency,
  onUrgencyChange,
  onSelectRole,
  focusMode,
  onToggleFocusMode,
  xrayMode,
  onToggleXrayMode,
  workspaceView,
  onChangeWorkspaceView,
  compareMode,
  onToggleCompareMode,
  backendStatus,
  onActiveRoleLabelChange,
  topology,
  incidentActive,
  onSimulateIncident,
  onResetWorkspace,
  isMorphing,
}) => {
  const isEmergency = topology === 'emergency';

  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const roleMenuRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onQueryChangeRef = useRef(onQueryChange);
  const onSubmitQueryRef = useRef(onSubmitQuery);

  onQueryChangeRef.current = onQueryChange;
  onSubmitQueryRef.current = onSubmitQuery;

  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {};
  const SpeechCtor = (win.SpeechRecognition ?? win.webkitSpeechRecognition) as
    | SpeechRecognitionCtor
    | undefined;
  const speechSupported = Boolean(SpeechCtor);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    setSelectedRoleId(null);
    setRoleMenuOpen(false);
  }, [domain]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const domainRoles = ROLE_OPTIONS[domain];
  const activeRole =
    domainRoles.find((r) => r.id === selectedRoleId) ??
    domainRoles.find((r) => r.topology === topology) ??
    domainRoles[0];

  useEffect(() => {
    onActiveRoleLabelChange?.(activeRole.label);
  }, [activeRole.label, onActiveRoleLabelChange]);

  const handleToggleVoice = () => {
    if (!SpeechCtor) {
      setVoiceNotice('Voice input requires Chrome/Edge SpeechRecognition — type or press Cmd+K');
      setTimeout(() => setVoiceNotice(null), 3200);
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          combined += result[0]?.transcript ?? '';
          if (result.isFinal) hasFinal = true;
        }
        const cleaned = combined.trim();
        if (cleaned) {
          onQueryChangeRef.current(cleaned);
          if (hasFinal) {
            setIsListening(false);
            onSubmitQueryRef.current(cleaned);
          }
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setVoiceNotice('Mic permission denied or unavailable — type a command instead');
        setTimeout(() => setVoiceNotice(null), 3000);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      setVoiceNotice(null);
    } catch {
      setIsListening(false);
      setVoiceNotice('Could not start SpeechRecognition in this browser');
      setTimeout(() => setVoiceNotice(null), 3000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitQuery(query);
  };

  return (
    <header className="border-b border-[#1F2937] bg-[#0B0F19]/95 backdrop-blur sticky top-0 z-30">
      {/* Top Primary Bar */}
      <div
        className={`max-w-[1440px] mx-auto px-4 xl:px-6 h-16 flex items-center justify-between gap-2 xl:gap-2.5 ${
          !focusMode && !isEmergency ? 'border-b border-[#1F2937]/70' : ''
        }`}
      >
        {/* Left: Logo + Domain Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetWorkspace}
            className="flex items-center gap-2 group"
            title="Reset to Overview"
          >
            <span className="w-7 h-7 rounded-md bg-[#A3E635] text-[#0B0F19] font-bold flex items-center justify-center text-sm shadow-[0_0_14px_rgba(163,230,53,0.35)]">
              S
            </span>
            <span className="font-semibold text-white tracking-tight text-[15px] group-hover:text-[#A3E635] transition-colors hidden sm:inline">
              StrataUI
            </span>
          </button>
          <span className="text-slate-600 text-sm hidden sm:inline">/</span>
          <div
            className="flex items-center bg-[#111827] border border-[#1F2937] rounded-lg p-0.5"
            role="group"
            aria-label="Operational Domain Switcher"
          >
            <button
              type="button"
              onClick={() => onDomainChange('fintech')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                domain === 'fintech'
                  ? 'bg-[#1F2937] text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              FinTech Ops
            </button>
            <button
              type="button"
              onClick={() => onDomainChange('healthcare')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                domain === 'healthcare'
                  ? 'bg-[#1F2937] text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Healthcare Triage
            </button>
          </div>

          {/* Compact Active Role Selector Pill */}
          <div className="relative hidden lg:block" ref={roleMenuRef}>
            <button
              type="button"
              onClick={() => setRoleMenuOpen((open) => !open)}
              aria-label="Active Role"
              aria-expanded={roleMenuOpen}
              className="px-2.5 py-1.5 rounded-lg border border-[#1F2937] bg-[#111827] hover:border-slate-600 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#A3E635]" />
              <span className="text-slate-400 hidden 2xl:inline">Role:</span>
              <span>{activeRole.label}</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {roleMenuOpen && (
              <div
                role="menu"
                aria-label="Active Role Options"
                className="absolute left-0 top-full mt-1.5 w-60 rounded-xl border border-[#1F2937] bg-[#111827] shadow-2xl p-1.5 z-50"
              >
                <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  Active Role ({domain === 'fintech' ? 'FinTech' : 'Healthcare'})
                </div>
                {domainRoles.map((role) => {
                  const isActive = role.id === activeRole.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSelectedRoleId(role.id);
                        setRoleMenuOpen(false);
                        onSelectRole(role.query, role.urgency);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                        isActive
                          ? 'bg-[#1F2937] text-white'
                          : 'text-slate-300 hover:bg-[#151E30] hover:text-white'
                      }`}
                    >
                      <span className="font-medium">{role.label}</span>
                      <span className="text-[10px] font-mono text-[#A3E635]/90">{role.hint}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Center: Natural Language + Voice-to-Morph Intent Bar */}
        <form onSubmit={handleSubmit} className="flex-1 min-w-0 max-w-md relative">
          <div
            className={`w-full min-w-0 flex items-center gap-2 bg-[#111827] border rounded-lg px-3 py-1.5 transition-colors ${
              isListening
                ? 'border-[#F43F5E]/80 shadow-[0_0_16px_rgba(244,63,94,0.22)]'
                : focusMode
                  ? 'border-slate-500 focus-within:border-[#A3E635]'
                  : 'border-[#1F2937] focus-within:border-indigo-500/70'
            }`}
          >
            <Search className="w-4 h-4 text-slate-500 shrink-0 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={
                isListening
                  ? 'Listening — speak an operational intent...'
                  : isEmergency
                    ? domain === 'fintech'
                      ? 'Urgent Server Outage — Critical Triage'
                      : 'Critical ICU SpO2 Drop & Trauma Surge'
                    : 'What do you want to accomplish?'
              }
              aria-label="What do you want to accomplish?"
              className="flex-1 min-w-0 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 outline-none py-0.5"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              {isMorphing && (
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-spin shrink-0" />
              )}
              <button
                type="button"
                onClick={handleToggleVoice}
                title={
                  !speechSupported
                    ? 'Voice input unsupported in this browser — type or press Cmd+K'
                    : isListening
                      ? 'Stop voice input'
                      : 'Voice-to-Morph command'
                }
                aria-label="Voice-to-Morph command"
                className={`relative p-1.5 rounded-md border transition-all shrink-0 ${
                  isListening
                    ? 'border-[#F43F5E] bg-[#F43F5E]/20 text-[#F43F5E]'
                    : speechSupported
                      ? 'border-[#1F2937] bg-[#0B0F19] text-slate-400 hover:text-[#A3E635] hover:border-[#A3E635]/40'
                      : 'border-[#1F2937] bg-[#0B0F19] text-slate-600 hover:text-slate-400'
                }`}
              >
                {isListening && (
                  <span className="absolute -inset-0.5 rounded-md border border-[#F43F5E] animate-ping opacity-60 pointer-events-none" />
                )}
                {speechSupported ? (
                  <Mic className="w-3.5 h-3.5" />
                ) : (
                  <MicOff className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Open Command Palette (Cmd+K)"
                className="hidden 2xl:inline-flex shrink-0 px-2 py-0.5 rounded border border-[#1F2937] bg-[#0B0F19] text-[11px] font-mono text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-colors"
              >
                ⌘ K
              </button>
            </div>
          </div>

          {voiceNotice && (
            <div className="absolute left-0 right-0 top-full mt-1.5 px-3 py-1.5 rounded-lg border border-amber-500/40 bg-[#111827] text-[11px] text-amber-300 shadow-lg z-40">
              {voiceNotice}
            </div>
          )}
        </form>

        {/* Right: Workspace/Benchmarks + X-Ray + Incident + Focus */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Live Workspace | Engine & Benchmarks Switcher */}
          <div
            className="hidden md:flex items-center bg-[#111827] border border-[#1F2937] rounded-lg p-0.5"
            role="group"
            aria-label="Workspace View Switcher"
          >
            <button
              type="button"
              onClick={() => onChangeWorkspaceView('workspace')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
                workspaceView === 'workspace'
                  ? 'bg-[#1F2937] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3 h-3 text-[#A3E635]" />
              <span>Live Workspace</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeWorkspaceView('benchmarks')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
                workspaceView === 'benchmarks'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Cpu className="w-3 h-3" />
              <span>Engine &amp; Benchmarks</span>
            </button>
          </div>

          {/* Live UI | X-Ray Schema Toggle Pill */}
          {workspaceView === 'workspace' && (
            <div
              className="hidden xl:flex items-center bg-[#111827] border border-[#1F2937] rounded-lg p-0.5"
              role="group"
              aria-label="Viewport Mode"
            >
              <button
                type="button"
                onClick={() => onToggleXrayMode(false)}
                className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-all ${
                  !xrayMode ? 'bg-[#1F2937] text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>Live UI</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleXrayMode(true)}
                className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-all ${
                  xrayMode
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Code2 className="w-3 h-3" />
                <span>X-Ray</span>
              </button>
            </div>
          )}

          {!focusMode && !isEmergency && (
            <button
              type="button"
              onClick={onSimulateIncident}
              title="Simulate a live operational spike"
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 transition-all ${
                incidentActive
                  ? 'border-[#F43F5E]/60 bg-[#F43F5E]/15 text-[#F43F5E] hover:bg-[#F43F5E]/25'
                  : 'border-[#1F2937] bg-[#111827] text-slate-300 hover:border-slate-600'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  incidentActive ? 'bg-[#F43F5E] animate-ping' : 'bg-[#A3E635]'
                }`}
              />
              <span className="hidden 2xl:inline">
                {incidentActive ? 'Live Incident' : 'All systems live'}
              </span>
              <span className="text-[11px] text-slate-400 2xl:border-l 2xl:border-[#1F2937] 2xl:pl-2">
                {incidentActive ? 'Spike +3x' : 'Simulate'}
              </span>
            </button>
          )}

          {(focusMode || isEmergency) && (
            <div className="hidden lg:flex items-center bg-[#111827] border border-[#1F2937] rounded-lg p-0.5">
              {(['all', 'elevated', 'critical'] as UrgencyLevel[]).map((level) => {
                const active = urgency === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onUrgencyChange(level)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-all flex items-center gap-1 ${
                      active
                        ? level === 'critical'
                          ? 'bg-[#F43F5E]/20 text-[#F43F5E] border border-[#F43F5E]/40'
                          : level === 'elevated'
                            ? 'bg-[#A3E635]/15 text-[#A3E635] border border-[#A3E635]/30'
                            : 'bg-[#1F2937] text-white'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {level === 'critical' && <Flame className="w-3 h-3" />}
                    <span>{level}</span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleFocusMode}
            title="Toggle Focus / Accessibility Mode (keeps current layout)"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
              focusMode
                ? 'border-[#A3E635]/70 bg-[#A3E635]/15 text-[#A3E635]'
                : 'border-[#1F2937] bg-[#111827] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{focusMode ? 'Focus: ON' : 'Focus'}</span>
          </button>

          {!focusMode && topology !== 'overview' && (
            <button
              type="button"
              onClick={onResetWorkspace}
              title="Reset to Overview"
              className="p-1.5 rounded-lg border border-[#1F2937] bg-[#111827] text-slate-400 hover:text-slate-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          {!focusMode && !isEmergency && (
            <>
              <button
                type="button"
                onClick={onSimulateIncident}
                aria-label="Alerts"
                className="relative p-2 rounded-lg border border-[#1F2937] bg-[#111827] text-slate-400 hover:text-slate-200 transition-colors hidden 2xl:flex"
              >
                <Bell className="w-4 h-4" />
                {incidentActive && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#F43F5E]" />
                )}
              </button>

              <div className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#1F2937] bg-[#111827] text-xs font-mono font-medium text-slate-200">
                <Activity className="w-3 h-3 text-[#A3E635]" />
                <span>PRO</span>
                <ChevronDown className="w-3 h-3 text-slate-500" />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sub-header: Quick Intents & Urgency Level */}
      {!focusMode && !isEmergency && (
        <div className="max-w-[1440px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mr-1">
              Quick Intents
            </span>
            {QUICK_INTENTS[domain].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  onQueryChange(chip.query);
                  onSubmitQuery(chip.query);
                }}
                className="px-3 py-1 rounded-md border border-[#1F2937] bg-[#111827]/90 hover:bg-[#151E30] hover:border-slate-600 text-xs text-slate-300 flex items-center gap-2 transition-colors"
              >
                <span>{chip.label}</span>
                <ArrowUpRight className="w-3 h-3 text-slate-500" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Subtle Render Backend Wakeup Status Pill */}
            <span
              title={
                backendStatus === 'live'
                  ? 'Connected to live backend telemetry'
                  : backendStatus === 'waking'
                    ? 'Rendering instant seed telemetry while Render API wakes up'
                    : 'Using optimistic local seed (API unreachable)'
              }
              className={`px-2.5 py-1 rounded-md border text-[11px] font-mono flex items-center gap-1.5 ${
                backendStatus === 'live'
                  ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]'
                  : backendStatus === 'waking'
                    ? 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300'
                    : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendStatus === 'live'
                    ? 'bg-[#10B981]'
                    : backendStatus === 'waking'
                      ? 'bg-cyan-400 animate-pulse'
                      : 'bg-amber-400'
                }`}
              />
              <span>
                {backendStatus === 'live'
                  ? 'API Live'
                  : backendStatus === 'waking'
                    ? 'Waking Render API…'
                    : 'Seed Active'}
              </span>
            </span>

            {/* Compare: Static vs. Morphed Toolbar Toggle */}
            <button
              type="button"
              onClick={() => {
                if (workspaceView !== 'workspace') onChangeWorkspaceView('workspace');
                onToggleCompareMode();
              }}
              className={`px-3 py-1 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-all ${
                compareMode && workspaceView === 'workspace'
                  ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-300 shadow-[0_0_16px_rgba(6,182,212,0.18)]'
                  : 'border-[#1F2937] bg-[#111827] text-slate-300 hover:border-slate-600'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>Compare: Static vs. Morphed</span>
            </button>

            <span className="text-xs text-slate-500">Urgency level</span>
            <div className="flex items-center bg-[#111827] border border-[#1F2937] rounded-lg p-0.5">
              {(['all', 'elevated', 'critical'] as UrgencyLevel[]).map((level) => {
                const active = urgency === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onUrgencyChange(level)}
                    className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-all flex items-center gap-1 ${
                      active
                        ? level === 'critical'
                          ? 'bg-[#F43F5E]/20 text-[#F43F5E] border border-[#F43F5E]/40'
                          : level === 'elevated'
                            ? 'bg-[#A3E635]/15 text-[#A3E635] border border-[#A3E635]/30'
                            : 'bg-[#1F2937] text-white'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {level === 'critical' && <Flame className="w-3 h-3" />}
                    <span>{level}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
