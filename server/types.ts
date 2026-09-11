export type SkillSourceType = 'upstream' | 'custom' | 'local_imported';

export interface SkillItem {
  id: string; // 唯一鍵，如 local_imported__my-skill 或 upstream__openai__skill
  name: string; // 技能目錄名稱
  displayName: string; // 顯示名稱
  sourceType: SkillSourceType;
  description: string;
  vaultPath: string; // 位於中心庫的相對路徑，如 vault/local_imported/my-skill
  upstreamUrl?: string; // 上游來源 URL（若是 upstream）
  originalPath?: string; // 接管前原始目標路徑（若是 local_imported）
  tags: string[];
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileSkill {
  skillId: string;
  alias?: string; // 自訂目標環境顯現名稱，若無則採用複合鍵
}

export interface Profile {
  id: string;
  name: string;
  description: string;
  isDefault?: boolean;
  skills: ProfileSkill[];
  createdAt: string;
  updatedAt: string;
}

export interface TargetEnvironment {
  id: string;
  name: string;
  targetPath: string; // 本機路徑，如 C:\Users\xxx\.gemini\skills
  activeProfileId: string | null;
  lastSyncedAt: string | null;
}

export interface AdoptScanResult {
  folderName: string;
  fullPath: string;
  isLink: boolean; // 是否已經是 Junction/Symlink
  linkTarget?: string; // 若是 Link，指向的實體路徑
  alreadyManaged: boolean; // 是否已經在中心庫被納管
}
