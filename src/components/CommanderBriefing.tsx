import React, { useState } from 'react';
import { Volume2, VolumeX, Award, ChevronUp, ChevronDown, CheckCircle2, Flame } from 'lucide-react';
import { CommanderDirective, OperationProgress } from '../types/game';

const COMMANDER_PORTRAIT = '/art/commander_portrait.webp';

interface CommanderBriefingProps {
  directive: CommanderDirective;
  operationProgress: OperationProgress;
  onClaimBonus: (directiveId: string) => void;
  onPlaySpeech: (text: string) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  isUnderperforming?: boolean;
}

export const CommanderBriefing: React.FC<CommanderBriefingProps> = ({
  directive,
  operationProgress,
  onClaimBonus,
  onPlaySpeech,
  voiceEnabled,
  onToggleVoice,
  isUnderperforming = false
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const isAngry = isUnderperforming || !!directive.failed;

  const currentSpeech = isAngry
    ? (directive.angryQuote || "Total disaster! What are you doing?! You're under-performing, Commander! Step on the gas, crush those structures, or you are FIRED!")
    : directive.quote;

  return (
    <div className={`relative backdrop-blur-md rounded-xl overflow-hidden shadow-2xl transition-all duration-300 ${
      isAngry
        ? 'bg-red-950/90 border-2 border-red-500 shadow-[0_0_25px_rgba(239,68,68,0.4)]'
        : 'bg-slate-950/85 border border-amber-500/30'
    }`}>
      {/* Top Trim Header */}
      <div className={`h-1.5 ${
        isAngry
          ? 'bg-gradient-to-r from-red-600 via-rose-400 to-red-600 animate-pulse'
          : 'bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600'
      }`} />

      {/* Header bar */}
      <div className={`px-3 py-2 flex items-center justify-between border-b ${
        isAngry
          ? 'border-red-500/30 bg-red-950/40'
          : 'border-amber-500/20 bg-amber-950/20'
      }`}>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className={`w-2.5 h-2.5 rounded-full animate-ping ${
            isAngry ? 'bg-red-500' : 'bg-emerald-400'
          }`} />
          <span className={`text-[11px] font-tactical font-bold uppercase tracking-wider truncate ${
            isAngry ? 'text-red-300 flex items-center gap-1' : 'text-amber-300'
          }`}>
            {isAngry && <Flame className="w-3 h-3 text-red-400" />}
            {isAngry ? 'COMMANDER ENRAGED' : 'HQ Dispatch'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onPlaySpeech(currentSpeech)}
            aria-label="Listen to Commander order"
            title="Listen to Commander order"
            className={`min-w-11 min-h-11 flex items-center justify-center rounded transition-colors cursor-pointer ${
              isAngry ? 'hover:bg-red-500/20 text-red-300' : 'hover:bg-amber-500/20 text-amber-300'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onToggleVoice}
            aria-label={voiceEnabled ? 'Mute commander voiceover' : 'Enable commander voiceover'}
            aria-pressed={voiceEnabled}
            title={voiceEnabled ? 'Mute commander voiceover' : 'Enable commander voiceover'}
            className="min-w-11 min-h-11 flex items-center justify-center hover:bg-slate-800 text-slate-400 hover:text-amber-300 rounded transition-colors cursor-pointer"
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-400" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            aria-label={isExpanded ? 'Collapse commander briefing' : 'Expand commander briefing'}
            aria-expanded={isExpanded}
            className="min-w-11 min-h-11 flex items-center justify-center hover:bg-slate-800 text-slate-400 hover:text-amber-300 rounded transition-colors ml-1 cursor-pointer"
          >
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Persistent three-mission operation tracker */}
      <div className="px-3 py-2 border-b border-cyan-500/20 bg-cyan-950/25">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9px] font-bold tracking-[0.16em] text-cyan-300 uppercase">Operation Iron Covenant</span>
          <span className="text-[9px] font-mono font-bold text-cyan-100">{operationProgress.completedMissions.length}/3</span>
        </div>
        <div className="grid grid-cols-3 gap-1 mt-1.5" aria-label={`Operation progress: ${operationProgress.completedMissions.length} of 3 missions complete`}>
          {(['dir_1', 'dir_2', 'dir_3'] as const).map((missionId) => (
            <div key={missionId} className={`h-1.5 rounded-full transition-colors ${operationProgress.completedMissions.includes(missionId) ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.55)]' : 'bg-slate-700'}`} />
          ))}
        </div>
        <div className="mt-1 text-[9px] font-mono text-slate-400">
          {operationProgress.completedMissions.length === 3
            ? 'OPERATION COMPLETE · DEBRIEF ARCHIVED'
            : operationProgress.completedMissions.length === 2
              ? 'BUNKER SUPPORT ACTIVE · FINAL MISSION'
              : operationProgress.completedMissions.length === 1
                ? 'RADAR INTEL ACTIVE · MISSION 2'
                : 'MISSION 1 OF 3 · FIRST STRIKE PROTOCOL'}
        </div>
      </div>

      {/* Content Area */}
      {isExpanded && (
        <div className="p-3 flex items-start gap-3">
          {/* Dynamic Commander Avatar */}
          <div className="relative shrink-0 group">
            <div className={`w-16 h-16 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-2xl bg-slate-900 transition-all animate-bobble ${
              isAngry
                ? 'border-4 border-red-500 ring-4 ring-red-500/60 shadow-[0_0_35px_rgba(239,68,68,0.8)]'
                : 'border-4 border-amber-400 shadow-[0_0_35px_rgba(245,158,11,0.6)]'
            }`}>
              <img
                src={COMMANDER_PORTRAIT}
                alt="" aria-hidden="true"
                className="w-full h-full object-cover object-top scale-110"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className={`absolute -bottom-1 -right-1 font-bold text-[10px] font-mono px-1 rounded shadow ${
              isAngry ? 'bg-red-600 text-white animate-bounce' : 'bg-amber-500 text-slate-950'
            }`}>
              {isAngry ? 'ENRAGED' : 'COMMANDER'}
            </div>

          </div>

          {/* Speech Bubble & Directive Objective */}
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold mb-1 flex items-start justify-between gap-2">
              <span className={`break-words min-w-0 ${isAngry ? 'text-red-200 font-bold' : 'text-amber-200'}`} title={directive.title}>
                {isAngry ? '🔴 UNDER-PERFORMANCE WARNING' : directive.title}
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold shrink-0">
                +${directive.cashBonus.toLocaleString()}
              </span>
            </div>

            <p className={`text-[12px] italic leading-snug line-clamp-3 mb-2 font-serif transition-colors ${
              isAngry ? 'text-red-100 font-bold' : 'text-slate-200'
            }`}>
              "{currentSpeech}"
            </p>

            {/* Objective Bar */}
            <div className={`p-2 rounded-lg border ${
              isAngry ? 'bg-black/60 border-red-500/40' : 'bg-slate-900/80 border-slate-800'
            }`}>
              <div className="flex items-start justify-between gap-2 text-[11px] mb-1">
                <span className="text-slate-300 text-[11px] break-words min-w-0" title={directive.targetDescription}>{directive.targetDescription}</span>
                <span className={`font-mono text-[10px] font-bold shrink-0 ${isAngry ? 'text-red-400' : 'text-amber-400'}`}>
                  {directive.currentAmount} / {directive.targetAmount}
                </span>
              </div>

              <div role="progressbar" aria-label="Directive progress" aria-valuemin={0} aria-valuemax={directive.targetAmount} aria-valuenow={Math.min(directive.currentAmount, directive.targetAmount)} className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    isAngry
                      ? 'bg-gradient-to-r from-red-600 to-rose-400'
                      : 'bg-gradient-to-r from-amber-500 to-yellow-400'
                  }`}
                  style={{
                    width: `${Math.min(100, (directive.currentAmount / directive.targetAmount) * 100)}%`
                  }}
                />
              </div>

              {/* Claim Bounty CTA */}
              {directive.completed && !directive.claimed && (
                <button
                  onClick={() => onClaimBonus(directive.id)}
                  className="mt-2 w-full min-h-11 py-2 px-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" />
                  Claim ${directive.cashBonus.toLocaleString()} Commander Bounty
                </button>
              )}

              {directive.claimed && (
                <div className="mt-1 text-center text-[10px] font-mono text-emerald-400">
                  <span className="flex items-center justify-center gap-1"><CheckCircle2 className="w-3 h-3" /> DIRECTIVE FULFILLED & REWARDED</span>
                  <span className="block mt-0.5 text-slate-300">Next step: destroy 100% of this theater to pacify it, then deploy to the next theater (Theaters button). Spend War Chest cash in the Hangar on stronger strikes.</span>
                </div>
              )}
              {!directive.completed && (
                <div className="mt-1 text-[10px] font-mono text-slate-400">
                  Only this active directive counts — finish it, claim the bounty, and the next directive opens.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};