/**
 * InteractionManager.js
 * Handles center-screen raycasting, distance checks, reticle feedback,
 * and interaction inputs (E key and Left Click).
 */

import * as THREE from '../libs/three.module.js';

export class InteractionManager {
    constructor(camera, scene, options = {}) {
        this.camera = camera;
        this.scene = scene;
        this.inventory = options.inventory;
        this.gameState = options.gameState;
        this.audio = options.audio;
        this.ui = options.ui;

        this.raycaster = new THREE.Raycaster();
        this.centerPoint = new THREE.Vector2(0, 0); // Screen center
        this.maxDistance = options.maxDistance || 3.5;

        this.interactables = [];
        this.currentInteractable = null;
        this.interactableMeshes = [];

        this.initInputListeners();
    }

    register(interactable) {
        if (!this.interactables.includes(interactable)) {
            this.interactables.push(interactable);
            this.rebuildMeshCache();
        }
    }

    unregister(interactable) {
        const idx = this.interactables.indexOf(interactable);
        if (idx !== -1) {
            this.interactables.splice(idx, 1);
            this.rebuildMeshCache();
        }
    }

    rebuildMeshCache() {
        this.interactableMeshes = [];
        this.interactables.forEach(inter => {
            inter.object3D.traverse(child => {
                if (child.isMesh) {
                    child.userData.interactable = inter;
                    if (!this.interactableMeshes.includes(child)) {
                        this.interactableMeshes.push(child);
                    }
                }
            });
        });
        // Guarantee specific interactable meshes preserve their own handler
        this.interactables.forEach(inter => {
            if (inter.object3D && inter.object3D.isMesh) {
                inter.object3D.userData.interactable = inter;
            }
        });
    }

    initInputListeners() {
        // 'E' key for interaction
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyE') {
                this.triggerInteraction();
            }
        });

        // Left Click for interaction (when pointer is locked or clicking canvas)
        window.addEventListener('mousedown', (e) => {
            if (e.button === 0 && document.pointerLockElement) {
                this.triggerInteraction();
            }
        });
    }

    triggerInteraction() {
        if (!this.currentInteractable) return;
        if (!this.currentInteractable.enabled) return;

        this.currentInteractable.interact({
            camera: this.camera,
            inventory: this.inventory,
            gameState: this.gameState,
            audio: this.audio,
            ui: this.ui
        });

        // Refresh reticle prompt if still looking at it
        if (this.currentInteractable && this.currentInteractable.enabled) {
            this.ui.showReticlePrompt(this.currentInteractable.getPrompt(this.inventory, this.gameState));
        } else {
            this.ui.hideReticlePrompt();
            this.currentInteractable = null;
        }
    }

    update(dt) {
        // Raycast from camera center
        this.raycaster.setFromCamera(this.centerPoint, this.camera);
        const hits = this.raycaster.intersectObjects(this.interactableMeshes, false);

        let detected = null;
        if (hits.length > 0) {
            const hit = hits[0];
            if (hit.distance <= this.maxDistance) {
                const inter = hit.object.userData.interactable;
                if (inter && inter.enabled && inter.canInteract(this.inventory, this.gameState)) {
                    detected = inter;
                }
            }
        }

        if (detected !== this.currentInteractable) {
            if (this.currentInteractable) {
                this.currentInteractable.unhighlight();
            }
            this.currentInteractable = detected;
            if (this.currentInteractable) {
                this.currentInteractable.highlight();
                this.ui.showReticlePrompt(this.currentInteractable.getPrompt(this.inventory, this.gameState));
            } else {
                this.ui.hideReticlePrompt();
            }
        } else if (this.currentInteractable) {
            // Keep prompt updated (e.g. if inventory changed)
            this.ui.showReticlePrompt(this.currentInteractable.getPrompt(this.inventory, this.gameState));
        }

        // Update active animations
        for (const inter of this.interactables) {
            if (inter.update) {
                inter.update(dt);
            }
        }
    }
}
