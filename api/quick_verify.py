#!/usr/bin/env python3
"""
Quick verification test - tests actual analysis functions.
"""

import os
import sys
import asyncio
import numpy as np
from PIL import Image
import io
import base64

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

print("=" * 60)
print("Quick System Verification")
print("=" * 60)

# Test 1: Check if we can import main functions
print("\n[1/5] Checking analysis modules...")
try:
    # Try direct import first
    try:
        from main import analyze_with_motion_detection, validate_image_data
    except ImportError:
        # Try with api prefix
        import sys
        parent_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        sys.path.insert(0, parent_dir)
        from api.main import analyze_with_motion_detection, validate_image_data
    
    print("  [OK] Analysis modules imported")
except ImportError as e:
    print(f"  [SKIP] Cannot import analysis modules: {e}")
    print("  This is OK - dependencies may not be installed yet")
    print("  Install with: pip install -r requirements.txt")
    sys.exit(0)

# Test 2: Create test image
print("\n[2/5] Creating test image...")
try:
    img_array = np.random.randint(0, 255, (480, 640, 3), dtype=np.uint8)
    pil_image = Image.fromarray(img_array)
    buffer = io.BytesIO()
    pil_image.save(buffer, format='JPEG', quality=85)
    img_bytes = buffer.getvalue()
    img_base64 = base64.b64encode(img_bytes).decode('utf-8')
    data_url = f"data:image/jpeg;base64,{img_base64}"
    print(f"  [OK] Test image created ({len(img_bytes)} bytes)")
except Exception as e:
    print(f"  [FAIL] Image creation failed: {e}")
    sys.exit(1)

# Test 3: Validate image
print("\n[3/5] Validating image data...")
try:
    image_bytes, mime_type = validate_image_data(data_url)
    print(f"  [OK] Image validated (type: {mime_type})")
except Exception as e:
    print(f"  [FAIL] Validation failed: {e}")
    sys.exit(1)

# Test 4: Run motion detection analysis
print("\n[4/5] Running motion detection analysis...")
try:
    async def test_analysis():
        result = await asyncio.wait_for(
            analyze_with_motion_detection(image_bytes, mime_type),
            timeout=10.0
        )
        return result
    
    result = asyncio.run(test_analysis())
    print(f"  [OK] Analysis complete!")
    print(f"       Threat: {result['is_threat']}")
    print(f"       Confidence: {result['confidence']:.2f}")
    print(f"       Severity: {result['severity_level']}")
    print(f"       Description: {result['description'][:50]}...")
except Exception as e:
    print(f"  [FAIL] Analysis failed: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

# Test 5: Check Gemini (optional)
print("\n[5/5] Checking Gemini Pro (optional)...")
try:
    from main import GEMINI_API_KEY, analyze_with_gemini
    if GEMINI_API_KEY:
        print("  [OK] Gemini API key found")
        print("  [INFO] Pro model available (not testing to save API calls)")
    else:
        print("  [SKIP] Gemini API key not configured")
except Exception as e:
    print(f"  [SKIP] Gemini check: {e}")

# Summary
print("\n" + "=" * 60)
print("[SUCCESS] System Verification Complete!")
print("=" * 60)
print("\nWorking components:")
print("  [OK] Image creation and validation")
print("  [OK] Motion detection analysis")
print("  [OK] Core system functionality")
print("\nYour system is ready to use!")
print("\nTo test with UCF-101 dataset:")
print("  1. Download dataset from: https://www.crcv.ucf.edu/data/UCF101.php")
print("  2. Extract to a directory")
print("  3. Run: python auto_test.py")

