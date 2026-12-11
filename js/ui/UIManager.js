/**
 * UIManager.js
 * Manages HUD, reticle prompt, inventory dock, toast notifications,
 * clue inspection modals, interactive keypad, and victory screen.
 */

export class UIManager {
    constructor(options = {}) {
        this.gameState = options.gameState;
        this.inventory = options.inventory;
        this.audio = options.audio;
        this.cameraController = options.cameraController;

        this.reticle = document.getElementById('reticle');
        this.promptContainer = document.getElementById('interaction-prompt');
        this.inventoryBar = document.getElementById('inventory-bar');
        this.toastEl = document.getElementById('notification-toast');
        this.timerEl = document.getElementById('hud-timer');

        this.noteModal = document.getElementById('note-modal');
        this.keypadModal = document.getElementById('keypad-modal');
        this.victoryScreen = document.getElementById('victory-screen');
        this.startScreen = document.getElementById('start-screen');

        this.currentKeypadObject = null;
        this.toastTimeout = null;
        this.isModalOpen = false;

        this.initEventListeners();
        this.initInventoryBinding();
    }

    initEventListeners() {
        // Close modals on Escape key
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape') {
                if (this.noteModal.classList.contains('active')) {
                    this.closeNoteInspection();
                } else if (this.keypadModal.classList.contains('active')) {
                    this.closeKeypad();
                }
            }
        });

        // Note modal close button
        const closeNoteBtn = document.getElementById('btn-close-note');
        if (closeNoteBtn) {
            closeNoteBtn.addEventListener('click', () => this.closeNoteInspection());
        }

        // Keypad modal close button
        const closeKeypadBtn = document.getElementById('btn-close-keypad');
        if (closeKeypadBtn) {
            closeKeypadBtn.addEventListener('click', () => this.closeKeypad());
        }

        // Keypad buttons binding
        const keypadGrid = document.getElementById('keypad-buttons');
        if (keypadGrid) {
            keypadGrid.addEventListener('click', (e) => {
                const btn = e.target.closest('.keypad-btn');
                if (!btn || !this.currentKeypadObject) return;

                const val = btn.dataset.val;
                if (val === 'CLEAR') {
                    this.currentKeypadObject.clear(this.audio);
                    this.updateKeypadModalDisplay();
                } else if (val === 'ENTER') {
                    this.currentKeypadObject.submit(this.audio, this, this.gameState, this.inventory);
                } else if (val !== undefined) {
                    this.currentKeypadObject.pressDigit(val, this.audio, this);
                    this.updateKeypadModalDisplay();
                }
            });
        }
    }

    initInventoryBinding() {
        if (!this.inventory) return;

        this.inventory.on('inventoryChanged', (items) => {
            this.renderInventory(items);
        });

        this.inventory.on('selectionChanged', () => {
            this.renderInventory(this.inventory.items);
        });
    }

    renderInventory(items) {
        if (!this.inventoryBar) return;
        this.inventoryBar.innerHTML = '';

        if (items.length === 0) {
            this.inventoryBar.classList.add('empty');
            return;
        }
        this.inventoryBar.classList.remove('empty');

        items.forEach((item, idx) => {
            const slot = document.createElement('div');
            slot.className = `inventory-slot ${idx === this.inventory.selectedSlot ? 'active' : ''}`;
            slot.innerHTML = `
                <span class="item-icon">${item.icon || '🗝️'}</span>
                <span class="item-name">${item.name}</span>
            `;
            slot.addEventListener('click', () => {
                this.inventory.selectSlot(idx);
                this.audio.playClick();
            });
            this.inventoryBar.appendChild(slot);
        });
    }

    showReticlePrompt(text) {
        if (!this.promptContainer) return;
        this.promptContainer.innerHTML = `<span class="prompt-key">E / Left Click</span> ${text}`;
        this.promptContainer.classList.add('visible');
        if (this.reticle) this.reticle.classList.add('active');
    }

    hideReticlePrompt() {
        if (!this.promptContainer) return;
        this.promptContainer.classList.remove('visible');
        if (this.reticle) this.reticle.classList.remove('active');
    }

    showNotification(message, duration = 3200) {
        if (!this.toastEl) return;
        this.toastEl.textContent = message;
        this.toastEl.classList.add('show');

        if (this.toastTimeout) clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            this.toastEl.classList.remove('show');
        }, duration);
    }

    openNoteInspection() {
        if (!this.noteModal) return;
        this.isModalOpen = true;
        this.cameraController.unlock();
        this.noteModal.classList.add('active');
    }

    closeNoteInspection() {
        if (!this.noteModal) return;
        this.isModalOpen = false;
        this.noteModal.classList.remove('active');
        this.cameraController.lock();
    }

    openKeypad(keypadObject) {
        if (!this.keypadModal) return;
        this.currentKeypadObject = keypadObject;
        this.isModalOpen = true;
        this.cameraController.unlock();
        this.updateKeypadModalDisplay();
        this.keypadModal.classList.add('active');
    }

    closeKeypad() {
        if (!this.keypadModal) return;
        this.isModalOpen = false;
        this.keypadModal.classList.remove('active');
        this.currentKeypadObject = null;
        this.cameraController.lock();
    }

    updateKeypadModalDisplay() {
        const display = document.getElementById('keypad-display-text');
        if (!display || !this.currentKeypadObject) return;

        const input = this.currentKeypadObject.currentInput;
        display.textContent = input.length > 0 ? input.padEnd(3, '-') : '---';
    }

    showVictoryScreen(formattedTime) {
        if (!this.victoryScreen) return;
        this.isModalOpen = true;
        this.cameraController.unlock();

        const timeDisplay = document.getElementById('escape-time-display');
        if (timeDisplay) {
            timeDisplay.textContent = formattedTime;
        }

        this.victoryScreen.classList.add('active');
    }

    updateHUD(dt) {
        if (this.timerEl && this.gameState.get('gameStarted') && !this.gameState.get('gameCompleted')) {
            this.timerEl.textContent = this.gameState.getFormattedTime();
        }
    }
}
