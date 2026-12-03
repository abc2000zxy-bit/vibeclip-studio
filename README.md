# VibeClip Studio

A mobile-first animated greeting creator for birthdays, anniversaries, weddings, festivals and other celebrations.

## Features
- Occasion-based greeting editor with design templates
- Animated preview with flying decorative graphics
- Motion controls: entrance direction, background effects, particles and intensity
- 3D-style text materials and a decorative object library
- Real-time 3D stage (Three.js) with sphere, ring and gift box shapes; drag to rotate
- Layer timeline: start time and duration for the heading, recipient name and decorative object
- Local photo and music selection, with photo opacity and blur
- Animated GIF export and animated video export (MP4 where supported, otherwise WebM)
- Optional background music mixed into exported video
- PNG export and WhatsApp sharing through the Android share sheet
- Save and load draft settings on the device

## Requirements
- Node.js 20 or later
- npm
- Android Studio (only for building the APK on your own computer)
- Java/JDK 21 (matching the Android Gradle Plugin used by Capacitor 7)

## Run in the browser
```bash
npm install
npm run dev
