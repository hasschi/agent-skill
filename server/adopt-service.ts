import fs from 'fs-extra';
import path from 'path';
import { store, PATHS } from './store';
import { AdoptScanResult, SkillItem } from './types';

export class AdoptService {
  /**
   * 掃描目標 Agent 目錄，列出所有項目並分析其狀態（實體資料夾、Junction/Symlink、是否已受管）
   */
  async scanTarget(targetPath: string): Promise<AdoptScanResult[]> {
    if (!(await fs.pathExists(targetPath))) {
      return [];
    }

    const entries = await fs.readdir(targetPath);
    const results: AdoptScanResult[] = [];

    for (const entry of entries) {
      // 略過系統備份資料夾或隱藏檔
      if (entry.startsWith('.') || entry.includes('.backup-')) {
        continue;
      }

      const fullPath = path.join(targetPath, entry);
      try {
        const stat = await fs.lstat(fullPath);

        if (stat.isSymbolicLink()) {
          // 已經是 Symlink / Junction
          const linkTarget = await fs.readlink(fullPath).catch(() => '');
          const normalizedTarget = path.resolve(linkTarget);
          const normalizedVault = path.resolve(PATHS.vault);
          const isManagedByVault = normalizedTarget.startsWith(normalizedVault);

          results.push({
            folderName: entry,
            fullPath,
            isLink: true,
            linkTarget,
            alreadyManaged: isManagedByVault,
          });
        } else if (stat.isDirectory()) {
          // 實體原生資料夾（接管前已安裝的技能）
          const existingSkillId = `local_imported__${entry}`;
          const isRegistered = !!store.getSkill(existingSkillId);

          results.push({
            folderName: entry,
            fullPath,
            isLink: false,
            alreadyManaged: isRegistered,
          });
        }
      } catch (err) {
        console.warn(`[AdoptService] 無法讀取 ${fullPath} 的狀態:`, err);
      }
    }

    return results;
  }

  /**
   * 接管單一未受管實體目錄：複製到 vault/local_imported，登錄資料庫，並安全轉為 Junction
   */
  async adoptFolder(
    targetPath: string,
    folderName: string,
    addToProfileId: string = 'default'
  ): Promise<{ success: boolean; message: string; skill?: SkillItem }> {
    const srcPath = path.join(targetPath, folderName);

    if (!(await fs.pathExists(srcPath))) {
      return { success: false, message: `路徑不存在: ${srcPath}` };
    }

    const stat = await fs.lstat(srcPath);
    if (stat.isSymbolicLink()) {
      return { success: false, message: `此項目已經是連結，無需接管複製: ${folderName}` };
    }

    // 1. 目的地規劃
    const destRelative = path.join('vault', 'local_imported', folderName).replace(/\\/g, '/');
    const destFullPath = path.resolve(PATHS.root, destRelative);

    await fs.ensureDir(path.dirname(destFullPath));

    // 2. 複製實體檔案到中心庫
    if (!(await fs.pathExists(destFullPath))) {
      await fs.copy(srcPath, destFullPath);
    }

    // 3. 解析內部 SKILL.md 取得技能簡介與標籤（若存在）
    let description = '從本機目標目錄安全接管的原生技能';
    const skillMdPath = path.join(destFullPath, 'SKILL.md');
    if (await fs.pathExists(skillMdPath)) {
      try {
        const content = await fs.readFile(skillMdPath, 'utf-8');
        const descMatch = content.match(/description:\s*(.+)/i) || content.match(/^#\s+(.+)/m);
        if (descMatch && descMatch[1]) {
          description = descMatch[1].trim();
        }
      } catch (e) {
        // 忽略解析錯誤
      }
    }

    // 4. 登錄到資料庫
    const skillId = `local_imported__${folderName}`;
    const now = new Date().toISOString();
    const skillItem: SkillItem = {
      id: skillId,
      name: folderName,
      displayName: folderName,
      sourceType: 'local_imported',
      description,
      vaultPath: destRelative,
      originalPath: srcPath,
      tags: ['local', 'imported'],
      category: 'Local Imported',
      createdAt: now,
      updatedAt: now,
    };

    await store.saveSkill(skillItem);

    // 5. 加入指定 Profile (例如 default)
    const profile = store.getProfile(addToProfileId);
    if (profile && !profile.skills.some((s) => s.skillId === skillId)) {
      profile.skills.push({ skillId });
      await store.saveProfile(profile);
    }

    // 6. 安全轉換為 Junction：先將原目錄更名備份，再建立 Junction 指向中心庫
    const backupPath = path.join(targetPath, `${folderName}.backup-${Date.now()}`);
    await fs.move(srcPath, backupPath);

    try {
      // 建立 Windows 免管理員權限的 Directory Junction
      await fs.symlink(destFullPath, srcPath, 'junction');
      // 成功建立後，可將暫存備份移除（或保留，此處確認 link 正常後移除備份）
      await fs.remove(backupPath);
    } catch (err: any) {
      // 若失敗則還原備份
      await fs.move(backupPath, srcPath);
      return {
        success: false,
        message: `建立 Junction 失敗，已還原原實體目錄: ${err?.message || err}`,
      };
    }

    return {
      success: true,
      message: `成功接管並遷移技能 [${folderName}] 至中心庫！`,
      skill: skillItem,
    };
  }

  /**
   * 一鍵接管目標目錄下所有未納管的實體目錄
   */
  async adoptAll(
    targetPath: string,
    addToProfileId: string = 'default'
  ): Promise<{ total: number; adopted: number; errors: string[] }> {
    const scanList = await this.scanTarget(targetPath);
    const unmanaged = scanList.filter((item) => !item.isLink && !item.alreadyManaged);

    let adopted = 0;
    const errors: string[] = [];

    for (const item of unmanaged) {
      const res = await this.adoptFolder(targetPath, item.folderName, addToProfileId);
      if (res.success) {
        adopted++;
      } else {
        errors.push(`${item.folderName}: ${res.message}`);
      }
    }

    return { total: unmanaged.length, adopted, errors };
  }
}

export const adoptService = new AdoptService();
