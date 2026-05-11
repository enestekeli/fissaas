# LedgerScan Pro — Mobile App (Expo / React Native)

Şirketlerin fiş tarayıp mali müşavirlerine gönderdiği mobil uygulama.

---

## Backend

Tüm iş mantığı backend API üzerinde. Backend zaten çalışıyor, mobile sadece REST API tüketiyor. Veritabanına doğrudan erişim YOK.

**API Base URL:** `http://localhost:3000` (geliştirme), prod'da sunucu adresi.

---

## API Endpoint'leri (Mobilin Kullandığı)

### 1. Şirket Girişi
```
POST /api/auth/company/login
Content-Type: application/json

Body:
{
  "client_code": "A1B2C3",
  "password": "sifre123"
}

Response 200:
{
  "token": "jwt...",
  "user": {
    "id": "uuid",
    "accountant_id": "uuid",
    "company_name": "Ahmet Şahin Nakliyat",
    "vkn": "1234567890",
    "client_code": "A1B2C3",
    "mobile_username": "A1B2C3",
    "allocated_quota": 50,
    "used_quota": 45
  }
}
```

### 2. Aylık Özet + Detay (Home + Finansal Özet ekranları)
```
GET /api/receipts/summary
Authorization: Bearer <jwt>

Response 200:
{
  "receipt_count": 45,
  "total_expense": 42500.00,
  "total_tax": 7650.00,
  "previous_month_count": 33,
  "budget": {
    "allocated": 50,
    "used": 45,
    "remaining": 5,
    "percent": 90
  },
  "recent_receipts": [
    {
      "id": "uuid",
      "category": "Akaryakıt",
      "vendor_vkn": "1234567890",
      "receipt_date": "2023-10-12T00:00:00.000Z",
      "receipt_no": "FIS-001",
      "total_amount": 850.00,
      "tax_amount": 153.00,
      "status": "approved"
    }
  ],
  "category_breakdown": [
    { "category": "Yemek", "total": 15420, "tax": 2775, "count": 18, "percent": 36 },
    { "category": "Akaryakıt", "total": 12800, "tax": 2304, "count": 12, "percent": 30 }
  ]
}
```

### 3. Şirket Profili + Müşavir Bilgisi
```
GET /api/companies/me
Authorization: Bearer <jwt>

Response 200:
{
  "company": {
    "id": "uuid",
    "company_name": "Ahmet Şahin Nakliyat",
    "vkn": "1234567890",
    "client_code": "A1B2C3",
    "allocated_quota": 50,
    "used_quota": 45,
    "is_active": true
  },
  "accountant": {
    "name": "Mali Müşavir A.Ş.",
    "email": "musavir@firma.com"
  }
}
```

### 4. Şifre Değiştirme
```
PATCH /api/companies/me/password
Authorization: Bearer <jwt>
Content-Type: application/json

Body:
{
  "current_password": "eskiSifre",
  "new_password": "yeniSifre123"
}

Response 200:
{ "message": "Sifre basariyla guncellendi." }
```

### 5. Fiş Yükleme (Kamera)
```
POST /api/receipts/upload
Authorization: Bearer <jwt>
Content-Type: multipart/form-data

Field: images (file, max 20, max 10MB each, only image/*)

Response 201:
{
  "message": "Fisiniz basariyla muhasebeye iletildi!",
  "files": [
    { "original_name": "fis.jpg", "image_url": "http://..." }
  ]
}
```

---

## Auth Yönetimi

- Login'den gelen `token` JWT'dir.
- Tüm isteklerde: `Authorization: Bearer <token>`
- Token'ı `expo-secure-store` ile sakla (iOS Keychain / Android Keystore).
- 401 dönerse login sayfasına yönlendir.
- Token expire süresi backend `.env`'de `JWT_EXPIRES_IN` ile tanımlı.

---

## Ekranlar

Tasarım referansları `stitch_b2b_receipt_scanner_login/` klasöründe. Her ekranın `.html` dosyası var, `.png` screenshot'ı da var.

### Ekran 1: Giriş (`giri_yap_glass_ledgerscan_pro/`)
- Logo/ikon (wallet icon)
- "Hoş Geldiniz" başlık
- Müşteri Kodu input (12 haneli, uppercase)
- Şifre input (toggle visibility)
- "Beni hatırla" checkbox
- "Şifremi Unuttum" link
- "Giriş Yap" butonu (indigo gradient)
- Alt: "256-bit SSL Secured" yazısı

### Ekran 2: Ana Sayfa (`ana_sayfa_glass_ledgerscan_pro/`)
- Üst bar: Kullanıcı adı + bildirim zili
- 3 özet kartı:
  - Bu Ay Yüklenen Fiş (sayı + trend oku)
  - Toplam KDV (tutar)
  - Toplam Gider (tutar + bütçe %)
