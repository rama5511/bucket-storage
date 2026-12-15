import {
  BucketRecord,
  BucketSummary,
  FileMetadata,
  FileRecord,
  FolderRecord,
  FolderStats,
  StorageOverview,
} from '../types/storage';
import { extractExtension, sanitizeBucketName, sanitizeEntryName } from '../utils/formatters';
import {
  CAMPUS_PRESET_BUCKETS,
  createSamplePdfBlob,
  createSampleXlsxBlob,
  PresetFolderSpec,
} from '../utils/presetGenerator';

const DB_NAME = 'bucket_storage_academic_db';
const DB_VERSION = 1;

const STORE_BUCKETS = 'buckets';
const STORE_FOLDERS = 'folders';
const STORE_FILES = 'files';
const STORE_META = 'meta';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_BUCKETS)) {
        const bucketStore = db.createObjectStore(STORE_BUCKETS, { keyPath: 'id' });
        bucketStore.createIndex('name', 'name', { unique: true });
      }
      if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
        const folderStore = db.createObjectStore(STORE_FOLDERS, { keyPath: 'id' });
        folderStore.createIndex('bucketId', 'bucketId', { unique: false });
        folderStore.createIndex('parentId', 'parentId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        const fileStore = db.createObjectStore(STORE_FILES, { keyPath: 'id' });
        fileStore.createIndex('bucketId', 'bucketId', { unique: false });
        fileStore.createIndex('folderId', 'folderId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Gagal membuka IndexedDB.'));
  });
}

function txPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Operasi IndexedDB gagal.'));
  });
}

function waitTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Transaksi IndexedDB gagal.'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaksi IndexedDB dibatalkan.'));
  });
}

function stripBlob(file: FileRecord): FileMetadata {
  const { blob: _blob, ...meta } = file;
  return meta;
}

export async function initializeDefaultBucketIfFirstVisit(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORE_META, STORE_BUCKETS], 'readonly');
  const initialized = await txPromise<{ key: string; value: boolean } | undefined>(
    tx.objectStore(STORE_META).get('initialized'),
  );
  const existingBuckets = await txPromise<BucketRecord[]>(tx.objectStore(STORE_BUCKETS).getAll());
  db.close();

  if (initialized?.value || existingBuckets.length > 0) {
    return;
  }

  // Seed one initial workspace bucket on very first visit so the console opens ready to use
  const bucket = await createBucket('bucket-akademik');
  const folder = await createFolder(bucket.id, null, 'Data_Mahasiswa');

  const samplePdf = createSamplePdfBlob('Pedoman Akademik 2026', [
    'Dokumen ini disimpan secara persisten di IndexedDB browser.',
    'Anda dapat mengunggah PDF, DOCX, XLSX, dan JPG melalui tombol Unggah file atau Drag & Drop.',
  ]);
  const sampleXlsx = createSampleXlsxBlob(
    ['NIM', 'Nama', 'Prodi', 'IPK'],
    [
      ['2401001', 'Aulia Rahman', 'Informatika', '3.88'],
      ['2401002', 'Nadia Kusuma', 'Sistem Informasi', '3.92'],
    ],
  );

  await saveFileRecords([
    {
      id: generateId('file'),
      bucketId: bucket.id,
      folderId: folder.id,
      name: 'Pedoman_Akademik_2026.pdf',
      extension: 'PDF',
      mimeType: 'application/pdf',
      size: samplePdf.size,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      blob: samplePdf,
    },
    {
      id: generateId('file'),
      bucketId: bucket.id,
      folderId: folder.id,
      name: 'Rekap_Nilai_Mahasiswa.xlsx',
      extension: 'XLSX',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: sampleXlsx.size,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      blob: sampleXlsx,
    },
  ]);

  const dbWrite = await openDatabase();
  const writeTx = dbWrite.transaction(STORE_META, 'readwrite');
  writeTx.objectStore(STORE_META).put({ key: 'initialized', value: true });
  await waitTransaction(writeTx);
  dbWrite.close();
}

