const https = require('https');

const GITHUB_OWNER = 'musgaum';
const GITHUB_REPO = 'RO_Multi';
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const RAW_PACKAGE_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/package.json`;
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
        url: releaseRes.data.html_url || `${REPO_HTML_URL}/releases`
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

module.exports = {
  compareVersions,
  checkForUpdates,
  startPeriodicUpdateCheck
};
