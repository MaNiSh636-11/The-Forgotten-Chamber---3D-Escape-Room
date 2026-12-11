/**
 * Door.js
 * Puzzle 5: Grand chamber exit door.
 * Requires 'chamber_exit_key'. Plays lock release, handle turn, and smooth swing open
 * to reveal sunlit outside area, leading to escape completion.
 */

import * as THREE from '../libs/three.module.js';
import { Interactable } from './Interactable.js';

export class Door extends Interactable {
    constructor(object3D, options = {}) {
        super(object3D, {
            name: 'Grand Exit Door',
            promptText: 'Unlock Exit Door',
            requiredItem: 'chamber_exit_key',
            interactDistance: 3.0,
            ...options
        });

        this.hingeGroup = options.hingeGroup || object3D;
        this.handleMesh = options.handleMesh || null;
        this.lightPortal = options.lightPortal || null;

        this.isLocked = true;
        this.isOpen = false;
        this.isAnimating = false;
        this.animationProgress = 0;

        this.initialRotationY = this.hingeGroup.rotation.y;
        this.targetRotationY = this.initialRotationY + (options.openAngle || -Math.PI * 0.55);

        if (this.lightPortal) {
            this.lightPortal.visible = false;
        }
    }

    getPrompt(inventory, gameState) {
        if (this.isLocked) {
            if (inventory.hasItem('chamber_exit_key')) {
                return 'Unlock Door (Use Chamber Key)';
            }
            return 'Grand Exit Door (Locked)';
        }
        return this.isOpen ? 'Escape the Chamber' : 'Open Door';
    }

    interact({ inventory, gameState, audio, ui }) {
        if (this.isAnimating) return;

        if (this.isLocked) {
            if (inventory.hasItem('chamber_exit_key')) {
                // Unlock and open
                this.isLocked = false;
                this.isOpen = true;
                this.isAnimating = true;

                inventory.removeItem('chamber_exit_key');
                gameState.set('exitUnlocked', true);

                // Sound & handle turn
                audio.playLockUnlock();
                if (this.handleMesh) {
                    this.handleMesh.rotation.z += 0.45;
                }

                setTimeout(() => {
                    audio.playDoorOpen();
                    gameState.set('exitOpened', true);
                    if (this.lightPortal) {
                        this.lightPortal.visible = true;
                    }
                }, 350);

                ui.showNotification('THE CHAMBER IS OPEN.');
                this.promptText = 'Escape the Chamber';
            } else {
                const heldItem = inventory.getSelectedItem();
                if (heldItem && heldItem.id !== 'chamber_exit_key') {
                    ui.showNotification("This doesn't seem to fit here.");
                } else {
                    ui.showNotification('The heavy iron-reinforced door is locked.');
                }
            }
        } else if (this.isOpen) {
            // Player triggers escape completion
            audio.playEscapeComplete();
            gameState.completeGame();
        }
    }

    update(dt) {
        if (this.isAnimating) {
            this.animationProgress += dt * 0.9;
            if (this.animationProgress >= 1.0) {
                this.animationProgress = 1.0;
                this.isAnimating = false;
            }

            this.hingeGroup.rotation.y = THREE.MathUtils.lerp(
                this.initialRotationY,
                this.targetRotationY,
                this.animationProgress
            );
        }
    }
}