export async function getStorageOverview(): Promise<StorageOverview> {
  const db = await openDatabase();
  const tx = db.transaction([STORE_BUCKETS, STORE_FOLDERS, STORE_FILES], 'readonly');

  const [buckets, folders, files] = await Promise.all([
    txPromise<BucketRecord[]>(tx.objectStore(STORE_BUCKETS).getAll()),
    txPromise<FolderRecord[]>(tx.objectStore(STORE_FOLDERS).getAll()),
    txPromise<FileRecord[]>(tx.objectStore(STORE_FILES).getAll()),
  ]);
  db.close();

  buckets.sort((a, b) => a.createdAt - b.createdAt);

  let totalBytes = 0;
  const summaries: BucketSummary[] = buckets.map((bucket) => {
    const bucketFolders = folders.filter((f) => f.bucketId === bucket.id);
    const bucketFiles = files.filter((f) => f.bucketId === bucket.id);
    const bucketBytes = bucketFiles.reduce((acc, file) => acc + (file.size || 0), 0);
    totalBytes += bucketBytes;

    return {
      bucket,
      folderCount: bucketFolders.length,
      fileCount: bucketFiles.length,
      itemCount: bucketFolders.length + bucketFiles.length,
      totalBytes: bucketBytes,
    };
  });

  return {
    buckets: summaries,
    totalBytes,
    totalBuckets: summaries.length,
  };
}

export async function createBucket(rawName: string): Promise<BucketRecord> {
  const name = sanitizeBucketName(rawName);
  if (!name) {
    throw new Error('Nama bucket tidak valid. Gunakan huruf kecil, angka, atau tanda hubung.');
  }

  const db = await openDatabase();
  const checkTx = db.transaction(STORE_BUCKETS, 'readonly');
  const existing = await txPromise<BucketRecord[]>(checkTx.objectStore(STORE_BUCKETS).getAll());
  if (existing.some((b) => b.name.toLowerCase() === name.toLowerCase())) {
    db.close();
    throw new Error(`Bucket "${name}" sudah ada.`);
  }

  const record: BucketRecord = {
    id: generateId('bkt'),
    name,
    createdAt: Date.now(),
  };

  const writeTx = db.transaction([STORE_BUCKETS, STORE_META], 'readwrite');
  writeTx.objectStore(STORE_BUCKETS).add(record);
  writeTx.objectStore(STORE_META).put({ key: 'initialized', value: true });
  await waitTransaction(writeTx);
  db.close();

  return record;
}

export async function deleteBucket(bucketId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORE_BUCKETS, STORE_FOLDERS, STORE_FILES], 'readwrite');

  const folderStore = tx.objectStore(STORE_FOLDERS);
  const fileStore = tx.objectStore(STORE_FILES);

  const [folders, files] = await Promise.all([
    txPromise<FolderRecord[]>(folderStore.index('bucketId').getAll(bucketId)),
    txPromise<FileRecord[]>(fileStore.index('bucketId').getAll(bucketId)),
  ]);

  for (const folder of folders) {
    folderStore.delete(folder.id);
  }
  for (const file of files) {
    fileStore.delete(file.id);
  }
  tx.objectStore(STORE_BUCKETS).delete(bucketId);

  await waitTransaction(tx);
  db.close();
}

export async function createFolder(
  bucketId: string,
  parentId: string | null,
  rawName: string,
): Promise<FolderRecord> {
  const name = sanitizeEntryName(rawName);
  if (!name) {
    throw new Error('Nama folder tidak boleh kosong.');
  }

  const db = await openDatabase();
  const readTx = db.transaction(STORE_FOLDERS, 'readonly');
  const bucketFolders = await txPromise<FolderRecord[]>(
    readTx.objectStore(STORE_FOLDERS).index('bucketId').getAll(bucketId),
  );

  const duplicate = bucketFolders.some(
    (f) => f.parentId === parentId && f.name.toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) {
    db.close();
    throw new Error(`Folder "${name}" sudah ada di direktori ini.`);
  }

  const folder: FolderRecord = {
    id: generateId('fld'),
    bucketId,
    parentId,
    name,
    createdAt: Date.now(),
  };

  const writeTx = db.transaction(STORE_FOLDERS, 'readwrite');
  writeTx.objectStore(STORE_FOLDERS).add(folder);
  await waitTransaction(writeTx);
  db.close();

  return folder;
}

