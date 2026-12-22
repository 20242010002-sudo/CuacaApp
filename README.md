<div align="center">

# ☀️ CuacaApp

**Prakiraan cuaca kota favorit Anda, dalam satu tampilan yang sederhana.**

Dibuat dengan React Native dan Expo, menggunakan data cuaca Open-Meteo.

![Pratinjau ilustratif layar pencarian dan detail CuacaApp](assets/readme-preview.svg)

[Mulai menjalankan aplikasi](#menjalankan-aplikasi) · [Fitur](#fitur) · [Teknologi](#teknologi)

</div>

> **Catatan pratinjau:** Gambar di atas adalah ilustrasi antarmuka berdasarkan desain aplikasi, bukan tangkapan layar dari emulator.

## Tentang aplikasi

CuacaApp membantu Anda mencari kota dan melihat kondisi serta prakiraan cuacanya. Simpan kota favorit untuk akses cepat; pengaturan satuan suhu dan daftar favorit disimpan secara lokal di perangkat.

## Fitur

- **Pencarian kota** melalui Open-Meteo Geocoding API dengan nama kota dan wilayah.
- **Kota favorit** tersimpan di AsyncStorage, disegarkan ketika kembali ke layar pencarian, serta dapat dihapus langsung.
- **Cuaca terkini** meliputi kondisi, suhu, suhu terasa, kelembapan, dan kecepatan angin.
- **Satuan °C/°F** yang berlaku untuk suhu saat ini serta prakiraan per jam dan harian, dengan preferensi tersimpan di perangkat.
- **Prakiraan per jam** untuk 24 jam ke depan, termasuk ikon kondisi cuaca dan peluang hujan.
- **Prakiraan 7 hari**, berikut suhu minimum/maksimum dan waktu matahari terbit/terbenam.
- **Tarik untuk memperbarui** data cuaca dan aksi untuk membagikan ringkasan cuaca.
- **State antarmuka** untuk memuat data, kegagalan jaringan, dan hasil pencarian kosong.

## Menjalankan aplikasi

### Prasyarat

- Node.js dan npm.
- Expo Go yang sesuai dengan versi Expo SDK proyek, atau emulator/perangkat Android/iOS.

### Instalasi

Buka terminal pada folder `CuacaApp`, lalu jalankan:

```bash
npm install
npx expo start
```

Setelah Metro Bundler berjalan, pindai QR code dengan Expo Go atau pilih emulator yang tersedia. Pastikan perangkat memiliki koneksi internet untuk mengakses API Open-Meteo.

### Pemeriksaan kode

```bash
npx expo lint
```

## Teknologi

- React Native `0.88` · React `19`
- Expo SDK `58`
- React Navigation Native Stack `7`
- `@react-native-async-storage/async-storage` untuk favorit dan preferensi satuan
- Open-Meteo Geocoding API dan Forecast API

Open-Meteo digunakan tanpa API key untuk endpoint publik yang dipakai aplikasi ini. Ketersediaan layanan dan batas penggunaan mengikuti kebijakan Open-Meteo.

## Struktur proyek

```text
CuacaApp/
├── App.js                 # NavigationContainer dan native stack
├── screens/
│   ├── CariKota.js        # Pencarian kota dan daftar favorit
│   └── Cuaca.js           # Kondisi dan prakiraan cuaca
├── assets/
│   └── readme-preview.svg # Ilustrasi tampilan untuk README
├── app.json
└── package.json
```

## Sumber data

- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [Open-Meteo Forecast API](https://open-meteo.com/en/docs)
