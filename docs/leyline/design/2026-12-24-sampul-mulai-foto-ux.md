# Sampul, bulan mulai, dan foto di tanggal: spesifikasi UX

> Sudah tidak berlaku sejak 24 Desember 2026: produknya sekarang kalender digital dua langkah tanpa motif, cetak, dan pemesanan. Lihat README.md di akar repo.

Date: 2026-12-24
Status: menunggu persetujuan
Product spec: docs/leyline/specs/2026-12-24-sampul-mulai-foto-design.md
Surfaces: multi-screen-ui

Melanjutkan [spesifikasi UX rombak UI](2026-12-24-moment-ui-ux.md). Gaya visual mengikuti [DESIGN.md](../../../DESIGN.md), tanpa warna atau komponen dasar baru.

## Pembanding

| Contoh | Yang diambil | Yang tidak diambil |
|---|---|---|
| Polarsteps, [cek halaman](https://mobbin.com/screens/b7618c21-df09-46e5-99b5-62f2fa31498d) | Pemeriksaan sebagai langkah sendiri sebelum bayar, dengan jalan kembali ke edit | Melihat halaman satu per satu saja |
| Google Photos, [semua halaman buku](https://mobbin.com/screens/130a2606-def5-409d-ba84-58fdf04e567f) | Semua halaman sekaligus, ketuk untuk membuka | Menata ulang urutan |
| Retro, [atur sampul](https://mobbin.com/screens/bbd63922-d5a8-4890-9550-2556772abdf2) | Sampul besar, alatnya sedikit: foto dan judul | Pilihan huruf |
| Photobox, [Photo Days](https://www.photobox.co.uk/blog/creative-ideas/how-to-make-a-photo-calendar) | Foto pada tanggal tertentu | Dijual sebagai tambahan berbayar |

## Surfaces enumerated

- S1 Tanggal: ditambah pilihan bulan mulai dan daftar acara di luar kalender.
- S2 Catatan tanggal: ditambah foto.
- S3 Desain: ditambah halaman Sampul di depan 12 bulan.
- S4 Perbesar: ditambah tombol halaman sebelum dan sesudah, serta Ubah halaman ini.
- S5 Periksa: **layar baru**, semua halaman dan masalahnya.
- S6 Pesan: nota menyebut rentang bulan dan sampul.
- S7 Selesai: gambar kalender menampilkan sampul.

## User flows

### Flow 1: memilih bulan mulai
1. Masuk di S1. Judul kalender berbunyi "Januari sampai Desember 2027". Di sampingnya ada pilihan "Mulai dari".
2. Pilih April 2027. Judul menjadi "April 2027 sampai Maret 2028", dan 12 bulan tersusun ulang mulai April.
3. Di bawah pilihan muncul catatan bahwa libur 2028 belum tersedia.
4. Keluar ke S3. Halaman bulan mengikuti urutan yang sama.

Failure path: kalau ada acara di luar rentang, daftar menampilkan kelompok "Di luar kalender ini". Tiap acara punya tombol pindah, misalnya "Pindahkan ke 12 Januari 2028", dan tombol Hapus. Acara tetap tersimpan kalau dibiarkan. Acara 29 Februari 2028 tidak punya tanggal yang sama di 2027, jadi hanya bisa dihapus atau dibiarkan. Kalau acara dengan nama yang sama sudah ada di tanggal tujuan, pemindahan tidak menggandakannya dan pengguna diberi tahu.

### Flow 2: membuat sampul
1. Masuk di S3. Halaman pertama di deretan halaman mini adalah Sampul.
2. Pilih Sampul. Tab Foto berisi satu tempat foto dan kolom Judul sampul.
3. Isi judul. Sampul berubah saat diketik.
4. Tambah foto, lalu geser di kalender atau lewat penggeser.
5. Keluar ke S5 lewat Periksa halaman.

S3 tetap terbuka di halaman bulan terakhir dilihat, bukan di Sampul, supaya tanggal yang baru ditandai langsung terlihat.

Failure path: file bermasalah ditangani seperti foto bulan. Kalau lebih dari satu file dipilih, file pertama dipakai dan sisanya disebut tidak ditambahkan. Foto terhapus bisa dikembalikan.

### Flow 3: memeriksa sebelum pesan
1. Masuk di S5. Judul: "Periksa semua halaman". Di bawahnya daftar yang perlu dilihat, lalu 13 halaman.
2. Ganti Kalender Dinding atau Kalender Meja untuk melihat bentuk yang lain. Daftar masalah selalu mencakup keduanya.
3. Pilih satu halaman. S4 terbuka besar, dengan tombol sebelum dan sesudah.
4. Pilih Ubah halaman ini. S3 terbuka tepat di halaman itu.
5. Pilih Periksa halaman untuk kembali, lalu Lanjut pesan ke S6.

Failure path: masalah tidak mengunci pesanan. Setiap masalah menyebut halaman dan kalendernya, dan punya satu tombol ke tempat memperbaikinya. Pengguna yang membuka S6 langsung dari langkah atas melihat jumlah masalah di nota, dengan tautan ke S5.

### Flow 4: menambah foto di tanggal
1. Masuk di S1, klik tanggal. S2 terbuka.
2. Isi nama acara, lalu pilih Tambah foto. Foto tampil persegi di S2.
3. Geser foto, dan perbesar lewat penggeser sampai wajah memenuhi kotak.
4. Pilih Tandai tanggal. Tanggal mendapat lingkaran dan foto kecil.

Pada tanggal yang sudah ditandai, perubahan foto langsung tersimpan. Pada tanggal baru, foto baru tersimpan setelah Tandai tanggal. Batal membuang foto yang belum tersimpan.

Failure path: file bermasalah memunculkan pesan di bawah tombol foto, dan nama acara tetap ada. Kalau foto dipilih tetapi nama kosong, pesan nama kosong muncul dan foto tidak hilang. Kalau penyimpanan penuh, foto tampil dengan pesan bahwa foto hilang setelah halaman ditutup.

## State matrix

| Surface | Empty | Loading | Error | Success | Permission-denied | Offline |
|---|---|---|---|---|---|---|
| S1 Tanggal | Mulai Januari 2027, daftar kosong seperti sekarang | N/A - data ada di halaman | Acara di luar rentang tampil dalam kelompok sendiri | Judul dan bulan tersusun ulang, rentang baru diumumkan | Penyimpanan diblokir: pesan yang sudah ada | N/A - tidak memakai internet |
| S2 Catatan tanggal | Tombol Tambah foto, tanpa kotak kosong | Tombol bertuliskan Memuat foto dan nonaktif | Pesan di bawah tombol foto atau kolom nama | Foto tampil di catatan dan di tanggal | Penyimpanan diblokir: foto tampil dengan pesan tidak tersimpan | N/A - foto diproses di browser |
| S3 Desain, Sampul | Motif dan rentang bulan, judul kosong | Tombol bertuliskan Memuat foto dan nonaktif | Nama file dan cara memperbaikinya | Foto dan judul tampil di sampul dan halaman mini | Penyimpanan diblokir: foto tampil dengan pesan tidak tersimpan | N/A - foto diproses di browser |
| S4 Perbesar | N/A - selalu ada halaman | N/A - memakai gambar yang sudah dimuat | N/A - tidak ada masukan | Halaman besar, tombol sebelum mati di Sampul dan tombol sesudah mati di bulan terakhir | N/A - tidak meminta izin | N/A - tidak memakai internet |
| S5 Periksa | Tanpa foto dan tanggal: 13 halaman bermotif, dengan keterangan bahwa kalender belum berisi foto atau tanggal | Foto dari kunjungan lalu masih dibaca: "Memuat foto", daftar masalah menunggu | Daftar masalah, masing-masing dengan tombol perbaikan | "Tidak ada masalah yang ditemukan." | Penyimpanan diblokir: halaman tetap tampil dari foto yang terbuka | N/A - tidak memakai internet |
| S6 Pesan | Seperti sekarang | N/A - pesanan prototipe tidak dikirim | Seperti sekarang | Nota memuat rentang bulan, sampul, dan catatan libur 2028 | N/A - tidak meminta izin | N/A - tidak ada yang dikirim |
| S7 Selesai | Dibuka tanpa pesanan: kembali ke S6 | N/A - data ada di halaman | N/A - tidak ada masukan | Nota dan sampul kalender yang dipesan | N/A - tidak meminta izin | N/A - tidak memakai internet |

## Tata letak

### Sampul yang dicetak
- **Dinding:** gambar mengisi tiga perempat atas. Judul dan rentang bulan di bawahnya, di atas kertas.
- **Meja:** gambar di kiri sebesar 60 persen lebar. Judul dan rentang bulan di kanan.
- Judul memakai huruf nama bulan dan turun ke baris kedua bila perlu. Judul tidak dicetak di atas foto, supaya selalu terbaca pada foto apa pun.

### S5 Periksa
```
Komputer                                  Ponsel
┌──────────────────────────────────┐      ┌──────────────┐
│ Periksa semua halaman            │      │ Periksa      │
│ 2 hal perlu dilihat              │      │ semua halaman│
│ · Maret, dinding: foto 1 ...     │      │ 2 hal ...    │
│ · Mei, meja: 2 nama ...          │      │ [Dinding|Meja]│
│ [Dinding | Meja]                 │      │ ┌────┐┌────┐ │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐      │      │ │Samp││Jan │ │
│ │Samp│ │Jan │ │Feb │ │Mar!│      │      │ └────┘└────┘ │
│ └────┘ └────┘ └────┘ └────┘      │      │ ┌────┐┌────┐ │
├──────────────────────────────────┤      ├──────────────┤
│ Kembali              Lanjut pesan│      │  Lanjut pesan│
└──────────────────────────────────┘      └──────────────┘
```
- Dinding: 2 kolom di bawah 760px, 4 kolom sampai 1099px, 5 kolom di atasnya. Meja: 1 kolom di bawah 480px, lalu 2 dan 3 kolom.
- Halaman yang bermasalah diberi tulisan "Perlu dilihat" di bawah nama bulannya, bukan warna saja.
- Halaman tanpa foto tidak dianggap masalah, karena motif adalah pilihan yang sah.

### Foto di kotak tanggal
- Angka di kiri dengan lingkarannya, foto 15 × 15 mm di kanan. Angka tidak ditimpa foto.
- Libur tetap merah dan bergaris bawah, cuti bersama tetap berbingkai titik.
- Di S1, tanggal terlalu kecil untuk memuat foto. Foto tampil di daftar acara, di samping namanya.
- Di Kalender Meja, S2 menyebut bahwa foto hanya dicetak di Kalender Dinding.

## Masalah yang dilaporkan di Periksa

| Masalah | Kapan muncul | Tombol |
|---|---|---|
| Foto kurang tajam | Hasil cetak di bawah 150 dpi, batas yang sudah dipakai. Berlaku untuk foto bulan, sampul, dan tanggal | Ganti foto |
| Nama acara tidak muat | Lebih dari 6 nama di dinding atau 4 di meja, atau nama terpotong | Lihat acara |
| Acara di luar kalender | Tanggal di luar 12 bulan yang dipilih | Lihat acara |
| Libur 2028 belum tersedia | Ada bulan 2028 dan Hari libur nasional atau Cuti bersama dinyalakan | Ubah bulan mulai |

## Information architecture

```
Your Year
├── 1. Tanggal ── Mulai dari, Catatan tanggal (nama, foto)
├── 2. Desain ─── Sampul + 12 bulan, Foto | Motif | Hari libur, Perbesar
├── 3. Periksa ── semua halaman, Perbesar
└── 4. Pesan ──── Selesai
```

- Pesan menjadi langkah 4. Semua langkah tetap bisa dibuka dalam urutan apa pun.
- Empat langkah harus muat di 320px bersama tombol bahasa. Kalau tidak, ponsel menampilkan nama langkah aktif saja, dan langkah lain sebagai angka dengan nama lengkap untuk pembaca layar.
- Di Sampul, tab Hari libur tetap ada dengan keterangan bahwa libur tampil di halaman bulan.

## Cross-screen state handling

- Bulan mulai dan judul sampul: localStorage. Foto sampul dan foto tanggal: IndexedDB.
- Mengganti bulan mulai mempertahankan foto bulan, susunan, posisi, dan semua acara.
- Desain kalender lain mempertahankan bulan mulai, sampul, tanggal, dan foto. Motif, jumlah, dan pilihan pesanan kembali ke awal, seperti sekarang.
- Isi contoh memakai tanggal di dalam rentang yang dipilih.

## Route / URL conventions

Tambah `#check` di antara `#design` dan `#order`. Alamat lain tetap. Tombol kembali browser dari S3 kembali ke S5 kalau pengguna datang dari sana.

## Voice and tone

Memakai Anda, kata sehari-hari, tanpa tanda seru.

- Error: "Maret, Kalender Dinding: foto 1 mungkin terlihat kurang tajam. Gunakan foto yang lebih besar jika ada."
- Success: "Tidak ada masalah yang ditemukan. Lihat sekali lagi tanggal dan ejaannya."
- Empty state: "Kalender ini belum berisi foto atau tanggal Anda. Anda tetap bisa memesannya dengan motif."

"Tidak ada masalah yang ditemukan" dipilih karena halaman hanya memeriksa empat hal di atas. Ejaan dan tanggal yang salah tetap perlu dilihat pengguna.

### Teks baru

| Tempat | ID | EN |
|---|---|---|
| Langkah 3 | Periksa | Check |
| S1 pilihan | Mulai dari | Starts in |
| S1 judul | April 2027 sampai Maret 2028 | April 2027 to March 2028 |
| S1 catatan libur | Libur resmi 2028 belum tersedia. Januari sampai Maret 2028 dicetak tanpa tanda hari libur. | Official 2028 holidays are not available yet. January to March 2028 will be printed without holiday marks. |
| S1 kelompok | Di luar kalender ini | Outside this calendar |
| S1 tombol | Pindahkan ke 12 Januari 2028 | Move to 12 January 2028 |
| S2 foto | Foto di tanggal ini (tidak wajib) | Photo on this date (optional) |
| S2 keterangan | Dicetak sekitar 15 mm, hanya di Kalender Dinding. | Printed at about 15 mm, on the Wall Calendar only. |
| S2 penggeser | Perbesar foto | Enlarge photo |
| S3 halaman | Sampul | Cover |
| S3 kolom | Judul sampul | Cover title |
| S3 petunjuk | Maksimal 28 karakter. Boleh dikosongkan. | Up to 28 characters. You can leave it empty. |
| S3 tombol | Periksa halaman | Check pages |
| S4 tombol | Ubah halaman ini | Edit this page |
| S5 judul | Periksa semua halaman | Check every page |
| S5 jumlah | 2 hal perlu dilihat | 2 things to look at |
| S5 tanda | Perlu dilihat | Needs a look |
| S5 nama acara | Mei, Kalender Meja: 2 nama acara tidak muat. | May, Desk Calendar: 2 event names do not fit. |
| S6 barang | Sampul dan 12 halaman bulanan. | Cover and 12 monthly pages. |
| S6 nota | Masa kalender | Calendar period |

Teks tanggal menyesuaikan rentang. Kolom "Tanggal di tahun 2027" menjadi "Tanggal acara" (Event date), dengan petunjuk rentang di bawahnya. Setiap teks harus unik di kedua bahasa, karena pergantian bahasa membaca daftar yang sama dari dua arah.

## Accessibility targets

- WCAG level: 2.1 AA, target sentuh 44px, seperti sekarang.
- Keyboard flow: Mulai dari memakai pilihan bawaan browser. Halaman di S5 adalah tombol dalam urutan baca. S4 menahan fokus, tertutup dengan Escape, dan mengembalikan fokus ke halaman yang dibuka.
- Foto tanggal bisa digeser dan diperbesar lewat penggeser, tanpa perlu menyeret atau mencubit.
- Screen reader: tombol halaman menyebut nama bulan, jumlah foto, jumlah tanggal, dan "perlu dilihat" kalau ada masalah. Rentang baru dan acara yang dipindahkan diumumkan.
- Color independence: masalah ditandai dengan tulisan.
- Motion: tidak ada animasi.
- Zoom 200% dan lebar 320px tanpa gulir samping.

## Platform / harness constraints

- Chrome, Safari, dan Firefox versi terbaru. iPhone mulai lebar 320px.
- Satu file HTML tanpa pustaka, font, atau gambar dari luar.
- S5 menggambar 13 halaman sekaligus. Kelancarannya perlu dicek di ponsel dengan foto di semua bulan.
- Pemilih tanggal iPhone mengabaikan batas tanggal, jadi rentang tetap diperiksa saat dikirim.
- Tes otomatis memakai Chrome. Geser jari di iPhone perlu dicoba langsung oleh orang.

## Non-goals

- Membagikan pratinjau, mengunduh PDF, dan mencetak sendiri.
- Memeriksa ejaan.
- Harga, pembayaran, atau pesanan sungguhan.
- Stiker, bingkai, dan pilihan huruf.

## Approvals

Belum disetujui.
