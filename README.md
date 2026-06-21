# Refly Flow — Real-Time AI Face Swapper

A desktop app that transforms your webcam in real time using
[Decart Lucy](https://docs.platform.decart.ai) and pipes the result into
**OBS Studio** so you can use it on Zoom, Google Meet, Teams, Discord, or any
live stream.

- 🎥 Live camera → ✨ AI transformation → 🖥️ clean output for OBS
- ⚡ Change the look instantly with text prompts or one-click presets
- 🔑 Bring your own Decart API key (or use the built-in one to try it out)
- 🪟 Works on any Windows / macOS / Linux laptop — just install and run

---

## Quick start

You need [Node.js 18+](https://nodejs.org) installed. Then:

```bash
npm run setup
```

That single command installs **every** dependency and launches the app. On
later runs just use:

```bash
npm start
```

When the app launches you'll see the startup flow animation, then a live
preview of your camera and the AI output side by side.

---

## How to use

1. Pick your **Camera** from the dropdown.
2. Type a **transformation prompt** or click a **preset** (Anime, Cyberpunk,
   Pixar, etc.).
3. *(Optional)* Click **Upload picture** to add a reference image (a face or
   photo) that guides the look alongside your prompt.
4. Click **▶ Start Live**. After a few seconds the AI Output panel goes live.
5. Change the prompt or swap the reference image any time — it updates instantly.

### Using it with OBS Studio

1. Click **Start Live** and wait for the AI output to appear.
2. Click **OBS Mode** — the window now shows only the transformed feed.
3. In OBS Studio: **Sources → + → Window Capture →** choose **“Refly Flow”**.
4. In OBS click **Start Virtual Camera**.
5. In Zoom / Meet / Teams / Discord, select **“OBS Virtual Camera”** as your
   webcam.

Press **Esc** to leave OBS Mode and return to the controls.

---

## API keys

The app ships with a shared key so it works out of the box. For reliable,
private usage add your own key:

1. Click **⚙ Settings**.
2. Paste your Decart API key (get one at
   [docs.platform.decart.ai](https://docs.platform.decart.ai)).
3. Choose a model and click **Save**.

Your key is stored locally on your computer only (in the app's user-data
folder) and is never shared.

---

## Building an installer

To produce a distributable installer for your OS:

```bash
npm run make
```

Output appears in `out/make/`.

---

## Tech

- [Electron Forge](https://www.electronforge.io) + [Vite](https://vitejs.dev)
- [`@decartai/sdk`](https://www.npmjs.com/package/@decartai/sdk) realtime Lucy models
