# Fis SaaS API

Paket kapsaminda temel veritabani modeli, JWT tabanli kimlik dogrulama, muhasebeci panel API'leri ve mobil fis yukleme API'leri bulunur.

## Kurulum

```bash
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

## Auth Endpointleri

### Mali musavir girisi

`POST /api/auth/accountant/login`

```json
{
  "email": "musavir@example.com",
  "password": "sifre"
}
```

### Sirket mobil girisi

`POST /api/auth/company/login`

```json
{
  "client_code": "ABC-001",
  "password": "sifre"
}
```

Her iki endpoint basarili oldugunda JWT `token` ve temel kullanici bilgisini doner.

## Sirket ve Kota Endpointleri

Tum sirket yonetimi endpointleri musavir JWT tokeni ister:

`Authorization: Bearer <token>`

### Sirketleri listele

`GET /api/companies`

Musavire bagli sirketleri `allocated_quota`, `used_quota` ve `remaining_quota` bilgileriyle doner.

### Yeni sirket ekle

`POST /api/companies`

```json
{
  "company_name": "Nova Yazilim Ltd.",
  "vkn": "1234567890",
  "allocated_quota": 100
}
```

Basarili yanitta otomatik uretilen `client_code` ve musterilere iletilecek gecici sifre bilgisi bulunur.

### Kota ozeti

`GET /api/companies/quota-summary`

Musavirin toplam aylik kotasini, bu ay kullanilan toplam fis kotasini ve kalan kotayi doner.

## Web Dashboard

```bash
npm run web:dev
```

Dashboard musavir tokenini tarayicida `accountant_token` anahtarindan okur.

## Mobil Fis Endpointleri

Tum mobil fis endpointleri sirket JWT tokeni ister:

`Authorization: Bearer <token>`

### Fis gorseli yukle

`POST /api/receipts/upload`

`multipart/form-data` icinde `images` alani ile tekli veya coklu gorsel kabul eder.

### Aylik ozet

`GET /api/receipts/summary`

Giris yapan sirketin ilgili aya ait `Receipts` kayitlarindan fis sayisi, toplam gider ve toplam KDV bilgilerini doner.

## Fis Onay ve Export

Muhasebeci endpointleri musavir JWT tokeni ile calisir.

### Sirket fislerini listele

`GET /api/accountant/receipts?company_id=<company-id>`

Secilen sirketin ilgili aya ait fislerini doner.

### Manuel duzeltme

`PATCH /api/accountant/receipts/:receiptId`

Fis alanlarini gunceller.

### CSV export

- `GET /api/export/excel`
- `GET /api/export/luca`

## Gorsel Silme Politikasi

Sunucu baslarken `0 3 * * *` zamanlamasiyla Europe/Istanbul saat diliminde gunluk cron kurulur. `created_at` uzerinden 30 gunu gecmis ve `image_url` dolu fislerde yalnizca fiziksel gorsel silinir, `Receipts.image_url` alani `null` yapilir.

## UI-API-DB Debug Smoke Check

API ve web server ayakta iken, temel muhasebeci akis ve filtre davranisini dogrulamak icin:

```powershell
$base = "http://localhost:3000"
$login = Invoke-RestMethod -Uri "$base/api/auth/accountant/login" -Method Post -ContentType "application/json" -Body (@{ email = "demo@fiss.test"; password = "Demo12345" } | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.token)" }
$companyId = (Invoke-RestMethod -Uri "$base/api/companies" -Headers $headers).companies[0].id
$month = (Get-Date).ToString("yyyy-MM")

Invoke-RestMethod -Uri "$base/api/accountant/receipts?company_id=$companyId&month=$month&page=1&limit=20" -Headers $headers
Invoke-RestMethod -Uri "$base/api/accountant/receipts?company_id=$companyId&month=$month&low_confidence=true&page=1&limit=100" -Headers $headers
Invoke-RestMethod -Uri "$base/api/accountant/receipts?company_id=$companyId&month=$month&missing_kdv=true&page=1&limit=100" -Headers $headers
Invoke-RestMethod -Uri "$base/api/accountant/receipts/overview?company_id=$companyId&month=$month" -Headers $headers
Invoke-RestMethod -Uri "$base/api/accountant/receipts/kdv-summary?company_id=$companyId&month=$month" -Headers $headers
```

Beklenen kontrol:

- `low_confidence=true` sonucunda `tax_amount <= 0` veya `tax_rate <= 0` kayit olmamali.
- `missing_kdv=true` sonucunda sadece KDV eksik kayitlar donmeli.
