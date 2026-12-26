# Your Year, rombak UI: spesifikasi UX

> Sudah tidak berlaku sejak 24 Desember 2026: produknya sekarang kalender digital dua langkah tanpa motif, cetak, dan pemesanan. Lihat README.md di akar repo.

Date: 2026-12-24
Product spec: docs/leyline/specs/2026-12-24-moment-ui-design.md
Surfaces: multi-screen-ui

## Arah

Alur, keadaan layar, dan teks di dokumen ini berlaku. Gaya visualnya diganti pada 24 Desember 2026 setelah pemilik produk menilai dinding bercat mirip game. Arah, warna, token, dan alasan yang berlaku ada di [DESIGN.md](../../../DESIGN.md).

## Masalah UI sekarang

| Masalah | Perubahan |
|---|---|
| Kalender kecil di tengah panggung abu-abu | Kalender memakai tinggi yang tersedia. |
| Di ponsel, alat ada di bawah kalender, jadi hasilnya hilang dari layar saat diedit | Kalender tetap di atas, laci alat di bawahnya |
| Motif, foto, dan hari libur bertumpuk dalam satu kolom panjang | Tiga tab, satu alat terbuka |
| Klik tanggal memindahkan pengguna ke formulir di atas | Catatan terbuka tepat di tanggal itu |
| Tab langkah yang aktif berubah jadi garis abu tipis saat disentuh kursor | Status aktif menang atas hover |

## Pembanding di Mobbin

