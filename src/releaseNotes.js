const fs = require('fs');
const path = require('path');

function normalizeVersion(ver) {
  return String(ver || '')
    .trim()
    .replace(/^v/i, '');
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractVersionNotes(markdown, version) {
  const target = normalizeVersion(version);
  if (!markdown || !target) return '';

  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const headerRegex = new RegExp(`^##\\s+\\[?v?${escapeRegExp(target)}\\]?(?:\\s|$|\\-)`, 'i');
  const nextSectionRegex = /^##\s+/;

  let capturing = false;
  const collected = [];

  for (const line of lines) {
    if (!capturing) {
      if (headerRegex.test(line.trim())) {
        capturing = true;
      }
      continue;
    }

    if (nextSectionRegex.test(line.trim())) {
      break;
    }
    collected.push(line);
  }

  return collected.join('\n').trim();
}

function getLatestNotes(markdown) {
  if (!markdown) return '';
  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const sectionRegex = /^##\s+/;

  let capturing = false;
  const collected = [];

  for (const line of lines) {
    if (!capturing) {
      if (sectionRegex.test(line.trim())) {
        capturing = true;
      }
      continue;
    }
    if (sectionRegex.test(line.trim())) {
      break;
    }
    collected.push(line);
  }

  return collected.join('\n').trim();
}

function getPreviousVersion(markdown, version) {
  const target = normalizeVersion(version);
  if (!markdown || !target) return '';

  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const targetRegex = new RegExp(`^##\\s+\\[?v?${escapeRegExp(target)}\\]?(?:\\s|$|\\-)`, 'i');
  const anyVersionRegex = /^##\s+\[?v?([0-9]+\.[0-9]+\.[0-9]+[^\s\]]*)\]?/i;

  let foundTarget = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!foundTarget) {
      if (targetRegex.test(trimmed)) {
        foundTarget = true;
      }
      continue;
    }
    const match = trimmed.match(anyVersionRegex);
    if (match && match[1]) {
      return normalizeVersion(match[1]);
    }
  }
  return '';
}

function readLocalReleaseNotes(version, changelogPath = path.join(__dirname, '..', 'CHANGELOG.md')) {
  const normalized = normalizeVersion(version);
  try {
    if (!fs.existsSync(changelogPath)) {
      return { version: normalized, notes: '', source: 'none' };
    }
    const content = fs.readFileSync(changelogPath, 'utf8');
    const exact = extractVersionNotes(content, normalized);
    if (exact) {
      return { version: normalized, notes: exact, source: 'changelog' };
    }
    return { version: normalized, notes: '', source: 'none' };
  } catch (err) {
    console.error('[releaseNotes] Failed to read CHANGELOG.md:', err);
    return { version: normalized, notes: '', source: 'none' };
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  let versionArg = '';
  let outFile = '';

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--out' && i + 1 < args.length) {
      outFile = args[i + 1];
      i += 1;
    } else if (!versionArg) {
      versionArg = args[i];
    }
  }

  const changelogPath = path.join(__dirname, '..', 'CHANGELOG.md');
  const markdown = fs.existsSync(changelogPath) ? fs.readFileSync(changelogPath, 'utf8') : '';
  const extracted = versionArg
    ? extractVersionNotes(markdown, versionArg) || getLatestNotes(markdown)
    : getLatestNotes(markdown);

  let output = extracted || 'Atualizações e correções gerais.';
  if (versionArg) {
    const prevVersion = getPreviousVersion(markdown, versionArg);
    const currentVer = normalizeVersion(versionArg);
    if (prevVersion && currentVer) {
      output = `${output}\n\n**Todas as mudanças**: https://github.com/musgaum/RO_Multi/compare/v${prevVersion}...v${currentVer}`;
    }
  }
  if (outFile) {
    fs.writeFileSync(path.resolve(process.cwd(), outFile), `${output}\n`, 'utf8');
  } else {
    process.stdout.write(`${output}\n`);
  }
}

module.exports = {
  normalizeVersion,
  extractVersionNotes,
  getLatestNotes,
  readLocalReleaseNotes
};
