#!/usr/bin/env python3
"""
Quick test script for UCF-101 dataset.
Simplified version for easy testing.
"""

import os
import sys
import asyncio
import json
from pathlib import Path

# Setup paths
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, current_dir)

try:
    from video_processor import extract_frames, frame_to_base64, get_video_info
    from main import analyze_with_gemini, analyze_with_motion_detection, validate_image_data
except ImportError as e:
    print(f"Import error: {e}")
    print("Make sure you're running from the api directory")
    sys.exit(1)

async def test_single_video(video_path: str, use_pro: bool = False):
    """Test a single video file."""
    print(f"\nTesting video: {video_path}")
    
    if not os.path.exists(video_path):
        print(f"Error: Video not found: {video_path}")
        return
    
    try:
        # Get video info
        info = get_video_info(video_path)
        print(f"  Duration: {info['duration']:.2f}s")
        print(f"  FPS: {info['fps']:.2f}")
        print(f"  Resolution: {info['width']}x{info['height']}")
        print(f"  Total frames: {info['frame_count']}")
        
        # Extract sample frames
        print(f"\n  Extracting frames...")
        frames = extract_frames(video_path, frame_interval=30, max_frames=5)
        print(f"  Extracted {len(frames)} frames")
        
        # Analyze frames
        print(f"  Analyzing frames ({'Pro' if use_pro else 'Free'} model)...")
        results = []
        
        for frame_num, frame_array in frames:
            frame_base64 = frame_to_base64(frame_array)
            
            try:
                image_bytes, mime_type = validate_image_data(frame_base64)
                
                if use_pro:
                    result = await analyze_with_gemini(image_bytes, mime_type)
                else:
                    result = await analyze_with_motion_detection(image_bytes, mime_type)
                
                results.append({
                    'frame': frame_num,
                    'threat': result['is_threat'],
                    'confidence': result['confidence'],
                    'severity': result['severity_level']
                })
                
                print(f"    Frame {frame_num}: Threat={result['is_threat']}, Confidence={result['confidence']:.2f}")
            
            except Exception as e:
                print(f"    Frame {frame_num}: Error - {e}")
        
        # Summary
        threat_count = sum(1 for r in results if r['threat'])
        print(f"\n  Summary:")
        print(f"    Frames analyzed: {len(results)}")
        print(f"    Threats detected: {threat_count}")
        print(f"    Threat rate: {threat_count/len(results)*100:.1f}%")
        
        return results
    
    except Exception as e:
        print(f"  Error processing video: {e}")
        return None

async def test_dataset_directory(dataset_path: str, use_pro: bool = False, max_videos: int = 5):
    """Test multiple videos from dataset directory."""
    print(f"\n{'='*60}")
    print(f"UCF-101 Dataset Testing")
    print(f"{'='*60}")
    print(f"Dataset path: {dataset_path}")
    print(f"Model: {'Pro (Gemini)' if use_pro else 'Free (Motion Detection)'}")
    print(f"Max videos: {max_videos}")
    
    # Find video files
    video_extensions = ['.avi', '.mp4', '.mkv']
    video_files = []
    
    for ext in video_extensions:
        video_files.extend(Path(dataset_path).rglob(f"*{ext}"))
        video_files.extend(Path(dataset_path).rglob(f"*{ext.upper()}"))
    
    video_files = [str(f) for f in video_files[:max_videos]]
    
    if not video_files:
        print(f"\nNo video files found in: {dataset_path}")
        return
    
    print(f"\nFound {len(video_files)} video files")
    print(f"{'='*60}\n")
    
    all_results = []
    
    for i, video_path in enumerate(video_files, 1):
        print(f"\n[{i}/{len(video_files)}] Processing: {os.path.basename(video_path)}")
        results = await test_single_video(video_path, use_pro)
        if results:
            all_results.append({
                'video': video_path,
                'results': results
            })
    
    # Overall summary
    total_frames = sum(len(r['results']) for r in all_results)
    total_threats = sum(sum(1 for fr in r['results'] if fr['threat']) for r in all_results)
    
    print(f"\n{'='*60}")
    print("Overall Summary")
    print(f"{'='*60}")
    print(f"Videos processed: {len(all_results)}")
    print(f"Total frames analyzed: {total_frames}")
    print(f"Total threats detected: {total_threats}")
    if total_frames > 0:
        print(f"Overall threat rate: {total_threats/total_frames*100:.2f}%")
    
    # Save results
    output_file = f"ucf_test_results_{'pro' if use_pro else 'free'}.json"
    with open(output_file, 'w') as f:
        json.dump({
            'mode': 'pro' if use_pro else 'free',
            'videos_processed': len(all_results),
            'total_frames': total_frames,
            'total_threats': total_threats,
            'results': all_results
        }, f, indent=2)
    
    print(f"\nResults saved to: {output_file}")

def main():
    print("UCF-101 Dataset Testing Tool")
    print("=" * 60)
    
    dataset_path = input("\nEnter UCF-101 dataset path: ").strip()
    
    if not dataset_path or not os.path.exists(dataset_path):
        print(f"Error: Path does not exist: {dataset_path}")
        return
    
    use_pro_input = input("Use Pro (Gemini) model? (y/n, default: n): ").strip().lower()
    use_pro = use_pro_input == 'y'
    
    max_videos_input = input("Max videos to test (default: 5): ").strip()
    max_videos = int(max_videos_input) if max_videos_input else 5
    
    asyncio.run(test_dataset_directory(dataset_path, use_pro, max_videos))

if __name__ == '__main__':
    main()

