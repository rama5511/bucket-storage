import { Database, Loader2, Plus, Sparkles, X } from 'lucide-react';
import { BucketSummary } from '../types/storage';
import { formatBytes } from '../utils/formatters';

interface SidebarProps {
  buckets: BucketSummary[];
  activeBucketId: string | null;
  totalBytes: number;
  totalBuckets: number;
  isLoadingPresets: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectBucket: (bucketId: string) => void;
  onOpenCreateBucket: () => void;
  onLoadCampusPresets: () => void;
}

export function Sidebar({
  buckets,
  activeBucketId,
  totalBytes,
  totalBuckets,
  isLoadingPresets,
  isMobileOpen,
  onCloseMobile,
  onSelectBucket,
  onOpenCreateBucket,
  onLoadCampusPresets,
}: SidebarProps) {
  const sidebarContent = (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-[#1F2937] bg-[#111827]">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-[#1F2937] px-5 pt-5 pb-4">
        <div className="min-w-0">
          <h1 className="text-lg font-bold tracking-tight text-[#F9FAFB]">Bucket Storage</h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#9CA3AF]">
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#10B981]" aria-hidden="true" />
            <span className="truncate">Cloud Object Storage • Public</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#1F2937] hover:text-[#F9FAFB] lg:hidden"
          aria-label="Tutup navigasi"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary CTA: Buat bucket */}
      <div className="px-4 pt-4 pb-3">
        <button
          type="button"
          onClick={onOpenCreateBucket}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 text-sm font-semibold text-[#F9FAFB] transition-colors duration-150 hover:bg-[#4F46E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6366F1] whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Buat bucket</span>
        </button>
      </div>

      {/* Bucket List */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <div className="mb-2 px-2 text-xs font-medium text-[#9CA3AF]">
          Daftar Bucket ({buckets.length})
        </div>

        {buckets.length === 0 ? (
          <div className="mx-2 rounded-lg border border-dashed border-[#1F2937] px-3 py-6 text-center text-xs text-[#9CA3AF]">
            Belum ada bucket tersedia. Buat bucket baru atau muat preset kampus.
          </div>
        ) : (
          <nav className="space-y-1" aria-label="Daftar bucket">
            {buckets.map((summary) => {
              const isActive = summary.bucket.id === activeBucketId;
              return (
                <button
                  key={summary.bucket.id}
                  type="button"
                  onClick={() => {
                    onSelectBucket(summary.bucket.id);
                    onCloseMobile();
                  }}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-md border-l-2 px-3 py-2.5 text-left text-sm transition-colors duration-150 ${
                    isActive
                      ? 'border-l-[#6366F1] bg-[#1E1B4B] font-semibold text-[#F9FAFB]'
                      : 'border-l-transparent text-[#9CA3AF] hover:bg-[#1F2937]/60 hover:text-[#F9FAFB]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Database
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#818CF8]' : 'text-[#9CA3AF] group-hover:text-[#F9FAFB]'
                      }`}
                    />
                    <span className="truncate">{summary.bucket.name}</span>
                  </span>
                  <span
                    className={`shrink-0 font-mono text-xs tabular-nums ${
                      isActive ? 'text-[#C7D2FE]' : 'text-[#9CA3AF]'
                    }`}
                  >
                    {summary.itemCount}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="border-t border-[#1F2937] bg-[#111827] px-4 py-4">
        <p className="text-xs leading-relaxed text-[#9CA3AF]">
          Total terpakai:{' '}
          <span className="font-mono font-medium text-[#F9FAFB] tabular-nums">
            {formatBytes(totalBytes)}
          </span>{' '}
          di{' '}
          <span className="font-mono font-medium text-[#F9FAFB] tabular-nums">{totalBuckets}</span>{' '}
          bucket
        </p>
        <button
          type="button"
          onClick={onLoadCampusPresets}
          disabled={isLoadingPresets}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-[#374151] bg-[#1F2937]/70 px-3 py-2 text-xs font-medium text-[#D1D5DB] transition-colors duration-150 hover:border-[#4B5563] hover:bg-[#1F2937] hover:text-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
        >
          {isLoadingPresets ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#818CF8]" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-[#818CF8]" />
          )}
          <span>Muat Preset 5 Bucket Kampus</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden h-full lg:block">{sidebarContent}</div>

      {/* Mobile slide-over drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
