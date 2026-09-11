import React from 'react';
import type { SkillItem } from '../types';
import { ShieldCheck, Globe, PenTool, ExternalLink, Trash2 } from 'lucide-react';

interface SkillCardProps {
  skill: SkillItem;
  isSelectedInProfile: boolean;
  onToggleInProfile: (skillId: string) => void;
  onDeleteSkill: (skillId: string) => void;
  alias?: string;
}

export const SkillCard: React.FC<SkillCardProps> = ({
  skill,
  isSelectedInProfile,
  onToggleInProfile,
  onDeleteSkill,
  alias,
}) => {
  // 決定在目標目錄中的顯現名稱（複合鍵或別名）
  const getEffectiveName = () => {
    if (alias && alias.trim().length > 0) return alias.trim();
    if (skill.sourceType === 'local_imported') return skill.name;
    if (skill.sourceType === 'custom') return `custom--${skill.name}`;
    return `upstream--${skill.name}`;
  };

  const getSourceBadge = () => {
    switch (skill.sourceType) {
      case 'local_imported':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
            <ShieldCheck className="w-3 h-3" />
            本機已接管
          </span>
        );
      case 'upstream':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
            <Globe className="w-3 h-3" />
            上游開源
          </span>
        );
      case 'custom':
        return (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
            <PenTool className="w-3 h-3" />
            自行客製
          </span>
        );
    }
  };

  return (
    <div
      className={`group relative flex flex-col justify-between p-4 rounded-2xl border transition-all duration-200 backdrop-blur-md ${
        isSelectedInProfile
          ? 'bg-slate-900/90 border-indigo-500/70 shadow-lg shadow-indigo-500/10'
          : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-900/80 hover:border-slate-700'
      }`}
    >
      <div>
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          {getSourceBadge()}
          <div className="flex items-center gap-2">
            {skill.upstreamUrl && (
              <a
                href={skill.upstreamUrl}
                target="_blank"
                rel="noreferrer"
                className="text-slate-500 hover:text-indigo-400 transition p-1"
                title="查看 GitHub 來源"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <input
              type="checkbox"
              checked={isSelectedInProfile}
              onChange={() => onToggleInProfile(skill.id)}
              className="w-4 h-4 rounded text-indigo-600 bg-slate-800 border-slate-700 focus:ring-indigo-500 cursor-pointer accent-indigo-500"
              title="加入或移出目前情境"
            />
          </div>
        </div>

        {/* Skill Name & Display Name */}
        <h3 className="text-sm font-bold text-slate-100 group-hover:text-white flex items-center gap-2">
          <span>{skill.displayName || skill.name}</span>
        </h3>

        {/* Description */}
        <p className="text-xs text-slate-400 mt-1 line-clamp-2 min-h-[32px]">
          {skill.description || '無詳細描述'}
        </p>

        {/* Composite Key / Alias Info */}
        <div className="mt-3 py-1 px-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-cyan-400/90">
          <span className="text-[10px] text-slate-500">連結名稱:</span>
          <span className="truncate">{getEffectiveName()}</span>
        </div>
      </div>

      {/* Footer Tags & Actions */}
      <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 max-w-[80%]">
          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800/80 text-slate-400">
            {skill.category || 'General'}
          </span>
          {skill.tags?.slice(0, 2).map((t, idx) => (
            <span key={idx} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/50 text-slate-500">
              #{t}
            </span>
          ))}
        </div>

        {skill.sourceType !== 'upstream' && (
          <button
            onClick={() => onDeleteSkill(skill.id)}
            className="text-slate-600 hover:text-rose-400 transition p-1"
            title="刪除技能"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
