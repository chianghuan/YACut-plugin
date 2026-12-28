import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webPreviewRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(webPreviewRoot, '..');
const distDir = path.join(webPreviewRoot, 'dist');

const htmlSrc = path.join(distDir, 'preview.html');
const mcpSrc = path.join(distDir, 'mcp-server.cjs');

for (const file of [htmlSrc, mcpSrc]) {
  if (!fs.existsSync(file)) {
    console.error(`Missing build artifact: ${file}. Run "npm run build" first.`);
    process.exit(1);
  }
}

function copyPair(targetMcpDir, label) {
  fs.mkdirSync(targetMcpDir, { recursive: true });
  const htmlDst = path.join(targetMcpDir, 'preview.html');
  const mcpDst = path.join(targetMcpDir, 'mcp-server.cjs');
  fs.copyFileSync(htmlSrc, htmlDst);
  fs.copyFileSync(mcpSrc, mcpDst);
  const htmlKiB = (fs.statSync(htmlDst).size / 1024).toFixed(1);
  const mcpKiB = (fs.statSync(mcpDst).size / 1024).toFixed(1);
  console.log(`[${label}] Synced preview.html (${htmlKiB} KiB) & mcp-server.cjs (${mcpKiB} KiB) -> ${targetMcpDir}`);
}

// 1. Always update repo root mcp/ outputs.
copyPair(path.join(repoRoot, 'mcp'), 'repo');

// 2. Sync to local Antigravity plugin if present.
const home = os.homedir();
const agyPluginDir = path.join(home, '.gemini', 'config', 'plugins', 'yacut-editor');
if (fs.existsSync(agyPluginDir)) {
  copyPair(path.join(agyPluginDir, 'mcp'), 'antigravity');
  const skillSrc = path.join(repoRoot, 'skills', 'yacut-editor', 'SKILL.md');
  const skillDst = path.join(agyPluginDir, 'skills', 'yacut-editor', 'SKILL.md');
  if (fs.existsSync(skillSrc) && fs.existsSync(path.dirname(skillDst))) {
    fs.copyFileSync(skillSrc, skillDst);
  }
}

// 3. Sync to local WorkBuddy plugin & user-level skill/mcp if present.
const wbRoot = path.join(home, '.workbuddy');
const wbPluginDir = path.join(
  wbRoot,
  'plugins',
  'marketplaces',
  'workbuddy-plugins-local',
  'yacut-editor',
);
if (fs.existsSync(wbPluginDir)) {
  copyPair(path.join(wbPluginDir, 'mcp'), 'workbuddy-plugin');
  fs.copyFileSync(path.join(repoRoot, 'mcp.json'), path.join(wbPluginDir, 'mcp.json'));
  const skillSrc = path.join(repoRoot, 'skills', 'yacut-editor', 'SKILL.md');
  const wbPluginSkillDst = path.join(wbPluginDir, 'skills', 'yacut-editor', 'SKILL.md');
  if (fs.existsSync(skillSrc) && fs.existsSync(path.dirname(wbPluginSkillDst))) {
    fs.copyFileSync(skillSrc, wbPluginSkillDst);
  }
}
const wbUserSkillDst = path.join(wbRoot, 'skills', 'yacut-editor', 'SKILL.md');
if (fs.existsSync(path.dirname(wbUserSkillDst))) {
  fs.copyFileSync(path.join(repoRoot, 'skills', 'yacut-editor', 'SKILL.md'), wbUserSkillDst);
  console.log(`[workbuddy-user-skill] Synced SKILL.md -> ${wbUserSkillDst}`);
}
const wbUserMcpPath = path.join(wbRoot, 'mcp.json');
if (fs.existsSync(wbUserMcpPath)) {
  try {
    const cfg = JSON.parse(fs.readFileSync(wbUserMcpPath, 'utf8'));
    if (cfg?.mcpServers?.['yacut-preview']) {
      cfg.mcpServers['yacut-preview'].env = {
        ...(cfg.mcpServers['yacut-preview'].env ?? {}),
        YACUT_MCP_HOST: 'workbuddy',
      };
      fs.writeFileSync(wbUserMcpPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
      console.log(`[workbuddy-user-mcp] Updated YACUT_MCP_HOST=workbuddy in ${wbUserMcpPath}`);
    }
  } catch (err) {
    console.warn(`[workbuddy-user-mcp] Skipped updating ${wbUserMcpPath}:`, err);
  }
}

// 4. Sync to local Doubao Office skills folder if present.
const doubaoSkillsDir = path.join(home, 'Doubao', 'skills');
if (fs.existsSync(doubaoSkillsDir)) {
  const doubaoTarget = path.join(doubaoSkillsDir, 'yacut-editor');
  copyPair(path.join(doubaoTarget, 'mcp'), 'doubao');
  const skillSrc = path.join(repoRoot, 'skills', 'yacut-editor', 'SKILL.md');
  if (fs.existsSync(skillSrc)) {
    fs.copyFileSync(skillSrc, path.join(doubaoTarget, 'SKILL.md'));
  }
}
