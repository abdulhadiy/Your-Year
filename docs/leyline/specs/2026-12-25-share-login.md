# Share dan login: spesifikasi alur

Date: 2026-12-25
Status: disetujui 2026-12-25. Sejak 2026-12-26 memakai server (`account.mjs`) dan login Google sungguhan
Surfaces: multi-screen-ui

Satu dokumen untuk produk dan UX. Gaya visual mengikuti [DESIGN.md](../../../DESIGN.md).

## Keputusan

| Keputusan | Status |
|---|---|
| Semua fitur bisa dicoba tanpa akun | Diputuskan pemilik produk |
| Export meminta login setelah formatnya dipilih, lalu langsung berjalan | Diputuskan pemilik produk setelah mencoba prototipe. Mengganti keputusan awal bahwa Export bebas |
| Akun dan bahasa dibuka dari tombol bulat di ujung kanan | Diputuskan pemilik produk setelah mencoba prototipe |
| Login muncul begitu Share dibuka, sebelum pilihannya | Diputuskan pemilik produk setelah mencoba prototipe |
| Semua acara terlihat oleh teman dan pemegang link, dan link lihat selalu mengikuti kalender | Diputuskan pemilik produk setelah mencoba prototipe. Mengganti salinan dengan acara yang dicentang |
| Ajak isi tanggal dan titipan dihapus | Diputuskan pemilik produk setelah mencoba prototipe. Teman menambah tanggal lewat Edit bareng |
| Teman yang sedang mengubah terlihat di kepala halaman | Diputuskan pemilik produk setelah mencoba prototipe |
| Teman melihat halaman yang sama dengan pemilik, dan foto ikut di semua mode | Diputuskan pemilik produk setelah mencoba prototipe. Mengganti keputusan awal bahwa foto tidak ikut |
| Pemegang link login dulu sebelum membuat kalender, dan bisa meminta akses edit | Diputuskan pemilik produk setelah mencoba prototipe |
| Undangan lihat dan edit punya langkah yang sama, dan link di emailnya langsung login | Diputuskan pemilik produk setelah mencoba prototipe |
| Edit bareng menyusul di tahap 2 | Disetujui, 25 Desember 2026. Prototipenya dibuat di hari yang sama |

## Yang berbeda di prototipe

| Bagian | Di prototipe |
|---|---|
| Akun dan link | Disimpan di browser ini, jadi link hanya terbuka di browser yang sama. Hak akses hanya diperiksa di halaman, bukan di server |
| Login | Kode tertulis di layar. Google langsung memakai akun contoh |
| Link aktif di S2 | Keadaannya tertulis di baris pilihannya. Salin, Buka, dan Matikan ada di dalamnya, supaya lembar pertama tetap pendek |
| Lembar berbagi bawaan ponsel | Belum dipakai, karena link ini tidak akan terbuka di ponsel orang lain |
| Foto di link | Dibaca dari penyimpanan browser yang sama. Tidak ada foto yang diunggah |
| Link undangan | Bisa dipakai berkali-kali. Dengan server, link login hanya berlaku sekali |
| Login dari halaman link | Hanya berlaku di tab itu, juga untuk kalender sendiri yang dibuat dari halaman link mati. Kalender yang sudah ada di browser tidak berubah |
| Belum dibuat | Keadaan memuat, offline, dan sesi habis, tautan Laporkan, kebijakan privasi |

## Tujuan

- Orang baru langsung memakai kalender, tanpa layar sambutan yang menghalangi dan tanpa daftar. Panduan tiga langkah ada di samping kalender dan bisa ditutup.
- Mengumpulkan tanggal penting terasa seperti kegiatan bersama, bukan mengisi formulir sendirian.
- Pemilik selalu tahu apa yang terlihat orang lain, dan bisa menghentikannya. Yang terlihat selalu semua acara, jadi tidak ada yang perlu diingat.

## Ruang lingkup

| Tahap | Isi |
|---|---|
| 1 | Login, acara tersimpan di akun, link lihat saja, hapus akun |
| 2 | Edit bareng dengan teman yang login. Aturannya ada di bagian akhir |

Tidak termasuk: komentar, obrolan, kalender publik yang bisa dicari, kontak dari ponsel, dan pengingat.

## Kapan login diminta

