/**
 * PickupObject.js
 * Represents an item in the 3D scene that can be picked up into the inventory.
 */

import { Interactable } from './Interactable.js';

export class PickupObject extends Interactable {
    constructor(object3D, options = {}) {
        super(object3D, {
            name: options.name || 'Item',
            promptText: options.promptText || `Pick up ${options.name || 'Item'}`,
            interactDistance: options.interactDistance || 2.5,
            ...options
        });

        this.itemId = options.itemId;
        this.itemData = {
            id: options.itemId,
            name: options.name,
            description: options.description || '',
            icon: options.icon || '🗝️'
        };

        this.initialPos = object3D.position.clone();
        this.bobTime = Math.random() * Math.PI * 2;
        this.autoRotate = options.autoRotate !== undefined ? options.autoRotate : true;
    }

    interact({ inventory, gameState, audio, ui }) {
        if (!this.enabled) return;

        audio.playPickup();
        inventory.addItem(this.itemData);

        if (this.itemId === 'small_brass_key') {
            gameState.set('smallKeyCollected', true);
            ui.showNotification('Small Brass Key acquired.');
        } else if (this.itemId === 'chamber_exit_key') {
            gameState.set('finalKeyCollected', true);
            ui.showNotification('Chamber Exit Key acquired.');
        } else {
            ui.showNotification(`${this.name} added to inventory.`);
        }

        // Hide and disable
        this.enabled = false;
        this.object3D.visible = false;
    }

    update(dt) {
        if (!this.enabled || !this.object3D.visible) return;

        if (this.autoRotate) {
            this.bobTime += dt * 2.5;
            this.object3D.rotation.y += dt * 1.2;
            this.object3D.position.y = this.initialPos.y + Math.sin(this.bobTime) * 0.02;
        }
    }
}
