import React, { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Download,
  ExternalLink,
  FileText,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { LibraryItem } from '../types/library';
import { CoverArtwork } from './CoverArtwork';

interface ReaderDetailModalProps {
  item: LibraryItem;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onClose: () => void;
  onEdit: (item: LibraryItem) => void;
  onDelete: (id: string) => Promise<void>;
}

function getSafeExternalUrl(url?: string): string {
  if (!url) return '';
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

export const ReaderDetailModal: React.FC<ReaderDetailModalProps> = ({
  item,
  isBookmarked,
  onToggleBookmark,
  onClose,
  onEdit,
  onDelete,
}) => {
  const hasPdf = Boolean(item.pdfUrl && item.pdfUrl.startsWith('/api/uploads/'));
  const safeExternalUrl = getSafeExternalUrl(item.externalUrl);

  const [activeTab, setActiveTab] = useState<'bacaan' | 'pdf'>(
    hasPdf && !item.sampleContent ? 'pdf' : 'bacaan'
  );
  const [largeText, setLargeText] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await onDelete(item.id);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Gagal menghapus koleksi. Silakan coba lagi.'
      );
      setDeleting(false);
    }
  };

  const isThesis = item.type === 'skripsi';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 backdrop-blur-[2px] p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-modal-title"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-xl bg-[#FBF9F5] border border-[#E6E0D4] shadow-2xl overflow-hidden">
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E6E0D4] bg-white px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0 text-xs text-[#57534E]">
            <span className="font-mono tabular-nums font-medium text-[#1C1917] shrink-0">
              {item.accessionCode}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {isThesis ? 'Arsip Skripsi' : 'Koleksi Buku'} / {item.category}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleBookmark(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isBookmarked
                  ? 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
                  : 'bg-[#F3EFE6] text-[#1C1917] hover:bg-[#EAE3D5]'
              }`}
            >
              {isBookmarked ? (
                <>
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Tersimpan</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  <span>Simpan</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onEdit(item)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3EFE6] px-3 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EAE3D5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup jendela baca"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3EFE6] hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Metadata Column */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="max-w-[240px] mx-auto lg:max-w-none">
                <CoverArtwork
                  title={item.title}
                  author={item.author}
                  type={item.type}
                  accessionCode={item.accessionCode}
                  coverUrl={item.coverUrl}
                  year={item.year}
                />
              </div>

              <div className="border-t border-[#E6E0D4] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-3">
                  Informasi Katalog
                </h3>
                <dl className="divide-y divide-[#E6E0D4] text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#57534E] shrink-0">Jenis</dt>
                    <dd className="text-right font-medium text-[#1C1917]">
                      {isThesis ? 'Skripsi (Tugas Akhir)' : 'Buku'}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#57534E] shrink-0">
                      {isThesis ? 'Penulis / Mahasiswa' : 'Penulis'}
                    </dt>
                    <dd className="text-right font-medium text-[#1C1917]">{item.author}</dd>
                  </div>
                  {isThesis && item.studentId ? (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#57534E] shrink-0">NIM</dt>
                      <dd className="text-right font-mono tabular-nums text-[#1C1917]">
                        {item.studentId}
                      </dd>
                    </div>
                  ) : null}
                  {isThesis && item.faculty ? (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#57534E] shrink-0">Fakultas</dt>
                      <dd className="text-right text-[#1C1917]">{item.faculty}</dd>
                    </div>
                  ) : null}
                  {isThesis && item.studyProgram ? (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#57534E] shrink-0">Program Studi</dt>
                      <dd className="text-right text-[#1C1917]">{item.studyProgram}</dd>
                    </div>
                  ) : null}
                  {isThesis && item.advisor ? (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#57534E] shrink-0">Pembimbing 1</dt>
                      <dd className="text-right text-[#1C1917]">{item.advisor}</dd>
                    </div>
                  ) : null}
                  {isThesis && item.coAdvisor ? (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#57534E] shrink-0">Pembimbing 2</dt>
                      <dd className="text-right text-[#1C1917]">{item.coAdvisor}</dd>
                    </div>
                  ) : null}
                  {!isThesis && item.publisher ? (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#57534E] shrink-0">Penerbit</dt>
                      <dd className="text-right text-[#1C1917]">{item.publisher}</dd>
                    </div>
                  ) : null}
                  {!isThesis && item.isbn ? (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#57534E] shrink-0">ISBN</dt>
                      <dd className="text-right font-mono tabular-nums text-[#1C1917]">
                        {item.isbn}
                      </dd>
                    </div>
                  ) : null}
                  {!isThesis && item.edition ? (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#57534E] shrink-0">Edisi</dt>
                      <dd className="text-right text-[#1C1917]">{item.edition}</dd>
                    </div>
                  ) : null}
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#57534E] shrink-0">Tahun</dt>
                    <dd className="text-right font-mono tabular-nums text-[#1C1917]">{item.year}</dd>
                  </div>
                  {item.pageCount ? (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#57534E] shrink-0">Halaman</dt>
                      <dd className="text-right font-mono tabular-nums text-[#1C1917]">
                        {item.pageCount} hlm.
                      </dd>
                    </div>
                  ) : null}
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#57534E] shrink-0">Bahasa</dt>
                    <dd className="text-right text-[#1C1917]">{item.language}</dd>
                  </div>
                </dl>

                {item.keywords.length > 0 ? (
                  <div className="mt-4 pt-3 border-t border-[#E6E0D4]">
                    <p className="text-xs text-[#57534E] mb-1">Kata Kunci</p>
                    <p className="text-sm text-[#1C1917] leading-relaxed">
                      {item.keywords.join(' · ')}
                    </p>
                  </div>
                ) : null}
              </div>

              {/* Safe Inline Delete Confirmation */}
              <div className="border-t border-[#E6E0D4] pt-4">
                {!confirmingDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A3412] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus koleksi ini</span>
                  </button>
                ) : (
                  <div className="rounded-lg border border-[#9A3412]/30 bg-white p-3.5 space-y-3">
                    <p className="text-xs text-[#1C1917] leading-relaxed">
                      Yakin ingin menghapus koleksi ini dari perpustakaan? Tindakan ini tidak bisa dibatalkan.
                    </p>
                    {deleteError ? (
                      <p className="text-xs text-[#9A3412]">{deleteError}</p>
                    ) : null}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleConfirmDelete}
                        className="rounded-md bg-[#9A3412] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7C2D12] disabled:opacity-60 cursor-pointer"
                      >
                        {deleting ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmingDelete(false)}
                        className="rounded-md bg-[#F3EFE6] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#EAE3D5] cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </aside>

            {/* Right Reading Column */}
            <div className="lg:col-span-8 space-y-6">
              <div>
                <p className="text-xs text-[#57534E] mb-2">
                  <span>{isThesis ? 'Skripsi' : 'Buku'}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">{item.year}</span>
                </p>
                <h2
                  id="reader-modal-title"
                  className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-tight text-balance"
                >
                  {item.title}
                </h2>
                <p className="mt-2 text-sm text-[#57534E]">
                  Oleh <span className="font-medium text-[#1C1917]">{item.author}</span>
                </p>
              </div>

              {/* Action links for PDF / External URL */}
              {hasPdf || safeExternalUrl ? (
                <div className="flex flex-wrap items-center gap-3 border-y border-[#E6E0D4] py-3.5">
                  {hasPdf ? (
                    <a
                      href={item.pdfUrl}
                      download={item.pdfName || `${item.accessionCode}.pdf`}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Unduh PDF ({item.pdfName || 'Dokumen.pdf'})</span>
                    </a>
                  ) : null}
                  {safeExternalUrl ? (
                    <a
                      href={safeExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span>Buka Tautan Referensi</span>
                    </a>
                  ) : null}
                </div>
              ) : null}

              {/* Reader Switcher & Text Size Control */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-lg bg-[#EFECE5] p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('bacaan')}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'bacaan'
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Ringkasan &amp; Pratinjau Teks
                  </button>
                  {hasPdf ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('pdf')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeTab === 'pdf'
                          ? 'bg-white text-[#1C1917] shadow-sm'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Baca File PDF</span>
                    </button>
                  ) : null}
                </div>

                {activeTab === 'bacaan' ? (
                  <div className="flex items-center gap-2 text-xs text-[#57534E]">
                    <span>Ukuran teks:</span>
                    <button
                      type="button"
                      onClick={() => setLargeText(false)}
                      className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                        !largeText ? 'bg-[#1C1917] text-white' : 'bg-[#EFECE5] text-[#1C1917]'
                      }`}
                    >
                      Normal
                    </button>
                    <button
                      type="button"
                      onClick={() => setLargeText(true)}
                      className={`rounded px-2.5 py-1 font-medium cursor-pointer ${
                        largeText ? 'bg-[#1C1917] text-white' : 'bg-[#EFECE5] text-[#1C1917]'
                      }`}
                    >
                      Besar
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Reader Canvas */}
              {activeTab === 'pdf' && hasPdf ? (
                <div className="rounded-xl border border-[#E6E0D4] bg-white overflow-hidden">
                  <iframe
                    src={item.pdfUrl}
                    title={`Pembaca PDF ${item.title}`}
                    className="w-full h-[540px] border-0"
                  />
                  <div className="border-t border-[#E6E0D4] bg-[#FBF9F5] px-4 py-2.5 text-xs text-[#57534E] flex items-center justify-between gap-3">
                    <span>Jika PDF tidak tampil di browser, Anda dapat membuka atau mengunduhnya langsung.</span>
                    <a
                      href={item.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
                    >
                      Buka Penuh
                    </a>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E6E0D4] bg-white p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-2.5">
                      {isThesis ? 'Ringkasan Penelitian' : 'Sinopsis Buku'}
                    </h3>
                    <p
                      className={`max-w-prose text-[#1C1917] leading-relaxed ${
                        largeText ? 'text-lg' : 'text-[15px]'
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>

                  {item.sampleContent ? (
                    <div className="border-t border-[#E6E0D4] pt-6">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-3">
                        {isThesis ? 'Abstrak & Kutipan Naskah' : 'Pratinjau Bab / Materi Bacaan'}
                      </h3>
                      <div
                        className={`max-w-prose whitespace-pre-line text-[#292524] leading-[1.8] ${
                          largeText ? 'text-lg' : 'text-[15px]'
                        }`}
                      >
                        {item.sampleContent}
                      </div>
                    </div>
                  ) : (
                    <div className="border-t border-[#E6E0D4] pt-5 text-sm text-[#57534E]">
                      {hasPdf
                        ? 'Koleksi ini dilengkapi dokumen PDF. Klik tab "Baca File PDF" di atas untuk membaca naskah lengkapnya.'
                        : safeExternalUrl
                        ? 'Klik "Buka Tautan Referensi" di atas untuk membaca sumber lengkapnya.'
                        : 'Belum ada pratinjau teks tambahan. Anda dapat menambahkannya melalui tombol Edit di kanan atas.'}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
