# yoryer 27

Kalender digital personal 2027: tandai tanggal penting, lihat saran libur panjang yang ikut menghitung tanggal itu, lalu simpan sebagai file cetak atau langsung ke kalender di perangkat.

## Membuka halaman

Halaman ini berjalan di browser pada semua sistem. Jalankan server kecilnya untuk membukanya. Perlu Node.js:

```bash
npm install
```

```bash
npm start
```

Lalu buka http://127.0.0.1:4327/. Tanpa server, `index.html` juga bisa dibuka langsung di browser, tetapi tanpa login dan Share. Di macOS, server membuat acara bisa masuk ke Kalender tanpa file.

## Cara pakai

Semuanya ada di satu halaman dengan dua tampilan:

- **Tahun**, tampilan awal: klik tanggal untuk menambah acara, klik nama bulan untuk membuka bulannya. Ikon gambar di samping nama bulan menambah foto ke bulan itu. Arahkan kursor ke tanggal untuk melihat acaranya. Daftar tanggal di sampingnya dikelompokkan per bulan. Di ponsel, ketuk bulannya dulu.
- **Bulan**, dibuka lewat nama bulan: klik tanggal untuk menambah acara, dan klik tempat foto di sebelahnya (di ponsel di atasnya) untuk mengunggah foto. Klik judul bulan untuk pindah ke bulan lain. Ikon panah di sebelah kirinya dan tombol kembali di browser menuju tampilan tahun.

Hari libur, cuti bersama, dan libur panjang selalu tampil. Klik tanggalnya di tampilan bulan untuk membaca rentang libur dan hari cutinya.

Lembar yang terbuka juga menampilkan acara yang sudah ada di tanggal itu. Klik sebuah acara untuk mengubah atau menghapusnya. Tombol + menambah acara dengan tanggal yang dipilih di kalender kecil di dalam lembar itu.

Untuk acara beberapa hari, tekan sebuah tanggal dengan mouse, tarik ke tanggal lain, lalu lepas. Bisa ke belakang dan melewati bulan, dan `Esc` membatalkannya. Di ponsel, tahan sebuah tanggal sebentar, geser ke tanggal lain, lalu lepas. Kalender kecil di baris Tanggal pada lembar acara bekerja sama persis: klik untuk satu tanggal, tarik atau tahan lalu geser untuk beberapa tanggal. Untuk melewati bulan di sana, tahan tarikannya di atas panah bulan. `Shift` dengan klik atau tombol panah juga memilih sampai tanggal itu. Acaranya tetap satu: tampil sebagai satu pita di kalender, dan diubah atau dihapus sekaligus.

Baris Lainnya di lembar acara tertutup di awal. Isinya jam, lalu untuk acara satu tanggal pilihan Ulangi (mingguan atau bulanan sampai akhir 2027), lalu catatan paling banyak 500 karakter. Jam boleh kosong. Dipilih dengan roda jam dan menit per lima menit; menit lain bisa diketik. Untuk beberapa tanggal, jam berlaku di tanggal pertama. Acara di tanggal yang sama urut menurut jam. Di Google Calendar dan aplikasi kalender acaranya ada di jam itu, di zona waktu perangkat yang mengirimnya dan lamanya satu jam, atau sampai akhir tanggal terakhir. Bulan tanpa tanggal itu, misalnya 31, dilewati. Acara rutin tersimpan sebagai satu acara, jadi mengubah atau menghapusnya berlaku untuk semua tanggalnya. Tandanya di kalender lebih tenang, dan acara rutin tidak ikut menghitung saran libur panjang. Catatan bisa dibaca semua orang yang boleh melihat kalender, dan ikut ke Google Calendar dan aplikasi kalender.

Di layar mulai 1100px, kalender selalu muat satu layar dan daftar tanggal di sampingnya digulir di dalam kartunya sendiri. Nama bulan di daftar tetap terlihat sampai bulan berikutnya, juga di ponsel. Jumlah acaranya muncul saat bulan itu disorot, dan selalu terlihat di layar sentuh. Di ponsel halaman tetap digulir.

Tampilan terang atau gelap mengikuti pengaturan perangkat. File cetak selalu terang.

## Menyimpan

