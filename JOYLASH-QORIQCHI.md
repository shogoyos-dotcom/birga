# Joylash qo‘riqchisi — testlar yiqilsa jonli ilova yangilanmasin

> PHASE 03.5. **Hozir yoqilmagan**: production sozlamalariga
> foydalanuvchining ruxsatisiz tegilmaydi (`AGENTS.md` ▸ «0.0»).

## Hozir qanday

GitHub Pages **klassik** rejimda: `main` branchga push bo‘lishi bilan
sahifa bir-ikki daqiqada yangilanadi. CI (`tests.yml`) ham shu paytda
ishlaydi, lekin **joylashni kutib turmaydi** — ya‘ni test yiqilsa ham
jonli ilova allaqachon yangilangan bo‘ladi.

```
push → main ─┬─→ Pages joylaydi   (darhol, tekshirmasdan)
             └─→ tests.yml        (natija keyin keladi)
```

## Qanday bo‘lishi kerak

```
push → main → tests.yml (48 to‘plam) ──✅──→ Pages joylaydi
                          └────────────❌──→ JOYLANMAYDI,
                                            jonli ilova oldingidek qoladi
```

## Yoqish (foydalanuvchi o‘zi bajaradi, 2 qadam)

1. **Fayl nomini o‘zgartirish** — GitHub faqat `.yml` ni ishga tushiradi:

   ```bash
   git mv .github/workflows/joylash.yml.namuna .github/workflows/joylash.yml
   git commit -m "Joylash qo'riqchisini yoqish"
   ```

2. **GitHub ▸ Settings ▸ Pages ▸ Build and deployment ▸ Source** ni
   «Deploy from a branch» dan **«GitHub Actions»** ga o‘tkazish.

Shundan keyin joylash faqat `joylash.yml` orqali bo‘ladi va u
`tests.yml` dan o‘tmaguncha ishlamaydi.

## Nega ikkinchi qadam shart

Pages «branchdan joylash» rejimida turganda **har qanday** push
joylanadi — workflow uni to‘sa olmaydi. Ya‘ni birinchi qadamning o‘zi
yetarli emas: ikkita joylash yo‘li paydo bo‘lib, qo‘riqchi chetlab
o‘tilardi.

## Nimani tekshiradi

| Qadam | Nima |
|---|---|
| `tests.yml` | HTML ichidagi JS sintaksisi, `boot-xavfsizligi.py`, lug‘at takrorlari, 48 ta brauzer/baza to‘plami |
| `tools/build.py --check` | ildizdagi `index.html` va `app.<hash>.*` **manbaga mos** (qo‘lda tahrirlanmagan) |
| `tools/csp-hash.py --check` | CSP qat‘iy: `script-src` va `style-src` da `unsafe-inline` yo‘q, inline skript qolmagan |

## Qaytarish

Qo‘riqchi xalaqit bersa: Source ni yana «Deploy from a branch» ga
qaytarish va `joylash.yml` ni `.namuna` nomiga qaytarish yetarli.
Ilovaning o‘z kodiga tegilmaydi.

## Yoqilmaguncha nima qilish kerak

Hozircha **qo‘lda tartib**: `main` ga birlashtirishdan oldin
`cd tests && ./run.sh` yurgizilib, natija yashil bo‘lishi
tekshiriladi. PR da `tests.yml` natijasini ham ko‘rish mumkin —
qizil bo‘lsa birlashtirilmaydi.
