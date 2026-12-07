markdown
# Pulau Si Ling: Turnamen Enam Seni

## Ringkasan
Game browser 2D pixel art 16-bit, terinspirasi Doodle Champion Island Games,
bertema Khong Hu Cu dengan hewan-hewan mistis. Pemain menjelajahi pulau,
ngobrol dengan NPC, lalu menantang para juara di mini-game olahraga.

## Teknologi (bisa diganti)
- TypeScript + Phaser 3 + Vite, tanpa backend
- Grafis sementara: sprite placeholder yang dibuat lewat kode (bentuk
  sederhana berwarna), supaya mudah diganti aset asli nanti
- Semua teks game berbahasa Indonesia, disimpan di satu file i18n
- Nama file, class, dan variabel memakai bahasa Inggris

## Tokoh dan dunia
- Pemain: Xiao Li, ikan koi kecil yang bermimpi jadi naga (legenda koi
  melompati Gerbang Naga). Di darat ia bergerak dalam gelembung air kecil.
- Pulau Si Ling dijaga empat hewan suci (Si Ling). Di puncaknya ada
  kuil-akademi tempat para juara berkumpul.
- Empat tim/wilayah:
  - Naga (Long): hijau-biru, hutan bambu dan sungai
  - Burung Hong (Fenghuang): merah-emas, taman dan bukit bunga
  - Kura-kura (Gui): hitam-ungu, pesisir dan rawa
  - Qilin: kuning-putih, padang rumput dan gerbang kuil

## Alur dan progres
- Harmoni pulau terganggu, Lima Kebajikan (Wu Chang: Ren, Yi, Li, Zhi, Xin)
  tercerai-berai. Tiap kemenangan mini-game menambah poin satu kebajikan.
- Kelima kebajikan penuh -> Gerbang Naga terbuka -> Xiao Li jadi naga.
- Progres disimpan di localStorage.

## Mini-game (satu scene per game, kontrol cukup 1-2 tombol)
- Li (Ritual): bertukar salam dan etiket bolak-balik, tiap gerakan harus
  dibalas dengan tepat (versi tenis meja)
- Mendaki Gunung Tai: menapaki tangga batu sambil menghindari rintangan
- Yu (Kereta): balap kereta yang ditarik makhluk mistis
- Yue (Musik): game ritme dengan guqin dan lonceng perunggu
- Pengembaraan Kongzi: lari jarak jauh antarnegeri dengan meter stamina
- Cuju: sepak bola kuno Tiongkok, permainan tim
- She (Memanah): mengatur angin dan ketenangan; ada ungkapan bahwa kalau
  panah meleset, periksa diri sendiri
- Bonus: Kaligrafi (urutan dan irama goresan), Hitung (teka-teki sempoa
  dan tongkat hitung)

## NPC hewan mistis
- Xiezhi: wasit, mendeteksi kebohongan
- Pixiu: pedagang di toko pulau
- Baize: pustakawan yang tahu segalanya
- Shishi (singa penjaga): penjaga gerbang tiap wilayah

## Ekstra
- Mode dua pemain untuk Li dan Cuju
- Rahasia: ruang kitab Si Shu, kolam tempat koi tua memberi petuah

## Aturan penting
- Kongzi hanya boleh muncul sebagai suara atau siluet guru, tidak pernah
  sebagai karakter yang bisa dimainkan.
- Pakai simbol dan istilah Khong Hu Cu dengan hormat dan akurat. Jangan
  mengarang ritual. Beri komentar TODO(review-matakin) pada teks atau
  simbol keagamaan supaya bisa ditinjau pemuka atau pemerhati Khong Hu Cu.
- Semua mini-game memakai interface bersama (start, update, result) supaya
  cabang baru mudah ditambah.
- Jangan tambah dependensi selain Phaser, Vite, dan TypeScript tanpa izin.
- Jangan lapor "selesai" kalau build atau tes masih gagal.
