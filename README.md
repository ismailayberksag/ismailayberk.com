# ismailayberk.com

Kişisel landing page — Astro 5, statik çıktı, harici JS kütüphanesi yok.

## Geliştirme

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # çıktı: dist/
```

## Yapı

| Dosya | Ne işe yarar |
|---|---|
| `src/i18n.ts` | **Tüm metinler (TR + EN)**, projeler, deneyim, yetenekler, linkler. İçerik değişikliği için sadece burayı düzenle. |
| `src/components/Home.astro` | Sayfanın bölümleri (hero, hakkımda, deneyim, projeler, yetkinlikler, iletişim) |
| `src/layouts/Base.astro` | `<head>`: SEO, Open Graph, hreflang, JSON-LD |
| `src/scripts/scene.ts` | Hero: piksel-art oda sahnesi ve monitöre zoom |
| `src/scripts/pixel.ts` | Karakter sprite, renkler, proje küçük resimleri |
| `src/scripts/main.ts` | Scroll animasyonları, menü, e-posta kopyalama |
| `src/styles/global.css` | Tüm stiller (renkler en üstte `:root` içinde) |

Rotalar: `/` Türkçe, `/en/` İngilizce.

## Yayınlama (Cloudflare Pages / Vercel / Netlify)

1. Projeyi bir GitHub reposuna gönder.
2. Platformda "New project" → repoyu seç.
   - Build command: `npm run build`
   - Output directory: `dist`
3. Custom domain olarak `ismailayberk.com` (ve `www`) ekle, platformun verdiği DNS kayıtlarını domain sağlayıcına gir.

## Tombala

- Yerel oyun: `npm run dev` ile Astro'yu calistir ve `/tombala` adresini ac. Redis degiskenleri tanimli olmadiginda gelistirme sunucusu odalari bellekte tutar.
- Oyun testleri (Node.js 22.18+): `node --test tests/tombala.test.mjs`
- Vercel'de ortak oda durumu icin Upstash Redis bagla. `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN` veya `KV_REST_API_URL` ve `KV_REST_API_TOKEN` tanimla. Preview ve Production odalari varsayilan olarak ayri tutulur.
