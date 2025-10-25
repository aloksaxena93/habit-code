# Habit Code - Production Deployment Guide

This guide walks you through deploying Habit Code to production using Vercel + Supabase.

## Architecture

- **Frontend**: React app (Vite) → Vercel static hosting
- **Backend**: Serverless functions → Vercel Functions
- **Database**: PostgreSQL → Supabase production instance

---

## Step 1: Create Production Supabase Project

### 1.1 Create New Project
1. Go to https://supabase.com/dashboard
2. Click "New Project"
3. Name it: `habit-code-prod`
4. Choose region closest to you
5. Set a strong database password (save it securely)
6. Wait for provisioning (~2 minutes)

### 1.2 Run Database Migrations
1. Once provisioned, go to **SQL Editor**
2. Click "New Query"
3. Copy contents of `supabase-schema.sql` and paste
4. Click "Run"
5. Verify success message appears

6. Create new query for weight migration:
7. Copy contents of `migrations/002_change_weight_to_decimal.sql`
8. Click "Run"

### 1.3 Get Production Credentials
1. Go to **Settings** → **API**
2. Copy these values (you'll need them for Vercel):
   - **Project URL**: `SUPABASE_URL`
   - **anon/public key**: `SUPABASE_ANON_KEY`
   - Click "Reveal" next to service_role: `SUPABASE_SERVICE_KEY`

### 1.4 Create Your Production User
1. Go to **SQL Editor**
2. Run this query (replace with your email):
```sql
INSERT INTO users (email)
VALUES ('your-email@example.com')
RETURNING id;
```
3. **Copy the returned UUID** - this is your `VITE_DEV_USER_ID`

---

## Step 2: Deploy to Vercel

### 2.1 Install Vercel CLI (Optional)
```bash
npm install -g vercel
```

### 2.2 Deploy via CLI
```bash
# From project root
vercel

# Follow prompts:
# - Set up and deploy? Yes
# - Which scope? Your account
# - Link to existing project? No
# - Project name? habit-code
# - Directory? ./
# - Override settings? No
```

### 2.3 OR Deploy via Web Dashboard
1. Go to https://vercel.com
2. Click "Add New Project"
3. Import your GitHub repository
4. Framework Preset: **Vite**
5. Build Command: `npm run build`
6. Output Directory: `dist`
7. Click "Deploy" (will fail without env vars - that's ok)

---

## Step 3: Configure Environment Variables

### 3.1 Add to Vercel
1. Go to your project in Vercel Dashboard
2. Click **Settings** → **Environment Variables**
3. Add each of these (from Step 1.3 and 1.4):

**Frontend Variables** (exposed to browser):
```
VITE_SUPABASE_URL = https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY = eyJhbGc...
VITE_DEV_USER_ID = 12345678-1234-1234-1234-123456789012
```

**Backend Variables** (serverless functions only):
```
SUPABASE_URL = https://xxxxx.supabase.co
SUPABASE_SERVICE_KEY = eyJhbGc... (service_role key)
ANTHROPIC_API_KEY = sk-ant-... (your Claude API key)
```

4. Set environment: **Production, Preview, and Development**
5. Click "Save"

### 3.2 Redeploy
```bash
vercel --prod
```

Or click "Redeploy" in Vercel dashboard.

---

## Step 4: Verify Deployment

### 4.1 Test Health Endpoint
```bash
curl https://your-app.vercel.app/api/health
```

Should return:
```json
{
  "status": "ok",
  "timestamp": "2025-10-25T...",
  "environment": "production"
}
```

### 4.2 Test Frontend
1. Visit `https://your-app.vercel.app`
2. You should see the Habit Code interface
3. Try creating a task
4. Verify it persists (refresh page)

### 4.3 Check Supabase Data
1. Go to Supabase Dashboard → **Table Editor**
2. Select `tasks` table
3. Verify your test task appears

---

## Step 5: Custom Domain (Optional)

1. In Vercel Dashboard → **Settings** → **Domains**
2. Add your custom domain
3. Follow DNS configuration instructions
4. Wait for SSL provisioning (~5 minutes)

---

## Development vs Production

### Local Development
- Uses `.env` file with dev Supabase instance
- Express server runs on `localhost:3001`
- Vite dev server on `localhost:5173`

```bash
npm run dev              # Frontend
cd server && npm run dev # Backend
```

### Production
- Uses Vercel environment variables
- Serverless functions at `/api/*`
- Deployed frontend at your Vercel URL
- Separate production Supabase database

---

## Troubleshooting

### Build Fails
- Check Vercel build logs for specific errors
- Ensure all dependencies are in `package.json` (not just devDependencies)
- Verify Node version compatibility (uses Vercel's default)

### Tasks Not Saving
- Check browser console for Supabase errors
- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are correct
- Check Supabase Dashboard → **Logs** for database errors

### Environment Variables Not Working
- Remember: Only `VITE_*` variables are exposed to frontend
- After changing env vars, you must redeploy
- Check Vercel Dashboard → **Deployments** → (latest) → **Environment Variables**

### API Routes Not Working
- Verify `/api/health` returns 200 OK
- Check Vercel Dashboard → **Functions** tab for errors
- Ensure `vercel.json` is committed to git

---

## Rollback

If you need to roll back:

### Vercel
1. Go to **Deployments**
2. Find previous working deployment
3. Click "..." → "Promote to Production"

### Database
1. If you need to revert weight migration:
2. Run `migrations/002_change_weight_to_decimal_ROLLBACK.sql`

---

## Security Checklist

- [ ] `SUPABASE_SERVICE_KEY` is only in Vercel env vars (never in git)
- [ ] `ANTHROPIC_API_KEY` is only in Vercel env vars
- [ ] `.env` file is in `.gitignore`
- [ ] Row Level Security (RLS) enabled on Supabase tables (future task)
- [ ] Production database has different credentials than dev

---

## Next Steps

Once deployed and verified:

1. **Use the app daily** to gather real-world usage data
2. **Monitor Vercel Analytics** to track performance
3. **Check Supabase usage** to ensure free tier is sufficient
4. **Continue development locally** with dev database
5. **Deploy updates** by pushing to main branch (if auto-deploy enabled)

---

## Cost Breakdown (Current Setup)

- **Vercel**: Free tier (100GB bandwidth, unlimited serverless function invocations)
- **Supabase**: Free tier (500MB database, 2GB bandwidth, 50K MAU)
- **Total**: $0/month for single user

Both platforms will email you if you approach limits.
