import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { IntentMorphResponse } from '../types/webmorph';

interface ExplainabilityBannerProps {
  intentResult: IntentMorphResponse;
  onResetOverview: () => void;
}

export const ExplainabilityBanner: React.FC<ExplainabilityBannerProps> = ({
  intentResult,
  onResetOverview,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25 }}
      className="ai-explain-banner rounded-xl px-4 py-3 mb-6 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3.5">
        <div className="w-9 h-9 rounded-lg bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-xs font-mono font-bold text-indigo-300 shrink-0">
          AI
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-indigo-300/90">
              AI Explainability
            </span>
            <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-400/25 text-[10px] font-mono text-indigo-200">
              {intentResult.cognitiveLoadReduction}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800/80 text-[10px] font-mono text-slate-400">
              {intentResult.suppressedCount} suppressed
            </span>
          </div>
          <p className="text-sm text-slate-100 mt-0.5">
            <span className="font-medium text-white">
              Intent: {intentResult.intentName} ({intentResult.confidence}% confidence)
            </span>{' '}
            <span className="text-slate-300">— {intentResult.reasoning}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono text-indigo-300/80 px-2 py-1 rounded bg-indigo-950/50 border border-indigo-500/20">
          <Sparkles className="w-3 h-3" />
          {intentResult.source === 'gemini' ? 'Gemini Structured Intent' : 'Instant Intent Engine'}
        </span>
        <button
          type="button"
          onClick={onResetOverview}
          title="Exit morphed intent and return to overview"
          className="px-2.5 py-1 rounded-lg border border-indigo-400/25 bg-indigo-950/40 hover:bg-indigo-900/50 text-xs text-indigo-200 flex items-center gap-1 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </motion.div>
  );
};
