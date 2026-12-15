import React, { useEffect, useState } from 'react';
import { AlertTriangle, Download, FileText, FolderPlus, Loader2, X } from 'lucide-react';
import { getFileWithBlob } from '../services/indexedDbStorage';
import { ActiveModal, FileMetadata } from '../types/storage';
import {
  formatBytes,
  formatDateTime,
  getExtensionStyle,
  isImageExtension,
  isPdfExtension,
  isTextPreviewable,
  sanitizeBucketName,
} from '../utils/formatters';

interface ModalsProps {
  modal: ActiveModal;
  onClose: () => void;
  onCreateBucket: (name: string) => Promise<void>;
  onCreateFolder: (name: string) => Promise<void>;
  onConfirmDeleteBucket: (bucketId: string) => Promise<void>;
  onConfirmDeleteFolder: (folderId: string) => Promise<void>;
  onRenameItem: (kind: 'folder' | 'file', id: string, newName: string) => Promise<void>;
  onDownloadFile: (file: FileMetadata) => void;
}

export function Modals({
  modal,
  onClose,
  onCreateBucket,
  onCreateFolder,
  onConfirmDeleteBucket,
  onConfirmDeleteFolder,
  onRenameItem,
  onDownloadFile,
}: ModalsProps) {
  useEffect(() => {
    if (modal.type === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal.type, onClose]);

  if (modal.type === 'none') {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className={`w-full rounded-xl border border-[#1F2937] bg-[#111827] shadow-2xl ${
          modal.type === 'preview-file' ? 'max-w-4xl' : 'max-w-md'
        }`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {modal.type === 'create-bucket' && (
          <NameInputModal
            title="Buat Bucket Baru"
            description="Nama bucket akan otomatis diformat dengan huruf kecil dan tanda hubung sesuai standar cloud storage."
            label="Nama Bucket"
            placeholder="contoh: arsip-fakultas-teknik"
            submitLabel="Buat bucket"
            initialValue=""
            previewTransform={(val) => sanitizeBucketName(val)}
            onClose={onClose}
            onSubmit={onCreateBucket}
          />
        )}

        {modal.type === 'create-folder' && (
          <NameInputModal
            title="Buat Folder Baru"
            description="Folder baru akan dibuat di direktori aktif saat ini."
            label="Nama Folder"
            placeholder="contoh: Semester_Genap_2026"
            submitLabel="Buat folder"
            initialValue=""
            onClose={onClose}
            onSubmit={onCreateFolder}
          />
        )}

        {modal.type === 'rename-item' && (
          <NameInputModal
            title={modal.kind === 'folder' ? 'Ganti Nama Folder' : 'Ganti Nama File'}
            description="Masukkan nama baru untuk item ini."
            label="Nama Baru"
            placeholder="Masukkan nama..."
            submitLabel="Simpan perubahan"
            initialValue={modal.currentName}
            onClose={onClose}
            onSubmit={(newName) => onRenameItem(modal.kind, modal.id, newName)}
          />
        )}

        {modal.type === 'delete-bucket' && (
          <ConfirmDeleteModal
            title={`Hapus bucket "${modal.bucket.bucket.name}"?`}
            message={`Tindakan ini akan menghapus permanen bucket beserta ${modal.bucket.folderCount} folder dan ${modal.bucket.fileCount} file (${formatBytes(modal.bucket.totalBytes)}) dari IndexedDB browser.`}
            confirmLabel="Ya, hapus bucket"
            onClose={onClose}
            onConfirm={() => onConfirmDeleteBucket(modal.bucket.bucket.id)}
          />
        )}

        {modal.type === 'delete-folder' && (
          <ConfirmDeleteModal
            title={`Hapus folder "${modal.folder.name}"?`}
            message={`Folder ini berisi ${modal.stats.itemCount} item (${formatBytes(modal.stats.totalBytes)}). Seluruh sub-folder dan file di dalamnya akan dihapus permanen.`}
            confirmLabel="Ya, hapus folder"
            onClose={onClose}
            onConfirm={() => onConfirmDeleteFolder(modal.folder.id)}
          />
        )}

        {modal.type === 'preview-file' && (
          <FilePreviewModal
            file={modal.file}
            onClose={onClose}
            onDownload={() => onDownloadFile(modal.file)}
          />
        )}
      </div>
    </div>
  );
}

interface NameInputModalProps {
  title: string;
  description: string;
  label: string;
  placeholder: string;
  submitLabel: string;
  initialValue: string;
  previewTransform?: (val: string) => string;
  onClose: () => void;
  onSubmit: (value: string) => Promise<void>;
}

function NameInputModal({
  title,
  description,
  label,
  placeholder,
  submitLabel,
  initialValue,
  previewTransform,
  onClose,
  onSubmit,
}: NameInputModalProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!value.trim()) {
      setError('Input tidak boleh kosong.');
      return;
    }
    try {
      setSubmitting(true);
      await onSubmit(value);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setSubmitting(false);
    }
  };

  const formattedPreview = previewTransform ? previewTransform(value) : null;

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-center justify-between border-b border-[#1F2937] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <FolderPlus className="h-4 w-4 text-[#818CF8]" />
          <h3 className="text-base font-semibold text-[#F9FAFB]">{title}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-[#9CA3AF] hover:bg-[#1F2937] hover:text-[#F9FAFB]"
          aria-label="Tutup modal"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 px-5 py-4">
        <p className="text-xs leading-relaxed text-[#9CA3AF]">{description}</p>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#D1D5DB]">{label}</label>
          <input
            type="text"
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-lg border border-[#374151] bg-[#0B1120] px-3.5 py-2.5 text-sm text-[#F9FAFB] placeholder-[#6B7280] focus:border-[#6366F1] focus:outline-none"
          />
          {previewTransform && value.trim() !== '' && (
            <p className="mt-1.5 text-xs text-[#9CA3AF]">
              ID Bucket:{' '}
              <span className="font-mono text-[#818CF8]">{formattedPreview || '(tidak valid)'}</span>
            </p>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#F87171]">
            {error}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-[#1F2937] px-5 py-3.5">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-[#374151] bg-[#1F2937] px-4 py-2 text-xs font-medium text-[#D1D5DB] transition-colors hover:bg-[#374151] hover:text-[#F9FAFB]"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-[#F9FAFB] transition-colors hover:bg-[#4F46E5] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{submitLabel}</span>
        </button>
      </div>
    </form>
  );
}

interface ConfirmDeleteModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

function ConfirmDeleteModal({
  title,
  message,
  confirmLabel,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    try {
      setSubmitting(true);
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between border-b border-[#1F2937] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-[#F87171]" />
          <h3 className="text-base font-semibold text-[#F9FAFB]">{title}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-[#9CA3AF] hover:bg-[#1F2937] hover:text-[#F9FAFB]"
          aria-label="Tutup modal"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-5 py-4">
        <p className="text-sm leading-relaxed text-[#D1D5DB]">{message}</p>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-[#1F2937] px-5 py-3.5">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-[#374151] bg-[#1F2937] px-4 py-2 text-xs font-medium text-[#D1D5DB] transition-colors hover:bg-[#374151] hover:text-[#F9FAFB]"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/20 px-4 py-2 text-xs font-semibold text-[#F87171] transition-colors hover:bg-[#EF4444]/30 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{confirmLabel}</span>
        </button>
      </div>
    </div>
  );
}

interface FilePreviewModalProps {
  file: FileMetadata;
  onClose: () => void;
  onDownload: () => void;
}

function FilePreviewModal({ file, onClose, onDownload }: FilePreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const extStyle = getExtensionStyle(file.extension);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    async function loadBlob() {
      try {
        setIsLoading(true);
        setLoadError(null);
        const record = await getFileWithBlob(file.id);
        if (!active) return;

        if (!record) {
          setLoadError('File tidak ditemukan di IndexedDB.');
          return;
        }

        createdUrl = URL.createObjectURL(record.blob);
        setObjectUrl(createdUrl);

        // Check if text-readable (plain text, CSV, JSON, or non-PK preset XML/CSV office sample)
        const ext = record.extension.toUpperCase();
        if (isTextPreviewable(ext)) {
          const text = await record.blob.text();
          if (active) setTextContent(text);
        } else if (['DOCX', 'XLSX'].includes(ext)) {
          const headerBytes = new Uint8Array(await record.blob.slice(0, 4).arrayBuffer());
          const isZipBinary = headerBytes[0] === 0x50 && headerBytes[1] === 0x4b;
          if (!isZipBinary && record.blob.size < 256 * 1024) {
            const text = await record.blob.text();
            if (active && !text.includes('\u0000')) {
              setTextContent(text);
            }
          }
        }
      } catch {
        if (active) setLoadError('Gagal memuat konten file.');
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadBlob();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [file.id]);

  const ext = file.extension.toUpperCase();
  const isImage = isImageExtension(ext);
  const isPdf = isPdfExtension(ext);

  return (
    <div className="flex max-h-[88vh] flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#1F2937] px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`inline-flex shrink-0 items-center rounded border px-2 py-0.5 font-mono text-xs font-semibold ${extStyle.bgClass} ${extStyle.textClass} ${extStyle.borderClass}`}
          >
            {extStyle.label}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[#F9FAFB]" title={file.name}>
              {file.name}
            </h3>
            <p className="mt-0.5 flex items-center gap-2 text-xs text-[#9CA3AF]">
              <span className="font-mono tabular-nums">{formatBytes(file.size)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDateTime(file.createdAt)}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3.5 py-1.5 text-xs font-semibold text-[#F9FAFB] transition-colors hover:bg-[#4F46E5]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#1F2937] hover:text-[#F9FAFB]"
            aria-label="Tutup pratinjau"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Preview Body */}
      <div className="flex-1 overflow-auto bg-[#0B1120] p-5">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center gap-2 text-sm text-[#9CA3AF]">
            <Loader2 className="h-4 w-4 animate-spin text-[#818CF8]" />
            <span>Membaca binary dari IndexedDB...</span>
          </div>
        ) : loadError ? (
          <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 p-6 text-center text-sm text-[#F87171]">
            {loadError}
          </div>
        ) : isImage && objectUrl ? (
          <div className="flex items-center justify-center">
            <img
              src={objectUrl}
              alt={file.name}
              className="max-h-[66vh] max-w-full rounded-lg border border-[#1F2937] object-contain"
            />
          </div>
        ) : isPdf && objectUrl ? (
          <iframe
            title={file.name}
            src={objectUrl}
            className="h-[66vh] w-full rounded-lg border border-[#1F2937] bg-white"
          />
        ) : textContent !== null ? (
          <pre className="max-h-[64vh] overflow-auto rounded-lg border border-[#1F2937] bg-[#111827] p-4 font-mono text-xs leading-relaxed text-[#E5E7EB] whitespace-pre-wrap">
            {textContent}
          </pre>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#1F2937] bg-[#111827] px-6 py-12 text-center">
            <FileText className="mb-3 h-10 w-10 text-[#818CF8]" />
            <h4 className="text-sm font-semibold text-[#F9FAFB]">{file.name}</h4>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-[#9CA3AF]">
              Format biner <span className="font-mono text-[#D1D5DB]">{file.extension}</span> tersimpan utuh di IndexedDB. Unduh file untuk membukanya menggunakan aplikasi dokumen pilihan Anda.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#9CA3AF]">
              <span>
                MIME: <span className="font-mono text-[#D1D5DB]">{file.mimeType}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Ukuran: <span className="font-mono text-[#D1D5DB]">{formatBytes(file.size)}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={onDownload}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-[#F9FAFB] transition-colors hover:bg-[#4F46E5]"
            >
              <Download className="h-4 w-4" />
              <span>Unduh File Asli</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
