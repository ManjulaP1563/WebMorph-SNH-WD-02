import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, X, ArrowRight } from 'lucide-react';

interface BehavioralSuggestionPillProps {
  visible: boolean;
  message: string;
  ctaLabel: string;
  onMorphNow: () => void;
  onDismiss: () => void;
}

export const BehavioralSuggestionPill: React.FC<BehavioralSuggestionPillProps> = ({
  visible,
  message,
  ctaLabel,
  onMorphNow,
  onDismiss,
}) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="fixed bottom-20 right-6 z-40 max-w-md rounded-2xl border border-indigo-500/50 bg-[#111827]/95 backdrop-blur-md shadow-[0_12px_40px_rgba(99,102,241,0.28)] px-4 py-3 flex items-center gap-3"
        >
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <p className="text-xs sm:text-sm text-slate-100 leading-snug">{message}</p>
          <button
            type="button"
            onClick={onMorphNow}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-[#A3E635] hover:bg-[#bef264] text-[#0B0F19] text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss suggestion"
            className="p-1 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
