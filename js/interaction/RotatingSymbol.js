/**
 * RotatingSymbol.js
 * Individual rotating celestial dial on the wall-mounted mechanism.
 */

import { Interactable } from './Interactable.js';

export const CELESTIAL_SYMBOLS = ['SUN', 'MOON', 'STAR', 'EYE', 'FIRE', 'WATER'];

export class RotatingSymbol extends Interactable {
    constructor(object3D, options = {}) {
        super(object3D, {
            name: options.name || 'Celestial Dial',
            promptText: 'Rotate Symbol',
            interactDistance: 2.8,
            ...options
        });

        this.dialIndex = options.dialIndex || 0; // 0, 1, or 2
        this.currentSymbolIndex = options.initialSymbolIndex !== undefined ? options.initialSymbolIndex : 3;
        this.faceMesh = options.faceMesh || null;
        this.dialTextures = options.dialTextures || {};
        this.mechanism = options.mechanism || null;

        this.isRotating = false;
        this.targetRotationZ = 0;
        this.currentRotationZ = 0;

        this.updateFaceTexture();
    }

    getCurrentSymbol() {
        return CELESTIAL_SYMBOLS[this.currentSymbolIndex];
    }

    updateFaceTexture() {
        const symbol = this.getCurrentSymbol();
        if (this.faceMesh && this.dialTextures[symbol]) {
            this.faceMesh.material.map = this.dialTextures[symbol];
            this.faceMesh.material.needsUpdate = true;
        }
        this.promptText = `Rotate Dial (${symbol})`;
    }

    interact({ audio }) {
        if (this.isRotating) return;
        if (this.mechanism && this.mechanism.isSolved) return;

        // Advance to next symbol
        this.currentSymbolIndex = (this.currentSymbolIndex + 1) % CELESTIAL_SYMBOLS.length;
        this.targetRotationZ -= Math.PI / 3;
        this.isRotating = true;

        audio.playDialTurn();
        this.updateFaceTexture();

        if (this.mechanism) {
            this.mechanism.onDialRotated(this.dialIndex, this.getCurrentSymbol());
        }
    }

    update(dt) {
        if (this.isRotating) {
            const diff = this.targetRotationZ - this.currentRotationZ;
            const step = diff * Math.min(1.0, dt * 10);
            this.currentRotationZ += step;
            this.object3D.rotation.z = this.currentRotationZ;

            if (Math.abs(diff) < 0.01) {
                this.currentRotationZ = this.targetRotationZ;
                this.object3D.rotation.z = this.currentRotationZ;
                this.isRotating = false;
            }
        }
    }
}

/**
 * SymbolMechanism
 * Controls all three dials and the hidden wall compartment sliding mechanism.
 */
export class SymbolMechanism {
    constructor(options = {}) {
        this.dials = [];
        this.compartmentMesh = options.compartmentMesh || null;
        this.metalBox = options.metalBox || null;
        this.gameState = options.gameState;
        this.audio = options.audio;
        this.ui = options.ui;

        this.isSolved = false;
        this.isCompartmentSliding = false;
        this.compartmentProgress = 0;
        this.compartmentInitialPos = null;
        this.compartmentTargetPos = null;

        if (this.compartmentMesh) {
            this.compartmentInitialPos = this.compartmentMesh.position.clone();
            // Slides inward by 0.2m then down or to the right by 0.6m
            this.compartmentTargetPos = this.compartmentInitialPos.clone().add(options.slideOffset || { x: 0.65, y: 0, z: 0 });
        }
    }

    addDial(dial) {
        this.dials.push(dial);
        dial.mechanism = this;
    }

    onDialRotated(dialIndex, currentSymbol) {
        if (this.isSolved) return;

        // Check if current combination is ['SUN', 'MOON', 'STAR']
        const s0 = this.dials[0]?.getCurrentSymbol();
        const s1 = this.dials[1]?.getCurrentSymbol();
        const s2 = this.dials[2]?.getCurrentSymbol();

        if (s0 === 'SUN' && s1 === 'MOON' && s2 === 'STAR') {
            this.solve();
        }
    }

    solve() {
        if (this.isSolved) return;
        this.isSolved = true;

        this.gameState.set('symbolPuzzleSolved', true);
        this.audio.playPuzzleSolved();

        // Lock dials
        this.dials.forEach(d => {
            d.enabled = false;
            d.promptText = `Dial: ${d.getCurrentSymbol()}`;
        });

        this.ui.showNotification('Something clicked... A hidden compartment has opened.');

        // Slide compartment open
        setTimeout(() => {
            this.audio.playSecretCompartment();
            this.isCompartmentSliding = true;
            this.gameState.set('wallCompartmentOpened', true);

            if (this.metalBox) {
                this.metalBox.enabled = true;
                this.metalBox.object3D.visible = true;
            }
        }, 600);
    }

    update(dt) {
        if (this.isCompartmentSliding && this.compartmentMesh) {
            this.compartmentProgress += dt * 0.8;
            if (this.compartmentProgress >= 1.0) {
                this.compartmentProgress = 1.0;
                this.isCompartmentSliding = false;
            }
            this.compartmentMesh.position.lerpVectors(
                this.compartmentInitialPos,
                this.compartmentTargetPos,
                this.compartmentProgress
            );
        }

        this.dials.forEach(dial => dial.update(dt));
    }
}
