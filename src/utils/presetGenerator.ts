/**
 * Generates real binary Blobs for the campus preset buckets so that
 * previews (PDF, JPG, CSV) and downloads work natively out of the box.
 */

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

export function createSamplePdfBlob(title: string, lines: string[]): Blob {
  const contentCommands: string[] = [
    'BT',
    '/F1 16 Tf',
    '56 760 Td',
    `(${escapePdfText(title)}) Tj`,
    '/F1 10 Tf',
    '0 -24 Td',
    `(Bucket Storage - Repositori Dokumen Akademik) Tj`,
    '0 -22 Td',
  ];

  for (const line of lines) {
    contentCommands.push(`(${escapePdfText(line)}) Tj`);
    contentCommands.push('0 -16 Td');
  }
  contentCommands.push('ET');

  const streamContent = contentCommands.join('\n');
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export async function createSampleJpgBlob(heading: string, subtitle: string, accentHex = '#6366F1'): Promise<Blob> {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Midnight navy backdrop
      ctx.fillStyle = '#0B1120';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle grid lines
      ctx.strokeStyle = '#1F2937';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Card panel
      ctx.fillStyle = '#111827';
      ctx.fillRect(72, 72, 816, 456);
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 2;
      ctx.strokeRect(72, 72, 816, 456);

      // Accent header strip
      ctx.fillStyle = accentHex;
      ctx.fillRect(72, 72, 816, 10);

      // Seal badge
      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.arc(156, 178, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#818CF8';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BS', 156, 187);

      // Headings
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9CA3AF';
      ctx.font = '600 15px monospace';
      ctx.fillText('ARSIP VISUAL INSTITUSI PENDIDIKAN', 218, 162);

      ctx.fillStyle = '#F9FAFB';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText(heading, 218, 202);

      ctx.fillStyle = '#9CA3AF';
      ctx.font = '18px sans-serif';
      ctx.fillText(subtitle, 118, 278);

      // Simulated document verification blocks
      ctx.fillStyle = '#1F2937';
      ctx.fillRect(118, 326, 724, 150);
      ctx.fillStyle = '#10B981';
      ctx.font = '600 16px monospace';
      ctx.fillText('TERVERIFIKASI • ARSIP DIGITAL AKADEMIK 2026', 144, 370);
      ctx.fillStyle = '#D1D5DB';
      ctx.font = '15px monospace';
      ctx.fillText('Format: JPEG Raster • Resolusi: 960 x 600 px', 144, 408);
      ctx.fillText('Penyimpanan: Bucket Storage IndexedDB Object Store', 144, 438);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.92),
      );
      if (blob) {
        return blob;
      }
    }
  }
  return new Blob(['Sample JPEG placeholder'], { type: 'image/jpeg' });
}

