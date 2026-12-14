# HANDOFF — AllWallet

**PHASE 06.1F.5** · [PR #47](https://github.com/shogoyos-dotcom/birga/pull/47) ochiq. Avval [STATUS](STATUS.md), [TOKEN_RULES](TOKEN_RULES.md), [DATA_SAFETY](DATA_SAFETY.md).

[Qo‘llanmalar](localization/USER-GUIDE-PACKETS.md) 20/20. [UI auditi](localization/LOCALIZATION-STATUS.md) bo‘yicha qoralamalar va eski qaydlarni mazmunan tekshiring. Qayta tekshirmasdan xesh yangilamang. 17 til QA rejimida qolsin.

[Sinov sozlamalari](../tests/upgrade-release.json) 515 → 516. [Dalillar](../screenshots/phase06.1F.5/). Yangi buildda target.commit va target.sha256 ni olib tashlang. Ular faqat imzolangan oldingi commitni qayta sinash uchun. Teg, baseline, versiyalar va tillarni moslang. Faqat muvaffaqiyatli CI artefaktini [doimiy kalit](DEBUG-BACKUP-RESTORE.md) bilan imzolang. APK va SHA-256 ni alohida GitHub QA pre-release ga yuklang. Imzoli yangilanish majburiy.

Xiaomi sinovi faqat alohida QA profilida. Production, haqiqiy hisoblar, main va Play taqiqlangan.
