import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const reviewDeckRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(reviewDeckRoot, '..');
const distDir = path.join(reviewDeckRoot, 'dist');
const repoMcpDir = path.join(repoRoot, 'mcp');

const htmlSrc = fs.existsSync(path.join(distDir, 'preview.html'))
  ? path.join(distDir, 'preview.html')
  : path.join(repoMcpDir, 'preview.html');
const mcpSrc = fs.existsSync(path.join(distDir, 'mcp-server.cjs'))
  ? path.join(distDir, 'mcp-server.cjs')
  : path.join(repoMcpDir, 'mcp-server.cjs');

const skillDirSrc = path.join(repoRoot, 'skills', 'yacut-editor');
const skillMdSrc = path.join(skillDirSrc, 'SKILL.md');
const rulesSrc = path.join(repoRoot, 'rules', 'AGENTS.md');

function resolveCraftReferencesDir() {
  const candidates = [];
  if (process.env.YACUT_CRAFT_DIR) {
    candidates.push(path.resolve(process.env.YACUT_CRAFT_DIR));
  }
  candidates.push(path.resolve(repoRoot, '..', 'YACut-craft'));
  candidates.push(path.join(repoRoot, '.cache', 'external-skills', 'yacut-craft'));
  for (const dir of candidates) {
    const refsDir = path.join(dir, 'skills', 'yacut-craft', 'references');
    if (fs.existsSync(path.join(refsDir, 'aesthetic-guardrails.md'))) {
      return refsDir;
    }
  }
  return null;
}

const craftRefsSrc = resolveCraftReferencesDir();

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
  if (path.resolve(htmlSrc) !== path.resolve(htmlDst)) {
    fs.copyFileSync(htmlSrc, htmlDst);
  }
  if (path.resolve(mcpSrc) !== path.resolve(mcpDst)) {
    fs.copyFileSync(mcpSrc, mcpDst);
  }
  const htmlKiB = (fs.statSync(htmlDst).size / 1024).toFixed(1);
  const mcpKiB = (fs.statSync(mcpDst).size / 1024).toFixed(1);
  console.log(
    `[${label}] Synced preview.html (${htmlKiB} KiB) & mcp-server.cjs (${mcpKiB} KiB) -> ${targetMcpDir}`,
  );
}

function copyDirRecursive(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name === '.DS_Store' || entry.name === 'Thumbs.db') continue;
    const src = path.join(srcDir, entry.name);
    const dst = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(src, dst);
    } else if (entry.isFile()) {
      fs.copyFileSync(src, dst);
    }
  }
}

function replaceDirClean(srcDir, dstDir) {
  fs.rmSync(dstDir, { recursive: true, force: true });
  copyDirRecursive(srcDir, dstDir);
}