export function createSampleDocxBlob(title: string, bodyLines: string[]): Blob {
  // Minimal valid UTF-8 document payload with WordprocessingML XML envelope
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<document title="${title}">
  <institution>Institusi Pendidikan Tinggi</institution>
  <sections>
    ${bodyLines.map((line, idx) => `<paragraph index="${idx + 1}">${line}</paragraph>`).join('\n    ')}
  </sections>
</document>`;
  return new Blob([xml], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

export function createSampleXlsxBlob(headers: string[], rows: string[][]): Blob {
  const csvRows = [headers.join(','), ...rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))];
  return new Blob([csvRows.join('\n')], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export interface PresetFileSpec {
  name: string;
  createBlob: () => Promise<Blob> | Blob;
}

export interface PresetFolderSpec {
  name: string;
  folders?: PresetFolderSpec[];
  files?: PresetFileSpec[];
}

export interface PresetBucketSpec {
  name: string;
  folders: PresetFolderSpec[];
  files: PresetFileSpec[];
}

export const CAMPUS_PRESET_BUCKETS: PresetBucketSpec[] = [
  {
    name: 'bucket-akademik',
    folders: [
      {
        name: 'Data_Mahasiswa',
        folders: [
          {
            name: 'Angkatan_2025',
            files: [
              {
                name: 'Rekap_NPM_Informatika_2025.xlsx',
                createBlob: () =>
                  createSampleXlsxBlob(
                    ['NPM', 'Nama_Mahasiswa', 'Program_Studi', 'Status'],
                    [
                      ['2025101001', 'Aulia Rahman', 'Teknik Informatika', 'Aktif'],
                      ['2025101002', 'Nadia Kusuma', 'Teknik Informatika', 'Aktif'],
                      ['2025101003', 'Bima Pratama', 'Sistem Informasi', 'Aktif'],
                    ],
                  ),
              },
              {
                name: 'Kartu_Rencana_Studi_Contoh.pdf',
                createBlob: () =>
                  createSamplePdfBlob('Kartu Rencana Studi (KRS) Semester Ganjil', [
                    'Program Studi : S1 Teknik Informatika',
                    'Tahun Akademik: 2025/2026',
                    'Total SKS     : 22 SKS',
                    'Status        : Disetujui Dosen Pembimbing Akademik',
                  ]),
              },
            ],
          },
        ],
        files: [
          {
            name: 'Panduan_Registrasi_Mahasiswa.pdf',
            createBlob: () =>
              createSamplePdfBlob('Panduan Registrasi Mahasiswa Baru', [
                '1. Lengkapi biodata pada portal akademik institusi.',
                '2. Unggah pindaian ijazah dan kartu keluarga.',
                '3. Verifikasi UKT dan cetak kartu tanda mahasiswa.',
              ]),
          },
          {
            name: 'Denah_Gedung_Kuliah.jpg',
            createBlob: () =>
              createSampleJpgBlob('Denah Gedung Kuliah Terpadu', 'Fakultas Sains & Teknologi • Kampus Utama'),
          },
        ],
      },
      {
        name: 'Kalender_Akademik',
        files: [
          {
            name: 'SK_Kalender_Akademik_2026.pdf',
            createBlob: () =>
              createSamplePdfBlob('SK Kalender Akademik Tahun 2026', [
                'Perkuliahan Semester Genap : 02 Februari - 29 Mei 2026',
                'Ujian Tengah Semester      : 23 Maret - 03 April 2026',
                'Ujian Akhir Semester       : 01 Juni - 12 Juni 2026',
              ]),
          },
        ],
      },
    ],
    files: [
      {
        name: 'Statuta_Akademik_Institusi.docx',
        createBlob: () =>
          createSampleDocxBlob('Statuta Akademik Institusi', [
            'Bab I: Ketentuan Umum Penyelenggaraan Pendidikan Tinggi.',
            'Bab II: Standar Nasional Pendidikan dan Sistem Kredit Semester.',
            'Bab III: Etika Akademik, Hak, dan Kewajiban Civitas Akademika.',
          ]),
      },
    ],
  },
  {
    name: 'arsip-skripsi',
    folders: [
      {
        name: 'Teknik_Informatika',
        files: [
          {
            name: 'Template_Proposal_Skripsi_S1.docx',
            createBlob: () =>
              createSampleDocxBlob('Template Proposal Tugas Akhir S1', [
                'Format penulisan: Margin 4-3-3-3 cm, Times New Roman 12pt.',
                'Struktur Bab I Pendahuluan, Bab II Tinjauan Pustaka, Bab III Metodologi.',
              ]),
          },
          {
            name: 'Berita_Acara_Sidang_TA.pdf',
            createBlob: () =>
              createSamplePdfBlob('Berita Acara Ujian Sidang Tugas Akhir', [
                'Judul : Sistem Klasifikasi Arsip Akademik Berbasis Web',
                'Nilai : A (Lulus Tanpa Revisi Mayor)',
                'Penguji: Tim Dosen Penguji Fakultas Ilmu Komputer',
              ]),
          },
        ],
      },
      {
        name: 'Sistem_Informasi',
        files: [
          {
            name: 'Daftar_Judul_Disetujui_2026.xlsx',
            createBlob: () =>
              createSampleXlsxBlob(
                ['Kode', 'Mahasiswa', 'Topik_Penelitian', 'Pembimbing'],
                [
                  ['TA-01', 'Raka Wijaya', 'Audit Tata Kelola TI COBIT 2019', 'Dr. Hendra'],
                  ['TA-02', 'Siti Aminah', 'Dashboard Analitik Kelulusan', 'M. Fadli, M.Kom'],
                ],
              ),
          },
        ],
      },
    ],
    files: [],
  },
  {
    name: 'kurikulum-fakultas',
    folders: [
      {
        name: 'RPS_Mata_Kuliah',
        files: [
          {
            name: 'RPS_Algoritma_Struktur_Data.pdf',
            createBlob: () =>
              createSamplePdfBlob('Rencana Pembelajaran Semester (RPS)', [
                'Mata Kuliah: Algoritma dan Struktur Data (3 SKS)',
                'Capaian    : Mahasiswa mampu merancang struktur data efisien.',
                'Evaluasi   : Tugas 30%, UTS 35%, UAS 35%.',
              ]),
          },
          {
            name: 'Matriks_CPL_Kurikulum_OBE.xlsx',
            createBlob: () =>
              createSampleXlsxBlob(
                ['Kode_MK', 'Nama_MK', 'SKS', 'CPL_Terkait'],
                [
                  ['IF101', 'Pemrograman Dasar', '4', 'CPL-01, CPL-03'],
                  ['IF204', 'Basis Data Lanjut', '3', 'CPL-02, CPL-04'],
                ],
              ),
          },
        ],
      },
    ],
    files: [
      {
        name: 'Buku_Kurikulum_Merdeka_2026.pdf',
        createBlob: () =>
          createSamplePdfBlob('Buku Pedoman Kurikulum MBKM 2026', [
            'Program konversi SKS magang industri, riset, dan pertukaran pelajar.',
            'Berlaku untuk seluruh program studi jenjang Sarjana (S1).',
          ]),
      },
    ],
  },
  {
    name: 'administrasi-dosen',
    folders: [
      {
        name: 'Jadwal_Mengajar',
        files: [
          {
            name: 'Plot_Jadwal_Dosen_Genap_2026.xlsx',
            createBlob: () =>
              createSampleXlsxBlob(
                ['NIDN', 'Nama_Dosen', 'Mata_Kuliah', 'Ruang'],
                [
                  ['0412058801', 'Dr. Ratna Sari', 'Kecerdasan Buatan', 'Lab-AI 01'],
                  ['0421099002', 'Fajar Nugroho, M.T', 'Arsitektur Cloud', 'R.304'],
                ],
              ),
          },
        ],
      },
    ],
    files: [
      {
        name: 'Surat_Tugas_Penelitian_Internal.docx',
        createBlob: () =>
          createSampleDocxBlob('Surat Tugas Penelitian Internal', [
            'Diberikan kepada tim peneliti LPPM untuk pelaksanaan hibah riset 2026.',
            'Luaran wajib berupa publikasi jurnal terakreditasi SINTA 2.',
          ]),
      },
    ],
  },
  {
    name: 'dokumen-akreditasi',
    folders: [
      {
        name: 'Borang_BAN_PT',
        files: [
          {
            name: 'LED_Kriteria_Pendidikan.pdf',
            createBlob: () =>
              createSamplePdfBlob('Laporan Evaluasi Diri (LED) BAN-PT', [
                'Kriteria 6: Pendidikan, Kurikulum, dan Suasana Akademik.',
                'Rasio dosen tetap terhadap mahasiswa: 1 : 24 (Memenuhi Standar).',
              ]),
          },
          {
            name: 'Sertifikat_Akreditasi_Kampus.jpg',
            createBlob: () =>
              createSampleJpgBlob('Sertifikat Akreditasi Institusi', 'Peringkat Unggul • Berlaku Hingga 2030', '#10B981'),
          },
        ],
      },
    ],
    files: [
      {
        name: 'Rekap_Iku_Perguruan_Tinggi.xlsx',
        createBlob: () =>
          createSampleXlsxBlob(
            ['Indikator_IKU', 'Target', 'Capaian_2026'],
            [
              ['IKU 1: Lulusan Bekerja/Studi Lanjut', '80%', '84.5%'],
              ['IKU 2: Mahasiswa Berkegiatan Luar Kampus', '30%', '35.2%'],
            ],
          ),
      },
    ],
  },
];
