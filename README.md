# Pomodoro

A minimal, single-file pomodoro timer: black screen, a circular countdown, and optional YouTube sound (or video background).

## Run it

The YouTube player needs a real origin, so serve the folder instead of opening the file directly:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Desktop app (overlay outside the browser)

```
npm install
npm start
```

To get a standalone app, run `./build-app.sh` (outputs `dist-app/Pomodoro.app`; drag it to Applications). It is ad-hoc signed, so the first time open it with right-click → Open.

Runs the same timer in an Electron window. When that window loses focus (or is minimized), a small always-on-top overlay appears bottom right, over other apps and full-screen spaces, with the time and a play/pause button. Drag it to move it; double-click the time to bring the main window back. It hides again when you return to the app.

## Use it

- **Click the circle** or press **Space** to start/pause. **Double-click** to reset.
- **⚙ (top right)** opens settings; click outside the panel or press Esc to close.
- **⛶ (top left)** toggles full screen.
- **▭ (next to full screen)** opens a small always-on-top overlay with the time and a play/pause button, so you can leave the tab and keep control. Chrome/Edge only (Document Picture-in-Picture); the button is hidden elsewhere.
- **Loop:** set focus minutes, break minutes and number of loops (0 = endless).
- **Sound:** paste a YouTube link to save it to your list (a `t=` start time is kept). Click a saved video to play it, × to remove it. Use the position slider to seek (not available on live streams).
- **Video background:** toggle it on and adjust its opacity. Audio plays either way.
- **Groups (☰ next to full screen, or the pill at the top):** create groups with a name, color and optional deadline, each with its own to-do list (tasks can have deadlines too, and can be reordered). Click a group's dot to track the current session with it. When a session ends, tick off any pending task from any list. Overdue and soon-due items are highlighted in red / amber.
- **Focus history:** each finished focus session is saved with its date and length.

Everything is saved in your browser (localStorage), so settings, saved videos and history stay on that browser and address only.
