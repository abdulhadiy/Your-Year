# Your Year, rombak UI: spesifikasi produk

> Sudah tidak berlaku sejak 24 Desember 2026: produknya sekarang kalender digital dua langkah tanpa motif, cetak, dan pemesanan. Lihat README.md di akar repo.

Date: 2026-12-24
Status: disetujui 2026-12-24
Surfaces: multi-screen-ui

Ditulis dari prototipe yang sudah ada, karena repo ini belum punya spesifikasi produk. Rombakan ini mengubah tampilan dan cara pakai. Barang, harga, dan data tidak berubah.

## Untuk siapa

Keluarga di Indonesia yang ingin kalender cetak 2027 berisi tanggal dan foto mereka sendiri.

## Yang harus tetap ada

- Tiga langkah: tanggal, desain, pesanan. Lalu halaman selesai.
- Tanda tanggal lewat kalender setahun atau diketik. Nama acara maksimal 28 karakter.
- Dua barang: Kalender Dinding (A3, Rp 189.000) dan Kalender Meja (21 × 15 cm, Rp 129.000), jumlah sampai 20.
- Enam motif: Angka, Kawung, Truntum, Ceplok, Mega Mendung, Lurik.
- Sampai 4 foto per bulan, ditambah foto untuk semua bulan. Susunan dan posisi terpisah untuk dinding dan meja. Hapus dan kembalikan foto. Geser langsung atau lewat penggeser.
- Hari libur nasional, cuti bersama, dan Minggu merah.
- Bahasa ID dan EN. Bahasa cetak tercantum di pesanan.
- Langkah desain tidak menampilkan harga.
- Tanggal, desain, dan foto tersimpan di browser. Tidak ada yang diunggah.
- Satu file `index.html` tanpa instalasi atau internet.

## Selesai kalau

1. Semua layar mengikuti spesifikasi UX.
2. Di ponsel, kalender tetap terlihat saat foto atau motif diubah.
3. Semua pemeriksaan di `npm test` lolos. Tes boleh disesuaikan dengan tata letak baru, tetapi pemeriksaannya tidak dikurangi.
