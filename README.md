# InterviewAI Pro — AI Mock Interview & Video Camera Coach 🚀

A full-stack, zero-dependency AI mock interview platform featuring real-time video camera coaching, voice recognition, AI question text-to-speech, multi-LLM engine support (OpenAI & Gemini), code snippet answer mode, and exportable interview performance reports.

---

## ✨ Features

- **📹 Live Video Camera Coach**: Real-time webcam preview feed with face posture alignment guide and eye contact indicators.
- **🎙 Voice Speech-to-Text (STT)**: Transcribe your spoken technical answers directly into the answer area with live listening animation.
- **🔊 AI Question Text-to-Speech (TTS)**: Hear the AI interviewer read out questions aloud to simulate a real interview.
- **🤖 Multi-LLM Backend**: Built-in support for **OpenAI API** (`gpt-4o-mini`, `gpt-4o`), **Gemini API** (`gemini-2.5-flash`), and an **Interactive Demo Mode** fallback.
- **💻 Code Snippet Mode**: Input mode switcher supporting code answers in JavaScript, Python, SQL, C++, and HTML/CSS.
- **📊 4-Metric Evaluation**: AI scores candidate answers on Correctness, Depth, Clarity, and Practical Thinking.
- **📝 Per-Question Review & PDF Export**: Detailed breakdown screen comparing candidate responses with AI ideal answers + printable PDF report export (`window.print()`).
- **🚫 No-Repeat Question Engine**: Local memory retains previously generated questions to ensure fresh challenges every session.

---

## ⚡ Quick Start — Local Running Access

### Option 1: One-Click Launch (Windows)
Double-click [`run.bat`](file:///c:/Users/yashw/Downloads/InterviewAI-Advanced-Full-Project/run.bat) in the project folder. It will automatically start the server and open **`http://localhost:3000`** in your default browser.

### Option 2: Command Line
Open a terminal in this project folder and run:

```bash
node server.js
```

Then open your browser at: **`http://localhost:3000`**

---

## 🔑 Environment Configuration (`.env`)

The project runs out-of-the-box in **Interactive Demo Mode**. To connect live OpenAI or Gemini models:

1. Open [`.env`](file:///c:/Users/yashw/Downloads/InterviewAI-Advanced-Full-Project/.env)
2. Add your API key:

```env
OPENAI_API_KEY=your_openai_api_key_here
# OR
GEMINI_API_KEY=your_gemini_api_key_here
OPENAI_MODEL=gpt-4o-mini
PORT=3000
```

Never commit `.env` to GitHub. It is already added to `.gitignore`.

---

## 🐙 Push to Your GitHub Repository

To push this complete project to your personal GitHub account:

### 1. Create a New Repository on GitHub
Go to [github.com/new](https://github.com/new) and create a new repository named `InterviewAI-Pro` (do not initialize with a README, license, or .gitignore).

### 2. Initialize & Commit Locally
Run the following commands in your terminal:

```bash
git init
git add .
git commit -m "Initial commit: Complete InterviewAI Pro platform with AI Camera Coach & Multi-LLM support"
```

### 3. Connect to GitHub and Push
Replace `YOUR_GITHUB_USERNAME` with your actual GitHub username:

```bash
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/InterviewAI-Pro.git
git push -u origin main
```

---

## 📁 Project Architecture

```
InterviewAI-Advanced-Full-Project/
├── public/
│   ├── index.html       # Main responsive SPA frontend UI
│   ├── style.css        # Modern glassmorphism CSS & print styles
│   └── app.js           # Frontend logic (camera, Web Audio, STT, TTS, state)
├── .env                 # API key configuration (git-ignored)
├── .env.example         # Example configuration file
├── .gitignore           # Ignores secrets and node artifacts
├── package.json         # Package configuration
├── run.bat              # One-click Windows runner
└── server.js            # Zero-dependency Node HTTP server (OpenAI / Gemini / Demo)
```
