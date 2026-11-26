import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  FileText,
  GraduationCap,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { CollectionFormModal } from './components/CollectionFormModal';
import { CoverArtwork } from './components/CoverArtwork';
import { ReaderDetailModal } from './components/ReaderDetailModal';
import {
  BOOK_CATEGORIES,
  type CollectionType,
  type LibraryItem,
  type LibraryItemPayload,
} from './types/library';

type FilterTab = 'semua' | 'buku' | 'skripsi' | 'tersimpan';
type SortOrder = 'terbaru' | 'judul' | 'tahun';

const BOOKMARK_STORAGE_KEY = 'lokapustaka_saved_ids_v1';

export default function App() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('semua');
  const [selectedCategory, setSelectedCategory] = useState('semua');
  const [sortOrder, setSortOrder] = useState<SortOrder>('terbaru');

  // Saved reading list
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  // Modals & notifications
  const [activeReaderItem, setActiveReaderItem] = useState<LibraryItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LibraryItem | null>(null);
  const [defaultCreateType, setDefaultCreateType] = useState<CollectionType | undefined>(
    undefined
  );
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  const fetchItems = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/items');
      if (!res.ok) {
        throw new Error('Gagal memuat koleksi perpustakaan.');
      }
      const data = (await res.json()) as { items?: LibraryItem[] };
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke server perpustakaan.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchItems();
  }, []);

  const toggleBookmark = (id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        showToast('Dihapus dari Daftar Bacaan Saya.');
        return prev.filter((item) => item !== id);
      }
      showToast('Disimpan ke Daftar Bacaan Saya.');
      return [id, ...prev];
    });
  };

  const openCreateModal = (presetType?: CollectionType) => {
    setEditingItem(null);
    setDefaultCreateType(presetType);
    setFormOpen(true);
  };

  const openEditModal = (item: LibraryItem) => {
    setActiveReaderItem(null);
    setEditingItem(item);
    setDefaultCreateType(item.type);
    setFormOpen(true);
  };

  const handleSaveCollection = async (
    payload: LibraryItemPayload,
    editingId?: string
  ) => {
    const endpoint = editingId ? `/api/items/${editingId}` : '/api/items';
    const method = editingId ? 'PUT' : 'POST';

    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as { item?: LibraryItem; error?: string };
    if (!res.ok || !data.item) {
      throw new Error(data.error || 'Gagal menyimpan data koleksi.');
    }

    const savedItem = data.item;
    setItems((prev) => {
      if (editingId) {
        return prev.map((it) => (it.id === editingId ? savedItem : it));
      }
      return [savedItem, ...prev];
    });

    setFormOpen(false);
    setEditingItem(null);
    setActiveReaderItem(savedItem);
    showToast(
      editingId
        ? 'Perubahan koleksi berhasil disimpan.'
        : `${savedItem.type === 'skripsi' ? 'Skripsi' : 'Buku'} baru berhasil ditambahkan ke katalog.`
    );
  };

  const handleDeleteCollection = async (id: string) => {
    const res = await fetch(`/api/items/${id}`, { method: 'DELETE' });
    const data = (await res.json()) as { deletedId?: string; error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Gagal menghapus koleksi.');
    }
    setItems((prev) => prev.filter((it) => it.id !== id));
    setSavedIds((prev) => prev.filter((savedId) => savedId !== id));
    setActiveReaderItem(null);
    showToast('Koleksi berhasil dihapus dari perpustakaan.');
  };

  const scrollToCatalogWithFilter = (tab: FilterTab) => {
    setActiveTab(tab);
    const el = document.getElementById('katalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const stats = useMemo(() => {
    const totalBooks = items.filter((i) => i.type === 'buku').length;
    const totalTheses = items.filter((i) => i.type === 'skripsi').length;
    const savedExisting = savedIds.filter((id) =>
      items.some((it) => it.id === id)
    ).length;
    return {
      total: items.length,
      books: totalBooks,
      theses: totalTheses,
      saved: savedExisting,
    };
  }, [items, savedIds]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = items.filter((item) => {
      if (activeTab === 'buku' && item.type !== 'buku') return false;
      if (activeTab === 'skripsi' && item.type !== 'skripsi') return false;
      if (activeTab === 'tersimpan' && !savedIds.includes(item.id)) return false;

      if (selectedCategory !== 'semua' && item.category !== selectedCategory) {
        return false;
      }

      if (!q) return true;

      const haystack = [
        item.title,
        item.author,
        item.accessionCode,
        item.category,
        item.description,
        item.publisher || '',
        item.isbn || '',
        item.faculty || '',
        item.studyProgram || '',
        item.advisor || '',
        item.studentId || '',
        item.keywords.join(' '),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    return [...matched].sort((a, b) => {
      if (sortOrder === 'judul') {
        return a.title.localeCompare(b.title, 'id');
      }
      if (sortOrder === 'tahun') {
        return b.year - a.year;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [items, activeTab, savedIds, selectedCategory, searchQuery, sortOrder]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6E0D4] bg-[#FBF9F5]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#beranda"
            className="font-serif text-xl font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            LokaPustaka
          </a>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            <a
              href="#katalog"
              onClick={(e) => {
                e.preventDefault();
                scrollToCatalogWithFilter('semua');
              }}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Katalog
            </a>
            <a
              href="#katalog"
              onClick={(e) => {
                e.preventDefault();
                scrollToCatalogWithFilter('buku');
              }}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Koleksi Buku
            </a>
            <a
              href="#katalog"
              onClick={(e) => {
                e.preventDefault();
                scrollToCatalogWithFilter('skripsi');
              }}
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Arsip Skripsi
            </a>
            <a
              href="#panduan"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Panduan Pemula
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Koleksi</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section
          id="beranda"
          className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-8 sm:pt-12 pb-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center py-2">
              <p className="text-xs uppercase tracking-[0.14em] text-[#57534E] font-medium mb-3">
                Perpustakaan Digital Buku &amp; Skripsi
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-tight text-[#1C1917] leading-[1.15] text-balance">
                Ruang baca tenang untuk menyimpan buku dan arsip skripsi
              </h1>
              <p className="mt-4 text-base text-[#57534E] leading-relaxed max-w-xl">
                Dirancang agar mudah dipakai oleh siapa saja, termasuk pengguna baru. Cari bacaan berdasarkan judul atau jurusan, baca langsung di browser, atau tambahkan buku dan skripsi Anda dalam dua langkah singkat.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-3 text-sm font-medium text-white hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Tambah Buku atau Skripsi</span>
                </button>
                <a
                  href="#panduan"
                  className="inline-flex items-center gap-1.5 px-2 py-2.5 text-sm font-medium text-[#1C1917] hover:text-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Lihat Panduan Pemula</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <figure className="h-full flex flex-col">
                <div className="relative overflow-hidden rounded-xl border border-[#E6E0D4] bg-[#EFECE5] flex-1 min-h-[260px] lg:min-h-[340px]">
                  <img
                    src="/src/assets/images/library_hero_reading_1795676170684.jpg"
                    alt="Meja baca perpustakaan dengan buku terbuka dan naskah skripsi di bawah cahaya pagi"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="mt-2.5 text-xs text-[#57534E]">
                  Koleksi terbuka untuk buku referensi, bacaan umum, dan arsip tugas akhir mahasiswa.
                </figcaption>
              </figure>
            </div>
          </div>

          {/* 4-Column Full-Width Library Summary Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-[#E6E0D4] rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E6E0D4] overflow-hidden">
            <div className="p-5">
              <p className="text-xs text-[#57534E]">Total Koleksi</p>
              <p className="mt-1 font-serif text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#1C1917]">
                {stats.total}
              </p>
              <p className="mt-1 text-xs text-[#57534E]">Tersedia untuk dibaca</p>
            </div>

            <div className="p-5">
              <p className="text-xs text-[#57534E]">Koleksi Buku</p>
              <p className="mt-1 font-serif text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#1E3A8A]">
                {stats.books}
              </p>
              <p className="mt-1 text-xs text-[#57534E]">Buku ajar &amp; referensi</p>
            </div>

            <div className="p-5">
              <p className="text-xs text-[#57534E]">Arsip Skripsi</p>
              <p className="mt-1 font-serif text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#9A3412]">
                {stats.theses}
              </p>
              <p className="mt-1 text-xs text-[#57534E]">Tugas akhir mahasiswa</p>
            </div>

            <div className="p-5">
              <p className="text-xs text-[#57534E]">Daftar Bacaan Saya</p>
              <p className="mt-1 font-serif text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#1C1917]">
                {stats.saved}
              </p>
              <p className="mt-1 text-xs text-[#57534E]">Koleksi yang Anda simpan</p>
            </div>
          </div>
        </section>

        {/* Catalog Workspace */}
        <section
          id="katalog"
          className="mx-auto max-w-[1200px] px-4 sm:px-8 py-10 border-t border-[#E6E0D4]"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Katalog Perpustakaan
              </h2>
              <p className="mt-1 text-sm text-[#57534E]">
                Klik kartu mana saja untuk membaca sinopsis, abstrak, atau file PDF-nya.
              </p>
            </div>

            {/* Quick Add Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => openCreateModal('buku')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
                <span>+ Tambah Buku</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal('skripsi')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GraduationCap className="h-3.5 w-3.5 text-[#9A3412]" aria-hidden="true" />
                <span>+ Tambah Skripsi</span>
              </button>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="rounded-xl border border-[#E6E0D4] bg-white p-4 space-y-4 mb-8">
            <div className="flex flex-col lg:flex-row gap-3">
              {/* Search Box */}
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#57534E]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Cari koleksi buku atau skripsi"
                  placeholder="Cari judul, penulis, jurusan, dosen pembimbing, atau kata kunci..."
                  className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] pl-10 pr-9 py-2.5 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#1E3A8A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Bersihkan pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              {/* Category & Sort Controls */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                <select
                  aria-label="Saring berdasarkan bidang"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full sm:w-52 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                >
                  <option value="semua">Semua Bidang</option>
                  {BOOK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Urutkan koleksi"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                  className="w-full sm:w-44 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
                >
                  <option value="terbaru">Baru Ditambahkan</option>
                  <option value="tahun">Tahun Terbit Terbaru</option>
                  <option value="judul">Judul (A – Z)</option>
                </select>
              </div>
            </div>

            {/* Interactive Segmented Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#F0ECE1]">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EFE6] p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('semua')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'semua'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Semua Koleksi ({stats.total})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('buku')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'buku'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Buku ({stats.books})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('skripsi')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'skripsi'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Skripsi ({stats.theses})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('tersimpan')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'tersimpan'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Tersimpan ({stats.saved})
                </button>
              </div>

              <p className="text-xs text-[#57534E] font-mono tabular-nums">
                Menampilkan {filteredItems.length} koleksi
              </p>
            </div>
          </div>

          {/* Catalog Content States */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="rounded-xl border border-[#E6E0D4] bg-white p-5 space-y-4 animate-pulse"
                >
                  <div className="aspect-[3/4] w-40 mx-auto rounded-lg bg-[#EFECE5]" />
                  <div className="h-3 w-2/3 rounded bg-[#EFECE5]" />
                  <div className="h-5 w-full rounded bg-[#EFECE5]" />
                  <div className="h-4 w-1/2 rounded bg-[#EFECE5]" />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-xl border border-[#9A3412]/30 bg-white p-8 text-center max-w-lg mx-auto">
              <p className="font-serif text-lg font-semibold text-[#1C1917]">
                Katalog gagal dimuat
              </p>
              <p className="mt-2 text-sm text-[#57534E]">{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchItems()}
                className="mt-5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172D6B] cursor-pointer"
              >
                Coba Muat Ulang
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-xl border border-[#E6E0D4] bg-white p-10 text-center max-w-xl mx-auto">
              <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                {activeTab === 'tersimpan'
                  ? 'Daftar bacaan Anda masih kosong'
                  : 'Tidak ada koleksi yang cocok'}
              </h3>
              <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
                {activeTab === 'tersimpan'
                  ? 'Klik tombol "Simpan" pada kartu buku atau skripsi mana pun untuk menandainya sebagai bacaan favorit Anda.'
                  : 'Coba ubah kata kunci pencarian, pilih bidang lain, atau tambahkan koleksi baru ke perpustakaan.'}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('semua');
                    setActiveTab('semua');
                  }}
                  className="rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] hover:bg-[#F3EFE6] cursor-pointer"
                >
                  Tampilkan Semua Koleksi
                </button>
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172D6B] cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Tambah Koleksi Baru</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((item) => {
                const isSaved = savedIds.includes(item.id);
                const isThesis = item.type === 'skripsi';
                const hasPdf = Boolean(item.pdfUrl);

                return (
                  <article
                    key={item.id}
                    className="group flex flex-col rounded-xl border border-[#E6E0D4] bg-white p-5 transition-shadow hover:shadow-md"
                  >
                    {/* Clickable Top Area */}
                    <button
                      type="button"
                      onClick={() => setActiveReaderItem(item)}
                      className="text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded-lg"
                    >
                      <div className="w-full max-w-[190px] mx-auto mb-5">
                        <CoverArtwork
                          title={item.title}
                          author={item.author}
                          type={item.type}
                          accessionCode={item.accessionCode}
                          coverUrl={item.coverUrl}
                          year={item.year}
                        />
                      </div>

                      {/* Zero-Pill Unboxed Metadata Line */}
                      <p className="text-xs text-[#57534E] mb-1.5 flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`font-medium ${
                            isThesis ? 'text-[#9A3412]' : 'text-[#1E3A8A]'
                          }`}
                        >
                          {isThesis ? 'Skripsi' : 'Buku'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[160px]">
                          {isThesis && item.studyProgram
                            ? item.studyProgram
                            : item.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.year}</span>
                      </p>

                      <h3 className="font-serif text-lg font-semibold text-[#1C1917] leading-snug line-clamp-2 group-hover:text-[#1E3A8A] transition-colors">
                        {item.title}
                      </h3>

                      <p className="mt-1.5 text-sm font-medium text-[#44403C] truncate">
                        {item.author}
                      </p>

                      <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    </button>

                    {/* Footer Action Row */}
                    <div className="mt-5 pt-3.5 border-t border-[#F0ECE1] flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveReaderItem(item)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {hasPdf ? (
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : null}
                        <span>{hasPdf ? 'Baca PDF & Detail' : 'Baca Detail'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleBookmark(item.id)}
                        aria-label={
                          isSaved
                            ? `Hapus ${item.title} dari daftar bacaan`
                            : `Simpan ${item.title} ke daftar bacaan`
                        }
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSaved
                            ? 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
                            : 'text-[#57534E] hover:bg-[#F3EFE6] hover:text-[#1C1917]'
                        }`}
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Tersimpan</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Simpan</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Beginner Guide Section */}
        <section
          id="panduan"
          className="border-t border-[#E6E0D4] bg-white py-14"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs uppercase tracking-[0.14em] text-[#57534E] font-medium mb-2">
                Panduan untuk Pemula
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] text-balance">
                Tiga langkah sederhana memakai perpustakaan digital
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#57534E] leading-relaxed">
                Tidak perlu keahlian teknis. Semua tombol dan formulir dibuat ringkas dengan contoh pengisian yang jelas.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="border-t border-[#E6E0D4] pt-5">
                <p className="font-mono text-xs text-[#1E3A8A] font-medium mb-2">
                  01. Cari atau Saring
                </p>
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  Temukan bacaan tanpa bingung
                </h3>
                <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
                  Ketik judul, nama penulis, atau program studi di kotak pencarian. Gunakan tab <strong>Buku</strong> atau <strong>Skripsi</strong> untuk memisahkan koleksi dengan cepat.
                </p>
              </div>

              <div className="border-t border-[#E6E0D4] pt-5">
                <p className="font-mono text-xs text-[#1E3A8A] font-medium mb-2">
                  02. Baca Nyaman
                </p>
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  Pratinjau teks &amp; pembaca PDF
                </h3>
                <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
                  Klik kartu untuk membaca ringkasan, abstrak, atau file PDF langsung di layar. Tersedia pilihan ukuran teks <strong>Normal</strong> dan <strong>Besar</strong> agar mata tetap nyaman.
                </p>
              </div>

              <div className="border-t border-[#E6E0D4] pt-5">
                <p className="font-mono text-xs text-[#9A3412] font-medium mb-2">
                  03. Tambahkan Koleksi
                </p>
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  Unggah buku atau skripsi Anda
                </h3>
                <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
                  Tekan <strong>Tambah Koleksi</strong>, pilih Buku atau Skripsi, lalu isi judul dan penulis. Anda bisa melampirkan file PDF atau memilih sampul siap pakai.
                </p>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-[#E6E0D4] flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#57534E]">
                Siap mencoba menambahkan koleksi pertama Anda?
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openCreateModal('buku')}
                  className="rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tambah Buku Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => openCreateModal('skripsi')}
                  className="rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tambah Skripsi Sekarang
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E6E0D4] bg-[#FBF9F5] py-8">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#57534E]">
          <div>
            <span className="font-serif text-sm font-semibold text-[#1C1917]">
              LokaPustaka
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>Perpustakaan Digital Buku &amp; Arsip Skripsi Ramah Pemula</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#beranda" className="hover:text-[#1C1917] transition-colors">
              Ke Atas
            </a>
            <a href="#katalog" className="hover:text-[#1C1917] transition-colors">
              Katalog
            </a>
            <a href="#panduan" className="hover:text-[#1C1917] transition-colors">
              Panduan Pemula
            </a>
          </div>
        </div>
      </footer>

      {/* Guided Add / Edit Modal */}
      {formOpen ? (
        <CollectionFormModal
          initialItem={editingItem}
          defaultType={defaultCreateType}
          onClose={() => {
            setFormOpen(false);
            setEditingItem(null);
          }}
          onSubmit={handleSaveCollection}
        />
      ) : null}

      {/* Detail & Reader Modal */}
      {activeReaderItem ? (
        <ReaderDetailModal
          item={activeReaderItem}
          isBookmarked={savedIds.includes(activeReaderItem.id)}
          onToggleBookmark={toggleBookmark}
          onClose={() => setActiveReaderItem(null)}
          onEdit={openEditModal}
          onDelete={handleDeleteCollection}
        />
      ) : null}

      {/* Gentle Feedback Toast */}
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#1C1917] px-4 py-3 text-xs sm:text-sm font-medium text-[#FBF9F5] shadow-lg"
        >
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}
