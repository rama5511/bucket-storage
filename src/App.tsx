import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { DropZone } from './components/DropZone';
import { ExplorerView } from './components/ExplorerView';
import { Modals } from './components/Modals';
import { Sidebar } from './components/Sidebar';
import { TopActionBar } from './components/TopActionBar';
import {
  createBucket,
  createFolder,
  deleteBucket,
  deleteFile,
  deleteFolderRecursive,
  getFileWithBlob,
  getFolderPath,
  getStorageOverview,
  initializeDefaultBucketIfFirstVisit,
  listDirectoryContents,
  loadCampusPresetBuckets,
  renameFile,
  renameFolder,
  uploadFilesToDirectory,
} from './services/indexedDbStorage';
import {
  ActiveModal,
  BreadcrumbItem,
  FileMetadata,
  FolderRecord,
  FolderStats,
  StorageOverview,
} from './types/storage';

interface FolderWithStats extends FolderRecord {
  stats: FolderStats;
}

interface ToastMessage {
  id: number;
  kind: 'success' | 'error';
  text: string;
}

export default function App() {
  const [overview, setOverview] = useState<StorageOverview>({
    buckets: [],
    totalBytes: 0,
    totalBuckets: 0,
  });
  const [activeBucketId, setActiveBucketId] = useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [folderChain, setFolderChain] = useState<FolderRecord[]>([]);
  const [folders, setFolders] = useState<FolderWithStats[]>([]);
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });
  const [isInitializing, setIsInitializing] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingPresets, setIsLoadingPresets] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((kind: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const refreshOverview = useCallback(async (preferredBucketId?: string | null) => {
    const data = await getStorageOverview();
    setOverview(data);

    setActiveBucketId((current) => {
      const target = preferredBucketId !== undefined ? preferredBucketId : current;
      if (target && data.buckets.some((b) => b.bucket.id === target)) {
        return target;
      }
      return data.buckets[0]?.bucket.id ?? null;
    });

    return data;
  }, []);

  const refreshDirectory = useCallback(async (bucketId: string | null, folderId: string | null) => {
    if (!bucketId) {
      setFolders([]);
      setFiles([]);
      setFolderChain([]);
      return;
    }

    const [contents, path] = await Promise.all([
      listDirectoryContents(bucketId, folderId),
      getFolderPath(bucketId, folderId),
    ]);

    setFolders(contents.folders);
    setFiles(contents.files);
    setFolderChain(path);
  }, []);

  // Initial IndexedDB boot
  useEffect(() => {
    let mounted = true;
    async function boot() {
      try {
        await initializeDefaultBucketIfFirstVisit();
        const data = await getStorageOverview();
        if (!mounted) return;
        setOverview(data);
        const firstBucketId = data.buckets[0]?.bucket.id ?? null;
        setActiveBucketId(firstBucketId);
        setActiveFolderId(null);
      } catch (err) {
        if (mounted) {
          showToast(
            'error',
            err instanceof Error ? err.message : 'Gagal mengakses IndexedDB browser.',
          );
        }
      } finally {
        if (mounted) setIsInitializing(false);
      }
    }
    boot();
    return () => {
      mounted = false;
    };
  }, [showToast]);

  // Reload directory whenever active bucket or folder changes
  useEffect(() => {
    if (isInitializing) return;
    refreshDirectory(activeBucketId, activeFolderId);
  }, [activeBucketId, activeFolderId, isInitializing, refreshDirectory]);

  const activeBucketSummary = useMemo(
    () => overview.buckets.find((b) => b.bucket.id === activeBucketId) ?? null,
    [overview.buckets, activeBucketId],
  );

  const breadcrumbs = useMemo<BreadcrumbItem[]>(() => {
    if (!activeBucketSummary) return [];
    const items: BreadcrumbItem[] = [
      { id: null, name: activeBucketSummary.bucket.name, type: 'bucket' },
    ];
    for (const folder of folderChain) {
      items.push({ id: folder.id, name: folder.name, type: 'folder' });
    }
    return items;
  }, [activeBucketSummary, folderChain]);

  const targetPathLabel = useMemo(() => {
    if (!activeBucketSummary) return '-';
    if (folderChain.length === 0) {
      return `${activeBucketSummary.bucket.name}/`;
    }
    return `${activeBucketSummary.bucket.name}/${folderChain.map((f) => f.name).join('/')}/`;
  }, [activeBucketSummary, folderChain]);

  const filteredFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter((f) => f.name.toLowerCase().includes(q));
  }, [folders, searchQuery]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) => f.name.toLowerCase().includes(q) || f.extension.toLowerCase().includes(q),
    );
  }, [files, searchQuery]);

  const handleSelectBucket = (bucketId: string) => {
    setActiveBucketId(bucketId);
    setActiveFolderId(null);
    setSearchQuery('');
  };

  const handleCreateBucket = async (name: string) => {
    const created = await createBucket(name);
    await refreshOverview(created.id);
    setActiveFolderId(null);
    setSearchQuery('');
    showToast('success', `Bucket "${created.name}" berhasil dibuat.`);
  };

  const handleCreateFolder = async (name: string) => {
    if (!activeBucketId) return;
    const created = await createFolder(activeBucketId, activeFolderId, name);
    await Promise.all([refreshOverview(), refreshDirectory(activeBucketId, activeFolderId)]);
    showToast('success', `Folder "${created.name}" berhasil dibuat.`);
  };

  const handleUploadFiles = async (incomingFiles: File[]) => {
    if (!activeBucketId || incomingFiles.length === 0) return;
    try {
      setIsUploading(true);
      const saved = await uploadFilesToDirectory(activeBucketId, activeFolderId, incomingFiles);
      await Promise.all([refreshOverview(), refreshDirectory(activeBucketId, activeFolderId)]);
      showToast('success', `${saved.length} file berhasil disimpan ke IndexedDB.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal mengunggah file.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    if (selected.length > 0) {
      handleUploadFiles(selected);
    }
  };

  const handleDeleteBucketConfirm = async (bucketId: string) => {
    const targetName =
      overview.buckets.find((b) => b.bucket.id === bucketId)?.bucket.name ?? 'bucket';
    await deleteBucket(bucketId);
    setActiveFolderId(null);
    setSearchQuery('');
    const nextOverview = await refreshOverview(null);
    const nextBucket = nextOverview.buckets[0]?.bucket.id ?? null;
    setActiveBucketId(nextBucket);
    showToast('success', `Bucket "${targetName}" telah dihapus.`);
  };

  const handleDeleteFolderConfirm = async (folderId: string) => {
    if (!activeBucketId) return;
    await deleteFolderRecursive(activeBucketId, folderId);
    await Promise.all([refreshOverview(), refreshDirectory(activeBucketId, activeFolderId)]);
    showToast('success', 'Folder dan seluruh isinya berhasil dihapus.');
  };

  const handleDeleteFile = async (file: FileMetadata) => {
    await deleteFile(file.id);
    await Promise.all([refreshOverview(), refreshDirectory(activeBucketId, activeFolderId)]);
    showToast('success', `File "${file.name}" dihapus.`);
  };

  const handleRenameItem = async (kind: 'folder' | 'file', id: string, newName: string) => {
    if (kind === 'folder') {
      await renameFolder(id, newName);
    } else {
      await renameFile(id, newName);
    }
    await Promise.all([refreshOverview(), refreshDirectory(activeBucketId, activeFolderId)]);
    showToast('success', 'Nama berhasil diperbarui.');
  };

  const handleDownloadFile = async (file: FileMetadata) => {
    const fullRecord = await getFileWithBlob(file.id);
    if (!fullRecord) {
      showToast('error', 'File tidak ditemukan di IndexedDB.');
      return;
    }
    const url = URL.createObjectURL(fullRecord.blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fullRecord.name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleLoadCampusPresets = async () => {
    try {
      setIsLoadingPresets(true);
      const result = await loadCampusPresetBuckets();
      await refreshOverview(activeBucketId ?? result.firstBucketId);
      await refreshDirectory(activeBucketId ?? result.firstBucketId, activeFolderId);
      showToast(
        'success',
        result.createdBuckets > 0
          ? `Preset 5 Bucket Kampus dimuat (${result.createdBuckets} bucket baru ditambahkan).`
          : 'Semua 5 Bucket Kampus preset sudah tersedia dan terverifikasi.',
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal memuat preset kampus.');
    } finally {
      setIsLoadingPresets(false);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0B1120] text-[#F9FAFB]">
      {/* Hidden native file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Left Sidebar */}
      <Sidebar
        buckets={overview.buckets}
        activeBucketId={activeBucketId}
        totalBytes={overview.totalBytes}
        totalBuckets={overview.totalBuckets}
        isLoadingPresets={isLoadingPresets}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onSelectBucket={handleSelectBucket}
        onOpenCreateBucket={() => setModal({ type: 'create-bucket' })}
        onLoadCampusPresets={handleLoadCampusPresets}
      />

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#0B1120]">
        <TopActionBar
          breadcrumbs={breadcrumbs}
          searchQuery={searchQuery}
          hasActiveBucket={Boolean(activeBucketSummary)}
          onSearchChange={setSearchQuery}
          onNavigateBreadcrumb={(folderId) => {
            setActiveFolderId(folderId);
            setSearchQuery('');
          }}
          onOpenCreateFolder={() => setModal({ type: 'create-folder' })}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onOpenDeleteBucket={() => {
            if (activeBucketSummary) {
              setModal({ type: 'delete-bucket', bucket: activeBucketSummary });
            }
          }}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        />

        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-5">
            <DropZone
              targetPathLabel={targetPathLabel}
              disabled={!activeBucketSummary || isUploading}
              isUploading={isUploading}
              onFilesDropped={handleUploadFiles}
              onClickBrowse={() => fileInputRef.current?.click()}
            />

            {isInitializing ? (
              <div className="space-y-3">
                <div className="h-14 animate-pulse rounded-xl border border-[#1F2937] bg-[#111827]" />
                <div className="h-44 animate-pulse rounded-xl border border-[#1F2937] bg-[#111827]" />
              </div>
            ) : (
              <ExplorerView
                folders={filteredFolders}
                files={filteredFiles}
                searchQuery={searchQuery}
                isBucketSelected={Boolean(activeBucketSummary)}
                onClearSearch={() => setSearchQuery('')}
                onOpenFolder={(folderId) => {
                  setActiveFolderId(folderId);
                  setSearchQuery('');
                }}
                onDeleteFolder={(folder) =>
                  setModal({ type: 'delete-folder', folder, stats: folder.stats })
                }
                onRenameFolder={(folder) =>
                  setModal({
                    type: 'rename-item',
                    kind: 'folder',
                    id: folder.id,
                    currentName: folder.name,
                  })
                }
                onPreviewFile={(file) => setModal({ type: 'preview-file', file })}
                onDownloadFile={handleDownloadFile}
                onDeleteFile={handleDeleteFile}
                onRenameFile={(file) =>
                  setModal({
                    type: 'rename-item',
                    kind: 'file',
                    id: file.id,
                    currentName: file.name,
                  })
                }
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <Modals
        modal={modal}
        onClose={() => setModal({ type: 'none' })}
        onCreateBucket={handleCreateBucket}
        onCreateFolder={handleCreateFolder}
        onConfirmDeleteBucket={handleDeleteBucketConfirm}
        onConfirmDeleteFolder={handleDeleteFolderConfirm}
        onRenameItem={handleRenameItem}
        onDownloadFile={handleDownloadFile}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-xs font-medium shadow-xl ${
            toast.kind === 'success'
              ? 'border-[#10B981]/30 bg-[#111827] text-[#F9FAFB]'
              : 'border-[#EF4444]/40 bg-[#111827] text-[#F87171]'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0 text-[#F87171]" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
