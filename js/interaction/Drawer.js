/**
 * Drawer.js
 * Puzzle 2: Locked wooden table drawer. Requires 'small_brass_key'.
 * When unlocked and slid open, reveals the parchment clue note.
 * Once open, interacting with either the drawer or the note opens the Note Inspection Modal.
 */

import { Interactable } from './Interactable.js';

export class Drawer extends Interactable {
    constructor(object3D, options = {}) {
        super(object3D, {
            name: 'Table Drawer',
            promptText: 'Unlock Drawer',
            requiredItem: 'small_brass_key',
            interactDistance: 3.5,
            ...options
        });

        this.noteObject = options.noteObject || null;
        this.isLocked = true;
        this.isOpen = false;

        this.slideDistance = options.slideDistance || 0.48;
        this.slideAxis = options.slideAxis || 'z';
        this.slideDirection = options.slideDirection || 1;

        this.closedPos = object3D.position.clone();
        this.openPos = this.closedPos.clone();
        this.openPos[this.slideAxis] += this.slideDistance * this.slideDirection;

        this.animationProgress = 0;
        this.isAnimating = false;
    }

    setNoteObject(noteObj) {
        this.noteObject = noteObj;
        if (this.noteObject) {
            this.noteObject.enabled = false;
            this.noteObject.object3D.visible = false;
        }
    }

    getPrompt(inventory, gameState) {
        if (this.isLocked) {
            if (inventory.hasItem('small_brass_key')) {
                return 'Unlock Drawer (Use Small Key)';
            }
            return 'Table Drawer (Locked)';
        }
        return 'Read Ancient Note in Drawer';
    }

    interact({ inventory, gameState, audio, ui }) {
        if (this.isAnimating) return;

        if (this.isLocked) {
            if (inventory.hasItem('small_brass_key')) {
                // Unlock and open
                this.isLocked = false;
                this.isOpen = true;
                this.isAnimating = true;

                inventory.removeItem('small_brass_key');
                gameState.set('drawerUnlocked', true);
                gameState.set('drawerOpened', true);

                audio.playLockUnlock();
                setTimeout(() => {
                    audio.playDrawerSlide(true);
                }, 150);

                this.promptText = 'Read Ancient Note in Drawer';
                ui.showNotification('Drawer unlocked! A parchment note lies inside.');

                if (this.noteObject) {
                    setTimeout(() => {
                        this.noteObject.enabled = true;
                        this.noteObject.object3D.visible = true;
                    }, 350);
                }

                // Automatically open note inspection once drawer slides open
                setTimeout(() => {
                    ui.openNoteInspection();
                    audio.playClick();
                    gameState.set('drawerNoteInspected', true);
                }, 600);
            } else {
                const heldItem = inventory.getSelectedItem();
                if (heldItem && heldItem.id !== 'small_brass_key') {
                    ui.showNotification("This doesn't seem to fit here.");
                } else {
                    ui.showNotification('The drawer is locked. You need a key.');
                }
            }
        } else {
            // Drawer is open: interacting reads the note!
            audio.playClick();
            gameState.set('drawerNoteInspected', true);
            ui.openNoteInspection();
        }
    }

    update(dt) {
        if (this.isAnimating) {
            const speed = 2.5;
            this.animationProgress = Math.min(1.0, this.animationProgress + dt * speed);
            this.object3D.position.lerpVectors(this.closedPos, this.openPos, this.animationProgress);

            if (this.animationProgress >= 1.0) {
                this.isAnimating = false;
            }
        }
    }
}
