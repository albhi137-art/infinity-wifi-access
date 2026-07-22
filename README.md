# Infinity WiFi Access Final

এই সংস্করণে সব web file root folder-এ রাখা হয়েছে, যাতে GitHub browser upload-এ folder বাদ না পড়ে।

## GitHub upload

ZIP extract করার পরে সব ফাইল একসাথে repository-তে upload করুন।

## Render

- Build command: `npm install`
- Start command: `npm start`

Environment variables:

- `QR_SECRET`
- `HOTSPOT_USER`
- `HOTSPOT_PASSWORD`
- `ADMIN_KEY`

## Test URLs

- Home: `https://infinity-wifi-access.onrender.com/`
- Health: `https://infinity-wifi-access.onrender.com/health`
- Admin: `https://infinity-wifi-access.onrender.com/admin`

## MikroTik

1. `hotspot-login.html` ফাইলটির নাম বদলে `login.html` করুন।
2. MikroTik Files > hotspot folder-এর পুরোনো `login.html` backup রাখুন।
3. নতুন `login.html` upload করুন।
4. Server Profile > Login By:
   - HTTP PAP চালু
   - Cookie, MAC Cookie, Trial বন্ধ
5. User Profile:
   - Session Timeout `00:10:00`
   - Add MAC Cookie বন্ধ
6. Walled Garden-এ allow করুন:
   - `infinity-wifi-access.onrender.com`
   - `unpkg.com`

## QR text

QR-এর ভেতরে Render-এর `QR_SECRET` value-টাই থাকবে।
