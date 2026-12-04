import fs from 'fs';
import path from 'path';

/**
 * Resolves persistent data and upload directories OUTSIDE atomic git deployment folders
 * (e.g. /var/www/<site>/deploys/<commit> -> /var/www/<site>/earthglaze-persistent/)
 * so pushing new code and switching `current` symlinks never overwrites live DB or uploads.
 */
function resolvePersistentRoot() {
  if (process.env.EARTHGLAZE_STORAGE_DIR) {
    return path.resolve(process.env.EARTHGLAZE_STORAGE_DIR);
  }

  const cwd = process.cwd();
  const normalized = cwd.replace(/\\/g, '/');
  const deploysMatch = normalized.match(/^(.*)\/deploys\/[^/]+$/);
  if (deploysMatch && deploysMatch[1]) {
    return path.join(deploysMatch[1], 'earthglaze-persistent');
  }

  return null;
}

export function getDataDir() {
  if (process.env.EARTHGLAZE_DATA_DIR) {
    return path.resolve(process.env.EARTHGLAZE_DATA_DIR);
  }
  const persistentRoot = resolvePersistentRoot();
  if (persistentRoot) {
    return path.join(persistentRoot, 'data');
  }
  return path.join(process.cwd(), 'data');
}

export function getDbPath() {
  return path.join(getDataDir(), 'earthglaze.db');
}

export function getUploadsDir() {
  if (process.env.EARTHGLAZE_UPLOADS_DIR) {
    return path.resolve(process.env.EARTHGLAZE_UPLOADS_DIR);
  }
  const persistentRoot = resolvePersistentRoot();
  if (persistentRoot) {
    return path.join(persistentRoot, 'uploads');
  }
  return path.join(process.cwd(), 'public', 'uploads');
}

export function getBackupsDir() {
  const persistentRoot = resolvePersistentRoot();
  if (persistentRoot) {
    return path.join(persistentRoot, 'backups');
  }
  return path.join(process.cwd(), 'data', 'backups');
}

/**
 * Safely migrates an existing database & uploaded files into the persistent directory
 * ONLY if the persistent database does not already exist. Never overwrites live data.
 */
export function ensurePersistentBootstrap() {
  const dataDir = getDataDir();
  const dbPath = getDbPath();
  const uploadsDir = getUploadsDir();
  const backupsDir = getBackupsDir();

  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  const cwd = process.cwd();
  const localDb = path.join(cwd, 'data', 'earthglaze.db');

  // If persistent DB is separate from cwd/data/earthglaze.db and doesn't exist yet, migrate newest DB
  if (!fs.existsSync(dbPath)) {
    let sourceDb = fs.existsSync(localDb) ? localDb : null;
    let newestMtime = sourceDb ? fs.statSync(sourceDb).mtimeMs : 0;

    // Check sibling deploy folders for any newer live DB from previous deployments
    const normalized = cwd.replace(/\\/g, '/');
    const deploysMatch = normalized.match(/^(.*)\/deploys\/[^/]+$/);
    if (deploysMatch && deploysMatch[1]) {
      const deploysDir = path.join(deploysMatch[1], 'deploys');
      if (fs.existsSync(deploysDir)) {
        for (const entry of fs.readdirSync(deploysDir)) {
          const candidateDb = path.join(deploysDir, entry, 'data', 'earthglaze.db');
          if (fs.existsSync(candidateDb)) {
            const mtime = fs.statSync(candidateDb).mtimeMs;
            if (mtime > newestMtime) {
              newestMtime = mtime;
              sourceDb = candidateDb;
            }
          }
          // Also copy any uploaded files from sibling deploy folders if not yet in persistent uploads
          const candidateUploads = path.join(deploysDir, entry, 'public', 'uploads');
          if (fs.existsSync(candidateUploads)) {
            for (const file of fs.readdirSync(candidateUploads)) {
              const src = path.join(candidateUploads, file);
              const dst = path.join(uploadsDir, file);
              if (fs.statSync(src).isFile() && !fs.existsSync(dst)) {
                fs.copyFileSync(src, dst);
              }
            }
          }
        }
      }
    }

    if (sourceDb && path.resolve(sourceDb) !== path.resolve(dbPath)) {
      if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      fs.copyFileSync(sourceDb, path.join(backupsDir, `earthglaze.pre-migrate.${stamp}.db`));
      fs.copyFileSync(sourceDb, dbPath);
    }
  }
}
