# UCF-101 Dataset Testing Setup

## Quick Start

### 1. Install Dependencies

```bash
cd api
pip install opencv-python numpy tqdm
```

Or install all requirements:
```bash
pip install -r requirements.txt
```

### 2. Download UCF-101 Dataset

- Official: https://www.crcv.ucf.edu/data/UCF101.php
- Extract to a directory (e.g., `C:/datasets/UCF-101/`)

### 3. Run Quick Test

**Easiest way - Interactive script:**
```bash
cd api
python quick_test.py
```

This will prompt you for:
- Dataset path
- Model choice (Pro/Free)
- Number of videos to test

**Command line - Full control:**
```bash
cd api
python test_ucf_dataset.py --dataset_path C:/datasets/UCF-101 --max_videos 10
```

## Options

### Quick Test (quick_test.py)
- Interactive prompts
- Tests 5 videos by default
- Shows real-time progress
- Saves results to JSON

### Full Test (test_ucf_dataset.py)
- Command-line arguments
- Processes entire dataset
- More detailed statistics
- Progress bars with tqdm

### Arguments:
- `--dataset_path`: Path to UCF-101 folder
- `--output`: Output JSON file name
- `--pro`: Use Gemini Pro model (slower, more accurate)
- `--frame_interval`: Extract every Nth frame (default: 30)
- `--max_frames`: Frames per video (default: 10)
- `--max_videos`: Limit videos for testing

## Example Commands

**Test 10 videos with Free model:**
```bash
python test_ucf_dataset.py --dataset_path C:/datasets/UCF-101 --max_videos 10
```

**Test full dataset with Pro model:**
```bash
python test_ucf_dataset.py --dataset_path C:/datasets/UCF-101 --pro --output ucf_pro_full.json
```

**Custom frame sampling:**
```bash
python test_ucf_dataset.py --dataset_path C:/datasets/UCF-101 --frame_interval 60 --max_frames 5 --max_videos 20
```

## Output

Results are saved as JSON with:
- Per-video analysis
- Frame-by-frame results
- Threat detection statistics
- Confidence scores
- Overall summary

## Performance

- **Free Model**: ~1-2 seconds per frame
- **Pro Model**: ~3-5 seconds per frame (Gemini API)
- **12GB Dataset**: Expect several hours for full processing

**Recommendation**: Start with `--max_videos 10` to test setup.

## Troubleshooting

**Import errors:**
- Make sure you're in the `api` directory
- Install all requirements: `pip install -r requirements.txt`

**Video file errors:**
- Check that OpenCV can read your video format
- UCF-101 uses .avi files (should work with opencv-python)

**Gemini API errors:**
- Check `GEMINI_PRO_API_KEY` in `api/.env`
- Pro model requires valid API key

