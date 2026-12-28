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
}

// 3. Sync to local WorkBuddy plugin if present.
const wbPluginDir = path.join(
  home,
  '.workbuddy',
  'plugins',
  'marketplaces',
  'workbuddy-plugins-local',
  'yacut-editor',
);
if (fs.existsSync(wbPluginDir)) {
  copyPair(path.join(wbPluginDir, 'mcp'), 'workbuddy');
}