| Tindakan | Login |
|---|---|
| Menambah, mengubah, menghapus acara dan foto | Tidak |
| Membuka lembar Export dan melihat formatnya | Tidak |
| Export ke file atau kalender perangkat | Ya |
| Google Calendar di Export | Ya, ditambah izin Google Calendar yang terpisah |
| Membuka link untuk siapa saja | Tidak |
| Membuka link undangan dari email | Tidak, link itu sendiri adalah login |
| Minta akses edit di halaman lihat | Ya, kalau belum login |
| Membuka Share | Ya |
| Membuka kalender sendiri di perangkat lain | Ya |

## Permukaan

- **S1 Tombol Share.** Di kanan Export, bentuk kaca yang sama. Pintasan `S`. Angka kecil muncul kalau ada perubahan teman yang belum dibaca atau permintaan akses.
- **S2 Lembar Share.** Dua pilihan: Edit bareng dan Bagikan kalender.
- **S3 Lembar login.** Google atau kode lewat email.
- **S4 Sebelum link dibuat.** Kalimat yang menyebut semua acara dan foto terlihat, juga yang ditambahkan nanti.
- **S5 Perubahan teman.** Siapa, tindakannya, dan acaranya, dikelompokkan per hari.
- **S6 Halaman lihat saja.** Dibuka penerima dari link.
- **S7 Sedang mengubah.** Nama orang yang sedang mengubah kalender, dibuka dari inisialnya.
- **S8 Akun dan bahasa.** Nama yang dilihat teman, email, bahasa, keluar, hapus akun. Sebelum login isinya tombol Login dan bahasa.

Di ponsel, tombol Share dan Export berupa ikon kalau kepala halaman tidak muat. Namanya tetap dibacakan pembaca layar.

## Alur

### 1. Pertama kali datang
1. Kalender 2027 langsung terbuka dalam keadaan kosong, seperti sekarang.
2. Orang menambah acara pertama dari tanggal atau tombol Tambah acara.
3. Setelah tiga acara, dan setelah panduan awal selesai atau ditutup, muncul satu baris di bawah daftar: "Ada tanggal yang terlewat? Ajak teman mengisi." Baris ini punya tombol tutup dan tidak muncul lagi setelah ditutup.
4. Export menampilkan formatnya. Kalau belum login, memilih format membuka S3, lalu export itu langsung berjalan.


Gagal: kalau browser tidak bisa menyimpan, pesan yang sudah ada tetap tampil dan ditambah tautan yang sama.

### 2. Login dari Share
1. Tekan Share. Baris ajakan di bawah daftar dan tombol S juga sampai ke sini.
2. Kalau belum login, S3 yang terbuka, dengan alasan: "Login dulu untuk membagikan kalender atau mengajak teman mengisinya."
3. Lanjutkan dengan Google, atau tulis email dan masukkan kode 6 angka.
4. Login pertama menanyakan "Nama yang dilihat teman", paling panjang 28 karakter.
5. Layar menyebut yang disimpan: "Nama dan tanggal acara disimpan di akun Anda. Foto ikut terlihat kalau kalender dibagikan."
6. S2 terbuka dengan dua pilihannya. Dari baris ajakan, yang terbuka langsung Edit bareng.

Gagal:
- Kode salah: isian tetap ada dan jumlah percobaan tersisa ditulis. Setelah 5 kali salah, minta kode baru.
- Kode kedaluwarsa setelah 10 menit: tombol Kirim kode baru, paling cepat 60 detik sekali.
- Jendela Google ditutup atau diblokir: kembali ke S3, dan email tetap bisa dipakai.
- Batal: tidak ada yang diunggah dan kalender tidak berubah.

### 3. Menyatukan kalender saat login
- Akun masih kosong: acara di browser disalin ke akun.
- Akun sudah berisi: acara dari browser ditambahkan. Nama dan tanggal yang sama persis tidak digandakan.
- Hasilnya disebut: "4 acara dari browser ini ditambahkan ke akun."
- Setelah itu setiap perubahan disimpan ke akun. Saat offline, perubahan disimpan dulu di browser dan dikirim setelah tersambung.
- Kalau acara yang sama diubah di dua perangkat, perubahan terakhir yang diterima server dipakai. Acara yang sudah dihapus tidak muncul lagi karena perangkat lama.

Saat keluar, orang memilih: biarkan kalender di browser ini (pilihan awal) atau hapus dari browser ini. Pilihan hapus menyebut jumlah foto yang ikut hilang, karena foto tidak ada di akun. Pilihan hapus tidak tersedia selama masih ada perubahan yang belum terkirim.

