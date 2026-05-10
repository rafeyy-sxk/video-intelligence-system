# UCF-101 Dataset Testing Guide

## Setup

1. Install additional dependencies:
```bash
cd api
pip install opencv-python numpy tqdm
```

2. Download UCF-101 dataset:
   - Official site: https://www.crcv.ucf.edu/data/UCF101.php
   - Extract to a directory (e.g., `C:/datasets/ucf101/`)

## Usage

### Option 1: Interactive Script
```bash
cd api
python batch_process.py
```

### Option 2: Command Line
```bash
cd api
python test_ucf_dataset.py --dataset_path /path/to/ucf101 --output results.json
```

### Options:
- `--dataset_path`: Path to UCF-101 dataset directory
- `--output`: Output JSON file (default: ucf_evaluation_results.json)
- `--pro`: Use Pro (Gemini) model (default: Free motion detection)
- `--frame_interval`: Extract every Nth frame (default: 30)
- `--max_frames`: Max frames per video (default: 10)
- `--max_videos`: Limit number of videos for testing

### Examples:

**Quick test (10 videos, Free model):**
```bash
python test_ucf_dataset.py --dataset_path C:/datasets/ucf101 --max_videos 10
```

**Full dataset with Pro model:**
```bash
python test_ucf_dataset.py --dataset_path C:/datasets/ucf101 --pro --output ucf_pro_results.json
```

**Custom frame sampling:**
```bash
python test_ucf_dataset.py --dataset_path C:/datasets/ucf101 --frame_interval 60 --max_frames 5
```

## Output Format

Results are saved as JSON with:
- Summary statistics (total videos, frames, threat rate)
- Per-video results with frame-by-frame analysis
- Error handling for failed videos

## Performance Notes

- Processing 12GB dataset will take significant time
- Pro model (Gemini) is slower but more accurate
- Free model is faster but uses basic motion detection
- Consider using `--max_videos` for initial testing

