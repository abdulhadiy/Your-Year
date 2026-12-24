# Your Year

Prototype **MOMENT**, alur pemesanan kalender personal 2027: isi tanggal penting, pilih desain, lalu pesan. Pesanan dan pembayaran tidak diproses.

## Membuka halaman

Buka `index.html` di browser. Tidak perlu instalasi, server, atau internet.

## Isi

- Dua format: kalender dinding dan kalender meja, dengan enam tema.
- Sampai 4 foto sendiri di setiap bulan, disusun jadi kolase otomatis atau dengan susunan pilihan sendiri per bulan. Susunan dan posisi foto terpisah untuk kalender dinding dan meja. Ada juga foto untuk semua bulan yang belum punya foto sendiri.
- Hari libur nasional dan cuti bersama 2027, dengan hari Minggu berwarna merah.
- Bahasa Indonesia dan Inggris lewat tombol ID/EN. Kalender dicetak dalam bahasa yang dipilih saat memesan, dan bahasanya tercantum di ringkasan pesanan.

Tanggal, pilihan desain, dan foto disimpan di browser pengguna. Tidak ada yang diunggah.

Kalau `index.html` dibuka langsung sebagai file, Chrome kadang tidak menyimpan pilihan setelah halaman dimuat ulang. Lewat server web, misalnya saat sudah online, masalah ini tidak muncul dalam pengujian.

## Mengubah isi

Semua kode ada di `index.html`. Data berada di awal bagian `<script>`:

| Data | Isi |
|---|---|
| `THEMES`, `FORMATS` | Tema, ukuran, dan harga |
| `SHIPPING`, `PAYMENT` | Pilihan pengiriman dan pembayaran |
| `HOLIDAYS`, `LEAVE` | Hari libur dan cuti bersama |
| `EN` | Terjemahan Inggris untuk setiap teks Indonesia |

Kalau mengubah teks Indonesia, ubah juga pasangannya di `EN`. Setiap teks di kedua kolom harus unik, karena daftar itu dibaca terbalik saat kembali ke Bahasa Indonesia.

## Sumber hari libur

SKB 3 Menteri tentang Hari Libur Nasional dan Cuti Bersama 2027, 15 September 2026 ([PDF resmi](https://jdih.kemnaker.go.id/asset/data_puu/2026skb003.pdf)). Tanggal Idul Fitri dan Idul Adha ditetapkan lewat Keputusan Menteri Agama, jadi periksa lagi sebelum mencetak. Nama hari libur dalam bahasa Inggris bukan terjemahan resmi.

## Menjalankan tes

Perlu Node.js dan Google Chrome. Tes membuka halaman lewat server lokal sementara.

```bash
npm install
```

```bash
npm test
```

Untuk menjalankan satu bagian saja, misalnya `node tests/order.mjs en`:

| File | Yang diperiksa |
|---|---|
| `order.mjs id` atau `en` | Alur pesanan, pesan error, aksesibilitas, ukuran layar |
| `photos.mjs` | Unggah, susunan kolase, urutan, posisi, dan hapus foto |
| `holidays.mjs id` atau `en` | Tanggal libur sesuai SKB, isi muat di setiap halaman |
| `sundays.mjs` | Warna setiap tanggal di semua format |
| `languages.mjs` | Pergantian bahasa di setiap layar |

Tangkapan layar tersimpan di `test-output/`, yang tidak ikut ke Git.

## Yang belum ada

- Pemesanan dan pembayaran sungguhan.
- Tes di Safari, Firefox, dan HP fisik.
- Contoh cetak untuk memastikan teks kecil terbaca.
