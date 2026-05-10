import os
import sys
from dotenv import load_dotenv

load_dotenv()

print("=" * 60)
print("Supabase Tables Verification")
print("=" * 60)
print()

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    print("[ERROR] Supabase credentials not found in environment")
    print("   Check api/.env file")
    sys.exit(1)

try:
    from supabase import create_client, Client
    
    supabase_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    print("[OK] Supabase client created")
    print()
    
    required_tables = [
        "events",
        "analysis_results",
        "alert_screenshots",
        "ai_rate_limits"
    ]
    
    print("Checking required tables:")
    print("-" * 60)
    
    all_tables_exist = True
    
    for table_name in required_tables:
        try:
            result = supabase_client.table(table_name).select("id").limit(1).execute()
            print(f"[OK] Table '{table_name}' exists and is accessible")
        except Exception as e:
            error_msg = str(e).lower()
            if "relation" in error_msg and "does not exist" in error_msg:
                print(f"[ERROR] Table '{table_name}' does not exist")
                all_tables_exist = False
            elif "permission" in error_msg or "policy" in error_msg:
                print(f"[WARNING] Table '{table_name}' exists but RLS may be blocking access")
            else:
                print(f"[WARNING] Table '{table_name}' check failed: {e}")
    
    print()
    
    if all_tables_exist:
        print("=" * 60)
        print("[SUCCESS] All required tables are present")
        print("=" * 60)
        print()
        print("Next steps:")
        print("1. Start FastAPI server: cd api && uvicorn main:app --reload --port 8000")
        print("2. Start Next.js dev server: npm run dev")
        print("3. Test the 3-worker system with live monitoring")
    else:
        print("=" * 60)
        print("[ERROR] Some tables are missing")
        print("   Please run api/init_tables.sql in Supabase SQL Editor")
        print("=" * 60)
        
except ImportError:
    print("[ERROR] Supabase Python package not installed")
    print("   Run: pip install supabase")
except Exception as e:
    print(f"[ERROR] Verification failed: {e}")

print()

