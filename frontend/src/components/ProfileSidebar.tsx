import React from 'react';
import type { Profile } from '../types';
import { Layers, CheckCircle2, Zap, Plus, Settings2, Trash2 } from 'lucide-react';

interface ProfileSidebarProps {
  profiles: Profile[];
  selectedProfileId: string;
  onSelectProfile: (id: string) => void;
  onOpenCreateProfile: () => void;
  onOpenEditProfile: (profile: Profile) => void;
  onDeleteProfile: (id: string) => void;
  onApplyProfile: (profileId: string) => void;
  activeTargetProfileId: string | null;
  isApplying: boolean;
}

export const ProfileSidebar: React.FC<ProfileSidebarProps> = ({
  profiles,
  selectedProfileId,
  onSelectProfile,
  onOpenCreateProfile,
  onOpenEditProfile,
  onDeleteProfile,
  onApplyProfile,
  activeTargetProfileId,
  isApplying,
}) => {
  const currentProfile = profiles.find((p) => p.id === selectedProfileId);
  const isCurrentlyActiveInTarget = selectedProfileId === activeTargetProfileId;

  return (
    <aside className="w-full lg:w-80 flex flex-col gap-4">
      {/* Profile Card Container */}
      <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 backdrop-blur-xl shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
          <div className="flex items-center gap-2 text-slate-200">
            <Layers className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold">情境 Profiles ({profiles.length})</h2>
          </div>
          <button
            onClick={onOpenCreateProfile}
            className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 hover:text-indigo-300 transition text-xs flex items-center gap-1 font-semibold"
            title="新增 Profile 情境"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新增</span>
          </button>
        </div>

        {/* Profile List */}
        <div className="flex flex-col gap-2.5 max-h-[420px] overflow-y-auto pr-1">
          {profiles.map((profile) => {
            const isSelected = profile.id === selectedProfileId;
            const isActive = profile.id === activeTargetProfileId;

            return (
              <div
                key={profile.id}
                onClick={() => onSelectProfile(profile.id)}
                className={`group relative p-3 rounded-xl border text-left cursor-pointer transition-all duration-200 flex flex-col gap-1.5 ${
                  isSelected
                    ? 'bg-gradient-to-br from-indigo-950/70 to-slate-900/90 border-indigo-500/60 shadow-lg shadow-indigo-500/10'
                    : 'bg-slate-950/40 border-slate-800/70 hover:bg-slate-800/40 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-slate-100 group-hover:text-white truncate">
                    {profile.name}
                  </span>
                  {isActive ? (
                    <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      目標使用中
                    </span>
                  ) : (
                    profile.isDefault && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        預設
                      </span>
                    )
                  )}
                </div>

                <p className="text-[11px] text-slate-400 line-clamp-1">
                  {profile.description || '無描述說明'}
                </p>

                <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
                  <span>包含 {profile.skills.length} 個技能</span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenEditProfile(profile);
                      }}
                      className="p-1 hover:text-indigo-300 transition"
                      title="配置別名與技能"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                    </button>
                    {!profile.isDefault && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteProfile(profile.id);
                        }}
                        className="p-1 hover:text-rose-400 transition"
                        title="刪除此 Profile"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Apply Action Box */}
        <div className="mt-4 pt-3 border-t border-slate-800/80">
          <button
            onClick={() => onApplyProfile(selectedProfileId)}
            disabled={isApplying}
            className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition duration-200 shadow-xl ${
              isCurrentlyActiveInTarget
                ? 'bg-slate-800/80 text-emerald-400 border border-emerald-500/40 hover:bg-slate-800'
                : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white hover:from-indigo-500 hover:to-pink-500 shadow-indigo-500/25'
            } disabled:opacity-50`}
          >
            <Zap className={`w-4 h-4 ${isApplying ? 'animate-bounce text-amber-300' : ''}`} />
            <span>
              {isApplying
                ? '正在建立 NTFS Junction...'
                : isCurrentlyActiveInTarget
                ? '重新同步套用目前情境'
                : `一鍵套用【${currentProfile?.name || '此情境'}】`}
            </span>
          </button>
          <p className="text-[10px] text-slate-500 text-center mt-2">
            採用 Windows 免管理員權限 Junction 快速抽換連結
          </p>
        </div>
      </div>
    </aside>
  );
};
