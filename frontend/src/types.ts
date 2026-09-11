export type SkillSourceType = 'upstream' | 'custom' | 'local_imported';

export interface SkillItem {
  id: string;
  name: string;
  displayName: string;
  sourceType: SkillSourceType;
  description: string;
  vaultPath: string;
  upstreamUrl?: string;
  originalPath?: string;
  tags: string[];
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileSkill {
  skillId: string;
  alias?: string;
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
  targetPath: string;
  activeProfileId: string | null;
  lastSyncedAt: string | null;
}

export interface AdoptScanResult {
  folderName: string;
  fullPath: string;
  isLink: boolean;
  linkTarget?: string;
  alreadyManaged: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}