Tombol Export menampilkan dua bagian: Digital, berisi kalender di perangkat, lalu Fisik, berisi tiga format cetak. Pilihannya terbuka setelah login. Setelah selesai, muncul pop-up dengan tombol Mengerti dan tombol untuk membuka hasilnya. Foto yang terlalu kecil untuk ukuran cetaknya juga disebut di situ. Setiap format fisik menjadi satu PDF berisi 12 halaman, selalu urut Januari sampai Desember:

| Format | Ukuran jadi |
|---|---|
| Dinding | A3+ tegak, 32 × 48 cm |
| Meja | A5 mendatar, 21 × 15 cm |
| Meja kecil | A6 tegak, 10,5 × 14,8 cm |

Semua halaman 300 dpi dan tepat seukuran hasil jadinya. Tepinya kertas putih dengan ruang untuk spiral di atas, jadi tidak perlu bleed dan tidak ada bagian yang terpotong. Setiap halaman berisi foto, tanggal, dan daftar pendek yang menjelaskan tanggal yang ditandai. Bulan tanpa foto memakai seluruh halaman untuk tanggal. Urutan fotonya sama dengan di layar, tetapi potongannya mengikuti bentuk halaman, jadi bisa sedikit berbeda. Warnanya RGB. Tanyakan ke percetakan kalau mereka meminta CMYK, dan minta contoh cetak sebelum mencetak banyak.

## Login dan Share

Tombol Share meminta login dulu, lalu menampilkan dua pilihan. Export juga meminta login dulu, lalu menampilkan pilihannya. Login dari tombol akun langsung kembali ke kalender. Fitur lain tidak membutuhkan login. Tombol bulat di kanan atas membuka login, atau akun kalau sudah login, dan pilihan bahasa ada di keduanya. Setelah login tombolnya memakai inisial nama. Kalendernya sama untuk pemilik, teman, dan pemegang link: tanggal, libur panjang, daftar acara, dan foto.

- **Plan bareng**: undangan untuk satu email. Server mengirimnya ke alamat itu, dan pemilik juga bisa menyalin linknya. Link itu membuka halaman undangan, dan pilihan akun Google muncul sendiri kalau browsernya mengizinkan. Teman login dengan akun Google yang memakai email itu, melihat semua acara dan foto, lalu menambah, mengubah, dan menghapusnya tanpa persetujuan. Tampilannya sama dengan milik pemilik, termasuk Export dan Share. Keduanya bisa membaca siapa mengubah acara apa di Perubahan teman dan mengembalikan acara yang dihapus teman. Hanya pemilik yang bisa mengundang, mengeluarkan teman, dan mematikan link.
- **Bagikan kalender**: undangan yang sama, tetapi hanya untuk melihat. Isinya selalu mengikuti kalender terbaru. Tidak ada link yang terbuka tanpa login. Di halaman undangan pilihan bahasa ada di kepala halaman.
- **Minta akses edit**: halaman lihat sama dengan halaman pemilik, termasuk nama pembuat acara, Export, dan Share. Bedanya, tombol utamanya Minta akses edit, dan menambah acara atau foto juga membuka permintaan itu. Setelah diterima, tombol utamanya menjadi Edit kalender ini. Yang belum login diminta login dulu, lalu permintaannya sampai ke pemilik di Share, Plan bareng, untuk diterima atau ditolak.
- **Semua orang dan Orang**: dua tombol di atas daftar acara, muncul kalau kalender diisi lebih dari satu orang, dan tetap terlihat saat daftar digulir. Semua orang menampilkan semuanya. Lewat Orang, pilih Saya, satu teman, atau beberapa orang sekaligus, lalu kalender dan daftar hanya menampilkan acara mereka. Pemilik kalender juga bisa menekan Tambah orang di menu itu untuk mengundang teman. Pencarian, Export, dan cetak tetap berisi semuanya.

Saat pemilik atau teman sedang mengubah acara, inisialnya muncul di samping tombol akun orang lain yang membuka kalender yang sama. Inisial itu hilang 2 menit setelah perubahan terakhir, atau langsung saat halamannya ditutup.

