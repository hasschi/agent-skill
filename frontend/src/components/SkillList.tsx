import React, { useState } from 'react';
import type { SkillItem, SkillSourceType, Profile } from '../types';
import { SkillCard } from './SkillCard';
import { Search, Filter, CheckSquare } from 'lucide-react';

interface SkillListProps {
  skills: SkillItem[];
  currentProfile: Profile | undefined;
  onToggleSkillInProfile: (skillId: string) => void;
  onDeleteSkill: (skillId: string) => void;
}

export const SkillList: React.FC<SkillListProps> = ({
  skills,
  currentProfile,
  onToggleSkillInProfile,
  onDeleteSkill,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSource, setSelectedSource] = useState<SkillSourceType | 'all'>('all');
  const [onlySelectedInProfile, setOnlySelectedInProfile] = useState(false);

  // 取得目前 Profile 中選中的 skillId set
  const selectedSkillIds = new Set(currentProfile?.skills.map((s) => s.skillId) || []);

  // 取得目前 Profile 中指定技能的 alias
  const getSkillAlias = (skillId: string) => {
    return currentProfile?.skills.find((s) => s.skillId === skillId)?.alias;
  };

  // 篩選技能清單
  const filteredSkills = skills.filter((skill) => {
    if (selectedSource !== 'all' && skill.sourceType !== selectedSource) {
      return false;
    }
    if (onlySelectedInProfile && !selectedSkillIds.has(skill.id)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = skill.name.toLowerCase().includes(q);
      const matchDisplay = skill.displayName.toLowerCase().includes(q);
      const matchDesc = skill.description?.toLowerCase().includes(q);
      const matchTag = skill.tags?.some((t) => t.toLowerCase().includes(q));
      if (!matchName && !matchDisplay && !matchDesc && !matchTag) return false;
    }
    return true;
  });

  return (
    <div className="flex-1 flex flex-col gap-4">
      {/* Search & Filter Toolbar */}
      <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 backdrop-blur-xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋技能名稱、標籤或說明..."
            className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/80 transition"
          />
        </div>

        {/* Source Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto p-1 bg-slate-950/40 border border-slate-800/80 rounded-xl">
          <button
            onClick={() => setSelectedSource('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              selectedSource === 'all'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            全部 ({skills.length})
          </button>
          <button
            onClick={() => setSelectedSource('local_imported')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              selectedSource === 'local_imported'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-purple-300'
            }`}
          >
            本機已接管 ({skills.filter((s) => s.sourceType === 'local_imported').length})
          </button>
          <button
            onClick={() => setSelectedSource('upstream')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              selectedSource === 'upstream'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'text-slate-400 hover:text-cyan-300'
            }`}
          >
            上游開源 ({skills.filter((s) => s.sourceType === 'upstream').length})
          </button>
          <button
            onClick={() => setSelectedSource('custom')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              selectedSource === 'custom'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            自訂 ({skills.filter((s) => s.sourceType === 'custom').length})
          </button>
        </div>

        {/* Only Selected Filter Toggle */}
        <button
          onClick={() => setOnlySelectedInProfile(!onlySelectedInProfile)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition shrink-0 ${
            onlySelectedInProfile
              ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50'
              : 'bg-slate-950/40 text-slate-400 border-slate-800 hover:text-slate-200'
          }`}
        >
          <CheckSquare className="w-3.5 h-3.5" />
          <span>僅顯示本情境勾選項 ({selectedSkillIds.size})</span>
        </button>
      </div>

      {/* Grid of Skill Cards */}
      {filteredSkills.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSkills.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              isSelectedInProfile={selectedSkillIds.has(skill.id)}
              onToggleInProfile={onToggleSkillInProfile}
              onDeleteSkill={onDeleteSkill}
              alias={getSkillAlias(skill.id)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-slate-800/60 flex items-center justify-center text-slate-500">
            <Filter className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-300">沒有符合條件的技能</h3>
          <p className="text-xs text-slate-500 max-w-sm">
            請嘗試調整搜尋字串，或切換來源篩選分頁。您也可以點擊右上角「新增自訂技能」或「同步上游來源」。
          </p>
        </div>
      )}
    </div>
  );
};
