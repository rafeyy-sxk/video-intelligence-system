import cv2
import numpy as np
from typing import List, Tuple, Optional
import os
from PIL import Image
import io
import base64

def extract_frames(video_path: str, frame_interval: int = 30, max_frames: Optional[int] = None) -> List[Tuple[int, np.ndarray]]:
    """
    Extract frames from video file.
    
    Args:
        video_path: Path to video file
        frame_interval: Extract every Nth frame (default: 30, ~1 frame per second at 30fps)
        max_frames: Maximum number of frames to extract (None for all)
    
    Returns:
        List of tuples (frame_number, frame_array)
    """
    if not os.path.exists(video_path):
        raise FileNotFoundError(f"Video file not found: {video_path}")
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError(f"Could not open video file: {video_path}")
    
    frames = []
    frame_count = 0
    extracted_count = 0
    
    try:
        fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        print(f"Processing video: {video_path}")
        print(f"FPS: {fps}, Total frames: {total_frames}")
        
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            
            if frame_count % frame_interval == 0:
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                frames.append((frame_count, frame_rgb))
                extracted_count += 1
                
                if max_frames and extracted_count >= max_frames:
                    break
            
            frame_count += 1
    
    finally:
        cap.release()
    
    return frames

def frame_to_base64(frame: np.ndarray) -> str:
    """Convert numpy array frame to base64 data URL."""
    pil_image = Image.fromarray(frame)
    buffer = io.BytesIO()
    pil_image.save(buffer, format='JPEG', quality=85)
    img_bytes = buffer.getvalue()
    img_base64 = base64.b64encode(img_bytes).decode('utf-8')
    return f"data:image/jpeg;base64,{img_base64}"

def process_video_batch(
    video_path: str,
    frame_interval: int = 30,
    max_frames: Optional[int] = None,
    callback: Optional[callable] = None
) -> List[dict]:
    """
    Process video and extract frames for analysis.
    
    Args:
        video_path: Path to video file
        frame_interval: Extract every Nth frame
        max_frames: Maximum frames to process
        callback: Optional callback function(frame_number, frame_array) -> analysis_result
    
    Returns:
        List of analysis results
    """
    frames = extract_frames(video_path, frame_interval, max_frames)
    results = []
    
    for frame_num, frame_array in frames:
        frame_base64 = frame_to_base64(frame_array)
        
        if callback:
            result = callback(frame_num, frame_base64)
            result['frame_number'] = frame_num
            results.append(result)
        else:
            results.append({
                'frame_number': frame_num,
                'frame_base64': frame_base64
            })
    
    return results

def get_video_info(video_path: str) -> dict:
    """Get video metadata."""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError(f"Could not open video: {video_path}")
    
    info = {
        'fps': cap.get(cv2.CAP_PROP_FPS),
        'frame_count': int(cap.get(cv2.CAP_PROP_FRAME_COUNT)),
        'width': int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
        'height': int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)),
        'duration': 0
    }
    
    if info['fps'] > 0:
        info['duration'] = info['frame_count'] / info['fps']
    
    cap.release()
    return info

