import axios from 'axios';
import { store, PATHS } from './store';
import { SkillItem } from './types';
import path from 'path';
import fs from 'fs-extra';

export interface UpstreamSourceConfig {
  id: string;
  name: string;
  url: string;
  type: 'awesome_list' | 'openai_directory' | 'github_repo';
}

export const UPSTREAM_SOURCES: UpstreamSourceConfig[] = [
  {
    id: 'openai_skills',
    name: 'OpenAI 官方技能庫',
    url: 'https://raw.githubusercontent.com/openai/skills/main/README.md',
    type: 'openai_directory',
  },
  {
    id: 'voltagent_awesome',
    name: 'VoltAgent Awesome Agent Skills',
    url: 'https://raw.githubusercontent.com/VoltAgent/awesome-agent-skills/main/README.md',
    type: 'awesome_list',
  },
  {
    id: 'anbeime_skill',
    name: 'Anbeime 開源技能列表',
    url: 'https://raw.githubusercontent.com/anbeime/skill/main/README.md',
    type: 'awesome_list',
  },
];

export class SyncService {
  private async fetchContent(url: string): Promise<string | null> {
    try {
      const { data } = await axios.get(url, { timeout: 15000 });
      return data;
    } catch (error) {
      console.warn(`[SyncService] 獲取上游內容失敗 ${url}:`, (error as Error).message);
      return null;
    }
  }

  private extractGithubRepos(text: string): Set<string> {
    const repos = new Set<string>();
    const pattern = /github\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)/g;
    const blacklist = new Set(['issues', 'pulls', 'discussions', 'actions', 'projects', 'wiki', 'settings']);

    let match;
    while ((match = pattern.exec(text)) !== null) {
      const [_, owner, repo] = match;
      const cleanRepo = repo.replace(/\.git$/, '');
      if (cleanRepo && !blacklist.has(cleanRepo.toLowerCase())) {
        repos.add(`${owner}/${cleanRepo}`);
      }
    }
    return repos;
  }

  private extractOpenAISkills(text: string): Set<string> {
    const repos = new Set<string>();
    const patterns = [
      /skills\/\.system\/([a-zA-Z0-9_-]+)/g,
      /skills\/\.curated\/([a-zA-Z0-9_-]+)/g,
      /skills\/\.experimental\/([a-zA-Z0-9_-]+)/g,
    ];

    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        repos.add(`openai/${match[1]}`);
      }
    }
    return repos;
  }

  /**
   * 執行全面上游抓取並將發現的技能索引儲存至中心庫
   */
  async syncUpstream(): Promise<{ totalDiscovered: number; newAdded: number }> {
    let totalDiscovered = 0;
    let newAdded = 0;
    const now = new Date().toISOString();

    for (const source of UPSTREAM_SOURCES) {
      const content = await this.fetchContent(source.url);
      if (!content) continue;

      const discovered =
        source.type === 'openai_directory'
          ? this.extractOpenAISkills(content)
          : this.extractGithubRepos(content);

      for (const repoId of discovered) {
        if (repoId === 'VoltAgent/awesome-agent-skills' || repoId === 'openai/skills') continue;

        totalDiscovered++;
        const skillName = repoId.split('/').pop() || repoId;
        const skillId = `upstream__${repoId.replace(/\//g, '__')}`;

        // 若已存在則略過
        if (store.getSkill(skillId)) continue;

        const vaultRelative = path.join('vault', 'upstream', repoId.replace(/\//g, '__')).replace(/\\/g, '/');

        const item: SkillItem = {
          id: skillId,
          name: skillName,
          displayName: `${repoId}`,
          sourceType: 'upstream',
          description: `來自上游來源 [${source.name}] 的熱門技能`,
          vaultPath: vaultRelative,
          upstreamUrl: `https://github.com/${repoId}`,
          tags: ['upstream', source.id],
          category: 'Community Upstream',
          createdAt: now,
          updatedAt: now,
        };

        await store.saveSkill(item);
        newAdded++;
      }
    }

    return { totalDiscovered, newAdded };
  }
}

export const syncService = new SyncService();
