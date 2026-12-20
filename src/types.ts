export type ReceiptStatus = 'Draft' | 'Diterbitkan' | 'Dibatalkan';

export type AssetCondition = 'Baru' | 'Baik' | 'Rusak ringan' | 'Rusak';
export type AssetStatus = 'Tersedia' | 'Digunakan';
export type SignatureMode = 'basah' | 'digital';

export interface Category {
  id: number;
  name: string;
  code: string;
}

export interface Department {
  id: number;
  name: string;
  code: string;
}

export interface Employee {
  id: number;
  nik: string;
  name: string;
  position: string;
  department: string;
  contact: string;
}

export interface Asset {
  id: number;
  code: string;
  name: string;
  category: string;
  brand: string;
  serial_number: string;
  condition_status: AssetCondition;
  status: AssetStatus;
  notes?: string;
}

export interface ReceiptItem {
  id: number;
  receipt_id: number;
  asset_id: number | null;
  asset_code: string;
  asset_name: string;
  category: string;
  brand: string;
  serial_number: string;
  quantity: number;
  condition_out: AssetCondition;
  accessories: string;
  notes: string;
  photo_data: string | null;
}

export interface ReceiptSignature {
  role: 'penyerah' | 'penerima' | 'mengetahui';
  mode: SignatureMode;
  signer_name: string;
  signer_position: string;
  signature_data: string | null;
  signed_at: string | null;
}

export interface Receipt {
  id: number;
  document_number: string;
  handover_date: string; // YYYY-MM-DD
  status: ReceiptStatus;
  handover_by_name: string;
  handover_by_position: string;
  handover_by_department: string;
  handover_manual_print?: boolean;
  receiver_id: number | null;
  receiver_name: string;
  receiver_nik: string;
  receiver_position: string;
  receiver_department: string;
  receiver_contact: string;
  receiver_manual_print?: boolean;
  location: string;
  purpose: string;
  notes: string;
  revision_notes: string;
  print_count: number;
  show_mengetahui: boolean;
  items: ReceiptItem[];
  signatures: Record<'penyerah' | 'penerima' | 'mengetahui', ReceiptSignature>;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface AppSettings {
  company_name: string;
  company_address: string;
  company_phone: string;
  company_email: string;
  logo_url: string;
  document_title: string;
  number_format: string;
  default_paper_size: 'A4' | 'A5';
  default_orientation: 'portrait' | 'landscape';
  document_notes: string;
  footer_text: string;
  mengetahui_name: string;
  mengetahui_position: string;
  fixed_penyerah_name: string;
  fixed_penyerah_position: string;
  fixed_penyerah_department: string;
  fixed_penyerah_signature: string;
  duplicate_watermark: boolean;
  require_login: boolean;
}

export interface ActivityLog {
  id: number;
  action: string;
  detail: string;
  actor: string;
  created_at: string;
}

export interface DashboardStats {
  monthlyReceipts: number;
  totalIssued: number;
  totalAssets: number;
  usedAssetsCount: number;
  totalEmployees: number;
  recentReceipts: Receipt[];
  monthlySeries: { month: string; count: number }[];
}
