/**
 * SecretBook.js
 * Puzzle 1: The player discovers an ornate teal and gold book on the bookshelf.
 * Interacting pulls it outward, revealing the Small Brass Key behind it.
 * Clicking the book again if the key hasn't been picked up will also collect the key.
 */

import { Interactable } from './Interactable.js';

export class SecretBook extends Interactable {
    constructor(object3D, options = {}) {
        super(object3D, {
            name: 'Ornate Book',
            promptText: 'Pull Ornate Book',
            interactDistance: 3.2,
            ...options
        });

        this.keyPickupObject = options.keyPickupObject || null;
        this.isPulled = false;
        this.initialPos = object3D.position.clone();
        // Slides along local +Z (outward from the shelf into the room)
        this.targetPos = this.initialPos.clone().add(options.slideOffset || { x: 0, y: 0, z: 0.24 });
        this.animationProgress = 0;
        this.isAnimating = false;
    }

    setKeyObject(keyObj) {
        this.keyPickupObject = keyObj;
        if (this.keyPickupObject) {
            this.keyPickupObject.enabled = false;
            this.keyPickupObject.object3D.visible = false;
        }
    }

    getPrompt(inventory, gameState) {
        if (!this.isPulled) {
            return 'Pull Ornate Book';
        }
        if (!gameState.get('smallKeyCollected')) {
            return 'Take Small Brass Key';
        }
        return 'Ornate Book (Moved)';
    }

    interact({ inventory, gameState, audio, ui }) {
        if (this.isAnimating) return;

        if (!this.isPulled) {
            // First interaction: pull the book outward
            this.isPulled = true;
            this.isAnimating = true;

            audio.playBookSlide();
            gameState.set('bookFound', true);
            ui.showNotification('You pulled the book... a brass key glints behind it!');

            // Reveal the hidden key
            if (this.keyPickupObject) {
                setTimeout(() => {
                    this.keyPickupObject.enabled = true;
                    this.keyPickupObject.object3D.visible = true;
                }, 250);
            }
        } else if (!gameState.get('smallKeyCollected')) {
            // If already pulled and key is still there: clicking book collects the key!
            if (this.keyPickupObject) {
                this.keyPickupObject.interact({ inventory, gameState, audio, ui });
            }
        } else {
            ui.showNotification('An ancient leather-bound volume. You already found its secret.');
        }
    }

    update(dt) {
        if (this.isAnimating) {
            this.animationProgress += dt * 3.0;
            if (this.animationProgress >= 1.0) {
                this.animationProgress = 1.0;
                this.isAnimating = false;
            }
            this.object3D.position.lerpVectors(this.initialPos, this.targetPos, this.animationProgress);
        }
    }
}
