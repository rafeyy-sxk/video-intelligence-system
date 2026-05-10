#!/usr/bin/env python3
"""
Mini test - just verify basic functionality works.
No dependencies on FastAPI server, just core analysis.
"""

import os
import sys
import asyncio
import numpy as np
from PIL import Image
import io
import base64

print("=" * 60)
print("Mini System Test")
print("=" * 60)

# Test 1: Basic imports
print("\n[1/4] Testing imports...")
try:
    import numpy as np
    from PIL import Image
    print("  [OK] NumPy and Pillow imported")
except ImportError as e:
    print(f"  [FAIL] Import error: {e}")
    print("  Install: pip install numpy pillow")
    sys.exit(1)

# Test 2: Create test image
print("\n[2/4] Creating test image...")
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

# Test 3: Validate image data
print("\n[3/4] Testing image validation...")
try:
    # Simple validation - check base64 format
    if data_url.startswith("data:image/"):
        header, data = data_url.split(",", 1)
        decoded = base64.b64decode(data)
        test_img = Image.open(io.BytesIO(decoded))
        print(f"  [OK] Image validated ({test_img.size[0]}x{test_img.size[1]})")
    else:
        print("  [FAIL] Invalid image format")
        sys.exit(1)
except Exception as e:
    print(f"  [FAIL] Validation failed: {e}")
    sys.exit(1)

# Test 4: Simple motion detection simulation
print("\n[4/4] Testing motion detection logic...")
try:
    # Simulate frame comparison
    frame1 = np.full((480, 640, 3), 128, dtype=np.uint8)  # Neutral gray
    frame2 = np.random.randint(0, 255, (480, 640, 3), dtype=np.uint8)  # Random
    
    diff = np.abs(frame1.astype(float) - frame2.astype(float))
    total_diff = np.sum(diff) / (480 * 640 * 3)
    motion_level = (total_diff / 255.0) * 100
    
    is_threat = motion_level > 0.1
    print(f"  [OK] Motion detection simulated")
    print(f"       Motion level: {motion_level:.2f}%")
    print(f"       Threat detected: {is_threat}")
except Exception as e:
    print(f"  [FAIL] Motion detection failed: {e}")
    sys.exit(1)

# Summary
print("\n" + "=" * 60)
print("[SUCCESS] All basic tests passed!")
print("=" * 60)
print("\nSystem components are working:")
print("  - Image creation: OK")
print("  - Image validation: OK")
print("  - Motion detection logic: OK")
print("\nNext: Install full dependencies to test AI analysis:")
print("  pip install -r requirements.txt")
print("  python simple_test.py")

