# Quick Test Guide

## Option 1: Automated Setup (Windows)
```bash
cd api
setup_and_test.bat
```

## Option 2: Manual Setup

### 1. Install Dependencies
```bash
cd api
pip install -r requirements.txt
```

### 2. Run Quick Test
```bash
python simple_test.py
```

## Option 3: Test with UCF-101 Dataset

### If you have the dataset:
```bash
cd api
python auto_test.py
```

### If you need to download:
```bash
cd api
python download_ucf101.py
```

## What Gets Tested

- Image validation
- Motion detection analysis
- Free tier model functionality
- System integration

## Expected Output

```
============================================================
Video Intelligence System - Quick Test
============================================================

[OK] Analysis modules loaded

Creating test image...
[OK] Test image created

Testing motion detection analysis...

[OK] Analysis complete!
  Threat detected: False
  Confidence: 0.XX
  Severity: low
  Description: ...

============================================================
[SUCCESS] System is working correctly!
============================================================
```

