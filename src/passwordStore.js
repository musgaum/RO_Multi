const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { app, safeStorage } = require('electron');

const SCHEMA_VERSION = 2;
const FALLBACK_PREFIX = 'plain-b64:';

const TWO_PART_TLDS = new Set([
  'com.br', 'org.br', 'net.br', 'gov.br', 'edu.br',
  'co.uk', 'com.au', 'co.jp', 'com.mx', 'com.ar'
]);

function getPasswordsPath() {
  return path.join(app.getPath('userData'), 'passwords.json');
}

function getBackupPath() {
  return path.join(app.getPath('userData'), 'passwords.json.bak');
}

async function isEncryptionAvailable() {
  if (typeof safeStorage.isAsyncEncryptionAvailable === 'function') {
    return await safeStorage.isAsyncEncryptionAvailable();
  }
  return safeStorage.isEncryptionAvailable();
}

async function encryptPassword(plain) {
  const text = String(plain ?? '');
  if (await isEncryptionAvailable()) {
    const buf = typeof safeStorage.encryptStringAsync === 'function'
      ? await safeStorage.encryptStringAsync(text)
      : safeStorage.encryptString(text);
    return buf.toString('base64');
  }
  console.warn('[passwordStore] safeStorage unavailable; using base64 fallback.');
  return `${FALLBACK_PREFIX}${Buffer.from(text, 'utf8').toString('base64')}`;
}

async function decryptPassword(enc) {
  if (typeof enc !== 'string' || !enc) return '';
  if (enc.startsWith(FALLBACK_PREFIX)) {
    return Buffer.from(enc.slice(FALLBACK_PREFIX.length), 'base64').toString('utf8');
  }
  if (await isEncryptionAvailable()) {
    try {
      const buf = Buffer.from(enc, 'base64');
      if (typeof safeStorage.decryptStringAsync === 'function') {
        const dec = await safeStorage.decryptStringAsync(buf);
        return typeof dec === 'string' ? dec : (dec?.result ?? '');
      }
      return safeStorage.decryptString(buf);
    } catch (err) {
      console.error('[passwordStore] Failed to decrypt password:', err);
      return '';
    }
  }
  return '';
}

function parseRawFile(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(content);
  if (Array.isArray(parsed)) {
    return { entries: parsed, needsMigration: true };
  }
  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.entries)) {
    return {
      entries: parsed.entries,
      needsMigration: parsed.schemaVersion !== SCHEMA_VERSION
    };
  }
  return null;
}

function readRawEntries() {
  const filePath = getPasswordsPath();
  const backupPath = getBackupPath();

  try {
    const primary = parseRawFile(filePath);
    if (primary) {
      if (primary.needsMigration) {
        writeRawEntries(primary.entries);
      }
      return primary.entries;
    }
  } catch (err) {
    console.error('[passwordStore] Primary file parse failed, trying backup:', err);
    try {
      const backup = parseRawFile(backupPath);
      if (backup) {
        writeRawEntries(backup.entries);
        return backup.entries;
      }
    } catch (bakErr) {
      console.error('[passwordStore] Backup file parse failed:', bakErr);
    }
  }

  return [];
}

function writeRawEntries(entries) {
  const filePath = getPasswordsPath();
  const backupPath = getBackupPath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(filePath)) {
    try {
      fs.copyFileSync(filePath, backupPath);
    } catch (err) {
      console.warn('[passwordStore] Could not update backup file:', err);
    }
  }

  const envelope = {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    entries
  };

  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(envelope, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function normalizeOrigin(inputUrlOrOrigin) {
  const raw = String(inputUrlOrOrigin || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw.includes('://') ? raw : `https://${raw}`);
    return parsed.origin;
  } catch {
    return raw.toLowerCase();
  }
}

function getHostname(originOrUrl) {
  const raw = String(originOrUrl || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw.includes('://') ? raw : `https://${raw}`);
    return parsed.hostname.toLowerCase();
  } catch {
    return '';
  }
}

function isIpOrLocalhost(hostname) {
  if (!hostname) return true;
  if (hostname === 'localhost' || hostname.endsWith('.localhost')) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return true;
  if (hostname.includes(':')) return true;
  return false;
}

function getRegistrableDomain(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
  if (!host || isIpOrLocalhost(host)) return host;
  const parts = host.split('.');
  if (parts.length <= 2) return host;
  const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  if (TWO_PART_TLDS.has(lastTwo) && parts.length >= 3) {
    return `${parts[parts.length - 3]}.${lastTwo}`;
  }
  return lastTwo;
}

async function toDecryptedEntry(entry) {
  return {
    id: entry.id,
    origin: entry.origin || '',
    url: entry.url || entry.origin || '',
    title: entry.title || '',
    username: entry.username || '',
    password: await decryptPassword(entry.passwordEnc),
    paneId: typeof entry.paneId === 'number' ? entry.paneId : null,
    createdAt: entry.createdAt || '',
    updatedAt: entry.updatedAt || ''
  };
}

