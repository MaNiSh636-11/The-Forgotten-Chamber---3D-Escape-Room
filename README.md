# The Forgotten Chamber — 3D First-Person Escape Room

An atmospheric first-person 3D escape-room puzzle game built with Three.js, WebGL, and Web Audio API, inspired by the environmental exploration style of *Escape Simulator*.

---

## 🏛️ Project Structure

```
game/
├── index.html                   # Game viewport, HUD overlays, modals, and start/victory screens
├── README.md                    # Documentation, walkthrough, and asset guide
├── css/
│   └── style.css                # Dark modern glassmorphic UI, responsive layout, animations
└── js/
    ├── main.js                  # Game initialization, loop, and controller integration
    ├── libs/
    │   └── three.module.js      # Three.js (ES Module r128, offline self-contained)
    ├── core/
    │   ├── GameState.js         # Centralized puzzle & game progression state
    │   └── AudioSystem.js       # Procedural Web Audio synthesizer (zero asset dependencies)
    ├── player/
    │   ├── CameraController.js  # First-person mouse look (Pointer Lock API, pitch clamping)
    │   └── PlayerController.js  # WASD movement, head bob, collision detection, footsteps
    ├── interaction/
    │   ├── Interactable.js      # Base class for all interactable objects with hover highlights
    │   ├── InteractionManager.js# Screen-center raycaster, reticle prompt display
    │   ├── PickupObject.js      # Collectible keys with floating animations & pickup feedback
    │   ├── SecretBook.js        # Bookshelf slide mechanism revealing the Small Brass Key
    │   ├── Drawer.js            # Sliding table drawer with keyway lock check
    │   ├── ReadableNote.js      # Clue parchment inspection modal
    │   ├── RotatingSymbol.js    # Celestial dials & sliding secret wall compartment
    │   ├── Keypad.js            # 3D & modal code entry (472) on reinforced metal lockbox
    │   └── Door.js              # Grand chamber exit door with lock release & swing open
    ├── inventory/
    │   └── Inventory.js         # Carrying items, selection, and contextual use
    ├── world/
    │   ├── TextureGenerator.js  # Procedural high-res stone, wood, parchment, and painting textures
    │   └── RoomBuilder.js       # Builds room geometry, candle flicker, dust motes, and props
    └── ui/
        └── UIManager.js         # HUD reticle, inventory dock, toasts, keypad & note modals
```

---

## 🎮 How to Run and Play

### Quick Start
1. The game is already served via Python's built-in HTTP server:
   ```bash
   python -m http.server 8000
   ```
2. Open your web browser (Chrome, Edge, Firefox, Brave, Safari) and navigate to:
   ```
   http://localhost:8000
   ```
3. Click **"ENTER THE CHAMBER"** to lock the mouse pointer and begin!

### Controls
| Action | Key / Control |
|---|---|
| **Move** | `W`, `A`, `S`, `D` or `Arrow Keys` |
| **Look Around** | `Mouse` |
| **Interact / Pick Up** | `E` or `Left Mouse Click` |
| **Release Mouse / Pause** | `ESC` |
| **Toggle Audio Mute** | `🔊 / 🔇` button on top right |

---

## 🧩 Complete Puzzle Walkthrough

### Puzzle 1 — The Hidden Key
1. Walk to the wooden **Bookshelf** on the west wall.
2. Look at the distinct teal and gold-embossed book on the second shelf.
3. Aim the crosshair at it and press **E** or **Left Click** to pull it outward.
4. The book slides forward, revealing the **Small Brass Key** glinting behind it.
5. Aim at the key and press **E** to add it to your inventory.

### Puzzle 2 — The Drawer Clue
1. Walk over to the central wooden **Table**.
2. Aim at the locked table drawer and press **E**.
3. The **Small Brass Key** unlocks the mechanism and the drawer slides open.
4. Inside the drawer lies an ancient parchment note.
5. Aim at the parchment note and interact to read it:
   - It reveals the ancient celestial alignment:
   - `[ SUN ☀️ ] ➔ [ MOON 🌙 ] ➔ [ STAR ⭐ ]`
