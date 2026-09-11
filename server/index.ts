import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs-extra';
import { store, PATHS } from './store';
import { adoptService } from './adopt-service';
import { linkEngine } from './link-engine';
import { syncService } from './sync-service';
import { SkillItem, Profile, TargetEnvironment } from './types';

const app = express();
const PORT = process.env.PORT || 3333;

app.use(cors());
app.use(express.json());

// 靜態託管前端 UI 頁面
const WEB_DIR = path.join(PATHS.root, 'web');
app.use(express.static(WEB_DIR));

// --- API 路由 ---

// 1. 系統狀態
app.get('/api/status', (req, res) => {
  const skills = store.getSkills();
  const profiles = store.getProfiles();
  const targets = store.getTargets();

  res.json({
    status: 'online',
    skillsCount: skills.length,
    profilesCount: profiles.length,
    targetsCount: targets.length,
    uptime: process.uptime(),
  });
});

// 2. 技能 API
app.get('/api/skills', (req, res) => {
  const { sourceType, category, q } = req.query;
  let list = store.getSkills();

  if (sourceType) {
    list = list.filter((s) => s.sourceType === sourceType);
  }
  if (category) {
    list = list.filter((s) => s.category === category);
  }
  if (q && typeof q === 'string') {
    const search = q.toLowerCase();
    list = list.filter(
      (s) =>
        s.name.toLowerCase().includes(search) ||
        s.displayName.toLowerCase().includes(search) ||
        s.description.toLowerCase().includes(search) ||
        s.tags.some((t) => t.toLowerCase().includes(search))
    );
  }

  res.json({ success: true, data: list });
});

// 建立自訂技能
app.post('/api/skills', async (req, res) => {
  try {
    const { name, displayName, description, category, tags, skillContent } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: '技能名稱為必填項目' });
    }

    const cleanName = name.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const skillId = `custom__${cleanName}`;

    if (store.getSkill(skillId)) {
      return res.status(400).json({ success: false, message: '已存在相同 ID 的自訂技能' });
    }

    const vaultRelative = path.join('vault', 'custom', cleanName).replace(/\\/g, '/');
    const vaultFull = path.resolve(PATHS.root, vaultRelative);

    await fs.ensureDir(vaultFull);
    const content = skillContent || `# ${displayName || cleanName}\n\n${description || '自訂技能說明'}\n`;
    await fs.writeFile(path.join(vaultFull, 'SKILL.md'), content, 'utf-8');

    const now = new Date().toISOString();
    const item: SkillItem = {
      id: skillId,
      name: cleanName,
      displayName: displayName || cleanName,
      sourceType: 'custom',
      description: description || '使用者自訂技能',
      vaultPath: vaultRelative,
      tags: Array.isArray(tags) ? tags : ['custom'],
      category: category || 'Custom',
      createdAt: now,
      updatedAt: now,
    };

    await store.saveSkill(item);

    // 預設加入 default profile
    const defProfile = store.getProfile('default');
    if (defProfile) {
      defProfile.skills.push({ skillId });
      await store.saveProfile(defProfile);
    }

    res.json({ success: true, message: '自訂技能已建立', data: item });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 刪除技能
app.delete('/api/skills/:id', async (req, res) => {
  const success = await store.deleteSkill(req.params.id);
  if (!success) {
    return res.status(404).json({ success: false, message: '找不到欲刪除的技能' });
  }
  res.json({ success: true, message: '技能已刪除' });
});

// 3. Profile API
app.get('/api/profiles', (req, res) => {
  res.json({ success: true, data: store.getProfiles() });
});

app.post('/api/profiles', async (req, res) => {
  try {
    const { name, description, skills } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Profile 名稱為必填' });
    }

    const id = name.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') + '-' + Date.now().toString().slice(-4);
    const now = new Date().toISOString();

    const newProfile: Profile = {
      id,
      name,
      description: description || '',
      skills: Array.isArray(skills) ? skills : [],
      createdAt: now,
      updatedAt: now,
    };

    await store.saveProfile(newProfile);
    res.json({ success: true, message: 'Profile 建立成功', data: newProfile });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.put('/api/profiles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = store.getProfile(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: '找不到 Profile' });
    }

    const { name, description, skills } = req.body;
    if (name) existing.name = name;
    if (description !== undefined) existing.description = description;
    if (Array.isArray(skills)) existing.skills = skills;
    existing.updatedAt = new Date().toISOString();

    await store.saveProfile(existing);
    res.json({ success: true, message: 'Profile 已更新', data: existing });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.delete('/api/profiles/:id', async (req, res) => {
  const success = await store.deleteProfile(req.params.id);
  if (!success) {
    return res.status(400).json({ success: false, message: '無法刪除預設 Profile 或該 Profile 不存在' });
  }
  res.json({ success: true, message: 'Profile 已刪除' });
});

// 一鍵套用 Profile 至目標 Agent 目錄
app.post('/api/profiles/:id/apply', async (req, res) => {
  try {
    const { id } = req.params;
    const { targetId } = req.body;

    const targets = store.getTargets();
    const target = targetId ? store.getTarget(targetId) : targets[0];

    if (!target) {
      return res.status(400).json({ success: false, message: '無可用的目標環境' });
    }

    const result = await linkEngine.applyProfileToTarget(id, target.id);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 4. 目標環境 Target API
app.get('/api/targets', (req, res) => {
  res.json({ success: true, data: store.getTargets() });
});

app.post('/api/targets', async (req, res) => {
  try {
    const { id, name, targetPath } = req.body;
    if (!name || !targetPath) {
      return res.status(400).json({ success: false, message: '名稱與路徑為必填項目' });
    }
    const cleanId = id || name.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const newTarget: TargetEnvironment = {
      id: cleanId,
      name,
      targetPath,
      activeProfileId: null,
      lastSyncedAt: null,
    };
    await store.saveTarget(newTarget);
    res.json({ success: true, data: newTarget });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 掃描目標目錄既有狀態
app.post('/api/targets/:id/scan', async (req, res) => {
  try {
    const target = store.getTarget(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: '找不到該目標環境' });
    }

    const scanResults = await adoptService.scanTarget(target.targetPath);
    res.json({ success: true, data: scanResults });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 一鍵接管目標目錄下所有未納管實體目錄
app.post('/api/targets/:id/adopt', async (req, res) => {
  try {
    const target = store.getTarget(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: '找不到該目標環境' });
    }

    const { profileId } = req.body;
    const result = await adoptService.adoptAll(target.targetPath, profileId || target.activeProfileId || 'default');

    res.json({
      success: true,
      message: `接管完成：發現 ${result.total} 個原生技能，成功接管並複製備份 ${result.adopted} 個！`,
      data: result,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 5. 上游同步 API
app.post('/api/sync', async (req, res) => {
  try {
    const result = await syncService.syncUpstream();
    res.json({
      success: true,
      message: `上游同步完成！共發現 ${result.totalDiscovered} 個技能，新增收錄 ${result.newAdded} 個技能！`,
      data: result,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 前端 SPA 路由回退
app.use((req, res) => {
  res.sendFile(path.join(WEB_DIR, 'index.html'));
});

// 啟動伺服器
async function bootstrap() {
  await store.init();
  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 Agent Skills Manager 本地伺服器已啟動！`);
    console.log(`🌐 控制面板網址: http://localhost:${PORT}`);
    console.log(`📂 資料庫路徑: ${PATHS.data}`);
    console.log(`🏛️ 中心儲存庫: ${PATHS.vault}`);
    console.log(`=======================================================`);
  });
}

bootstrap().catch((err) => {
  console.error('啟動失敗:', err);
});
