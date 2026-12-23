const fs = require('fs');
const path = require('path');
const { app } = require('electron');

app.setName('ro-multi-browser');
app.setPath('userData', path.join(app.getPath('appData'), 'ro-multi-browser'));

function parseVersion(ver) {
  return String(ver || '')
    .trim()
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
}

function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function readPackageVersion(pkgPath) {
  try {
    if (!fs.existsSync(pkgPath)) return '0.0.0';
    const raw = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    return String(raw?.version || '0.0.0').replace(/^v/i, '');
  } catch {
    return '0.0.0';
  }
}

const isSmoke = process.argv.includes('--smoke-test');
const bundledVersion = readPackageVersion(path.join(__dirname, '..', 'package.json'));
const liveDir = path.join(app.getPath('userData'), 'live-update', 'current');
const liveMainPath = path.join(liveDir, 'src', 'main.js');
const livePkgPath = path.join(liveDir, 'package.json');

let loadedLive = false;
if (!isSmoke && fs.existsSync(liveMainPath) && fs.existsSync(livePkgPath)) {
  const liveVersion = readPackageVersion(livePkgPath);
  if (compareVersions(liveVersion, bundledVersion) > 0) {
    try {
      global.__RO_MULTI_VERSION__ = liveVersion;
      require(liveMainPath);
      loadedLive = true;
    } catch (err) {
      console.error('[boot] Failed to load live update, falling back to bundled code:', err);
    }
  }
}

if (!loadedLive) {
  global.__RO_MULTI_VERSION__ = bundledVersion;
  require('./main.js');
}
