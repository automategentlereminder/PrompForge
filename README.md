# PromptForge

Intentional Image Prompt Generator - A simple, offline-first web application for generating structured image prompts.

## Features

- Generate structured image prompts with 15 configurable aspects
- Theme-based suggestions
- Global defaults for consistent prompts
- Custom attributes support
- Random prompt generation (experimental)
- LocalStorage persistence for custom themes and attributes
- Works offline - just open `index.html` in your browser
- No build step required - pure HTML/CSS/JavaScript

## Quick Start

**⚠️ Important:** This app needs to run on a local web server (cannot open `index.html` directly due to browser security restrictions with JSON files).

### Option 1: VS Code Live Server (Easiest)

1. Install [VS Code](https://code.visualstudio.com/)
2. Install the [Live Server extension](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer)
3. Right-click `index.html` → Select "Open with Live Server"
4. Done! The app will open in your browser

### Option 2: Python HTTP Server (Built-in, No Installation)

1. Open terminal/command prompt in the project folder
2. Run:
   - **Python 3:** `python -m http.server 8000`
   - **Python 2:** `python -m SimpleHTTPServer 8000`
3. Open http://localhost:8000 in your browser

### Option 3: Node.js HTTP Server

1. Install Node.js dependencies (one-time):
```bash
npm install
```

2. Run the server:
```bash
npm run dev
```

3. Open http://localhost:1430 in your browser

## File Structure

```
.
├── index.html          # Main UI
├── app.js              # Application logic
├── global.json         # Global default values
├── theme.json          # Theme definitions
├── logo.png            # App icon/logo
├── LICENSE             # MIT License
└── package.json        # Optional: for dev server
```

## Usage

1. Open `index.html` in your browser
2. A theme is automatically selected (or pick one from dropdown)
3. Configure aspects as needed:
   - **Global**: Use your default value
   - **AI Decide**: Let the AI decide (skipped in final prompt)
   - **Suggest**: Use theme-based suggestion
   - **Custom**: Edit directly
4. Click "Generate Prompt" to create your prompt
5. Copy and use with your favorite image generation AI (Google Gemini, etc.)

## Settings

Click the "Settings" button to:
- Edit global default values
- Create and edit themes
- Import themes from JSON
- Add or remove custom attributes

All custom themes and attributes are saved in your browser's LocalStorage and persist across sessions.

## Deployment

Since this is a pure web app, you can deploy it anywhere:

- **GitHub Pages**: Just push to a `gh-pages` branch
- **Any web hosting**: Upload all files to your web server
- **CDN/Static Hosting**: Netlify, Vercel, Cloudflare Pages, etc.
- **Local use**: Just open `index.html` directly

## Browser Compatibility

Works in all modern browsers that support:
- ES6 JavaScript
- LocalStorage API
- Fetch API

Tested on:
- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## License

MIT

## Author

Built by [GentleReminder.in](https://gentlereminder.in)
