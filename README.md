# ResumeLens

**Your resume, intelligently improved.**

ResumeLens is a full-stack AI-powered SaaS resume analyzer built with Next.js App Router, React, TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, private Storage, RLS), Stripe Billing, PDF.js, Mammoth.js, and `pdf-lib`.

---

## Features Implemented

- **Landing Page (`/`)**: Sticky navbar, hero section with interactive sample preview, 6-card features bento grid, 3-step timeline, truthful before/after comparison, monthly/yearly pricing toggle, accessible FAQ accordion, final CTA, footer, light/dark mode.
- **Authentication (`/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/verify-email`, `/onboarding`)**: Split-screen layout, Supabase Email/Password + Google OAuth, password strength indicator, form validation via React Hook Form + Zod.
- **Dashboard (`/dashboard`)**: Personalized greeting, 4 KPI cards, interactive Recharts performance area chart (7d/30d/90d/All), Resume Health ring, Quick Actions, Priority Improvements, Recent Analyses table, and empty state for new users.
- **Resume Upload & Analysis (`/analyze`)**: Drag-and-drop PDF/DOCX upload (5 MB max, MIME + server-side magic byte verification), PDF.js and Mammoth.js text extraction, scanned/password-protected PDF detection, paste text mode, optional target role & job description, privacy acknowledgment, real step-by-step status screen.
- **Detailed Analysis Report (`/reports/[id]`)**: Animated Score Ring, deterministic server-side weighted rubric (`ATS 20%`, `Content 25%`, `Formatting 15%`, `Grammar 15%`, `Impact 15%`, `Keywords 10%` with automatic null weight normalization), radar chart, ATS check notice, section analysis, color-coded keyword chips, job match matrix, filterable severity issues (copy & mark resolved), before/after review cards (accept/reject/copy), Recruiter View simulation, and PDF report export.
- **Job Description Matcher (`/job-matcher`)**: Side-by-side comparison table (`Matched`, `Partial Match`, `Not Evidenced`, `Not Applicable`) citing direct resume evidence.
- **AI Resume Writer (`/writer`)**: Split-screen editor with live preview, 4 original ATS-friendly templates (`Professional`, `Minimal`, `Modern`, `Executive`), section reordering, undo/redo, autosave, version saving, font/size/accent/margin/spacing controls, reviewable contextual AI rewrites, and real selectable PDF export (`pdf-lib`).
- **Cover Letter Generator (`/cover-letters`)**: 5 tones, 3 lengths, editable draft, copy, save, delete, PDF export, and saved history.
- **Interview Preparation (`/interview`)**: Categorized questions grounded in your resume plus an interactive **Practice Mode** with clarity/relevance feedback.
- **Recruiter View (`/recruiter-view`)**: AI first-pass readability simulation with highlighted evidence and optional 10-second scan mode (clearly labeled as a simulation; never evaluates protected characteristics).
- **My Resumes (`/resumes`)**: Grid/list toggle, search, sort, rename, duplicate, preview/edit, PDF export, delete confirmation.
- **Analysis History (`/history`)**: Search, score filter, and **side-by-side Report Comparison** with delta badges and Recharts bar chart.
- **Subscription & Billing (`/subscription`)**: Free ($0), Pro ($9), Premium ($19) plans with Stripe Checkout, Customer Portal, verified idempotent webhooks, and server-side atomic usage enforcement.
- **Settings (`/settings`)**: Profile, Appearance, Notifications, Privacy (JSON data export, delete all resumes, permanent account deletion), Account, and Billing tabs.
- **Demo Mode**: Automatically active when Supabase credentials are omitted. Clearly labeled with a top banner and fictional sample data (`Alex Morgan`) isolated in `localStorage` under `resumelens_demo_state_v1`.

---

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

### 3. Run the development server
```bash
npm run dev
```
Visit `http://localhost:3000`. Without `.env.local` credentials, ResumeLens runs in clearly labeled Demo Mode.

---

## Supabase Configuration

