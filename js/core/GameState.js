/**
 * GameState.js
 * Centralized state management for "The Forgotten Chamber".
 * Tracks puzzle progression, inventory events, and escape timing.
 */

export class GameState {
    constructor() {
        this.reset();
        this.listeners = new Map();
    }

    reset() {
        this.state = {
            gameStarted: false,
            bookFound: false,           // Secret book pulled forward
            smallKeyCollected: false,   // Small brass key in inventory
            drawerUnlocked: false,      // Drawer unlocked with small key
            drawerOpened: false,        // Drawer slid forward
            drawerNoteInspected: false, // Parchment note read
            symbolPuzzleSolved: false,  // Dials set to SUN, MOON, STAR
            wallCompartmentOpened: false,// Secret stone hatch opened
            boxUnlocked: false,         // Keypad code 472 accepted
            boxOpened: false,           // Lockbox lid swung open
            finalKeyCollected: false,   // Chamber exit key collected
            exitUnlocked: false,        // Main exit door unlocked
            exitOpened: false,          // Exit door opened
            gameCompleted: false,       // Player escaped through the door
            startTime: 0,
            endTime: 0
        };
    }

    start() {
        if (!this.state.gameStarted) {
            this.state.gameStarted = true;
            this.state.startTime = performance.now();
            this.emit('gameStart', { startTime: this.state.startTime });
        }
    }

    get(key) {
        return this.state[key];
    }

    set(key, value) {
        if (this.state[key] !== value) {
            this.state[key] = value;
            this.emit(key, value);
            this.emit('stateChange', { key, value, fullState: { ...this.state } });
        }
    }

    completeGame() {
        if (!this.state.gameCompleted) {
            this.state.gameCompleted = true;
            this.state.endTime = performance.now();
            const elapsedMs = this.state.endTime - this.state.startTime;
            this.emit('gameCompleted', {
                elapsedMs,
                formattedTime: this.getFormattedTime(elapsedMs)
            });
        }
    }

    getElapsedTimeMs() {
        if (!this.state.startTime) return 0;
        const current = this.state.endTime || performance.now();
        return Math.max(0, current - this.state.startTime);
    }

    getFormattedTime(ms = null) {
        const totalMs = ms !== null ? ms : this.getElapsedTimeMs();
        const totalSecs = Math.floor(totalMs / 1000);
        const minutes = Math.floor(totalSecs / 60);
        const seconds = totalSecs % 60;
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    off(event, callback) {
        if (!this.listeners.has(event)) return;
        const list = this.listeners.get(event);
        const index = list.indexOf(callback);
        if (index !== -1) list.splice(index, 1);
    }

    emit(event, data) {
        if (this.listeners.has(event)) {
            for (const cb of this.listeners.get(event)) {
                try {
                    cb(data);
                } catch (err) {
                    console.error(`Error in GameState event listener for '${event}':`, err);
                }
            }
        }
    }
}