### 4. Siapa yang sedang mengubah
1. Orang yang mengetik di lembar acara, menyimpan, atau menghapus dianggap sedang mengubah. Membuka kalender saja tidak dihitung.
2. Inisialnya muncul di samping tombol akun semua orang lain di kalender yang sama, termasuk di layar teman untuk pemiliknya. Paling banyak tiga lingkaran, lalu +N.
3. Menekan inisial itu membuka S7. Pemilik bisa lanjut ke Perubahan teman.
4. Inisial hilang 2 menit setelah perubahan terakhir, dan langsung hilang saat halaman ditutup atau orangnya keluar.

Gagal: kalau tanda ini tidak bisa dikirim, tidak ada yang tampil dan perubahan tetap tersimpan.

### 5. Membagikan kalender
1. Di S2 pilih Bagikan kalender. Tulis email teman, lalu Buat undangan. Lembar berikutnya sama dengan Edit bareng: link, Salin link, Buka link, dan Matikan link. Untuk membagikan tanpa email, pilih Link untuk siapa saja dan lanjut ke langkah 2.
2. S4 menulis: "Siapa pun yang punya link bisa melihat semua acara dan foto di kalender ini, termasuk yang ditambahkan nanti." Jumlah acaranya sekarang disebut.
3. Buat link. Link disalin, dan lembarnya menampilkan Salin, Buka, dan Matikan.
4. S6 menampilkan kalender pemilik seperti keadaannya saat itu, juga setelah diubah.

S6 menampilkan kalender yang sama dengan pemilik: hari libur, saran libur panjang, acara, dan foto. Nama pembuat acara, filternya, Export, dan Share juga ada. Menambah atau mengubah acara dan foto membuka Minta akses edit. Klik acara di daftar membuka lembar tanggalnya.

Tombol utama S6 adalah Minta akses edit. Tidak ada yang bisa diubah sebelum pemilik kalender menerima permintaannya. Teman yang melihat maupun mengedit tidak ditawari membuat kalender sendiri; tawaran itu hanya ada di halaman link mati. Tanpa login, pilihan bahasa ada di kepala halamannya. Setelah login, bahasa ada di akun. Link berlaku sampai dimatikan, paling lama 31 Januari 2028.

Gagal: kalau link tidak bisa dibuat atau dimatikan, layar menyebutnya dan keadaannya tidak berubah. Link lama untuk menitip tanggal membuka halaman yang sama dengan link mati: "Link ini sudah tidak aktif. Minta link baru ke pengirimnya."

### 6. Meminta akses edit
1. Di S6 tekan Minta akses edit, tombol utamanya, atau tombol yang sama di lembar sebuah tanggal. Di lembarnya tertulis bahwa pemilik akan melihat nama dan email pemintanya.
2. Login. Permintaan terkirim sendiri, dan lembar serta tombol utamanya menyebut statusnya. Permintaan bisa dibatalkan.
3. Pemilik melihat nama dan email di S2, Edit bareng, lalu memilih Terima atau Tolak.
4. Diterima: peminta langsung masuk daftar teman, dan tombolnya menjadi Edit kalender ini. Tidak perlu login lagi.
5. Ditolak: peminta diberi tahu dan tetap bisa melihat. Tombol meminta tidak muncul lagi, tetapi pemilik masih bisa mengundangnya.

Gagal: kalau permintaan tidak terkirim, layar menyebutnya dan tombolnya tetap ada. Paling banyak 20 permintaan tersimpan. Kalau sudah ada 10 teman, Terima ditolak dengan alasannya.

### 7. Menghapus akun
1. Saat Hapus akun disorot, difokus, atau disentuh, muncul jumlah acara dan link yang ikut hilang.
2. Tahan Hapus akun 2 detik, sama seperti hapus yang lain. Login ulang tidak diminta lagi, sesuai keputusan pemilik produk supaya semua hapus berperilaku sama.
3. Semua link langsung mati dan data akun dihapus. Kalender di browser ini tetap ada.

Gagal: tidak ada yang dihapus sebagian. Akun tetap utuh dan layar menawarkan Coba lagi.

## Keadaan tiap permukaan

