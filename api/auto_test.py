#!/usr/bin/env python3
"""
Automated testing script - finds and tests UCF-101 dataset automatically.
"""

import os
import sys
import asyncio
from pathlib import Path

# Setup imports
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, current_dir)

try:
    from video_processor import get_video_info, extract_frames, frame_to_base64
    from main import analyze_with_gemini, analyze_with_motion_detection, validate_image_data
except ImportError as e:
    print(f"Error: Could not import required modules: {e}")
    print("Installing dependencies...")
    print("Run: pip install opencv-python numpy tqdm")
    sys.exit(1)

def find_ucf_dataset():
    """Search for UCF-101 dataset in common locations."""
    search_paths = [
        "C:/datasets/UCF-101",
        "D:/datasets/UCF-101",
        "E:/datasets/UCF-101",
        "./datasets/UCF-101",
        "../datasets/UCF-101",
        os.path.expanduser("~/datasets/UCF-101"),
        os.path.expanduser("~/Downloads/UCF-101"),
    ]
    
    for path in search_paths:
        if os.path.exists(path):
            # Verify it's actually UCF-101
            video_files = list(Path(path).rglob("*.avi"))
            if len(video_files) > 0:
                return path
    
    return None

def main():
    print("=" * 60)
    print("Automated UCF-101 Testing")
    print("=" * 60)
    
    # Find dataset
    print("\nSearching for UCF-101 dataset...")
    dataset_path = find_ucf_dataset()
    
    if not dataset_path:
        print("\n✗ UCF-101 dataset not found!")
        print("\nPlease:")
        print("1. Download from: https://www.crcv.ucf.edu/data/UCF101.php")
        print("2. Extract to a directory (e.g., C:/datasets/UCF-101)")
        print("3. Run this script again")
        print("\nOr run: python download_ucf101.py")
        return
    
    print(f"✓ Found dataset at: {dataset_path}")
    
    # Count videos
    video_files = list(Path(dataset_path).rglob("*.avi"))
    print(f"✓ Found {len(video_files)} video files")
    
    # Ask for test parameters
    print("\nTest Configuration:")
    use_pro = input("Use Pro (Gemini) model? (y/n, default: n): ").strip().lower() == 'y'
    
    max_videos_input = input("Number of videos to test (default: 5, Enter for all): ").strip()
    if max_videos_input:
        try:
            max_videos = int(max_videos_input)
        except:
            max_videos = None
    else:
        max_videos = 5
    
    if max_videos is None:
        confirm = input(f"Test ALL {len(video_files)} videos? (y/n): ").strip().lower()
        if confirm != 'y':
            max_videos = 5
            print(f"Using default: {max_videos} videos")
    
    # Run test
    print(f"\n{'='*60}")
    print("Starting Test")
    print(f"{'='*60}\n")
    
    asyncio.run(test_dataset_directory(
        dataset_path,
        use_pro=use_pro,
        max_videos=max_videos
    ))

if __name__ == '__main__':
    main()

