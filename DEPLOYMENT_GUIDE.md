# Deployment & Setup Guide — 6000 English Learning Entries

This project ships with both:
1. A full-stack **Node + Express + Vite** server (`server.ts`) for local development, VPS, or Cloud Run.
2. Production **Netlify Serverless Functions** (`netlify/functions/`) and `netlify.toml` configured for **Netlify's Free Plan**.

---

## 1. Place the Private 192-Page PDF (Never Publicly Served)

Place your final 192-page PDF file at:

```text
private_storage/6000-english-learning-entries.pdf
```

- Never put the full PDF inside `public/` or `dist/`.
- `netlify.toml` bundles `private_storage/**` **only** into the server-side function runtime (`included_files`), never into the public CDN directory.
- Every download requires a valid `HMAC-SHA256` signed, time-limited token issued only after Razorpay payment verification.

---

## 2. Configure Razorpay (Test Mode First)

1. Sign in to the [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Keep the dashboard toggle in **Test Mode** first.
3. Go to **Account & Settings → API Keys → Generate Test Key**.
4. Copy:
   - `RAZORPAY_KEY_ID` (starts with `rzp_test_...`)
   - `RAZORPAY_KEY_SECRET` (keep strictly server-side — never expose in frontend code!)
5. Go to **Account & Settings → Webhooks → Add New Webhook**:
   - **Webhook URL**: `https://your-domain.com/api/payments/webhook`
   - **Secret**: Choose a strong secret string and set it as `RAZORPAY_WEBHOOK_SECRET`
   - **Active Events**: Check `payment.captured`, `order.paid`, `qr_code.credited`, and `payment.failed`

### Switching to Live Mode
Only switch to **Live Mode** after:
- Your Razorpay KYC and account activation are approved.
- You have completed a full Test Mode purchase (UPI/Card test flow) and verified the PDF download + email delivery.
- Replace `RAZORPAY_KEY_ID` (`rzp_live_...`), `RAZORPAY_KEY_SECRET`, and configure a Live Mode webhook with `RAZORPAY_WEBHOOK_SECRET`.

---

## 3. Environment Variables

Set these variables in `.env` (locally) or **Netlify → Site configuration → Environment variables**:

| Variable | Required | Notes |
| --- | --- | --- |
| `APP_URL` | Yes | Your live site URL (e.g. `https://6000englishentries.in`) |
| `RAZORPAY_KEY_ID` | Yes (for auto-verify UPI QR & Cards) | Test (`rzp_test_...`) first, Live (`rzp_live_...`) later |
| `RAZORPAY_KEY_SECRET` | Yes (with Razorpay) | Server-side only secret |
| `RAZORPAY_WEBHOOK_SECRET` | Yes | Webhook signing secret from Razorpay Dashboard |
| `MERCHANT_UPI_ID` | Optional | Your personal/merchant UPI ID (e.g. `name@okaxis`) for Direct UPI QR + manual UTR verification in `/admin` |
| `MERCHANT_UPI_NAME` | Optional | Payee display name on UPI apps (defaults to `Gyan Singh`) |
| `ADMIN_PASSCODE` | Recommended if using `MERCHANT_UPI_ID` | Server-side passcode to sign into `/admin` for verifying UPI UTRs |
| `DOWNLOAD_TOKEN_SECRET` | Yes | Random 64-char hex string (`openssl rand -hex 32`) |
| `DOWNLOAD_LINK_EXPIRY_HOURS` | Optional | Defaults to `24` hours |
| `DOWNLOAD_MAX_ATTEMPTS` | Optional | Defaults to `5` downloads per link |
| `PRIVATE_PDF_PATH` | Optional | Defaults to `private_storage/6000-english-learning-entries.pdf` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Recommended | For automatic email delivery (Brevo, Zoho Mail, Resend SMTP, or Gmail App Password) |
| `EMAIL_FROM` | Recommended | e.g. `Gyan Singh <support@yourdomain.com>` |
| `SUPPORT_EMAIL` | Recommended | Author support email address |
| `SUPPORT_WHATSAPP_NUMBER` | Recommended | Digits with country code, e.g. `919876543210` |
| `VITE_GA_MEASUREMENT_ID` | Optional | Google Analytics 4 ID (`G-XXXXXXXXXX`) |

---

## 4. Deploy to Netlify (Free Plan)

1. Push this repository to a **private** GitHub repository (keep the repo private if `private_storage/6000-english-learning-entries.pdf` is included, or pull from private R2/S3 storage).
2. Log in to [Netlify](https://app.netlify.com/) → **Add new site → Import an existing project**.
3. Netlify automatically detects `netlify.toml`:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
4. Add all environment variables from Section 3 under **Site configuration → Environment variables**.
5. Trigger **Deploy site**.
6. Update `public/sitemap.xml` and `public/robots.txt` with your final custom domain, then submit `https://yourdomain.com/sitemap.xml` in **Google Search Console**.

---

## 5. Local Development & Testing

```bash
npm install
npm run lint
npx tsx --test src/lib/validation.test.ts server/lib/security.test.ts
npm run dev
```

Open `http://localhost:3000`.
