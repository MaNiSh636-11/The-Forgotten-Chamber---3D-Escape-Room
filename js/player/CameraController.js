/**
 * CameraController.js
 * First-person mouse look camera with Pointer Lock API,
 * pitch clamping, and smooth rotation.
 */

import * as THREE from '../libs/three.module.js';

export class CameraController {
    constructor(camera, domElement) {
        this.camera = camera;
        this.domElement = domElement;

        this.pitch = 0; // Up/down in radians
        this.yaw = 0;   // Left/right in radians
        this.sensitivity = 0.0022;

        this.isLocked = false;
        this.euler = new THREE.Euler(0, 0, 0, 'YXZ');

        this.initPointerLock();
    }

    initPointerLock() {
        document.addEventListener('pointerlockchange', () => {
            this.isLocked = document.pointerLockElement === this.domElement;
        });

        document.addEventListener('mousemove', (e) => {
            if (!this.isLocked) return;

            const movementX = e.movementX || 0;
            const movementY = e.movementY || 0;

            this.yaw -= movementX * this.sensitivity;
            this.pitch -= movementY * this.sensitivity;

            // Clamp pitch to prevent camera flipping (-85 to +85 degrees)
            const maxPitch = Math.PI / 2 - 0.08;
            this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));

            this.updateCameraRotation();
        });
    }

    lock() {
        this.domElement.requestPointerLock();
    }

    unlock() {
        if (document.exitPointerLock) {
            document.exitPointerLock();
        }
    }

    updateCameraRotation() {
        this.euler.x = this.pitch;
        this.euler.y = this.yaw;
        this.camera.quaternion.setFromEuler(this.euler);
    }

    getYaw() {
        return this.yaw;
    }

    setOrientation(yaw, pitch = 0) {
        this.yaw = yaw;
        this.pitch = pitch;
        this.updateCameraRotation();
    }
}