| Permukaan | Kosong | Memuat | Gagal | Berhasil | Tidak diizinkan | Offline |
|---|---|---|---|---|---|---|
| S1 Tombol | Tanpa angka | Tanpa angka sampai jumlahnya diketahui | Tanpa angka | Angka perubahan baru | Tanpa angka saat belum login | Angka terakhir |
| S2 Lembar | Dua pilihan saja | Pilihan tampil, daftar link menyebut "Memuat link" | "Link belum bisa dimuat. Coba lagi." | Link aktif dan perubahan baru | Sesi habis: S3, lalu kembali | "Anda sedang offline. Link yang sudah dibagikan tetap jalan." |
| S3 Login | Isian email kosong | Tombol menyebut "Mengirim kode" | Pesan di bawah isian | S2 terbuka | N/A, halaman ini yang memberi izin | "Login butuh koneksi internet." |
| S4 Sebelum link | Kalimat yang sama tanpa jumlah | N/A, datanya sudah ada di browser | "Link belum bisa dibuat. Coba lagi." | Link tampil di lembar yang sama | Sesi habis: S3 | Tombol Buat link nonaktif dengan alasannya |
| S5 Perubahan | Barisnya tidak tampil sampai ada perubahan | "Memuat perubahan" | Daftar tetap, Coba lagi | Perubahan terbaru di atas | N/A, hanya pemilik yang punya barisnya | Daftar bisa dibaca, Kembalikan nonaktif |
| S6 Lihat | "Belum ada acara di kalender ini." | "Membuka kalender" | "Kalender belum bisa dibuka. Coba lagi." | Kalender terbaru | Link tidak aktif | "Sambungkan internet untuk membuka kalender ini." |
| S7 Sedang mengubah | "Tidak ada yang sedang mengubah kalender ini." | N/A, tanda muncul setelah diketahui | Tidak ada tanda | Nama yang aktif | N/A, hanya untuk orang di kalender itu | Tidak ada tanda |
| S8 Akun | N/A, akun selalu punya email | "Memuat akun" | Isian tetap, Coba lagi | Perubahan disebut di toast | Sesi habis: S3 | Isian nonaktif dengan alasannya |

## Hak akses

Diperiksa di server pada setiap permintaan, bukan hanya disembunyikan di layar.

| | Pemilik | Teman yang diundang | Pemegang link lihat |
|---|---|---|---|
| Melihat acara, libur panjang, dan foto | Semua | Semua | Semua |
| Menambah, mengubah, menghapus acara dan foto | Ya | Ya, tanpa persetujuan | Tidak, tetapi bisa meminta |
| Export | Ya | Ya | Ya, setelah login |
| Melihat siapa yang sedang mengubah | Ya | Ya | Ya |
| Melihat nama pembuat acara dan menyaringnya | Ya | Ya | Ya |
| Membaca perubahan dan mengembalikan acara | Ya | Ya | Tidak |
| Membuat dan menyalin link lihat | Ya | Ya | Hanya menyalin yang sudah ada |
| Mematikan link, mengundang, menerima, dan mengeluarkan teman | Ya | Tidak | Tidak |

## Keamanan

| Risiko | Penanganan |
|---|---|
| Link ditebak | Bagian acaknya minimal 128 bit dari pembangkit acak kriptografis. Server mencarinya lewat hash, dan nilai aslinya disimpan terenkripsi supaya pemilik bisa menyalin lagi |
| Link bocor lewat situs lain atau mesin pencari | `Referrer-Policy: no-referrer`, `noindex`, tanpa analitik pihak ketiga di S6 dan halaman undangan |
| Pratinjau link di aplikasi obrolan | Judulnya umum: "Undangan kalender 2027". Tanpa nama dan acara. Mengambil halamannya tidak pernah mengubah data |
| Link diteruskan | Link lihat menampilkan semua acara dan foto kepada siapa pun yang memegangnya. Itu ditulis sebelum link dibuat, dan Matikan menutupnya saat itu juga. Link undangan langsung login, jadi siapa pun yang menerima terusannya bisa masuk sebagai orang yang diundang. Karena itu server membuatnya sekali pakai dan berlaku 7 hari. Setelah dipakai, link yang sama hanya menawarkan kode baru ke email itu. Pemilik bisa mematikannya kapan saja |
| Pemindai email membuka link login lebih dulu | Link hanya membuka halaman. Login baru terjadi lewat permintaan POST dari halaman itu, supaya pemindai tidak menghabiskan linknya |
| Nama acara berisi kode | Selalu ditampilkan sebagai teks biasa, ditambah Content Security Policy |
| Kode login ditebak | 6 angka, 10 menit, 5 percobaan, sekali pakai, batas pengiriman per email dan per alamat jaringan |
| Orang bisa menebak email yang terdaftar | Jawaban setelah mengirim kode selalu sama, terdaftar atau tidak |
| Sesi dicuri atau disalahgunakan situs lain | Cookie `HttpOnly`, `Secure`, `SameSite=Lax`, dan pemeriksaan asal permintaan |
| Dua akun untuk satu orang | Google dan email disatukan hanya kalau Google menyatakan email itu terverifikasi |
| Permintaan akses dipakai untuk mengganggu | Butuh login, satu permintaan per akun, dan yang ditolak tidak bisa meminta lagi |
| Isi tidak pantas atau penyamaran | Tautan Laporkan di S6 |

