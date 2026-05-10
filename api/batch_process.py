#!/usr/bin/env python3
"""
Simplified batch processing for quick testing.
Run this script to process a single video or directory of videos.
"""

import asyncio
import sys
import os
from pathlib import Path

# Ensure we can import from api directory
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from test_ucf_dataset import process_dataset

if __name__ == '__main__':
    # Default paths - modify these for your setup
    DATASET_PATH = input("Enter UCF-101 dataset path: ").strip()
    
    if not DATASET_PATH or not os.path.exists(DATASET_PATH):
        print(f"Error: Path does not exist: {DATASET_PATH}")
        sys.exit(1)
    
    USE_PRO = input("Use Pro (Gemini) model? (y/n, default: n): ").strip().lower() == 'y'
    MAX_VIDEOS = input("Max videos to process (Enter for all): ").strip()
    MAX_VIDEOS = int(MAX_VIDEOS) if MAX_VIDEOS else None
    
    OUTPUT_PATH = f"ucf_results_{'pro' if USE_PRO else 'free'}.json"
    
    print(f"\nStarting batch processing...")
    print(f"Dataset: {DATASET_PATH}")
    print(f"Mode: {'Pro' if USE_PRO else 'Free'}")
    print(f"Output: {OUTPUT_PATH}")
    print(f"Max videos: {MAX_VIDEOS or 'All'}\n")
    
    asyncio.run(process_dataset(
        DATASET_PATH,
        OUTPUT_PATH,
        use_pro=USE_PRO,
        frame_interval=30,
        max_frames_per_video=10,
        max_videos=MAX_VIDEOS
    ))

