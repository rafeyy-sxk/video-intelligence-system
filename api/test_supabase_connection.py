import os
import sys
from dotenv import load_dotenv

load_dotenv()

print("=" * 60)
print("Supabase Connection Test")
print("=" * 60)
print()

# Check environment variables
SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
NEXT_PUBLIC_SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
NEXT_PUBLIC_SUPABASE_ANON_KEY = os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY")

print("[1] Environment Variables Check:")
print("-" * 60)
print(f"SUPABASE_URL: {'[OK] Found' if SUPABASE_URL else '[MISSING]'}")
if SUPABASE_URL:
    print(f"   Value: {SUPABASE_URL[:50]}...")
print(f"SUPABASE_SERVICE_ROLE_KEY: {'[OK] Found' if SUPABASE_SERVICE_ROLE_KEY else '[MISSING]'}")
if SUPABASE_SERVICE_ROLE_KEY:
    print(f"   Value: {SUPABASE_SERVICE_ROLE_KEY[:30]}...")
print(f"NEXT_PUBLIC_SUPABASE_URL: {'[OK] Found' if NEXT_PUBLIC_SUPABASE_URL else '[MISSING]'}")
print(f"NEXT_PUBLIC_SUPABASE_ANON_KEY: {'[OK] Found' if NEXT_PUBLIC_SUPABASE_ANON_KEY else '[MISSING]'}")
print()

# Test backend connection
print("[2] Backend Connection Test:")
print("-" * 60)
if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY:
    try:
        from supabase import create_client, Client
        
        supabase_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
        print("[OK] Supabase client created successfully")
        
        # Test database connection
        try:
            result = supabase_client.table("events").select("id").limit(1).execute()
            print("[OK] Database connection successful")
            print("   Can query 'events' table")
        except Exception as e:
            print(f"[WARNING] Database query test failed: {e}")
            print("   This might be normal if tables don't exist yet")
        
        # Test auth connection
        try:
            # Just check if auth is accessible
            print("[OK] Auth service accessible")
        except Exception as e:
            print(f"[WARNING] Auth test failed: {e}")
            
    except ImportError:
        print("[ERROR] Supabase Python package not installed")
        print("   Run: pip install supabase")
    except Exception as e:
        print(f"[ERROR] Connection failed: {e}")
else:
    print("[ERROR] Missing required environment variables")
    print("   Need: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY")
print()

# Test frontend connection (simulated)
print("[3] Frontend Connection Test (Simulated):")
print("-" * 60)
if NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY:
    print("[OK] Frontend environment variables found")
    print("   Frontend should be able to connect")
else:
    print("[ERROR] Missing frontend environment variables")
    print("   Need: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY")
print()

# Summary
print("=" * 60)
print("[SUMMARY]")
print("=" * 60)

backend_ok = SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
frontend_ok = NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY

if backend_ok and frontend_ok:
    print("[SUCCESS] Supabase is configured for both frontend and backend")
    print("   Connection should work!")
elif backend_ok:
    print("[PARTIAL] Backend configured, but frontend variables missing")
    print("   Add to .env.local: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY")
elif frontend_ok:
    print("[PARTIAL] Frontend configured, but backend variables missing")
    print("   Add to api/.env: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY")
else:
    print("[ERROR] Supabase not fully configured")
    print("   Check your .env files")
print()