export async function listDirectoryContents(
  bucketId: string,
  folderId: string | null,
): Promise<{
  folders: Array<FolderRecord & { stats: FolderStats }>;
  files: FileMetadata[];
}> {
  const db = await openDatabase();
  const tx = db.transaction([STORE_FOLDERS, STORE_FILES], 'readonly');

  const [allFolders, allFiles] = await Promise.all([
    txPromise<FolderRecord[]>(tx.objectStore(STORE_FOLDERS).index('bucketId').getAll(bucketId)),
    txPromise<FileRecord[]>(tx.objectStore(STORE_FILES).index('bucketId').getAll(bucketId)),
  ]);
  db.close();

  // Helper to compute recursive folder stats
  const computeFolderStats = (targetId: string): FolderStats => {
    const childFolders = allFolders.filter((f) => f.parentId === targetId);
    const directFiles = allFiles.filter((f) => f.folderId === targetId);
    let itemCount = childFolders.length + directFiles.length;
    let totalBytes = directFiles.reduce((sum, f) => sum + (f.size || 0), 0);

    for (const child of childFolders) {
      const childStats = computeFolderStats(child.id);
      itemCount += childStats.itemCount;
      totalBytes += childStats.totalBytes;
    }

    return { itemCount, totalBytes };
  };

  const currentFolders = allFolders
    .filter((f) => f.parentId === folderId)
    .sort((a, b) => a.name.localeCompare(b.name, 'id'))
    .map((f) => ({
      ...f,
      stats: computeFolderStats(f.id),
    }));

  const currentFiles = allFiles
    .filter((f) => f.folderId === folderId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(stripBlob);

  return { folders: currentFolders, files: currentFiles };
}

export async function getFolderPath(bucketId: string, folderId: string | null): Promise<FolderRecord[]> {
  if (!folderId) {
    return [];
  }
  const db = await openDatabase();
  const tx = db.transaction(STORE_FOLDERS, 'readonly');
  const allFolders = await txPromise<FolderRecord[]>(
    tx.objectStore(STORE_FOLDERS).index('bucketId').getAll(bucketId),
  );
  db.close();

  const map = new Map<string, FolderRecord>(allFolders.map((f) => [f.id, f]));
  const chain: FolderRecord[] = [];
  let current: FolderRecord | undefined = map.get(folderId);
  const seen = new Set<string>();

  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    chain.unshift(current);
    current = current.parentId ? map.get(current.parentId) : undefined;
  }

  return chain;
}

export async function deleteFolderRecursive(bucketId: string, folderId: string): Promise<void> {
  const db = await openDatabase();
  const readTx = db.transaction([STORE_FOLDERS, STORE_FILES], 'readonly');
  const [allFolders, allFiles] = await Promise.all([
    txPromise<FolderRecord[]>(readTx.objectStore(STORE_FOLDERS).index('bucketId').getAll(bucketId)),
    txPromise<FileRecord[]>(readTx.objectStore(STORE_FILES).index('bucketId').getAll(bucketId)),
  ]);

  const toDeleteFolderIds = new Set<string>([folderId]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const folder of allFolders) {
      if (folder.parentId && toDeleteFolderIds.has(folder.parentId) && !toDeleteFolderIds.has(folder.id)) {
        toDeleteFolderIds.add(folder.id);
        expanded = true;
      }
    }
  }

  const writeTx = db.transaction([STORE_FOLDERS, STORE_FILES], 'readwrite');
  const folderStore = writeTx.objectStore(STORE_FOLDERS);
  const fileStore = writeTx.objectStore(STORE_FILES);

  for (const id of toDeleteFolderIds) {
    folderStore.delete(id);
  }
  for (const file of allFiles) {
    if (file.folderId && toDeleteFolderIds.has(file.folderId)) {
      fileStore.delete(file.id);
    }
  }

  await waitTransaction(writeTx);
  db.close();
}