1. Create a new project in [Supabase](https://supabase.com/).
2. Open the **SQL Editor** and run the full migration file:
   `supabase/migrations/0001_initial_schema.sql`
   This creates:
   - All 11 tables (`profiles`, `resumes`, `resume_versions`, `analyses`, `job_matches`, `cover_letters`, `interview_sessions`, `subscriptions`, `usage_records`, `notifications`, `stripe_events`)
   - Indexes, constraints, and `updated_at` triggers
   - `handle_new_user()` trigger to initialize profile + Free subscription
   - `increment_usage()` atomic RPC restricted to `service_role`
   - Row Level Security policies on all tables
   - Private `resumes` Storage bucket with per-user folder policies
3. Enable **Google OAuth** (optional) under **Authentication → Providers → Google**, setting your redirect URL to:
   `https://<your-domain>/auth/callback`
4. Copy your **Project URL**, **anon key**, and **service_role key** into `.env.local`.

---

## AI Provider Configuration

Set server-side only (never prefixed with `NEXT_PUBLIC_`):

- **Google Gemini** (default):
  ```env
  AI_PROVIDER=gemini
  AI_MODEL=gemini-2.5-flash
  GEMINI_API_KEY=your_key_here
  ```
- **OpenAI**:
  ```env
  AI_PROVIDER=openai
  AI_MODEL=gpt-4o-mini
  OPENAI_API_KEY=your_key_here
  ```

---

## Stripe Configuration

1. Create **Pro** ($9/mo, $86/yr) and **Premium** ($19/mo, $182/yr) recurring prices in Stripe.
2. Add the price IDs and `STRIPE_SECRET_KEY` / `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` to `.env.local`.
3. Create a webhook endpoint pointing to:
   `https://<your-domain>/api/stripe/webhook`
   Listening for:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
4. Add the signing secret to `STRIPE_WEBHOOK_SECRET`.

For local webhook testing:
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

---

## Deploying to Netlify

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. In the [Netlify dashboard](https://app.netlify.com/), click **Add new site → Import an existing project** and select your repository.
3. Netlify will automatically detect [netlify.toml](netlify.toml):
   - Build command: `npm run build`
   - Publish directory: `.next`
   - Runtime plugin: `@netlify/plugin-nextjs` (Node.js 22)
4. Go to **Site configuration → Environment variables** and add all variables from `.env.example` (set `NEXT_PUBLIC_APP_URL` to your `https://<site>.netlify.app` or custom domain URL).
5. Trigger a deploy. If you are using Supabase Auth or Stripe webhooks, update your redirect/webhook URLs to match your Netlify domain:
   - Supabase OAuth callback: `https://<your-site>.netlify.app/auth/callback`
   - Stripe webhook endpoint: `https://<your-site>.netlify.app/api/stripe/webhook`

> **Tip:** To deploy directly from your terminal instead, install Netlify CLI (`npm install -g netlify-cli`), run `netlify login`, then `netlify init` and `netlify deploy --prod`.

> **Note on Demo Mode:** If you deploy without Supabase/AI/Stripe env vars first, ResumeLens builds and launches cleanly in clearly labeled Demo Mode so you can preview the live site immediately.

---

## Deploying to Vercel (Alternative)

1. Push the repository to GitHub/GitLab.
2. Import the project in Vercel.
3. Add all variables from `.env.example` in **Project Settings → Environment Variables**.
4. Set `NEXT_PUBLIC_APP_URL` to your production URL (e.g., `https://resumelens.yourdomain.com`).
5. Deploy.

---

## Scripts & Testing

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint check
npm test            # Vitest unit tests
npm run build       # Production Next.js build
```

---

## Required Configuration Before Live Launch

To move from Demo Mode to live production traffic, configure:
1. Supabase project + run `supabase/migrations/0001_initial_schema.sql`
2. `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
3. `GEMINI_API_KEY` or `OPENAI_API_KEY`
4. Stripe products/prices, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET`
5. Customize the editable legal templates at `/privacy` and `/terms` and wire an email service for `/contact`.