function syncPureSkill(targetSkillDir, label) {
  replaceDirClean(skillDirSrc, targetSkillDir);
  const assetsDir = path.join(targetSkillDir, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.copyFileSync(htmlSrc, path.join(assetsDir, 'preview.html'));
  const htmlKiB = (fs.statSync(path.join(assetsDir, 'preview.html')).size / 1024).toFixed(1);
  console.log(
    `[${label}] Synced unified skill (with references/craft/) + assets/preview.html (${htmlKiB} KiB) -> ${targetSkillDir}`,
  );
}

function removeLegacyStandaloneCraft(targetCraftDir, label) {
  if (fs.existsSync(targetCraftDir)) {
    fs.rmSync(targetCraftDir, { recursive: true, force: true });
    console.log(`[${label}] Removed legacy standalone yacut-craft skill dir: ${targetCraftDir}`);
  }
}

// 1. Update repo root mcp/ outputs, skill assets/preview.html, and bundled references/craft/.
copyPair(repoMcpDir, 'repo');
fs.mkdirSync(path.join(skillDirSrc, 'assets'), { recursive: true });
fs.copyFileSync(htmlSrc, path.join(skillDirSrc, 'assets', 'preview.html'));

const legacyEditorialCard = path.join(skillDirSrc, 'references', 'editorial-craft.md');
if (fs.existsSync(legacyEditorialCard)) {
  fs.rmSync(legacyEditorialCard, { force: true });
  console.log(`[repo] Removed legacy fallback card: ${legacyEditorialCard}`);
}

const repoCraftRefsDst = path.join(skillDirSrc, 'references', 'craft');
if (craftRefsSrc) {
  replaceDirClean(craftRefsSrc, repoCraftRefsDst);
  console.log(`[repo] Synced upstream YACut-craft references -> ${repoCraftRefsDst}`);
} else if (!fs.existsSync(path.join(repoCraftRefsDst, 'aesthetic-guardrails.md'))) {
  console.error(
    `Missing YACut-craft references (checked YACUT_CRAFT_DIR, ../YACut-craft, and .cache/external-skills/yacut-craft).`,
  );
  process.exit(1);
}
removeLegacyStandaloneCraft(path.join(repoRoot, 'skills', 'yacut-craft'), 'repo');

// 2. Sync to local Antigravity plugin (MCP App + unified yacut-editor Skill + Rules) if present.
const home = os.homedir();
const agyPluginDir = path.join(home, '.gemini', 'config', 'plugins', 'yacut-editor');
if (fs.existsSync(agyPluginDir)) {
  copyPair(path.join(agyPluginDir, 'mcp'), 'antigravity');
  if (fs.existsSync(skillMdSrc) && fs.existsSync(path.join(agyPluginDir, 'skills'))) {
    replaceDirClean(skillDirSrc, path.join(agyPluginDir, 'skills', 'yacut-editor'));
    removeLegacyStandaloneCraft(path.join(agyPluginDir, 'skills', 'yacut-craft'), 'antigravity');
  }
  if (fs.existsSync(rulesSrc) && fs.existsSync(path.join(agyPluginDir, 'rules'))) {
    fs.copyFileSync(rulesSrc, path.join(agyPluginDir, 'rules', 'AGENTS.md'));
  }
}

// 3. Sync pure CLI Skill to local WorkBuddy (zero MCP required).
const wbRoot = path.join(home, '.workbuddy');
const wbPluginDir = path.join(
  wbRoot,
  'plugins',
  'marketplaces',
  'workbuddy-plugins-local',
  'yacut-editor',
);
if (fs.existsSync(wbPluginDir)) {
  syncPureSkill(path.join(wbPluginDir, 'skills', 'yacut-editor'), 'workbuddy-plugin');
  removeLegacyStandaloneCraft(path.join(wbPluginDir, 'skills', 'yacut-craft'), 'workbuddy-plugin');
  fs.copyFileSync(
    path.join(repoRoot, '.codebuddy-plugin', 'plugin.json'),
    path.join(wbPluginDir, '.codebuddy-plugin', 'plugin.json'),
  );
  // Remove legacy MCP files from local WorkBuddy plugin so no STDIO connector is created.
  const wbPluginMcpJson = path.join(wbPluginDir, 'mcp.json');
  if (fs.existsSync(wbPluginMcpJson)) {
    fs.rmSync(wbPluginMcpJson, { force: true });
  }
  const wbPluginMcpDir = path.join(wbPluginDir, 'mcp');
  if (fs.existsSync(wbPluginMcpDir)) {
    fs.rmSync(wbPluginMcpDir, { recursive: true, force: true });
  }
}
const wbUserSkillDir = path.join(wbRoot, 'skills', 'yacut-editor');
if (fs.existsSync(path.join(wbRoot, 'skills'))) {
  syncPureSkill(wbUserSkillDir, 'workbuddy-user-skill');
  removeLegacyStandaloneCraft(path.join(wbRoot, 'skills', 'yacut-craft'), 'workbuddy-user-skill');
}
// Remove legacy yacut-preview entry from ~/.workbuddy/mcp.json if present.
const wbUserMcpPath = path.join(wbRoot, 'mcp.json');
if (fs.existsSync(wbUserMcpPath)) {
  try {
    const cfg = JSON.parse(fs.readFileSync(wbUserMcpPath, 'utf8'));
    if (cfg?.mcpServers?.['yacut-preview']) {
      delete cfg.mcpServers['yacut-preview'];
      fs.writeFileSync(wbUserMcpPath, `${JSON.stringify(cfg, null, 2)}\n`, 'utf8');
      console.log(
        `[workbuddy-user-mcp] Removed legacy yacut-preview MCP entry from ${wbUserMcpPath}`,
      );
    }
  } catch (err) {
    console.warn(`[workbuddy-user-mcp] Skipped updating ${wbUserMcpPath}:`, err);
  }
}

// 4. Sync pure CLI Skill to local Doubao Office skills folder if present.
const doubaoSkillsDir = path.join(home, 'Doubao', 'skills');
if (fs.existsSync(doubaoSkillsDir)) {
  const doubaoTarget = path.join(doubaoSkillsDir, 'yacut-editor');
  syncPureSkill(doubaoTarget, 'doubao');
  removeLegacyStandaloneCraft(path.join(doubaoSkillsDir, 'yacut-craft'), 'doubao');
}
