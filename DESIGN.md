# Arah desain yoryer 27

Ditulis oleh Claude karena belum ada panduan merek. Gaya dinding bercat yang pertama diganti pada 24 Desember 2026, karena pemilik produk menilainya mirip game dan meminta tampilan yang lebih bersih. Ubah file ini kalau arah produknya berbeda. Sejak permintaan 24 Desember 2026 hasilnya kalender digital: motif, kalender cetak, dan pemesanan sudah dihapus.

Dibaca sebagai: kalender digital pribadi untuk keluarga di Indonesia, tenang dan mudah dibaca. ENERGY 1 / RHYTHM 2 / MOTION 1.

## Gagasan utama

Sejak permintaan 24 Desember 2026 semua komponen meniru material iOS 26. Isi ada di kartu putih di atas halaman abu-abu, seperti daftar berkelompok di iOS. Kontrol melayang di atasnya dan memakai kaca. Tampilannya monokrom sejak permintaan ketiga di hari yang sama: hitam, putih, dan abu-abu, tanpa tanggal merah. Warna lain hanya datang dari foto.

| Keputusan | Alasan |
|---|---|
| Kaca hanya untuk kontrol yang melayang | Apple melarang Liquid Glass di lapisan isi. Kalender, daftar, dan foto tetap putih solid supaya mudah dibaca. |
| Tidak ada warna aksen, tombol utama hitam (putih di mode gelap) | Pemilik produk meminta warna yang lebih tenang dan monokrom. |
| Tombol utama berwarna penuh, satu per layar dan satu di lembar acara | Apple menyarankan paling banyak satu atau dua tombol menonjol. |
| Tidak ada tab Tahun dan Bulan | Pemilik produk memintanya. Nama bulan membuka bulannya, dan ikon panah di sebelah judul bulan kembali ke tahun. |
| Judul bulan adalah tombol untuk pindah bulan | Pemilik produk memintanya. Panah kecil ke bawah menandakan judulnya bisa dibuka. |
| Tidak ada peringatan foto kurang tajam | Pemilik produk memintanya dihapus. |
| Tempat foto kosong di setiap bulan, tanpa teks | Pemilik produk meminta tombolnya. Dua belas tombol bertulisan akan membuat tampilan tahun ramai lagi. Namanya muncul saat disorot dan dibacakan pembaca layar. |
| Daftar tanggal dikelompokkan per bulan, nama bulannya menempel | Pemilik produk memintanya. Barisnya cukup berisi angka tanggal dan nama. |
| Di daftar tanggal, nama bulan 17px tebal dan acaranya 15px | Pemilik produk merasa hierarkinya tidak jelas. Garis hanya memisahkan bulan, dan tanggal yang sama ditulis sekali. |
| Di ponsel, panah antarbulan dan Tambah acara melayang di bawah | Dekat ibu jari, dan kalender terlihat bergerak di belakang kacanya. |
| Tidak ada daftar saran dan legenda | Pemilik produk meminta bagian itu dihapus. Penjelasannya muncul saat tanggalnya dipilih atau disorot kursor. |
| Tidak ada petunjuk, tombol kembali, kaki halaman, dan pesan tersimpan | Pemilik produk memintanya dihapus. Sumber hari libur dan catatan bahwa tanggalnya masih bisa berubah ada di README. |
| Kalender muat satu layar dan diam di tempat | Pemilik produk meminta semua bagiannya terlihat tanpa menggulir. Tinggi baris mengikuti tinggi jendela. |
| Susunan foto selalu otomatis | Pemilik produk memintanya. 1 foto penuh, 2 berjajar, 3 dengan satu besar, 4 dua kali dua. |
| Tombol di kepala halaman bertulisan Export di kedua bahasa | Pemilik produk memintanya, menggantikan Simpan. Acara sudah tersimpan sendiri, dan tombol ini membuat PDF atau mengirim ke kalender perangkat. Bentuknya dipilih setelah itu. |
| Kalender di perangkat setara dengan tiga format fisik | Pemilik produk memintanya. Empat baris berukuran sama, sekali tekan. |
| Baris Kalender di perangkat menyebut Apple, Google, dan Outlook, bukan satu sistem | Pemilik produk memintanya, karena halaman ini dipakai di semua sistem. Setelah acara masuk langsung, tersedia juga file untuk perangkat lain. |
| Saat bekerja, baris yang ditekan berputar dan kalimatnya menyebut jumlah acara | Pemilik produk merasa prosesnya lama dan tidak jelas. |
| Panah kiri dan kanan berpindah bulan, juga setelah sebuah tanggal diklik | Pemilik produk memintanya. Hanya tanggal yang dipilih dengan Tab yang dijelajahi per hari, supaya kalender tetap bisa dipakai tanpa mouse. |
| Pintasan memakai satu huruf tanpa Command atau Ctrl | Kombinasi seperti Command T dan Command S milik browser. Pemilik produk meminta daftar pintasan dihapus, dan sakelar untuk mematikannya ada di sana, jadi WCAG 2.1.4 belum terpenuhi. |
| Tindakan menyebut pintasannya sendiri saat disorot | Pemilik produk memintanya. Info muncul di tempat tindakannya, bukan di daftar yang harus dicari. Muncul juga saat fokus keyboard. |
| Di jendela lebar foto berdiri di samping tanggal | Di atas tanggal fotonya menjadi pita gepeng. Berdampingan, foto dan kotak tanggal sama-sama punya bentuk wajar. Di ponsel dan tablet tegak foto tetap di atas, tetapi lebih tinggi. |
| Satu cahaya lembut dari atas, tiap permukaan punya satu peran | `--rest` kartu di halaman, `--lift` yang melayang, `--raise` tombol abu-abu dan baris yang ditekan, `--set` foto dan bentuk padat, `--well` tempat yang diisi atau dilihat saja, `--cut` sisi terang di bawah garis. Yang bisa ditekan menonjol, yang diisi cekung, dan tombol yang ditekan masuk ke dalam. Jadi kedalaman memberi tahu fungsi, bukan hiasan. Tombol panah polos, judul, dan angka tanggal biasa tetap tanpa bayangan. |
| Kontras diukur dengan cahaya menyala | Latar bergradasi tidak bisa dinilai axe, jadi `tests/depth.mjs` mengukur piksel yang benar-benar tampil: teks biasa paling rendah 4,5:1. |
| Garis fokus hanya muncul saat berpindah dengan Tab, atau dengan panah di dalam kalender dan menu | Pemilik produk meminta sorotan saat memakai pintasan dihilangkan. Untuk Tab garisnya tetap ada, karena tanpa itu pengguna keyboard tidak tahu posisinya. |
| Gambar format cetak terlihat seperti kalender kertas | Lembar di belakangnya, kawat spiral, dan cahaya dari atas meniru barang jadinya. Barisnya sedikit terangkat, dan gambarnya naik 2px saat disorot. |
| Logo tampil seperti stiker potong | Bentuknya tetap dari berkas pemilik produk. Cahaya dari atas, tepi kertas setebal 0,8px, dan satu bayangan lembut membuatnya sejenis dengan tombol dan kartu. |
| Urutan kepala halaman: cari, Export, Share, teman yang aktif, akun | Pemilik produk memintanya. Export dan Share setara, masing-masing dengan ikon dan kata. Di bawah 960px tinggal ikonnya, dan namanya tetap dibacakan. |
| Export terbagi menjadi Digital lalu Fisik | Pemilik produk memintanya. Keduanya dipakai untuk hal yang berbeda, dan kalender di perangkat ada paling atas. |
| Hasil Export muncul sebagai pop-up dengan tombol buka dan Mengerti | Pemilik produk memintanya, menggantikan teks di bawah pilihan. Pop-up menunggu sampai dijawab, jadi peringatan foto kecil tidak terlewat. Kemajuan dan kegagalan tetap tertulis di lembarnya. |
| Google Calendar langsung memakai akun yang sedang login | Pemilik produk memintanya. Jendela Google hanya meminta izin, tidak menanyakan akun lagi. |
| Kalender di perangkat berlangganan, bukan mengunduh file | Pemilik produk memintanya. Aplikasi Kalender terbuka terisi, dan perubahan berikutnya masuk sendiri. Barisnya hanya ada di Apple dan Windows, dengan nama aplikasinya, karena di Android isinya sama dengan Google Calendar. |
| Gambar di lembar Export berwarna | Pemilik produk memintanya, supaya serasi dengan lambang Google Calendar. Kalender Apple merah, Outlook biru, kalender dinding hijau, kalender meja kuning, dan kalender meja kecil biru. Semuanya petak 60px. Warnanya hanya di petaknya: kertas di atasnya tetap sama dengan hasil cetak. |
| Google Calendar menjadi pilihan sendiri di Digital | Pemilik produk memilihnya. Tujuannya akun Google, bukan perangkat, jadi sama di semua sistem. Login yoryer sudah dilakukan sebelum pilihannya terbuka; jendela Google hanya meminta izin kalendernya. Tidak ditampilkan selama Client ID belum ada, supaya tidak ada pilihan yang gagal. Gambarnya lambang Google Calendar dengan warna aslinya, di atas petak putih seukuran gambar pilihan lain, supaya tujuannya langsung dikenali. |
| Export meminta login dulu, baru menampilkan pilihannya | Pemilik produk memintanya pada 26 Desember 2026, menggantikan login setelah format dipilih. Setelah login pilihannya langsung terbuka. Sama di ponsel dan desktop. |
| Akun dan lainnya di satu tombol bulat di ujung kanan | Pemilik produk memintanya. Isinya inisial setelah login dan ikon orang sebelum login, jadi bahasa selalu bisa diganti tanpa akun. Sebelum login tombol ini langsung membuka lembar Login, tanpa lembar Akun di antaranya (permintaan pemilik produk). Halaman lihat dan undangan tanpa login tidak punya akun, jadi di sana pilihan EN dan ID berdiri langsung di kepala halaman. Bahasa tidak punya pintasan. |
| Bagian Lainnya di lembar akun | Bahasa, Lihat pembuat, Laporkan bug, Keluar, dan Hapus akun jarang dipakai, jadi ada di satu bagian yang tertutup setiap kali lembar dibuka (permintaan pemilik produk). Panah memutar dan barisnya turun 220 ms, tanpa gerak kalau perangkat memintanya. Sebelum login isinya tiga baris pertama. |
| Laporkan bug | Satu isian bebas, sampai 2.000 huruf. Yang ikut terkirim ditulis di formulirnya sebelum dikirim. Kalau gagal, tulisannya tetap ada dan alamat emailnya ditampilkan. |
| Libur panjang di tooltip | Tanggal cuti berkata "Ambil cuti di tanggal ini", lalu lama liburnya, rentangnya, dan sebabnya. Pada hari libur atau acara, nama di baris pertama sudah menjadi sebabnya. Tanggal tanpa acara juga berkata libur panjang apa yang terjadi "Kalau tambah acara di sini", di atas Tambah acara (permintaan pemilik produk). Itu dihitung dengan cara yang sama seperti kalendernya, dan tidak ditulis kalau acara itu tidak mengubah apa pun. Selama tooltip itu terbuka, kalender memakai latar libur panjang persis seperti setelah acaranya ditambah, dan tooltipnya berdiri di luar rentang itu selama ada tempat. Liburnya juga digambar di dalam tooltip seperti potongan kalender: latar yang sama, acara di lingkaran penuh, hari libur tebal, dan garis bertulisan Cuti di bawah hari yang perlu cuti. Lebih dari 9 hari dibagi dua baris. Gambar itu mengulang teksnya, jadi pembaca layar cukup membaca teksnya. |
| Teman yang sedang mengubah berupa inisial di samping akun | Pemilik produk memintanya. Paling banyak tiga lingkaran, lalu +N. Di ponsel berupa angka di tombol akun, dan namanya ada di dalam akun. |
| Pencarian berupa tombol berbentuk kolom di tengah kepala halaman, dengan tanda `/` | Pemilik produk memintanya. Lembarnya terbuka tepat di atas kolom itu, dengan tinggi dan garis tengah yang sama. Di bawah 760px kolomnya menjadi ikon, karena tidak muat di tengah. |
| Export dan Share selebar panel kanan | Pemilik produk memintanya. Bersama tombol akun, tepinya sejajar dengan panel di bawahnya mulai 1100px. |
| Hasil pencarian terbuka di lembar | Kolom aslinya terbuka di atas halaman, supaya hasilnya punya ruang juga saat keyboard ponsel terbuka. |
| Halaman teman memakai kalender, daftar, dan lembar yang sama | Teman mengenali produknya, dan tidak ada komponen kedua yang harus dirawat. Halaman teman sama persis dengan milik pemilik; nama pemiliknya ada di judul tab dan di akun. Halaman lihat juga sama, atas permintaan pemilik produk. Bedanya hanya izin: tombol utamanya Minta akses edit, dan setiap jalan untuk mengubah acara atau foto membuka permintaan itu. |
| Hasil pencarian membuka detail acaranya di atas tampilan tahun | Pemilik produk memintanya. Dari tampilan bulan pun halaman kembali ke tahun dulu. Setelah detail ditutup, fokus ada di tanggalnya. Hari libur membuka lembar tanggalnya. |
| Isi link ditulis sebagai baris: ikon, faktanya, lalu keterangannya | Paragraf panjang sulit dipindai. Urutannya tetap: boleh apa, masuk sebagai siapa, sejak atau sampai kapan. |
| Hak teman di lembar undangan berakhir dengan centang atau silang | Pemilik produk meminta lebih dari teks. Bedanya mengedit dan melihat langsung terlihat sebelum email dikirim. Tandanya hitam putih, dan judul barisnya mengatakan hal yang sama, jadi tidak bergantung pada tandanya. |
| Pencarian tanpa hasil menawarkan acara baru | Pemilik produk memintanya. Nama yang diketik langsung terisi, jadi tinggal memilih tanggal. Di halaman lihat tawaran ini membuka Minta akses edit. |
| Hapus akun ditahan 2 detik di lembar akun, seperti hapus yang lain | Pemilik produk memintanya. Yang ikut hilang muncul saat tombolnya disorot, juga di Keluarkan, Matikan link, Tinggalkan kalender, dan Keluar tanpa menyimpan. Di layar sentuh teksnya muncul saat tombol disentuh, di atas jari. Pertanyaan untuk pembaca layar menyebutkannya juga. |
| Keluar ditanya sekali, lalu mengosongkan browser | Pertanyaannya "Apakah Anda yakin mau keluar?", tanpa pilihan soal salinan di browser (permintaan pemilik produk). Kalender milik akun Google, bukan perangkat. Sebelum keluar semuanya disimpan dulu ke akun. Hanya kalau itu gagal ada lembar yang menawarkan mencoba lagi atau menahan Keluar tanpa menyimpan. Hapus akun juga mengosongkan browser. Login yang berakhir di tempat lain mengosongkan salinannya kalau semuanya sudah ada di akun. |
| Undangan lihat dan edit memakai dua lembar yang sama: email, lalu undangannya | Pemilik produk memintanya. Tombolnya selalu Salin link, Kirim email lagi, lalu Matikan link, jadi cukup dipelajari sekali. Tanpa pengirim email, Buka link menggantikan Kirim email lagi. |
| Tidak ada link untuk siapa saja | Pemilik produk memintanya. Yang melihat selalu orang yang diundang lewat email dan sudah login, jadi pemilik tahu siapa saja mereka. Link umum yang pernah dibuat tidak membuka apa pun lagi. Di balik undangan, Share langsung membuka satu-satunya isinya: minta akses edit, atau siapa saja yang ikut. |
| Halaman undangan langsung punya tombol Lanjutkan dengan Google | Pemilik produk memintanya. Pilihan akun Google muncul sendiri. Browser bisa menahannya, jadi tombolnya selalu ada. |
| Email undangan satu kolom, terang, dengan satu tombol | Isinya sama dengan halaman undangan. Warna ditulis langsung dan tombolnya teks, jadi tetap terbaca saat gambar diblokir. |
| Minta akses edit adalah tombol utama halaman lihat, dan ada di lembar tanggal | Pemilik produk memintanya. Tulisannya mengikuti keadaan: Minta akses edit, Permintaan terkirim, lalu Edit kalender ini. Setelah ditolak tombolnya hilang. Buat kalenderku dihapus dari halaman teman. Sebelum mengirim, tertulis bahwa pemilik akan melihat nama dan emailnya. |
| Filter pembuat acara berupa dua tombol, Semua orang dan Orang dengan menu centang, yang menempel di atas | Pemilik produk memintanya. Kembali ke semua orang cukup satu klik. Keduanya mengisi lebar panel. Garis tepi menandai yang aktif. Pemilik kalender menemukan Tambah orang di dasar menunya, yang membuka undangan di Share. Pilihannya tertulis di tombol, atau jumlah orangnya kalau namanya tidak muat. Acara yang baru ditambah atau dicari tidak pernah tersembunyi, dan setelah dimuat ulang semua orang tampil lagi. |
| Plan bareng tanpa persetujuan, dengan catatan perubahan | Pemilik produk memintanya. Sebagai gantinya setiap perubahan teman tercatat, dan acara yang dihapus teman bisa dikembalikan, karena tidak ada undo. |
| Pilihan Tampilan di bawah Bahasa | Pemilik produk memintanya. Tiga ikon: ikuti perangkat (awal), terang, dan gelap. Berubah saat itu juga dan lembarnya tetap terbuka. |
| Lembar Login menampilkan tiga poin, bukan kalimat | Pemilik produk memintanya. Isinya yang didapat setelah login, sesuai tombol yang ditekan: Export, Share, atau akun. Komponennya sama dengan daftar hak di undangan, dan judulnya menyebut tujuannya. |
| Login dari tombol akun kembali ke kalender | Pemilik produk memintanya. Orang login untuk memakai kalendernya, bukan untuk melihat akunnya. Login dari Share dan Export tetap melanjutkan yang diminta. |
| Perubahan teman hanya dari teman yang masih ikut | Catatan teman yang sudah dikeluarkan terbaca seperti teman yang belum pernah diundang. Yang tetap ada: acara yang ia hapus, supaya bisa dikembalikan, dan kabar bahwa ia keluar, sampai dibaca. |
| Perubahan teman berupa urutan waktu per hari | Orang, tindakan, dan acaranya terbaca terpisah: inisial dengan tanda tindakan, kalimat pendek, lalu kartu acara dengan lembar tanggal. Tindakan selalu ditulis, tidak hanya berupa tanda. |
| Semua orang yang diundang atau punya link melihat semua acara | Pemilik produk memintanya, menggantikan pilihan acara yang terlihat. Kalimat itu ditulis sebelum link dibuat. |
| Tombol login memakai tanda G berwarna dari Google di tombol hitam | Satu-satunya warna di lembar itu, karena Google meminta tandanya tidak diubah. |
| Latar gelap #0c0c0e, bukan hitam penuh | Di atas hitam penuh bayangan tidak terlihat. |
| Setelah file cetak jadi, pilihannya tetap terbuka dengan satu kalimat hasil | Pemilik produk meminta pertanyaan lanjutan dihapus, karena Kalender di perangkat sudah ada di pilihan awal. |
| Petunjuk menggeser foto ada di foto itu sendiri, sekali saja | Pemilik produk memintanya. Foto bergeser sedikit supaya terlihat bisa digerakkan. Petunjuknya hilang begitu foto digeser. |
| Hanya tiga tanda tanggal: angka tebal untuk hari libur dan cuti bersama, lingkaran penuh untuk tanggal pengguna, latar pucat untuk libur panjang | Pemilik produk merasa tampilannya ramai. Sebelumnya ada garis bawah, bingkai titik, dan lingkaran pena sekaligus. Jenis liburnya tertulis di kotak hover, lembar tanggal, dan tampilan bulan. |
| Tanggal biasa abu-abu | 365 angka yang sama terangnya berebut perhatian. Kontrasnya tetap di atas 4,5:1. |
| Tidak ada huruf nama hari di tampilan tahun | Sama dengan iPhone, dan mengurangi 84 huruf. Nama harinya ada di tampilan bulan dan lembar tanggal. |
| Paling banyak empat ukuran huruf di satu layar | Sebelumnya lebih dari enam. |
| Bahasa Indonesia sejak awal, Inggris sebagai pilihan | Pilihan bahasa pernah dihapus, lalu diminta kembali oleh pemilik produk. Pilihan pengguna disimpan di browser. |
| Hanya Bahasa Indonesia | Pemilik produk meminta pilihan bahasa dihapus dan memilih Indonesia. |
| Merah hanya untuk Hapus | Sama seperti tindakan menghapus di iOS. Pesan kesalahan berupa kalimat pendek yang santai, sewarna petunjuk biasa, tanpa tanda seru di samping kolom (permintaan pemilik produk). Kolomnya mendapat fokus, dan pembaca layar tetap mendapat `aria-invalid`. |
| Catatan dan pengulangan ada di baris Lainnya yang tertutup | Pemilik produk memintanya. Menambah acara tetap hanya butuh nama. Baris yang tertutup menyebut isinya, misalnya "Mingguan, ada catatan", jadi tidak ada yang tersembunyi. |
| Jam dipilih dengan roda di dalam lembar, dan hanya satu | Daftar jam bawaan browser tidak bisa diberi gaya dan menutupi lembar. Rodanya terbuka seperti kalender kecil di baris Tanggal, dan yang di tengah yang terpilih. Pemilik produk meminta satu jam tanpa jam selesai. |
| Acara rutin berupa lingkaran abu-abu bergaris, bukan lingkaran penuh | Satu acara mingguan menandai sampai 53 tanggal. Dengan lingkaran penuh, acara lain dan libur panjang tenggelam. |
| Acara rutin tidak memicu saran libur panjang | Arisan setiap Jumat bukan alasan cuti setiap minggu. |
| Satu baris Tanggal, tanpa Mulai dan Sampai | Pemilik produk memintanya. Kalender kecilnya bekerja seperti kalender di belakangnya: klik untuk satu tanggal, tarik untuk beberapa. Jadi satu cara memilih untuk semua tempat, dan kembali ke satu tanggal cukup satu klik. |
| Hari ini berupa lingkaran kosong | Berbeda dari lingkaran penuh milik tanggal pengguna, dan tetap terlihat kalau keduanya jatuh di hari yang sama. |
| Libur panjang berlatar abu-abu muda, hari cutinya bertulisan Cuti | Rentangnya terlihat sekilas, dan hari yang perlu diajukan tidak bergantung pada warna. |
| Alasan libur panjang ada di lembar tanggal | Orang bisa membaca rentang, jumlah hari, dan hari cutinya saat membutuhkannya. |
| Satu layar, dibuka di tampilan tahun | Pemilik produk memintanya pada 24 Desember 2026. Setahun penuh memperlihatkan semua libur sekaligus. |
| Klik tanggal langsung membuka lembar acara, di tampilan tahun dan bulan | Pemilik produk memintanya. Berbeda dari iPhone, tetapi menambah tanggal cukup satu klik. Acara yang sudah ada ikut tampil di lembar itu. |
| Tarik beberapa tanggal untuk satu acara, digambar sebagai satu pita | Pemilik produk memintanya untuk layar dengan mouse. Tanggal yang sedang dipilih sudah tampil seperti hasilnya: lingkaran penuh hanya di tanggal pertama dan terakhir, dan pita abu-abu tenang di antaranya, sedikit lebih gelap dari libur panjang. Satu acara, bukan satu per tanggal, supaya mengubah dan menghapusnya cukup sekali. Di ponsel tanggalnya ditahan 0,4 detik dulu, karena geseran langsung dipakai untuk menggulir dan pindah bulan. Pilihan tanpa menarik: Shift dan panah, atau Shift dan klik di kalender kecil pada lembar acara. |
| Kotak kecil saat kursor di atas tanggal | Nama acara tidak muat di kalender setahun. Tanggal tanpa acara menyebut "Tambah acara" dan tombol T, yang mengisi tanggal itu (permintaan pemilik produk). iPhone tidak punya hover, jadi ini tambahan untuk layar dengan kursor. |
| Tanya dulu sebelum menghapus atau membuang isian | Keduanya tidak bisa dibatalkan. |
| Tempat foto selalu ada di atas bulan | Pemilik produk memintanya. Tempat yang masih kosong berukuran sama dengan foto, jadi kalender di bawahnya tidak bergeser saat foto ditambahkan. Seluruh tempatnya tombol unggah. |
| Di tampilan bulan, libur panjang hanya melatari angkanya | Pemilik produk merasa halamannya sesak. Pita tipis setinggi 32px sama dengan di tampilan tahun, dan nama acara berdiri di latar kartu. |
| Panah di kepala bulan tanpa lingkaran | Mengurangi bentuk yang berebut perhatian. Lingkarannya muncul saat disorot. Di ponsel panah antarbulan tetap berlatar kaca karena melayang di atas isi. |
| Tindakan foto ada di menu titik tiga pada fotonya | Tanpa panel, tindakannya menempel di foto yang dimaksud, seperti menu di iOS. |
| Tidak ada judul di atas kalender dan daftar | Pemilik produk memintanya. Tahun sudah ada di nama produk, dan kedua kartu mulai sejajar. Judulnya tetap ada untuk pembaca layar. |
| Jumlah acara per bulan muncul saat disorot | Pemilik produk memintanya. Muncul di daftar dan di atas nama bulan di kalender, juga saat fokus keyboard. Di layar sentuh jumlah di daftar selalu terlihat karena di sana tidak ada hover. |
| Lembar di ponsel bisa ditarik turun untuk ditutup | Kebiasaan di aplikasi ponsel, dan lebih dekat ke jempol daripada tombol X di atas. Nama yang belum disimpan tetap ditanyakan dulu. |
| Foto di tampilan bulan mengalah pada tanggal di layar pendek (144px sampai 64% lebar) | Tanggal adalah isi utamanya. Tempat foto kosong tetap sebesar fotonya, supaya tanggal tidak bergeser saat foto ditambahkan. |
| Ponsel mendatar: satu bulan satu tombol, foto di samping tanggal, bilah atas ikut tergulir | Layarnya lebar tetapi pendek. Tanggal terpisah terlalu kecil untuk jari, dan bilah yang menempel memakan sepertiga layar. |
| Di ponsel tegak, logo dan tombol kepala halaman tetap di atas | Pemilik produk memintanya. Tingginya 66px dan latarnya penuh. Judul bulan ikut tergulir, supaya tanggalnya tetap punya ruang. |
| Di ponsel, Tambah acara mengisi sisa baris di samping panah bulan | Pemilik produk memintanya. Lebarnya sama dengan aturan di tampilan tahun: penuh sampai tepi, dikurangi tombol yang ada di sebelahnya. |
| Lembar hanya naik kalau ada kolom yang sedang diisi | Safari di iPhone bisa menyimpan ukuran lama setelah keyboard tertutup, sehingga lembar menggantung dan tombolnya terpotong. Tombol simpan juga tetap terlihat saat lembarnya digulir. |
| Warna hover hanya untuk perangkat yang punya hover | Di layar sentuh warnanya tertinggal pada tombol yang terakhir diketuk. |
| Logo dari pemilik produk | Berkas aslinya `docs/logo/yoryer27.svg`, tampil setinggi 42px di samping tombol 50px (36px di layar di bawah 375px), dengan ruang kosong di atas gambarnya dipotong. Berkas itu dibuat untuk latar gelap. Di app putihnya mengikuti warna teks dan hitamnya mengikuti warna halaman, supaya terbaca juga di mode terang. |
| Isian berupa baris: nama di kiri, isi di kanan, tanpa kotak | Sama dengan formulir di iOS. Kursor teks menandai tempat mengetik, dan baris yang aktif sedikit lebih gelap. |
| Tanggal dipilih di kalender kecil di dalam lembar | Sama dengan Kalender di iPhone, dan tampilannya tidak bergantung pada browser. |
| Semua foto bulan itu, kecil, di samping namanya | Terlihat bulan mana yang punya foto dan berapa, tanpa ikon tambahan. |
| Di ponsel, setiap bulan kecil adalah satu tombol | Tanggalnya terlalu kecil untuk disentuh. Tanggal ditandai setelah bulannya dibuka. |
| Di ponsel, dua bulan sebaris langsung di atas halaman, tanpa kartu | Pemilik produk meminta kalender yang lebih bersih dan lega. Dengan tiga kolom angkanya hanya 10px dan saling menempel. Sekarang 12px dengan jarak di antaranya. Akibatnya setahun perlu digulir. |
| Di ponsel, daftar acara baru ada setelah berisi | Pemilik produk memintanya. Kartu kosong di bawah kalender hanya menambah gulungan. |
| Di layar sentuh, papan ketik muncul saat kolomnya diketuk dan menutup saat bagian lain diketuk | Pemilik produk memintanya. Papan ketik yang langsung terbuka menutupi isi tanggalnya. |
| Isian tombol tahan selalu berjalan rata, juga dengan Kurangi Gerakan | Gerakannya menunjukkan sisa waktu. Dibuat dua langkah, isiannya terlihat macet. Setelah penuh, lembarnya turun, atau memudar dengan Kurangi Gerakan. |
| Font sistem, jadi San Francisco di perangkat Apple | Sama dengan iOS dan tidak perlu diunduh. Judul 700, nama bagian 600. |
| Nama acara satu baris di dalam tanggal, dan yang tidak muat dihitung di baris terakhir | Tinggi baris tetap supaya kalender muat satu layar. Nama lengkapnya muncul saat tanggalnya disorot atau diklik. |