export async function renameFolder(folderId: string, rawNewName: string): Promise<void> {
  const newName = sanitizeEntryName(rawNewName);
  if (!newName) {
    throw new Error('Nama folder tidak boleh kosong.');
  }

  const db = await openDatabase();
  const tx = db.transaction(STORE_FOLDERS, 'readwrite');
  const store = tx.objectStore(STORE_FOLDERS);
  const folder = await txPromise<FolderRecord | undefined>(store.get(folderId));
  if (!folder) {
    db.close();
    throw new Error('Folder tidak ditemukan.');
  }

  const siblings = await txPromise<FolderRecord[]>(store.index('bucketId').getAll(folder.bucketId));
  const duplicate = siblings.some(
    (s) => s.id !== folderId && s.parentId === folder.parentId && s.name.toLowerCase() === newName.toLowerCase(),
  );
  if (duplicate) {
    db.close();
    throw new Error(`Folder "${newName}" sudah ada.`);
  }

  store.put({ ...folder, name: newName });
  await waitTransaction(tx);
  db.close();
}

async function saveFileRecords(records: FileRecord[]): Promise<void> {
  if (records.length === 0) return;
  const db = await openDatabase();
  const tx = db.transaction(STORE_FILES, 'readwrite');
  const store = tx.objectStore(STORE_FILES);
  for (const rec of records) {
    store.put(rec);
  }
  await waitTransaction(tx);
  db.close();
}

export async function uploadFilesToDirectory(
  bucketId: string,
  folderId: string | null,
  fileList: File[],
): Promise<FileMetadata[]> {
  if (fileList.length === 0) return [];

  const db = await openDatabase();
  const readTx = db.transaction(STORE_FILES, 'readonly');
  const existingFiles = await txPromise<FileRecord[]>(
    readTx.objectStore(STORE_FILES).index('bucketId').getAll(bucketId),
  );
  db.close();

  const existingNames = new Set(
    existingFiles.filter((f) => f.folderId === folderId).map((f) => f.name.toLowerCase()),
  );

  const now = Date.now();
  const records: FileRecord[] = [];

  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    let candidateName = sanitizeEntryName(file.name) || `file_${now}_${i}`;

    // Deduplicate filename within the same directory if already exists
    if (existingNames.has(candidateName.toLowerCase())) {
      const dotIdx = candidateName.lastIndexOf('.');
      const base = dotIdx > 0 ? candidateName.slice(0, dotIdx) : candidateName;
      const ext = dotIdx > 0 ? candidateName.slice(dotIdx) : '';
      let counter = 1;
      while (existingNames.has(`${base} (${counter})${ext}`.toLowerCase())) {
        counter++;
      }
      candidateName = `${base} (${counter})${ext}`;
    }

    existingNames.add(candidateName.toLowerCase());

    const blob = new Blob([await file.arrayBuffer()], {
      type: file.type || 'application/octet-stream',
    });

    records.push({
      id: generateId('file'),
      bucketId,
      folderId,
      name: candidateName,
      extension: extractExtension(candidateName),
      mimeType: blob.type || 'application/octet-stream',
      size: blob.size,
      createdAt: now + i,
      updatedAt: now + i,
      blob,
    });
  }

  await saveFileRecords(records);
  return records.map(stripBlob);
}

export async function getFileWithBlob(fileId: string): Promise<FileRecord | null> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_FILES, 'readonly');
  const file = await txPromise<FileRecord | undefined>(tx.objectStore(STORE_FILES).get(fileId));
  db.close();
  return file ?? null;
}

export async function deleteFile(fileId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_FILES, 'readwrite');
  tx.objectStore(STORE_FILES).delete(fileId);
  await waitTransaction(tx);
  db.close();
}

export async function renameFile(fileId: string, rawNewName: string): Promise<void> {
  const newName = sanitizeEntryName(rawNewName);
  if (!newName) {
    throw new Error('Nama file tidak boleh kosong.');
  }

  const db = await openDatabase();
  const tx = db.transaction(STORE_FILES, 'readwrite');
  const store = tx.objectStore(STORE_FILES);
  const file = await txPromise<FileRecord | undefined>(store.get(fileId));
  if (!file) {
    db.close();
    throw new Error('File tidak ditemukan.');
  }

  const siblings = await txPromise<FileRecord[]>(store.index('bucketId').getAll(file.bucketId));
  const duplicate = siblings.some(
    (s) => s.id !== fileId && s.folderId === file.folderId && s.name.toLowerCase() === newName.toLowerCase(),
  );
  if (duplicate) {
    db.close();
    throw new Error(`File "${newName}" sudah ada di direktori ini.`);
  }

  store.put({
    ...file,
    name: newName,
    extension: extractExtension(newName),
    updatedAt: Date.now(),
  });

  await waitTransaction(tx);
  db.close();
}

