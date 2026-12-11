/**
 * Keypad.js
 * Puzzle 4: Keypad on the reinforced metal lockbox.
 * Code derived from the three wall paintings: 4 - 7 - 2.
 * Validating the code displays OPEN, unlocks and hinges open the lid,
 * and awards the Chamber Exit Key to the player.
 */

import * as THREE from '../libs/three.module.js';
import { Interactable } from './Interactable.js';

export class KeypadLockbox extends Interactable {
    constructor(object3D, options = {}) {
        super(object3D, {
            name: 'Reinforced Metal Lockbox',
            promptText: 'Examine Keypad Box',
            interactDistance: 3.5,
            ...options
        });

        this.lidMesh = options.lidMesh || null;
        this.exitKeyObject = options.exitKeyObject || null;
        this.screenCanvas = options.screenCanvas || null;
        this.screenCtx = options.screenCtx || null;
        this.screenTexture = options.screenTexture || null;

        this.code = '472';
        this.currentInput = '';
        this.isUnlocked = false;
        this.isOpening = false;
        this.openProgress = 0;

        if (this.lidMesh) {
            this.initialLidRotation = this.lidMesh.rotation.x;
            this.targetLidRotation = this.initialLidRotation - 1.9; // Open angle backwards
        }

        if (this.exitKeyObject) {
            this.exitKeyObject.enabled = false;
            this.exitKeyObject.object3D.visible = false;
        }

        this.updateScreen('---', 'IDLE');
    }

    setExitKeyObject(keyObj) {
        this.exitKeyObject = keyObj;
        if (this.exitKeyObject) {
            this.exitKeyObject.enabled = false;
            this.exitKeyObject.object3D.visible = false;
        }
    }

    updateScreen(text, status = 'IDLE') {
        if (!this.screenCtx || !this.screenTexture) return;

        const ctx = this.screenCtx;
        ctx.fillStyle = '#0b110c';
        ctx.fillRect(0, 0, 256, 128);

        ctx.strokeStyle = '#223024';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, 250, 122);

        let color = '#38e357';
        if (status === 'ERROR') color = '#ff3333';
        if (status === 'SUCCESS') color = '#00ffcc';

        ctx.fillStyle = color;
        ctx.font = 'bold 46px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fillText(text, 128, 64);
        ctx.shadowBlur = 0;

        this.screenTexture.needsUpdate = true;
    }

    interact({ inventory, gameState, audio, ui }) {
        if (this.isUnlocked) {
            if (!gameState.get('finalKeyCollected')) {
                // Collect the key directly if clicking the open box
                inventory.addItem({
                    id: 'chamber_exit_key',
                    name: 'Chamber Exit Key',
                    description: 'A heavy master key forged with ancient celestial engravings. Fits the grand exit door.',
                    icon: '🗝️'
                });
                gameState.set('finalKeyCollected', true);
                audio.playPickup();
                ui.showNotification('Chamber Exit Key acquired.');
                if (this.exitKeyObject) {
                    this.exitKeyObject.object3D.visible = false;
                    this.exitKeyObject.enabled = false;
                }
            } else {
                ui.showNotification('The lockbox is open. You already have the Chamber Exit Key.');
            }
            return;
        }
        // Open the interactive keypad modal
        ui.openKeypad(this);
    }

    pressDigit(digit, audio, ui) {
        if (this.isUnlocked) return;
        if (this.currentInput.length < 3) {
            this.currentInput += digit;
            audio.playKeypadBeep(parseInt(digit));
            this.updateScreen(this.currentInput.padEnd(3, '-'), 'INPUT');
        }
    }

    clear(audio) {
        if (this.isUnlocked) return;
        this.currentInput = '';
        audio.playClick();
        this.updateScreen('---', 'IDLE');
    }

    submit(audio, ui, gameState, inventory) {
        if (this.isUnlocked) return;

        if (this.currentInput.length !== 3) {
            ui.showNotification('Enter a 3-digit code.');
            audio.playKeypadError();
            return;
        }

        if (this.currentInput === this.code) {
            // Correct Code: 472
            this.isUnlocked = true;
            this.promptText = 'Take Chamber Exit Key';
            this.updateScreen('OPEN', 'SUCCESS');

            // Explicitly show OPEN in the modal screen
            const display = document.getElementById('keypad-display-text');
            if (display) {
                display.innerHTML = '<span style="color:#00ffcc; text-shadow: 0 0 16px #00ffcc;">OPEN</span>';
            }

            audio.playKeypadSuccess();
            gameState.set('boxUnlocked', true);
            ui.showNotification('Access Granted! Chamber Exit Key unlocked!');

            setTimeout(() => {
                ui.closeKeypad();
                this.openLid(audio, gameState, inventory, ui);
            }, 1000);
        } else {
            // Incorrect Code
            this.updateScreen('ERR', 'ERROR');
            const display = document.getElementById('keypad-display-text');
            if (display) {
                display.innerHTML = '<span style="color:#ff4444; text-shadow: 0 0 16px #ff4444;">ERR</span>';
            }
            audio.playKeypadError();
            ui.showNotification('Incorrect code. Check the room paintings (4, 7, 2).');

            setTimeout(() => {
                this.currentInput = '';
                this.updateScreen('---', 'IDLE');
                if (display) display.textContent = '---';
            }, 1000);
        }
    }

    openLid(audio, gameState, inventory, ui) {
        audio.playLockUnlock();
        this.isOpening = true;

        setTimeout(() => {
            gameState.set('boxOpened', true);
            if (this.exitKeyObject) {
                this.exitKeyObject.enabled = true;
                this.exitKeyObject.object3D.visible = true;
            }
            // Automatically add Chamber Exit Key to inventory for seamless progression
            if (inventory && !gameState.get('finalKeyCollected')) {
                inventory.addItem({
                    id: 'chamber_exit_key',
                    name: 'Chamber Exit Key',
                    description: 'A heavy master key forged with ancient celestial engravings. Fits the grand exit door.',
                    icon: '🗝️'
                });
                gameState.set('finalKeyCollected', true);
                if (ui) ui.showNotification('Chamber Exit Key added to inventory!');
            }
        }, 500);
    }

    update(dt) {
        if (this.isOpening && this.lidMesh) {
            this.openProgress += dt * 2.0;
            if (this.openProgress >= 1.0) {
                this.openProgress = 1.0;
                this.isOpening = false;
            }
            this.lidMesh.rotation.x = THREE.MathUtils.lerp(
                this.initialLidRotation,
                this.targetLidRotation,
                this.openProgress
            );
        }
    }
}