- Son İşlemler listesi (2-3 son fiş)
- Yapay Zeka Analizi kartı (opsiyonel / placeholder)
- Alt navigasyon: Dashboard | Kamera (ortada büyük) | Ayarlar

### Ekran 3: Finansal Özet (`finansal_zet_glass_ledgerscan_pro/`)
- Ay seçici (chevron sol/sağ ile ay değiştirme)
- Kategori filtre chip'leri (Tümü, Yemek, Akaryakıt, Ofis, Yazılım)
- Büyük kart: Toplam Harcama + Bütçe progress bar
- Kategori dağılım listesi (ikon, isim, tutar, %, progress bar)
- Alt navigasyon

### Ekran 4: Ayarlar (`ayarlar_glass_ledgerscan_pro/`)
- Profil header (avatar + şirket adı + "Premium Üye" badge)
- Ayarlar listesi:
  - Şifre Değiştir → modal/açılır
  - Müşavire Ulaş → mailto: link
  - Kullanım Koşulları → static metin
- Çıkış Yap butonu (kırmızı)
- Alt navigasyon

### Ekran 5: Kamera (orta FAB butonu)
- `expo-camera` ile tam ekran kamera
- Çekim butonu (ortada büyük daire)
- Çoklu çekim desteği (arka arkaya)
- Galeriden seçim butonu
- Yükleme progress/animasyonu
- Başarılı yükleme toast'ı

---

## Tasarım Sistemi (Precision Glass)

`stitch_b2b_receipt_scanner_login/precision_glass/DESIGN.md` dosyasında tam tanım var. Özet:

| Özellik | Değer |
|---|---|
| **Arka plan** | `#13131b` koyu navy, köşelerde blur radyal gradient'ler |
| **Kartlar** | `rgba(31,31,39,0.4-0.7)` + `backdrop-blur(24px)` + 1px white border |
| **Primary** | Indigo: `#C0C1FF` |
| **Secondary** | Teal: `#4FDBC8` |
| **Error** | `#FFB4AB` |
| **Yazı rengi** | `#E4E1ED` (on-surface), `#C7C4D7` (variant) |
| **Font-heading** | Plus Jakarta Sans (600-700) |
| **Font-body** | Hanken Grotesk (400) |
| **Font-data** | Geist (500, monospace hissi) |
| **Kart radius** | 24px |
| **Buton/input radius** | 12px |
| **İkonlar** | Material Symbols Outlined |

React Native'de glassmorphism için `@react-native-community/blur` veya `expo-blur` kullan.

---

## Tech Stack Önerisi

```
expo: ~52.0.0
expo-camera: ~16.0.0
expo-secure-store: ~14.0.0
expo-router: ~4.0.0
expo-blur: ~14.0.0
react-native: 0.76.x
zustand: ^5.0.0          (state: token, user, summary data)
```

---

## Proje Yapısı

```
mobile/
├── README.md              ← bu dosya
├── app.json               ← Expo config
├── package.json           ← bağımlılıklar
├── tsconfig.json
├── src/
│   ├── api/
│   │   ├── types.ts       ← API response/request tipleri (HAZIR)
│   │   └── client.ts      ← fetch wrapper, auth header (HAZIR)
│   ├── store/
│   │   └── auth.ts        ← Zustand: token, user, login/logout
│   ├── hooks/
│   │   └── useSummary.ts  ← /summary verisini çeken hook
│   └── app/               ← Expo Router sayfaları
│       ├── _layout.tsx
│       ├── login.tsx
│       ├── (tabs)/
│       │   ├── _layout.tsx
│       │   ├── index.tsx       ← Dashboard
│       │   ├── summary.tsx     ← Finansal Özet
│       │   └── settings.tsx    ← Ayarlar
│       └── camera.tsx          ← Kamera (modal)
└── stitch_b2b_receipt_scanner_login/  ← tasarım referansları
```

---

## Önemli Notlar

- Tüm tutarlar **TL** cinsinden, backend'den number olarak geliyor.
- `category_breakdown` zaten `percent` hesaplanmış geliyor, tekrar hesaplamana gerek yok.
- `recent_receipts` en fazla 10 kayıt döner, `receipt_date` ISO string.
- Kategori isimleri Türkçe: "Yemek", "Akaryakıt", "Ofis", "Yazılım", "Kırtasiye" vb.
- `status`: "pending" | "approved" | "rejected"
- Şifre değiştirirken `new_password` min 8, max 64 karakter.
- Müşteri kodu (`client_code`) case-insensitive, backend uppercase çeviriyor.