Login Google hanya meminta nama dan email. Izin Google Calendar tetap diminta terpisah saat Export.

## Privasi

- Yang disimpan: email, nama tampilan, nama dan tanggal acara, link, teman, permintaan akses, serta 50 perubahan terakhir. Di prototipe foto tidak meninggalkan browser. Supaya foto terlihat di perangkat orang lain, versi dengan server harus mengunggahnya, dan itu perlu dikatakan sebelum link dibuat.
- Tahun lahir tidak diminta. Semua tanggal berada di 2027.
- Tautan kebijakan privasi ada di S3.
- Tanggal ulang tahun anak termasuk data anak. Pasal 25 [UU PDP](https://pasal.id/peraturan/uu/uu-27-2022) mewajibkan persetujuan orang tua atau wali. **Perlu diperiksa ahli hukum sebelum rilis**, bersama batas usia pengguna dan aturan pemberitahuan kebocoran.
- README sekarang menyatakan tanggal dan foto tidak diunggah. Kalimat itu harus diubah bersamaan dengan rilis tahap 1.

## Data

Acara sekarang hanya berisi `name` dan `date`. Tahap 1 membutuhkan:

| Data | Isi |
|---|---|
| Acara | id, nama, tanggal, nama teman yang menambahkan (boleh kosong), waktu diubah, waktu dihapus |
| Link | id, jenis, hash, nilai terenkripsi, berakhir, dimatikan |
| Akun | id, email, nama tampilan, cara login |

Simpanan lama tanpa id tetap harus terbuka. Id dibuat saat pertama kali dimuat.

## Suara

| Jenis | Indonesia | Inggris |
|---|---|---|
| Gagal | Link belum bisa dibuat. Coba lagi. | The link could not be created. Try again. |
| Berhasil | Link disalin. | Link copied. |
| Kosong | Belum ada acara di kalender ini. | No events in this calendar yet. |

Kata yang dipakai di layar: Share (sama di kedua bahasa, seperti Export), link, acara. Halaman undangan dan S6 mengikuti bahasa browser pembukanya, dan bahasanya bisa diganti dari EN dan ID di ujung kanan.

## Aksesibilitas

- Target WCAG 2.2 AA. Pengecualian pintasan satu huruf yang tercatat di DESIGN.md tetap berlaku, dan `S` ikut di dalamnya.
- Fokus masuk ke judul saat isi lembar berganti, dan kembali ke tombol Share saat lembar ditutup. Escape menutup lembar.
- Kode login bisa ditempel dan diisi otomatis (`autocomplete="one-time-code"`), dalam satu isian.
- Inisial teman yang aktif berupa tombol dengan nama "Dimas sedang mengubah".
- Status selalu berupa teks. Angka di tombol Share dibacakan sebagai "5 perubahan baru".
- Target sentuh minimal 44px.

## Kebutuhan di luar layar

Aplikasi sekarang hanya berjalan di komputer sendiri. Tahap 1 membutuhkan domain dengan HTTPS, server, database, pengirim email, OAuth Client ID dari Google, kebijakan privasi, ketentuan layanan, dan alamat untuk laporan. Domain, akun layanan, dan Client ID harus dibuat pemilik produk. `server.mjs` yang menulis ke Kalender macOS tidak boleh ikut dipasang di internet.

## Tahap 2: edit bareng

Diminta pemilik produk pada 25 Desember 2026, setelah mencoba tahap 1. Prototipenya ada di `index.html`, dengan batas yang sama seperti tahap 1.

- Undangan dibuat untuk satu email dan berlaku 7 hari. Paling banyak 10 teman untuk mengedit, dan 10 untuk melihat.
- Membuka link undangan langsung login sebagai email itu. Namanya diambil dari emailnya dan bisa diganti di akun.
- Setelah keluar, halaman undangan meminta login dengan email yang sama. Halaman itu hanya menampilkan nama pemilik dan email yang disamarkan.
- Teman menambah, mengubah, dan menghapus semua acara, tanpa persetujuan. Ini mengganti rencana awal, yaitu teman hanya mengubah acaranya sendiri.
- 50 perubahan terakhir tercatat dengan nama. Acara yang dihapus teman bisa dikembalikan pemilik atau teman lain. Perubahan foto tidak tercatat.
- Kalau dua orang mengubah acara yang sama, simpanan kedua ditolak. Teksnya tetap ada di lembar, dan orangnya diminta membuka lagi.
- Pemilik bisa mengeluarkan teman, dan teman bisa meninggalkan kalender. Aksesnya berhenti saat itu juga, acaranya tetap ada.
- Foto ikut: teman bisa menambah, menggeser, dan menghapusnya.

Setelah ada server (2026-12-26). Kalau bagian lain dokumen ini berbeda, yang di sini berlaku:

- Login hanya dengan Google. Login dengan kode email disembunyikan, jadi kode dan batas percobaannya belum dibuat.
- Undangan dikirim lewat email oleh server (Resend), dalam bahasa yang dipakai pemilik. Pemilik juga bisa menyalin linknya. Tidak ada teks bebas di emailnya, dan nama pengirim dibersihkan dari titik, garis miring, dan HTML, supaya tidak bisa dipakai untuk spam. Batas per hari: 20 dari satu orang, 3 ke satu alamat, 90 untuk semuanya. Yang dicatat untuk itu hanya hash alamatnya, sekitar 24 jam.
- Di halaman undangan, pilihan akun Google muncul sendiri (One Tap). Server memeriksa tanda tangan, tujuan, dan masa berlaku token yang dikirimnya. Teman login dengan akun Google yang memakai email yang diundang. Membuka link saja tidak login.
- Satu browser punya satu orang yang login, bukan satu per tab. Sesinya 90 hari dan di server hanya disimpan sebagai hash.
- Token link disimpan apa adanya, karena pemilik harus bisa menyalinnya lagi. Token itu dihapus saat link dimatikan.
- Hak akses diperiksa di server pada setiap permintaan, dan setiap perubahan mengunci kalendernya dulu, jadi dua perubahan bersamaan tidak saling menimpa.
- Acara tetap dikenali dari nama dan tanggal. Browser mengingat isi terakhir yang disepakati dengan server, jadi acara yang dihapus teman tidak muncul lagi setelah login ulang.
- Foto di akun paling panjang 2000 piksel. Browser yang mengunggahnya tetap menyimpan versi yang lebih besar untuk cetak.
- Pemegang link untuk siapa saja melihat nama teman yang ikut mengedit, karena daftar acara menyebut pembuatnya. Email dan catatan perubahan tidak dikirim ke sana.

## Pembanding

| Contoh | Yang diambil |
|---|---|
| [Partiful, simpan acara](https://mobbin.com/screens/1634c8b7-fbbc-4287-8be3-45fbd48bf02f) | Isi dulu, login saat menyimpan |
| [Kalender Apple, menambah orang](https://mobbin.com/flows/4dfbc3e0-fe83-44de-bbfa-7be4417f732a) | Lihat saja lewat link dipisah dari undangan edit |
| [Kalender Apple, mengeluarkan orang](https://mobbin.com/flows/850a9ca7-f04e-451a-b917-1f56fa5b0ec8) | Menyebut akibatnya sebelum akses dicabut |
| [ClickUp, link publik](https://mobbin.com/screens/47f34a8e-b6d7-42c5-b462-11fe74383c93) | Masa berlaku dan lihat saja tertulis di samping link |

## Selesai kalau

1. Semua fitur selain Share dan Export berjalan tanpa akun, dan tidak ada acara yang dikirim ke server yoryer sebelum login.
2. Alur 1 sampai 7, termasuk jalan gagalnya, punya tes.
3. Tes server membuktikan setiap "Tidak" di tabel hak akses ditolak, termasuk dengan link yang sudah mati.
4. Data yang dikirim ke S6 hanya berisi nama pemilik, nama dan tanggal acara, foto, dan nama teman yang ikut mengedit, tanpa email dan catatan perubahan.
5. Simpanan browser versi sekarang terbuka tanpa kehilangan acara.
6. Teks tersedia dalam dua bahasa, dan axe tidak menemukan pelanggaran.
