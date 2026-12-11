/**
 * PlayerController.js
 * First-person movement controller with smooth WASD motion,
 * obstacle and wall collisions, head bobbing, and footstep triggers.
 */

import * as THREE from '../libs/three.module.js';

export class PlayerController {
    constructor(camera, cameraController, options = {}) {
        this.camera = camera;
        this.cameraController = cameraController;
        this.audio = options.audio;
        this.gameState = options.gameState;

        this.position = new THREE.Vector3(0, 1.65, 2.5); // Initial player position
        this.camera.position.copy(this.position);

        this.speed = 2.8; // Movement speed in m/s
        this.playerRadius = 0.35;
        this.eyeHeight = 1.65;

        // Keys state
        this.keys = {
            forward: false,
            backward: false,
            left: false,
            right: false
        };

        // Collision bounds (chamber boundaries and obstacles)
        // Chamber is 8m (X: -4.0 to +4.0) x 10m (Z: -5.0 to +5.0)
        this.roomBounds = {
            minX: -3.5,
            maxX: 3.5,
            minZ: -4.5,
            maxZ: 4.5
        };

        // AABB obstacles inside room: [minX, maxX, minZ, maxZ]
        this.obstacles = [
            // Center wooden table
            { minX: -1.3, maxX: 1.3, minZ: -0.9, maxZ: 0.9 },
            // Bookshelf on west wall (X ~ -3.5, depth ~0.4, width ~2.0)
            { minX: -3.8, maxX: -3.1, minZ: -1.2, maxZ: 1.2 },
            // Statue pedestal on east wall
            { minX: 2.7, maxX: 3.8, minZ: -1.5, maxZ: -0.1 }
        ];

        // Head bobbing & footsteps
        this.bobTime = 0;
        this.bobAmount = 0.035;
        this.bobFrequency = 9.0;
        this.lastFootstepTime = 0;
        this.isMoving = false;

        this.initInput();
    }

    initInput() {
        window.addEventListener('keydown', (e) => {
            switch (e.code) {
                case 'KeyW':
                case 'ArrowUp':
                    this.keys.forward = true;
                    break;
                case 'KeyS':
                case 'ArrowDown':
                    this.keys.backward = true;
                    break;
                case 'KeyA':
                case 'ArrowLeft':
                    this.keys.left = true;
                    break;
                case 'KeyD':
                case 'ArrowRight':
                    this.keys.right = true;
                    break;
            }
        });

        window.addEventListener('keyup', (e) => {
            switch (e.code) {
                case 'KeyW':
                case 'ArrowUp':
                    this.keys.forward = false;
                    break;
                case 'KeyS':
                case 'ArrowDown':
                    this.keys.backward = false;
                    break;
                case 'KeyA':
                case 'ArrowLeft':
                    this.keys.left = false;
                    break;
                case 'KeyD':
                case 'ArrowRight':
                    this.keys.right = false;
                    break;
            }
        });
    }

    addObstacle(obstacle) {
        this.obstacles.push(obstacle);
    }

    checkCollision(x, z) {
        const r = this.playerRadius;

        // Check room outer walls
        if (x - r < this.roomBounds.minX || x + r > this.roomBounds.maxX) return true;
        if (z - r < this.roomBounds.minZ) return true;

        // South wall check (where exit doorway is located at X ~ 0)
        if (z + r > this.roomBounds.maxZ) {
            const isDoorOpen = this.gameState && this.gameState.get('exitOpened');
            // Door opening spans from X: -0.7 to +0.7
            if (isDoorOpen && Math.abs(x) < 0.65) {
                // If player walks out through the portal
                if (z > 4.75 && this.gameState && !this.gameState.get('gameCompleted')) {
                    if (this.audio) this.audio.playEscapeComplete();
                    this.gameState.completeGame();
                }
                return false; // Free passage outside
            }
            return true;
        }

        // Check internal obstacles
        for (const obs of this.obstacles) {
            if (
                x + r > obs.minX &&
                x - r < obs.maxX &&
                z + r > obs.minZ &&
                z - r < obs.maxZ
            ) {
                return true;
            }
        }

        return false;
    }

    update(dt) {
        if (!this.cameraController.isLocked) {
            this.isMoving = false;
            return;
        }

        // Calculate move direction relative to camera yaw
        const yaw = this.cameraController.getYaw();
        const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

        const moveDir = new THREE.Vector3(0, 0, 0);

        if (this.keys.forward) moveDir.add(forward);
        if (this.keys.backward) moveDir.sub(forward);
        if (this.keys.right) moveDir.add(right);
        if (this.keys.left) moveDir.sub(right);

        if (moveDir.lengthSq() > 0) {
            moveDir.normalize();
            this.isMoving = true;

            const step = this.speed * dt;
            const deltaX = moveDir.x * step;
            const deltaZ = moveDir.z * step;

            // X movement with collision
            const newX = this.position.x + deltaX;
            if (!this.checkCollision(newX, this.position.z)) {
                this.position.x = newX;
            }

            // Z movement with collision
            const newZ = this.position.z + deltaZ;
            if (!this.checkCollision(this.position.x, newZ)) {
                this.position.z = newZ;
            }

            // Head bobbing & Footsteps
            this.bobTime += dt * this.bobFrequency;
            const bobOffset = Math.sin(this.bobTime) * this.bobAmount;
            this.camera.position.y = this.eyeHeight + bobOffset;

            // Trigger footstep on downward cycle
            const now = performance.now();
            if (Math.sin(this.bobTime) < -0.85 && now - this.lastFootstepTime > 320) {
                this.lastFootstepTime = now;
                if (this.audio) {
                    this.audio.playFootstep();
                }
            }
        } else {
            this.isMoving = false;
            // Smoothly return camera to default eye height
            this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, this.eyeHeight, dt * 8);
        }

        this.camera.position.x = this.position.x;
        this.camera.position.z = this.position.z;
    }
}
