# Sampul, bulan mulai, dan foto di tanggal: spesifikasi produk

> Sudah tidak berlaku sejak 24 Desember 2026: produknya sekarang kalender digital dua langkah tanpa motif, cetak, dan pemesanan. Lihat README.md di akar repo.

Date: 2026-12-24
Status: menunggu persetujuan
Surfaces: multi-screen-ui
UX spec: docs/leyline/design/2026-12-24-sampul-mulai-foto-ux.md

Melanjutkan [spesifikasi rombak UI](2026-12-24-moment-ui-design.md). Yang tidak disebut di sini tidak berubah.

## Kenapa

Hasil benchmark 24 Desember 2026. Yang dibaca adalah halaman produk dan panduan, bukan editornya.

| Celah di Your Year | Yang sudah punya |
|---|---|
| Tidak ada sampul | [Photobook Indonesia](https://www.photobookworldwide.com/id-id/products/wall-calendar-12x12), [PhotoCalendars](https://apps.apple.com/us/app/-/id6448934283) |
| Tidak ada pemeriksaan semua halaman sebelum pesan | [Polarsteps](https://mobbin.com/screens/b7618c21-df09-46e5-99b5-62f2fa31498d), untuk buku foto |
| Kalender selalu mulai Januari | [Photobook Indonesia](https://www.photobookworldwide.com/id-id/products/wall-calendar-12x12), [Photobox](https://photobox.co.uk/photo-calendars), [Shutterfly](https://www.shutterfly.com/ideas/calendar-maker) |
| Tidak ada foto di kotak tanggal | [Photobox](https://www.photobox.co.uk/blog/creative-ideas/how-to-make-a-photo-calendar), [Shutterfly](https://www.shutterfly.com/ideas/calendar-maker) |

Saat membaca kode, ada satu masalah lain: halaman dinding memuat paling banyak 6 nama acara dan halaman meja 4. Kalau lebih, sebagian diganti tulisan seperti "+2 lainnya", dan nama yang panjang terpotong. Pengguna belum diberi tahu. Layar periksa menutup celah ini.

## Bagian A: sampul dan periksa

**Sampul**
- Setiap kalender mendapat satu sampul di depan 12 halaman bulan, jadi 13 halaman.
- Isinya: satu foto atau motif, judul, dan rentang bulan.
- Judul maksimal 28 karakter dan boleh kosong. Rentang bulan selalu dicetak.
- Tanpa foto, sampul memakai motif yang dipilih. Motif Angka menampilkan tahun, bukan nomor bulan.
- "Foto untuk semua bulan" tidak dipakai di sampul, supaya foto yang sama tidak otomatis muncul 13 kali.
- Satu desain sampul untuk dinding dan meja. Posisi fotonya terpisah, seperti foto bulan.

**Periksa**
- Langkah baru antara Desain dan Pesan. Semua 13 halaman terlihat sekaligus untuk dinding dan meja.
- Halaman ini menyebut masalah yang ditemukan: foto kurang tajam, nama acara yang tidak muat, acara di luar rentang kalender, dan libur 2028 yang belum tersedia.
- Masalah hanya diberitahukan. Pesanan tetap bisa dilanjutkan.
- Langkah ini tidak menampilkan harga.

## Bagian B: bulan mulai

- Kalender tetap 12 bulan dan bisa mulai dari Januari sampai Desember 2027. Halaman terakhir paling jauh November 2028.
- Bawaannya Januari 2027, jadi desain yang sudah tersimpan tidak berubah.
- Satu bulan mulai untuk dinding dan meja.
- Foto bulan tetap menempel pada bulannya. Foto Maret tetap di Maret, baik 2027 maupun 2028.
- Acara menyimpan tanggal lengkap. Acara yang jatuh di luar rentang tidak dihapus dan tidak dipindah diam-diam. Pengguna bisa memindahkannya ke tahun yang masuk rentang.

**Libur 2028.** Your Year hanya mencetak libur dari SKB resmi, dan baru memuat SKB 2027. SKB 2028 tidak ditemukan saat dicari pada 24 Desember 2026. SKB [2026](https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026) dan [2027](https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027) ditandatangani pada September tahun sebelumnya, jadi SKB 2028 mungkin baru terbit sekitar September 2027. Itu perkiraan dari pola, bukan jadwal resmi.

Sampai daftar itu ada, bulan 2028 dicetak tanpa hari libur dan cuti bersama. Minggu tetap merah. Pengguna diberi tahu saat memilih bulan mulai, di Periksa, dan di nota.

## Bagian C: foto di tanggal

- Satu foto per tanggal, hanya untuk tanggal yang sudah ditandai.
- Foto bisa digeser dan diperbesar 1 sampai 4 kali, supaya wajah memenuhi kotak kecil.
- **Hanya dicetak di Kalender Dinding.** Di Kalender Meja, tanggal itu tetap dilingkari dan namanya tetap tercetak.

| | Kotak tanggal | Foto yang muat |
|---|---|---|
| Dinding, A3 | 38 × 18,7 mm | 15 × 15 mm |
| Meja, 21 × 15 cm | 17,6 × 10 mm | sekitar 5 × 5 mm |

Ukuran dihitung dari gaya halaman sekarang, setelah dikurangi lingkaran tanggal (22 mm di dinding, 12 mm di meja). Foto 5 mm terlalu kecil untuk mengenali wajah dengan nyaman. Ini penilaian, belum diuji cetak.

- Menghapus acara terakhir di satu tanggal juga menghapus fotonya. Acara dan foto bisa dikembalikan bersama.
- Memindahkan acara ke tahun lain membawa fotonya. Kalau tanggal lama masih punya acara lain, foto tinggal di tanggal lama. Kalau tanggal tujuan sudah punya foto, foto di sana dipertahankan dan pengguna diberi tahu.

## Yang harus tetap ada

- Desain, foto, dan tanggal yang sudah tersimpan terbuka tanpa kehilangan apa pun.
- Harga tidak berubah: Rp 189.000 dan Rp 129.000.
- Semua foto tetap di browser. Tidak ada yang diunggah.
- Bahasa ID dan EN, satu file `index.html`, tanpa internet.
- Harga hanya muncul di langkah Pesan dan Selesai.

## Urutan pengerjaan

1. **A, sampul dan periksa.** Menjadi dasar B dan C, karena masalah keduanya dilaporkan di Periksa.
2. **B, bulan mulai.** Mengubah cara halaman menghitung tahun, jadi paling banyak menyentuh kode lama.
3. **C, foto di tanggal.** Berdiri sendiri setelah tanggal memakai tahun yang benar.

Setiap bagian selesai dan lolos tes sebelum bagian berikutnya dimulai.

## Catatan teknis

- Foto bulan sudah disimpan dengan kunci 0 sampai 11 menurut bulan. Setiap rentang 12 bulan memuat tiap bulan tepat sekali, jadi kunci itu tetap berlaku tanpa migrasi.
- Kunci baru di IndexedDB: `cover` dan `day:2027-01-12`. Foto tanggal disimpan paling besar 1.200 px.
- Kolom baru di localStorage: `start` (0 sampai 11), `title`, dan halaman terakhir dilihat. Nilai yang hilang atau rusak kembali ke bawaan.
- `YEAR`, `validDate`, dan `dateOf` sekarang mengunci tahun 2027. Ketiganya perlu mengikuti bulan mulai.
- Pemeriksaan ketajaman sekarang mengukur halaman yang sedang tampil. Periksa butuh hitungan untuk kedua kalender, termasuk yang tidak tampil.

## Selesai kalau

1. Layar mengikuti spesifikasi UX, di 320px sampai 1600px dan dalam ID dan EN.
2. Data dari versi sekarang terbuka utuh, dibuktikan dengan tes.
3. Setiap bulan mulai menghasilkan 12 bulan berurutan dengan hari yang benar, termasuk 29 Februari 2028.
4. Tidak ada tanggal 2028 yang diberi nama libur.
5. Setiap jenis masalah di Periksa punya tes yang memunculkan dan menghilangkannya.
6. `npm test` lolos. Pemeriksaan lama tidak dikurangi.

## Di luar cakupan

- Kalender lebih dari 12 bulan, dan mulai sebelum Januari 2027 atau setelah Desember 2027.
- Bulan mulai berbeda untuk dinding dan meja dalam satu pesanan.
- Halaman belakang, pilihan huruf judul, dan stiker.
- Acara yang otomatis berulang setiap tahun.
- Biaya cetak sampul dan foto tanggal.

## Keputusan pemilik produk

Rancangan ini memakai pilihan pertama di setiap baris.

| # | Pertanyaan | Dipakai di rancangan | Pilihan lain |
|---|---|---|---|
| 1 | Libur 2028 belum ada. Bulan 2028 tetap dijual? | Ya, dengan pemberitahuan di tiga tempat | Tunda bagian B sampai SKB 2028 terbit |
| 2 | Foto di tanggal untuk Kalender Meja? | Tidak, hanya dinding | Ganti lingkaran dengan foto sekitar 9 mm, lalu cetak contohnya dulu |
| 3 | Sampul menambah satu lembar cetak. Harga naik? | Tidak | Hitung ulang setelah ada harga dari percetakan |
