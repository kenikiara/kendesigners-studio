import { Directory, File, Paths } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';
import JSZip from 'jszip';
import { ymd } from './dates';

/**
 * Full backup: every table as JSON plus every photo/certificate, in one .zip.
 * File paths are stored relative ("@files/selfies/x.jpg") so a restore works on a new phone.
 */

const BACKUP_VERSION = 1;
const TABLES = ['settings', 'account', 'balance', 'trade', 'ledger', 'payout', 'habit_log', 'selfie', 'milestone'] as const;
const FILE_COLUMNS: Record<string, string[]> = {
  trade: ['before_uri', 'after_uri'],
  payout: ['cert_uri'],
  selfie: ['uri'],
};
const FOLDERS = ['charts', 'selfies', 'certificates', 'misc'];
const REF = '@files/';

type Row = Record<string, unknown>;

interface BackupJson {
  app: 'road-to-x5';
  version: number;
  created_at: string;
  tables: Record<string, Row[]>;
}

/** "file:///…/files/selfies/123.jpg" → "selfies/123.jpg" when it lives in one of our folders. */
function relativePath(uri: string): string | null {
  const m = uri.match(/\/(charts|selfies|certificates|misc)\/([^/]+)$/);
  return m ? `${m[1]}/${m[2]}` : null;
}

export async function createBackup(db: SQLiteDatabase, onProgress?: (msg: string) => void): Promise<File> {
  const zip = new JSZip();
  const tables: Record<string, Row[]> = {};
  let files = 0;

  for (const t of TABLES) {
    const rows = await db.getAllAsync<Row>(`SELECT * FROM ${t}`);
    for (const row of rows) {
      for (const col of FILE_COLUMNS[t] ?? []) {
        const uri = row[col];
        if (typeof uri !== 'string' || !uri) continue;
        const rel = relativePath(uri);
        const f = new File(uri);
        if (!rel || !f.exists) {
          row[col] = null;
          continue;
        }
        zip.file(`files/${rel}`, await f.bytes(), { binary: true, compression: 'STORE' });
        row[col] = REF + rel;
        files++;
        if (files % 10 === 0) onProgress?.(`Packed ${files} photos…`);
      }
    }
    tables[t] = rows;
  }

  const json: BackupJson = { app: 'road-to-x5', version: BACKUP_VERSION, created_at: new Date().toISOString(), tables };
  zip.file('backup.json', JSON.stringify(json));
  onProgress?.('Compressing…');
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });

  const out = new File(Paths.cache, `road-to-x5-backup-${ymd()}.zip`);
  if (out.exists) out.delete();
  out.create();
  out.writeSync(bytes);
  return out;
}

export interface BackupInfo {
  zip: JSZip;
  json: BackupJson;
  counts: Record<string, number>;
}

export async function readBackup(uri: string): Promise<BackupInfo> {
  const zip = await JSZip.loadAsync(await new File(uri).bytes());
  const entry = zip.file('backup.json');
  if (!entry) throw new Error('This is not a Road to X5 backup (backup.json missing).');
  const json = JSON.parse(await entry.async('string')) as BackupJson;
  if (json.app !== 'road-to-x5' || typeof json.tables !== 'object') throw new Error('Unrecognised backup file.');
  if (json.version > BACKUP_VERSION) throw new Error('This backup was made by a newer version of the app. Update the app first.');
  const counts = Object.fromEntries(TABLES.map((t) => [t, json.tables[t]?.length ?? 0]));
  return { zip, json, counts };
}

/** Replace ALL current data with the backup. */
export async function restoreBackup(db: SQLiteDatabase, info: BackupInfo, onProgress?: (msg: string) => void): Promise<void> {
  // 1. Write photos into the app folders first; map relative refs to new URIs.
  const uriFor = new Map<string, string>();
  const entries = Object.values(info.zip.files).filter((e) => !e.dir && e.name.startsWith('files/'));
  let n = 0;
  for (const e of entries) {
    const rel = e.name.slice('files/'.length);
    const [folder, name] = rel.split('/');
    if (!FOLDERS.includes(folder) || !name || name.includes('..')) continue;
    const dir = new Directory(Paths.document, folder);
    if (!dir.exists) dir.create({ intermediates: true });
    const dest = new File(dir, name);
    if (dest.exists) dest.delete();
    dest.create();
    dest.writeSync(await e.async('uint8array'));
    uriFor.set(REF + rel, dest.uri);
    if (++n % 10 === 0) onProgress?.(`Restored ${n} photos…`);
  }

  // 2. Replace table contents. Only columns that exist in our schema are accepted.
  onProgress?.('Restoring records…');
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (const t of [...TABLES].reverse()) await tx.runAsync(`DELETE FROM ${t}`);
    for (const t of TABLES) {
      const cols = new Set((await tx.getAllAsync<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name));
      for (const row of info.json.tables[t] ?? []) {
        const keys = Object.keys(row).filter((k) => cols.has(k));
        if (!keys.length) continue;
        const values = keys.map((k) => {
          const v = row[k];
          if (typeof v === 'string' && v.startsWith(REF)) return uriFor.get(v) ?? null;
          return v === undefined ? null : (v as string | number | null);
        });
        await tx.runAsync(`INSERT INTO ${t} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, ...values);
      }
    }
  });
}