Login memakai Google. Server memeriksa ke Google bahwa izinnya memang dibuat untuk halaman ini, lalu memberi cookie yang tidak bisa dibaca skrip. Semua hak diperiksa di server pada setiap permintaan, di `account.mjs`: halaman hanya menampilkan yang diizinkan server. Aturannya ada di [spesifikasinya](docs/leyline/specs/2026-12-25-share-login.md), dan `tests/rights.mjs` mencoba setiap larangan langsung ke server.

Kalender sendiri selalu disimpan di browser dulu, jadi tetap jalan tanpa login dan tanpa internet. Setelah login, perubahannya dikirim ke akun dan perubahan dari perangkat lain diambil. Kalendernya lalu milik akun: keluar atau menghapus akun mengosongkan salinan di browser itu, setelah semuanya tersimpan di akun. Selama kalender dibagikan dan halamannya terbuka, halaman menanyakan perubahan setiap 4 sampai 12 detik, dan berhenti setelah 10 menit tanpa sentuhan.

Kalau login gagal, sebabnya dihitung per hari di tabel `slips`, tanpa siapa orangnya: `select * from slips order by day desc`. `script` berarti skrip Google diblokir, `blocked` jendela Google diblokir, `google` Google menolak, `busy` Google tidak menjawab, `broken` server atau database bermasalah. Hitungannya dihapus setelah 90 hari.

## Pintasan keyboard

Pintasannya muncul di sebelah nama tindakan saat tombolnya disorot atau difokus. Tidak ada daftar terpisah.

| Tombol | Tindakan |
|---|---|
| `/` atau `Ctrl` `K` (`⌘` `K` di Mac) | Cari acara, hari libur, atau bulan |
| `T` | Tambah acara, di tanggal yang sedang disorot kalau ada |
| `E` | Export kalender |
| `S` | Share kalender |
| `A` | Akun dan lainnya |
| `H` | Ke hari ini, hanya selama tahun 2027 |
| `←` `→` | Di tampilan bulan: bulan sebelumnya atau berikutnya |
| `M` | Di tampilan bulan: daftar bulan |
| `R` | Muat ulang tanggal dan foto |
| `F` | Di tampilan bulan: tambah foto |
| `Esc` | Kembali ke tampilan tahun, atau menutup lembar yang terbuka |

Kalau sebuah tanggal dipilih dengan `Tab`, panah berpindah hari, `Shift` dan panah memilih beberapa tanggal, lalu `Enter` membuat acaranya. Kalau sebuah foto dipilih, panah menggeser foto itu.

## Kalender di perangkat

Pilih Google Calendar atau Kalender di perangkat di lembar Export. Caranya mengikuti sistem yang dipakai:

- **Google Calendar**: acara masuk langsung ke kalender baru bernama yoryer 27. Semua acara dikirim sekaligus dalam satu permintaan. Kalau diulang, halaman memeriksa dulu isi kalender itu, lalu hanya mengirim yang berbeda, jadi tidak ada yang dobel. Izin Google disimpan di memori sampai 50 menit atau sampai halaman ditutup. Pilihannya berdiri sendiri di bagian Digital, dan baru muncul setelah `GOOGLE_CLIENT_ID` di `index.html` diisi.
- **macOS, lewat `npm start`**: acara langsung masuk ke kalender bernama yoryer 27 di aplikasi Kalender, semuanya sekaligus. Server membuat aplikasi kecil dari `calendar.js` di `~/Library/Application Support/yoryer 27`, karena macOS hanya memberi izin kalender kepada aplikasi. Izinnya diminta saat pertama kali, dan sekali lagi setiap `calendar.js` berubah. Kalau aplikasi itu tidak bisa dibuat, server meminta Kalender menulis acaranya satu per satu, dan itu jauh lebih lama. Kalau diulang, acaranya diperbarui dan tidak dobel. Kalender dari nama produk yang lama ikut diganti namanya. Acara lain di kalender itu tidak disentuh. Acara yang pernah masuk lewat file `.ics` dikenali, jadi tidak ditulis lagi, tetapi perubahannya harus dihapus sendiri di Kalender. Kalau kalender itu berada di akun iCloud, isinya ikut muncul di iPhone.
- **iPhone, iPad, dan Mac di situs live**: aplikasi Kalender terbuka sendiri lewat alamat `webcal://` ke `/api/kalender.ics`, lalu Anda memilih Berlangganan. Tidak ada file yang diunduh. Setelah itu aplikasi membaca perubahannya sendiri, dengan jeda yang diatur aplikasinya. Halaman web tidak bisa menulis ke Kalender tanpa persetujuan itu.
- **Windows**: halaman berlangganan Outlook terbuka dengan alamat yang sama. Alamat Outlook itu tidak didokumentasikan Microsoft, jadi unduhan file tetap ada sebagai cadangan.
- **Android dan Linux**: hanya Google Calendar yang ditampilkan, karena aplikasi kalendernya menampilkan akun Google itu.

