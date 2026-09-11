import React from 'react';
import type { AdoptScanResult, TargetEnvironment } from '../types';
import { X, ShieldAlert, ShieldCheck, Link2, Folder, ArrowRight } from 'lucide-react';

interface ScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: TargetEnvironment | undefined;
  scanResults: AdoptScanResult[];
  onAdoptAll: () => Promise<void>;
  isAdopting: boolean;
  onRefreshScan: () => void;
}

export const ScanModal: React.FC<ScanModalProps> = ({
  isOpen,
  onClose,
  target,
  scanResults,
  onAdoptAll,
  isAdopting,
  onRefreshScan,
}) => {
  if (!isOpen || !target) return null;

  const unmanagedList = scanResults.filter((s) => !s.isLink && !s.alreadyManaged);
  const managedLinks = scanResults.filter((s) => s.isLink && s.alreadyManaged);
  const otherLinks = scanResults.filter((s) => s.isLink && !s.alreadyManaged);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">目標目錄狀態檢測與接管</h2>
              <p className="text-xs text-slate-400 font-mono truncate max-w-md">
                {target.targetPath}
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

        {/* Content */}
        <div className="mt-4 flex flex-col gap-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col">
              <span className="text-[11px] text-amber-300 font-semibold">待接管原生技能</span>
              <span className="text-xl font-bold text-amber-400 mt-1">{unmanagedList.length}</span>
            </div>
            <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex flex-col">
              <span className="text-[11px] text-indigo-300 font-semibold">本系統管理 Junction</span>
              <span className="text-xl font-bold text-indigo-400 mt-1">{managedLinks.length}</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-800/40 border border-slate-700/50 flex flex-col">
              <span className="text-[11px] text-slate-400 font-semibold">其他外部連結</span>
              <span className="text-xl font-bold text-slate-300 mt-1">{otherLinks.length}</span>
            </div>
          </div>

          {/* Action Bar */}
          {unmanagedList.length > 0 && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-transparent border border-amber-500/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-amber-200">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  發現 {unmanagedList.length} 個原生實體資料夾，接管後將複製至專案中心庫並轉為 Junction！
                </span>
              </div>
              <button
                onClick={onAdoptAll}
                disabled={isAdopting}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-lg shadow-amber-500/20 shrink-0 disabled:opacity-50"
              >
                <span>{isAdopting ? '處理中...' : '立即接管全部'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Detailed Item List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300">項目清單 ({scanResults.length})</span>
              <button
                onClick={onRefreshScan}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 transition"
              >
                重新整理掃描
              </button>
            </div>

            <div className="flex flex-col gap-1.5 max-h-[320px] overflow-y-auto pr-1">
              {scanResults.length > 0 ? (
                scanResults.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/80 text-xs"
                  >
                    <div className="flex items-center gap-2 truncate">
                      {item.isLink ? (
                        <Link2 className="w-4 h-4 text-indigo-400 shrink-0" />
                      ) : (
                        <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      <span className="font-semibold text-slate-200 truncate">{item.folderName}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.isLink ? (
                        item.alreadyManaged ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            已納管 Junction
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                            外部 Link
                          </span>
                        )
                      ) : item.alreadyManaged ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300">
                          中心庫已備份
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                          原生實體 (待接管)
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  目前目標目錄為空或無項目。
                </div>
              )}
            </div>
          </div>

          {/* Footer Close */}
          <div className="flex justify-end pt-3 border-t border-slate-800">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 transition"
            >
              關閉視窗
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
