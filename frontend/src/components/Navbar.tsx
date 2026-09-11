import React from 'react';
import type { TargetEnvironment } from '../types';
import { Sparkles, RefreshCw, Plus, ShieldCheck, FolderGit2 } from 'lucide-react';

interface NavbarProps {
  targets: TargetEnvironment[];
  selectedTargetId: string;
  onSelectTarget: (id: string) => void;
  onOpenScanModal: () => void;
  onOpenCreateSkill: () => void;
  onSyncUpstream: () => void;
  isSyncing: boolean;
  unmanagedCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  targets,
  selectedTargetId,
  onSelectTarget,
  onOpenScanModal,
  onOpenCreateSkill,
  onSyncUpstream,
  isSyncing,
  unmanagedCount,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl px-6 py-3.5">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 max-w-7xl mx-auto">
        {/* Brand Logo & Title */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Agent Skills Manager
              </h1>
              <span className="text-[10px] uppercase font-extrabold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                v1.0
              </span>
            </div>
            <p className="text-xs text-slate-400">本地技能庫與 Profile 快速切換器</p>
          </div>
        </div>

        {/* Target Selector */}
        <div className="flex items-center gap-2.5 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl shadow-inner text-xs">
          <FolderGit2 className="w-4 h-4 text-indigo-400 shrink-0" />
          <span className="text-slate-400 font-medium whitespace-nowrap">目標 Agent:</span>
          <select
            value={selectedTargetId}
            onChange={(e) => onSelectTarget(e.target.value)}
            className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer pr-1"
          >
            {targets.map((t) => (
              <option key={t.id} value={t.id} className="bg-slate-900 text-slate-200">
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          {/* Scan & Adopt Button */}
          <button
            onClick={onOpenScanModal}
            className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition duration-200 shadow-md ${
              unmanagedCount > 0
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 shadow-amber-500/10'
                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{unmanagedCount > 0 ? `接管既有技能 (${unmanagedCount})` : '目標目錄檢測'}</span>
            {unmanagedCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping absolute -top-1 -right-1" />
            )}
          </button>

          {/* Sync Upstream */}
          <button
            onClick={onSyncUpstream}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white transition duration-200 disabled:opacity-50 shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-indigo-400' : ''}`} />
            <span>{isSyncing ? '同步中...' : '同步上游來源'}</span>
          </button>

          {/* Create Custom Skill */}
          <button
            onClick={onOpenCreateSkill}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white hover:from-indigo-500 hover:to-purple-500 transition duration-200 shadow-md shadow-indigo-500/25"
          >
            <Plus className="w-4 h-4" />
            <span>新增自訂技能</span>
          </button>
        </div>
      </div>
    </header>
  );
};
