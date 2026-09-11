import React, { useState, useEffect } from 'react';
import type { Profile, SkillItem, ProfileSkill } from '../types';
import { X, AlertTriangle, Layers, Save } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile | null;
  allSkills: SkillItem[];
  onSave: (data: { id?: string; name: string; description: string; skills: ProfileSkill[] }) => Promise<void>;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  allSkills,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [skillsConfig, setSkillsConfig] = useState<ProfileSkill[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setDescription(profile.description);
      setSkillsConfig([...profile.skills]);
    } else {
      setName('');
      setDescription('');
      setSkillsConfig([]);
    }
  }, [profile, isOpen]);

  if (!isOpen) return null;

  // 計算每個技能的有效名稱並檢查碰撞
  const getEffectiveName = (skillId: string, alias?: string) => {
    if (alias && alias.trim()) return alias.trim();
    const skill = allSkills.find((s) => s.id === skillId);
    if (!skill) return skillId;
    if (skill.sourceType === 'local_imported') return skill.name;
    if (skill.sourceType === 'custom') return `custom--${skill.name}`;
    return `upstream--${skill.name}`;
  };

  // 衝突檢查
  const nameOccurrences: Record<string, number> = {};
  skillsConfig.forEach((s) => {
    const eff = getEffectiveName(s.skillId, s.alias);
    nameOccurrences[eff] = (nameOccurrences[eff] || 0) + 1;
  });
  const hasConflict = Object.values(nameOccurrences).some((count) => count > 1);

  const handleAliasChange = (skillId: string, newAlias: string) => {
    setSkillsConfig((prev) =>
      prev.map((s) => (s.skillId === skillId ? { ...s, alias: newAlias } : s))
    );
  };

  const handleRemoveSkill = (skillId: string) => {
    setSkillsConfig((prev) => prev.filter((s) => s.skillId !== skillId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || hasConflict) return;

    setIsSubmitting(true);
    try {
      await onSave({
        id: profile?.id,
        name: name.trim(),
        description: description.trim(),
        skills: skillsConfig,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {profile ? `編輯情境: ${profile.name}` : '建立新情境 Profile'}
              </h2>
              <p className="text-xs text-slate-400">
                配置此情境包含的技能與目標 Agent 目錄的 Alias 別名
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                情境名稱 <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如: 全端開發 / 數據工程"
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">情境說明</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="此情境適用的任務與場景"
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Conflict Warning */}
          {hasConflict && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>
                偵測到目標連結名稱發生衝突！有兩個或以上技能產生相同的資料夾名稱，請為衝突項目自訂不同的 Alias 別名。
              </span>
            </div>
          )}

          {/* Skills Configuration List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300">
                包含的技能清單 ({skillsConfig.length})
              </span>
              <span className="text-[11px] text-slate-500">
                可為各技能指定在 Agent 目錄顯示的別名 (Alias)
              </span>
            </div>

            <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
              {skillsConfig.length > 0 ? (
                skillsConfig.map((item) => {
                  const skill = allSkills.find((s) => s.id === item.skillId);
                  const effectiveName = getEffectiveName(item.skillId, item.alias);
                  const isConflicted = nameOccurrences[effectiveName] > 1;

                  return (
                    <div
                      key={item.skillId}
                      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-2.5 rounded-xl border ${
                        isConflicted
                          ? 'bg-rose-950/30 border-rose-500/60'
                          : 'bg-slate-950/40 border-slate-800/80'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-200 truncate">
                            {skill?.displayName || skill?.name || item.skillId}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            {skill?.sourceType}
                          </span>
                        </div>
                        <span className="text-[10px] text-cyan-400 font-mono">
                          目標名稱: {effectiveName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                          type="text"
                          value={item.alias || ''}
                          onChange={(e) => handleAliasChange(item.skillId, e.target.value)}
                          placeholder="自訂別名 (選填)"
                          className={`w-36 bg-slate-900 border rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none ${
                            isConflicted
                              ? 'border-rose-500 text-rose-300'
                              : 'border-slate-700 focus:border-indigo-500'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(item.skillId)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                          title="移出此情境"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  尚未加入任何技能。您可以在主畫面的技能卡片中直接勾選以加入此情境。
                </div>
              )}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 bg-slate-800/50 hover:bg-slate-800 transition"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isSubmitting || hasConflict}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition shadow-lg shadow-indigo-500/20 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? '儲存中...' : '儲存 Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
