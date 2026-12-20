import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const ROOT_DIR = process.cwd();
const STORAGE_DIR = path.join(ROOT_DIR, 'storage');
const DB_FILE = path.join(STORAGE_DIR, 'preview-db.json');
const LARAGON_DIR = path.join(ROOT_DIR, 'laragon-tanda-terima-aset');

if (!fs.existsSync(STORAGE_DIR)) {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const activeSessions = new Map<string, { username: string; fullName: string; createdAt: number }>();

function nowJakartaISO(): string {
  return new Date().toISOString();
}

function todayJakartaYMD(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function toRomanMonth(month1to12: number): string {
  const romans = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  return romans[month1to12] || 'I';
}

function formatDocumentNumber(seq: number, dateYmd: string, settings: any): string {
  const parts = dateYmd.split('-');
  const year = parts[0] || String(new Date().getFullYear());
  const month = parseInt(parts[1] || String(new Date().getMonth() + 1), 10);
  let template = settings.number_format || '{URUT:3}/TTM/WHS/{BULAN_ROMAWI}/{TAHUN}';

  template = template.replace(/\{URUT:(\d+)\}/g, (_: string, len: string) =>
    String(seq).padStart(parseInt(len, 10), '0')
  );
  template = template.replace(/\{URUT\}/g, String(seq).padStart(3, '0'));
  template = template.replace(/\{BULAN_ROMAWI\}/g, toRomanMonth(month));
  template = template.replace(/\{BULAN\}/g, String(month).padStart(2, '0'));
  template = template.replace(/\{TAHUN\}/g, year);
  return template;
}

const DEFAULT_NOTES = [
  '1. Barang yang diberikan dalam kondisi baik.',
  '2. Wajib menjaga barang dalam kondisi baik selama menggunakan barang tersebut.',
  '3. Kerusakan atau kehilangan menjadi tanggung jawab penerima barang.',
  '4. Barang tersebut merupakan inventaris PT Bumame Cahaya Medika.',
].join('\n');

function createInitialData() {
  return {
    schema_version: 2,
    user: {
      id: 1,
      username: 'admin',
      full_name: 'Administrator Warehouse',
      password_hash: hashPassword('admin123'),
      must_change_password: false,
    },
    settings: {
      company_name: 'PT Bumame Cahaya Medika',
      company_address: 'Jl. TB Simatupang No.33, RT.1/RW.5, Ragunan, Ps. Minggu, Kota Jakarta Selatan, Daerah Khusus Ibukota Jakarta 12550',
      company_phone: '',
      company_email: '',
      logo_url: '/assets/img/logo.png',
      document_title: 'TANDA TERIMA WAREHOUSE ASET',
      number_format: '{URUT:3}/TTM/WHS/{BULAN_ROMAWI}/{TAHUN}',
      default_paper_size: 'A4',
      default_orientation: 'portrait',
      document_notes: DEFAULT_NOTES,
      footer_text: 'Dokumen Resmi Warehouse Aset — PT Bumame Cahaya Medika',
      mengetahui_name: 'Raka Pratama, S.Kom',
      mengetahui_position: 'Head of Warehouse & GA',
      fixed_penyerah_name: '',
      fixed_penyerah_position: '',
      fixed_penyerah_department: '',
      fixed_penyerah_signature: '',
      duplicate_watermark: true,
      require_login: true,
    },
    categories: [
      { id: 1, code: 'MED-B2C', name: 'Alat Medis' },
      { id: 2, code: 'LPT', name: 'Laptop & Komputer' },
      { id: 3, code: 'MNT', name: 'Monitor & Display' },
      { id: 4, code: 'PRN', name: 'Printer & Scanner' },
      { id: 5, code: 'NET', name: 'Perangkat Jaringan' },
      { id: 6, code: 'MOB', name: 'Perangkat Mobile & Tablet' },
      { id: 7, code: 'MED', name: 'Peralatan Klinik & Lab' },
    ],
    departments: [
      { id: 1, code: 'TBS', name: 'TB. Simatupang' },
      { id: 2, code: 'CDG', name: 'Cideng' },
      { id: 3, code: 'BSD', name: 'BSD' },
      { id: 4, code: 'PUR', name: 'Puri' },
      { id: 5, code: 'KLG', name: 'Kelapa Gading' },
    ],
    employees: [
      { id: 1, nik: 'BM-202401', name: 'Budi Santoso', position: 'Senior Backend Engineer', department: 'Information Technology', contact: '0812-8890-1122' },
      { id: 2, nik: 'BM-202402', name: 'Siti Aminah', position: 'Clinic Operations Lead', department: 'Operasional Klinik', contact: '0813-4421-7788' },
      { id: 3, nik: 'BM-202403', name: 'Andi Wijaya', position: 'Creative & Media Specialist', department: 'Marketing & Partnership', contact: '0811-7765-3321' },
      { id: 4, nik: 'BM-202404', name: 'Nadia Putri', position: 'Finance Controller', department: 'Finance & Accounting', contact: '0815-9901-4455' },
      { id: 5, nik: 'BM-202405', name: 'Dina Kusuma', position: 'Warehouse Asset Officer', department: 'Warehouse & Logistik', contact: '0817-3320-8899' },
    ],
    assets: [
      { id: 1, code: 'AST-LPT-001', name: 'MacBook Pro 14 M3 Pro', category: 'Laptop & Komputer', brand: 'Apple', serial_number: 'C02YM4K8MD6R', condition_status: 'Baru', status: 'Digunakan', notes: 'RAM 18GB, SSD 512GB' },
      { id: 2, code: 'AST-LPT-002', name: 'ThinkPad X1 Carbon Gen 11', category: 'Laptop & Komputer', brand: 'Lenovo', serial_number: 'PF4R9812', condition_status: 'Baik', status: 'Digunakan', notes: 'Core i7, RAM 16GB' },
      { id: 3, code: 'AST-LPT-003', name: 'Latitude 5440', category: 'Laptop & Komputer', brand: 'Dell', serial_number: 'DL5440-9912A', condition_status: 'Baik', status: 'Tersedia', notes: 'Unit operasional lapangan' },
      { id: 4, code: 'AST-MNT-001', name: 'UltraSharp 27 4K U2723QE', category: 'Monitor & Display', brand: 'Dell', serial_number: 'CN-0U2723-7712', condition_status: 'Baru', status: 'Digunakan', notes: 'Termasuk kabel USB-C' },
      { id: 5, code: 'AST-MOB-001', name: 'iPad Pro 11 M2', category: 'Perangkat Mobile & Tablet', brand: 'Apple', serial_number: 'DMPT9921KL', condition_status: 'Baik', status: 'Tersedia', notes: 'Untuk operasional klinik' },
      { id: 6, code: 'AST-PRN-001', name: 'Thermal Label Printer ZD421', category: 'Printer & Scanner', brand: 'Zebra', serial_number: 'ZBR-421-8891', condition_status: 'Baik', status: 'Tersedia', notes: 'Siap pakai' },
      { id: 7, code: 'AST-NET-001', name: 'MikroTik RB5009UG+S+IN', category: 'Perangkat Jaringan', brand: 'MikroTik', serial_number: 'MTK-5009-4410', condition_status: 'Baru', status: 'Tersedia', notes: 'Cadangan jaringan cabang' },
    ],
    counters: {
      'TTM_2026': 2,
    } as Record<string, number>,
    receipts: [
      {
        id: 1,
        document_number: '001/TTM/WHS/XII/2026',
        handover_date: '2026-12-05',
        status: 'Diterbitkan',
        handover_by_name: 'Dina Kusuma',
        handover_by_position: 'Warehouse Asset Officer',
        handover_by_department: 'Warehouse & Logistik',
        receiver_id: 1,
        receiver_name: 'Budi Santoso',
        receiver_nik: 'BM-202401',
        receiver_position: 'Senior Backend Engineer',
        receiver_department: 'Information Technology',
        receiver_contact: '0812-8890-1122',
        location: 'Kantor Pusat Lt. 5',
        purpose: 'Perangkat kerja tim Engineering',
        notes: 'Diserahkan lengkap dengan charger dan dus.',
        revision_notes: '',
        print_count: 1,
        show_mengetahui: true,
        items: [
          {
            id: 1,
            receipt_id: 1,
            asset_id: 1,
            asset_code: 'AST-LPT-001',
            asset_name: 'MacBook Pro 14 M3 Pro',
            category: 'Laptop & Komputer',
            brand: 'Apple',
            serial_number: 'C02YM4K8MD6R',
            quantity: 1,
            condition_out: 'Baru',
            accessories: 'Adaptor MagSafe 70W, Kabel USB-C, Box',
            notes: 'Kondisi segel baru',
            photo_data: null,
          },
          {
            id: 2,
            receipt_id: 1,
            asset_id: 4,
            asset_code: 'AST-MNT-001',
            asset_name: 'UltraSharp 27 4K U2723QE',
            category: 'Monitor & Display',
            brand: 'Dell',
            serial_number: 'CN-0U2723-7712',
            quantity: 1,
            condition_out: 'Baru',
            accessories: 'Kabel Power, Kabel USB-C, Stand',
            notes: '',
            photo_data: null,
          },
        ],
        signatures: {
          penyerah: { role: 'penyerah', mode: 'basah', signer_name: 'Dina Kusuma', signer_position: 'Warehouse Asset Officer', signature_data: null, signed_at: null },
          penerima: { role: 'penerima', mode: 'basah', signer_name: 'Budi Santoso', signer_position: 'Senior Backend Engineer', signature_data: null, signed_at: null },
          mengetahui: { role: 'mengetahui', mode: 'basah', signer_name: 'Raka Pratama, S.Kom', signer_position: 'Head of Warehouse & GA', signature_data: null, signed_at: null },
        },
        created_at: '2026-12-05T09:15:00.000Z',
        updated_at: '2026-12-05T09:15:00.000Z',
        deleted_at: null,
      },
      {
        id: 2,
        document_number: '002/TTM/WHS/XII/2026',
        handover_date: '2026-12-14',
        status: 'Diterbitkan',
        handover_by_name: 'Dina Kusuma',
        handover_by_position: 'Warehouse Asset Officer',
        handover_by_department: 'Warehouse & Logistik',
        receiver_id: 2,
        receiver_name: 'Siti Aminah',
        receiver_nik: 'BM-202402',
        receiver_position: 'Clinic Operations Lead',
        receiver_department: 'Operasional Klinik',
        receiver_contact: '0813-4421-7788',
        location: 'Klinik Cabang Kemang',
        purpose: 'Operasional administrasi klinik cabang',
        notes: 'Lengkap dengan tas laptop.',
        revision_notes: '',
        print_count: 0,
        show_mengetahui: true,
        items: [
          {
            id: 3,
            receipt_id: 2,
            asset_id: 2,
            asset_code: 'AST-LPT-002',
            asset_name: 'ThinkPad X1 Carbon Gen 11',
            category: 'Laptop & Komputer',
            brand: 'Lenovo',
            serial_number: 'PF4R9812',
            quantity: 1,
            condition_out: 'Baik',
            accessories: 'Charger USB-C 65W, Tas Laptop',
            notes: '',
            photo_data: null,
          },
        ],
        signatures: {
          penyerah: { role: 'penyerah', mode: 'basah', signer_name: 'Dina Kusuma', signer_position: 'Warehouse Asset Officer', signature_data: null, signed_at: null },
          penerima: { role: 'penerima', mode: 'basah', signer_name: 'Siti Aminah', signer_position: 'Clinic Operations Lead', signature_data: null, signed_at: null },
          mengetahui: { role: 'mengetahui', mode: 'basah', signer_name: 'Raka Pratama, S.Kom', signer_position: 'Head of Warehouse & GA', signature_data: null, signed_at: null },
        },
        created_at: '2026-12-14T10:30:00.000Z',
        updated_at: '2026-12-14T10:30:00.000Z',
        deleted_at: null,
      },
    ],
    activity_logs: [
      { id: 1, action: 'Inisialisasi', detail: 'Database Tanda Terima Warehouse Aset siap digunakan.', actor: 'admin', created_at: '2026-12-01T08:00:00.000Z' },
      { id: 2, action: 'Buat Dokumen', detail: 'Menerbitkan 001/TTM/WHS/XII/2026 untuk Budi Santoso.', actor: 'admin', created_at: '2026-12-05T09:15:00.000Z' },
      { id: 3, action: 'Buat Dokumen', detail: 'Menerbitkan 002/TTM/WHS/XII/2026 untuk Siti Aminah.', actor: 'admin', created_at: '2026-12-14T10:30:00.000Z' },
    ],
  };
}

function loadDb() {
  if (!fs.existsSync(DB_FILE)) {
    const init = createInitialData();
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), 'utf-8');
    return init;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  const parsed = JSON.parse(raw);
  if (parsed.schema_version !== 2) {
    const init = createInitialData();
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), 'utf-8');
    return init;
  }
  return parsed;
}

