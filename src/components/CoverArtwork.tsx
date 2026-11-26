import React, { useState } from 'react';
import { BookOpen, GraduationCap } from 'lucide-react';
import type { CollectionType } from '../types/library';

interface CoverArtworkProps {
  title: string;
  author: string;
  type: CollectionType;
  accessionCode: string;
  coverUrl?: string;
  year?: number;
  className?: string;
}

function getSafeImageUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/images/') || url.startsWith('/api/uploads/')) {
    return url;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export const CoverArtwork: React.FC<CoverArtworkProps> = ({
  title,
  author,
  type,
  accessionCode,
  coverUrl,
  year,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeUrl = getSafeImageUrl(coverUrl);
  const showImage = Boolean(safeUrl) && !imgFailed;

  if (showImage) {
    return (
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#EFECE5] border border-[#E6E0D4] ${className}`}
      >
        <img
          src={safeUrl}
          alt={`Sampul ${type === 'buku' ? 'buku' : 'skripsi'} ${title}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const isThesis = type === 'skripsi';

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-lg border p-5 flex flex-col justify-between select-none ${
        isThesis
          ? 'bg-[#7F2912] border-[#66200D] text-[#FBF9F5]'
          : 'bg-[#1B3373] border-[#15285B] text-[#FBF9F5]'
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded border border-white/20"
      />
      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-wider text-white/80">
        <span>{accessionCode}</span>
        {isThesis ? (
          <GraduationCap className="h-4 w-4 text-white/80" aria-hidden="true" />
        ) : (
          <BookOpen className="h-4 w-4 text-white/80" aria-hidden="true" />
        )}
      </div>

      <div className="relative z-10 my-auto py-3">
        <p className="text-[11px] uppercase tracking-[0.14em] text-white/75 mb-2">
          {isThesis ? 'Arsip Skripsi' : 'Koleksi Buku'}
        </p>
        <h4 className="font-serif text-base sm:text-lg font-semibold leading-snug line-clamp-4 text-white">
          {title}
        </h4>
      </div>

      <div className="relative z-10 border-t border-white/20 pt-2.5 flex items-end justify-between gap-2 text-xs text-white/85">
        <span className="truncate">{author}</span>
        {year ? <span className="font-mono tabular-nums shrink-0">{year}</span> : null}
      </div>
    </div>
  );
};
