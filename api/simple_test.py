#!/usr/bin/env python3
"""
Simple standalone test - works without full dependencies.
Tests the core analysis functions.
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

def create_test_image(width=640, height=480):
    """Create a test image."""
    img_array = np.random.randint(0, 255, (height, width, 3), dtype=np.uint8)
    pil_image = Image.fromarray(img_array)
    buffer = io.BytesIO()
    pil_image.save(buffer, format='JPEG', quality=85)
    img_bytes = buffer.getvalue()
    img_base64 = base64.b64encode(img_bytes).decode('utf-8')
    return f"data:image/jpeg;base64,{img_base64}"

async def test_analysis():
    """Test the analysis system."""
    print("=" * 60)
    print("Video Intelligence System - Quick Test")
    print("=" * 60)
    
    # Check if we can import analysis functions
    try:
        from main import analyze_with_motion_detection, validate_image_data
        print("\n[OK] Analysis modules loaded")
    except ImportError as e:
        print(f"\n[ERROR] Could not import analysis modules: {e}")
        print("\nPlease install dependencies:")
        print("  pip install -r requirements.txt")
        return
    
    # Create test image
    print("\nCreating test image...")
    test_image = create_test_image()
    print("✓ Test image created")
    
    # Test motion detection
    print("\nTesting motion detection analysis...")
    try:
        image_bytes, mime_type = validate_image_data(test_image)
        result = await asyncio.wait_for(
            analyze_with_motion_detection(image_bytes, mime_type),
            timeout=10.0
        )
        
        print("\n[OK] Analysis complete!")
        print(f"  Threat detected: {result['is_threat']}")
        print(f"  Confidence: {result['confidence']:.2f}")
        print(f"  Severity: {result['severity_level']}")
        print(f"  Description: {result['description']}")
        
        print("\n" + "=" * 60)
        print("[SUCCESS] System is working correctly!")
        print("=" * 60)
        
    except Exception as e:
        print(f"\n[ERROR] Analysis failed: {e}")
        import traceback
        traceback.print_exc()

if __name__ == '__main__':
    asyncio.run(test_analysis())

