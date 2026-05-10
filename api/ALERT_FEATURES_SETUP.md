# Alert Features Setup Guide

## Implemented Features

### ✅ 1. Audio Alerts
- Browser notification sounds when alerts trigger
- Fallback audio generation if sound file not available
- Automatic initialization on page load

### ✅ 2. Screenshot Capture
- Automatic screenshot capture on alert trigger
- Screenshots saved to local downloads
- Screenshots uploaded to backend and database
- Screenshots attached to email notifications

### ✅ 3. Email Notifications
- SMTP email support
- HTML email templates
- Screenshot attachments
- Configurable via environment variables

### ✅ 4. Webhook Integration
- POST requests to external webhooks
- JSON payload with alert data
- Configurable webhook URL
- Async processing (non-blocking)

### ✅ 5. Browser Push Notifications
- Native browser notifications
- Permission request handling
- Auto-dismiss after 10 seconds
- Click to focus window

## Environment Variables

Add these to `api/.env`:

```bash
# Email Notifications (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=your-email@gmail.com

# Default alert email (or use USER_EMAIL_{user_id} for per-user)
DEFAULT_ALERT_EMAIL=alerts@yourdomain.com

# Webhook Integration
WEBHOOK_URL=https://your-webhook-endpoint.com/alerts
```

## Database Setup

Run the updated `api/init_tables.sql` in Supabase to create the `alert_screenshots` table.

## How It Works

1. **Motion Detected** → Alert triggered
2. **Audio Alert** → Browser plays sound
3. **Screenshot** → Frame captured from video
4. **Browser Notification** → Native notification shown
5. **Database** → Event and screenshot saved
6. **Email** → Notification sent (if configured)
7. **Webhook** → POST request sent (if configured)

## Testing

1. Start monitoring
2. Trigger motion (wave hand in front of camera)
3. Check:
   - Audio plays
   - Browser notification appears
   - Screenshot downloads
   - Email received (if configured)
   - Webhook called (if configured)

## Configuration

All features work automatically once configured. Features gracefully degrade if not configured (no errors, just skipped).


