# Vibe Coder: El Teach Is Watching

A first-person classroom stealth/reaction game built with vanilla HTML, CSS, and JavaScript. The classroom, monitors, mini-game, editor, Teams call, students, and teacher are drawn with CSS, inline SVG, and emoji. There are no external assets, libraries, fonts, or build steps.

## Run

Keep `index.html`, `style.css`, and `game.js` together. Open `index.html` in a modern desktop or mobile browser and select **Start Class**.

## Play

- **Left monitor:** Byte Blaster generates points passively; click **Blast** for extra points. Switch to a fake VS Code editor with **Tab** or **1**.
- **Right monitor:** YouTube adds passive points and a clip-completion bonus. Switch to the class Teams channel with **2** or **Q**.
- **Vibe code:** With VS Code open, type letters. The editor fills with your keystrokes, which also show El Teach that you are working.
- **Look around:** Hold **Space** or **S**, or hold the **Look Back** button, to turn 180 degrees and watch the classroom. Looking does not pause the game.
- **El Teach:** He patrols between the door, four student desks, and your desk. His pace and occasional pauses or fake-outs are randomized; he inspects other students for a few seconds. Distant footsteps stay quiet, while his approach to your desk gets louder and adds a peripheral shadow.
- **Stay safe:** If either fun screen is open when he inspects your desk, you are caught. With VS Code and Teams open, active typing earns a **+150 Stealth Bonus** and sends him back on patrol. Idle work screens make him suspicious and extend his inspection.
- **High score:** Saved in browser `localStorage`. Footstep audio is generated with Web Audio and can be muted.

## Controls

The on-screen buttons provide touch and mouse controls. Hold the **Look Back** button to inspect the room behind you; the camera returns when released.
