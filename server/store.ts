import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { SkillItem, Profile, TargetEnvironment } from './types';

const ROOT_DIR = process.cwd();
const DATA_DIR = path.join(ROOT_DIR, 'data');
const VAULT_DIR = path.join(ROOT_DIR, 'vault');

export const PATHS = {
  root: ROOT_DIR,
  data: DATA_DIR,
  vault: VAULT_DIR,
  vaultUpstream: path.join(VAULT_DIR, 'upstream'),
  vaultCustom: path.join(VAULT_DIR, 'custom'),
  vaultImported: path.join(VAULT_DIR, 'local_imported'),
  skillsJson: path.join(DATA_DIR, 'skills.json'),
  profilesJson: path.join(DATA_DIR, 'profiles.json'),
  targetsJson: path.join(DATA_DIR, 'targets.json'),
};

export class Store {
  private skills: Record<string, SkillItem> = {};
  private profiles: Record<string, Profile> = {};
  private targets: Record<string, TargetEnvironment> = {};

  async init(): Promise<void> {
    // 確保所有儲存與 vault 目錄存在
    await fs.ensureDir(PATHS.data);
    await fs.ensureDir(PATHS.vaultUpstream);
    await fs.ensureDir(PATHS.vaultCustom);
    await fs.ensureDir(PATHS.vaultImported);

    // 載入 Skills
    if (await fs.pathExists(PATHS.skillsJson)) {
      this.skills = await fs.readJson(PATHS.skillsJson);
    } else {
      this.skills = {};
      await this.saveSkills();
    }

    // 載入 Targets
    if (await fs.pathExists(PATHS.targetsJson)) {
      this.targets = await fs.readJson(PATHS.targetsJson);
    } else {
      // 預設建立當前使用者環境已偵測到的 .gemini/skills 與專案 .agents/skills
      const defaultGeminiSkills = path.join(os.homedir(), '.gemini', 'skills');
      const defaultWorkspaceSkills = path.join(ROOT_DIR, '.agents', 'skills');

      this.targets = {
        'gemini-global': {
          id: 'gemini-global',
          name: 'Antigravity / Gemini 全局 Skills',
          targetPath: defaultGeminiSkills,
          activeProfileId: 'default',
          lastSyncedAt: null,
        },
        'workspace-local': {
          id: 'workspace-local',
          name: '目前專案工作區 Skills (.agents)',
          targetPath: defaultWorkspaceSkills,
          activeProfileId: null,
          lastSyncedAt: null,
        },
      };
      await this.saveTargets();
    }

    // 載入 Profiles
    if (await fs.pathExists(PATHS.profilesJson)) {
      this.profiles = await fs.readJson(PATHS.profilesJson);
    } else {
      this.profiles = {
        default: {
          id: 'default',
          name: '預設標準情境',
          description: '系統預設配置，包含所有已接管與自訂核心技能',
          isDefault: true,
          skills: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        coding: {
          id: 'coding',
          name: '全端開發專用',
          description: '精準專注於程式撰寫、重構與除錯的技能情境',
          isDefault: false,
          skills: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
      await this.saveProfiles();
    }
  }

  // --- Skills 操作 ---
  getSkills(): SkillItem[] {
    return Object.values(this.skills);
  }

  getSkill(id: string): SkillItem | undefined {
    return this.skills[id];
  }

  async saveSkill(skill: SkillItem): Promise<void> {
    this.skills[skill.id] = skill;
    await this.saveSkills();
  }

  async deleteSkill(id: string): Promise<boolean> {
    if (!this.skills[id]) return false;
    const skill = this.skills[id];
    delete this.skills[id];
    await this.saveSkills();

    // 同步從各 Profile 中移除此 skill
    for (const p of Object.values(this.profiles)) {
      p.skills = p.skills.filter((s) => s.skillId !== id);
    }
    await this.saveProfiles();

    // 刪除實體檔案（如果在 vault 內）
    const fullVaultPath = path.resolve(ROOT_DIR, skill.vaultPath);
    if (await fs.pathExists(fullVaultPath)) {
      await fs.remove(fullVaultPath);
    }
    return true;
  }

  private async saveSkills(): Promise<void> {
    await fs.writeJson(PATHS.skillsJson, this.skills, { spaces: 2 });
  }

  // --- Profiles 操作 ---
  getProfiles(): Profile[] {
    return Object.values(this.profiles);
  }

  getProfile(id: string): Profile | undefined {
    return this.profiles[id];
  }

  async saveProfile(profile: Profile): Promise<void> {
    this.profiles[profile.id] = profile;
    await this.saveProfiles();
  }

  async deleteProfile(id: string): Promise<boolean> {
    if (!this.profiles[id] || this.profiles[id].isDefault) return false;
    delete this.profiles[id];
    await this.saveProfiles();
    return true;
  }

  private async saveProfiles(): Promise<void> {
    await fs.writeJson(PATHS.profilesJson, this.profiles, { spaces: 2 });
  }

  // --- Targets 操作 ---
  getTargets(): TargetEnvironment[] {
    return Object.values(this.targets);
  }

  getTarget(id: string): TargetEnvironment | undefined {
    return this.targets[id];
  }

  async saveTarget(target: TargetEnvironment): Promise<void> {
    this.targets[target.id] = target;
    await this.saveTargets();
  }

  private async saveTargets(): Promise<void> {
    await fs.writeJson(PATHS.targetsJson, this.targets, { spaces: 2 });
  }
}

export const store = new Store();
