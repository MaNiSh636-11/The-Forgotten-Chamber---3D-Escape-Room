/**
 * main.js
 * Game entry point for "The Forgotten Chamber".
 * Initializes Three.js renderer, scene, camera, player controls,
 * puzzle systems, UI, and animation loop.
 */

import * as THREE from './libs/three.module.js';
import { GameState } from './core/GameState.js';
import { AudioSystem } from './core/AudioSystem.js';
import { Inventory } from './inventory/Inventory.js';
import { CameraController } from './player/CameraController.js';
import { PlayerController } from './player/PlayerController.js';
import { InteractionManager } from './interaction/InteractionManager.js';
import { RoomBuilder } from './world/RoomBuilder.js';
import { UIManager } from './ui/UIManager.js';

class Game {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.clock = new THREE.Clock();

        this.initCore();
        this.initGraphics();
        this.initGameSystems();
        this.bindEvents();
        this.animate();
    }

    initCore() {
        this.gameState = new GameState();
        this.audio = new AudioSystem();
        this.inventory = new Inventory();
    }

    initGraphics() {
        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0e1117);

        // Camera
        const aspect = window.innerWidth / window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(68, aspect, 0.1, 50);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.15;
        this.container.appendChild(this.renderer.domElement);
    }

    initGameSystems() {
        // Camera & Player Controllers
        this.cameraController = new CameraController(this.camera, this.renderer.domElement);
        // Start looking slightly north into the room
        this.cameraController.setOrientation(0, -0.05);

        this.playerController = new PlayerController(this.camera, this.cameraController, {
            audio: this.audio,
            gameState: this.gameState
        });

        // UI Manager
        this.ui = new UIManager({
            gameState: this.gameState,
            inventory: this.inventory,
            audio: this.audio,
            cameraController: this.cameraController
        });

        // Interaction Manager
        this.interactionManager = new InteractionManager(this.camera, this.scene, {
            inventory: this.inventory,
            gameState: this.gameState,
            audio: this.audio,
            ui: this.ui
        });

        // Build the 3D Room, Furniture, and Puzzles
        this.roomBuilder = new RoomBuilder(this.scene, {
            gameState: this.gameState,
            audio: this.audio,
            ui: this.ui,
            interactionManager: this.interactionManager
        });
        this.roomBuilder.buildRoom();

        // Listen for game completion
        this.gameState.on('gameCompleted', (data) => {
            this.ui.showVictoryScreen(data.formattedTime);
        });
    }

    bindEvents() {
        // Window Resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // Start Game Button
        const startBtn = document.getElementById('btn-start-game');
        const startScreen = document.getElementById('start-screen');
        if (startBtn && startScreen) {
            startBtn.addEventListener('click', () => {
                this.audio.init();
                this.audio.resume();
                this.gameState.start();
                this.cameraController.lock();
                startScreen.classList.add('hidden');
                this.ui.showNotification('You awake in a silent stone chamber. Look around for a way out.');
            });
        }

        // Restart Game Button
        const restartBtn = document.getElementById('btn-restart');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => {
                window.location.reload();
            });
        }

        // Click on canvas to lock pointer if game running and no modal open
        this.renderer.domElement.addEventListener('click', () => {
            if (this.gameState.get('gameStarted') && !this.ui.isModalOpen && !this.gameState.get('gameCompleted')) {
                this.cameraController.lock();
            }
        });

        // Sound Mute Toggle Button
        const muteBtn = document.getElementById('btn-mute');
        if (muteBtn) {
            muteBtn.addEventListener('click', () => {
                const muted = this.audio.toggleMute();
                muteBtn.innerHTML = muted ? '🔇' : '🔊';
                muteBtn.title = muted ? 'Unmute Audio' : 'Mute Audio';
            });
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const dt = Math.min(this.clock.getDelta(), 0.1);

        this.playerController.update(dt);
        this.interactionManager.update(dt);
        this.roomBuilder.update(dt);
        this.ui.updateHUD(dt);

        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
