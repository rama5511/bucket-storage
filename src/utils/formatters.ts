import { ExtensionStyle } from '../types/storage';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  const value = bytes / Math.pow(k, i);
  if (i === 0) {
    return `${bytes} B`;
  }
  return `${value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2)} ${units[i]}`;
}

export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function extractExtension(filename: string): string {
  const clean = filename.trim();
  const lastDot = clean.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === clean.length - 1) {
    return 'FILE';
  }
  return clean.slice(lastDot + 1).toUpperCase();
}

export function getExtensionStyle(ext: string): ExtensionStyle {
  const normalized = ext.toUpperCase();
  switch (normalized) {
    case 'PDF':
      return {
        label: 'PDF',
        bgClass: 'bg-red-500/15',
        textClass: 'text-red-400',
        borderClass: 'border-red-500/30',
      };
    case 'DOC':
    case 'DOCX':
    case 'RTF':
      return {
        label: normalized,
        bgClass: 'bg-blue-500/15',
        textClass: 'text-blue-400',
        borderClass: 'border-blue-500/30',
      };
    case 'XLS':
    case 'XLSX':
    case 'CSV':
      return {
        label: normalized,
        bgClass: 'bg-emerald-500/15',
        textClass: 'text-emerald-400',
        borderClass: 'border-emerald-500/30',
      };
    case 'JPG':
    case 'JPEG':
    case 'PNG':
    case 'WEBP':
    case 'GIF':
    case 'SVG':
      return {
        label: normalized,
        bgClass: 'bg-amber-500/15',
        textClass: 'text-amber-300',
        borderClass: 'border-amber-500/30',
      };
    case 'PPT':
    case 'PPTX':
      return {
        label: normalized,
        bgClass: 'bg-orange-500/15',
        textClass: 'text-orange-400',
        borderClass: 'border-orange-500/30',
      };
    case 'ZIP':
    case 'RAR':
    case '7Z':
      return {
        label: normalized,
        bgClass: 'bg-indigo-500/15',
        textClass: 'text-indigo-300',
        borderClass: 'border-indigo-500/30',
      };
    default:
      return {
        label: normalized.slice(0, 6) || 'FILE',
        bgClass: 'bg-gray-700/40',
        textClass: 'text-gray-300',
        borderClass: 'border-gray-600/40',
      };
  }
}

export function sanitizeBucketName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^-+|-+$/g, '');
}

export function sanitizeEntryName(raw: string): string {
  return raw.trim().replace(/[\\/]/g, '_');
}

export function isImageExtension(ext: string): boolean {
  return ['JPG', 'JPEG', 'PNG', 'GIF', 'WEBP', 'SVG'].includes(ext.toUpperCase());
}

export function isPdfExtension(ext: string): boolean {
  return ext.toUpperCase() === 'PDF';
}

export function isTextPreviewable(ext: string): boolean {
  return ['TXT', 'CSV', 'JSON', 'MD', 'XML', 'LOG', 'TSV'].includes(ext.toUpperCase());
}
