/**
 * Interactable.js
 * Base class for all interactive objects in "The Forgotten Chamber".
 */

export class Interactable {
    constructor(object3D, options = {}) {
        this.object3D = object3D;
        this.object3D.userData.interactable = this;

        this.id = options.id || ('interactable_' + Math.random().toString(36).substr(2, 9));
        this.name = options.name || 'Object';
        this.promptText = options.promptText || 'Interact';
        this.requiredItem = options.requiredItem || null; // e.g. 'small_brass_key'
        this.interactDistance = options.interactDistance || 3.5;
        this.enabled = options.enabled !== undefined ? options.enabled : true;

        this.originalEmissives = new Map();
        this.isHighlighted = false;

        this.cacheEmissives();
    }

    cacheEmissives() {
        if (!this.object3D) return;
        this.object3D.traverse((child) => {
            if (child.isMesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                mats.forEach((mat, idx) => {
                    if (mat.emissive) {
                        this.originalEmissives.set(`${child.uuid}_${idx}`, mat.emissive.clone());
                    }
                });
            }
        });
    }

    highlight() {
        if (this.isHighlighted || !this.enabled) return;
        this.isHighlighted = true;
        this.object3D.traverse((child) => {
            if (child.isMesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                mats.forEach((mat) => {
                    if (mat.emissive) {
                        mat.emissive.setHex(0x3a3020); // Subtle warm antique highlight
                    }
                });
            }
        });
    }

    unhighlight() {
        if (!this.isHighlighted) return;
        this.isHighlighted = false;
        this.object3D.traverse((child) => {
            if (child.isMesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                mats.forEach((mat, idx) => {
                    const orig = this.originalEmissives.get(`${child.uuid}_${idx}`);
                    if (orig && mat.emissive) {
                        mat.emissive.copy(orig);
                    } else if (mat.emissive) {
                        mat.emissive.setHex(0x000000);
                    }
                });
            }
        });
    }

    getPrompt(inventory, gameState) {
        if (this.requiredItem && !inventory.hasItem(this.requiredItem)) {
            return `${this.promptText} (Requires ${this.getItemDisplayName(this.requiredItem)})`;
        }
        return this.promptText;
    }

    getItemDisplayName(itemId) {
        switch (itemId) {
            case 'small_brass_key': return 'Small Brass Key';
            case 'chamber_exit_key': return 'Chamber Exit Key';
            default: return 'Key';
        }
    }

    canInteract(inventory, gameState) {
        return this.enabled;
    }

    interact(context) {
        // To be overridden by subclasses
        console.log(`Interacted with ${this.name}`);
    }

    update(dt) {
        // Optional tick method for animations
    }
}
