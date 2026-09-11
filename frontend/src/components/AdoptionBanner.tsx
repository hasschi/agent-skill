import React from 'react';
import { ShieldAlert, ArrowRight } from 'lucide-react';

interface AdoptionBannerProps {
  unmanagedCount: number;
  targetName: string;
  onAdoptAll: () => void;
  isAdopting: boolean;
}

export const AdoptionBanner: React.FC<AdoptionBannerProps> = ({
  unmanagedCount,
  targetName,
  onAdoptAll,
  isAdopting,
}) => {
  if (unmanagedCount <= 0) return null;

  return (
    <div className="max-w-7xl mx-auto w-full px-6 pt-6">
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-indigo-500/10 p-5 backdrop-blur-xl shadow-xl shadow-amber-500/5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0 border border-amber-500/30">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-amber-200">
                偵測到接管前已安裝的技能：在【{targetName}】發現 {unmanagedCount} 個原生實體資料夾
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                為了避免覆蓋遺失，系統會將這些技能完整複製至專案中心庫（作為本機來源）並自動轉為 Junction 鏈接，確保 Agent 功能毫秒無中斷！
              </p>
            </div>
          </div>
          <button
            onClick={onAdoptAll}
            disabled={isAdopting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/25 transition duration-200 shrink-0 disabled:opacity-50"
          >
            <span>{isAdopting ? '正在安全複製並轉移...' : '立即安全備份並納管'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
