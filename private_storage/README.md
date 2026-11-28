# Private E-book Storage (NOT PUBLICLY SERVED)

Place the full 192-page digital PDF file here before accepting live payments:

`private_storage/6000-english-learning-entries.pdf`

## Security Rules
- This directory is **never** mounted as a static web folder by Express (`server.ts`) or Vite (`dist/`).
- The PDF is **only** streamed through `GET /api/downloads/:token` after:
  1. Razorpay payment signature verification (`HMAC-SHA256`) succeeds on the server.
  2. The order is recorded with status `paid` in the server database.
  3. The signed, time-limited download token is validated for signature, expiry, and attempt count.
- On Netlify deployments, store the PDF in private object storage (Netlify Blobs, Cloudflare R2, or AWS S3 private bucket) and configure the environment variables documented in `DEPLOYMENT_GUIDE.md`.
