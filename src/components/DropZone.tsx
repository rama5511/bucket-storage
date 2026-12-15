import React, { useRef, useState } from 'react';
import { CloudUpload } from 'lucide-react';

interface DropZoneProps {
  targetPathLabel: string;
  disabled: boolean;
  isUploading: boolean;
  onFilesDropped: (files: File[]) => void;
  onClickBrowse: () => void;
}

export function DropZone({
  targetPathLabel,
  disabled,
  isUploading,
  onFilesDropped,
  onClickBrowse,
}: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const dragDepthRef = useRef(0);

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    if (disabled) return;

    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length > 0) {
      onFilesDropped(droppedFiles);
    }
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      onClick={() => !disabled && onClickBrowse()}
      onKeyDown={(e) => {
        if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClickBrowse();
        }
      }}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-7 text-center transition-all duration-150 ${
        disabled
          ? 'cursor-not-allowed border-[#1F2937] bg-gray-900/20 opacity-50'
          : isDragOver
            ? 'border-[#6366F1] bg-[#6366F1]/10 shadow-[0_0_28px_rgba(99,102,241,0.22)]'
            : 'border-gray-700 bg-gray-900/40 hover:border-[#6366F1]/70 hover:bg-gray-900/60'
      }`}
    >
      <div
        className={`mb-2.5 flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
          isDragOver
            ? 'border-[#6366F1] bg-[#6366F1]/20 text-[#818CF8]'
            : 'border-[#1F2937] bg-[#111827] text-[#9CA3AF] group-hover:text-[#818CF8]'
        }`}
      >
        <CloudUpload className="h-5 w-5" />
      </div>
      <p className="text-sm text-[#D1D5DB]">
        {isUploading ? (
          <span className="font-medium text-[#818CF8]">Menyimpan file ke IndexedDB...</span>
        ) : (
          <>
            Seret file ke sini untuk mengunggah ke{' '}
            <span className="font-mono font-medium text-[#818CF8]">{targetPathLabel}</span>
          </>
        )}
      </p>
      <p className="mt-1 text-xs text-[#9CA3AF]">
        Mendukung PDF, DOCX, XLSX, JPG, PNG, CSV, dan dokumen akademik lainnya • Klik atau lepas file
      </p>
    </div>
  );
}