async function listPasswords() {
  const entries = await Promise.all(readRawEntries().map(toDecryptedEntry));
  return entries.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

async function findByOrigin(originOrUrl, paneId = null) {
  const targetOrigin = normalizeOrigin(originOrUrl);
  if (!targetOrigin) return [];
  const targetHost = getHostname(targetOrigin);
  const targetDomain = getRegistrableDomain(targetHost);
  const targetIsExactOnly = isIpOrLocalhost(targetHost);

  const all = await listPasswords();
  const matches = all.filter((entry) => {
    const entryOrigin = normalizeOrigin(entry.origin);
    if (!entryOrigin) return false;
    if (entryOrigin === targetOrigin) return true;
    if (targetIsExactOnly) return false;
    const entryHost = getHostname(entryOrigin);
    if (!entryHost || isIpOrLocalhost(entryHost)) return false;
    return getRegistrableDomain(entryHost) === targetDomain;
  });

  return matches.sort((a, b) => {
    const aPane = paneId !== null && a.paneId === paneId ? 1 : 0;
    const bPane = paneId !== null && b.paneId === paneId ? 1 : 0;
    if (aPane !== bPane) return bPane - aPane;

    const aExact = normalizeOrigin(a.origin) === targetOrigin ? 1 : 0;
    const bExact = normalizeOrigin(b.origin) === targetOrigin ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;

    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });
}

async function checkCredential({ origin, username, password }) {
  const targetOrigin = normalizeOrigin(origin);
  const userNorm = String(username || '').trim();
  const passStr = String(password || '');
  if (!targetOrigin || !passStr) {
    return { status: 'exists' };
  }

  const entries = readRawEntries();
  const match = entries.find(
    (entry) =>
      normalizeOrigin(entry.origin) === targetOrigin &&
      String(entry.username || '').trim() === userNorm
  );

  if (!match) {
    return { status: 'new' };
  }

  const existingPassword = await decryptPassword(match.passwordEnc);
  if (existingPassword === passStr) {
    return { status: 'exists', existingId: match.id };
  }

  return { status: 'update', existingId: match.id };
}

async function saveOrUpdatePassword({ id, origin, url, title, username, password, paneId }) {
  const entries = readRawEntries();
  const now = new Date().toISOString();
  const normalizedOrigin = normalizeOrigin(origin || url);
  const cleanUsername = String(username || '').trim();
  const cleanUrl = String(url || normalizedOrigin || '').trim();
  const cleanTitle = String(title || '').trim();
  const cleanPaneId = typeof paneId === 'number' && paneId >= 1 && paneId <= 4 ? paneId : null;
  const passwordEnc = await encryptPassword(password);

  let targetIndex = -1;
  if (id) {
    targetIndex = entries.findIndex((e) => e.id === id);
  } else if (normalizedOrigin) {
    targetIndex = entries.findIndex(
      (e) =>
        normalizeOrigin(e.origin) === normalizedOrigin &&
        String(e.username || '').trim() === cleanUsername
    );
  }

  let savedRaw;
  if (targetIndex >= 0) {
    const prev = entries[targetIndex];
    savedRaw = {
      ...prev,
      origin: normalizedOrigin || prev.origin,
      url: cleanUrl || prev.url,
      title: cleanTitle || prev.title,
      username: cleanUsername,
      passwordEnc,
      paneId: cleanPaneId !== null ? cleanPaneId : prev.paneId ?? null,
      updatedAt: now
    };
    entries[targetIndex] = savedRaw;
  } else {
    savedRaw = {
      id: crypto.randomUUID(),
      origin: normalizedOrigin,
      url: cleanUrl,
      title: cleanTitle,
      username: cleanUsername,
      passwordEnc,
      paneId: cleanPaneId,
      createdAt: now,
      updatedAt: now
    };
    entries.push(savedRaw);
  }

  writeRawEntries(entries);
  return toDecryptedEntry(savedRaw);
}

function deletePassword(id) {
  const entries = readRawEntries();
  const filtered = entries.filter((e) => e.id !== id);
  if (filtered.length !== entries.length) {
    writeRawEntries(filtered);
    return true;
  }
  return false;
}

async function exportBackup() {
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    entries: await listPasswords()
  };
}

async function importBackup(data) {
  const incoming = Array.isArray(data?.entries) ? data.entries : Array.isArray(data) ? data : [];
  let importedCount = 0;
  for (const item of incoming) {
    if (!item || (!item.origin && !item.url) || !item.password) continue;
    const normalizedOrigin = normalizeOrigin(item.origin || item.url);
    const existing = await checkCredential({
      origin: normalizedOrigin,
      username: item.username || '',
      password: item.password
    });
    if (existing.status === 'new') {
      await saveOrUpdatePassword({
        origin: normalizedOrigin,
        url: item.url || normalizedOrigin,
        title: item.title || '',
        username: item.username || '',
        password: item.password,
        paneId: typeof item.paneId === 'number' ? item.paneId : null
      });
      importedCount += 1;
    }
  }
  const all = await listPasswords();
  return { importedCount, total: all.length };
}

module.exports = {
  listPasswords,
  findByOrigin,
  checkCredential,
  saveOrUpdatePassword,
  deletePassword,
  exportBackup,
  importBackup
};