export async function loadCampusPresetBuckets(): Promise<{ createdBuckets: number; firstBucketId: string }> {
  const db = await openDatabase();
  const readTx = db.transaction([STORE_BUCKETS, STORE_FOLDERS, STORE_FILES], 'readonly');
  const [existingBuckets, existingFolders, existingFiles] = await Promise.all([
    txPromise<BucketRecord[]>(readTx.objectStore(STORE_BUCKETS).getAll()),
    txPromise<FolderRecord[]>(readTx.objectStore(STORE_FOLDERS).getAll()),
    txPromise<FileRecord[]>(readTx.objectStore(STORE_FILES).getAll()),
  ]);
  db.close();

  const bucketByName = new Map(existingBuckets.map((b) => [b.name.toLowerCase(), b]));
  let createdBuckets = 0;
  let firstBucketId = existingBuckets[0]?.id ?? '';

  const seedFolderTree = async (
    bucketId: string,
    parentId: string | null,
    folderSpecs: PresetFolderSpec[],
    currentBucketFolders: FolderRecord[],
    currentBucketFiles: FileRecord[],
  ) => {
    for (const fSpec of folderSpecs) {
      let folder = currentBucketFolders.find(
        (f) => f.parentId === parentId && f.name.toLowerCase() === fSpec.name.toLowerCase(),
      );
      if (!folder) {
        folder = await createFolder(bucketId, parentId, fSpec.name);
        currentBucketFolders.push(folder);
      }

      if (fSpec.files && fSpec.files.length > 0) {
        const newRecords: FileRecord[] = [];
        for (const fileSpec of fSpec.files) {
          const exists = currentBucketFiles.some(
            (ef) => ef.folderId === folder!.id && ef.name.toLowerCase() === fileSpec.name.toLowerCase(),
          );
          if (!exists) {
            const blob = await fileSpec.createBlob();
            const rec: FileRecord = {
              id: generateId('file'),
              bucketId,
              folderId: folder.id,
              name: fileSpec.name,
              extension: extractExtension(fileSpec.name),
              mimeType: blob.type || 'application/octet-stream',
              size: blob.size,
              createdAt: Date.now(),
              updatedAt: Date.now(),
              blob,
            };
            newRecords.push(rec);
            currentBucketFiles.push(rec);
          }
        }
        if (newRecords.length > 0) {
          await saveFileRecords(newRecords);
        }
      }

      if (fSpec.folders && fSpec.folders.length > 0) {
        await seedFolderTree(bucketId, folder.id, fSpec.folders, currentBucketFolders, currentBucketFiles);
      }
    }
  };

  for (const preset of CAMPUS_PRESET_BUCKETS) {
    let bucket = bucketByName.get(preset.name.toLowerCase());
    if (!bucket) {
      bucket = await createBucket(preset.name);
      bucketByName.set(preset.name.toLowerCase(), bucket);
      createdBuckets++;
    }
    if (!firstBucketId) {
      firstBucketId = bucket.id;
    }

    const bucketFolders = existingFolders.filter((f) => f.bucketId === bucket!.id);
    const bucketFiles = existingFiles.filter((f) => f.bucketId === bucket!.id);

    await seedFolderTree(bucket.id, null, preset.folders, bucketFolders, bucketFiles);

    if (preset.files.length > 0) {
      const rootRecords: FileRecord[] = [];
      for (const fileSpec of preset.files) {
        const exists = bucketFiles.some(
          (ef) => ef.folderId === null && ef.name.toLowerCase() === fileSpec.name.toLowerCase(),
        );
        if (!exists) {
          const blob = await fileSpec.createBlob();
          const rec: FileRecord = {
            id: generateId('file'),
            bucketId: bucket.id,
            folderId: null,
            name: fileSpec.name,
            extension: extractExtension(fileSpec.name),
            mimeType: blob.type || 'application/octet-stream',
            size: blob.size,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            blob,
          };
          rootRecords.push(rec);
          bucketFiles.push(rec);
        }
      }
      if (rootRecords.length > 0) {
        await saveFileRecords(rootRecords);
      }
    }
  }

  return { createdBuckets, firstBucketId };
}
