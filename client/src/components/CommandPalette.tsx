import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Flame, LayoutGrid, Search, ShieldAlert, TrendingUp } from 'lucide-react';
import { DomainId, TopologyType } from '../types/webmorph';

interface CommandPaletteProps {
  open: boolean;
  domain: DomainId;
  onClose: () => void;
  onSubmitIntent: (query: string) => void;
  onForceTopology: (topology: TopologyType) => void;
}

const PRESETS: Record<
  DomainId,
  Array<{ label: string; query: string; topology: TopologyType; hint: string }>
> = {
  fintech: [
    {
      label: 'Operations Overview (9+ Telemetry Bento)',
      query: 'Show full operations overview',
      topology: 'overview',
      hint: 'Frame 1 · 3-Column Bento',
    },
    {
      label: "Investigate Today's Failed Transactions",
      query: "Investigate today's failed transactions",
      topology: 'investigation',
      hint: 'Frame 2 · 4-Step Pipeline',
    },
    {
      label: 'Urgent Server Outage — Focus Triage',
      query: 'Urgent server outage latency spike 890ms',
      topology: 'emergency',
      hint: 'Frame 3 · High-Contrast Stack',
    },
    {
      label: 'Executive Leadership Brief',
      query: 'Generate executive revenue and settlement brief',
      topology: 'executive',
      hint: 'Mode 4 · 2-Column Summary',
    },
  ],
  healthcare: [
    {
      label: 'ICU & Ward Operations Overview',
      query: 'Show full hospital operations overview',
      topology: 'overview',
      hint: 'Frame 1 · 3-Column Bento',
    },
    {
      label: 'Investigate Critical Vitals & STAT Labs',
      query: 'Investigate critical ICU vitals alerts and STAT labs',
      topology: 'investigation',
      hint: 'Frame 2 · 4-Step Triage',
    },
    {
      label: 'Code Red ICU Capacity Surge',
      query: 'Critical emergency ICU capacity surge diversion',
      topology: 'emergency',
      hint: 'Frame 3 · High-Contrast Stack',
    },
    {
      label: 'Hospital Executive Capacity Brief',
      query: 'Executive hospital capacity and throughput summary',
      topology: 'executive',
      hint: 'Mode 4 · 2-Column Summary',
    },
  ],
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  domain,
  onClose,
  onSubmitIntent,
  onForceTopology,
}) => {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setInput('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const iconFor = (topology: TopologyType) => {
    if (topology === 'overview') return <LayoutGrid className="w-4 h-4 text-[#A3E635]" />;
    if (topology === 'investigation') return <ShieldAlert className="w-4 h-4 text-indigo-400" />;
    if (topology === 'emergency') return <Flame className="w-4 h-4 text-[#F43F5E]" />;
    return <TrendingUp className="w-4 h-4 text-[#10B981]" />;
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl border border-[#1F2937] bg-[#111827] shadow-2xl overflow-hidden"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!input.trim()) return;
                onSubmitIntent(input.trim());
                onClose();
              }}
              className="flex items-center border-b border-[#1F2937] px-4 py-3.5 gap-3"
            >
              <Search className="w-4 h-4 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Describe your operational goal or jump to a topology..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 outline-none"
              />
              <kbd className="px-2 py-0.5 rounded bg-[#0B0F19] border border-[#1F2937] text-[10px] font-mono text-slate-400">
                ESC
              </kbd>
            </form>

            <div className="p-3 space-y-1">
              <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                Intent Topologies ({domain === 'fintech' ? 'FinTech Ops' : 'Healthcare Triage'})
              </div>
              {PRESETS[domain]
                .filter(
                  (p) =>
                    !input.trim() ||
                    p.label.toLowerCase().includes(input.toLowerCase()) ||
                    p.query.toLowerCase().includes(input.toLowerCase())
                )
                .map((preset) => (
                  <button
                    key={preset.topology}
                    type="button"
                    onClick={() => {
                      onForceTopology(preset.topology);
                      onClose();
                    }}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-[#151E30] flex items-center justify-between text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      {iconFor(preset.topology)}
                      <div>
                        <div className="text-sm font-medium text-slate-100 group-hover:text-white">
                          {preset.label}
                        </div>
                        <div className="text-xs text-slate-500">{preset.hint}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-[#A3E635] transition-colors" />
                  </button>
                ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
