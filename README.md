# SafeHer / MCED Women Safety – Complete Project

This archive contains two separate applications:

- `WomenSafetyApp/` – Expo React Native mobile app
- `MCED-WomenSafety/mced-backend/` – Node.js, Express and MongoDB backend

## 1. Backend setup

Open a terminal:

```bash
cd MCED-WomenSafety/mced-backend
npm install
cp .env.example .env
```

Edit `.env` and set:
- `MONGO_URI`: your MongoDB Atlas connection string (use your own database username/password)
- `JWT_SECRET`: a long random secret, not a password you use elsewhere

In MongoDB Atlas, add your current public IP to Network Access while developing. Never share your `.env` file or connection string.

Start backend:

```bash
npm run dev
```

Expected output:

```text
MongoDB Connected Successfully
Server running on port 5000
```

Test in a browser on the Mac: `http://localhost:5000/`
Expected JSON: `{"message":"MCED Women Safety API is running"}`

## 2. Frontend setup

Open a second terminal:

```bash
cd WomenSafetyApp
npm install
```

Find your Mac's Wi-Fi IP:

```bash
ipconfig getifaddr en0
```

Open `src/config.js` and replace `192.168.1.100` with that IP. Keep `:5000/api` at the end. Example:

```js
export const API_BASE_URL = 'http://172.16.12.99:5000/api';
```

Make sure your phone and Mac are on the same Wi-Fi. Start Expo:

```bash
npx expo start -c
```

Scan the QR code using Expo Go.

## 3. Main API routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/contacts` (Bearer token required)
- `POST /api/contacts` (Bearer token required)
- `PUT /api/contacts/:id` (Bearer token required)
- `DELETE /api/contacts/:id` (Bearer token required)
- `POST /api/sos` (Bearer token required)
- `POST /api/mced/event` (Bearer token required)

## 4. Important prototype limitations

- SOS requests are stored in MongoDB. This starter does **not** send SMS, WhatsApp, phone calls, or police dispatch. Add and test an approved messaging provider before relying on it.
- MCED screen reads the phone accelerometer while the screen is open. The threshold is a demo value, not a validated emergency detector. It can create false alarms and does not run in the background.
- Location is requested only when the user confirms an SOS. Location permission may be denied.
- Nearby police station discovery, background location, contact import, push notifications, and automatic dispatch require additional integrations and real-device testing.
- Do not use this prototype as the sole means of emergency protection.

## 5. Folder structure

```text
WomenSafety_Complete_Project/
├── WomenSafetyApp/
│   ├── App.js
│   ├── app.json
│   └── src/
│       ├── components/
│       ├── screens/
│       ├── services/
│       └── config.js
└── MCED-WomenSafety/
    └── mced-backend/
        ├── src/
        │   ├── config/
        │   ├── controllers/
        │   ├── middleware/
        │   ├── models/
        │   └── routes/
        ├── .env.example
        └── package.json
```