| Contoh | Yang diambil | Yang tidak diambil |
|---|---|---|
| Kalstore, [kategori](https://mobbin.com/sites/sections/b1263abf-18f8-47f2-b178-daa5c3bd357f) dan [halaman barang](https://mobbin.com/sites/sections/0ac05517-9aa4-4f82-8e96-f2cce86a6f12) | Kalender besar di atas warna penuh, pilihan bahasa cetak | Gaya hitam putih, lencana diskon |
| Polarsteps, [edit buku](https://mobbin.com/screens/6f2abb91-aba2-4fd1-bfdd-d354f85e6b3f) dan [pesan buku](https://mobbin.com/flows/391ad381-4a95-448d-bc63-d4f91066abc7) | Mengedit di halaman jadi, tombol tetap di bawah, ringkasan dengan jumlah | Kode promo |
| Google Photos, [semua halaman buku](https://mobbin.com/screens/130a2606-def5-409d-ba84-58fdf04e567f) | Semua halaman terlihat sekaligus, ketuk untuk mengubah | Menata ulang urutan, karena urutan bulan tetap |
| Givingli, [ubah kartu](https://mobbin.com/screens/b33e0752-c151-4eb6-8a09-12488bb08e42) dan [susunan foto](https://mobbin.com/screens/0584f3fb-dabe-41c0-93bd-5407bad7d3ac) | Barang di atas permukaan berwarna, satu alat terbuka, gambar susunan | Stiker, kuas, palet bebas |

Hanya Kalstore yang menjual kalender cetak. Layanan custom-nya untuk merek dengan pesanan banyak, bukan perorangan. Tiga lainnya dipakai untuk strukturnya.

## Surfaces enumerated

- S1 Tanggal: menandai tanggal di kalender setahun.
- S2 Catatan tanggal: dialog kecil di samping tanggal, lembar bawah di ponsel.
- S3 Desain: kalender dengan alat Foto, Motif, dan Hari libur.
- S4 Perbesar: dialog satu halaman kalender ukuran besar.
- S5 Pesan: pilih barang dan jumlah, isi alamat, lihat nota.
- S6 Selesai: kalender yang dipesan dan notanya.

## User flows

### Flow 1: menandai tanggal
1. Masuk di S1. Komputer menampilkan 12 bulan, ponsel satu bulan dengan tombol bulan sebelum dan sesudah.
2. Klik tanggal. S2 terbuka di sampingnya, fokus di Nama acara.
3. Pilih Tandai tanggal. Tanggal dilingkari dan masuk daftar.
4. Keluar ke S3 lewat Pilih desain. Menandai tanggal tidak wajib.

Tanggal yang sudah ditandai membuka S2 berisi acara yang ada, tombol Hapus, dan isian untuk acara lain. Ketik tanggalnya membuka S2 dengan kolom tanggal.

Failure path: nama kosong atau tanggal di luar 2027 memunculkan pesan di bawah kolomnya, isian tetap ada, dan fokus ke kolom itu. Escape atau Batal menutup S2 dan mengembalikan fokus.

### Flow 2: menambah foto
1. Masuk di S3, tab Foto terbuka, kalender di bulan terakhir dilihat.
2. Pilih bulan lewat 12 halaman mini (di ponsel lewat tombol kiri dan kanan).
3. Tambah foto, pilih sampai 4 file. Foto langsung tampil di kalender.
4. Pilih susunan. Geser foto di kalender, atau pakai penggeser di laci.
5. Keluar ke S5 lewat Lanjut pesan.

Failure path: file yang tidak terbaca atau terlalu besar disebut namanya, file lain tetap masuk. Foto yang kurang tajam diberi peringatan tetapi tetap boleh dipakai. Foto terhapus bisa dikembalikan. Kalau penyimpanan browser penuh, foto tetap tampil dan pengguna diberi tahu bahwa foto akan hilang setelah halaman ditutup.

### Flow 3: memesan
1. Masuk di S5. Kalender dinding tergantung, kalender meja berdiri.
2. Atur jumlah. Nol berarti tidak dipesan. Nota langsung berubah.
3. Isi penerima, alamat, pengiriman, dan pembayaran.
4. Buat pesanan, keluar di S6.

Failure path: pesanan tanpa barang atau dengan kolom salah tidak dikirim. Jumlah kesalahan tampil di atas formulir, tiap kolom punya pesannya, dan fokus ke yang pertama.

## State matrix

| Surface | Empty | Loading | Error | Success | Permission-denied | Offline |
|---|---|---|---|---|---|---|
| S1 Tanggal | Ajakan menandai tanggal dan tombol Isi contoh | N/A - data ada di halaman | Tanggal tidak bisa disimpan: pesan tetap di atas daftar | Tanggal dilingkari dan masuk daftar | Penyimpanan diblokir: tetap bisa dipakai, muncul pesan bahwa isian hilang setelah halaman ditutup | N/A - tidak memakai internet |
| S2 Catatan tanggal | Kolom nama kosong dengan batas 28 karakter | N/A - data ada di halaman | Pesan di bawah kolom, isian tetap ada | Dialog tertutup, tanggal terpilih diumumkan | N/A - tidak meminta izin | N/A - tidak memakai internet |
| S3 Desain | Bulan tanpa foto menampilkan motif, tab Foto menampilkan Tambah foto | Tombol bertuliskan Memuat foto dan nonaktif | Nama file dan cara memperbaikinya, di atas foto | Foto tampil di kalender dan halaman mini | Penyimpanan diblokir: foto tampil, muncul pesan bahwa foto tidak tersimpan | N/A - foto diproses di browser |
| S4 Perbesar | N/A - selalu ada halaman kalender | N/A - memakai gambar yang sudah dimuat | N/A - tidak ada masukan | Halaman tampil besar, bisa digulir | N/A - tidak meminta izin | N/A - tidak memakai internet |
| S5 Pesan | Jumlah 0 dan nota: Belum ada kalender yang dipilih | N/A - pesanan prototipe tidak dikirim | Daftar kesalahan di atas formulir dan pesan per kolom | Pindah ke S6 | N/A - tidak meminta izin | N/A - tidak ada yang dikirim |
| S6 Selesai | Dibuka tanpa pesanan: kembali ke S5 | N/A - data ada di halaman | N/A - tidak ada masukan | Nota dan kalender yang dipesan | N/A - tidak meminta izin | N/A - tidak memakai internet |

## Information architecture

```
Your Year
├── 1. Tanggal ── Catatan tanggal
├── 2. Desain ─── Foto | Motif | Hari libur, Perbesar
└── 3. Pesan ──── Selesai
```

Langkah bisa dibuka dalam urutan apa pun dari atas. Tombol lanjut selalu di bilah bawah, kecuali Buat pesanan yang berada di nota. Di ponsel, tombol bawah S5 berisi Isi alamat, lalu Buat pesanan setelah formulir terlihat.

Tata letak: satu kolom di bawah 760px, dua kolom 760 sampai 1099px (kalender dan alat), tiga kolom mulai 1100px. Layar ponsel yang pendek menggulir. Kalender mengecil sampai tinggi 220px sebelum itu terjadi.

## Cross-screen state handling

- Tanggal, motif, susunan, jumlah, bulan, dan format terakhir: localStorage. Foto: IndexedDB.
- Kontak dan alamat: sessionStorage, hilang saat tab ditutup.
- Tab alat selalu mulai dari Foto. Desain kalender lain mengembalikan motif, jumlah, dan pilihan pesanan ke awal. Tanggal dan foto tetap ada, karena foto yang terhapus tidak bisa diambil lagi.

## Route / URL conventions

Tetap `#dates`, `#design`, `#order`, `#done`. Tombol kembali browser berpindah langkah. Dialog tidak mengubah alamat.

## Voice and tone

Memakai Anda, kata sehari-hari, tanpa tanda seru.

- Error: "Nama acara masih kosong. Isi nama acara, misalnya Ulang Tahun Ibu."
- Success: "12 Januari ditandai: Ulang Tahun Ibu."
- Empty state: "Belum ada tanggal yang ditandai. Klik satu tanggal di kalender, atau isi dengan contoh."

### Teks yang berubah

| Tempat | Sekarang | Baru (ID) | Baru (EN) | Alasan |
|---|---|---|---|---|
| Langkah 3 | Pesanan | Pesan | Order | Sama-sama tindakan |
| Tombol S2 | Tambah tanggal | Tandai tanggal | Mark date | Sesuai lingkaran di kalender |
| Contoh | Muat contoh tanggal | Isi contoh | Fill in examples | "Muat" terdengar teknis |
| Tombol S3 | Lanjut ke pesanan | Lanjut pesan | Continue to order | Muat di ponsel |
| Judul S5 | Pilih kalender dan alamat kirim | Mau pesan yang mana? | Which one would you like? | Satu pertanyaan per layar |
| Alamat | Alamat pengiriman | Dikirim ke mana? | Where should we send it? | Sama nadanya dengan judul |
| Ringkasan | Ringkasan pesanan | Nota pesanan | Order receipt | Benda yang dikenal |
| Selesai | Pesanan Anda selesai. | Kalender Anda sudah dipesan. | Your calendar is ordered. | Pernyataan prototipe tetap tepat di bawahnya |

Teks Inggris bisa lebih panjang, jadi lebar tombol mengikuti isi. "Nota" tidak diterjemahkan jadi "invoice", karena tidak ada tagihan.

## Sistem desain

Audit: 57 warna ditulis langsung di luar token, 36 aturan ukuran huruf dengan 20 nilai berbeda, dan 155 aturan jarak dengan 81 nilai berbeda. Sebagian memang milik gambar kalender. Versi baru memakai token untuk semua bagian antarmuka.

Nilai token ada di [DESIGN.md](../../../DESIGN.md).

| Komponen | Varian | Keadaan |
|---|---|---|
| Tombol | utama, kedua, teks | biasa, hover, ditekan, fokus, nonaktif, memuat |
| Kolom isian | teks, tanggal, area teks | biasa, hover, fokus, salah |
| Tab | langkah, alat | biasa, hover, aktif, fokus |
| Pilihan format | dinding, meja | biasa, hover, terpilih, fokus |
| Tanggal | biasa, merah, ditandai | biasa, hover, ditekan, fokus |
| Foto | terisi, tambah | biasa, hover, terpilih, fokus, memuat |
| Jumlah | 0 sampai 20 | biasa, batas bawah, batas atas, fokus |
| Panel | kalender, nota | N/A - bukan kontrol |

## Accessibility targets

- WCAG level: 2.1 AA, dengan target sentuh 44px. Tanggal di kalender setahun pada komputer minimal 24px, dan setiap tanggal juga bisa diketik.
- Kontras terhitung: teks 16,95:1, teks pendukung 6,33:1 di putih dan 5,69:1 di panel, merah 6,66:1, garis kontrol 3,84:1 di putih dan 3,45:1 di panel.
- Fokus: garis hitam 3px.
- Keyboard flow: langkah, bahasa, isi, tombol bawah. Kalender setahun satu perhentian Tab dengan tombol panah. Tab alat memakai panah kiri dan kanan. Dialog menahan fokus dan tertutup dengan Escape.
- Screen reader: pindah langkah membacakan judul. Tanggal ditandai, foto masuk atau terhapus, dan total baru diumumkan.
- Motion: tidak ada animasi, jadi pengaturan reduced motion tidak mengubah apa pun.
- Color independence: hari libur bergaris bawah, tanggal pribadi dilingkari, pilihan aktif lebih tebal.
- Zoom 200% dan lebar 320px tanpa gulir samping. Saat tinggi layar kurang, bilah bawah ikut menggulir.

## Platform / harness constraints

- Chrome, Safari, dan Firefox versi terbaru. iPhone mulai lebar 320px.
- Satu file HTML tanpa pustaka, font, atau gambar dari luar.
- Perbaikan kolom tanggal dan pemilih tanggal di iPhone tetap dipertahankan.
- Tes otomatis memakai Chrome. Geser jari di iPhone perlu dicoba langsung oleh orang.

## Non-goals

- Pembayaran, akun, unggahan, dan pelacakan pesanan sungguhan.
- Barang, motif, atau harga baru.
- Mode gelap: kalender cetak dinilai di atas latar terang.
- Logo. Your Year tetap ditulis sebagai teks.
- Perubahan isi halaman kalender yang dicetak.

## Approvals

UX spec approved - round 1 - 2026-12-24
