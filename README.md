# Habit Code

An AI-powered productivity partner that helps you understand and improve your productivity patterns.

## Quick Start

### Local Development

1. **Install dependencies**
```bash
npm install
cd server && npm install && cd ..
```

2. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your Supabase credentials
```

3. **Run development servers**
```bash
# Terminal 1 - Frontend (port 5173)
npm run dev

# Terminal 2 - Backend API (port 3001)
cd server && npm run dev
```

4. **Open browser**
```
http://localhost:5173
```

## Tech Stack

- **Frontend**: React 19 + Vite
- **Backend**: Express.js (serverless functions in production)
- **Database**: Supabase (PostgreSQL)
- **AI**: Claude API (Anthropic)
- **Deployment**: Vercel
- **Styling**: Vanilla CSS

## Features

- ✅ Task management with drag-and-drop reordering
- ✅ Subtask support
- ✅ Recurring tasks (daily/weekly)
- ✅ Personal/Work context switching
- ✅ Day and Week views
- ✅ Undo/Redo (Ctrl+Z, Ctrl+Y)
- ✅ Real-time sync across tabs
- ✅ Optimistic UI updates
- 🚧 AI task creation (coming soon)

## Project Structure

```
habit_code/
├── src/
│   ├── components/     # React components
│   ├── hooks/          # Custom hooks
│   └── utils/          # Helper functions
├── server/             # Express API (local dev)
├── api/                # Vercel serverless functions (production)
├── migrations/         # Database migrations
└── DEPLOYMENT.md       # Production deployment guide
```

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete production deployment instructions.

**Quick deploy:**
```bash
vercel
```

## Environment Variables

### Development (.env)
```
VITE_SUPABASE_URL=your-dev-supabase-url
VITE_SUPABASE_ANON_KEY=your-dev-anon-key
VITE_DEV_USER_ID=00000000-0000-0000-0000-000000000001
```

### Production (Vercel)
See `.env.production.example` for required production variables.

## Database Setup

1. Create Supabase project
2. Run `supabase-schema.sql` in SQL Editor
3. Run migrations in `migrations/` folder

## Contributing

This is a personal project. See `claude.md` for context and vision.

## License

MIT
