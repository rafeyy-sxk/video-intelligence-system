#!/usr/bin/env python3
"""
Test the system with a sample video or create synthetic test data.
Works even without UCF-101 dataset.
"""

import os
import sys
import asyncio
import numpy as np
from PIL import Image
import io
import base64

# Setup imports
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, current_dir)

try:
    from main import analyze_with_gemini, analyze_with_motion_detection, validate_image_data
except ImportError as e:
    print(f"Import error: {e}")
    print("Make sure dependencies are installed: pip install -r requirements.txt")
    sys.exit(1)

def create_test_image(width=640, height=480, has_motion=False):
    """Create a synthetic test image."""
    if has_motion:
        # Create image with variation (simulates motion)
        img_array = np.random.randint(0, 255, (height, width, 3), dtype=np.uint8)
    else:
        # Create uniform image (no motion)
        img_array = np.full((height, width, 3), 128, dtype=np.uint8)
    
    pil_image = Image.fromarray(img_array)
    buffer = io.BytesIO()
    pil_image.save(buffer, format='JPEG', quality=85)
    img_bytes = buffer.getvalue()
    img_base64 = base64.b64encode(img_bytes).decode('utf-8')
    return f"data:image/jpeg;base64,{img_base64}"

async def test_single_image(image_base64: str, use_pro: bool = False, description: str = "Test image"):
    """Test analysis on a single image."""
    print(f"\nTesting: {description}")
    
    try:
        image_bytes, mime_type = validate_image_data(image_base64)
        
        if use_pro:
            print("  Using Pro (Gemini) model...")
            result = await analyze_with_gemini(image_bytes, mime_type)
        else:
            print("  Using Free (Motion Detection) model...")
            result = await analyze_with_motion_detection(image_bytes, mime_type)
        
        print(f"  ✓ Threat detected: {result['is_threat']}")
        print(f"  ✓ Confidence: {result['confidence']:.2f}")
        print(f"  ✓ Severity: {result['severity_level']}")
        print(f"  ✓ Description: {result['description']}")
        
        return result
    
    except Exception as e:
        print(f"  ✗ Error: {e}")
        return None

async def run_synthetic_test(use_pro: bool = False, num_tests: int = 5):
    """Run tests with synthetic images."""
    print("=" * 60)
    print("Synthetic Image Testing")
    print("=" * 60)
    print(f"Model: {'Pro (Gemini)' if use_pro else 'Free (Motion Detection)'}")
    print(f"Tests: {num_tests} images")
    print("\nCreating test images...")
    
    results = []
    
    # Test with no motion
    print("\n" + "-" * 60)
    print("Test 1: Static Image (No Motion)")
    print("-" * 60)
    img1 = create_test_image(has_motion=False)
    result1 = await test_single_image(img1, use_pro, "Static image")
    if result1:
        results.append(('static', result1))
    
    # Test with motion
    print("\n" + "-" * 60)
    print("Test 2: Image with Variation (Motion)")
    print("-" * 60)
    img2 = create_test_image(has_motion=True)
    result2 = await test_single_image(img2, use_pro, "Image with motion")
    if result2:
        results.append(('motion', result2))
    
    # Additional random tests
    for i in range(3, num_tests + 1):
        print("\n" + "-" * 60)
        print(f"Test {i}: Random Image")
        print("-" * 60)
        has_motion = np.random.random() > 0.5
        img = create_test_image(has_motion=has_motion)
        result = await test_single_image(img, use_pro, f"Random image {i}")
        if result:
            results.append((f'random_{i}', result))
    
    # Summary
    print("\n" + "=" * 60)
    print("Test Summary")
    print("=" * 60)
    print(f"Total tests: {len(results)}")
    threats = sum(1 for _, r in results if r.get('is_threat', False))
    print(f"Threats detected: {threats}")
    avg_confidence = sum(r.get('confidence', 0) for _, r in results) / len(results) if results else 0
    print(f"Average confidence: {avg_confidence:.2f}")
    
    return results

def find_sample_video():
    """Look for any video file to test with."""
    common_paths = [
        "C:/",
        "D:/",
        "E:/",
        os.path.expanduser("~/Videos"),
        os.path.expanduser("~/Downloads"),
    ]
    
    video_extensions = ['.mp4', '.avi', '.mov', '.mkv']
    
    for path in common_paths:
        if os.path.exists(path):
            for root, dirs, files in os.walk(path):
                # Limit search depth
                depth = root[len(path):].count(os.sep)
                if depth > 3:
                    dirs[:] = []
                    continue
                
                for file in files:
                    if any(file.lower().endswith(ext) for ext in video_extensions):
                        full_path = os.path.join(root, file)
                        # Skip if too large (>500MB)
                        if os.path.getsize(full_path) < 500 * 1024 * 1024:
                            return full_path
    
    return None

async def test_with_video(video_path: str, use_pro: bool = False):
    """Test with an actual video file."""
    try:
        from video_processor import extract_frames, frame_to_base64, get_video_info
    except ImportError:
        print("Error: opencv-python not installed")
        print("Install with: pip install opencv-python")
        return
    
    print("=" * 60)
    print("Video File Testing")
    print("=" * 60)
    print(f"Video: {video_path}")
    
    try:
        info = get_video_info(video_path)
        print(f"Duration: {info['duration']:.2f}s")
        print(f"FPS: {info['fps']:.2f}")
        print(f"Resolution: {info['width']}x{info['height']}")
        
        print("\nExtracting frames...")
        frames = extract_frames(video_path, frame_interval=30, max_frames=3)
        print(f"Extracted {len(frames)} frames")
        
        results = []
        for frame_num, frame_array in frames:
            frame_base64 = frame_to_base64(frame_array)
            result = await test_single_image(
                frame_base64,
                use_pro,
                f"Frame {frame_num}"
            )
            if result:
                results.append(result)
        
        return results
    
    except Exception as e:
        print(f"Error processing video: {e}")
        return None

def main():
    print("=" * 60)
    print("Video Intelligence System - Automated Testing")
    print("=" * 60)
    
    print("\nOptions:")
    print("1. Test with synthetic images (no dataset needed)")
    print("2. Test with sample video file (if found)")
    print("3. Test with UCF-101 dataset (if available)")
    
    choice = input("\nChoose option (1/2/3): ").strip()
    
    use_pro = input("Use Pro (Gemini) model? (y/n, default: n): ").strip().lower() == 'y'
    
    if choice == "1":
        num_tests = input("Number of test images (default: 5): ").strip()
        num_tests = int(num_tests) if num_tests else 5
        asyncio.run(run_synthetic_test(use_pro, num_tests))
    
    elif choice == "2":
        print("\nSearching for sample video files...")
        video_path = find_sample_video()
        if video_path:
            print(f"Found: {video_path}")
            asyncio.run(test_with_video(video_path, use_pro))
        else:
            print("No sample video found. Using synthetic test instead.")
            asyncio.run(run_synthetic_test(use_pro, 5))
    
    elif choice == "3":
        from auto_test import find_ucf_dataset
        dataset_path = find_ucf_dataset()
        if dataset_path:
            from quick_test import test_dataset_directory
            max_videos = input("Number of videos (default: 5): ").strip()
            max_videos = int(max_videos) if max_videos else 5
            asyncio.run(test_dataset_directory(dataset_path, use_pro, max_videos))
        else:
            print("UCF-101 dataset not found.")
            print("Run: python download_ucf101.py")
    
    else:
        print("Invalid choice. Running synthetic test...")
        asyncio.run(run_synthetic_test(use_pro, 5))

if __name__ == '__main__':
    main()

