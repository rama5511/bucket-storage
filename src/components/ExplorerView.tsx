import { Download, Eye, Folder, Pencil, Trash2 } from 'lucide-react';
import { FileMetadata, FolderRecord, FolderStats } from '../types/storage';
import { formatBytes, formatDateTime, getExtensionStyle } from '../utils/formatters';

interface FolderWithStats extends FolderRecord {
  stats: FolderStats;
}

interface ExplorerViewProps {
  folders: FolderWithStats[];
  files: FileMetadata[];
  searchQuery: string;
  isBucketSelected: boolean;
  onClearSearch: () => void;
  onOpenFolder: (folderId: string) => void;
  onDeleteFolder: (folder: FolderWithStats) => void;
  onRenameFolder: (folder: FolderWithStats) => void;
  onPreviewFile: (file: FileMetadata) => void;
  onDownloadFile: (file: FileMetadata) => void;
  onDeleteFile: (file: FileMetadata) => void;
  onRenameFile: (file: FileMetadata) => void;
}

export function ExplorerView({
  folders,
  files,
  searchQuery,
  isBucketSelected,
  onClearSearch,
  onOpenFolder,
  onDeleteFolder,
  onRenameFolder,
  onPreviewFile,
  onDownloadFile,
  onDeleteFile,
  onRenameFile,
}: ExplorerViewProps) {
  if (!isBucketSelected) {
    return (
      <div className="rounded-xl border border-[#1F2937] bg-[#111827] px-6 py-14 text-center">
        <p className="text-sm text-[#9CA3AF]">
          Pilih bucket di sidebar kiri atau buat bucket baru untuk mulai mengelola dokumen akademik.
        </p>
      </div>
    );
  }

  const isEmpty = folders.length === 0 && files.length === 0;

  if (isEmpty && searchQuery.trim() !== '') {
    return (
      <div className="rounded-xl border border-[#1F2937] bg-[#111827] px-6 py-14 text-center">
        <p className="text-sm text-[#9CA3AF]">
          Tidak ada folder atau file yang cocok dengan pencarian{' '}
          <span className="font-mono text-[#F9FAFB]">"{searchQuery}"</span>.
        </p>
        <button
          type="button"
          onClick={onClearSearch}
          className="mt-3 rounded-lg border border-[#374151] bg-[#1F2937] px-3.5 py-1.5 text-xs font-medium text-[#F9FAFB] transition-colors hover:bg-[#374151]"
        >
          Reset pencarian
        </button>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-xl border border-[#1F2937] bg-[#111827] px-6 py-14 text-center">
        <p className="text-sm text-[#9CA3AF]">
          Folder ini kosong. Unggah file atau buat folder baru.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Folders Section */}
      {folders.length > 0 && (
        <section aria-label="Daftar folder">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wide text-[#9CA3AF]">
              Folder ({folders.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {folders.map((folder) => (
              <div
                key={folder.id}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[#1F2937] bg-[#111827] px-4 py-3 transition-colors duration-150 hover:border-[#374151] hover:bg-[#172033]"
              >
                <button
                  type="button"
                  onClick={() => onOpenFolder(folder.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <Folder className="h-5 w-5 shrink-0 fill-[#F59E0B]/20 text-[#F59E0B]" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[#F9FAFB] group-hover:text-[#818CF8]">
                      {folder.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#9CA3AF]">
                      <span className="font-mono tabular-nums">{folder.stats.itemCount} item</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatBytes(folder.stats.totalBytes)}</span>
                    </div>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onRenameFolder(folder)}
                    title="Ganti nama folder"
                    aria-label={`Ganti nama folder ${folder.name}`}
                    className="rounded-md p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#1F2937] hover:text-[#F9FAFB]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFolder(folder)}
                    title="Hapus folder"
                    aria-label={`Hapus folder ${folder.name}`}
                    className="rounded-md p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#EF4444]/15 hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Files Section */}
      {files.length > 0 && (
        <section aria-label="Daftar file">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wide text-[#9CA3AF]">
              File ({files.length})
            </h2>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#1F2937] bg-[#111827]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#1F2937] bg-[#0F172A] text-xs font-medium text-[#9CA3AF]">
                    <th className="px-4 py-3">Tipe</th>
                    <th className="px-4 py-3">Nama Dokumen</th>
                    <th className="px-4 py-3 text-right">Ukuran</th>
                    <th className="hidden px-4 py-3 md:table-cell">Diunggah</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2937]">
                  {files.map((file) => {
                    const extStyle = getExtensionStyle(file.extension);
                    return (
                      <tr
                        key={file.id}
                        className="transition-colors duration-150 hover:bg-[#1F2937]/40"
                      >
                        <td className="w-24 px-4 py-3">
                          <span
                            className={`inline-flex min-w-[52px] items-center justify-center rounded border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide ${extStyle.bgClass} ${extStyle.textClass} ${extStyle.borderClass}`}
                          >
                            {extStyle.label}
                          </span>
                        </td>
                        <td className="max-w-[280px] px-4 py-3">
                          <button
                            type="button"
                            onClick={() => onPreviewFile(file)}
                            className="block w-full truncate text-left font-medium text-[#F9FAFB] transition-colors hover:text-[#818CF8]"
                            title={file.name}
                          >
                            {file.name}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-[#D1D5DB] tabular-nums whitespace-nowrap">
                          {formatBytes(file.size)}
                        </td>
                        <td className="hidden px-4 py-3 text-xs text-[#9CA3AF] tabular-nums whitespace-nowrap md:table-cell">
                          {formatDateTime(file.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onPreviewFile(file)}
                              title="Pratinjau file"
                              aria-label={`Pratinjau ${file.name}`}
                              className="inline-flex items-center gap-1 rounded-md border border-[#374151] bg-[#1F2937]/70 px-2.5 py-1 text-xs font-medium text-[#D1D5DB] transition-colors hover:border-[#6366F1]/50 hover:bg-[#1E1B4B] hover:text-[#F9FAFB]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Pratinjau</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDownloadFile(file)}
                              title="Unduh file"
                              aria-label={`Unduh ${file.name}`}
                              className="inline-flex items-center gap-1 rounded-md border border-[#374151] bg-[#1F2937]/70 px-2.5 py-1 text-xs font-medium text-[#D1D5DB] transition-colors hover:border-[#10B981]/50 hover:bg-[#10B981]/15 hover:text-[#34D399]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Unduh</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRenameFile(file)}
                              title="Ganti nama file"
                              aria-label={`Ganti nama ${file.name}`}
                              className="rounded-md p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#1F2937] hover:text-[#F9FAFB]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteFile(file)}
                              title="Hapus file"
                              aria-label={`Hapus ${file.name}`}
                              className="rounded-md p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#EF4444]/15 hover:text-[#F87171]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
