# Qishloq Futbol Turniri Platformasi

Qishloq futbol turniri uchun **mobile-first (iOS 27 / Telegram uslubidagi)** minimalistik veb-platforma.

## Imkoniyatlar
- **Bosh sahifa**: Jonli o‘yin (yoki bo‘lmayotgan bo‘lsa — keyingi o‘yin va teskari sanoq), qisqa statistika, guruh bosqichi jadvali, yaqin o‘yinlar, to‘p urarlar va eng ko‘p gol urgan jamoalar.
- **O‘yinlar**: Keyingi o‘yinlar, bo‘lib o‘tgan o‘yinlar va barcha o‘yinlar **sanasi bo‘yicha** guruhlangan holda. Har bir o‘yinni bosganda batafsil oyna (gol mualliflari, daqiqalar, kartochkalar, maydon).
- **Guruhlar va Pley-off**: 4 ta guruh (19 jamoa), har guruhdan eng yaxshi **2 ta jamoa** chiqadi. Pley-off **bitta o‘yindan** iborat (Chorak final → Yarim final → 3-o‘rin va Final).
- **Statistika**: To‘p urarlar ro‘yxati, eng ko‘p gol urgan jamoalar va eng yaxshi himoya reytingi.
- **Turnir haqida**: Qoidalar, format, guruh tarkiblari va tashkilotchi bilan aloqa.
- **Admin panel (`/admin`)**:
  - Tashriflar statistikasi (jami, noyob foydalanuvchilar, bugungi, oxirgi 15 daqiqa, 7 kunlik grafik, qurilma va sahifa kesimi, oxirgi kirganlar jurnali)
  - O‘yinlarni qo‘shish / tahrirlash / `LIVE` rejimi / hisob va daqiqa yangilash
  - Gol va kartochka mualliflarini kiritish (hisobni avtomatik oshirish bilan)
  - Pley-off setkasini avtomatik yangilash
  - Jamoalar va turnir sozlamalarini tahrirlash
  - Demo natijalarni bir bosishda tozalash ("Turnirni noldan boshlash")

## Texnologiyalar
- **Frontend**: React 19, Vite, Phosphor Icons (`@phosphor-icons/react`), custom Apple Sports × Telegram iOS 27 CSS design system (`Golos Text` + `JetBrains Mono`)
- **Backend**: Node.js (Express 5)
- **Database**:
  - **Local**: SQLite (`node:sqlite`, `./data/tournament.sqlite`) — qo‘shimcha o‘rnatish talab qilinmaydi
  - **Production (Render)**: PostgreSQL (`pg`) — `DATABASE_URL` orqali avtomatik ulanadi

## Local ishga tushirish
```bash
npm install
npm --prefix client install
npm run dev
```
- API: `http://localhost:3001`
- Frontend: `http://localhost:5173`
- Admin panel: `http://localhost:5173/admin`

Production rejimda sinash:
```bash
npm run build
npm start
```
Sayt: `http://localhost:3001`

## Render.com ga joylash
Loyiha `render.yaml` Blueprint fayli bilan to‘liq tayyor:
1. Repositoriyani GitHub’ga push qiling.
2. Render Dashboard → **New → Blueprint** → ushbu repositoriyani tanlang.
3. `ADMIN_PASSWORD` qiymatini kiriting (qolgan `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `ADMIN_EMAIL` avtomatik sozlanadi).
4. **Apply** tugmasini bosing.

Qo‘lda sozlash uchun:
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**: `NODE_ENV=production`, `DATABASE_URL=<Render PostgreSQL URL>`, `JWT_SECRET=<random>`, `ADMIN_EMAIL=meliqulovich@gmail.com`, `ADMIN_PASSWORD=<parol>`
