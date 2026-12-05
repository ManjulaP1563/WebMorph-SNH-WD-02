import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';

export interface TourStepInfo {
  step: number;
  title: string;
  subtitle: string;
  description: string;
  highlightTag: string;
}

export const DEMO_TOUR_STEPS: TourStepInfo[] = [
  {
    step: 1,
    title: 'Dense Overview Bento Grid',
    subtitle: 'Baseline Telemetry · 10 Live Cards',
    description:
      'Operators start with a full 3-column bento overview ($2.48M revenue, 47 failed alerts, 142ms latency, Pin/Hide persistence). Notice the cognitive density before intent adaptation.',
    highlightTag: 'Frame 1 · Overview',
  },
  {
    step: 2,
    title: 'Simulated Spike + Behavioral Morph',
    subtitle: '9 Widgets → 4 Sequential Steps',
    description:
      'A live incident spikes failed payments to 138 and latency to 890ms. WebMorph surfaces the glowing AI Explainability banner and restructures cards into a 4-stage resolution pipeline.',
    highlightTag: 'Frame 2 · Investigation',
  },
  {
    step: 3,
    title: 'Safe Resolution + Auditable Rollback',
    subtitle: 'Operator-in-the-Loop Execution',
    description:
      'Step 04 executes "Failover to Backup Processor", dropping failed payments from 138 → 3 and recording an auditable receipt with instant one-click Rollback / Undo.',
    highlightTag: 'Action & Rollback',
  },
  {
    step: 4,
    title: 'Critical Urgency + Healthcare ICU Switch',
    subtitle: 'Zero-Friction Domain Portability',
    description:
      'Switching to Healthcare Triage with Critical urgency collapses clutter into 3 high-contrast ICU priorities (ICU Bed SpO2 Drop, Trauma Bay Capacity, STAT Lab Queue) + Hospital Census.',
    highlightTag: 'Frame 3 · Healthcare',
  },
];

interface DemoTourProps {
  activeStep: number | null; // null = closed, 0..3 = step index
  isPlaying: boolean;
  onStartTour: () => void;
  onSelectStep: (idx: number) => void;
  onTogglePlay: () => void;
  onExitTour: () => void;
}

const STEP_DURATION_MS = 12000;

export const DemoTour: React.FC<DemoTourProps> = ({
  activeStep,
  isPlaying,
  onStartTour,
  onSelectStep,
  onTogglePlay,
  onExitTour,
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (activeStep === null || !isPlaying) {
      setProgress(0);
      return;
    }

    setProgress(0);
    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, (elapsed / STEP_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsed >= STEP_DURATION_MS) {
        window.clearInterval(interval);
        if (activeStep < DEMO_TOUR_STEPS.length - 1) {
          onSelectStep(activeStep + 1);
        } else {
          onTogglePlay();
        }
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [activeStep, isPlaying, onSelectStep, onTogglePlay]);

  if (activeStep === null) {
    return (
      <motion.button
        type="button"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={onStartTour}
        className="fixed bottom-6 right-6 z-40 px-4 py-2.5 rounded-full border border-[#A3E635]/50 bg-[#111827]/95 backdrop-blur-md hover:bg-[#151E30] hover:border-[#A3E635] text-xs font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.5)] flex items-center gap-2 transition-all group"
      >
        <span className="w-5 h-5 rounded-full bg-[#A3E635] text-[#0B0F19] flex items-center justify-center">
          <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
        </span>
        <span>Interactive Demo Tour</span>
        <span className="text-[10px] font-mono text-[#A3E635] opacity-80 group-hover:opacity-100">
          60s
        </span>
      </motion.button>
    );
  }

  const current = DEMO_TOUR_STEPS[activeStep];
  const isLast = activeStep === DEMO_TOUR_STEPS.length - 1;

  return (
    <AnimatePresence>
      <motion.div
        key="demo-tour-card"
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.96 }}
        className="fixed bottom-6 right-6 z-40 w-[370px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#A3E635]/50 bg-[#111827]/95 backdrop-blur-md shadow-[0_18px_48px_rgba(0,0,0,0.65)] overflow-hidden"
      >
        {/* Auto-advance progress bar */}
        <div className="h-1 w-full bg-[#1F2937]">
          <div
            className="h-full bg-[#A3E635] transition-all duration-100"
            style={{ width: isPlaying ? `${progress}%` : `${((activeStep + 1) / 4) * 100}%` }}
          />
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#A3E635]/15 border border-[#A3E635]/30 text-[10px] font-mono font-semibold text-[#A3E635]">
                STEP {current.step} / {DEMO_TOUR_STEPS.length}
              </span>
              <span className="text-[10px] font-mono text-indigo-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {current.highlightTag}
              </span>
            </div>
            <button
              type="button"
              onClick={onExitTour}
              aria-label="Exit Demo Tour"
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-[#1F2937] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <h3 className="text-sm font-semibold text-white">{current.title}</h3>
          <div className="text-[11px] font-mono text-[#10B981] mt-0.5">{current.subtitle}</div>
          <p className="text-xs text-slate-300 leading-relaxed mt-2">{current.description}</p>

          {/* Controls */}
          <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#1F2937]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                className="px-2.5 py-1.5 rounded-lg border border-[#1F2937] bg-[#0B0F19] hover:border-slate-600 text-xs text-slate-200 flex items-center gap-1.5 transition-colors"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3 h-3 text-[#A3E635]" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 text-[#A3E635]" />
                    <span>Play</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onExitTour}
                className="px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white transition-colors"
              >
                Exit
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={activeStep === 0}
                onClick={() => onSelectStep(activeStep - 1)}
                aria-label="Previous tour step"
                className="p-1.5 rounded-lg border border-[#1F2937] bg-[#0B0F19] text-slate-300 hover:text-white disabled:opacity-35 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => (isLast ? onExitTour() : onSelectStep(activeStep + 1))}
                className="px-3 py-1.5 rounded-lg bg-[#A3E635] hover:bg-[#bef264] text-[#0B0F19] text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <span>{isLast ? 'Finish' : 'Next'}</span>
                {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