## Pembanding di Mobbin

| Contoh | Yang diambil |
|---|---|
| Retro, [atur sampul buku](https://mobbin.com/screens/8c9f9afd-ff9d-45c6-9f35-313c395fa13d) | Barang sendirian di latar netral, alat sedikit di bawahnya |
| Gentle Monster, [checkout](https://mobbin.com/screens/ed2ba21d-c8b2-4447-9f23-a14149736302) | Abu-abu muda, garis tipis, ringkasan tanpa hiasan |
| Superhuman Mail, [kalender](https://mobbin.com/screens/f0dd8a67-ca62-4a64-beac-2841f0003db4) | Angka tanggal ringan, warna hanya untuk acara |
| Contra, [bayar](https://mobbin.com/screens/b427cd4d-a332-4468-8153-fe454009e08f) | Satu tombol gelap di samping ringkasan |
| Canva, [keranjang poster](https://mobbin.com/screens/93f043e8-50ed-4ee4-bff3-357f75b4b4e6) | Barang cetak di atas panel polos bersudut lembut |

## Perilaku Apple Calendar

Diperiksa pada 24 Desember 2026 dari panduan Apple dan gambar layar di Mobbin. Aplikasinya sendiri tidak dijalankan.

| Perilaku Apple | Di yoryer 27 |
|---|---|
| iPhone menampilkan [12 bulan kecil dalam 3 kolom](https://mobbin.com/screens/55a61658-8003-4a0f-9595-3ecd393a3dca), tanpa nama hari | 2 kolom di ponsel supaya angkanya terbaca dan tidak menempel. |
| Tampilan bulan di iPhone punya [tombol kembali bertulisan tahunnya](https://mobbin.com/screens/4880f84d-5442-4b56-bd34-7a3a609dcdad) | Ikon panah di sebelah judul bulan, tanpa tulisan tahun, atas permintaan pemilik produk. |
| Di Mac, [klik dua kali nama bulan](https://support.apple.com/en-sg/guide/calendar/icl1010/mac) di tampilan tahun membuka bulannya | Sekali klik, karena di halaman web klik ganda jarang dicoba orang |
| Di Mac, [klik dua kali sebuah hari](https://support.apple.com/guide/calendar/add-modify-or-delete-events-icalwr13-events/mac) di tampilan bulan membuat acara | Sekali klik membuka lembar acara untuk tanggal itu |
| Di Mac ada [pilihan Hari, Minggu, Bulan, Tahun](https://support.apple.com/guide/calendar/keyboard-shortcuts-ical002/mac) dan pintasan Command-1 sampai Command-4 | Hanya tahun dan bulan, tanpa tab. Pintasannya tidak dipakai karena browser memakainya untuk pindah tab. |
| Tombol Today menuju hari ini | Ada selama tahun 2027. Sebelum dan sesudahnya disembunyikan, karena hari ini tidak ada di kalender. |
| Di iPhone, [tanggal terpilih berupa lingkaran penuh dan acaranya ada di bawah kalender](https://mobbin.com/screens/0618426d-8a2e-4ea6-bd40-54090f3434d5), dengan + di kanan atas | Lingkaran penuh menandai tanggal yang punya acara, bukan tanggal yang dipilih. Acaranya ada di lembar yang terbuka saat tanggal diklik, karena pemilik produk meminta panel di samping kalender dihapus. |
| Di iPhone, [ketuk acara untuk membukanya, lalu ubah atau hapus](https://support.apple.com/guide/iphone/create-and-edit-events-in-calendar-iph3d110f84/ios) | Ketuk acara langsung membuka lembar untuk mengubah, karena isinya hanya nama dan tanggal |
| Pindah bulan di iPhone (dari ingatan, tidak tertulis di panduan): gulir naik turun | Tombol panah atau geser ke samping, karena gulir naik turun dipakai halaman |
| [Kalender hari libur bisa dimatikan](https://support.apple.com/guide/calendar/show-holidays-and-birthdays-iclead4e0ec3/mac) di pengaturan | Selalu tampil, sesuai permintaan pemilik produk |

## Material iOS

Diperiksa pada 24 Desember 2026 dari Human Interface Guidelines. Halaman web tidak bisa memakai Liquid Glass asli, jadi kelas `.glass` menirunya dengan latar tembus pandang, blur, dan tepi terang. Pembiasan cahayanya tidak ada.

| Aturan Apple | Di yoryer 27 |
|---|---|
| [Liquid Glass untuk kontrol dan navigasi, bukan isi](https://developer.apple.com/design/human-interface-guidelines/materials) | `.glass` hanya di tombol +, lembar acara, lembar simpan, menu foto, daftar bulan, petunjuk pertama, dan kotak hover |
| [Target sentuh minimal 44pt, tombol utama memakai warna aksen](https://developer.apple.com/design/human-interface-guidelines/buttons) | `.btn` 44px, tombol utama 50px |
| [Warna diberikan ke latar tombol utama, bukan ke semua kaca](https://developer.apple.com/design/human-interface-guidelines/color) | Hanya tombol Tambah acara, tombol lanjut di lembar simpan, dan tombol Google di lembar simpan yang berwarna penuh |
| [Tutup lembar di sisi kiri atas](https://developer.apple.com/design/human-interface-guidelines/sheets) | Tombol X di kiri atas lembar acara. Tombol utamanya selebar lembar, tepat di bawah isian, karena menambah acara adalah tujuan lembar itu. Tidak ada garis pegangan karena tingginya tidak bisa diubah. |
| [Teks isi 17pt, judul besar 34pt](https://developer.apple.com/design/human-interface-guidelines/typography) | `--t2` untuk isi. Judulnya 28px (`--t3`), karena 34px terasa penuh saat dua judul berdampingan. |

Kalau Kurangi Transparansi aktif, kaca menjadi solid. Kalau Tingkatkan Kontras aktif, kaca juga diberi garis tepi. Ukuran sudut dan blur tidak disebut Apple, jadi angkanya pilihan sendiri.

## Token

Semua ada di `:root` pada `index.html`. Pakai token, jangan menulis nilai baru.

| Token | Terang | Gelap | Pakai |
|---|---|---|---|
| `--bg`, `--paper` | #f2f2f7, #ffffff | #0c0c0e, #1c1c1e | Halaman, kartu |
| `--ink`, `--muted` | #1c1c1e, #5c5c63 | #f2f2f7, #a6a6ad | Teks, teks pendukung |
| `--tint`, `--tint-press` | #1c1c1e, #000000 | #f2f2f7, #ffffff | Teks tombol, tautan, pilihan aktif, garis fokus |
| `--solid`, `--on-solid` | #1c1c1e, #ffffff | #f2f2f7, #1c1c1e | Tombol utama dan tanggal pengguna, dan teks di atasnya |
| `--fill`, `--press` | abu-abu 12% dan 24% | abu-abu 24% dan 40% | Tombol biasa, pilihan aktif |
| `--break` | #e9e9ee | #313135 | Latar libur panjang |
| `--error` | #a63a34 | #f2a59f | Hapus |
| `--control`, `--line` | #85858b, #d1d1d6 | #85858b, #3a3a3d | Garis kontrol, garis pemisah |
| `--glass`, `--glass-text` | putih 80% dan 90% | #2c2c2e 85% dan 96% | Kaca kontrol, dan kaca yang berisi teks |

Ukuran sama di kedua mode: huruf `--t0` sampai `--t3` (13, 15, 17, 28px), jarak `--s1` sampai `--s6` (4, 8, 12, 16, 24, 32px), sudut `--radius`, `--card`, `--pill` (12, 26, 99px).

### Mode gelap

Awalnya mengikuti pengaturan perangkat, dan bisa dipilih sendiri di Tampilan. Merah dibuat lebih terang supaya terbaca di latar gelap, dan tombol utama berbalik jadi putih. Kepekatan kaca dipilih supaya teksnya tetap 4,5:1 di atas foto putih maupun hitam. File cetak selalu terang, dan warnanya tertulis di `INK`.

## Komponen

| Komponen | Kelas | Aturan |
|---|---|---|
| Kaca | `.glass` | Hanya untuk kontrol yang melayang. Jangan menumpuk kaca di atas kaca. |
| Kartu | `.card`, `.group` | Semua isi: kalender, daftar tanggal, foto |
| Tombol utama | `.btn.cta`, `.btn.dark` | Tambah acara, Simpan perubahan. Share dan Export di kepala halaman memakai kaca, supaya hanya ada satu tombol utama. |
| Tombol biasa, bulat | `.btn`, `.btn.round` | Tindakan lain. Hapus berwarna merah. |
| Kembali ke tahun | `#back` | Ikon panah di kiri judul bulan. Namanya muncul saat disorot dan dibacakan pembaca layar. |
| Judul bulan | `.pickmonth`, `.monthmenu` | Membuka daftar dua belas bulan dalam tiga kolom berjarak 8px, huruf 15px. Bulan yang terbuka berlatar penuh. Tombol panah berpindah pilihan, Escape menutup. |
| Pindah satu bulan | `.pager` | Di kanan judul. Di ponsel melayang di kiri bawah sebagai lingkaran 50px, supaya judulnya muat. |
| Tambah gambar | `.addphoto` | Kotak berikon gambar dengan tanda tambah, seukuran foto kecil di sebelahnya. Tepat setelah nama bulan di tampilan tahun, atau setelah foto terakhirnya. Hilang kalau bulan itu sudah punya 4 foto. |
| Daftar tanggal | `.datelist`, `.below` | Satu kotak tenang per bulan yang punya acara, hanya sedikit lebih terang dari panelnya, supaya yang menonjol tanggal dan namanya. Tanggalnya memakai lingkaran yang sama dengan tandanya di kalender, dan harinya ada di kanan. Di samping kalender, baris terbawah memudar selama masih ada lanjutannya. Tidak ada tombol untuk menggulir. |
| Lembar simpan | `#print`, `.format` | Tiga format dengan gambar kecil halaman aslinya, dan kalender di perangkat. Hasilnya ditulis di bawah pilihan. |
| Pintasan | `ACTIONS`, `.tip .act`, `kbd` | Nama tindakan dan tombolnya, di bawah tombol yang disorot, setelah 350 milidetik. Di menu foto hurufnya muncul di barisnya sendiri. |
| Kalender tahun | `.months`, `.days` | Nama bulan membuka bulannya, tanggal membuka lembar acara. Huruf hari ada di atas tanggal setiap bulan, di semua lebar layar. Di bawah 600px satu bulan satu tombol dengan nama tiga huruf, seperti di iPhone. |
| Nama di bawah tanggal | `.names`, `countHidden` | Paling banyak tiga baris di tampilan bulan, lebih sedikit di jendela yang pendek. Kalau tidak muat, baris terakhir menghitung sisanya, misalnya +3. Tulisan Cuti mengalah lebih dulu dan tidak dihitung, karena pitanya sudah menandainya. |
| Kalender bulan | `.sheet`, `.grid` | Seluruh kotak tanggal bisa diklik. Nama acara disembunyikan dari kotaknya kalau lebar kalender di bawah 640px. |
| Baris isian | `.rows`, `.row`, `.value` | Nama dan tanggal di lembar acara |
| Isi sebuah tanggal | `#notelist`, `.dayrow` | Satu bentuk baris untuk semuanya: ikon, nama, lalu keterangan di bawahnya. Urutannya selalu acara pengguna, hari libur, libur panjang. Tidak ada yang dibuka tutup, berapa pun isinya. Hanya acara yang bisa diklik, dan hanya acara yang bertulisan Ubah. Baris libur panjang menulis rentang dan tanggal cutinya. Lebih dari lima baris digulir di tempatnya sendiri. Di bawah isian dan dengan huruf lebih kecil, supaya tidak menyaingi Tambah acara. |
| Pemilih tanggal | `.picker`, `.pickdays` | Terbuka di bawah baris Tanggal. Hanya 2027, tanggal 44px, tombol panah berpindah tanggal |
| Tempat foto | `.placeholder` | Bulan tanpa foto. Seukuran dan sesudut dengan foto. Keduanya masuk 12px dari tepi kartu, 8px di ponsel. |
| Menu foto | `.menu`, `.more` | Tambah, jadikan pertama, hapus |
| Petunjuk pertama | `.coach` | Di atas foto pertama yang bisa digeser. Tidak menghalangi sentuhan, dan tidak pernah muncul lagi. |
| Kotak hover | `.tip` | Isi tanggal di tampilan tahun, dan pintasan sebuah tindakan di kedua tampilan. Hanya untuk kursor dan fokus keyboard. Hilang dengan Escape. |
| Pesan status | `.toast` | Kaca dengan ikon dan satu kalimat, di atas halaman dan di atas lembar yang terbuka. Letaknya di bawah tengah. Di bawah 1100px pesan naik ke atas tombol yang melayang di sana. Muncul setelah setiap tindakan yang selesai, memudar sendiri setelah 1,6 detik, sedikit lebih lama untuk kalimat panjang, dan tidak menghalangi klik. Pembaca layar mendengar teks yang sama dari `#live`. |
| Tambah acara | `#add` | Satu tombol, selalu di kanan bawah. Di ponsel, tampilan tahun memakainya selebar layar, dikurangi tombol Hari ini selama 2027. Di tampilan tahun yang lebar: kaki panel kanan, selebar panelnya. Di tampilan lain: melayang. Di tampilan bulan yang lebar tingginya di layar sama dengan di tampilan tahun, dan tidak menutupi tanggal: bulan lima minggu berakhir di atasnya, minggu keenam hanya berisi Minggu dan Senin. |
| Hapus acara dan foto | `#deletenote`, `#photodelete` | Tulisannya Hapus acara atau Hapus foto. Setelah ditekan baru muncul bahwa tombolnya perlu ditahan 2 detik: isian berjalan dari kiri dan teksnya menghitung mundur. Dilepas lebih awal, isian mundur dari titik terakhirnya, jadi klik singkat hanya mengisi sedikit, dan tulisannya kembali menjadi Hapus. Tulisan lama keluar ke atas sementara yang baru masuk dari bawah. Setelah tekan singkat, hitungannya tetap terlihat sampai 0,7 detik supaya sempat terbaca. Tidak ada tombol untuk membatalkan sesudahnya, jadi menahan adalah pengamannya. Enter atau Spasi bisa ditahan juga. Pembaca layar dan kontrol suara menekan tanpa menahan, jadi di sana muncul pertanyaan Hapus atau Batal. |
| Lembar acara | `.note` | Di tengah, atau lembar bawah di layar di bawah 600px |
| Pertanyaan | `.ask` | Sebelum menghapus atau membuang isian, dan setelah Export selesai. Solid, karena ada di atas kaca. |

## File cetak

Ukuran dalam milimeter ada di `FORMATS`. Ukurannya diperiksa lagi pada 24 Desember 2026, karena pemilik produk menilai ukuran sebelumnya (A3, 21 × 15 cm, dan kartu A6) masih aneh.

| Format | Halaman | Foto | Alasan |
|---|---|---|---|
| Dinding | 320 × 480 | Atas, 284 × 206 | A3+ adalah ukuran kalender foto dinding yang paling sering muncul di penjual Indonesia. Dasarnya kutipan hasil pencarian (Tokopedia, Lazada, BeeSmart), karena halamannya sendiri menolak dibaca. |
| Meja | 210 × 150 | Kiri, 92 × 125 | Ditulis sebagai ukuran A5 oleh [Uprint](https://uprint.id/cetak-custom/promosi/kalender/kalender-meja), [Primagraphia](https://www.primagraphia.co.id/product?p=115), [Bali Print Shop](https://www.baliprintshop.com/id/kalender-meja), dan [Cronos](https://cronosprinting.com/product/kalender/). |
| Meja kecil | 105 × 148 | Atas, 91 × 54 | [A6 tegak dengan spiral](https://uprint.id/cetak-custom/promosi/kalender/kalender-meja/kalender-meja-custom-a6-portrait). Menggantikan kartu lepas, yang jarang dijual. |

- Isi halaman hanya foto, nama bulan, angka, dan daftar pendek. Tidak ada garis, ikon, latar warna, atau angka hiasan.
- Tandanya sama dengan di layar. Daftar di bawah tanggal menjelaskan setiap tanda, jadi tidak perlu legenda.
- Tepi kertas putih di semua sisi. Percetakan tidak perlu bleed, dan spiral di atas tidak mengenai foto.
- Lingkaran dan angka terluar sejajar dengan tepi foto dan judul.
- Selalu ada tempat untuk 6 minggu, jadi letak tanggal sama di setiap halaman yang punya foto.
- Di bidang foto yang tegak, 2 atau 3 foto disusun ke bawah supaya wajah tidak terpotong. Urutannya tetap.
- Bulan tanpa foto memakai seluruh halaman untuk tanggal yang lebih besar.
- Daftar yang tidak muat mengecil sampai sekitar 85%. Setelah itu saran libur panjang dihilangkan lebih dulu, lalu hari libur, dan sisanya ditulis sebagai jumlah.

## Batas

- Kontras teks minimal 4,5:1, garis kontrol minimal 3:1.
- Target sentuh minimal 44px, kecuali tanggal di kalender setahun pada layar mulai 600px (minimal 24px). Kalau tinggi jendela kurang dari sekitar 780px, baris tanggalnya lebih pendek dari itu supaya kalender tetap satu layar. Tampilan bulan menyediakan tanggal yang sama dalam ukuran penuh.
- Tata letak berubah di 600, 760, 800, dan 1100px. Kalender mengikuti tinggi jendela mulai lebar 800px dan tinggi 560px. Di ponsel, kontrol melayang di bawah hanya kalau tinggi layar minimal 480px.
- Foto bergeser sekali saat petunjuk pertama muncul, 1,8 detik.
- Dari tahun ke bulan dan sebaliknya hanya tiga hal yang bergerak, 460 milidetik: kartunya berubah ukuran, nama bulan pindah ke tempat barunya, dan tombol Tambah acara menyusut atau melebar sambil ikon plusnya berputar setengah. Tombol itu tidak pernah hilang dari layar. Isi kartu memudar sebagai satu blok. Tanggal dan foto tidak bergerak sendiri-sendiri, karena saling melintas dan terlihat berantakan. Pindah dari bulan ke bulan tidak memakai transisi ini.
- Ganti bahasa memuat ulang dulu, seperti klik logo tetapi tanpa menggulir ke atas. Teks baru muncul setelah skeleton selesai.
- Kunjungan pertama dengan kalender kosong menampilkan panduan tiga langkah, satu per satu: tandai tanggal penting, tambah foto, lalu Export atau Share. Setiap langkah hanya punya judul, satu kalimat, dan tombolnya. Garis di atasnya terisi begitu langkah dikerjakan, lalu langkah berikutnya muncul. Langkah kedua dan ketiga bisa dilewati, dan panduan bisa ditutup. Setelah itu panduan tidak muncul lagi. Tidak ada acara contoh, supaya kalender hanya berisi tanggal milik penggunanya. Di layar di bawah 1100px panduan ada di atas kalender. Tombol Tambah acara tetap satu-satunya tombol hitam.
- Semua keadaan kosong memakai satu komponen (`blank()`): lembar kalender bertumpuk dengan tanda untuk isinya, satu judul tentang apa yang belum ada, dan paling banyak satu kalimat tentang langkah berikutnya. Dipakai di daftar acara, saringan orang, pencarian, lembar tanggal, dan lembar teman. Halaman link mati memakai gambar yang sama, dan tempat foto kosong memakai cetakan foto bertumpuk. Gambarnya dari bahan kalender sendiri, bukan ilustrasi umum, dan disembunyikan dari pembaca layar. Di panel kanan isinya berada di tengah kartu.
- Info tentang yang sedang berjalan di lembar Export berupa kartu di kaki lembar, terlihat tanpa menggulir. Judulnya menyebut apa yang terjadi, baris kedua sejauh mana atau apa yang perlu dilakukan. Yang sedang berjalan punya garis progres, yang menunggu pengguna punya ikon info, dan yang gagal punya tanda seru. Pesan gagal di tempat lain memakai tanda seru yang sama: kartu di halaman dan lembar Share, satu baris di bawah kolom isian.
- Klik logo memuat ulang tanggal dan foto, 1,1 detik. Cahaya melintas di logo, dan bagian lain menjadi skeleton di tempat yang sama persis, jadi tidak ada yang bergeser. Di tampilan bulan skeletonnya kisi penuh, tujuh petak sama besar di setiap baris, juga untuk hari kosong di awal dan akhir bulan.
- Kalau Kurangi Gerakan aktif, semuanya diam.
