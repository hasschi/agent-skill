import fs from 'fs-extra';
import path from 'path';
import { store, PATHS } from './store';
import { Profile, SkillItem, TargetEnvironment } from './types';

export interface ApplyResult {
  success: boolean;
  message: string;
  appliedCount: number;
  removedLinks: string[];
  createdLinks: string[];
  conflicts?: string[];
}

export class LinkEngine {
  /**
   * 計算一個技能在目標目錄中的有效名稱（避免重覆命名）
   */
  resolveEffectiveName(skill: SkillItem, alias?: string): string {
    if (alias && alias.trim().length > 0) {
      return alias.trim();
    }

    // 若為本機接管的技能，預設維持原名以確保 Agent 既有習慣不中斷
    if (skill.sourceType === 'local_imported') {
      return skill.name;
    }

    // 若為自訂技能
    if (skill.sourceType === 'custom') {
      return `custom--${skill.name}`;
    }

    // 若為外部上游技能，預設使用複合鍵 upstream--{name}
    return `upstream--${skill.name}`;
  }

  /**
   * 檢驗 Profile 內部是否存在命名碰撞衝突
   */
  detectConflicts(profile: Profile): { hasConflict: boolean; conflicts: Record<string, string[]> } {
    const nameMap: Record<string, string[]> = {};

    for (const item of profile.skills) {
      const skill = store.getSkill(item.skillId);
      if (!skill) continue;

      const effectiveName = this.resolveEffectiveName(skill, item.alias);
      if (!nameMap[effectiveName]) {
        nameMap[effectiveName] = [];
      }
      nameMap[effectiveName].push(skill.displayName || skill.name);
    }

    const conflicts: Record<string, string[]> = {};
    let hasConflict = false;

    for (const [name, skillList] of Object.entries(nameMap)) {
      if (skillList.length > 1) {
        conflicts[name] = skillList;
        hasConflict = true;
      }
    }

    return { hasConflict, conflicts };
  }

  /**
   * 將 Profile 套用至目標 Agent 目錄（建立/替換 Junction）
   */
  async applyProfileToTarget(profileId: string, targetId: string): Promise<ApplyResult> {
    const profile = store.getProfile(profileId);
    if (!profile) {
      return { success: false, message: `找不到 Profile: ${profileId}`, appliedCount: 0, removedLinks: [], createdLinks: [] };
    }

    const target = store.getTarget(targetId);
    if (!target) {
      return { success: false, message: `找不到目標環境: ${targetId}`, appliedCount: 0, removedLinks: [], createdLinks: [] };
    }

    // 1. 衝突檢測
    const { hasConflict, conflicts } = this.detectConflicts(profile);
    if (hasConflict) {
      const conflictMsgs = Object.entries(conflicts).map(
        ([name, skills]) => `名稱 [${name}] 被多個技能同時使用: ${skills.join(', ')}`
      );
      return {
        success: false,
        message: '套用失敗：存在同名衝突，請於 Profile 內為技能設定不同 Alias 別名！',
        appliedCount: 0,
        removedLinks: [],
        createdLinks: [],
        conflicts: conflictMsgs,
      };
    }

    await fs.ensureDir(target.targetPath);

    // 2. 清理目標目錄中屬於本系統中心庫的既有 Junction 連結（保護非本系統的實體目錄）
    const removedLinks: string[] = [];
    const entries = await fs.readdir(target.targetPath);
    const normalizedVault = path.resolve(PATHS.vault).toLowerCase();

    for (const entry of entries) {
      const itemPath = path.join(target.targetPath, entry);
      try {
        const stat = await fs.lstat(itemPath);
        if (stat.isSymbolicLink()) {
          const linkTarget = await fs.readlink(itemPath).catch(() => '');
          const normalizedTarget = path.resolve(linkTarget).toLowerCase();

          // 僅移除指向我們 vault 的 Junction
          if (normalizedTarget.startsWith(normalizedVault)) {
            await fs.unlink(itemPath);
            removedLinks.push(entry);
          }
        }
      } catch (e) {
        // 忽略單一項目錯誤
      }
    }

    // 3. 逐一建立新 Junction
    const createdLinks: string[] = [];
    for (const item of profile.skills) {
      const skill = store.getSkill(item.skillId);
      if (!skill) continue;

      const effectiveName = this.resolveEffectiveName(skill, item.alias);
      const linkPath = path.join(target.targetPath, effectiveName);
      const vaultFullPath = path.resolve(PATHS.root, skill.vaultPath);

      // 若技能實體不存在於 vault，先建立基本資料夾與 SKILL.md
      if (!(await fs.pathExists(vaultFullPath))) {
        await fs.ensureDir(vaultFullPath);
        const defaultSkillMd = `# ${skill.displayName || skill.name}\n\n${skill.description || '自訂技能'}\n`;
        await fs.writeFile(path.join(vaultFullPath, 'SKILL.md'), defaultSkillMd, 'utf-8');
      }

      // 檢查目標位置是否已有非符號連結的實體目錄佔用
      if (await fs.pathExists(linkPath)) {
        const stat = await fs.lstat(linkPath);
        if (!stat.isSymbolicLink()) {
          // 目標已有非 link 的實體檔案，不可粗暴覆蓋，改用前綴保護
          const safeName = `managed--${effectiveName}`;
          const safeLinkPath = path.join(target.targetPath, safeName);
          await fs.symlink(vaultFullPath, safeLinkPath, 'junction');
          createdLinks.push(safeName);
          continue;
        }
      }

      await fs.symlink(vaultFullPath, linkPath, 'junction');
      createdLinks.push(effectiveName);
    }

    // 4. 更新目標環境狀態
    target.activeProfileId = profileId;
    target.lastSyncedAt = new Date().toISOString();
    await store.saveTarget(target);

    return {
      success: true,
      message: `成功將情境 [${profile.name}] 套用至 [${target.name}]！`,
      appliedCount: createdLinks.length,
      removedLinks,
      createdLinks,
    };
  }
}

export const linkEngine = new LinkEngine();
