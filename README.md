# Antilost

**Offline Visual Navigation & Fair Transit Fare Guide**

Antilost helps newcomers, students, and travelers navigate unfamiliar towns across Kwara and Nigeria without getting lost or overcharged—combining indigene-uploaded landmark photos, verified transport fare ranges, voice-note AI assistance, and offline access.

Built for the **Kwara AI Hackathon 2026**.

---

## The Problem
Newcomers, students, corps members, and travelers arriving in unfamiliar Nigerian towns often face two everyday challenges:
1. **Unfamiliar landmarks & drop-off points:** Street names rarely match how locals actually navigate junctions, gates, and bus stops.
2. **Lack of fare transparency:** Fluctuating transport prices (*okada*, *keke*, and commercial buses) leave newcomers vulnerable to overcharging.
3. **Unreliable connectivity:** Most standard map apps fail when mobile data drops or miss hyper-local visual cues.

## The Solution
Antilost turns local street knowledge into an accessible, offline-ready web app powered by two distinct user roles:

* **Travelers / Newcomers**
  * Browse real photos of junctions, bus stops, and drop-off points with visual cues.
  * Check verified fare ranges (*Normal*, *Rush Hour*, *Night/Rain*) by vehicle type (*Keke*, *Okada*, *Bus/Cab*).
  * Ask an AI assistant for directions or fare estimates using **Voice Notes (VN)** in English or local languages (with text fallback and audio playback).
  * Use **One-Tap "Show the Driver" Mode** to display a high-contrast destination photo, landmark name, and expected fare range.
  * Save route packs locally to browse **offline**.

* **Indigenes / Local Contributors**
  * Snap live photos with a mobile camera or upload images of local landmarks.
  * Add route details (*From → To*), visual drop-off cues, safety/traffic tips, and fair min–max fare ranges.
  * Verify existing fares or flag outdated prices in seconds to keep community data accurate.

---

## Key Features
- **Role-Based Experience:** Separate dashboards tailored for *Travelers* and *Indigene Contributors*.
- **Offline-First Design:** Downloadable neighborhood/route packs stored locally for low-data and no-network usage.
- **Voice-Note AI Assistant:** Natural speech-to-text query handling with local route matching and text-to-speech playback.
- **Fare Condition Toggles:** Dynamic pricing views for *Normal*, *Rush Hour*, and *Night/Rain* trips.
- **Community Verification:** Quick *"Still Accurate"* / *"Price Changed"* checks to protect newcomers from stale data.
- **Outdoor-Friendly UI:** High-contrast, mobile-first design optimized for quick glances on the move.

---

## Tech Stack
- **Frontend:** React, Tailwind CSS
- **AI / Voice:** Web Speech API / MediaRecorder API + Gemini API (for online voice/text guidance)
- **Offline Storage:** Progressive Web App (PWA) architecture with local browser caching (`localStorage` / Service Worker)
- **Prototyping:** Built with Google AI Studio

---

## Getting Started (Local Setup)

1. **Clone the repository**
   ```bash
   git clone [https://github.com/](https://github.com/)<your-username>/antilost-app.git
   cd antilost-app
