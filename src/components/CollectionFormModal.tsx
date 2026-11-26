import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  FileUp,
  GraduationCap,
  Image as ImageIcon,
  Trash2,
  X,
} from 'lucide-react';
import {
  BOOK_CATEGORIES,
  CURATED_COVERS,
  THESIS_FACULTIES,
  type CollectionType,
  type LibraryItem,
  type LibraryItemPayload,
} from '../types/library';

interface CollectionFormModalProps {
  initialItem?: LibraryItem | null;
  defaultType?: CollectionType;
  onClose: () => void;
  onSubmit: (payload: LibraryItemPayload, editingId?: string) => Promise<void>;
}

const MAX_PDF_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas dari perangkat Anda.'));
    reader.readAsDataURL(file);
  });
}

export const CollectionFormModal: React.FC<CollectionFormModalProps> = ({
  initialItem,
  defaultType,
  onClose,
  onSubmit,
}) => {
  const isEditing = Boolean(initialItem);
  const [step, setStep] = useState<1 | 2>(isEditing || defaultType ? 2 : 1);
  const [type, setType] = useState<CollectionType>(
    initialItem?.type || defaultType || 'buku'
  );

  // Core metadata
  const [title, setTitle] = useState(initialItem?.title || '');
  const [author, setAuthor] = useState(initialItem?.author || '');
  const [year, setYear] = useState(
    initialItem?.year ? String(initialItem.year) : String(new Date().getFullYear())
  );
  const [category, setCategory] = useState(
    initialItem?.category || BOOK_CATEGORIES[0]
  );
  const [pageCount, setPageCount] = useState(
    initialItem?.pageCount ? String(initialItem.pageCount) : ''
  );
  const [language, setLanguage] = useState(initialItem?.language || 'Bahasa Indonesia');
  const [keywordsText, setKeywordsText] = useState(
    initialItem?.keywords ? initialItem.keywords.join(', ') : ''
  );
  const [description, setDescription] = useState(initialItem?.description || '');
  const [sampleContent, setSampleContent] = useState(initialItem?.sampleContent || '');
  const [externalUrl, setExternalUrl] = useState(initialItem?.externalUrl || '');

  // Book fields
  const [publisher, setPublisher] = useState(initialItem?.publisher || '');
  const [isbn, setIsbn] = useState(initialItem?.isbn || '');
  const [edition, setEdition] = useState(initialItem?.edition || '');

  // Skripsi fields
  const [studentId, setStudentId] = useState(initialItem?.studentId || '');
  const [faculty, setFaculty] = useState(
    initialItem?.faculty || THESIS_FACULTIES[0]
  );
  const [studyProgram, setStudyProgram] = useState(initialItem?.studyProgram || '');
  const [advisor, setAdvisor] = useState(initialItem?.advisor || '');
  const [coAdvisor, setCoAdvisor] = useState(initialItem?.coAdvisor || '');

  // Cover & PDF state
  const [coverPreset, setCoverPreset] = useState<string>(() => {
    if (!initialItem) return '';
    const isCurated = CURATED_COVERS.some((c) => c.url === initialItem.coverUrl);
    return isCurated ? initialItem.coverUrl : '';
  });
  const [coverFileBase64, setCoverFileBase64] = useState('');
  const [coverFileName, setCoverFileName] = useState('');
  const [removeCover, setRemoveCover] = useState(false);

  const [pdfFileBase64, setPdfFileBase64] = useState('');
  const [pdfFileName, setPdfFileName] = useState(initialItem?.pdfName || '');
  const [removePdf, setRemovePdf] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const isThesis = type === 'skripsi';

  const handleSelectType = (selected: CollectionType) => {
    setType(selected);
    if (!isEditing && !coverFileBase64 && !coverPreset) {
      setCoverPreset(
        selected === 'skripsi' ? CURATED_COVERS[2].url : CURATED_COVERS[0].url
      );
    }
    setStep(2);
  };

  const handlePdfChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMessage('Mohon pilih berkas dengan format PDF (.pdf).');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setErrorMessage('Ukuran file PDF terlalu besar. Batas maksimal adalah 15 MB.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPdfFileBase64(dataUrl);
      setPdfFileName(file.name);
      setRemovePdf(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal membaca file PDF.'
      );
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Sampul harus berupa gambar JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMessage('Ukuran gambar sampul maksimal 4 MB.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setCoverFileBase64(dataUrl);
      setCoverFileName(file.name);
      setCoverPreset('');
      setRemoveCover(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal membaca gambar sampul.'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const trimmedTitle = title.trim();
    const trimmedAuthor = author.trim();

    if (trimmedTitle.length < 3) {
      setErrorMessage('Judul koleksi wajib diisi minimal 3 karakter.');
      return;
    }
    if (trimmedAuthor.length < 2) {
      setErrorMessage(
        isThesis
          ? 'Nama mahasiswa penulis skripsi wajib diisi.'
          : 'Nama penulis buku wajib diisi.'
      );
      return;
    }

    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
      setErrorMessage('Tahun harus berupa angka antara 1900 sampai 2100.');
      return;
    }

    let parsedPages: number | null = null;
    if (pageCount.trim()) {
      const n = Number(pageCount.trim());
      if (!Number.isInteger(n) || n < 1 || n > 20000) {
        setErrorMessage('Jumlah halaman harus berupa angka bulat positif.');
        return;
      }
      parsedPages = n;
    }

    const trimmedUrl = externalUrl.trim();
    if (trimmedUrl) {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setErrorMessage('Tautan baca harus diawali dengan https:// atau http://.');
          return;
        }
      } catch {
        setErrorMessage('Format tautan baca tidak valid. Contoh: https://kampus.ac.id/jurnal');
        return;
      }
    }

    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 8);

    const payload: LibraryItemPayload = {
      type,
      title: trimmedTitle,
      author: trimmedAuthor,
      year: parsedYear,
      category,
      description: description.trim(),
      sampleContent: sampleContent.trim(),
      pageCount: parsedPages,
      language: language.trim() || 'Bahasa Indonesia',
      keywords,
      externalUrl: trimmedUrl,
      ...(coverFileBase64
        ? { coverFileBase64, coverFileName }
        : removeCover
        ? { removeCover: true }
        : { coverPreset }),
      ...(pdfFileBase64
        ? { pdfFileBase64, pdfFileName }
        : removePdf
        ? { removePdf: true }
        : {}),
      ...(isThesis
        ? {
            studentId: studentId.trim(),
            faculty: faculty.trim(),
            studyProgram: studyProgram.trim(),
            advisor: advisor.trim(),
            coAdvisor: coAdvisor.trim(),
          }
        : {
            publisher: publisher.trim(),
            isbn: isbn.trim(),
            edition: edition.trim(),
          }),
    };

    setSubmitting(true);
    try {
      await onSubmit(payload, initialItem?.id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan data.'
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 backdrop-blur-[2px] p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-modal-title"
    >
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-xl bg-[#FBF9F5] border border-[#E6E0D4] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E6E0D4] bg-white px-5 sm:px-6 py-4 shrink-0">
          <div>
            <p className="text-xs text-[#57534E]">
              {isEditing
                ? 'Perbarui Data Koleksi'
                : step === 1
                ? 'Langkah 1 dari 2 · Pilih Jenis Koleksi'
                : `Langkah 2 dari 2 · Formulir ${isThesis ? 'Skripsi' : 'Buku'}`}
            </p>
            <h2
              id="form-modal-title"
              className="font-serif text-xl font-semibold text-[#1C1917] mt-0.5"
            >
              {isEditing
                ? `Edit ${isThesis ? 'Skripsi' : 'Buku'}`
                : step === 1
                ? 'Apa yang Ingin Anda Tambahkan?'
                : `Tambahkan ${isThesis ? 'Arsip Skripsi Baru' : 'Koleksi Buku Baru'}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3EFE6] hover:text-[#1C1917] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        {step === 1 ? (
          <div className="p-6 sm:p-8 space-y-6 overflow-y-auto">
            <p className="text-sm text-[#57534E] leading-relaxed max-w-xl">
              Pilih jenis koleksi terlebih dahulu agar kolom isian yang muncul sesuai dengan kebutuhan Anda. Jangan khawatir, Anda tetap bisa mengubahnya nanti.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleSelectType('buku')}
                className="group text-left rounded-xl border border-[#E6E0D4] bg-white p-6 hover:border-[#1E3A8A] hover:shadow-md transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A]">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <ArrowRight
                    className="h-4 w-4 text-[#57534E] group-hover:translate-x-1 group-hover:text-[#1E3A8A] transition-transform"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  Koleksi Buku
                </h3>
                <p className="mt-1.5 text-sm text-[#57534E] leading-relaxed">
                  Cocok untuk buku ajar, buku referensi, modul kuliah, novel, atau panduan praktis. Dilengkapi kolom penerbit dan ISBN.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectType('skripsi')}
                className="group text-left rounded-xl border border-[#E6E0D4] bg-white p-6 hover:border-[#9A3412] hover:shadow-md transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A3412]"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#9A3412]/10 text-[#9A3412]">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <ArrowRight
                    className="h-4 w-4 text-[#57534E] group-hover:translate-x-1 group-hover:text-[#9A3412] transition-transform"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  Arsip Skripsi
                </h3>
                <p className="mt-1.5 text-sm text-[#57534E] leading-relaxed">
                  Cocok untuk tugas akhir S1 atau karya ilmiah mahasiswa. Dilengkapi kolom NIM, program studi, fakultas, dan dosen pembimbing.
                </p>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="overflow-y-auto flex-1 p-5 sm:p-7 space-y-7">
              {/* Switcher strip at top of step 2 */}
              {!isEditing ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6E0D4]">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ganti Jenis Koleksi</span>
                  </button>

                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#EFECE5] p-1">
                    <button
                      type="button"
                      onClick={() => setType('buku')}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        !isThesis
                          ? 'bg-white text-[#1C1917] shadow-sm'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      Buku
                    </button>
                    <button
                      type="button"
                      onClick={() => setType('skripsi')}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isThesis
                          ? 'bg-white text-[#1C1917] shadow-sm'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      Skripsi
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Section 1: Informasi Utama */}
              <section className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#1C1917]">
                    1. Informasi Utama
                  </h3>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Kolom bertanda bintang (*) wajib diisi agar koleksi mudah dicari.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="field-title"
                    className="block text-sm font-medium text-[#1C1917] mb-1.5"
                  >
                    {isThesis ? 'Judul Lengkap Skripsi *' : 'Judul Buku *'}
                  </label>
                  <input
                    id="field-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      isThesis
                        ? 'Contoh: Perancangan Sistem Informasi Perpustakaan Berbasis Web'
                        : 'Contoh: Dasar-Dasar Pemrograman Web Modern'
                    }
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="field-author"
                      className="block text-sm font-medium text-[#1C1917] mb-1.5"
                    >
                      {isThesis ? 'Nama Mahasiswa / Penulis *' : 'Nama Penulis *'}
                    </label>
                    <input
                      id="field-author"
                      type="text"
                      required
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder={
                        isThesis
                          ? 'Contoh: Andi Pratama Putra'
                          : 'Contoh: Dr. Ratna Sari, M.Kom.'
                      }
                      className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-category"
                      className="block text-sm font-medium text-[#1C1917] mb-1.5"
                    >
                      Bidang / Kategori *
                    </label>
                    <select
                      id="field-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                    >
                      {BOOK_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="field-year"
                      className="block text-sm font-medium text-[#1C1917] mb-1.5"
                    >
                      {isThesis ? 'Tahun Lulus *' : 'Tahun Terbit *'}
                    </label>
                    <input
                      id="field-year"
                      type="number"
                      min={1900}
                      max={2100}
                      required
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-pages"
                      className="block text-sm font-medium text-[#1C1917] mb-1.5"
                    >
                      Jumlah Halaman <span className="text-xs font-normal text-[#57534E]">(Opsional)</span>
                    </label>
                    <input
                      id="field-pages"
                      type="number"
                      min={1}
                      max={20000}
                      value={pageCount}
                      onChange={(e) => setPageCount(e.target.value)}
                      placeholder="Contoh: 120"
                      className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-language"
                      className="block text-sm font-medium text-[#1C1917] mb-1.5"
                    >
                      Bahasa
                    </label>
                    <input
                      id="field-language"
                      type="text"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      placeholder="Bahasa Indonesia"
                      className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                    />
                  </div>
                </div>
              </section>

              {/* Section 2: Detail Khusus Buku / Skripsi */}
              <section className="space-y-4 border-t border-[#E6E0D4] pt-6">
                <div>
                  <h3 className="text-sm font-semibold text-[#1C1917]">
                    {isThesis ? '2. Data Akademik Skripsi' : '2. Data Penerbitan Buku'}
                  </h3>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    {isThesis
                      ? 'Membantu pembaca mencari skripsi berdasarkan kampus, jurusan, atau dosen pembimbing.'
                      : 'Informasi penerbit dan nomor ISBN jika tersedia pada halaman awal buku.'}
                  </p>
                </div>

                {isThesis ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="field-student-id"
                          className="block text-sm font-medium text-[#1C1917] mb-1.5"
                        >
                          NIM Mahasiswa <span className="text-xs font-normal text-[#57534E]">(Opsional)</span>
                        </label>
                        <input
                          id="field-student-id"
                          type="text"
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          placeholder="Contoh: 2110511048"
                          className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="field-faculty"
                          className="block text-sm font-medium text-[#1C1917] mb-1.5"
                        >
                          Fakultas
                        </label>
                        <select
                          id="field-faculty"
                          value={faculty}
                          onChange={(e) => setFaculty(e.target.value)}
                          className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                        >
                          {THESIS_FACULTIES.map((fac) => (
                            <option key={fac} value={fac}>
                              {fac}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="field-prodi"
                          className="block text-sm font-medium text-[#1C1917] mb-1.5"
                        >
                          Program Studi / Jurusan
                        </label>
                        <input
                          id="field-prodi"
                          type="text"
                          value={studyProgram}
                          onChange={(e) => setStudyProgram(e.target.value)}
                          placeholder="Contoh: Teknik Informatika"
                          className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="field-advisor"
                          className="block text-sm font-medium text-[#1C1917] mb-1.5"
                        >
                          Dosen Pembimbing Utama
                        </label>
                        <input
                          id="field-advisor"
                          type="text"
                          value={advisor}
                          onChange={(e) => setAdvisor(e.target.value)}
                          placeholder="Contoh: Dr. Budi Santoso, M.T."
                          className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="field-coadvisor"
                        className="block text-sm font-medium text-[#1C1917] mb-1.5"
                      >
                        Pembimbing Pendamping <span className="text-xs font-normal text-[#57534E]">(Opsional)</span>
                      </label>
                      <input
                        id="field-coadvisor"
                        type="text"
                        value={coAdvisor}
                        onChange={(e) => setCoAdvisor(e.target.value)}
                        placeholder="Contoh: Siti Rahmawati, S.Kom., M.Cs."
                        className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="field-publisher"
                        className="block text-sm font-medium text-[#1C1917] mb-1.5"
                      >
                        Penerbit
                      </label>
                      <input
                        id="field-publisher"
                        type="text"
                        value={publisher}
                        onChange={(e) => setPublisher(e.target.value)}
                        placeholder="Contoh: Pustaka Cendekia"
                        className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="field-isbn"
                        className="block text-sm font-medium text-[#1C1917] mb-1.5"
                      >
                        ISBN <span className="text-xs font-normal text-[#57534E]">(Opsional)</span>
                      </label>
                      <input
                        id="field-isbn"
                        type="text"
                        value={isbn}
                        onChange={(e) => setIsbn(e.target.value)}
                        placeholder="Contoh: 978-602-8412-19-4"
                        className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="field-edition"
                        className="block text-sm font-medium text-[#1C1917] mb-1.5"
                      >
                        Edisi / Cetakan <span className="text-xs font-normal text-[#57534E]">(Opsional)</span>
                      </label>
                      <input
                        id="field-edition"
                        type="text"
                        value={edition}
                        onChange={(e) => setEdition(e.target.value)}
                        placeholder="Contoh: Edisi Pertama"
                        className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* Section 3: Ringkasan & Isi Bacaan */}
              <section className="space-y-4 border-t border-[#E6E0D4] pt-6">
                <div>
                  <h3 className="text-sm font-semibold text-[#1C1917]">
                    3. Ringkasan &amp; Isi Bacaan
                  </h3>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Jelaskan secara singkat isi karya agar pembaca tahu apakah koleksi ini sesuai dengan kebutuhannya.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="field-description"
                    className="block text-sm font-medium text-[#1C1917] mb-1.5"
                  >
                    {isThesis ? 'Ringkasan Singkat Skripsi' : 'Sinopsis Buku'}
                  </label>
                  <textarea
                    id="field-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      isThesis
                        ? 'Tuliskan tujuan penelitian, metode yang digunakan, dan hasil utamanya dalam 2–4 kalimat...'
                        : 'Ceritakan secara singkat topik utama yang dibahas dalam buku ini...'
                    }
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-sample"
                    className="block text-sm font-medium text-[#1C1917] mb-1.5"
                  >
                    {isThesis
                      ? 'Abstrak Lengkap / Kutipan Naskah'
                      : 'Pratinjau Bab 1 / Materi Teks'}{' '}
                    <span className="text-xs font-normal text-[#57534E]">(Opsional)</span>
                  </label>
                  <textarea
                    id="field-sample"
                    rows={4}
                    value={sampleContent}
                    onChange={(e) => setSampleContent(e.target.value)}
                    placeholder="Anda bisa menempelkan teks abstrak atau bab pembuka di sini agar pembaca bisa membacanya langsung tanpa mengunduh file."
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-keywords"
                    className="block text-sm font-medium text-[#1C1917] mb-1.5"
                  >
                    Kata Kunci <span className="text-xs font-normal text-[#57534E]">(Pisahkan dengan tanda koma)</span>
                  </label>
                  <input
                    id="field-keywords"
                    type="text"
                    value={keywordsText}
                    onChange={(e) => setKeywordsText(e.target.value)}
                    placeholder="Contoh: UI/UX, Perpustakaan Digital, Pemula"
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                  />
                </div>
              </section>

              {/* Section 4: Berkas PDF, Tautan & Sampul */}
              <section className="space-y-5 border-t border-[#E6E0D4] pt-6">
                <div>
                  <h3 className="text-sm font-semibold text-[#1C1917]">
                    4. Berkas PDF, Tautan &amp; Sampul <span className="text-xs font-normal text-[#57534E]">(Semua Opsional)</span>
                  </h3>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Unggah file PDF agar bisa dibaca langsung di website, atau pilih desain sampul yang sudah tersedia.
                  </p>
                </div>

                {/* PDF Upload */}
                <div className="rounded-lg border border-dashed border-[#C7BEAC] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1C1917]">
                        File Dokumen PDF (Maks. 15 MB)
                      </p>
                      <p className="text-xs text-[#57534E] mt-0.5 truncate">
                        {pdfFileName && !removePdf
                          ? `Berkas dipilih: ${pdfFileName}`
                          : 'Belum ada file PDF diunggah.'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3EFE6] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EAE3D5] transition-colors cursor-pointer whitespace-nowrap">
                        <FileUp className="h-4 w-4" aria-hidden="true" />
                        <span>{pdfFileName && !removePdf ? 'Ganti PDF' : 'Pilih File PDF'}</span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={handlePdfChange}
                          className="sr-only"
                        />
                      </label>
                      {pdfFileName && !removePdf ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPdfFileBase64('');
                            setPdfFileName('');
                            setRemovePdf(true);
                          }}
                          aria-label="Hapus file PDF"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#9A3412] hover:bg-[#9A3412]/10 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* External Link */}
                <div>
                  <label
                    htmlFor="field-external-url"
                    className="block text-sm font-medium text-[#1C1917] mb-1.5"
                  >
                    Tautan Baca Online / Repositori <span className="text-xs font-normal text-[#57534E]">(Opsional)</span>
                  </label>
                  <input
                    id="field-external-url"
                    type="url"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://repository.kampus.ac.id/..."
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                  />
                </div>

                {/* Cover Picker */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#1C1917]">
                      Pilih Tampilan Sampul
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer">
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unggah Gambar Sendiri</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleCoverUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {coverFileName ? (
                    <div className="flex items-center justify-between rounded-lg border border-[#1E3A8A]/30 bg-white px-3.5 py-2.5 text-xs">
                      <span className="text-[#1C1917] truncate">
                        Sampul kustom dipilih: <strong>{coverFileName}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCoverFileBase64('');
                          setCoverFileName('');
                        }}
                        className="text-[#9A3412] font-medium hover:underline ml-3 shrink-0 cursor-pointer"
                      >
                        Batalkan
                      </button>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setCoverPreset('');
                        setCoverFileBase64('');
                        setCoverFileName('');
                        setRemoveCover(true);
                      }}
                      className={`relative rounded-lg border p-3 text-left transition-all cursor-pointer ${
                        !coverFileBase64 && (!coverPreset || removeCover)
                          ? 'border-[#1E3A8A] bg-white ring-2 ring-[#1E3A8A]/20'
                          : 'border-[#E6E0D4] bg-white hover:border-[#C7BEAC]'
                      }`}
                    >
                      <div className="aspect-[3/4] w-full rounded bg-[#1B3373] mb-2 flex items-center justify-center p-2 text-center">
                        <span className="font-serif text-[11px] text-white leading-tight">
                          Sampul Tipografi Otomatis
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#1C1917] truncate">
                        Tipografi Klasik
                      </p>
                    </button>

                    {CURATED_COVERS.map((preset) => {
                      const active = !coverFileBase64 && !removeCover && coverPreset === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setCoverPreset(preset.url);
                            setCoverFileBase64('');
                            setCoverFileName('');
                            setRemoveCover(false);
                          }}
                          className={`relative rounded-lg border p-3 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#1E3A8A] bg-white ring-2 ring-[#1E3A8A]/20'
                              : 'border-[#E6E0D4] bg-white hover:border-[#C7BEAC]'
                          }`}
                        >
                          <div className="relative aspect-[3/4] w-full overflow-hidden rounded bg-[#EFECE5] mb-2">
                            <img
                              src={preset.url}
                              alt={preset.label}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                            {active ? (
                              <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#1E3A8A] text-white">
                                <Check className="h-3 w-3" aria-hidden="true" />
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs font-medium text-[#1C1917] truncate">
                            {preset.label}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            </div>

            {/* Sticky Footer Action */}
            <div className="border-t border-[#E6E0D4] bg-white px-5 sm:px-6 py-4 shrink-0">
              {errorMessage ? (
                <p
                  role="alert"
                  className="mb-3 rounded-lg bg-[#9A3412]/10 px-3.5 py-2 text-xs font-medium text-[#9A3412]"
                >
                  {errorMessage}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#57534E]">
                  Semua data langsung tersimpan di katalog perpustakaan.
                </p>
                <div className="flex items-center gap-3 ml-auto">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={onClose}
                    className="rounded-lg border border-[#D6CEBE] bg-white px-4 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172D6B] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {submitting
                      ? 'Menyimpan...'
                      : isEditing
                      ? 'Simpan Perubahan'
                      : `Simpan ${isThesis ? 'Skripsi' : 'Buku'}`}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
