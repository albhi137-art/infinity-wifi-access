# Infinity WiFi Access

MikroTik Hotspot-এর জন্য live-camera QR scanner।

## Render settings

- Build command: `npm install`
- Start command: `npm start`

Environment variables:

- `QR_SECRET` = দোকানের স্থায়ী QR-এর secret text
- `HOTSPOT_USER` = MikroTik Hotspot user
- `HOTSPOT_PASSWORD` = MikroTik Hotspot password

## MikroTik

1. Hotspot user profile-এ Session Timeout `00:10:00`
2. Server Profile > Login By-এ `HTTP PAP` চালু করুন
3. `Cookie`, `MAC Cookie`, `Trial` বন্ধ রাখুন
4. Render domain এবং `unpkg.com` Walled Garden-এ allow করুন
5. `hotspot/login.html`-এর `YOUR-RENDER-SERVICE` বদলে আপনার Render service domain দিন
6. পরিবর্তিত `login.html` MikroTik-এর `hotspot` folder-এ upload করুন

## গুরুত্বপূর্ণ সীমাবদ্ধতা

এই সহজ সংস্করণে shared Hotspot username/password server response দিয়ে browser-এ পাঠানো হয়।
এটি ছোট দোকানের জন্য কাজ করবে, কিন্তু উচ্চ নিরাপত্তার সমাধান নয়।
পরের উন্নত সংস্করণে RouterOS API/VPN বা একবার ব্যবহারযোগ্য credential ব্যবহার করা উচিত।
