import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';

// --- 定義資料結構 ---
interface SkillSource {
    upstream_source: string;
    discovered_at: string;
    description: string;
}

interface SkillData {
    sources: Record<string, SkillSource>;
    last_updated: string | null;
    total_count: number;
}

const UPSTREAM_SOURCES = {
    openai_skills: {
        name: "OpenAI Skills",
        url: "https://raw.githubusercontent.com/openai/skills/main/README.md",
        type: "directory_structure"
    },
    voltagent_awesome: {
        name: "VoltAgent Awesome Agent Skills",
        url: "https://raw.githubusercontent.com/VoltAgent/awesome-agent-skills/main/README.md",
        type: "awesome_list"
    }
};

const JSON_PATH = path.join(process.cwd(), 'SKILL_SOURCES.json');
const README_PATH = path.join(process.cwd(), 'README.md');

// --- 核心邏輯 ---

async function fetchContent(url: string): Promise<string | null> {
    try {
        const { data } = await axios.get(url, { timeout: 30000 });
        return data;
    } catch (error) {
        console.error(`❌ 獲取內容失敗 ${url}:`, error instanceof Error ? error.message : error);
        return null;
    }
}

function extractGithubRepos(text: string): Set<string> {
    const repos = new Set<string>();
    const pattern = /github\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_-]+)/g;
    const blacklist = new Set(['issues', 'pulls', 'discussions', 'actions', 'projects', 'wiki', 'settings']);

    let match;
    while ((match = pattern.exec(text)) !== null) {
        const [_, owner, repo] = match;
        if (repo && !blacklist.has(repo.toLowerCase())) {
            repos.add(`${owner}/${repo}`);
        }
    }
    return repos;
}

function extractOpenAISkills(text: string): Set<string> {
    const repos = new Set<string>();
    const patterns = [
        /skills\/\.system\/([a-zA-Z0-9_-]+)/g,
        /skills\/\.curated\/([a-zA-Z0-9_-]+)/g,
        /skills\/\.experimental\/([a-zA-Z0-9_-]+)/g
    ];

    for (const pattern of patterns) {
        let match;
        while ((match = pattern.exec(text)) !== null) {
            repos.add(`openai/skills/${match[1]}`);
        }
    }
    return repos;
}

async function updateReadme(data: SkillData) {
    const MARKER_START = "";
    const MARKER_END = "";

    let skillsContent = `${MARKER_START}\n\n## 📦 社區技能倉庫聚合\n\n> 此部分由自動化腳本每日同步更新\n\n`;
    skillsContent += `**最後更新**: ${data.last_updated} | **總數**: ${data.total_count}\n\n### 技能倉庫列表\n\n`;

    // 分組渲染
    for (const [key, info] of Object.entries(UPSTREAM_SOURCES)) {
        skillsContent += `#### ${info.name}\n\n`;
        const filtered = Object.entries(data.sources)
            .filter(([_, val]) => val.upstream_source === key)
            .map(([id]) => `- [${id.split('/').pop()}](https://github.com/${id})\n`);

        skillsContent += filtered.length > 0 ? filtered.join('') : "- 暫無數據\n";
        skillsContent += "\n";
    }
    skillsContent += MARKER_END;

    let content = await fs.readFile(README_PATH, 'utf-8').catch(() => "");
    const regex = new RegExp(`${MARKER_START}[\\s\\S]*?${MARKER_END}`);

    if (regex.test(content)) {
        content = content.replace(regex, skillsContent);
    } else {
        content = content.trim() + "\n\n" + skillsContent;
    }

    await fs.writeFile(README_PATH, content);
}

async function main() {
    console.log("🚀 開始同步技能倉庫 (TypeScript 版本)...");

    const existingData: SkillData = await fs.readJson(JSON_PATH).catch(() => ({
        sources: {}, last_updated: null, total_count: 0
    }));

    const newSources: Record<string, SkillSource> = {};
    const now = new Date().toISOString();

    for (const [key, info] of Object.entries(UPSTREAM_SOURCES)) {
        console.log(`📥 正在處理: ${info.name}`);
        const content = await fetchContent(info.url);
        if (!content) continue;

        const repos = key === 'openai_skills' ? extractOpenAISkills(content) : extractGithubRepos(content);

        repos.forEach(repoId => {
            if (repoId === 'VoltAgent/awesome-agent-skills') return;

            newSources[repoId] = {
                upstream_source: key,
                discovered_at: existingData.sources[repoId]?.discovered_at || now,
                description: ""
            };
        });
    }

    const finalData: SkillData = {
        sources: newSources,
        last_updated: now,
        total_count: Object.keys(newSources).length
    };

    await fs.writeJson(JSON_PATH, finalData, { spaces: 2 });
    await updateReadme(finalData);
    console.log(`\n✨ 同步完成！共發現 ${finalData.total_count} 個項目`);
}

main();