# Vibe Coder: El Teach Is Watching

A first-person classroom stealth/reaction game built as one self-contained HTML file. The classroom, monitors, mini-game, editor, Teams call, and teacher are drawn with inline HTML, CSS, SVG, and emoji. There are no external assets, libraries, fonts, or build steps.

## Run

Open `index.html` in a modern desktop or mobile browser and select **Start Class**.

## Play

- **Left monitor:** Byte Blaster generates points passively; click **Blast** for extra points. Switch to a fake VS Code editor with **Tab** or **1**.
- **Right monitor:** YouTube adds passive points and a clip-completion bonus. Switch to the class Teams channel with **2** or **Q**.
- **Vibe code:** With VS Code open, type letters. The editor fills with your keystrokes, which also show El Teach that you are working.
- **Look around:** Press **Space**, **A**, or **D**, or tap **Look Back**, to check the classroom door. Looking does not pause the game.
- **El Teach:** Visual danger and synthesized footsteps grow as he approaches. If either fun screen is open when he inspects, you are caught. If both work screens are open and you have been typing, he approves and awards a stealth bonus. Idle work screens make him suspicious and extend his inspection.
- **High score:** Saved in browser `localStorage`. Footstep audio is generated with Web Audio and can be muted.

## Controls

The on-screen buttons provide touch and mouse controls. Keyboard shortcuts are shown on the start screen and below the desk scene.
