#!/usr/bin/env python3
"""
Batch processing script for UCF-101 dataset evaluation.

Usage:
    python test_ucf_dataset.py --dataset_path /path/to/ucf101 --output results.json
"""

import os
import json
import argparse
import asyncio
from pathlib import Path
from typing import List, Dict
from tqdm import tqdm
import sys

# Add parent directory to path to import modules
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
sys.path.insert(0, parent_dir)
sys.path.insert(0, current_dir)

try:
    from video_processor import extract_frames, frame_to_base64, get_video_info
    from main import analyze_with_gemini, analyze_with_motion_detection, validate_image_data
except ImportError:
    from api.video_processor import extract_frames, frame_to_base64, get_video_info
    from api.main import analyze_with_gemini, analyze_with_motion_detection, validate_image_data
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# Initialize Gemini
GEMINI_API_KEY = os.getenv("GEMINI_PRO_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

async def analyze_frame_pro(frame_base64: str) -> Dict:
    """Analyze frame using Pro (Gemini) model."""
    try:
        image_bytes, mime_type = validate_image_data(frame_base64)
        result = await asyncio.wait_for(
            analyze_with_gemini(image_bytes, mime_type),
            timeout=30.0
        )
        return result
    except Exception as e:
        return {
            "is_threat": False,
            "description": f"Analysis error: {str(e)}",
            "confidence": 0.0,
            "severity_level": "low",
            "error": str(e)
        }

async def analyze_frame_free(frame_base64: str) -> Dict:
    """Analyze frame using Free (motion detection) model."""
    try:
        image_bytes, mime_type = validate_image_data(frame_base64)
        result = await asyncio.wait_for(
            analyze_with_motion_detection(image_bytes, mime_type),
            timeout=10.0
        )
        return result
    except Exception as e:
        return {
            "is_threat": False,
            "description": f"Analysis error: {str(e)}",
            "confidence": 0.0,
            "severity_level": "low",
            "error": str(e)
        }

def find_video_files(dataset_path: str, extensions: List[str] = ['.avi', '.mp4', '.mkv']) -> List[str]:
    """Find all video files in dataset directory."""
    video_files = []
    dataset_path = Path(dataset_path)
    
    for ext in extensions:
        video_files.extend(dataset_path.rglob(f"*{ext}"))
        video_files.extend(dataset_path.rglob(f"*{ext.upper()}"))
    
    return [str(f) for f in video_files]

async def process_video_file(
    video_path: str,
    use_pro: bool = False,
    frame_interval: int = 30,
    max_frames_per_video: int = 10
) -> Dict:
    """Process a single video file."""
    try:
        video_info = get_video_info(video_path)
        frames = extract_frames(video_path, frame_interval, max_frames_per_video)
        
        results = []
        for frame_num, frame_array in frames:
            frame_base64 = frame_to_base64(frame_array)
            
            if use_pro and GEMINI_API_KEY:
                analysis = await analyze_frame_pro(frame_base64)
            else:
                analysis = await analyze_frame_free(frame_base64)
            
            results.append({
                'frame_number': frame_num,
                'analysis': analysis
            })
        
        # Calculate statistics
        threat_count = sum(1 for r in results if r['analysis'].get('is_threat', False))
        avg_confidence = sum(r['analysis'].get('confidence', 0) for r in results) / len(results) if results else 0
        
        return {
            'video_path': video_path,
            'video_info': video_info,
            'frames_processed': len(results),
            'threat_detections': threat_count,
            'threat_rate': threat_count / len(results) if results else 0,
            'avg_confidence': avg_confidence,
            'frame_results': results
        }
    
    except Exception as e:
        return {
            'video_path': video_path,
            'error': str(e),
            'frames_processed': 0
        }

async def process_dataset(
    dataset_path: str,
    output_path: str,
    use_pro: bool = False,
    frame_interval: int = 30,
    max_frames_per_video: int = 10,
    max_videos: int = None
):
    """Process entire UCF-101 dataset."""
    print(f"Scanning dataset: {dataset_path}")
    video_files = find_video_files(dataset_path)
    
    if max_videos:
        video_files = video_files[:max_videos]
    
    print(f"Found {len(video_files)} video files")
    print(f"Mode: {'Pro (Gemini)' if use_pro else 'Free (Motion Detection)'}")
    print(f"Processing {max_frames_per_video} frames per video (interval: {frame_interval})")
    
    results = []
    
    for video_path in tqdm(video_files, desc="Processing videos"):
        result = await process_video_file(
            video_path,
            use_pro=use_pro,
            frame_interval=frame_interval,
            max_frames_per_video=max_frames_per_video
        )
        results.append(result)
        
        # Save intermediate results
        if len(results) % 10 == 0:
            with open(output_path, 'w') as f:
                json.dump({
                    'summary': {
                        'total_videos': len(results),
                        'mode': 'pro' if use_pro else 'free',
                        'frame_interval': frame_interval,
                        'max_frames_per_video': max_frames_per_video
                    },
                    'results': results
                }, f, indent=2)
    
    # Calculate overall statistics
    total_frames = sum(r.get('frames_processed', 0) for r in results)
    total_threats = sum(r.get('threat_detections', 0) for r in results)
    successful_videos = sum(1 for r in results if 'error' not in r)
    
    summary = {
        'total_videos': len(video_files),
        'successful_videos': successful_videos,
        'failed_videos': len(video_files) - successful_videos,
        'total_frames_processed': total_frames,
        'total_threat_detections': total_threats,
        'overall_threat_rate': total_threats / total_frames if total_frames > 0 else 0,
        'mode': 'pro' if use_pro else 'free',
        'frame_interval': frame_interval,
        'max_frames_per_video': max_frames_per_video
    }
    
    final_results = {
        'summary': summary,
        'results': results
    }
    
    with open(output_path, 'w') as f:
        json.dump(final_results, f, indent=2)
    
    print(f"\n{'='*60}")
    print("Evaluation Complete")
    print(f"{'='*60}")
    print(f"Total videos processed: {summary['total_videos']}")
    print(f"Successful: {summary['successful_videos']}")
    print(f"Failed: {summary['failed_videos']}")
    print(f"Total frames: {summary['total_frames_processed']}")
    print(f"Threat detections: {summary['total_threat_detections']}")
    print(f"Overall threat rate: {summary['overall_threat_rate']:.2%}")
    print(f"\nResults saved to: {output_path}")

def main():
    parser = argparse.ArgumentParser(description='Test Video Intelligence on UCF-101 Dataset')
    parser.add_argument('--dataset_path', type=str, required=True,
                       help='Path to UCF-101 dataset directory')
    parser.add_argument('--output', type=str, default='ucf_evaluation_results.json',
                       help='Output JSON file path')
    parser.add_argument('--pro', action='store_true',
                       help='Use Pro (Gemini) model instead of Free model')
    parser.add_argument('--frame_interval', type=int, default=30,
                       help='Extract every Nth frame (default: 30)')
    parser.add_argument('--max_frames', type=int, default=10,
                       help='Maximum frames per video (default: 10)')
    parser.add_argument('--max_videos', type=int, default=None,
                       help='Maximum videos to process (for testing)')
    
    args = parser.parse_args()
    
    if not os.path.exists(args.dataset_path):
        print(f"Error: Dataset path does not exist: {args.dataset_path}")
        return
    
    asyncio.run(process_dataset(
        args.dataset_path,
        args.output,
        use_pro=args.pro,
        frame_interval=args.frame_interval,
        max_frames_per_video=args.max_frames,
        max_videos=args.max_videos
    ))

if __name__ == '__main__':
    main()

