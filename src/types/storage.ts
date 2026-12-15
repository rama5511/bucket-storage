export interface BucketRecord {
  id: string;
  name: string;
  createdAt: number;
}

export interface FolderRecord {
  id: string;
  bucketId: string;
  parentId: string | null;
  name: string;
  createdAt: number;
}

export interface FileRecord {
  id: string;
  bucketId: string;
  folderId: string | null;
  name: string;
  extension: string;
  mimeType: string;
  size: number;
  createdAt: number;
  updatedAt: number;
  blob: Blob;
}

export type FileMetadata = Omit<FileRecord, 'blob'>;

export interface BucketSummary {
  bucket: BucketRecord;
  itemCount: number;
  folderCount: number;
  fileCount: number;
  totalBytes: number;
}

export interface FolderStats {
  itemCount: number;
  totalBytes: number;
}

export interface StorageOverview {
  buckets: BucketSummary[];
  totalBytes: number;
  totalBuckets: number;
}

export interface BreadcrumbItem {
  id: string | null;
  name: string;
  type: 'bucket' | 'folder';
}

export interface ExtensionStyle {
  label: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

export type ActiveModal =
  | { type: 'none' }
  | { type: 'create-bucket' }
  | { type: 'create-folder' }
  | { type: 'delete-bucket'; bucket: BucketSummary }
  | { type: 'delete-folder'; folder: FolderRecord; stats: FolderStats }
  | { type: 'rename-item'; kind: 'folder' | 'file'; id: string; currentName: string }
  | { type: 'preview-file'; file: FileMetadata };
