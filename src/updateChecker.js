const fs = require('fs');
const https = require('https');
const path = require('path');

const GITHUB_OWNER = 'musgaum';
const GITHUB_REPO = 'RO_Multi';
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const RAW_PACKAGE_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/package.json`;
const TREE_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees/main?recursive=1`;
const RAW_BASE_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main`;
const REPO_HTML_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`;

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

function fetchJson(url, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'RO-Multi',
          Accept: 'application/json'
        }
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve({ status: res.statusCode, data: JSON.parse(body) });
            } catch (err) {
              reject(new Error(`Invalid JSON from ${url}: ${err.message}`));
            }
          } else {
            resolve({ status: res.statusCode || 0, data: null });
          }
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Request timed out'));
    });
    req.on('error', reject);
  });
}

async function checkForUpdates(currentVersion) {
  const current = String(currentVersion || '0.0.0').replace(/^v/i, '');
  try {
    const releaseRes = await fetchJson(RELEASES_API_URL);
    if (releaseRes.status === 200 && releaseRes.data?.tag_name) {
      const latest = String(releaseRes.data.tag_name).replace(/^v/i, '');
      return {
        hasUpdate: compareVersions(latest, current) > 0,
        currentVersion: current,
        latestVersion: latest,
        url: releaseRes.data.html_url || `${REPO_HTML_URL}/releases`,
        notes: String(releaseRes.data.body || '').trim()
      };
    }

    const pkgRes = await fetchJson(RAW_PACKAGE_URL);
    if (pkgRes.status === 200 && pkgRes.data?.version) {
      const latest = String(pkgRes.data.version).replace(/^v/i, '');
      return {
        hasUpdate: compareVersions(latest, current) > 0,
        currentVersion: current,
        latestVersion: latest,
        url: REPO_HTML_URL
      };
    }

    return {
      hasUpdate: false,
      currentVersion: current,
      latestVersion: current,
      url: REPO_HTML_URL
    };
  } catch (err) {
    return {
      hasUpdate: false,
      currentVersion: current,
      latestVersion: current,
      url: REPO_HTML_URL,
      error: err.message
    };
  }
}

function startPeriodicUpdateCheck({
  currentVersion,
  intervalMs = 30 * 60 * 1000,
  onUpdateAvailable
}) {
  let lastNotifiedVersion = '';

  async function runCheck() {
    const result = await checkForUpdates(currentVersion);
    if (result.hasUpdate && result.latestVersion !== lastNotifiedVersion) {
      lastNotifiedVersion = result.latestVersion;
      if (typeof onUpdateAvailable === 'function') {
        onUpdateAvailable(result);
      }
    }
  }

  const initialTimer = setTimeout(runCheck, 10000);
  const intervalTimer = setInterval(runCheck, intervalMs);

  return () => {
    clearTimeout(initialTimer);
    clearInterval(intervalTimer);
  };
}

function fetchBuffer(url, timeoutMs = 15000, redirectsLeft = 3) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { 'User-Agent': 'RO-Multi' } },
      (res) => {
        if (
          res.statusCode &&
          [301, 302, 307, 308].includes(res.statusCode) &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          res.resume();
          fetchBuffer(res.headers.location, timeoutMs, redirectsLeft - 1)
            .then(resolve)
            .catch(reject);
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve(Buffer.concat(chunks));
          } else {
            reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          }
        });
      }
    );
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Timeout downloading ${url}`));
    });
    req.on('error', reject);
  });
}

async function downloadAndApplyLiveUpdate(userDataDir) {
  const treeRes = await fetchJson(TREE_API_URL, 15000);
  if (treeRes.status !== 200 || !Array.isArray(treeRes.data?.tree)) {
    throw new Error('Não foi possível listar os arquivos da atualização no GitHub.');
  }

  const filesToDownload = treeRes.data.tree.filter(
    (item) =>
      item.type === 'blob' &&
      (item.path === 'package.json' ||
        item.path === 'CHANGELOG.md' ||
        item.path.startsWith('src/') ||
        item.path.startsWith('assets/'))
  );

  if (filesToDownload.length === 0) {
    throw new Error('Nenhum arquivo de atualização encontrado no repositório.');
  }

  const liveRoot = path.join(userDataDir, 'live-update');
  const stagingDir = path.join(liveRoot, `staging-${Date.now()}`);
  const currentDir = path.join(liveRoot, 'current');
  const prevDir = path.join(liveRoot, 'prev');

  fs.mkdirSync(stagingDir, { recursive: true });

  try {
    for (const item of filesToDownload) {
      const encodedPath = item.path
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      const buf = await fetchBuffer(`${RAW_BASE_URL}/${encodedPath}`);
      const destPath = path.join(stagingDir, ...item.path.split('/'));
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, buf);
    }

    const stagingPkgPath = path.join(stagingDir, 'package.json');
    const stagingMainPath = path.join(stagingDir, 'src', 'main.js');
    if (!fs.existsSync(stagingPkgPath) || !fs.existsSync(stagingMainPath)) {
      throw new Error('Pacote de atualização incompleto.');
    }

    const pkg = JSON.parse(fs.readFileSync(stagingPkgPath, 'utf8'));
    if (!pkg?.version) {
      throw new Error('package.json da atualização sem versão.');
    }

    if (fs.existsSync(prevDir)) {
      fs.rmSync(prevDir, { recursive: true, force: true });
    }
    if (fs.existsSync(currentDir)) {
      fs.renameSync(currentDir, prevDir);
    }
    fs.renameSync(stagingDir, currentDir);
    if (fs.existsSync(prevDir)) {
      fs.rmSync(prevDir, { recursive: true, force: true });
    }

    return { ok: true, version: String(pkg.version).replace(/^v/i, '') };
  } catch (err) {
    try {
      if (fs.existsSync(stagingDir)) {
        fs.rmSync(stagingDir, { recursive: true, force: true });
      }
    } catch {
      // ignore cleanup errors
    }
    throw err;
  }
}

async function fetchReleaseNotesForVersion(version) {
  const cleanVersion = String(version || '').trim().replace(/^v/i, '');
  if (!cleanVersion) return '';
  try {
    const tagUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tags/v${encodeURIComponent(cleanVersion)}`;
    const res = await fetchJson(tagUrl, 10000);
    if (res.status === 200 && res.data?.body) {
      return String(res.data.body).trim();
    }
    return '';
  } catch {
    return '';
  }
}

module.exports = {
  compareVersions,
  checkForUpdates,
  startPeriodicUpdateCheck,
  downloadAndApplyLiveUpdate,
  fetchReleaseNotesForVersion
};
