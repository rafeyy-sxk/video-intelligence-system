# Why API Key is Invalid & How to Fix It

## Problem Identified

The test revealed that your `SUPABASE_SERVICE_ROLE_KEY` in `api/.env` is set to:
```
your_service_role_key_here
```

This is a **placeholder value**, not a real API key. That's why you're getting:
- `401 Invalid API key` error
- Database queries failing
- Authentication not working

## Why This Happens

When the Supabase client tries to authenticate with this placeholder key, Supabase's servers reject it because:
1. It's not a valid JWT token format
2. It doesn't match any registered API key in your Supabase project
3. Supabase returns `401 Unauthorized` for invalid keys

## Solution: Get Your Real API Keys

### Step 1: Access Supabase Dashboard

1. Go to: https://supabase.com/dashboard
2. Log in to your account
3. Select your project: `hsgapahorhcrnzousjdz`

### Step 2: Get the Service Role Key (Backend)

1. In your Supabase project, click **Settings** (gear icon)
2. Click **API** in the left sidebar
3. Scroll down to **Project API keys**
4. Find the **`service_role`** key (this is the SECRET key - keep it safe!)
5. Click the **eye icon** to reveal it
6. Copy the entire key (it's a long JWT token starting with `eyJ...`)

### Step 3: Get the Anon Key (Frontend)

1. In the same **Settings → API** page
2. Find the **`anon` `public`** key
3. Copy this key (also a JWT token)

### Step 4: Update Your Environment Files

#### Backend (`api/.env`):
```bash
SUPABASE_URL=https://hsgapahorhcrnzousjdz.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhzZ2FwYWhvcmhjcm56b3VzamR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTY5ODk2NzIwMCwiZXhwIjoyMDE0NTQzMjAwfQ.YOUR_ACTUAL_KEY_HERE
```

**⚠️ IMPORTANT:** Replace `YOUR_ACTUAL_KEY_HERE` with your actual service_role key from Step 2.

#### Frontend (`.env.local` in project root):
```bash
NEXT_PUBLIC_SUPABASE_URL=https://hsgapahorhcrnzousjdz.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhzZ2FwYWhvcmhjcm56b3VzamR6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE2OTg5NjcyMDAsImV4cCI6MjAxNDU0MzIwMH0.YOUR_ACTUAL_ANON_KEY_HERE
```

**⚠️ IMPORTANT:** Replace `YOUR_ACTUAL_ANON_KEY_HERE` with your actual anon key from Step 3.

### Step 5: Verify the Fix

After updating both files, run the connection test:

```bash
cd api
python test_supabase_connection.py
```

You should see:
- `[OK] Database connection successful`
- `[OK] Frontend environment variables found`
- `[SUCCESS] Supabase is configured for both frontend and backend`

## Security Notes

1. **Service Role Key** is VERY powerful - it bypasses Row Level Security
   - Never commit it to Git (it's already in `.gitignore`)
   - Never expose it in frontend code
   - Only use it in backend/server-side code

2. **Anon Key** is safe for frontend
   - It respects Row Level Security policies
   - Can be exposed in client-side code
   - Still, don't commit it to public repos

3. Both keys are JWT tokens that look like:
   ```
   eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhzZ2FwYWhvcmhjcm56b3VzamR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTY5ODk2NzIwMCwiZXhwIjoyMDE0NTQzMjAwfQ.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

## Quick Checklist

- [ ] Opened Supabase Dashboard
- [ ] Found Settings → API page
- [ ] Copied `service_role` key (for backend)
- [ ] Copied `anon` key (for frontend)
- [ ] Updated `api/.env` with real service_role key
- [ ] Updated `.env.local` with real anon key
- [ ] Ran connection test - all checks passed
- [ ] Restarted FastAPI server (if running)
- [ ] Restarted Next.js dev server (if running)

## Still Having Issues?

If you still get errors after updating:

1. **Check for typos** - Keys are long, make sure you copied the entire key
2. **Check for extra spaces** - Keys should have no leading/trailing spaces
3. **Restart servers** - Environment variables are loaded at startup
4. **Check file locations**:
   - Backend: `api/.env` (not `api/.env.example`)
   - Frontend: `.env.local` in project root (not `.env`)
5. **Verify key format** - Should start with `eyJ` and have 3 parts separated by dots

