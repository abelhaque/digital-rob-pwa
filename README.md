# Digital Rob PWA

A modernized Progressive Web App for Young Ideas & Henmores retail store operations support.

## Overview

Digital Rob is an AI-powered assistant designed specifically for non-tech-savvy staff (age 65+) at Young Ideas & Henmores retail stores. The app provides instant access to operational information and emergency contact capabilities through 8 iPads deployed across stores.

## Features

### Core Features (Preserved from Original)
- **Emergency FaceTime Button** - Instant one-tap FaceTime call to Rob, no confirmations
- **AI Chat Assistant** - Patient, friendly responses in plain text (no markdown)
- **Store-Specific Knowledge** - WiFi passwords, opening/closing procedures, till help
- **Signature Phrase** - "If this does not work, let me know, or call Rob if it is an emergency."

### New Improvements
1. **Offline Mode** - Messages queue when WiFi drops, sync automatically when back online
2. **Voice-First Chat** - Large microphone button with Web Speech API, text fallback
3. **Push Notifications** - Rob can broadcast urgent alerts to all 8 iPads via Supabase

### Senior-Friendly Design
- Minimum 24px text size
- 44px+ touch targets
- High contrast colors (black/white/red/green)
- One primary action per screen
- No login after initial device setup
- iOS 14+ compatibility

## Tech Stack (Free Tier Only)

| Service | Original | New | Cost |
|---------|----------|-----|------|
| Hosting | Google Cloud Run | **Vercel** | Free |
| Database | Firebase | **Supabase** | Free |
| AI API | Google APIs | **Groq API** (Mixtral) | Free (20 req/min) |
| **Total** | | | **$0/month** |

## Project Structure

```
├── public/                    # Static assets
│   ├── service-worker.js      # PWA service worker
│   ├── pwa-192x192.png        # App icons
│   ├── pwa-512x512.png
│   └── favicon.ico
├── src/
│   ├── App.tsx               # Main application
│   ├── App.css               # Styles
│   ├── main.tsx              # Entry point
│   ├── types/                # TypeScript types
│   ├── lib/                  # Supabase client
│   └── hooks/                # Custom React hooks
│       ├── useSpeechRecognition.ts  # Voice input
│       ├── useOfflineQueue.ts       # Offline message queue
│       └── usePushNotifications.ts  # Push notifications
├── supabase/
│   ├── migrations/           # Database schema
│   └── functions/            # Edge functions
│       └── chat/             # Groq API integration
├── .env.example              # Environment variables template
├── DEPLOYMENT_GUIDE.md       # Full deployment instructions
└── vite.config.ts            # Vite + PWA configuration
```

## Quick Start

### 1. Clone and Install

```bash
git clone <repository>
cd digital-rob-pwa
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env` and fill in:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_ROB_FACETIME_NUMBER=+447700900123
VITE_ROB_PHONE_NUMBER=07700 900123
```

### 3. Run Development Server

```bash
npm run dev
```

### 4. Build for Production

```bash
npm run build
```

## Deployment

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for complete instructions on:
- Setting up Supabase (database + edge functions)
- Configuring Groq API
- Deploying to Vercel
- iPad setup and testing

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

## Store Knowledge Base

The app includes built-in knowledge for:
- WiFi connection (password: YIH2024!)
- Opening/closing procedures
- Till operations and float (£150)
- Card machine troubleshooting
- Returns and refunds
- Delivery handling
- Emergency contact information

## AI Response Guidelines

Digital Rob follows strict response rules:
1. Plain text only - NO markdown
2. Under 80 words per response
3. Extremely patient and friendly tone
4. Always ends with signature phrase
5. Store-specific info first, general help second
6. Never guesses passwords or sensitive info

## Browser Support

- iOS Safari 14+ (primary target)
- Chrome 90+
- Safari 14+
- Edge 90+

## License

Private - For Young Ideas & Henmores internal use only.

## Support

For technical issues:
1. Check browser console on iPad
2. Check Supabase logs (Edge Functions → chat → Logs)
3. Verify environment variables
4. Test Groq API key validity

---

**Built with care for the Young Ideas & Henmores team.**
