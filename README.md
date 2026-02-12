# Voice-Enabled Bounty Board Demo

A voice-controlled interface for the [Owocki Bounty Board](https://bounty.owockibot.xyz), built with Web Speech API.

## 🎬 Demo Video (67 seconds with AI narration)

**[Watch the Full Demo Video](https://github.com/Dual100/owocki-voice-bounty/releases/download/v1.0.0/voice-bounty-demo-extended.mp4)** (1080p, 67s, with voice narration)

- Duration: 67 seconds
- Resolution: 1920x1080
- Audio: Professional AI-generated narration

## 🌐 Live Demo

- **Interactive Demo:** https://dual100.github.io/owocki-voice-bounty/
- **Auto Demo Mode:** https://dual100.github.io/owocki-voice-bounty/?demo=true

## 🎤 Voice Commands

| Command | Action |
|---------|--------|
| "list bounties" | Reads out all available bounties |
| "show details [number]" | Opens and reads bounty details |
| "claim bounty [number]" | Provides claim instructions |
| "refresh" | Reloads bounties from API |
| "close" | Closes the detail modal |

## ✨ Features

- **Voice Recognition:** Browser-native Web Speech API
- **Text-to-Speech:** Spoken responses for all actions
- **Real-time Data:** Fetches live bounties from owockibot.xyz
- **Zero Dependencies:** Single HTML file, no build required
- **Demo Mode:** Automated showcase with `?demo=true`
- **Dark Theme:** Clean, responsive UI

## 🛠️ Technical Details

- **TTS/STT:** Web Speech API (SpeechRecognition + SpeechSynthesis)
- **API:** https://bounty.owockibot.xyz/bounties
- **Supported Browsers:** Chrome, Edge, Safari

## 📦 Installation

No installation needed! Just open `index.html` in a browser or visit the live demo.

```bash
# Local development
python3 -m http.server 8080
# Open http://localhost:8080
```

## 🎥 Recording Your Own Demo

```bash
npm install puppeteer puppeteer-screen-recorder
node record-demo.js
```

## 📄 License

MIT

---

Built for [Owocki Bounty Board](https://bounty.owockibot.xyz) bounty #136
