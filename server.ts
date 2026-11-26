import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';

type CollectionType = 'buku' | 'skripsi';

interface LibraryItem {
  id: string;
  accessionCode: string;
  type: CollectionType;
  title: string;
  author: string;
  year: number;
  category: string;
  description: string;
  sampleContent: string;
  pageCount: number | null;
  language: string;
  keywords: string[];
  coverUrl: string;
  pdfUrl: string;
  pdfName: string;
  externalUrl: string;
  publisher?: string;
  isbn?: string;
  edition?: string;
  studentId?: string;
  faculty?: string;
  studyProgram?: string;
  advisor?: string;
  coAdvisor?: string;
  createdAt: string;
  updatedAt: string;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const LIBRARY_FILE = path.resolve(DATA_DIR, 'library.json');

const ALLOWED_COVER_PRESETS = new Set([
  '/src/assets/images/cover_buku_literasi_1795676170556.jpg',
  '/src/assets/images/cover_buku_sains_1795676170984.jpg',
  '/src/assets/images/cover_skripsi_arsip_1795676171603.jpg',
]);

const MAX_PDF_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function ensureStorageDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function getSeedItems(): LibraryItem[] {
  const now = new Date('2026-10-15T09:00:00.000Z').toISOString();
  return [
    {
      id: 'bk-001',
      accessionCode: 'BK-2026-001',
      type: 'buku',
      title: 'Pengantar Algoritma dan Struktur Data untuk Pemula',
      author: 'Dr. Hendra Wijaya, M.Kom.',
      year: 2024,
      category: 'Teknologi & Komputer',
      description:
        'Panduan langkah demi langkah memahami logika pemrograman, struktur data dasar (array, linked list, stack, queue, tree), serta analisis kompleksitas waktu dengan ilustrasi kasus sehari-hari.',
      sampleContent:
        'Bab 1: Mengapa Struktur Data Penting?\n\nBayangkan sebuah perpustakaan tanpa sistem katalog. Menemukan satu judul buku di antara sepuluh ribu rak akan memakan waktu berjam-jam. Dalam ilmu komputer, struktur data berperan sebagai sistem rak dan katalog tersebut.\n\nPada bab pertama ini, pembaca pemula akan mengenal konsep efisiensi melalui contoh pencarian berurutan (linear search) dibandingkan pencarian biner (binary search) pada data yang sudah terurut.\n\nBab 2: Daftar Berantai dan Tumpukan\n\nSetiap struktur memiliki kegunaan spesifik: tumpukan (stack) bekerja layaknya tumpukan piring di meja makan—yang terakhir diletakkan akan pertama kali diambil (LIFO). Sementara antrean (queue) mengikuti prinsip loket pelayanan (FIFO).',
      pageCount: 284,
      language: 'Bahasa Indonesia',
      keywords: ['Algoritma', 'Struktur Data', 'Pemrograman Dasar'],
      coverUrl: '/src/assets/images/cover_buku_sains_1795676170984.jpg',
      pdfUrl: '',
      pdfName: '',
      externalUrl: '',
      publisher: 'Penerbit Pustaka Cendekia',
      isbn: '978-602-8412-19-4',
      edition: 'Edisi Revisi ke-2',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sk-001',
      accessionCode: 'SK-2026-001',
      type: 'skripsi',
      title: 'Perancangan Antarmuka Perpustakaan Digital Ramah Pengguna Pemula Menggunakan Metode User-Centered Design',
      author: 'Nadia Kusuma Putri',
      year: 2025,
      category: 'Teknologi & Komputer',
      description:
        'Penelitian ini merancang ulang sistem repositori kampus agar mahasiswa baru dan masyarakat umum dapat mencari koleksi serta mengunggah dokumen akademik tanpa kebingungan navigasi.',
      sampleContent:
        'ABSTRAK\n\nBanyak repositori digital perguruan tinggi memiliki koleksi ilmiah yang lengkap, namun antarmukanya masih dipenuhi istilah teknis yang menyulitkan pengguna pemula. Penelitian ini menerapkan pendekatan User-Centered Design (UCD) melalui empat tahap: pemahaman konteks pengguna, perumusan kebutuhan, perancangan solusi antarmuka, dan evaluasi kegunaan menggunakan System Usability Scale (SUS).\n\nHasil pengujian terhadap 32 responden mahasiswa tingkat awal menunjukkan peningkatan skor kepuasan dari 58,4 menjadi 86,2 setelah penyederhanaan formulir unggah skripsi dan penambahan panduan visual bertahap.\n\nKata Kunci: Perpustakaan Digital, User-Centered Design, Aksesibilitas Pemula, Antarmuka Akademik.',
      pageCount: 112,
      language: 'Bahasa Indonesia',
      keywords: ['UI/UX', 'User-Centered Design', 'Perpustakaan Digital'],
      coverUrl: '/src/assets/images/cover_skripsi_arsip_1795676171603.jpg',
      pdfUrl: '',
      pdfName: '',
      externalUrl: '',
      studentId: '2110511048',
      faculty: 'Fakultas Ilmu Komputer',
      studyProgram: 'Sistem Informasi',
      advisor: 'Prof. Dr. Ratna Sari Dewi, M.T.',
      coAdvisor: 'Bagus Prakoso, S.Kom., M.Cs.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'bk-002',
      accessionCode: 'BK-2026-002',
      type: 'buku',
      title: 'Arsitektur Pengetahuan: Sejarah Perpustakaan dan Literasi Nusantara',
      author: 'Siti Aminah Kartika',
      year: 2023,
      category: 'Sastra & Humaniora',
      description:
        'Menelusuri evolusi ruang baca, naskah kuno, hingga transformasi arsip cetak menjadi koleksi digital terbuka yang dapat diakses lintas generasi di Indonesia.',
      sampleContent:
        'Prolog: Dari Naskah Lontar ke Layar Digital\n\nSepanjang sejarah, perpustakaan selalu menjadi cermin bagaimana suatu masyarakat merawat ingatannya. Di Nusantara, tradisi penyalinan naskah di atas daun lontar dan kertas daluang menunjukkan kesadaran literasi yang hidup berabad-abad sebelum era percetakan modern.\n\nMemasuki abad ke-21, tantangan perpustakaan bukan lagi sekadar menjaga keutuhan fisik kertas, melainkan memastikan setiap warga—dari pelajar hingga peneliti—dapat menemukan dan memahami pengetahuan secara setara dan menyenangkan.',
      pageCount: 216,
      language: 'Bahasa Indonesia',
      keywords: ['Literasi', 'Sejarah Buku', 'Arsip Digital'],
      coverUrl: '/src/assets/images/cover_buku_literasi_1795676170556.jpg',
      pdfUrl: '',
      pdfName: '',
      externalUrl: '',
      publisher: 'Balai Aksara Nusantara',
      isbn: '978-623-5510-08-2',
      edition: 'Cetakan Pertama',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sk-002',
      accessionCode: 'SK-2026-002',
      type: 'skripsi',
      title: 'Analisis Dampak Pembelajaran Berbasis Proyek Terhadap Kemandirian Literasi Siswa SMA di Kota Bandung',
      author: 'Rizky Pratama Nugroho',
      year: 2025,
      category: 'Pendidikan',
      description:
        'Studi kuantitatif dan kualitatif mengenai efektivitas metode Project-Based Learning dalam meningkatkan kemampuan membaca kritis dan menyusun karya tulis ilmiah siswa.',
      sampleContent:
        'ABSTRAK\n\nPenelitian ini bertujuan untuk mengukur pengaruh penerapan model Project-Based Learning (PjBL) terhadap tingkat kemandirian literasi informasi siswa kelas XI SMA Negeri di Kota Bandung. Metode yang digunakan adalah kuasi-eksperimen dengan desain pretest-posttest control group yang melibatkan 120 siswa.\n\nHasil uji statistik menunjukkan perbedaan signifikan (p < 0,05) pada kemampuan mengevaluasi kredibilitas sumber bacaan dan merangkum literatur ilmiah antara kelas eksperimen dan kelas kontrol.',
      pageCount: 98,
      language: 'Bahasa Indonesia',
      keywords: ['Pendidikan', 'Literasi Informasi', 'Project-Based Learning'],
      coverUrl: '/src/assets/images/cover_skripsi_arsip_1795676171603.jpg',
      pdfUrl: '',
      pdfName: '',
      externalUrl: '',
      studentId: '2104829103',
      faculty: 'Fakultas Keguruan dan Ilmu Pendidikan',
      studyProgram: 'Teknologi Pendidikan',
      advisor: 'Dr. Bambang Sutrisno, M.Pd.',
      coAdvisor: '',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function readLibraryItems(): LibraryItem[] {
  ensureStorageDirs();
  if (!fs.existsSync(LIBRARY_FILE)) {
    const seeded = getSeedItems();
    fs.writeFileSync(LIBRARY_FILE, JSON.stringify(seeded, null, 2), 'utf-8');
    return seeded;
  }
  try {
    const raw = fs.readFileSync(LIBRARY_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch {
    return [];
  }
}

function writeLibraryItems(items: LibraryItem[]): void {
  ensureStorageDirs();
  const tempPath = path.resolve(DATA_DIR, `library.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(items, null, 2), 'utf-8');
  fs.renameSync(tempPath, LIBRARY_FILE);
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function validateSafeHttpUrl(raw: unknown): string {
  const str = cleanText(raw, 500);
  if (!str) return '';
  try {
    const parsed = new URL(str);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function detectImageExtension(buf: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function isPdfBuffer(buf: Buffer): boolean {
  if (buf.length < 5) return false;
  return buf.subarray(0, 5).toString('ascii') === '%PDF-';
}

function decodeBase64Data(input: unknown): Buffer | null {
  if (typeof input !== 'string' || !input.trim()) return null;
  const cleaned = input.includes(',') ? input.split(',')[1] ?? '' : input;
  try {
    return Buffer.from(cleaned, 'base64');
  } catch {
    return null;
  }
}

function removeUploadedFileIfOwned(urlPath: string): void {
  if (!urlPath || !urlPath.startsWith('/api/uploads/')) return;
  const fileName = urlPath.slice('/api/uploads/'.length);
  if (!/^[a-zA-Z0-9_-]+\.(pdf|png|jpg|jpeg|webp)$/.test(fileName)) return;
  const resolved = path.resolve(UPLOADS_DIR, fileName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return;
  if (fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Ignore cleanup error if already removed
    }
  }
}

function generateAccessionCode(type: CollectionType, year: number): string {
  const prefix = type === 'buku' ? 'BK' : 'SK';
  const suffix = crypto.randomInt(100, 999);
  return `${prefix}-${year}-${suffix}`;
}

async function startServer() {
  ensureStorageDirs();
  const app = express();

  app.use(express.json({ limit: '24mb' }));

  app.get('/api/items', (_req: Request, res: Response) => {
    const items = readLibraryItems().sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({ items });
  });

  app.post('/api/items', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const type = body.type === 'buku' || body.type === 'skripsi' ? body.type : null;
    if (!type) {
      res.status(400).json({ error: 'Jenis koleksi harus berupa Buku atau Skripsi.' });
      return;
    }

    const title = cleanText(body.title, 220);
    const author = cleanText(body.author, 150);
    const category = cleanText(body.category, 100) || (type === 'buku' ? 'Umum & Referensi' : 'Umum');
    const description = cleanText(body.description, 2000);
    const sampleContent = cleanText(body.sampleContent, 12000);
    const language = cleanText(body.language, 60) || 'Bahasa Indonesia';

    if (title.length < 3) {
      res.status(400).json({ error: 'Judul koleksi minimal terdiri dari 3 karakter.' });
      return;
    }
    if (author.length < 2) {
      res.status(400).json({ error: 'Nama penulis wajib diisi minimal 2 karakter.' });
      return;
    }

    const parsedYear = Number(body.year);
    const year =
      Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 2100
        ? parsedYear
        : new Date().getFullYear();

    let pageCount: number | null = null;
    if (body.pageCount !== null && body.pageCount !== undefined && body.pageCount !== '') {
      const parsedPages = Number(body.pageCount);
      if (!Number.isInteger(parsedPages) || parsedPages < 1 || parsedPages > 20000) {
        res.status(400).json({ error: 'Jumlah halaman harus berupa angka bulat antara 1 sampai 20.000.' });
        return;
      }
      pageCount = parsedPages;
    }

    const rawExternalUrl = cleanText(body.externalUrl, 500);
    const externalUrl = validateSafeHttpUrl(rawExternalUrl);
    if (rawExternalUrl && !externalUrl) {
      res.status(400).json({ error: 'Tautan eksternal harus diawali dengan http:// atau https://.' });
      return;
    }

    const keywords: string[] = Array.isArray(body.keywords)
      ? body.keywords
          .map((k) => cleanText(k, 40))
          .filter(Boolean)
          .slice(0, 8)
      : [];

    // Handle cover image upload or preset
    let coverUrl = '';
    if (typeof body.coverFileBase64 === 'string' && body.coverFileBase64.trim()) {
      const imgBuf = decodeBase64Data(body.coverFileBase64);
      if (!imgBuf || imgBuf.length > MAX_IMAGE_BYTES) {
        res.status(400).json({ error: 'Ukuran gambar sampul maksimal 4 MB.' });
        return;
      }
      const imgExt = detectImageExtension(imgBuf);
      if (!imgExt) {
        res.status(400).json({ error: 'Format gambar sampul harus JPG, PNG, atau WebP.' });
        return;
      }
      const coverFileName = `cover_${crypto.randomUUID().replace(/-/g, '')}.${imgExt}`;
      const coverPath = path.resolve(UPLOADS_DIR, coverFileName);
      if (!coverPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Nama berkas sampul tidak valid.' });
        return;
      }
      fs.writeFileSync(coverPath, imgBuf);
      coverUrl = `/api/uploads/${coverFileName}`;
    } else if (typeof body.coverPreset === 'string' && ALLOWED_COVER_PRESETS.has(body.coverPreset)) {
      coverUrl = body.coverPreset;
    }

    // Handle PDF upload
    let pdfUrl = '';
    let pdfName = '';
    if (typeof body.pdfFileBase64 === 'string' && body.pdfFileBase64.trim()) {
      const pdfBuf = decodeBase64Data(body.pdfFileBase64);
      if (!pdfBuf || pdfBuf.length > MAX_PDF_BYTES) {
        if (coverUrl) removeUploadedFileIfOwned(coverUrl);
        res.status(400).json({ error: 'Ukuran file PDF maksimal 15 MB.' });
        return;
      }
      if (!isPdfBuffer(pdfBuf)) {
        if (coverUrl) removeUploadedFileIfOwned(coverUrl);
        res.status(400).json({ error: 'Berkas yang diunggah bukan file PDF yang valid.' });
        return;
      }
      const storedPdfName = `doc_${crypto.randomUUID().replace(/-/g, '')}.pdf`;
      const pdfPath = path.resolve(UPLOADS_DIR, storedPdfName);
      if (!pdfPath.startsWith(UPLOADS_DIR + path.sep)) {
        if (coverUrl) removeUploadedFileIfOwned(coverUrl);
        res.status(400).json({ error: 'Nama berkas PDF tidak valid.' });
        return;
      }
      fs.writeFileSync(pdfPath, pdfBuf);
      pdfUrl = `/api/uploads/${storedPdfName}`;
      pdfName = cleanText(body.pdfFileName, 120) || 'Dokumen.pdf';
    }

    const now = new Date().toISOString();
    const newItem: LibraryItem = {
      id: `${type === 'buku' ? 'bk' : 'sk'}-${crypto.randomUUID().slice(0, 8)}`,
      accessionCode: generateAccessionCode(type, year),
      type,
      title,
      author,
      year,
      category,
      description: description || 'Belum ada ringkasan untuk koleksi ini.',
      sampleContent,
      pageCount,
      language,
      keywords,
      coverUrl,
      pdfUrl,
      pdfName,
      externalUrl,
      ...(type === 'buku'
        ? {
            publisher: cleanText(body.publisher, 140),
            isbn: cleanText(body.isbn, 40),
            edition: cleanText(body.edition, 80),
          }
        : {
            studentId: cleanText(body.studentId, 40),
            faculty: cleanText(body.faculty, 140),
            studyProgram: cleanText(body.studyProgram, 140),
            advisor: cleanText(body.advisor, 140),
            coAdvisor: cleanText(body.coAdvisor, 140),
          }),
      createdAt: now,
      updatedAt: now,
    };

    const items = readLibraryItems();
    items.unshift(newItem);
    writeLibraryItems(items);

    res.status(201).json({ item: newItem });
  });

  app.put('/api/items/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(id)) {
      res.status(400).json({ error: 'ID koleksi tidak valid.' });
      return;
    }

    const items = readLibraryItems();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
      return;
    }

    const existing = items[index];
    const body = req.body as Record<string, unknown>;
    const type: CollectionType =
      body.type === 'buku' || body.type === 'skripsi' ? body.type : existing.type;

    const title = cleanText(body.title, 220);
    const author = cleanText(body.author, 150);
    if (title.length < 3 || author.length < 2) {
      res.status(400).json({ error: 'Judul minimal 3 karakter dan nama penulis minimal 2 karakter.' });
      return;
    }

    const parsedYear = Number(body.year);
    const year =
      Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 2100
        ? parsedYear
        : existing.year;

    let pageCount: number | null = null;
    if (body.pageCount !== null && body.pageCount !== undefined && body.pageCount !== '') {
      const parsedPages = Number(body.pageCount);
      if (!Number.isInteger(parsedPages) || parsedPages < 1 || parsedPages > 20000) {
        res.status(400).json({ error: 'Jumlah halaman harus antara 1 sampai 20.000.' });
        return;
      }
      pageCount = parsedPages;
    }

    const rawExternalUrl = cleanText(body.externalUrl, 500);
    const externalUrl = validateSafeHttpUrl(rawExternalUrl);
    if (rawExternalUrl && !externalUrl) {
      res.status(400).json({ error: 'Tautan eksternal harus diawali http:// atau https://.' });
      return;
    }

    let coverUrl = existing.coverUrl;
    if (body.removeCover === true) {
      removeUploadedFileIfOwned(existing.coverUrl);
      coverUrl = '';
    } else if (typeof body.coverFileBase64 === 'string' && body.coverFileBase64.trim()) {
      const imgBuf = decodeBase64Data(body.coverFileBase64);
      if (!imgBuf || imgBuf.length > MAX_IMAGE_BYTES) {
        res.status(400).json({ error: 'Ukuran gambar sampul maksimal 4 MB.' });
        return;
      }
      const imgExt = detectImageExtension(imgBuf);
      if (!imgExt) {
        res.status(400).json({ error: 'Format gambar sampul harus JPG, PNG, atau WebP.' });
        return;
      }
      const coverFileName = `cover_${crypto.randomUUID().replace(/-/g, '')}.${imgExt}`;
      const coverPath = path.resolve(UPLOADS_DIR, coverFileName);
      if (!coverPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Nama berkas sampul tidak valid.' });
        return;
      }
      fs.writeFileSync(coverPath, imgBuf);
      removeUploadedFileIfOwned(existing.coverUrl);
      coverUrl = `/api/uploads/${coverFileName}`;
    } else if (typeof body.coverPreset === 'string') {
      if (body.coverPreset === '') {
        removeUploadedFileIfOwned(existing.coverUrl);
        coverUrl = '';
      } else if (ALLOWED_COVER_PRESETS.has(body.coverPreset)) {
        removeUploadedFileIfOwned(existing.coverUrl);
        coverUrl = body.coverPreset;
      }
    }

    let pdfUrl = existing.pdfUrl;
    let pdfName = existing.pdfName;
    if (body.removePdf === true) {
      removeUploadedFileIfOwned(existing.pdfUrl);
      pdfUrl = '';
      pdfName = '';
    } else if (typeof body.pdfFileBase64 === 'string' && body.pdfFileBase64.trim()) {
      const pdfBuf = decodeBase64Data(body.pdfFileBase64);
      if (!pdfBuf || pdfBuf.length > MAX_PDF_BYTES) {
        res.status(400).json({ error: 'Ukuran file PDF maksimal 15 MB.' });
        return;
      }
      if (!isPdfBuffer(pdfBuf)) {
        res.status(400).json({ error: 'Berkas yang diunggah bukan file PDF yang valid.' });
        return;
      }
      const storedPdfName = `doc_${crypto.randomUUID().replace(/-/g, '')}.pdf`;
      const pdfPath = path.resolve(UPLOADS_DIR, storedPdfName);
      if (!pdfPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Nama berkas PDF tidak valid.' });
        return;
      }
      fs.writeFileSync(pdfPath, pdfBuf);
      removeUploadedFileIfOwned(existing.pdfUrl);
      pdfUrl = `/api/uploads/${storedPdfName}`;
      pdfName = cleanText(body.pdfFileName, 120) || 'Dokumen.pdf';
    }

    const keywords: string[] = Array.isArray(body.keywords)
      ? body.keywords
          .map((k) => cleanText(k, 40))
          .filter(Boolean)
          .slice(0, 8)
      : existing.keywords;

    const updated: LibraryItem = {
      ...existing,
      type,
      title,
      author,
      year,
      category: cleanText(body.category, 100) || existing.category,
      description: cleanText(body.description, 2000) || existing.description,
      sampleContent: cleanText(body.sampleContent, 12000),
      pageCount,
      language: cleanText(body.language, 60) || existing.language,
      keywords,
      coverUrl,
      pdfUrl,
      pdfName,
      externalUrl,
      publisher: type === 'buku' ? cleanText(body.publisher, 140) : undefined,
      isbn: type === 'buku' ? cleanText(body.isbn, 40) : undefined,
      edition: type === 'buku' ? cleanText(body.edition, 80) : undefined,
      studentId: type === 'skripsi' ? cleanText(body.studentId, 40) : undefined,
      faculty: type === 'skripsi' ? cleanText(body.faculty, 140) : undefined,
      studyProgram: type === 'skripsi' ? cleanText(body.studyProgram, 140) : undefined,
      advisor: type === 'skripsi' ? cleanText(body.advisor, 140) : undefined,
      coAdvisor: type === 'skripsi' ? cleanText(body.coAdvisor, 140) : undefined,
      updatedAt: new Date().toISOString(),
    };

    items[index] = updated;
    writeLibraryItems(items);

    res.json({ item: updated });
  });

  app.delete('/api/items/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(id)) {
      res.status(400).json({ error: 'ID koleksi tidak valid.' });
      return;
    }

    const items = readLibraryItems();
    const target = items.find((item) => item.id === id);
    if (!target) {
      res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
      return;
    }

    removeUploadedFileIfOwned(target.pdfUrl);
    removeUploadedFileIfOwned(target.coverUrl);

    const remaining = items.filter((item) => item.id !== id);
    writeLibraryItems(remaining);

    res.json({ deletedId: id });
  });

  app.get('/api/uploads/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_-]+\.(pdf|png|jpg|jpeg|webp)$/.test(filename)) {
      res.status(400).json({ error: 'Nama berkas tidak valid.' });
      return;
    }

    const resolvedPath = path.resolve(UPLOADS_DIR, filename);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Akses ditolak.' });
      return;
    }

    if (!fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Berkas tidak ditemukan.' });
      return;
    }

    const ext = path.extname(filename).toLowerCase();
    const contentTypeMap: Record<string, string> = {
      '.pdf': 'application/pdf',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
    };

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', contentTypeMap[ext] || 'application/octet-stream');
    res.setHeader('Content-Disposition', 'inline');
    res.sendFile(resolvedPath);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LokaPustaka server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
