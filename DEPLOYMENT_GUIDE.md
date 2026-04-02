# Digital Rob PWA - Deployment Guide

Complete guide to deploy the modernized Digital Rob PWA using free-tier services.

## Prerequisites

- Node.js 18+ installed locally
- GitHub account (for Vercel deployment)
- Free Supabase account
- Free Groq account

---

## Step 1: Supabase Setup (Database + Auth + Edge Functions)

### 1.1 Create Supabase Project

1. Go to [https://app.supabase.com](https://app.supabase.com)
2. Click "New Project"
3. Name: `digital-rob`
4. Choose region closest to your users (London for UK)
5. Wait for project to be created (~2 minutes)

### 1.2 Get API Keys

1. In your project, go to **Project Settings** → **API**
2. Copy these values:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public` key → `VITE_SUPABASE_ANON_KEY`

### 1.3 Run Database Migrations

1. Go to **SQL Editor** in Supabase dashboard
2. Click "New query"
3. Copy contents from `supabase/migrations/001_initial_schema.sql`
4. Paste and click "Run"

### 1.4 Deploy Edge Function

1. Install Supabase CLI locally:
```bash
npm install -g supabase
```

2. Login to Supabase:
```bash
supabase login
```

3. Link to your project:
```bash
supabase link --project-ref your-project-ref
```

4. Set Groq API key as secret:
```bash
supabase secrets set GROQ_API_KEY=your-groq-api-key
```

5. Deploy the function:
```bash
supabase functions deploy chat
```

6. Get function URL from dashboard: **Edge Functions** → **chat** → copy URL

---

## Step 2: Groq API Setup (Free AI)

### 2.1 Get API Key

1. Go to [https://console.groq.com](https://console.groq.com)
2. Sign up with email
3. Go to **API Keys** → **Create API Key**
4. Copy the key (starts with `gsk_`)
5. Add to Supabase secrets (see Step 1.4)

### 2.2 Rate Limits (Free Tier)

- 20 requests per minute
- 1,000,000 tokens per day
- Perfect for 8 iPads with moderate usage

---

## Step 3: Vercel Deployment (Free Hosting)

### 3.1 Push to GitHub

1. Create new GitHub repository: `digital-rob-pwa`
2. Push your code:
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/digital-rob-pwa.git
git push -u origin main
```

### 3.2 Deploy on Vercel from GitHub

#### Option A: Vercel Dashboard (Recommended)

1. Go to [https://vercel.com](https://vercel.com)
2. Sign up with your GitHub account
3. Click "Add New Project"
4. Import your `digital-rob-pwa` repository from GitHub
5. Vercel will auto-detect Vite framework settings:
   - **Framework Preset**: Vite (auto-detected)
   - **Build Command**: `npm run build` (auto-detected)
   - **Output Directory**: `dist` (auto-detected)
6. Add Environment Variables (click "Environment Variables"):
   - `VITE_SUPABASE_URL` = `https://your-project.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `your-anon-key`
   - `VITE_ROB_FACETIME_NUMBER` = `+447700900123`
   - `VITE_ROB_PHONE_NUMBER` = `07700 900123`
7. Click "Deploy"
8. Wait for build to complete (~2 minutes)
9. Your app will be live at `https://your-project.vercel.app`

#### Option B: Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy from project directory
cd digital-rob-pwa
vercel --prod

# Follow prompts to link to GitHub repo
```

#### Option C: GitHub Integration (Auto-Deploy)

1. In Vercel dashboard, go to your project settings
2. Click "Git" tab
3. Ensure "GitHub" is connected
4. Enable "Auto-Deploy on Push"
5. Now every push to `main` branch auto-deploys

### 3.3 Configure Custom Domain (Optional)

1. In Vercel project, go to **Settings** → **Domains**
2. Add your domain or use free `*.vercel.app` domain

---

## Step 4: iPad Setup (8 Devices)

### 4.1 Install as PWA

1. Open Safari on iPad
2. Navigate to your deployed URL
3. Tap **Share** button (square with arrow)
4. Scroll down and tap **"Add to Home Screen"**
5. Name it "Digital Rob"
6. Tap "Add"

### 4.2 Initial Device Setup

1. Open the Digital Rob app from home screen
2. The app will generate a unique device ID automatically
3. Grant permissions when prompted:
   - **Notifications**: Allow (for push alerts from Rob)
   - **Microphone**: Allow (for voice chat)
4. Test the connection - you should see "System Online"

### 4.3 Test FaceTime Button

1. Tap red "Emergency: FaceTime Rob" button
2. Should open FaceTime app directly
3. If it does not work, check the phone number format in `.env`

---

## Step 5: Push Notifications Setup

### 5.1 Enable Push in Supabase

1. Go to Supabase dashboard → **Database** → **Tables**
2. Verify `push_notifications` table exists
3. Verify `device_subscriptions` table exists

### 5.2 Send Test Broadcast

1. Go to Supabase **SQL Editor**
2. Run:
```sql
SELECT broadcast_notification('Test Alert', 'This is a test notification from Rob');
```
3. All 8 iPads should receive the notification

### 5.3 Send Real Alerts (for Rob)

Rob can send urgent alerts via Supabase dashboard:
1. Go to **SQL Editor**
2. Run:
```sql
SELECT broadcast_notification('URGENT: System Update', 'Please restart your iPad before opening tomorrow');
```

---

## Testing Checklist

### FaceTime URL Scheme
- [ ] Tap red button opens FaceTime
- [ ] No confirmation dialogs appear
- [ ] Call connects to Rob

### Offline Mode
- [ ] Turn off WiFi mid-chat
- [ ] Type message and send
- [ ] See "Message queued - will send when online"
- [ ] Turn WiFi back on
- [ ] Message sends automatically
- [ ] Response appears

### Voice Input
- [ ] Tap microphone button
- [ ] Speak clearly
- [ ] Text appears in input field
- [ ] Send button works

### Push Notifications
- [ ] Send test broadcast from Supabase
- [ ] All iPads receive notification
- [ ] Tap notification opens app

### General
- [ ] Text is readable (24px minimum)
- [ ] Buttons are easy to tap (44px+)
- [ ] High contrast visible
- [ ] No login required after setup
- [ ] Chat history persists (last 50 messages)

---

## Troubleshooting

### "System Offline" shows
- Check WiFi connection on iPad
- Verify Supabase URL in environment variables
- Check browser console for errors

### Voice input not working
- Ensure microphone permission granted
- iOS 14+ required for Web Speech API
- Try tapping microphone again

### FaceTime not opening
- Check phone number format: `+447700900123`
- Ensure FaceTime is enabled on iPad
- Test in Safari directly: `facetime://+447700900123`

### Push notifications not received
- Check notification permission in iPad Settings
- Verify device registered in `device_subscriptions` table
- Check Supabase Realtime is enabled

### Messages not syncing
- Check `messages` table in Supabase
- Verify RLS policies are correct
- Check browser console for sync errors

---

## Cost Breakdown (Free Tier)

| Service | Free Tier | Usage |
|---------|-----------|-------|
| **Vercel** | 100GB bandwidth, 6,000 min build | ~$0 |
| **Supabase** | 500MB DB, 2GB transfer | ~$0 |
| **Groq API** | 20 req/min, 1M tokens/day | ~$0 |
| **Total** | | **$0/month** |

---

## Maintenance

### Monthly Tasks
- Check Groq API usage (stay under limits)
- Monitor Supabase database size
- Update iPads to latest iOS if needed

### As Needed
- Add new store knowledge to database
- Update Rob's contact number if changed
- Clear old messages (automatic after 50 per device)

---

## Support

For issues:
1. Check browser console on iPad
2. Check Supabase logs (Edge Functions → chat → Logs)
3. Verify environment variables are set correctly
4. Test Groq API key is valid

---

**You're all set!** The Digital Rob PWA should now be running on free-tier infrastructure with all the improvements.
