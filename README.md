# M13 Recovery Hub

Responsive M13 Recovery Hub website with a Firebase-backed reservation flow, staff sign-in, service publishing, reservation management, and Cairo-time availability settings.

## Local setup

1. Install Node.js 20 or newer and the Firebase CLI.
2. Create a Firebase project and enable **Authentication (Email/Password)**, **Cloud Firestore**, and **Functions**.
3. The app includes the M13 Firebase web app configuration as public client defaults. Copy `.env.example` to `.env.local` only if you need to override them. Never put service-account credentials in this file.
4. Install dependencies and run the website:

   ```sh
   npm install
   npm run dev
   ```

5. Install and build Cloud Functions:

   ```sh
   npm --prefix functions install
   npm run functions:build
   ```

6. Select your Firebase project with `firebase use --add`, then deploy the database rules and reservation functions:

   ```sh
   firebase deploy --only firestore:rules,functions
   ```

7. Create the first admin user in Firebase Authentication. In the Firestore console, add `profiles/{AUTH_USER_UID}` with `{ "role": "owner" }`. Staff profiles use `{ "role": "staff" }`. Profile role changes must be made by a trusted project owner in the Firebase console/Admin SDK; clients cannot grant themselves a role.
8. Sign in at `/admin`, add services, then configure real opening hours under **Availability**. Booking slots stay unavailable until business hours are explicitly configured.
9. Connect the GitHub repository to Vercel with the Vite framework preset, build command `npm run build`, and output directory `dist`. The included `vercel.json` sends `/admin` to the SPA entry point.

   ```sh
   npm run build
   ```

## Reservation behavior

- Public service reads expose only published services. Reservation creation is done by a callable Cloud Function; clients cannot write reservation records directly.
- The server checks service publication, current service price/duration, Cairo-local business hours, and overlapping pending/confirmed reservations. A per-date transaction lock serializes competing booking attempts.
- New reservations are **pending**; the confirmation screen never claims staff approval. Admins may confirm, complete, or cancel bookings. Cancelled reservations no longer occupy their time.
- Configure weekday hours in the admin before enabling bookings. Time slots use 30-minute start intervals and the service's full duration. Optional `bufferMinutes` can be set on `businessSettings/main`.
- A WhatsApp Business API, email, and payment provider are not connected. No credentials were supplied, so no notification or payment is represented as active.

## Firebase collections

- `services`: published services and their server-validated prices/durations.
- `reservations`: customer booking requests; private to staff/owners.
- `businessSettings/main`: weekday availability and optional buffer.
- `profiles/{uid}`: staff role; read-only to clients.
- `reservationLocks/{yyyy-mm-dd}`: server-only lock records used by reservation transactions.

Review `firestore.rules` before deployment and configure Firebase billing/region and account recovery policy for the selected project. The Firebase web configuration is public and points to the M13 project; optional `VITE_FIREBASE_*` values override it at build time. Keep service-account credentials out of the frontend and repository.

The current implementation covers the public landing page, Firebase reservation workflow, service publishing, reservation status actions, and weekly availability. The larger brief's offer management, announcement/countdown editor, full website content editor, gallery/testimonials, customer CRM, advanced calendar, and notification integrations are not implemented yet.

## Photography

The hero intentionally uses a typographic M13 outline rather than a photograph. Below the fold, optimized Unsplash photos are temporary editorial placeholders: [training](https://images.unsplash.com/photo-1534367610401-9f5ed68180aa), [conditioning](https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b), and [strength training](https://images.unsplash.com/photo-1517836357463-d25dfeac3438). Replace these with M13-owned recovery-session imagery when available.
