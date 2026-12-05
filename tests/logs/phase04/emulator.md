# PHASE 04 H — emulatorda sinash (urinish bayoni)

Sana: 2026-12-05 · Muhit: konteyner, /dev/kvm YO'Q

```
$ ls /dev/kvm
ls: cannot access '/dev/kvm': No such file or directory

$ emulator -avd birga35 -accel off ...
ERROR | Software CPU emulation (-accel off) is not supported.
        A hardware CPU accelerator is required
        (or set ANDROID_I_WANT_MY_TCG=yes to force TCG software emulation).

$ ANDROID_I_WANT_MY_TCG=yes emulator -avd birga35 ...    # TCG bilan
boot_completed=1 | 981s                                   # 16 daqiqada yuklandi

$ adb install -r -t app-debug.apk
Performing Streamed Install
Success                                                   # ✅ O'RNATILDI

$ adb shell dumpsys package uz.birga.hamyon.debug
  uz.birga.hamyon.debug/uz.birga.hamyon.MainActivity filter ...
    Action: "android.intent.action.MAIN"
    Category: "android.intent.category.LAUNCHER"
  primaryCpuAbi=x86_64
  versionName=1.0-debug
  apkSigningVersion=2

$ adb shell am start -W -n uz.birga.hamyon.debug/uz.birga.hamyon.MainActivity
Error: Activity class {...} does not exist.                # ❌ system_server o'lgan

$ adb logcat -b crash
E AndroidRuntime: DeadSystemException: The system died;
                  earlier logs will point to the root cause
  (com.android.systemui, com.android.phone, permissioncontroller — hammasi)
```

## Xulosa

| Nima | Natija |
|---|---|
| Emulator va tizim obrazi o‘rnatildi (`android-35;google_apis;x86_64`) | ✅ |
| TCG (dasturiy) emulyatsiya bilan **yuklandi** (981 s) | ✅ |
| Debug APK **o‘rnatildi** (`Success`), x86_64, imzo v2, `1.0-debug` | ✅ |
| Launcher activity ro‘yxatdan o‘tdi (`dumpsys package` ko‘rsatadi) | ✅ |
| Ilovani **ISHGA TUSHIRISH** | ❌ |
| Native SQLite, kamera, WebView — **tekshirilmadi** | ❌ |

**Sabab:** konteynerda `/dev/kvm` yo‘q, ya‘ni apparat tezlatuvchi
mavjud emas. TCG rejimida Android freymvorki (`system_server`)
takroriy ravishda **o‘ladi** (`DeadSystemException`), shuning uchun
`am start` va `monkey` «Failed talking with activity manager» beradi.
`system_server` qayta ko‘tarilgandan keyin ham qisqa vaqtda yana
o‘ldi.

**Shuning uchun ilovaning native ishlashi bajarilgan deb
YOZILMAYDI.** HISOBOT-04.md ▸ 8 dagi «bajarilmagan» ro‘yxat kuchda.

**Nima isbotlandi:** APK haqiqiy Android 35 tizim obraziga
**o‘rnatiladi**, manifest va imzo to‘g‘ri, ABI mos, `applicationId`
va `versionName` kutilgandek — ya‘ni yig‘ish zanjiri (B va I
qismlari) ishlaydi.

**Nima kerak:** `/dev/kvm` bo‘lgan muhit (yoki haqiqiy telefon).
Shundan keyin tekshirilishi kerak bo‘lganlar — HISOBOT-04.md ▸ 8.
