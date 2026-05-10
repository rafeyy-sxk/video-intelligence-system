#!/usr/bin/env python3
"""
Script to download and extract UCF-101 dataset.
Note: This requires manual download due to size (12GB).
"""

import os
import sys
import zipfile
import urllib.request
from pathlib import Path

UCF101_URL = "https://www.crcv.ucf.edu/data/UCF101/UCF101.rar"
UCF101_SPLITS_URL = "https://www.crcv.ucf.edu/data/UCF101/UCF101TrainTestSplits-RecognitionTask.zip"

def download_file(url: str, output_path: str, description: str = "file"):
    """Download a file with progress."""
    print(f"\nDownloading {description}...")
    print(f"URL: {url}")
    print(f"Output: {output_path}")
    
    try:
        def progress_hook(count, block_size, total_size):
            percent = int(count * block_size * 100 / total_size)
            print(f"\rProgress: {percent}%", end='', flush=True)
        
        urllib.request.urlretrieve(url, output_path, progress_hook)
        print(f"\n✓ Downloaded: {output_path}")
        return True
    except Exception as e:
        print(f"\n✗ Download failed: {e}")
        return False

def extract_zip(zip_path: str, extract_to: str):
    """Extract ZIP file."""
    print(f"\nExtracting {zip_path}...")
    try:
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(extract_to)
        print(f"✓ Extracted to: {extract_to}")
        return True
    except Exception as e:
        print(f"✗ Extraction failed: {e}")
        return False

def check_dataset(dataset_path: str) -> bool:
    """Check if dataset exists and is valid."""
    path = Path(dataset_path)
    if not path.exists():
        return False
    
    # Check for video files
    video_files = list(path.rglob("*.avi"))
    return len(video_files) > 0

def main():
    print("=" * 60)
    print("UCF-101 Dataset Downloader")
    print("=" * 60)
    print("\nNote: UCF-101 dataset is ~12GB")
    print("Manual download recommended due to size.")
    print("\nOfficial download page:")
    print("https://www.crcv.ucf.edu/data/UCF101.php")
    
    dataset_path = input("\nEnter dataset directory (e.g., C:/datasets/UCF-101): ").strip()
    
    if not dataset_path:
        print("No path provided. Exiting.")
        return
    
    dataset_path = Path(dataset_path)
    dataset_path.mkdir(parents=True, exist_ok=True)
    
    # Check if already exists
    if check_dataset(str(dataset_path)):
        print(f"\n✓ Dataset already exists at: {dataset_path}")
        print(f"Found video files. Ready for testing!")
        return
    
    print(f"\nDataset will be saved to: {dataset_path}")
    print("\nOptions:")
    print("1. Manual download (recommended)")
    print("2. Attempt automatic download (may fail due to size)")
    
    choice = input("\nChoose option (1/2): ").strip()
    
    if choice == "1":
        print("\n" + "=" * 60)
        print("Manual Download Instructions")
        print("=" * 60)
        print("\n1. Visit: https://www.crcv.ucf.edu/data/UCF101.php")
        print("2. Download: UCF101.rar (main dataset)")
        print("3. Download: UCF101TrainTestSplits-RecognitionTask.zip (optional)")
        print(f"4. Extract UCF101.rar to: {dataset_path}")
        print("\nAfter extraction, run this script again to verify.")
        
    elif choice == "2":
        print("\nAttempting automatic download...")
        print("Warning: This may take a very long time (12GB)")
        
        rar_path = dataset_path / "UCF101.rar"
        
        if download_file(UCF101_URL, str(rar_path), "UCF-101 dataset"):
            print("\nNote: RAR files require special extraction tools.")
            print("Please extract manually using 7-Zip or WinRAR.")
            print(f"Extract to: {dataset_path}")
    else:
        print("Invalid choice.")

if __name__ == '__main__':
    main()

