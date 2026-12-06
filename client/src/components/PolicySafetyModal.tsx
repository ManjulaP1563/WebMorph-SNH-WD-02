import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { DomainId } from '../types/webmorph';

export interface PendingRemediationAction {
  actionId: string;
  actionLabel: string;
  critical?: boolean;
}

interface PolicyMetadata {
  service: string;
  blastRadius: string;
  blastTone: 'low' | 'medium' | 'high';
  rollbackNote: string;
}

const ACTION_POLICY_MAP: Record<string, PolicyMetadata> = {
  'failover-backup': {
    service: 'checkout-gw → processor-backup',
    blastRadius: 'Scoped to checkout-gw · ~47 active sessions · Zero dropped carts',
    blastTone: 'medium',
    rollbackNote: 'Instant 1-click traffic restore to processor-primary via receipt snapshot.',
  },
  'retry-webhooks': {
    service: 'webhook-worker',
    blastRadius: '47 idempotent webhook deliveries · No mutation to settled balances',
    blastTone: 'low',
    rollbackNote: 'Delivery state checkpointed; failed queue snapshot preserved for undo.',
  },
  'enable-rate-limiter': {
    service: 'api-gateway (edge)',
    blastRadius: 'Token-bucket cap on burst callers · Protects upstream checkout services',
    blastTone: 'medium',
    rollbackNote: 'Restores prior permissive edge threshold immediately on Rollback.',
  },
  'scale-nodes': {
    service: 'us-east-1 production cluster',
    blastRadius: 'Provisions +4 compute nodes (24 → 40 vCPUs) · Zero downtime',
    blastTone: 'low',
    rollbackNote: 'Reverts cluster allocation snapshot cleanly via Undo.',
  },
  'pause-non-critical-sync': {
    service: 'batch-analytics-sync',
    blastRadius: 'Defers non-essential sync jobs; core payment webhooks remain active',
    blastTone: 'low',
    rollbackNote: 'Resumes paused sync queue immediately on Rollback.',
  },
  'dispatch-rapid-response': {
    service: 'Cardiac ICU Wing B · Bed 14',
    blastRadius: 'Alerts RRT Team Alpha & Respiratory Therapy · Immediate bedside routing',
    blastTone: 'high',
    rollbackNote: 'Dispatch status and alert queue snapshot stored for audit rollback.',
  },
  'expedite-stat-labs': {
    service: 'Pathology STAT Analyzer Queue',
    blastRadius: 'Moves 11 Troponin-I / ABG panels to priority slot · Routine draws deferred',
    blastTone: 'low',
    rollbackNote: 'Restores prior queue priority order on Undo.',
  },
  'reallocate-icu-beds': {
    service: 'West Wing Step-Down → ICU Overflow',
    blastRadius: 'Converts 6 telemetry beds to ICU overflow · Relieves 19 ER intake waits',
    blastTone: 'medium',
    rollbackNote: 'Bed allocation snapshot retained for instant rollback.',
  },
  'activate-diversion': {
    service: 'Regional EMS Dispatch',
    blastRadius: 'Redirects non-walk-in cardiac EMS transfers for 90 minutes',
    blastTone: 'high',
    rollbackNote: 'Cancels diversion notice immediately via Rollback.',
  },
  'pause-elective-intake': {
    service: 'Elective Surgical Admissions',
    blastRadius: 'Defers 12 scheduled non-urgent cases until ICU load < 80%',
    blastTone: 'medium',
    rollbackNote: 'Restores scheduled intake queue cleanly on Undo.',
  },
};

interface PolicySafetyModalProps {
  pendingAction: PendingRemediationAction | null;
  domain: DomainId;
  activeRoleLabel: string;
  isExecuting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const PolicySafetyModal: React.FC<PolicySafetyModalProps> = ({
  pendingAction,
  domain,
  activeRoleLabel,
  isExecuting,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!pendingAction) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExecuting) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingAction, isExecuting, onCancel]);

  const policy: PolicyMetadata = pendingAction
    ? ACTION_POLICY_MAP[pendingAction.actionId] ?? {
        service: domain === 'fintech' ? 'production-ops' : 'icu-operations',
        blastRadius: 'Scoped to active incident workflow with operator confirmation.',
        blastTone: 'medium',
        rollbackNote: 'Pre-action telemetry snapshot captured for instant Rollback.',
      }
    : {
        service: '',
        blastRadius: '',
        blastTone: 'low',
        rollbackNote: '',
      };

  return (
    <AnimatePresence>
      {pendingAction && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !isExecuting && onCancel()}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="policy-modal-title"
            className="w-full max-w-lg rounded-2xl border border-[#1F2937] bg-[#111827] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#1F2937] bg-[#0B0F19]/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                    Policy &amp; Safety Check
                  </div>
                  <h2 id="policy-modal-title" className="text-sm font-semibold text-white">
                    Confirm {pendingAction.actionLabel}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                disabled={isExecuting}
                onClick={onCancel}
                aria-label="Cancel action"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1F2937] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body: Role, Blast Radius, Rollback Readiness */}
            <div className="p-5 space-y-3.5 text-xs">
              <div className="rounded-xl border border-[#1F2937] bg-[#0B0F19] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-4 h-4 text-[#A3E635] shrink-0" />
                  <div>
                    <div className="text-[10px] font-mono uppercase text-slate-500">
                      Operator Role
                    </div>
                    <div className="text-sm font-medium text-white">{activeRoleLabel}</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#A3E635]/15 border border-[#A3E635]/35 text-[#A3E635] font-mono text-[10px]">
                  AUTHORIZED
                </span>
              </div>

              <div className="rounded-xl border border-[#1F2937] bg-[#0B0F19] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-slate-500">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    Blast Radius · <span className="text-slate-300">{policy.service}</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase border ${
                      policy.blastTone === 'high'
                        ? 'bg-[#F43F5E]/15 border-[#F43F5E]/40 text-[#F43F5E]'
                        : policy.blastTone === 'medium'
                          ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                          : 'bg-cyan-500/15 border-cyan-400/35 text-cyan-300'
                    }`}
                  >
                    {policy.blastTone} impact
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">{policy.blastRadius}</p>
              </div>

              <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/5 p-3.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#10B981]">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Rollback Readiness
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#10B981]">
                    <CheckCircle2 className="w-3 h-3" />
                    READY
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">{policy.rollbackNote}</p>
              </div>
            </div>

            {/* Footer CTAs */}
            <div className="px-5 py-3.5 border-t border-[#1F2937] bg-[#0B0F19]/60 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isExecuting}
                onClick={onCancel}
                className="px-4 py-2 rounded-lg border border-[#1F2937] bg-[#111827] hover:border-slate-600 text-xs font-medium text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isExecuting}
                onClick={onConfirm}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-60 ${
                  pendingAction.critical
                    ? 'bg-[#F43F5E] hover:bg-[#e11d48] text-white'
                    : 'bg-[#10B981] hover:bg-[#059669] text-[#04140e]'
                }`}
              >
                {isExecuting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm &amp; Execute</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
