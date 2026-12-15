import { ChevronRight, FolderPlus, Menu, Search, Trash2, Upload, X } from 'lucide-react';
import { BreadcrumbItem } from '../types/storage';

interface TopActionBarProps {
  breadcrumbs: BreadcrumbItem[];
  searchQuery: string;
  hasActiveBucket: boolean;
  onSearchChange: (value: string) => void;
  onNavigateBreadcrumb: (folderId: string | null) => void;
  onOpenCreateFolder: () => void;
  onTriggerUpload: () => void;
  onOpenDeleteBucket: () => void;
  onOpenMobileSidebar: () => void;
}

export function TopActionBar({
  breadcrumbs,
  searchQuery,
  hasActiveBucket,
  onSearchChange,
  onNavigateBreadcrumb,
  onOpenCreateFolder,
  onTriggerUpload,
  onOpenDeleteBucket,
  onOpenMobileSidebar,
}: TopActionBarProps) {
  return (
    <header className="flex flex-col gap-3 border-b border-[#1F2937] bg-[#0B1120] px-4 py-3.5 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
      {/* Left: Mobile menu button + Breadcrumb navigation */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="rounded-lg border border-[#1F2937] bg-[#111827] p-2 text-[#9CA3AF] transition-colors hover:text-[#F9FAFB] lg:hidden"
          aria-label="Buka daftar bucket"
        >
          <Menu className="h-4 w-4" />
        </button>

        {breadcrumbs.length === 0 ? (
          <span className="text-sm font-medium text-[#9CA3AF]">Tidak ada bucket dipilih</span>
        ) : (
          <nav className="flex min-w-0 flex-wrap items-center gap-1 text-sm" aria-label="Navigasi path">
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <div key={`${crumb.type}_${crumb.id ?? 'root'}`} className="flex min-w-0 items-center gap-1">
                  {index > 0 && <ChevronRight className="h-4 w-4 shrink-0 text-[#4B5563]" />}
                  <button
                    type="button"
                    onClick={() => onNavigateBreadcrumb(crumb.id)}
                    title={crumb.name}
                    className={`max-w-[200px] truncate rounded px-1.5 py-0.5 text-left transition-colors ${
                      isLast
                        ? 'font-bold text-[#818CF8]'
                        : 'font-medium text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F9FAFB]'
                    }`}
                  >
                    {crumb.name}
                  </button>
                </div>
              );
            })}
          </nav>
        )}
      </div>

      {/* Right: Search + Actions */}
      <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
        {/* Search Input */}
        <div className="relative min-w-[180px] flex-1 sm:w-56 sm:flex-initial">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            disabled={!hasActiveBucket}
            placeholder="Cari nama..."
            aria-label="Cari nama folder atau file"
            className="h-9 w-full rounded-lg border border-[#374151] bg-[#111827] pr-8 pl-9 text-sm text-[#F9FAFB] placeholder-[#9CA3AF] transition-colors focus:border-[#6366F1] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[#9CA3AF] hover:text-[#F9FAFB]"
              aria-label="Hapus pencarian"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Folder baru */}
        <button
          type="button"
          onClick={onOpenCreateFolder}
          disabled={!hasActiveBucket}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#374151] bg-[#1F2937] px-3.5 text-sm font-medium text-[#F9FAFB] transition-colors duration-150 hover:bg-[#374151] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <FolderPlus className="h-4 w-4 text-[#F59E0B]" />
          <span>Folder baru</span>
        </button>

        {/* Unggah file */}
        <button
          type="button"
          onClick={onTriggerUpload}
          disabled={!hasActiveBucket}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#6366F1] px-4 text-sm font-semibold text-[#F9FAFB] transition-colors duration-150 hover:bg-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Upload className="h-4 w-4" />
          <span>Unggah file</span>
        </button>

        {/* Hapus bucket */}
        <button
          type="button"
          onClick={onOpenDeleteBucket}
          disabled={!hasActiveBucket}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 text-sm font-medium text-[#F87171] transition-colors duration-150 hover:bg-[#EF4444]/20 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Trash2 className="h-4 w-4" />
          <span>Hapus bucket</span>
        </button>
      </div>
    </header>
  );
}