6. Press **ESC** or click the close button to put down the note.

### Puzzle 3 — The Wall Mechanism
1. Walk to the north stone wall beneath the cool moonlight shaft.
2. You will find a heavy wall-mounted bronze plaque with **three rotating dials**.
3. Interact with each dial to cycle through the symbols until the sequence matches the parchment clue:
   - **Dial 1 (Left)**: Set to `SUN`
   - **Dial 2 (Middle)**: Set to `MOON`
   - **Dial 3 (Right)**: Set to `STAR`
4. When all three are correctly aligned, a stone latch releases with a resonant chime, and a **secret wall compartment** smoothly slides open, revealing a **Reinforced Metal Lockbox**.

### Puzzle 4 — The Lockbox Code
1. Inspect the three framed paintings hung on the chamber walls:
   - **Painting 1 (West Wall)**: *"IV. THE FOUR PILLARS"* $\rightarrow$ **`4`**
   - **Painting 2 (North Wall)**: *"VII. THE SEVEN VOYAGES"* $\rightarrow$ **`7`**
   - **Painting 3 (East Wall)**: *"II. THE DUAL CELESTIALS"* $\rightarrow$ **`2`**
2. Aim at the lockbox keypad inside the hidden compartment and interact to open the keypad.
3. Enter the code **`4 7 2`** and click **`ENT`** (or press Enter).
4. The screen flashes green (`OPEN`), the lock unlatches, and the lid hinges backward.
5. Pick up the **Chamber Exit Key** from inside the box.

### Puzzle 5 — The Grand Exit
1. Walk to the heavy arched exit door at the south wall.
2. Aim at the door and interact.
3. The **Chamber Exit Key** slides into the keyhole, turns the iron lock, the brass handle turns downward, and the heavy door swings outward.
4. Step through the doorway into the brilliant morning sun!
5. The victory screen will celebrate your escape and display your completion time.

---

## 🎨 Zero-Dependency & Asset Replacement Guide

### Built-in Procedural Audio & Graphics
The game operates with **zero external files or downloads**.
- **Audio**: Synthesized in real time using the browser's Web Audio API (procedural footsteps, key clicks, stone grinding, keypad tones, resonant chimes, and ambient wind/drone).
- **Textures**: Generated dynamically in memory using HTML5 2D Canvas (weathered stone pavers, chiseled masonry, aged wood grain, parchment paper, and painting artwork).

### Replacing with Custom Assets (Optional)
If you wish to replace any procedural assets with custom files:

1. **Custom Audio Files**:
   Place your `.mp3` or `.wav` audio files in an `assets/sounds/` folder:
   - `footstep.mp3`
   - `pickup.mp3`
   - `drawer.mp3`
   - `lock.mp3`
   - `dial.mp3`
   - `keypad_beep.mp3`
   - `door_creak.mp3`
   - `puzzle_solved.mp3`
   In `js/core/AudioSystem.js`, uncomment or specify `new Audio('assets/sounds/filename.mp3').play()`.

2. **Custom Textures**:
   Load image files directly using Three.js's `TextureLoader`:
   ```javascript
   const loader = new THREE.TextureLoader();
   const stoneTex = loader.load('assets/textures/stone_wall.jpg');
   ```

---

## 🚀 Possible Future Enhancements
1. **Physical Object Inspection**: A full 3D inspect view where players can rotate items in 360° to find numbers etched on the bottom.
2. **Additional Secret Rooms**: A second chamber through the secret bookshelf or a trapdoor in the flagstone floor.
3. **Dynamic Shadow Quality Settings**: Menu toggle for high/medium/low shadow maps for lower-end laptops.
4. **Interactive Torch Lighter**: A flint & steel mechanic where players light wall sconces to reveal hidden invisible-ink clues.