Alamat langganan berbeda untuk setiap orang dan kalender, terbuka tanpa login, dan berhenti saat orang itu tidak boleh lagi melihat kalendernya. Acaranya selalu dari server. Hari libur dan saran libur panjang dihitung halaman, lalu dikirim lagi setiap berubah.

Jendela Google langsung memakai akun yang sedang login, tanpa pilihan akun. Izinnya diminta saat pertama kali, lalu jendelanya menutup sendiri.

Google Calendar sudah aktif lewat proyek Google Cloud bernama yoryer 27, dengan status Testing. Client ID-nya cukup satu untuk semua pengguna. Hanya akun di daftar Test users yang bisa memakainya sampai aplikasinya diterbitkan. Untuk memakai proyek sendiri:

1. Di [Google Cloud Console](https://console.cloud.google.com/), buat proyek dan aktifkan Google Calendar API.
2. Di Google Auth Platform, isi halaman Branding. Di Data Access, tambahkan scope `https://www.googleapis.com/auth/calendar.app.created`. Scope ini hanya membuka kalender yang dibuat halaman ini. Google menggolongkannya sebagai tidak sensitif.
3. Selama statusnya Testing, tambahkan akun Google yang akan mencoba di Audience, bagian Test users. Paling banyak 100 akun.
4. Di Clients, pilih Create client, lalu Web application. Isi Authorized JavaScript origins dengan `http://localhost`, `http://localhost:4327`, dan `http://127.0.0.1:4327`. Tambahkan alamat aslinya kalau halaman sudah online.
5. Tempelkan client ID ke `GOOGLE_CLIENT_ID` di `index.html`. Nilainya bukan rahasia. Client secret tidak dipakai, jadi jangan dimasukkan.

Sebelum dibuka untuk umum, terbitkan aplikasinya di Audience dan periksa status verifikasinya. Halaman harus dibuka lewat server web, bukan sebagai file.

Arah visual, token, dan komponen ada di [DESIGN.md](DESIGN.md).

## Isi

- Kalender bulanan dengan tanggal pengguna, hari libur, cuti bersama, dan saran libur panjang.
- Sampai 4 foto di setiap bulan yang selalu disusun otomatis. Bulan tanpa foto menampilkan tempat foto yang bisa diklik. Tombol titik tiga di setiap foto berisi Tambah foto, Jadikan foto pertama, dan Hapus foto. Hapus foto perlu ditahan 2 detik, sama seperti Hapus acara, dan tidak bisa dibatalkan. Foto bisa digeser langsung di kalender (di ponsel, ketuk dulu) atau dengan tombol panah. Saat foto pertama ditambahkan, foto itu bergerak sedikit dan menampilkan petunjuknya. Petunjuk ini hanya muncul sekali. Di tampilan tahun, semua foto sebuah bulan tampil kecil di samping namanya.
- Hari libur nasional dan cuti bersama 2027, dengan angka tebal. Tanggal pengguna berupa lingkaran penuh, dan libur panjang berlatar abu-abu.
- Laporkan bug di bagian Lainnya mengirim tulisan bebas ke email pembuat lewat Resend, paling banyak 5 per akun, 10 tanpa login, dan 20 semuanya dalam sehari.
- Teks awalnya berbahasa Indonesia. Pilihan bahasa di tombol akun, bagian Lainnya, mengubah semuanya ke bahasa Inggris, juga file cetak dan acara di kalender. Di bawahnya ada pilihan Tampilan: ikuti perangkat, terang, atau gelap.
- Google Analytics menghitung kunjungan dan fitur yang dipakai, hanya di situs live. Isi kalender, nama, email, dan alamat undangan tidak pernah dikirim. Di Eropa tanpa cookie, dan dengan Global Privacy Control tidak ada yang dikirim.

Tanpa login, tanggal dan foto hanya disimpan di browser pengguna. Setelah login, keduanya juga disimpan di akun, dengan foto diperkecil sampai 2000 piksel. `server.mjs` hanya bisa dibuka dari komputer itu sendiri, dan hanya halaman ini yang boleh memintanya menulis ke Kalender. Kalau pengguna memilih Google Calendar, nama dan tanggal acaranya dikirim ke Google, tanpa foto. Penjelasan untuk pengguna ada di `privasi.html`.

Kalau `index.html` dibuka langsung sebagai file, Chrome kadang tidak menyimpan pilihan setelah halaman dimuat ulang. Lewat server web, misalnya saat sudah online, masalah ini tidak muncul dalam pengujian.

## Cara saran libur panjang dihitung

- Hari bebas adalah Sabtu, Minggu, hari libur nasional, dan cuti bersama.
- Saran minimal 3 hari berturut-turut dan meminta paling banyak 1 hari cuti (`MAX_LEAVE`).
- Saran dari hari libur dihitung lebih dulu: 1 untuk setiap hari libur, dikurangi 2 untuk setiap hari cuti. Gabungan dengan nilai tertinggi yang dipakai, dan tidak ada yang bersambung.
- Acara tidak pernah menghapus atau memendekkan saran itu. Acara di dalam libur panjang yang sudah disarankan tidak mengubah apa pun.
- Acara di luarnya mendapat libur sendiri atau memperpanjang libur di sebelahnya, asalkan cutinya tetap paling banyak 1 hari. Yang dipilih adalah yang paling sedikit cutinya, lalu yang paling panjang, lalu yang paling awal.
- Acara yang butuh lebih dari 1 hari cuti untuk menyambung ke hari libur, misalnya di hari Rabu biasa, tidak mendapat saran.
- Tanggal acara sendiri bukan hari bebas. Kalau jatuh di hari kerja, hari itu ikut dihitung sebagai cuti.

## Mengubah isi

Halamannya ada di `index.html`. `server.mjs` menyajikannya di komputer ini, dan `calendar.js` menulis ke Kalender Mac. `account.mjs` berisi login, kalender di akun, dan semua hak. `db.mjs` menghubungkannya ke Postgres: Neon di situs online, atau PGlite di folder `.data` di komputer ini. `mail.mjs` menulis email undangan dan mengirimnya lewat Resend. `api/index.mjs` menjalankannya di Vercel. Data berada di bagian `<script>`:

| Data | Isi |
|---|---|
| `HOLIDAYS`, `LEAVE` | Hari libur dan cuti bersama |
| `FORMATS` | Ukuran dan tata letak file cetak, dalam milimeter |
| `GOOGLE_CLIENT_ID` | Kunci untuk mengaktifkan Google Calendar |
| `GA`, `LIVE` | ID pengukuran Google Analytics dan satu-satunya alamat yang mengirimnya |

## Sumber hari libur

SKB 3 Menteri tentang Hari Libur Nasional dan Cuti Bersama 2027, 15 September 2026 ([PDF resmi](https://jdih.kemnaker.go.id/asset/data_puu/2026skb003.pdf)). Tanggal Idul Fitri dan Idul Adha ditetapkan lewat Keputusan Menteri Agama, jadi tanggalnya masih bisa berubah.

## Menjalankan tes

Perlu Node.js dan Google Chrome. Tes membuka halaman lewat server lokal sementara.

```bash
npm install
```

```bash
npm test
```

Untuk menjalankan satu bagian saja, misalnya `node tests/dates.mjs`:

| File | Yang diperiksa |
|---|---|
| `dates.mjs` | Menandai tanggal, pesan error, aksesibilitas, ukuran layar, data simpanan versi lama |
| `breaks.mjs` | Saran libur panjang dihitung ulang dengan cara terpisah, dan isi file `.ics` |
| `photos.mjs` | Unggah, susunan otomatis, foto kecil di tampilan tahun, urutan, posisi, dan hapus foto |
| `print.mjs` | PDF ketiga format: ukuran, 300 dpi, tepi putih, urutan halaman dan foto, daftar tanggal, pesan gagal, dan pop-up setelah selesai. Alur tempel ke kalender dengan tiruan Google, tanpa jaringan |
| `drag.mjs` | Geser foto langsung di kalender dengan mouse dan sentuhan, dan petunjuk yang hanya muncul sekali |
| `holidays.mjs` | Tanggal libur sesuai SKB, nama panjang muat di layar |
| `sundays.mjs` | Warna dan tanda setiap tanggal |
| `layout.mjs` | Kalender muat satu layar, pindah antara tahun dan bulan, lembar acara, tampilan ponsel, nama bulan yang tetap terlihat, jumlah acara per bulan, paling banyak empat ukuran huruf, fokus keyboard, lebar 320 sampai 1600px, penyimpanan diblokir |
| `dark.mjs` | Mode gelap di setiap tampilan, kontras kaca di atas foto, dan file cetak yang tetap terang |
| `calendar.mjs` | Perilaku seperti Kalender di iPhone: kotak saat hover, libur panjang yang terjadi kalau acara ditambah, memilih tanggal, tombol Hari ini, geser untuk pindah bulan |
| `range.mjs` | Acara beberapa tanggal: ditarik dengan mouse, dipilih dengan keyboard, diubah di lembarnya, dan keluar utuh ke file kalender, cetakan, dan server |
| `fingers.mjs` | Beberapa tanggal dengan jari: ditahan lalu digeser, di kalender dan di lembar acara, dan geser cepat yang tetap menggulir atau pindah bulan |
| `routine.mjs` | Catatan dan acara rutin di baris Lainnya, kalender kecil di baris Tanggal, dan semuanya di daftar, pencarian, file kalender, dan akun |
| `jam.mjs` | Jam acara: roda jam dengan mouse, jari, dan keyboard, menghapusnya, urutan di satu tanggal, lebar 320px, teman yang mengubahnya, dan jam yang benar di file kalender |
| `move.mjs` | Transisi antara tahun dan bulan: hanya kartu, nama bulan, dan tombol Tambah acara yang bergerak, dari tempatnya di tampilan sebelumnya, dan mati saat Kurangi Gerakan aktif |
| `languages.mjs` | Tampilan Inggris dan Indonesia: tidak ada teks yang tertinggal di setiap layar, file cetak, dan file kalender |
| `first.mjs` | Kunjungan pertama: panduan tiga langkah, satu per satu, melewati langkah, dan hilangnya setelah selesai atau ditutup |
| `depth.mjs` | Kontras teks diukur dari piksel asli, dengan cahaya dan bayangan menyala, gelap dan terang; tombol yang ditekan masuk ke dalam |
| `toast.mjs` | Pesan status setiap tindakan, acara di lembar tanggal, dan letak pesan dan tombol Tambah acara di berbagai lebar layar |
| `hold.mjs` | Hapus acara dengan menahan tombol 2 detik: mouse, keyboard, pembaca layar, serta isian yang rata dan lembar yang turun, juga dengan gerak dikurangi |
| `refresh.mjs` | Klik logo: kilau, skeleton, data dibaca ulang, dan tidak ada yang hilang |
| `share.mjs` | Login yang dibatalkan dan ditolak, undangan lihat yang mengikuti kalender, undangan yang dimatikan, export setelah login, akun, dua perangkat dan dua orang di satu browser, foto dan acara yang hilang dari browser lalu kembali dari akun, dua bahasa, dan lebar 320 sampai 700px |
| `guest.mjs` | Kalender yang sama untuk pemilik, teman yang mengedit, dan teman yang hanya melihat, foto di ketiganya, kalender sendiri, undangan lihat dan edit untuk satu akun Google, minta akses edit, bahasa di kepala halaman, dan lebar 320 sampai 900px |
| `search.mjs` | Pencarian: pintasan, hasil menurut nama, teman, bulan, dan tanggal, pilihan dengan keyboard, tanpa hasil, dan lebar 320 sampai 960px |
| `login.mjs` | Login yang gagal: sebabnya disebut, gangguan sesaat dicoba sekali lagi, skrip Google yang diblokir dimuat ulang, dan setiap sebab hanya dihitung |
| `track.mjs` | Google Analytics: tidak ada yang dikirim di luar situs live atau dengan Global Privacy Control, dan yang dikirim tidak memuat isi kalender, nama, email, atau link undangan |
| `together.mjs` | Plan bareng: undangan untuk satu email, perubahan dari dua sisi, catatan perubahan, siapa yang sedang mengubah, mengeluarkan dan meninggalkan, dua bahasa, dan lebar 320 sampai 700px |
| `why.mjs` | Akibat dari Hapus akun, Keluarkan, Matikan link, dan tombol sejenis: muncul saat disorot, saat fokus keyboard, dan saat disentuh |
| `makers.mjs` | Menampilkan acara dari orang tertentu, dan tombolnya yang tetap di atas saat digulir: pemilik, teman, beberapa sekaligus, di tahun dan bulan, 320 sampai 1280px. Juga halaman lihat yang tidak bisa mengubah apa pun sebelum pemiliknya menerima permintaan |
| `header.mjs` | Kepala halaman untuk pemilik, teman, dan halaman lihat: pencarian di tengah tepat di bawah lembarnya, Export dan Share selebar panel, 320 sampai 1728px |
| `keys.mjs` | Pintasan keyboard: panah antarbulan, huruf untuk tindakan utama, dan kotak hover yang menyebut tombolnya |
| `server.mjs` | Server lokal: siapa yang boleh menulis, alur ke aplikasi kalender dengan tiruan, dan pembuatan aplikasi kecilnya |
| `rights.mjs` | Server akun tanpa halaman: setiap hal yang tidak boleh dilakukan pemegang link, teman, akun lain, dan situs lain, juga data yang tidak boleh terlihat |
| `flows.mjs` | Alur yang saling bertemu: dua tab, tombol Kembali saat jendela terbuka, lembar Export yang ditutup saat masih bekerja, ganti pengguna, dan data tersimpan yang rusak |
| `phone.mjs` | Semua alur dengan sentuhan: menambah, mengubah, menghapus, foto, cari, lembar yang ditarik turun, geser bulan, keyboard layar yang membuka dan menutup, jarak antarangka kalender, ponsel mendatar, dan ponsel 320px |

Tangkapan layar tersimpan di `test-output/`, yang tidak ikut ke Git.

## Situs online

Vercel menayangkan branch `main`. `vercel.json` membuat yang tayang hanya `index.html`, `privasi.html`, ikonnya, `og.jpg` (gambar yang muncul saat link dibagikan), dan server akun di `/api` (ikonnya `icon.svg`, `favicon.ico`, `apple-touch-icon.png`, yaitu angka 27 dari logo): tanpa itu Vercel mengira `server.mjs`, server lokal untuk Mac, adalah server situsnya, lalu semua alamat menjawab error 500. Databasenya Neon, lewat Storage di Vercel, yang mengisi `DATABASE_URL`. Tabelnya dibuat sendiri saat pertama dipakai. Email undangan memakai Resend dan butuh `RESEND_API_KEY` serta domain pengirim `yoryer27.abdulhadiy.com` yang sudah diverifikasi di sana. Tanpa kunci itu, juga di komputer ini, halaman hanya memberi link untuk dikirim sendiri. Batasnya per hari: 20 undangan dari satu orang, 3 ke satu alamat, dan 90 untuk semuanya. Alamat situsnya juga harus terdaftar di Authorized JavaScript origins, supaya login dan Google Calendar berjalan di sana.

## Yang belum ada

- Login dengan email.
- Tombol Laporkan, dan pemeriksaan hukum untuk kebijakan privasi.
- Percobaan cetak di percetakan sungguhan.
- Foto di kalender digital, karena acaranya hanya memuat tanggal dan teks.
- Percobaan impor file `.ics` di Google Calendar, Apple Calendar, dan Outlook.
- Pilihan hari kerja selain Senin sampai Jumat.
- Tes otomatis di Safari dan Firefox, dan percobaan tampilan ini di HP fisik.
