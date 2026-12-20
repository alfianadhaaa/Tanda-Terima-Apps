# Panduan Instalasi — Tanda Terima Warehouse Aset (Laragon)

Aplikasi web ini dirancang untuk berjalan **100% offline/lokal** di satu laptop menggunakan **Laragon (Windows, Apache + PHP 8.x + MySQL/MariaDB)** tanpa koneksi internet maupun CDN eksternal.

## 1. Persiapan Folder di Laragon
1. Ekstrak seluruh isi folder ini ke:
   `C:\laragon\www\tanda-terima-aset\`
2. Pastikan struktur file utama seperti `index.php`, `config.php`, dan `database.sql` berada langsung di dalam `C:\laragon\www\tanda-terima-aset\`.
3. Buka aplikasi **Laragon**, lalu klik **Start All** (pastikan Apache dan MySQL menyala hijau).

## 2. Import Database MySQL / MariaDB
1. Buka **phpMyAdmin** (`http://localhost/phpmyadmin`) atau **HeidiSQL** dari menu **Database** di Laragon.
2. Buat database baru atau langsung jalankan menu **Import** dan pilih file:
   `C:\laragon\www\tanda-terima-aset\database.sql`
3. File SQL tersebut otomatis membuat database `tanda_terima_aset`, tabel skema lengkap, serta data contoh (aset, karyawan, dan 2 dokumen TTM/WHS).
4. Jika password root MySQL Anda tidak kosong, sesuaikan `DB_USER` dan `DB_PASS` di file `config.php`.

## 3. Akses Aplikasi di Browser
- URL Virtual Host otomatis Laragon: `http://tanda-terima-aset.test`
- Atau via localhost: `http://localhost/tanda-terima-aset`

## 4. Login Awal & Pengaturan
- **Username**: `admin`
- **Password**: `admin123`
- Setelah masuk, buka menu **Pengaturan** jika ingin:
  - Mematikan layar login (**Mode Tanpa Login** untuk pemakaian satu orang).
  - Menyesuaikan judul cetakan (`TANDA TERIMA WAREHOUSE ASET`), format nomor (`{URUT:3}/TTM/WHS/{BULAN_ROMAWI}/{TAHUN}`), atau isi 4 poin **Catatan :**.
  - Mengganti logo perusahaan atau mengunduh **Backup SQL**.
  - Mengubah tema tampilan **Mode Terang / Gelap** langsung dari tombol di sidebar kiri (dapat dilipat/diperluas).
