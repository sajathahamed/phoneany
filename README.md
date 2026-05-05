# 🛡️ Anti-Theft Security App

A React Native Android app that silently captures photos and device information when theft triggers are detected, uploading evidence to Supabase for remote viewing.

> **Disguised as "Battery Manager"** to prevent thieves from recognizing and uninstalling it.

## Features

### 📱 Mobile App (React Native)
- **Wrong PIN Detection**: Captures photo after 3+ failed unlock attempts
- **SIM Change Detection**: Triggers when SIM card is replaced
- **Charger Monitoring**: Triggers when charger is unplugged overnight (configurable hours)
- **Silent Capture**: Takes front camera photo without flash/sound
- **Background Service**: Runs persistently with foreground notification
- **Auto-Start on Boot**: Automatically restarts service after device reboot
- **GPS Location**: Captures current location with each trigger
- **Device Info**: Battery level, network type, IP address
- **Gallery Evidence**: Uploads last 5 photos from gallery

### 🖥️ Admin Dashboard (React + Vite)
- **Photo Gallery**: Grid view of all captured photos
- **Map View**: GPS locations plotted on Leaflet map
- **Real-time Updates**: Live updates via Supabase Realtime
- **Filters**: Filter by trigger type and date range
- **Responsive**: Works on mobile and desktop
- **Secure**: Protected by Supabase authentication

## Tech Stack

### Mobile App
- React Native (bare workflow)
- Native Android (Kotlin) for background services
- @supabase/supabase-js
- React Navigation

### Admin Dashboard
- React 18 + Vite
- Tailwind CSS
- Leaflet.js for maps
- Supabase JS Client

## Setup

### 1. Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)

2. Run this SQL in the SQL Editor:

```sql
-- Create captures table
CREATE TABLE captures (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT now(),
  trigger_reason TEXT,
  photo_url TEXT,
  latitude FLOAT,
  longitude FLOAT,
  battery_level INT,
  network_info TEXT,
  device_ip TEXT
);

-- Enable Row Level Security
ALTER TABLE captures ENABLE ROW LEVEL SECURITY;

-- Allow insert from anon key
CREATE POLICY "Allow inserts" ON captures
  FOR INSERT WITH CHECK (true);

-- Allow select for authenticated users
CREATE POLICY "Allow select" ON captures
  FOR SELECT USING (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE captures;
```

3. Create a Storage bucket:
   - Go to Storage → Create new bucket
   - Name: `theft-captures`
   - Set to Private
   - Add policy to allow uploads with anon key

4. Get your credentials:
   - Project URL: `https://your-project.supabase.co`
   - Anon Key: Found in Settings → API

### 2. Mobile App Setup

```bash
cd AntiTheftApp

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
# Edit .env with your Supabase credentials

# Install native dependencies
cd android
./gradlew clean

# Run on device (USB debugging enabled)
cd ..
npm run android
```

### 3. Admin Dashboard Setup

```bash
cd admin-dashboard

# Install dependencies
npm install

# Start development server
npm run dev
```

Open http://localhost:3000 and enter your Supabase credentials.

## Building APK

```bash
cd AntiTheftApp/android

# Debug APK
./gradlew assembleDebug
# Output: android/app/build/outputs/apk/debug/app-debug.apk

# Release APK (requires signing key)
./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

### Release Signing

1. Generate a keystore:
```bash
keytool -genkeypair -v -storetype PKCS12 -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

2. Add to `android/gradle.properties`:
```properties
MYAPP_RELEASE_STORE_FILE=my-release-key.keystore
MYAPP_RELEASE_KEY_ALIAS=my-key-alias
MYAPP_RELEASE_STORE_PASSWORD=*****
MYAPP_RELEASE_KEY_PASSWORD=*****
```

## Permissions Required

The app requests these Android permissions on first launch:

| Permission | Purpose |
|------------|---------|
| CAMERA | Silent photo capture |
| ACCESS_FINE_LOCATION | GPS coordinates |
| ACCESS_BACKGROUND_LOCATION | Location when screen off |
| READ_EXTERNAL_STORAGE | Gallery access |
| READ_PHONE_STATE | SIM detection |
| RECEIVE_BOOT_COMPLETED | Auto-start on boot |
| FOREGROUND_SERVICE | Background running |

## Device Admin

For wrong PIN detection to work, the app must be enabled as a Device Administrator:
1. Open the app
2. Go to Settings
3. Tap "Enable Device Admin"
4. Confirm in system settings

## Configuration

### In-App Settings
- **Supabase URL**: Your project URL
- **Supabase Key**: Your anon key  
- **App PIN**: Protect settings from unauthorized access
- **Monitoring Hours**: When to detect charger disconnection (default: 11 PM - 6 AM)

### Trigger Toggles
Each trigger can be enabled/disabled independently:
- ✅ Wrong PIN (enabled by default)
- ⬜ SIM Change
- ⬜ Charger Unplugged

## Architecture

```
AntiTheftApp/
├── android/
│   └── app/src/main/java/com/batterymanager/
│       ├── services/SecurityService.kt    # Background camera/GPS
│       ├── receivers/
│       │   ├── BootReceiver.kt           # Auto-start on boot
│       │   ├── PowerReceiver.kt          # Charger detection
│       │   ├── SimChangeReceiver.kt      # SIM detection
│       │   └── AuthFailReceiver.kt       # Wrong PIN detection
│       └── modules/SecurityServiceModule.kt  # React Native bridge
├── src/
│   ├── services/
│   │   ├── BackgroundService.js          # JS wrapper for native module
│   │   ├── CaptureService.js             # Process captures
│   │   └── UploadService.js              # Upload queue
│   ├── screens/
│   │   ├── HomeScreen.js                 # Main dashboard
│   │   ├── SettingsScreen.js             # Configuration
│   │   └── PreviewScreen.js              # Capture details
│   ├── components/
│   │   ├── ShieldAnimation.js            # Animated shield
│   │   ├── StatCard.js                   # Statistics display
│   │   └── TriggerToggle.js              # Toggle switches
│   └── lib/supabase.js                   # Supabase client

admin-dashboard/
├── src/
│   ├── pages/
│   │   ├── Login.jsx                     # Supabase connection
│   │   ├── Dashboard.jsx                 # Photo gallery
│   │   └── MapView.jsx                   # Location map
│   └── components/
│       ├── Layout.jsx                    # App shell
│       ├── CaptureCard.jsx               # List item
│       ├── PhotoGrid.jsx                 # Grid view
│       ├── FilterBar.jsx                 # Filters
│       └── StatsCards.jsx                # Statistics
```

## Security Notes

⚠️ **Important Considerations:**

1. **Legal**: Only install this app on your OWN devices
2. **Privacy**: Captured data is stored in your Supabase project
3. **Notification**: Android 8+ requires visible foreground notification
4. **Battery**: Background service may impact battery life
5. **Detection**: Sophisticated users may find and disable the app

## Troubleshooting

**Service not starting on boot?**
- Ensure battery optimization is disabled for the app
- Some manufacturers require additional whitelist settings

**Camera not capturing?**
- Check camera permissions in Android settings
- Ensure no other app is using the camera

**Location not accurate?**
- Enable high accuracy mode in Android location settings
- Ensure location permissions include "All the time"

**Uploads failing?**
- Check Supabase credentials in app settings
- Verify storage bucket policies allow uploads

## License

MIT License - Use at your own risk. Only for legitimate security purposes on devices you own.
