import React from 'react';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { OperationDebrief } from '../types/game';
import { useModalA11y, backdropClose } from './useModalA11y';

interface OperationDebriefModalProps {
  isOpen: boolean;
  debrief: OperationDebrief | null;
  onClose: () => void;
}

export const OperationDebriefModal: React.FC<OperationDebriefModalProps> = ({
  isOpen,
  debrief,
  onClose
}) => {
  const dialogRef = useModalA11y<HTMLDivElement>(isOpen, onClose);
  if (!isOpen || !debrief) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={backdropClose(onClose)}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="operation-debrief-title"
        className="relative w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-2xl border border-cyan-400/40 bg-slate-950 shadow-[0_0_55px_rgba(6,182,212,0.18)] outline-none"
      >
        <div className="h-1.5 bg-gradient-to-r from-cyan-700 via-sky-300 to-cyan-700" />
        <div className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-cyan-300 uppercase">
              <ShieldCheck className="w-4 h-4" />
              Operation Iron Covenant · After Action Report
            </div>
            <button
              onClick={onClose}
              aria-label="Close mission debrief"
              className="min-w-11 min-h-11 -mt-2 -mr-2 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl border border-emerald-400/30 bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">Mission objective secured</div>
              <h2 id="operation-debrief-title" className="mt-1 text-lg sm:text-xl font-black text-white leading-tight">{debrief.title}</h2>
            </div>
          </div>

          <section className="mt-5 rounded-xl border border-slate-700 bg-slate-900/70 p-4">
            <div className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">Mission outcome</div>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{debrief.outcome}</p>
          </section>

          <section className="mt-3 rounded-xl border border-cyan-500/30 bg-cyan-950/30 p-4">
            <div className="text-[10px] font-bold tracking-widest text-cyan-300 uppercase">Persistent campaign consequence</div>
            <p className="mt-2 text-sm leading-relaxed text-cyan-50">{debrief.consequence}</p>
          </section>

          {debrief.bonusAwarded > 0 && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-950/30 px-4 py-3">
              <span className="text-xs font-bold text-amber-200">Operation support credited</span>
              <span className="text-sm font-mono font-black text-amber-300">+${debrief.bonusAwarded.toLocaleString()}</span>
            </div>
          )}

          <button
            onClick={onClose}
            className="mt-6 w-full min-h-12 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-500 px-4 py-3 text-sm font-black tracking-widest text-slate-950 hover:from-cyan-500 hover:to-sky-400 active:scale-[0.99] transition-all"
          >
            ACKNOWLEDGE DEBRIEF · CONTINUE
          </button>
        </div>
      </div>
    </div>
  );
};
