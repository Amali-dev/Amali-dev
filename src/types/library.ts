export type CollectionType = 'buku' | 'skripsi';

export interface LibraryItem {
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
  // Fields specific to Buku
  publisher?: string;
  isbn?: string;
  edition?: string;
  // Fields specific to Skripsi
  studentId?: string;
  faculty?: string;
  studyProgram?: string;
  advisor?: string;
  coAdvisor?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryItemPayload {
  type: CollectionType;
  title: string;
  author: string;
  year: number;
  category: string;
  description: string;
  sampleContent?: string;
  pageCount?: number | null;
  language?: string;
  keywords?: string[];
  coverPreset?: string;
  coverFileBase64?: string;
  coverFileName?: string;
  removeCover?: boolean;
  pdfFileBase64?: string;
  pdfFileName?: string;
  removePdf?: boolean;
  externalUrl?: string;
  publisher?: string;
  isbn?: string;
  edition?: string;
  studentId?: string;
  faculty?: string;
  studyProgram?: string;
  advisor?: string;
  coAdvisor?: string;
}

export const CURATED_COVERS = [
  {
    id: 'literasi',
    label: 'Sampul Klasik Lapis',
    url: '/src/assets/images/cover_buku_literasi_1795676170556.jpg',
  },
  {
    id: 'sains',
    label: 'Sampul Sains & Teknik',
    url: '/src/assets/images/cover_buku_sains_1795676170984.jpg',
  },
  {
    id: 'skripsi',
    label: 'Sampul Arsip Skripsi',
    url: '/src/assets/images/cover_skripsi_arsip_1795676171603.jpg',
  },
] as const;

export const BOOK_CATEGORIES = [
  'Teknologi & Komputer',
  'Sains & Matematika',
  'Sastra & Humaniora',
  'Ekonomi & Manajemen',
  'Pendidikan',
  'Desain & Arsitektur',
  'Hukum & Sosial',
  'Umum & Referensi',
] as const;

export const THESIS_FACULTIES = [
  'Fakultas Ilmu Komputer',
  'Fakultas Teknik',
  'Fakultas Ekonomi dan Bisnis',
  'Fakultas Ilmu Sosial dan Politik',
  'Fakultas Keguruan dan Ilmu Pendidikan',
  'Fakultas Sastra dan Budaya',
  'Fakultas Hukum',
  'Fakultas Kesehatan',
] as const;