function saveDb(db: any) {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmp, DB_FILE);
}

function addLog(db: any, action: string, detail: string, actor = 'admin') {
  const nextId = db.activity_logs.reduce((m: number, x: any) => Math.max(m, x.id), 0) + 1;
  db.activity_logs.unshift({
    id: nextId,
    action,
    detail,
    actor,
    created_at: nowJakartaISO(),
  });
  if (db.activity_logs.length > 200) {
    db.activity_logs = db.activity_logs.slice(0, 200);
  }
}

function nextId(arr: any[]): number {
  return arr.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;
}

// =========================================================================
// Pure-Node ZIP Builder untuk Paket Laragon PHP 8
// =========================================================================
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function collectFiles(dir: string, prefix = ''): { relPath: string; data: Buffer }[] {
  const entries: { relPath: string; data: Buffer }[] = [];
  if (!fs.existsSync(dir)) return entries;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      entries.push(...collectFiles(full, rel));
    } else {
      entries.push({ relPath: rel, data: fs.readFileSync(full) });
    }
  }
  return entries;
}

function buildZipBuffer(files: { relPath: string; data: Buffer }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.relPath, 'utf8');
    const compressed = zlib.deflateRawSync(file.data);
    const crc = crc32(file.data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(file.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(file.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localParts, centralDirBuf, eocd]);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  const requireAuth: express.RequestHandler = (req, res, next) => {
    const db = loadDb();
    if (!db.settings.require_login) {
      (req as any).actor = 'admin (tanpa-login)';
      return next();
    }
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = token ? activeSessions.get(token) : null;
    if (!session) {
      return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
    }
    (req as any).actor = session.username;
    return next();
  };

  // --- AUTH ---
  app.get('/api/auth/status', (_req, res) => {
    const db = loadDb();
    res.json({
      require_login: Boolean(db.settings.require_login),
      username: db.user.username,
      full_name: db.user.full_name,
      logo_url: db.settings.logo_url || '/assets/img/logo.png',
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body || {};
    const db = loadDb();
    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      username.trim() !== db.user.username ||
      !verifyPassword(password, db.user.password_hash)
    ) {
      return res.status(401).json({ error: 'Username atau kata sandi salah.' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    activeSessions.set(token, {
      username: db.user.username,
      fullName: db.user.full_name,
      createdAt: Date.now(),
    });
    addLog(db, 'Login', 'Admin masuk ke aplikasi.', db.user.username);
    saveDb(db);
    res.json({ token, user: { username: db.user.username, full_name: db.user.full_name } });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', requireAuth, (req, res) => {
    const { current_password, new_password } = req.body || {};
    if (typeof new_password !== 'string' || new_password.length < 6) {
      return res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
    }
    const db = loadDb();
    if (db.settings.require_login && !verifyPassword(String(current_password || ''), db.user.password_hash)) {
      return res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
    }
    db.user.password_hash = hashPassword(new_password);
    db.user.must_change_password = false;
    addLog(db, 'Keamanan', 'Kata sandi administrator diperbarui.', (req as any).actor);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- DASHBOARD ---
  app.get('/api/dashboard', requireAuth, (_req, res) => {
    const db = loadDb();
    const activeReceipts = db.receipts.filter((r: any) => !r.deleted_at);
    const today = todayJakartaYMD();
    const currentYM = today.slice(0, 7);

    const monthlyReceipts = activeReceipts.filter(
      (r: any) => r.status !== 'Dibatalkan' && r.handover_date.startsWith(currentYM)
    ).length;

    const totalIssued = activeReceipts.filter((r: any) => r.status === 'Diterbitkan').length;
    const usedAssetsCount = db.assets.filter((a: any) => a.status === 'Digunakan').length;

    const recentReceipts = [...activeReceipts].sort((a: any, b: any) => b.id - a.id).slice(0, 5);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const baseDate = new Date(today + 'T00:00:00');
    const monthlySeries: { month: string; count: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`;
      const count = activeReceipts.filter(
        (r: any) => r.status !== 'Dibatalkan' && r.handover_date.startsWith(ym)
      ).length;
      monthlySeries.push({ month: label, count });
    }

    res.json({
      monthlyReceipts,
      totalIssued,
      totalAssets: db.assets.length,
      usedAssetsCount,
      totalEmployees: db.employees.length,
      recentReceipts,
      monthlySeries,
    });
  });

  // --- RECEIPTS ---
  app.get('/api/receipts', requireAuth, (req, res) => {
    const db = loadDb();
    let list = db.receipts.filter((r: any) => !r.deleted_at);

    const { search, status, date_from, date_to, sort_by, sort_dir } = req.query as Record<string, string>;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (r: any) =>
          r.document_number.toLowerCase().includes(q) ||
          r.handover_by_name.toLowerCase().includes(q) ||
          r.receiver_name.toLowerCase().includes(q) ||
          r.receiver_department.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.items.some(
            (it: any) =>
              it.asset_name.toLowerCase().includes(q) ||
              it.asset_code.toLowerCase().includes(q) ||
              it.serial_number.toLowerCase().includes(q)
          )
      );
    }
    if (status && status !== 'ALL') list = list.filter((r: any) => r.status === status);
    if (date_from) list = list.filter((r: any) => r.handover_date >= date_from);
    if (date_to) list = list.filter((r: any) => r.handover_date <= date_to);

    const dir = sort_dir === 'asc' ? 1 : -1;
    list.sort((a: any, b: any) => {
      if (sort_by === 'date') return a.handover_date.localeCompare(b.handover_date) * dir;
      if (sort_by === 'number') return a.document_number.localeCompare(b.document_number) * dir;
      if (sort_by === 'receiver') return a.receiver_name.localeCompare(b.receiver_name) * dir;
      return (a.id - b.id) * dir;
    });

    res.json(list);
  });

  function findAssetConflict(db: any, items: any[], excludeReceiptId?: number): string | null {
    for (const item of items) {
      const serial = (item.serial_number || '').trim().toUpperCase();
      if (!serial) continue;

      for (const r of db.receipts) {
        if (r.deleted_at) continue;
        if (excludeReceiptId && r.id === excludeReceiptId) continue;
        if (r.status !== 'Diterbitkan') continue;

        for (const existing of r.items) {
          const exSerial = (existing.serial_number || '').trim().toUpperCase();
          if (serial && exSerial && serial === exSerial) {
            return `Aset "${item.asset_name || serial}" (SN: ${serial}) sudah tercatat aktif pada dokumen ${r.document_number} (${r.receiver_name}).`;
          }
        }
      }
    }
    return null;
  }

  app.post('/api/receipts', requireAuth, (req, res) => {
    const body = req.body || {};
    const isDraft = Boolean(body.is_draft);
    const handoverManualPrint = Boolean(body.handover_manual_print);
    const receiverManualPrint = Boolean(body.receiver_manual_print);
    const handoverName = String(body.handover_by_name || '').trim();
    const receiverName = String(body.receiver_name || '').trim();

    if (!body.handover_date) {
      return res.status(400).json({ error: 'Tanggal serah terima wajib diisi.' });
    }
    if (!handoverManualPrint && !handoverName) {
      return res.status(400).json({ error: 'Nama yang menyerahkan wajib diisi (atau centang opsi "Tulis manual di cetak").' });
    }
    if (!receiverManualPrint && !receiverName) {
      return res.status(400).json({ error: 'Nama yang menerima wajib diisi (atau centang opsi "Tulis manual di cetak").' });
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return res.status(400).json({ error: 'Minimal harus terdapat satu baris barang pada tanda terima.' });
    }
    for (let i = 0; i < body.items.length; i++) {
      const it = body.items[i];
      if (!it.asset_name || !String(it.asset_name).trim()) {
        return res.status(400).json({ error: `Baris barang ke-${i + 1} wajib memiliki nama barang/aset.` });
      }
      const qty = parseInt(it.quantity, 10);
      if (Number.isNaN(qty) || qty < 1) {
        return res.status(400).json({ error: `Jumlah barang pada baris ke-${i + 1} harus minimal 1.` });
      }
    }

    const db = loadDb();
    if (!isDraft) {
      const conflict = findAssetConflict(db, body.items);
      if (conflict) return res.status(409).json({ error: conflict });
    }

    const yearNum = parseInt(String(body.handover_date).slice(0, 4), 10) || new Date().getFullYear();
    const counterKey = `TTM_${yearNum}`;
    const nextSeq = (db.counters[counterKey] || 0) + 1;
    db.counters[counterKey] = nextSeq;
    const documentNumber = formatDocumentNumber(nextSeq, body.handover_date, db.settings);

    const newReceiptId = nextId(db.receipts);
    const status = isDraft ? 'Draft' : 'Diterbitkan';

    let maxItemId = db.receipts.flatMap((r: any) => r.items).reduce((m: number, x: any) => Math.max(m, x.id || 0), 0);
    const mappedItems = body.items.map((it: any) => {
      maxItemId += 1;
      const matchedAsset = db.assets.find(
        (a: any) =>
          (it.asset_id && a.id === it.asset_id) ||
          (it.asset_code && a.code.toUpperCase() === String(it.asset_code).trim().toUpperCase())
      );
      if (!isDraft && matchedAsset) {
        matchedAsset.status = 'Digunakan';
        matchedAsset.condition_status = it.condition_out || matchedAsset.condition_status;
      }
      return {
        id: maxItemId,
        receipt_id: newReceiptId,
        asset_id: matchedAsset ? matchedAsset.id : null,
        asset_code: (it.asset_code || '').trim(),
        asset_name: (it.asset_name || '').trim(),
        category: (it.category || '').trim(),
        brand: (it.brand || '').trim(),
        serial_number: (it.serial_number || '').trim(),
        quantity: Math.max(1, parseInt(it.quantity, 10) || 1),
        condition_out: it.condition_out || 'Baik',
        accessories: (it.accessories || '').trim(),
        notes: (it.notes || '').trim(),
        photo_data: it.photo_data || null,
      };
    });

    const sigInput = body.signatures || {};
    const buildSig = (role: 'penyerah' | 'penerima' | 'mengetahui', defName: string, defPos: string, forceManual = false) => ({
      role,
      mode: !forceManual && sigInput[role]?.mode === 'digital' ? 'digital' : 'basah',
      signer_name: forceManual ? '' : (sigInput[role]?.signer_name ?? defName),
      signer_position: forceManual ? '' : (sigInput[role]?.signer_position ?? defPos),
      signature_data: !forceManual && sigInput[role]?.mode === 'digital' ? sigInput[role]?.signature_data || null : null,
      signed_at: !forceManual && sigInput[role]?.mode === 'digital' && sigInput[role]?.signature_data ? nowJakartaISO() : null,
    });

    const newReceipt = {
      id: newReceiptId,
      document_number: documentNumber,
      handover_date: body.handover_date,
      status,
      handover_by_name: handoverManualPrint ? '' : handoverName,
      handover_by_position: handoverManualPrint ? '' : (body.handover_by_position || '').trim(),
      handover_by_department: handoverManualPrint ? '' : (body.handover_by_department || '').trim(),
      handover_manual_print: handoverManualPrint,
      receiver_id: receiverManualPrint ? null : (body.receiver_id || null),
      receiver_name: receiverManualPrint ? '' : receiverName,
      receiver_nik: receiverManualPrint ? '' : (body.receiver_nik || '').trim(),
      receiver_position: receiverManualPrint ? '' : (body.receiver_position || '').trim(),
      receiver_department: receiverManualPrint ? '' : (body.receiver_department || '').trim(),
      receiver_contact: receiverManualPrint ? '' : (body.receiver_contact || '').trim(),
      receiver_manual_print: receiverManualPrint,
      location: (body.location || '').trim(),
      purpose: (body.purpose || '').trim(),
      notes: (body.notes || '').trim(),
      revision_notes: '',
      print_count: 0,
      show_mengetahui: body.show_mengetahui !== false,
      items: mappedItems,
      signatures: {
        penyerah: buildSig('penyerah', handoverName, (body.handover_by_position || '').trim(), handoverManualPrint),
        penerima: buildSig('penerima', receiverName, (body.receiver_position || '').trim(), receiverManualPrint),
        mengetahui: buildSig('mengetahui', db.settings.mengetahui_name, db.settings.mengetahui_position),
      },
      created_at: nowJakartaISO(),
      updated_at: nowJakartaISO(),
      deleted_at: null,
    };

    db.receipts.push(newReceipt);
    addLog(db, 'Buat Dokumen', `Menerbitkan ${documentNumber}${newReceipt.receiver_name ? ` untuk ${newReceipt.receiver_name}` : ' (penerima tulis manual)'}.`, (req as any).actor);
    saveDb(db);
    res.status(201).json(newReceipt);
  });

  app.put('/api/receipts/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const body = req.body || {};
    const db = loadDb();
    const idx = db.receipts.findIndex((r: any) => r.id === id && !r.deleted_at);
    if (idx === -1) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });

    const existing = db.receipts[idx];
    const handoverManualPrint = Boolean(body.handover_manual_print);
    const receiverManualPrint = Boolean(body.receiver_manual_print);
    const handoverName = String(body.handover_by_name ?? '').trim();
    const receiverName = String(body.receiver_name ?? '').trim();

    if (!body.handover_date && !existing.handover_date) {
      return res.status(400).json({ error: 'Tanggal serah terima wajib diisi.' });
    }
    if (!handoverManualPrint && !handoverName) {
      return res.status(400).json({ error: 'Nama yang menyerahkan wajib diisi (atau centang opsi "Tulis manual di cetak").' });
    }
    if (!receiverManualPrint && !receiverName) {
      return res.status(400).json({ error: 'Nama yang menerima wajib diisi (atau centang opsi "Tulis manual di cetak").' });
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return res.status(400).json({ error: 'Minimal harus terdapat satu baris barang pada tanda terima.' });
    }
    for (let i = 0; i < body.items.length; i++) {
      if (!body.items[i].asset_name || !String(body.items[i].asset_name).trim()) {
        return res.status(400).json({ error: `Baris barang ke-${i + 1} wajib memiliki nama barang/aset.` });
      }
    }

    const isDraft = Boolean(body.is_draft);
    if (!isDraft) {
      const conflict = findAssetConflict(db, body.items || [], id);
      if (conflict) return res.status(409).json({ error: conflict });
    }

    for (const oldItem of existing.items) {
      if (oldItem.asset_id) {
        const a = db.assets.find((x: any) => x.id === oldItem.asset_id);
        if (a && existing.status !== 'Draft') a.status = 'Tersedia';
      }
    }

    let maxItemId = db.receipts.flatMap((r: any) => r.items).reduce((m: number, x: any) => Math.max(m, x.id || 0), 0);
    const mappedItems = (body.items || []).map((it: any) => {
      maxItemId += 1;
      const matchedAsset = db.assets.find(
        (a: any) =>
          (it.asset_id && a.id === it.asset_id) ||
          (it.asset_code && a.code.toUpperCase() === String(it.asset_code).trim().toUpperCase())
      );
      if (!isDraft && matchedAsset) {
        matchedAsset.status = 'Digunakan';
        matchedAsset.condition_status = it.condition_out || matchedAsset.condition_status;
      }
      return {
        id: it.id || maxItemId,
        receipt_id: id,
        asset_id: matchedAsset ? matchedAsset.id : null,
        asset_code: (it.asset_code || '').trim(),
        asset_name: (it.asset_name || '').trim(),
        category: (it.category || '').trim(),
        brand: (it.brand || '').trim(),
        serial_number: (it.serial_number || '').trim(),
        quantity: Math.max(1, parseInt(it.quantity, 10) || 1),
        condition_out: it.condition_out || 'Baik',
        accessories: (it.accessories || '').trim(),
        notes: (it.notes || '').trim(),
        photo_data: it.photo_data || null,
      };
    });

    const sigInput = body.signatures || existing.signatures;
    const buildSig = (role: 'penyerah' | 'penerima' | 'mengetahui', defName: string, defPos: string, forceManual = false) => ({
      role,
      mode: !forceManual && sigInput[role]?.mode === 'digital' ? 'digital' : 'basah',
      signer_name: forceManual ? '' : (sigInput[role]?.signer_name ?? defName),
      signer_position: forceManual ? '' : (sigInput[role]?.signer_position ?? defPos),
      signature_data: !forceManual && sigInput[role]?.mode === 'digital' ? sigInput[role]?.signature_data || null : null,
      signed_at: !forceManual && sigInput[role]?.mode === 'digital' && sigInput[role]?.signature_data ? nowJakartaISO() : null,
    });

    db.receipts[idx] = {
      ...existing,
      handover_date: body.handover_date || existing.handover_date,
      status: isDraft ? 'Draft' : 'Diterbitkan',
      handover_by_name: handoverManualPrint ? '' : handoverName,
      handover_by_position: handoverManualPrint ? '' : (body.handover_by_position || '').trim(),
      handover_by_department: handoverManualPrint ? '' : (body.handover_by_department || '').trim(),
      handover_manual_print: handoverManualPrint,
      receiver_id: receiverManualPrint ? null : (body.receiver_id ?? null),
      receiver_name: receiverManualPrint ? '' : receiverName,
      receiver_nik: receiverManualPrint ? '' : (body.receiver_nik || '').trim(),
      receiver_position: receiverManualPrint ? '' : (body.receiver_position || '').trim(),
      receiver_department: receiverManualPrint ? '' : (body.receiver_department || '').trim(),
      receiver_contact: receiverManualPrint ? '' : (body.receiver_contact || '').trim(),
      receiver_manual_print: receiverManualPrint,
      location: (body.location || '').trim(),
      purpose: (body.purpose || '').trim(),
      notes: (body.notes || '').trim(),
      revision_notes: (body.revision_notes || existing.revision_notes || '').trim(),
      show_mengetahui: body.show_mengetahui !== false,
      items: mappedItems,
      signatures: {
        penyerah: buildSig('penyerah', handoverName, body.handover_by_position || '', handoverManualPrint),
        penerima: buildSig('penerima', receiverName, body.receiver_position || '', receiverManualPrint),
        mengetahui: buildSig('mengetahui', db.settings.mengetahui_name, db.settings.mengetahui_position),
      },
      updated_at: nowJakartaISO(),
    };

    addLog(db, 'Ubah Dokumen', `Memperbarui ${existing.document_number}.`, (req as any).actor);
    saveDb(db);
    res.json(db.receipts[idx]);
  });

  app.post('/api/receipts/:id/print', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const db = loadDb();
    const receipt = db.receipts.find((r: any) => r.id === id && !r.deleted_at);
    if (!receipt) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });
    receipt.print_count = (receipt.print_count || 0) + 1;
    addLog(db, 'Cetak Dokumen', `Mencetak ${receipt.document_number} (cetakan ke-${receipt.print_count}).`, (req as any).actor);
    saveDb(db);
    res.json({ print_count: receipt.print_count });
  });

  app.delete('/api/receipts/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const db = loadDb();
    const receipt = db.receipts.find((r: any) => r.id === id && !r.deleted_at);
    if (!receipt) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });

    receipt.status = 'Dibatalkan';
    receipt.deleted_at = nowJakartaISO();
    for (const item of receipt.items) {
      if (item.asset_id) {
        const a = db.assets.find((x: any) => x.id === item.asset_id);
        if (a) a.status = 'Tersedia';
      }
    }
    addLog(db, 'Hapus Dokumen', `Membatalkan / soft-delete ${receipt.document_number}.`, (req as any).actor);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- MASTER DATA: ASSETS ---
  app.get('/api/assets', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json(db.assets);
  });

  app.post('/api/assets', requireAuth, (req, res) => {
    const b = req.body || {};
    const name = String(b.name || '').trim().replace(/\s+/g, ' ');
    const brand = String(b.brand || '').trim().replace(/\s+/g, ' ');
    if (name.length < 2) {
      return res.status(400).json({ error: 'Nama aset wajib diisi minimal 2 karakter.' });
    }
    const db = loadDb();
    if (
      db.assets.some(
        (a: any) =>
          a.name.trim().toLowerCase() === name.toLowerCase() &&
          (a.brand || '').trim().toLowerCase() === brand.toLowerCase()
      )
    ) {
      return res.status(409).json({
        error: `Aset "${name}"${brand ? ` merek "${brand}"` : ''} sudah terdaftar.`,
      });
    }
    const id = nextId(db.assets);
    const autoCode = (b.code || '').trim() || `MED-${String(id).padStart(3, '0')}`;
    if (db.assets.some((a: any) => a.code.toUpperCase() === autoCode.toUpperCase())) {
      return res.status(409).json({ error: `Kode aset ${autoCode} sudah terdaftar.` });
    }
    const item = {
      id,
      code: autoCode,
      name,
      category: (b.category || '').trim(),
      brand,
      serial_number: (b.serial_number || '').trim(),
      condition_status: b.condition_status || 'Baik',
      status: b.status || 'Tersedia',
      notes: (b.notes || '').trim(),
    };
    db.assets.push(item);
    addLog(db, 'Master Aset', `Menambah aset ${item.name}${item.brand ? ` (${item.brand})` : ''}.`, (req as any).actor);
    saveDb(db);
    res.status(201).json(item);
  });

  app.put('/api/assets/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const b = req.body || {};
    const name = String(b.name || '').trim().replace(/\s+/g, ' ');
    const brand = String(b.brand || '').trim().replace(/\s+/g, ' ');
    if (name.length < 2) {
      return res.status(400).json({ error: 'Nama aset wajib diisi minimal 2 karakter.' });
    }
    const db = loadDb();
    const idx = db.assets.findIndex((a: any) => a.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Data aset tidak ditemukan.' });
    if (
      db.assets.some(
        (a: any) =>
          a.id !== id &&
          a.name.trim().toLowerCase() === name.toLowerCase() &&
          (a.brand || '').trim().toLowerCase() === brand.toLowerCase()
      )
    ) {
      return res.status(409).json({
        error: `Aset "${name}"${brand ? ` merek "${brand}"` : ''} sudah terdaftar.`,
      });
    }
    const nextCode = String(b.code || db.assets[idx].code || `MED-${String(id).padStart(3, '0')}`).trim();
    if (db.assets.some((a: any) => a.id !== id && a.code.toUpperCase() === nextCode.toUpperCase())) {
      return res.status(409).json({ error: `Kode aset ${nextCode} sudah digunakan data lain.` });
    }
    db.assets[idx] = {
      ...db.assets[idx],
      code: nextCode,
      name,
      category: (b.category ?? db.assets[idx].category ?? '').trim(),
      brand,
      serial_number: (b.serial_number ?? db.assets[idx].serial_number ?? '').trim(),
      condition_status: b.condition_status || db.assets[idx].condition_status || 'Baik',
      status: b.status || db.assets[idx].status || 'Tersedia',
      notes: (b.notes ?? db.assets[idx].notes ?? '').trim(),
    };
    addLog(db, 'Master Aset', `Mengubah aset ${db.assets[idx].name}.`, (req as any).actor);
    saveDb(db);
    res.json(db.assets[idx]);
  });

  app.delete('/api/assets/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const db = loadDb();
    db.assets = db.assets.filter((a: any) => a.id !== id);
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/assets/import', requireAuth, (req, res) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const db = loadDb();
    let added = 0;
    let skipped = 0;
    for (const r of rows) {
      const name = String(r.name || '').trim().replace(/\s+/g, ' ');
      let brand = String(r.brand || '').trim().replace(/\s+/g, ' ');
      if (brand === '-' || ['TIDAK ADA', 'N/A', 'NONE'].includes(brand.toUpperCase())) brand = '';
      if (!name) continue;
      if (
        db.assets.some(
          (a: any) =>
            a.name.trim().toLowerCase() === name.toLowerCase() &&
            (a.brand || '').trim().toLowerCase() === brand.toLowerCase()
        )
      ) {
        skipped++;
        continue;
      }
      const id = nextId(db.assets);
      const code = String(r.code || '').trim() || `MED-${String(id).padStart(3, '0')}`;
      if (db.assets.some((a: any) => a.code.toUpperCase() === code.toUpperCase())) {
        skipped++;
        continue;
      }
      db.assets.push({
        id,
        code,
        name,
        category: String(r.category || 'Alat Medis').trim(),
        brand,
        serial_number: String(r.serial_number || '').trim(),
        condition_status: r.condition_status || 'Baik',
        status: r.status === 'Digunakan' ? 'Digunakan' : 'Tersedia',
        notes: String(r.notes || '').trim(),
      });
      added++;
    }
    addLog(db, 'Impor CSV Aset', `Mengimpor ${added} data aset (${skipped} duplikat dilewati).`, (req as any).actor);
    saveDb(db);
    res.json({ added, skipped });
  });

  // --- MASTER DATA: EMPLOYEES ---
  app.get('/api/employees', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json(db.employees);
  });

  app.post('/api/employees', requireAuth, (req, res) => {
    const b = req.body || {};
    const name = String(b.name || '').trim();
    const contact = String(b.contact || '').trim();
    if (name.length < 2) return res.status(400).json({ error: 'Nama penerima wajib diisi minimal 2 karakter.' });
    if (contact && !/^[0-9+\-\s()@._a-zA-Z]{5,60}$/.test(contact)) {
      return res.status(400).json({ error: 'Format kontak tidak valid. Gunakan nomor telepon atau email yang benar.' });
    }
    const db = loadDb();
    const item = {
      id: nextId(db.employees),
      nik: (b.nik || '').trim(),
      name,
      position: (b.position || '').trim(),
      department: (b.department || '').trim(),
      contact,
    };
    db.employees.push(item);
    addLog(db, 'Master Penerima', `Menambah penerima ${item.name}.`, (req as any).actor);
    saveDb(db);
    res.status(201).json(item);
  });

  app.put('/api/employees/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const b = req.body || {};
    const name = String(b.name || '').trim();
    const contact = String(b.contact || '').trim();
    if (name.length < 2) return res.status(400).json({ error: 'Nama penerima wajib diisi minimal 2 karakter.' });
    if (contact && !/^[0-9+\-\s()@._a-zA-Z]{5,60}$/.test(contact)) {
      return res.status(400).json({ error: 'Format kontak tidak valid. Gunakan nomor telepon atau email yang benar.' });
    }
    const db = loadDb();
    const idx = db.employees.findIndex((e: any) => e.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Data penerima tidak ditemukan.' });
    db.employees[idx] = {
      ...db.employees[idx],
      nik: (b.nik ?? db.employees[idx].nik ?? '').trim(),
      name,
      position: (b.position ?? db.employees[idx].position ?? '').trim(),
      department: (b.department ?? db.employees[idx].department ?? '').trim(),
      contact,
    };
    addLog(db, 'Master Penerima', `Mengubah penerima ${db.employees[idx].name}.`, (req as any).actor);
    saveDb(db);
    res.json(db.employees[idx]);
  });

  app.delete('/api/employees/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const db = loadDb();
    db.employees = db.employees.filter((e: any) => e.id !== id);
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/employees/import', requireAuth, (req, res) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const db = loadDb();
    let added = 0;
    for (const r of rows) {
      if (!r.name) continue;
      db.employees.push({
        id: nextId(db.employees),
        nik: String(r.nik || '').trim(),
        name: String(r.name).trim(),
        position: String(r.position || '').trim(),
        department: String(r.department || '').trim(),
        contact: String(r.contact || '').trim(),
      });
      added++;
    }
    addLog(db, 'Impor CSV Penerima', `Mengimpor ${added} data penerima.`, (req as any).actor);
    saveDb(db);
    res.json({ added });
  });

  // --- CATEGORIES & DEPARTMENTS (SITE) ---
  app.get('/api/meta', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ categories: db.categories, departments: db.departments });
  });

  app.post('/api/categories', requireAuth, (req, res) => {
    const { code, name } = req.body || {};
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2) return res.status(400).json({ error: 'Nama kategori wajib diisi minimal 2 karakter.' });
    const db = loadDb();
    if (db.categories.some((c: any) => c.name.trim().toLowerCase() === cleanName.toLowerCase())) {
      return res.status(409).json({ error: `Kategori "${cleanName}" sudah ada.` });
    }
    const item = { id: nextId(db.categories), code: (String(code || cleanName.slice(0, 3)).toUpperCase()).trim(), name: cleanName };
    db.categories.push(item);
    saveDb(db);
    res.status(201).json(item);
  });

  app.put('/api/categories/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { code, name } = req.body || {};
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2) return res.status(400).json({ error: 'Nama kategori wajib diisi minimal 2 karakter.' });
    const db = loadDb();
    const idx = db.categories.findIndex((c: any) => c.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Kategori tidak ditemukan.' });
    if (db.categories.some((c: any) => c.id !== id && c.name.trim().toLowerCase() === cleanName.toLowerCase())) {
      return res.status(409).json({ error: `Kategori "${cleanName}" sudah ada.` });
    }
    db.categories[idx] = {
      ...db.categories[idx],
      code: (String(code || db.categories[idx].code || cleanName.slice(0, 3)).toUpperCase()).trim(),
      name: cleanName,
    };
    saveDb(db);
    res.json(db.categories[idx]);
  });

  app.delete('/api/categories/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const db = loadDb();
    db.categories = db.categories.filter((c: any) => c.id !== id);
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/departments', requireAuth, (req, res) => {
    const { code, name } = req.body || {};
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2) return res.status(400).json({ error: 'Nama site wajib diisi minimal 2 karakter.' });
    const db = loadDb();
    if (db.departments.some((d: any) => d.name.trim().toLowerCase() === cleanName.toLowerCase())) {
      return res.status(409).json({ error: `Site "${cleanName}" sudah ada.` });
    }
    const item = { id: nextId(db.departments), code: (String(code || cleanName.slice(0, 3)).toUpperCase()).trim(), name: cleanName };
    db.departments.push(item);
    saveDb(db);
    res.status(201).json(item);
  });

  app.put('/api/departments/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { code, name } = req.body || {};
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2) return res.status(400).json({ error: 'Nama site wajib diisi minimal 2 karakter.' });
    const db = loadDb();
    const idx = db.departments.findIndex((d: any) => d.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Site tidak ditemukan.' });
    if (db.departments.some((d: any) => d.id !== id && d.name.trim().toLowerCase() === cleanName.toLowerCase())) {
      return res.status(409).json({ error: `Site "${cleanName}" sudah ada.` });
    }
    db.departments[idx] = {
      ...db.departments[idx],
      code: (String(code || db.departments[idx].code || cleanName.slice(0, 3)).toUpperCase()).trim(),
      name: cleanName,
    };
    saveDb(db);
    res.json(db.departments[idx]);
  });

  app.delete('/api/departments/:id', requireAuth, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const db = loadDb();
    db.departments = db.departments.filter((d: any) => d.id !== id);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- SETTINGS & LOGS ---
  app.get('/api/settings', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json(db.settings);
  });

  app.put('/api/settings', requireAuth, (req, res) => {
    const db = loadDb();
    db.settings = { ...db.settings, ...(req.body || {}) };
    addLog(db, 'Pengaturan', 'Menyimpan perubahan pengaturan aplikasi.', (req as any).actor);
    saveDb(db);
    res.json(db.settings);
  });

  app.get('/api/logs', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json(db.activity_logs.slice(0, 60));
  });

  // --- BACKUP SQL ---
  app.get('/api/backup.sql', requireAuth, (_req, res) => {
    const db = loadDb();
    const esc = (v: any) =>
      v === null || v === undefined ? 'NULL' : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

    const lines: string[] = [
      '-- Backup SQL Tanda Terima Warehouse Aset',
      `-- Dibuat pada: ${nowJakartaISO()}`,
      'SET NAMES utf8mb4;',
      '',
    ];

    for (const c of db.categories) {
      lines.push(`INSERT INTO categories (id, code, name) VALUES (${c.id}, ${esc(c.code)}, ${esc(c.name)}) ON DUPLICATE KEY UPDATE name=VALUES(name);`);
    }
    for (const d of db.departments) {
      lines.push(`INSERT INTO departments (id, code, name) VALUES (${d.id}, ${esc(d.code)}, ${esc(d.name)}) ON DUPLICATE KEY UPDATE name=VALUES(name);`);
    }
    for (const e of db.employees) {
      lines.push(`INSERT INTO employees (id, nik, name, position, department, contact) VALUES (${e.id}, ${esc(e.nik)}, ${esc(e.name)}, ${esc(e.position)}, ${esc(e.department)}, ${esc(e.contact)}) ON DUPLICATE KEY UPDATE name=VALUES(name);`);
    }
    for (const a of db.assets) {
      lines.push(`INSERT INTO assets (id, code, name, category, brand, serial_number, condition_status, status, notes) VALUES (${a.id}, ${esc(a.code)}, ${esc(a.name)}, ${esc(a.category)}, ${esc(a.brand)}, ${esc(a.serial_number)}, ${esc(a.condition_status)}, ${esc(a.status)}, ${esc(a.notes)}) ON DUPLICATE KEY UPDATE status=VALUES(status);`);
    }
    for (const r of db.receipts) {
      lines.push(
        `INSERT INTO receipts (id, document_number, handover_date, status, handover_by_name, handover_by_position, handover_by_department, receiver_id, receiver_name, receiver_nik, receiver_position, receiver_department, receiver_contact, location, purpose, notes, revision_notes, print_count, show_mengetahui) VALUES (${r.id}, ${esc(r.document_number)}, ${esc(r.handover_date)}, ${esc(r.status)}, ${esc(r.handover_by_name)}, ${esc(r.handover_by_position)}, ${esc(r.handover_by_department)}, ${r.receiver_id ?? 'NULL'}, ${esc(r.receiver_name)}, ${esc(r.receiver_nik)}, ${esc(r.receiver_position)}, ${esc(r.receiver_department)}, ${esc(r.receiver_contact)}, ${esc(r.location)}, ${esc(r.purpose)}, ${esc(r.notes)}, ${esc(r.revision_notes)}, ${r.print_count || 0}, ${r.show_mengetahui ? 1 : 0}) ON DUPLICATE KEY UPDATE status=VALUES(status);`
      );
    }

    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="backup-ttm-whs-${todayJakartaYMD()}.sql"`);
    res.send(lines.join('\n'));
  });

  app.get('/api/laragon-package.zip', requireAuth, (_req, res) => {
    const files = collectFiles(LARAGON_DIR, 'tanda-terima-aset');
    if (files.length === 0) {
      return res.status(404).json({ error: 'Paket Laragon PHP belum tersedia.' });
    }
    const zipBuf = buildZipBuffer(files);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="tanda-terima-aset-laragon-php8.zip"');
    res.send(zipBuf);
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Tanda Terima Warehouse Aset berjalan di http://localhost:${PORT}`);
  });
}

startServer();
