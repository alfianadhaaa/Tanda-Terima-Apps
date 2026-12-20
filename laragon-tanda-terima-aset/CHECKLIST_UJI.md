# Checklist Pengujian Fungsional

1. **Login & Pengaturan Tanpa Login**
   - Login dengan `admin` / `admin123` berhasil.
   - Menonaktifkan opsi login di Pengaturan mem-bypass form login saat membuka root URL.

2. **Sidebar Animasi & Tema Terang / Gelap**
   - Klik tombol panah di tepi kanan sidebar untuk mengecilkan dan melebarkan sidebar dengan animasi halus.
   - Klik tombol **Mode Terang / Mode Gelap** di sidebar dan pastikan seluruh tabel, formulir, serta modal menyesuaikan warna dengan kontras tajam.

3. **Penomoran Dokumen Otomatis (`TTM/WHS`)**
   - Buka menu **Tanda Terima -> Buat Tanda Terima**, ketik manual pihak **Yang Menyerahkan** dan **Yang Menerima** (atau gunakan dropdown isi cepat).
   - Simpan dokumen pertama setelah data contoh dan pastikan terbit nomor `003/TTM/WHS/XII/2026` sesuai bulan berjalan.
   - Hapus/batalkan salah satu dokumen, lalu buat dokumen baru dan pastikan nomor urut tidak mundur atau melompat ganda.

4. **Deteksi Konflik Aset**
   - Coba terbitkan dokumen baru dengan aset yang sedang aktif berstatus `Diterbitkan` pada dokumen lain.
   - Sistem menolak dan menampilkan peringatan jelas.

5. **Klik 1x Baris Tabel & QR Code Detail Barang**
   - Pada Dashboard maupun Daftar Tanda Terima, pastikan tidak ada kolom **Aksi** di tabel.
   - Klik satu kali pada baris tabel -> muncul pop-up Detail & Aksi (`Cetak / Simpan PDF`, `Ubah`, `Duplikat`, `Hapus / Batalkan`).
   - Buka cetak dan pindai QR Code: memastikan QR memuat nomor dokumen, pihak penyerah/penerima, serta daftar barang lengkap tanpa internet.

6. **Tampilan Cetak Putih Hemat Tinta**
   - Buka cetak dokumen -> judul tampil **TANDA TERIMA WAREHOUSE ASET**, bagian bawah tampil **Catatan :** (4 poin sesuai PT Bumame Cahaya Medika), latar dokumen putih bersih saat Print / Save as PDF.
