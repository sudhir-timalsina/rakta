# Rakta: blood donor network for Nepal

When someone needs blood, families still forward Facebook posts and call everyone they know. Rakta lets them post one request. It is shown to registered donors whose blood is **compatible** and who are **eligible to give again**. Donors offer with one tap, and the family calls them.

**Stack:** MongoDB (Atlas) · Express · React (Vite) · Node.js, deployed as one Vercel project.

## Features

- **Blood requests:** blood group, component (whole blood, red cells, platelets or plasma), units, hospital, district (all 77), deadline and urgency (critical, urgent or planned).
- **Compatibility built in:** the request list can show only the patients your blood can help. The server blocks offers from incompatible groups (for example, Rh+ blood can't go to an Rh− patient).
- **Eligibility tracking:** follows the Nepal Red Cross Society guidance of a three-month gap between donations. Donors see a countdown and can't offer again until they're eligible.
- **Private by design:** there's no public donor directory. A requester only sees a donor's phone number after that donor offers on their request.
- **Requester tools:** see who offered, call them with one tap, mark each donation, and watch the progress drops fill. The request closes itself when enough units are donated.
- **Matching donor counts:** each request shows how many compatible, available donors are in its district and across Nepal. These are counts only, never names.
- **Donor profile:** pause yourself while travelling or unwell, update your last donation date, and see your donation count.
- **Landing page:** an interactive compatibility explorer and live stats (donors by blood group, people ready today, open requests).
- Responsive from phone to desktop, with a bottom tab bar on mobile and `tel:` links for one-tap calling.
- JWT login with bcrypt-hashed passwords.

> Rakta only helps people find each other. Hospitals and blood banks do all screening, testing and transfusion.

## Project structure

```
rakta/
├── api/index.js            # Vercel serverless entry: exports the Express app
├── server/
│   ├── app.js              # Express app and error handling
│   ├── dev.js              # Local API server
│   ├── seed.js             # Demo data (npm run seed)
│   ├── db.js               # Cached MongoDB connection (works with serverless)
│   ├── models/             # User (donor profile), Request, Offer
│   ├── routes/             # auth, requests, me, stats
│   ├── middleware/auth.js  # JWT
│   └── utils/blood.js      # Compatibility, eligibility, districts (+ tests)
├── client/                 # React + Vite
│   └── src/
│       ├── pages/          # Landing, Auth, Feed, NewRequest, RequestPage, Activity, Profile
│       ├── components/     # Layout, Stamp, Explorer, RequestCard, GroupPicker, Toast
│       └── lib/            # API client, auth context, blood rules, formatting
├── vercel.json
└── .env.example
```

---

## Run it locally

You need Node.js 18.18 or newer (20 LTS recommended) and a MongoDB database (Atlas free tier, see below).

```bash
npm run setup                 # installs the API and client packages
cp .env.example .env          # Windows PowerShell: copy .env.example .env
#   then put your MONGODB_URI and JWT_SECRET in .env
npm run seed                  # optional: demo donors and requests (password: demo1234)
npm run dev                   # API on :5000, website on http://localhost:5173
```

After seeding, log in as `anisha@demo.rakta` with the password `demo1234`. Remove the demo data later with `npm run seed -- --reset`. (`--reset` deletes the old demo data and creates fresh copies. To remove it completely, delete the `@demo.rakta` users in Atlas.)

Run the blood-rule tests with `npm test`.

---

## Deploy: MongoDB Atlas + Vercel

### 1. Create the database (MongoDB Atlas, free)
1. Sign up at https://www.mongodb.com/cloud/atlas and create a free **M0** cluster. Mumbai (`ap-south-1`) is closest to Nepal.
2. **Database Access** → add a database user with a password.
3. **Network Access** → **Allow access from anywhere** (`0.0.0.0/0`). Vercel doesn't use fixed IPs.
4. **Connect** → **Drivers** → copy the connection string. Put in your password and add `/rakta` before the `?`:
   ```
   mongodb+srv://myuser:mypassword@cluster0.abcde.mongodb.net/rakta?retryWrites=true&w=majority
   ```
   URL-encode any special characters in the password (`@` becomes `%40`).

### 2. Push to GitHub
```bash
cd rakta
git init
git add .
git commit -m "Rakta: first version"
git branch -M main
git remote add origin https://github.com/<your-username>/rakta.git
git push -u origin main
```

### 3. Import into Vercel
1. Go to https://vercel.com/new and import the repo.
2. **Root Directory:** `./` (the repo root, not `client`).
3. **Framework Preset:** "Other". `vercel.json` sets the install, build and output settings.
4. **Environment Variables:**

   | Name          | Value |
   |---------------|-------|
   | `MONGODB_URI` | your Atlas connection string |
   | `JWT_SECRET`  | a long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |

5. Click **Deploy**.

### 4. Check it
- `https://<your-app>.vercel.app/api/health` should return `{"ok":true,...}`.
- Sign up, post a request, then sign up a second account with a compatible blood group and offer on it.
- Optional: run `npm run seed` on your own computer with the production `MONGODB_URI` in `.env` to fill the live site with demo data.

### Command-line alternative
```bash
npm i -g vercel
vercel login
vercel
vercel env add MONGODB_URI
vercel env add JWT_SECRET
vercel --prod
```

### How the Vercel setup works
- `npm install` runs at the root (API) and in `client/` (React).
- Vite builds the client into `client/dist`, which Vercel serves as static files.
- `api/index.js` becomes a serverless function. Every `/api/*` request is rewritten to it, and Express routes from the original URL.
- Every other path falls back to `index.html`, so links like `/app/requests/<id>` work when shared or refreshed.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `/api/health` works but sign-up gives a server error | Check `MONGODB_URI` in Vercel → Settings → Environment Variables, then **Redeploy**. |
| `MongooseServerSelectionError` in the Vercel logs | Atlas Network Access must allow `0.0.0.0/0`, and the user and password must be right. |
| 404 when refreshing a page | `vercel.json` must be at the repo root and Root Directory must be `./`. |
| Everyone gets logged out after a deploy | `JWT_SECRET` changed or is missing. Set it once and keep it. |
| "I can donate" button is missing | That account's blood group isn't compatible, it donated in the last 90 days, it's paused, or donating is turned off in its profile. The page explains which. |

## API reference

All routes are under `/api`. Everything except `auth/register`, `auth/login`, `stats` and `health` needs an `Authorization: Bearer <token>` header.

| Method | Route | Purpose |
|---|---|---|
| POST | `/auth/register` | `{ name, email, password, phone, bloodGroup, district, isDonor, lastDonation? }` |
| POST | `/auth/login` | `{ email, password }` |
| GET / PATCH | `/auth/me` | Current profile / update it (including `available`, `lastDonation`) |
| GET | `/stats` | Public counts for the landing page |
| GET | `/requests?status=open&district=&bloodGroup=&compatible=1` | Request list, most urgent first |
| POST | `/requests` | Post a request |
| GET / PATCH | `/requests/:id` | Detail (includes offers with donor phones if it's yours) / edit or change status |
| POST / DELETE | `/requests/:id/offer` | Offer to donate / withdraw |
| POST | `/requests/:id/offers/:offerId/donated` | Requester marks a donation as done |
| GET | `/me/activity` | Your requests and your offers |

## Ideas for what to add next

- SMS alerts to matching donors (Sparrow SMS or Aakash SMS have Nepali APIs)
- Blood bank and hospital directory with stock levels
- Verified badges for hospitals posting requests
- Nepali language (i18n) and Bikram Sambat dates
- Push notifications as a PWA
