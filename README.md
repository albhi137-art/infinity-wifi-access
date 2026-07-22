# Infinity WiFi Access V2

## Render

Build command:

```text
npm install
```

Start command:

```text
npm start
```

Environment variables:

- `QR_SECRET`
- `HOTSPOT_USER`
- `HOTSPOT_PASSWORD`
- `ADMIN_KEY`

Dashboard:

```text
https://infinity-wifi-access.onrender.com/admin
```

## MikroTik

1. Hotspot User Profile: `Session Timeout = 00:10:00`
2. `Add MAC Cookie` বন্ধ
3. Server Profile > Login:
   - `HTTP PAP` চালু
   - `Cookie`, `MAC Cookie`, `Trial` বন্ধ
4. Walled Garden-এ allow:
   - `infinity-wifi-access.onrender.com`
   - `unpkg.com`
5. `hotspot/login.html` MikroTik-এর `hotspot` folder-এ replace করুন।

## বাস্তব নিরাপত্তা সীমাবদ্ধতা

এই deployable সংস্করণ shared Hotspot user ব্যবহার করে। Render থেকে সরাসরি RouterOS API চালাতে হলে
router-কে Render server থেকে নিরাপদভাবে পৌঁছানো যেতে হবে—যেমন VPN, public routable IP, বা নিরাপদ tunnel।
RouterOS API সরাসরি Internet-এ খুলে দেওয়া উচিত নয়।

স্থায়ী QR-এর ছবি তুলে অন্য স্ক্রিনে দেখিয়ে live camera দিয়ে scan করা প্রযুক্তিগতভাবে সম্ভব।
এটি আটকাতে rotating QR বা দোকানের local presence verification দরকার।
