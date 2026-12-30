#!/usr/bin/env node
/**
 * Zero-dependency skill quality-gate checker for YACut-plugin.
 *
 * Checks:
 *  1. Frontmatter safety (YAML delimiters, name/description, length, XML tags, YAML hazards)
 *  2. SKILL.md size budget (warn > 14 KiB, error > 20 KiB)
 *  3. Reference link bijection (no dead .md links, no orphan docs under references/)
 *  4. Cross-file duplicate prose (DRY warning for >=14 EN words or >=40 CJK chars)
 *  5. YACut-craft sync parity (byte-for-byte match when sibling YACut-craft exists)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SKILL_DIR = path.join(REPO_ROOT, 'skills', 'yacut-editor');
const SKILL_MD = path.join(SKILL_DIR, 'SKILL.md');
const REFS_DIR = path.join(SKILL_DIR, 'references');
const CRAFT_LOCAL_DIR = path.join(REFS_DIR, 'craft');

const WARN_BYTES = 14 * 1024;
const ERROR_BYTES = 20 * 1024;
const EN_SHINGLE_WORDS = 14;
const CJK_SHINGLE_CHARS = 40;

let errorCount = 0;
let warnCount = 0;

function rel(p) {
  return path.relative(REPO_ROOT, p).split(path.sep).join('/');
}

function logOk(msg) {
  console.log(`  [OK]   ${msg}`);
}

function logWarn(msg) {
  warnCount += 1;
  console.warn(`  [WARN] ${msg}`);
}

function logErr(msg) {
  errorCount += 1;
  console.error(`  [ERR]  ${msg}`);
}

function walkFiles(dir, filterFn = () => true) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, filterFn));
    } else if (entry.isFile() && filterFn(full)) {
      results.push(full);
    }
  }
  return results.sort();
}

// ---------------------------------------------------------------------------
// Check 1: Frontmatter safety
// ---------------------------------------------------------------------------
function parseFrontmatter(content) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) return null;
  const raw = m[1];
  const lines = raw.split(/\r?\n/);
  const fields = new Map();

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) {
      i += 1;
      continue;
    }
    const kv = line.match(/^([a-zA-Z0-9_-]+):(.*)$/);
    if (!kv) {
      i += 1;
      continue;
    }
    const key = kv[1];
    const rest = kv[2].trim();

    if (/^[|>][+-]?$/.test(rest)) {
      const blockLines = [];
      i += 1;
      while (i < lines.length && (lines[i].startsWith(' ') || lines[i].startsWith('\t') || !lines[i].trim())) {
        blockLines.push(lines[i].replace(/^[ \t]+/, ''));
        i += 1;
      }
      const folded = rest.startsWith('>');
      const value = folded ? blockLines.join(' ').replace(/\s+/g, ' ').trim() : blockLines.join('\n').trim();
      fields.set(key, { value, rawSingleLine: null, quoted: true });
      continue;
    }

    let value = rest;
    let quoted = false;
    if (
      (rest.startsWith('"') && rest.endsWith('"') && rest.length >= 2) ||
      (rest.startsWith("'") && rest.endsWith("'") && rest.length >= 2)
    ) {
      quoted = true;
      value = rest.slice(1, -1);
    }
    fields.set(key, { value, rawSingleLine: rest, quoted });
    i += 1;
  }

  return fields;
}

function checkFrontmatterFile(filePath, label) {
  const content = fs.readFileSync(filePath, 'utf8');
  const fields = parseFrontmatter(content);
  if (!fields) {
    logErr(`${label}: missing or invalid YAML frontmatter (--- ... ---)`);
    return;
  }

  let fileHasErr = false;
  for (const reqKey of ['name', 'description']) {
    const entry = fields.get(reqKey);
    if (!entry || !entry.value.trim()) {
      logErr(`${label}: missing required frontmatter key "${reqKey}"`);
      fileHasErr = true;
    }
  }

  for (const [key, entry] of fields.entries()) {
    if (!entry.quoted && entry.rawSingleLine !== null) {
      if (entry.rawSingleLine.includes(': ') || entry.rawSingleLine.includes(' #')) {
        logErr(
          `${label}: unquoted YAML hazard (": " or " #") in single-line key "${key}" — wrap value in quotes`,
        );
        fileHasErr = true;
      }
    }
  }

  const desc = fields.get('description')?.value ?? '';
  if (desc) {
    if (desc.length > 1024) {
      logErr(`${label}: description length ${desc.length} exceeds 1024-char hard limit`);
      fileHasErr = true;
    } else if (desc.length > 600) {
      logWarn(`${label}: description length ${desc.length} exceeds 600-char soft budget`);
    }

    if (/<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^>]*)?>/.test(desc)) {
      logErr(`${label}: description contains raw XML/HTML tag`);
      fileHasErr = true;
    }
  }

  if (!fileHasErr) {
    logOk(
      `${label}: valid frontmatter (name="${fields.get('name')?.value}", description=${desc.length} chars)`,
    );
  }
}

function runCheck1() {
  console.log('\n[Check 1] Frontmatter safety');
  if (!fs.existsSync(SKILL_MD)) {
    logErr(`Missing ${rel(SKILL_MD)}`);
    return;
  }
  checkFrontmatterFile(SKILL_MD, rel(SKILL_MD));

  const craftRoot = process.env.YACUT_CRAFT_DIR
    ? path.resolve(process.env.YACUT_CRAFT_DIR)
    : path.resolve(REPO_ROOT, '..', 'YACut-craft');
  const craftSkillMd = path.join(craftRoot, 'skills', 'yacut-craft', 'SKILL.md');
  if (fs.existsSync(craftSkillMd)) {
    checkFrontmatterFile(craftSkillMd, '../YACut-craft/skills/yacut-craft/SKILL.md');
  }
}

// ---------------------------------------------------------------------------
// Check 2: Size budget
// ---------------------------------------------------------------------------
function runCheck2() {
  console.log('\n[Check 2] SKILL.md size budget');
  if (!fs.existsSync(SKILL_MD)) return;
  const buf = fs.readFileSync(SKILL_MD);
  const bytes = buf.byteLength;
  const lines = buf.toString('utf8').split(/\r?\n/).length;
  const kib = (bytes / 1024).toFixed(2);

  if (bytes > ERROR_BYTES) {
    logErr(`${rel(SKILL_MD)}: ${bytes} bytes (${kib} KiB, ${lines} lines) exceeds 20 KiB hard limit`);
  } else if (bytes > WARN_BYTES) {
    logWarn(`${rel(SKILL_MD)}: ${bytes} bytes (${kib} KiB, ${lines} lines) exceeds 14 KiB soft budget`);
  } else {
    logOk(`${rel(SKILL_MD)}: ${bytes} bytes (${kib} KiB, ${lines} lines) — within 14 KiB budget`);
  }
}

// ---------------------------------------------------------------------------
// Check 3: Reference link bijection
// ---------------------------------------------------------------------------
function stripFencedCodeBlocks(text) {
  return text.replace(/^```[\s\S]*?^```[ \t]*$/gm, '');
}

function extractRelativeMdLinks(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const text = stripFencedCodeBlocks(raw);
  const found = new Set();

  // Standard markdown links: [text](path.md) or [text](path.md#anchor)
  const mdLinkRe = /\[[^\]]*\]\(([^)\s]+?\.md)(?:#[^)]*)?\)/g;
  for (const m of text.matchAll(mdLinkRe)) {
    const target = m[1].trim();
    if (/^(?:https?:|mailto:|file:|\/)/i.test(target)) continue;
    if (/[<>*{}]/.test(target)) continue;
    found.add(target);
  }

  // Backtick relative references: `references/...md`, `craft/...md`, `templates/...md`, etc.
  const btRe = /`((?:\.\/)?(?:references|craft|inspect|recipes|templates)\/[^`\s]+?\.md)`/g;
  for (const m of text.matchAll(btRe)) {
    const target = m[1].trim();
    if (/[<>*{}]/.test(target)) continue;
    found.add(target);
  }

  return [...found];
}

function resolveMdTarget(fromFile, linkTarget) {
  const fromDir = path.dirname(fromFile);
  const direct = path.resolve(fromDir, linkTarget);
  if (fs.existsSync(direct)) return direct;

  // Fallback: backtick `references/...` written relative to SKILL_DIR from inside a nested reference doc
  if (linkTarget.startsWith('references/') || linkTarget.startsWith('./references/')) {
    const fromSkillRoot = path.resolve(SKILL_DIR, linkTarget);
    if (fs.existsSync(fromSkillRoot)) return fromSkillRoot;
  }

  return direct;
}

function runCheck3() {
  console.log('\n[Check 3] Reference link bijection');
  if (!fs.existsSync(SKILL_MD)) return;

  const visited = new Set();
  const queue = [path.resolve(SKILL_MD)];
  let deadLinks = 0;

  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);

    const links = extractRelativeMdLinks(current);
    for (const link of links) {
      const resolved = resolveMdTarget(current, link);
      if (!fs.existsSync(resolved)) {
        logErr(`Dead link in ${rel(current)} -> "${link}" (resolved: ${rel(resolved)})`);
        deadLinks += 1;
        continue;
      }
      // Only traverse inside SKILL_DIR
      const normSkill = path.resolve(SKILL_DIR) + path.sep;
      if ((resolved === path.resolve(SKILL_MD) || resolved.startsWith(normSkill)) && !visited.has(resolved)) {
        queue.push(resolved);
      }
    }
  }

  const allRefMds = walkFiles(REFS_DIR, (p) => p.endsWith('.md')).map((p) => path.resolve(p));
  const orphans = allRefMds.filter((p) => !visited.has(p));

  for (const orphan of orphans) {
    logErr(`Orphan doc not reachable from SKILL.md: ${rel(orphan)}`);
  }

  if (deadLinks === 0 && orphans.length === 0) {
    logOk(`All ${allRefMds.length} reference docs reachable from SKILL.md with 0 dead links`);
  }
}

// ---------------------------------------------------------------------------
// Check 4: Cross-file duplicate prose (DRY warning)
// ---------------------------------------------------------------------------
function extractCleanProse(content) {
  let s = content.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '');
  s = stripFencedCodeBlocks(s);
  const lines = s.split(/\r?\n/).filter((line) => {
    const t = line.trim();
    if (!t) return true;
    if (t.startsWith('|')) return false; // markdown table
    if (/^#{1,6}\s+/.test(t)) return false; // heading
    if (/^[-*_]{3,}$/.test(t)) return false; // hr
    return true;
  });
  s = lines.join('\n');
  // Replace inline code and markdown link URLs
  s = s.replace(/`[^`]+`/g, ' ');
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  return s;
}

function runCheck4() {
  console.log('\n[Check 4] Cross-file duplicate prose (DRY warning)');
  const allMds = [SKILL_MD, ...walkFiles(REFS_DIR, (p) => p.endsWith('.md'))].filter((p) =>
    fs.existsSync(p),
  );

  /** @type {Map<string, Set<string>>} */
  const enMap = new Map();
  /** @type {Map<string, Set<string>>} */
  const cjkMap = new Map();

  for (const filePath of allMds) {
    const id = rel(filePath);
    const prose = extractCleanProse(fs.readFileSync(filePath, 'utf8'));

    // English word shingles (>= 14 consecutive words per paragraph)
    for (const para of prose.split(/\n{2,}/)) {
      const words = (para.toLowerCase().match(/[a-z][a-z0-9'-]*/g) ?? []);
      if (words.length >= EN_SHINGLE_WORDS) {
        const seenInFile = new Set();
        for (let i = 0; i <= words.length - EN_SHINGLE_WORDS; i += 1) {
          const shingle = words.slice(i, i + EN_SHINGLE_WORDS).join(' ');
          if (seenInFile.has(shingle)) continue;
          seenInFile.add(shingle);
          let set = enMap.get(shingle);
          if (!set) {
            set = new Set();
            enMap.set(shingle, set);
          }
          set.add(id);
        }
      }

      // CJK char shingles (>= 40 consecutive CJK chars per paragraph)
      const cjkRuns = para.replace(/[ \t，。、；：！？（）【】《》“”‘’—…·]/g, '').match(/[\u4e00-\u9fff]{40,}/g) ?? [];
      for (const run of cjkRuns) {
        const seenInFile = new Set();
        for (let i = 0; i <= run.length - CJK_SHINGLE_CHARS; i += 1) {
          const shingle = run.slice(i, i + CJK_SHINGLE_CHARS);
          if (seenInFile.has(shingle)) continue;
          seenInFile.add(shingle);
          let set = cjkMap.get(shingle);
          if (!set) {
            set = new Set();
            cjkMap.set(shingle, set);
          }
          set.add(id);
        }
      }
    }
  }

  /** @type {Map<string, { en: number; cjk: number; sample: string }>} */
  const pairStats = new Map();

  const tally = (shingleMap, kind) => {
    for (const [shingle, files] of shingleMap.entries()) {
      if (files.size < 2) continue;
      const list = [...files].sort();
      for (let i = 0; i < list.length; i += 1) {
        for (let j = i + 1; j < list.length; j += 1) {
          const key = `${list[i]}  <->  ${list[j]}`;
          let stat = pairStats.get(key);
          if (!stat) {
            stat = { en: 0, cjk: 0, sample: shingle };
            pairStats.set(key, stat);
          }
          stat[kind] += 1;
        }
      }
    }
  };

  tally(enMap, 'en');
  tally(cjkMap, 'cjk');

  if (pairStats.size === 0) {
    logOk(`No duplicate prose spans (>=${EN_SHINGLE_WORDS} EN words or >=${CJK_SHINGLE_CHARS} CJK chars) across ${allMds.length} files`);
    return;
  }

  const sortedPairs = [...pairStats.entries()].sort(
    (a, b) => b[1].en + b[1].cjk - (a[1].en + a[1].cjk),
  );
  for (const [pair, stat] of sortedPairs) {
    const parts = [];
    if (stat.en > 0) parts.push(`${stat.en} EN`);
    if (stat.cjk > 0) parts.push(`${stat.cjk} CJK`);
    const preview = stat.sample.length > 72 ? `${stat.sample.slice(0, 72)}...` : stat.sample;
    logWarn(`Duplicate prose (${parts.join(', ')}): ${pair} | sample: "${preview}"`);
  }
}

// ---------------------------------------------------------------------------
// Check 5: YACut-craft sync parity
// ---------------------------------------------------------------------------
function runCheck5() {
  console.log('\n[Check 5] YACut-craft sync parity');
  const craftRoot = process.env.YACUT_CRAFT_DIR
    ? path.resolve(process.env.YACUT_CRAFT_DIR)
    : path.resolve(REPO_ROOT, '..', 'YACut-craft');
  const upstreamRefsDir = path.join(craftRoot, 'skills', 'yacut-craft', 'references');

  if (!fs.existsSync(upstreamRefsDir)) {
    logOk(`Sibling YACut-craft not found at ${upstreamRefsDir} — skipping parity check`);
    return;
  }

  const upstreamFiles = walkFiles(upstreamRefsDir).map((p) =>
    path.relative(upstreamRefsDir, p).split(path.sep).join('/'),
  );
  const localFiles = walkFiles(CRAFT_LOCAL_DIR).map((p) =>
    path.relative(CRAFT_LOCAL_DIR, p).split(path.sep).join('/'),
  );

  const upstreamSet = new Set(upstreamFiles);
  const localSet = new Set(localFiles);
  let issues = 0;

  for (const f of upstreamFiles) {
    if (!localSet.has(f)) {
      logErr(`Missing in references/craft/: ${f}`);
      issues += 1;
      continue;
    }
    const upBuf = fs.readFileSync(path.join(upstreamRefsDir, f));
    const locBuf = fs.readFileSync(path.join(CRAFT_LOCAL_DIR, f));
    if (!upBuf.equals(locBuf)) {
      logErr(`Drifted file in references/craft/: ${f} (upstream=${upBuf.byteLength}B, local=${locBuf.byteLength}B)`);
      issues += 1;
    }
  }

  for (const f of localFiles) {
    if (!upstreamSet.has(f)) {
      logErr(`Extra file in references/craft/ not in upstream YACut-craft: ${f}`);
      issues += 1;
    }
  }

  if (issues === 0) {
    logOk(`All ${upstreamFiles.length} files in references/craft/ match upstream YACut-craft byte-for-byte`);
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
console.log('=== YACut Skill Quality Gate (check-skills.mjs) ===');
runCheck1();
runCheck2();
runCheck3();
runCheck4();
runCheck5();

console.log(`\nSummary: ${errorCount} error(s), ${warnCount} warning(s)`);
process.exit(errorCount > 0 ? 1 : 0);
