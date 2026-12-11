/**
 * RoomBuilder.js
 * Procedurally constructs "The Forgotten Chamber" 3D environment:
 * stone walls, flagstone floor, wooden ceiling beams, atmospheric lighting,
 * dust particles, table with drawer, bookshelf with secret book, wall mechanism with dials,
 * lockbox with keypad, paintings, decorative statue, and the grand exit door.
 */

import * as THREE from '../libs/three.module.js';
import { TextureGenerator } from './TextureGenerator.js';
import { SecretBook } from '../interaction/SecretBook.js';
import { Drawer } from '../interaction/Drawer.js';
import { ReadableNote } from '../interaction/ReadableNote.js';
import { RotatingSymbol, SymbolMechanism, CELESTIAL_SYMBOLS } from '../interaction/RotatingSymbol.js';
import { KeypadLockbox } from '../interaction/Keypad.js';
import { Door } from '../interaction/Door.js';
import { PickupObject } from '../interaction/PickupObject.js';

export class RoomBuilder {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.gameState = options.gameState;
        this.audio = options.audio;
        this.ui = options.ui;
        this.interactionManager = options.interactionManager;

        this.flickerLights = [];
        this.dustParticles = null;
        this.animatedObjects = [];

        // Generate shared textures
        this.stoneTexture = TextureGenerator.createStoneWallTexture(512, 512);
        this.floorTexture = TextureGenerator.createFlagstoneFloorTexture(512, 512);
        this.woodTexture = TextureGenerator.createWoodTexture(512, 512, '#3b2518');
        this.darkWoodTexture = TextureGenerator.createWoodTexture(512, 512, '#24160e');

        // Texture repeats
        this.stoneTexture.repeat.set(4, 2);
        this.floorTexture.repeat.set(6, 8);

        // Dial symbol textures cache
        this.dialTextures = {};
        CELESTIAL_SYMBOLS.forEach(sym => {
            this.dialTextures[sym] = TextureGenerator.createSymbolDialTexture(sym, 256);
        });
    }

    buildRoom() {
        this.buildArchitecture();
        this.setupLighting();
        this.setupDustParticles();
        this.buildTableAndDrawer();
        this.buildBookshelfAndSecretBook();
        this.buildWallMechanism();
        this.buildPaintings();
        this.buildDecorativeStatue();
        this.buildExitDoor();
    }

    buildArchitecture() {
        const roomW = 7.6; // X: -3.8 to +3.8
        const roomL = 9.8; // Z: -4.9 to +4.9
        const roomH = 3.8;

        // Floor
        const floorGeo = new THREE.PlaneGeometry(roomW, roomL);
        const floorMat = new THREE.MeshStandardMaterial({
            map: this.floorTexture,
            roughness: 0.85,
            metalness: 0.1
        });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.scene.add(floor);

        // Ceiling
        const ceilingGeo = new THREE.PlaneGeometry(roomW, roomL);
        const ceilingMat = new THREE.MeshStandardMaterial({
            map: this.stoneTexture,
            roughness: 0.9,
            metalness: 0.05,
            color: 0x222228
        });
        const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
        ceiling.position.y = roomH;
        ceiling.rotation.x = Math.PI / 2;
        this.scene.add(ceiling);

        // Wooden ceiling cross-beams
        const beamMat = new THREE.MeshStandardMaterial({
            map: this.darkWoodTexture,
            roughness: 0.8
        });
        for (let z = -4; z <= 4; z += 2.0) {
            const beamGeo = new THREE.BoxGeometry(roomW, 0.25, 0.25);
            const beam = new THREE.Mesh(beamGeo, beamMat);
            beam.position.set(0, roomH - 0.125, z);
            this.scene.add(beam);
        }

        // Walls Material
        const wallMat = new THREE.MeshStandardMaterial({
            map: this.stoneTexture,
            roughness: 0.88,
            metalness: 0.1
        });

        // North Wall (Z = -roomL / 2)
        const northWallGeo = new THREE.PlaneGeometry(roomW, roomH);
        const northWall = new THREE.Mesh(northWallGeo, wallMat);
        northWall.position.set(0, roomH / 2, -roomL / 2);
        this.scene.add(northWall);

        // South Wall (Exit Wall with doorway opening)
        // Left section
        const southWallL = new THREE.Mesh(new THREE.PlaneGeometry((roomW - 1.8) / 2, roomH), wallMat);
        southWallL.position.set(-((roomW - 1.8) / 4 + 0.9), roomH / 2, roomL / 2);
        southWallL.rotation.y = Math.PI;
        this.scene.add(southWallL);

        // Right section
        const southWallR = new THREE.Mesh(new THREE.PlaneGeometry((roomW - 1.8) / 2, roomH), wallMat);
        southWallR.position.set(((roomW - 1.8) / 4 + 0.9), roomH / 2, roomL / 2);
        southWallR.rotation.y = Math.PI;
        this.scene.add(southWallR);

        // Lintel above doorway
        const southLintel = new THREE.Mesh(new THREE.PlaneGeometry(1.8, roomH - 2.6), wallMat);
        southLintel.position.set(0, 2.6 + (roomH - 2.6) / 2, roomL / 2);
        southLintel.rotation.y = Math.PI;
        this.scene.add(southLintel);

        // West Wall (Bookshelf Wall)
        const westWallGeo = new THREE.PlaneGeometry(roomL, roomH);
        const westWall = new THREE.Mesh(westWallGeo, wallMat);
        westWall.position.set(-roomW / 2, roomH / 2, 0);
        westWall.rotation.y = Math.PI / 2;
        this.scene.add(westWall);

        // East Wall (Statue Wall)
        const eastWallGeo = new THREE.PlaneGeometry(roomL, roomH);
        const eastWall = new THREE.Mesh(eastWallGeo, wallMat);
        eastWall.position.set(roomW / 2, roomH / 2, 0);
        eastWall.rotation.y = -Math.PI / 2;
        this.scene.add(eastWall);
    }

    setupLighting() {
        // Subtle blue-gray ambient light (night chamber ambient)
        const ambient = new THREE.AmbientLight(0x18202c, 1.1);
        this.scene.add(ambient);

        // Atmospheric Distance Fog
        this.scene.fog = new THREE.FogExp2(0x101318, 0.04);

        // Central Table Candle Warm PointLight
        const candleLight = new THREE.PointLight(0xff9933, 2.0, 7.5, 1.8);
        candleLight.position.set(0, 1.25, 0.2);
        candleLight.castShadow = true;
        this.scene.add(candleLight);

        this.flickerLights.push({
            light: candleLight,
            baseIntensity: 2.0,
            speed: 12.0
        });

        // Secondary Wall Torch / Sconce on East Wall
        const sconceLight = new THREE.PointLight(0xffaa44, 1.2, 6.0, 1.8);
        sconceLight.position.set(3.4, 2.2, -1.0);
        this.scene.add(sconceLight);

        this.flickerLights.push({
            light: sconceLight,
            baseIntensity: 1.2,
            speed: 14.0
        });

        // Cool Moonlight Shaft from high north wall slits
        const moonLight = new THREE.DirectionalLight(0x7095c0, 0.75);
        moonLight.position.set(1.5, 4.0, -5.0);
        moonLight.target.position.set(0, 0.5, 0);
        this.scene.add(moonLight);
        this.scene.add(moonLight.target);
    }

    setupDustParticles() {
        const particleCount = 180;
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const speeds = new Float32Array(particleCount);

        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 6.5;
            positions[i * 3 + 1] = 0.3 + Math.random() * 3.0;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 8.5;
            speeds[i] = 0.02 + Math.random() * 0.04;
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        // Create small soft circular particle sprite
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');
        const radGrad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
        radGrad.addColorStop(0, 'rgba(255, 235, 190, 0.9)');
        radGrad.addColorStop(0.5, 'rgba(255, 220, 160, 0.3)');
        radGrad.addColorStop(1, 'rgba(255, 220, 160, 0)');
        ctx.fillStyle = radGrad;
        ctx.fillRect(0, 0, 32, 32);

        const pTex = new THREE.CanvasTexture(canvas);

        const pMat = new THREE.PointsMaterial({
            size: 0.07,
            map: pTex,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.dustParticles = new THREE.Points(geo, pMat);
        this.dustSpeeds = speeds;
        this.scene.add(this.dustParticles);
    }

    buildTableAndDrawer() {
        const tableGroup = new THREE.Group();
        tableGroup.position.set(0, 0, 0);

        const tableMat = new THREE.MeshStandardMaterial({
            map: this.woodTexture,
            roughness: 0.75
        });

        // Table Top (2.2m wide, 1.3m deep, 0.08m thick)
        const topGeo = new THREE.BoxGeometry(2.2, 0.08, 1.3);
        const top = new THREE.Mesh(topGeo, tableMat);
        top.position.y = 0.84;
        top.castShadow = true;
        top.receiveShadow = true;
        tableGroup.add(top);

        // 4 Carved Wooden Legs
        const legGeo = new THREE.BoxGeometry(0.1, 0.8, 0.1);
        const legPositions = [
            [-0.95, 0.4, -0.52],
            [0.95, 0.4, -0.52],
            [-0.95, 0.4, 0.52],
            [0.95, 0.4, 0.52]
        ];
        legPositions.forEach(([lx, ly, lz]) => {
            const leg = new THREE.Mesh(legGeo, tableMat);
            leg.position.set(lx, ly, lz);
            leg.castShadow = true;
            tableGroup.add(leg);
        });

        // Table Drawer Frame housing under tabletop
        const housingMat = new THREE.MeshStandardMaterial({
            map: this.darkWoodTexture,
            roughness: 0.85
        });
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.7), housingMat);
        housing.position.set(0, 0.72, 0);
        tableGroup.add(housing);

        // Table Drawer Mesh (slides along Z axis towards player facing south: +Z)
        const drawerMeshGroup = new THREE.Group();
        drawerMeshGroup.position.set(0, 0.72, 0);

        // Drawer Box
        const drawerBox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.65), tableMat);
        drawerMeshGroup.add(drawerBox);

        // Drawer Front Face with Brass Handle & Keyhole
        const frontFace = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.17, 0.02), tableMat);
        frontFace.position.set(0, 0, 0.33);
        drawerMeshGroup.add(frontFace);

        // Brass handle
        const handleMat = new THREE.MeshStandardMaterial({ color: 0xc89d42, metalness: 0.85, roughness: 0.3 });
        const brassHandle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 8, 16, Math.PI), handleMat);
        brassHandle.position.set(0, -0.02, 0.35);
        drawerMeshGroup.add(brassHandle);

        // Brass keyhole plate
        const keyholePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.005, 12), handleMat);
        keyholePlate.rotation.x = Math.PI / 2;
        keyholePlate.position.set(0, 0.03, 0.345);
        drawerMeshGroup.add(keyholePlate);

        tableGroup.add(drawerMeshGroup);
        this.scene.add(tableGroup);

        // Parchment Clue Note resting inside drawer
        const noteTex = TextureGenerator.createParchmentNoteTexture(512, 512);
        const noteMat = new THREE.MeshStandardMaterial({
            map: noteTex,
            roughness: 0.85,
            side: THREE.DoubleSide
        });
        const noteGeo = new THREE.PlaneGeometry(0.36, 0.36);
        const noteMesh = new THREE.Mesh(noteGeo, noteMat);
        noteMesh.rotation.x = -Math.PI / 2;
        noteMesh.position.set(0, 0.08, 0.08);

        // Generous invisible hit proxy for effortless note interaction
        const noteHitProxy = new THREE.Mesh(
            new THREE.BoxGeometry(0.48, 0.25, 0.48),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
        );
        noteMesh.add(noteHitProxy);

        drawerMeshGroup.add(noteMesh);

        const readableNote = new ReadableNote(noteMesh);
        this.interactionManager.register(readableNote);

        // Instantiate Drawer Interactable
        const drawerInteractable = new Drawer(drawerMeshGroup, {
            noteObject: readableNote,
            slideAxis: 'z',
            slideDistance: 0.48,
            slideDirection: 1
        });
        drawerInteractable.setNoteObject(readableNote);
        this.interactionManager.register(drawerInteractable);

        // Candle on Table
        const candleMat = new THREE.MeshStandardMaterial({ color: 0xecdcb5, roughness: 0.6 });
        const candleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 12), candleMat);
        candleStem.position.set(0, 0.94, 0.2);
        tableGroup.add(candleStem);

        // Brass Candleholder Base
        const holderMat = new THREE.MeshStandardMaterial({ color: 0xad7e34, metalness: 0.8, roughness: 0.35 });
        const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.02, 16), holderMat);
        holder.position.set(0, 0.89, 0.2);
        tableGroup.add(holder);

        // Candle flame billboard
        const flameCanvas = document.createElement('canvas');
        flameCanvas.width = 32;
        flameCanvas.height = 64;
        const fCtx = flameCanvas.getContext('2d');
        const fGrad = fCtx.createRadialGradient(16, 48, 2, 16, 32, 28);
        fGrad.addColorStop(0, '#ffffff');
        fGrad.addColorStop(0.2, '#ffee66');
        fGrad.addColorStop(0.6, '#ff8800');
        fGrad.addColorStop(1, 'rgba(255, 60, 0, 0)');
        fCtx.fillStyle = fGrad;
        fCtx.beginPath();
        fCtx.moveTo(16, 4);
        fCtx.bezierCurveTo(28, 28, 28, 52, 16, 60);
        fCtx.bezierCurveTo(4, 52, 4, 28, 16, 4);
        fCtx.fill();

        const flameTex = new THREE.CanvasTexture(flameCanvas);
        const flameMat = new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending });
        const flameSprite = new THREE.Sprite(flameMat);
        flameSprite.scale.set(0.08, 0.15, 1);
        flameSprite.position.set(0, 1.05, 0.2);
        tableGroup.add(flameSprite);

        this.flameSprite = flameSprite;
    }

    buildBookshelfAndSecretBook() {
        const shelfGroup = new THREE.Group();
        // West wall is at X = -3.8. Place bookshelf along West wall, facing East (+X into room)
        shelfGroup.position.set(-3.55, 0, 0);
        shelfGroup.rotation.y = Math.PI / 2; // Local +Z points into the room (+X)

        const woodMat = new THREE.MeshStandardMaterial({
            map: this.darkWoodTexture,
            roughness: 0.85
        });

        // Bookshelf Frame (2.0m wide along wall, 0.38m deep into room, 2.6m high)
        const frameW = 2.0;
        const frameD = 0.38;
        const frameH = 2.6;

        // Sides
        const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, frameH, frameD), woodMat);
        sideL.position.set(-frameW / 2, frameH / 2, 0);
        shelfGroup.add(sideL);

        const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.06, frameH, frameD), woodMat);
        sideR.position.set(frameW / 2, frameH / 2, 0);
        shelfGroup.add(sideR);

        // Backboard (against west wall, local -Z)
        const back = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 0.04), woodMat);
        back.position.set(0, frameH / 2, -frameD / 2 + 0.02);
        shelfGroup.add(back);

        // Shelves
        const shelfLevels = [0.1, 0.7, 1.3, 1.9, 2.5];
        shelfLevels.forEach(y => {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(frameW, 0.05, frameD), woodMat);
            shelf.position.set(0, y, 0);
            shelfGroup.add(shelf);
        });

        // Populate shelves with regular books
        const bookColors = [0x7a2222, 0x1d3c58, 0x224a2e, 0x54361e, 0x3d2847, 0x6e5229];
        let secretBookMesh = null;

        shelfLevels.slice(1, 4).forEach((y, shelfIdx) => {
            let curX = -frameW / 2 + 0.14;
            while (curX < frameW / 2 - 0.16) {
                const bThick = 0.045 + Math.random() * 0.045;
                const bHeight = 0.32 + Math.random() * 0.18;
                const bDepth = 0.24 + Math.random() * 0.05;

                // On middle shelf (shelfIdx === 1, y = 1.3), near center: place the Ornate Secret Book!
                if (shelfIdx === 1 && Math.abs(curX) < 0.12 && !secretBookMesh) {
                    const secretMat = new THREE.MeshStandardMaterial({
                        color: 0x0e4c43,
                        roughness: 0.35,
                        metalness: 0.2
                    });
                    const bGeo = new THREE.BoxGeometry(0.085, 0.44, 0.28);
                    secretBookMesh = new THREE.Mesh(bGeo, secretMat);
                    secretBookMesh.position.set(curX, y + 0.22, 0.02);

                    // Golden ornate spine facing outward into room (+Z)
                    const goldMat = new THREE.MeshStandardMaterial({
                        color: 0xdfba73,
                        metalness: 0.85,
                        roughness: 0.25,
                        emissive: 0x3a2d10
                    });
                    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.44, 0.025), goldMat);
                    spine.position.set(0, 0, 0.14);
                    secretBookMesh.add(spine);

                    // Generous invisible hit proxy for effortless interaction
                    const bookHitProxy = new THREE.Mesh(
                        new THREE.BoxGeometry(0.25, 0.52, 0.38),
                        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
                    );
                    secretBookMesh.add(bookHitProxy);

                    shelfGroup.add(secretBookMesh);
                    curX += 0.10;
                    continue;
                }

                const col = bookColors[Math.floor(Math.random() * bookColors.length)];
                const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 });
                const bGeo = new THREE.BoxGeometry(bThick, bHeight, bDepth);
                const book = new THREE.Mesh(bGeo, mat);
                book.position.set(curX, y + bHeight / 2, (Math.random() - 0.5) * 0.03);
                shelfGroup.add(book);

                curX += bThick + 0.01;
            }
        });

        // Small Brass Key (resting on the shelf right behind the secret book)
        const keyGroup = this.createKey3D(0xcda250, 0.9);
        keyGroup.position.set(secretBookMesh.position.x, 1.3 + 0.04, -0.06);
        shelfGroup.add(keyGroup);

        this.scene.add(shelfGroup);

        const smallKeyPickup = new PickupObject(keyGroup, {
            name: 'Small Brass Key',
            itemId: 'small_brass_key',
            description: 'An intricately notched small brass key found behind the secret book.',
            icon: '🗝️',
            autoRotate: false
        });
        this.interactionManager.register(smallKeyPickup);

        // Secret Book Interactable (slides out along local +Z, which is +X towards the player)
        const secretBook = new SecretBook(secretBookMesh, {
            slideOffset: { x: 0, y: 0, z: 0.24 }
        });
        secretBook.setKeyObject(smallKeyPickup);
        this.interactionManager.register(secretBook);
        this.animatedObjects.push(secretBook);
    }

    buildWallMechanism() {
        const mechGroup = new THREE.Group();
        // North Wall (Z = -4.85)
        mechGroup.position.set(0, 1.8, -4.82);

        // Heavy Stone / Bronze Base Plaque
        const plaqueMat = new THREE.MeshStandardMaterial({
            color: 0x32343a,
            roughness: 0.7,
            metalness: 0.3
        });
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 0.06), plaqueMat);
        mechGroup.add(plaque);

        // Ornate bronze trim
        const trimMat = new THREE.MeshStandardMaterial({ color: 0x9b783c, metalness: 0.8, roughness: 0.3 });
        const trim = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.69, 0.02), trimMat);
        trim.position.z = -0.02;
        mechGroup.add(trim);

        // Sliding Compartment Stone Cover (directly under the dials, at Y = -0.6 relative to mech)
        const compCoverGeo = new THREE.BoxGeometry(0.7, 0.5, 0.08);
        const compCover = new THREE.Mesh(compCoverGeo, plaqueMat);
        compCover.position.set(0, -0.65, 0);
        mechGroup.add(compCover);

        // Inner compartment recess cavity
        const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.35), new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.95 }));
        cavity.position.set(0, -0.65, -0.16);
        mechGroup.add(cavity);

        // Build Reinforced Metal Lockbox (Keypad box) inside the compartment
        const lockbox = this.buildLockboxWithKeypad();
        lockbox.object3D.position.set(0, 1.8 - 0.65, -4.72);
        lockbox.object3D.visible = false;
        lockbox.enabled = false;
        this.scene.add(lockbox.object3D);
        this.interactionManager.register(lockbox);
        this.animatedObjects.push(lockbox);

        // Symbol Mechanism Controller
        const symbolMech = new SymbolMechanism({
            compartmentMesh: compCover,
            slideOffset: { x: 0.78, y: 0, z: 0 }, // Slides right
            metalBox: lockbox,
            gameState: this.gameState,
            audio: this.audio,
            ui: this.ui
        });

        // 3 Rotating Dials
        // Initial setup: scrambled (Dial 0 = EYE, Dial 1 = FIRE, Dial 2 = WATER)
        const initialIndices = [3, 4, 5]; // EYE, FIRE, WATER
        const dialSpacing = 0.44;
        const dialX = [-dialSpacing, 0, dialSpacing];

        for (let i = 0; i < 3; i++) {
            const dialGroup = new THREE.Group();
            dialGroup.position.set(dialX[i], 0, 0.04);

            // Brass dial body
            const dialBodyGeo = new THREE.CylinderGeometry(0.16, 0.17, 0.05, 32);
            const dialMat = new THREE.MeshStandardMaterial({ color: 0x8a662d, metalness: 0.75, roughness: 0.35 });
            const dialBody = new THREE.Mesh(dialBodyGeo, dialMat);
            dialBody.rotation.x = Math.PI / 2;
            dialGroup.add(dialBody);

            // Front Symbol Face
            const faceGeo = new THREE.CircleGeometry(0.15, 32);
            const faceMat = new THREE.MeshStandardMaterial({
                roughness: 0.4,
                metalness: 0.3
            });
            const face = new THREE.Mesh(faceGeo, faceMat);
            face.position.z = 0.026;
            dialGroup.add(face);

            mechGroup.add(dialGroup);

            const dialInteractable = new RotatingSymbol(dialGroup, {
                name: `Dial ${i + 1}`,
                dialIndex: i,
                initialSymbolIndex: initialIndices[i],
                faceMesh: face,
                dialTextures: this.dialTextures
            });

            symbolMech.addDial(dialInteractable);
            this.interactionManager.register(dialInteractable);
        }

        this.scene.add(mechGroup);
        this.symbolMech = symbolMech;
        this.animatedObjects.push(symbolMech);
    }

    buildLockboxWithKeypad() {
        const boxGroup = new THREE.Group();

        // Lockbox Base (Reinforced bronze/steel)
        const boxMat = new THREE.MeshStandardMaterial({ color: 0x2e3532, metalness: 0.85, roughness: 0.3 });
        const boxBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.32), boxMat);
        boxGroup.add(boxBase);

        // Hinged Lid
        const lidGroup = new THREE.Group();
        lidGroup.position.set(0, 0.11, -0.16); // Hinge line at back

        const lidMat = new THREE.MeshStandardMaterial({ color: 0x3a423e, metalness: 0.85, roughness: 0.3 });
        const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.32), lidMat);
        lidMesh.position.set(0, 0.02, 0.16);
        lidGroup.add(lidMesh);

        // Keypad Screen Texture
        const { texture: screenTex, canvas: screenCanvas, ctx: screenCtx } = TextureGenerator.createKeypadScreenTexture('---', 'IDLE');
        const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
        const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.08), screenMat);
        screenMesh.rotation.x = -Math.PI / 2;
        screenMesh.position.set(0, 0.045, 0.22);
        lidGroup.add(screenMesh);

        // 3D Keypad buttons decorative block
        const btnBlockMat = new THREE.MeshStandardMaterial({ color: 0xb58e45, metalness: 0.9, roughness: 0.2 });
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 3; c++) {
                const btn = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.015, 0.02), btnBlockMat);
                btn.position.set((c - 1) * 0.04, 0.045, 0.12 - r * 0.032);
                lidGroup.add(btn);
            }
        }

        boxGroup.add(lidGroup);

        // Chamber Exit Key inside the box
        const exitKeyGroup = this.createKey3D(0xffd700, 0.95); // Golden ornate key
        exitKeyGroup.position.set(0, 0.04, 0);
        boxGroup.add(exitKeyGroup);

        const exitKeyPickup = new PickupObject(exitKeyGroup, {
            name: 'Chamber Exit Key',
            itemId: 'chamber_exit_key',
            description: 'A heavy master key forged with ancient celestial engravings. Fits the grand exit door.',
            icon: '🗝️'
        });
        this.interactionManager.register(exitKeyPickup);

        const lockbox = new KeypadLockbox(boxGroup, {
            lidMesh: lidGroup,
            exitKeyObject: exitKeyPickup,
            screenCanvas,
            screenCtx,
            screenTexture: screenTex
        });

        return lockbox;
    }

    buildPaintings() {
        // Painting 1: West wall ("IV. THE FOUR PILLARS" -> 4)
        const p1Tex = TextureGenerator.createPaintingTexture(1, 512, 512);
        const p1Mat = new THREE.MeshStandardMaterial({ map: p1Tex, roughness: 0.6 });
        const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), p1Mat);
        p1.position.set(-3.76, 2.1, 2.0);
        p1.rotation.y = Math.PI / 2;
        this.scene.add(p1);

        // Painting 2: North wall ("VII. THE SEVEN VOYAGES" -> 7)
        const p2Tex = TextureGenerator.createPaintingTexture(2, 512, 512);
        const p2Mat = new THREE.MeshStandardMaterial({ map: p2Tex, roughness: 0.6 });
        const p2 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), p2Mat);
        p2.position.set(-2.2, 2.1, -4.86);
        this.scene.add(p2);

        // Painting 3: East wall ("II. THE DUAL CELESTIALS" -> 2)
        const p3Tex = TextureGenerator.createPaintingTexture(3, 512, 512);
        const p3Mat = new THREE.MeshStandardMaterial({ map: p3Tex, roughness: 0.6 });
        const p3 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), p3Mat);
        p3.position.set(3.76, 2.1, 1.5);
        p3.rotation.y = -Math.PI / 2;
        this.scene.add(p3);
    }

    buildDecorativeStatue() {
        const statueGroup = new THREE.Group();
        statueGroup.position.set(3.2, 0, -0.8); // East wall

        // Stone Pedestal
        const pedMat = new THREE.MeshStandardMaterial({ map: this.stoneTexture, roughness: 0.85 });
        const pedBase = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.7), pedMat);
        pedBase.position.y = 0.45;
        statueGroup.add(pedBase);

        // Statue Body (Classical stylized sculpted stone figure)
        const statueMat = new THREE.MeshStandardMaterial({ color: 0x42464e, roughness: 0.7, metalness: 0.1 });
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.7, 16), statueMat);
        torso.position.y = 1.25;
        statueGroup.add(torso);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), statueMat);
        head.position.y = 1.72;
        statueGroup.add(head);

        // Stylized stone cowl/drapes
        const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 12, 1, true), statueMat);
        cloak.position.set(0, 1.3, -0.04);
        statueGroup.add(cloak);

        this.scene.add(statueGroup);
    }

    buildExitDoor() {
        const doorFrameGroup = new THREE.Group();
        doorFrameGroup.position.set(0, 0, 4.88); // South wall

        // Stone Door Archway
        const archMat = new THREE.MeshStandardMaterial({ map: this.stoneTexture, roughness: 0.85 });
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.6, 0.3), archMat);
        postL.position.set(-0.85, 1.3, 0);
        doorFrameGroup.add(postL);

        const postR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.6, 0.3), archMat);
        postR.position.set(0.85, 1.3, 0);
        doorFrameGroup.add(postR);

        const archTop = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.3, 0.35), archMat);
        archTop.position.set(0, 2.7, 0);
        doorFrameGroup.add(archTop);

        // Exit Door Hinge Group (Pivot at x = -0.7)
        const hingeGroup = new THREE.Group();
        hingeGroup.position.set(-0.7, 0, 0);

        // Wooden Door Leaf (1.4m wide, 2.55m high, 0.08m thick)
        const doorMat = new THREE.MeshStandardMaterial({
            map: this.woodTexture,
            roughness: 0.7
        });
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.55, 0.08), doorMat);
        doorLeaf.position.set(0.7, 1.28, 0);
        hingeGroup.add(doorLeaf);

        // Heavy Iron Reinforcement Straps & Studs
        const ironMat = new THREE.MeshStandardMaterial({ color: 0x1f2226, metalness: 0.8, roughness: 0.4 });
        [0.4, 1.28, 2.1].forEach(hy => {
            const strap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.09), ironMat);
            strap.position.set(0.7, hy, 0);
            hingeGroup.add(strap);
        });

        // Ornate Brass Door Handle
        const handleMat = new THREE.MeshStandardMaterial({ color: 0xc89d42, metalness: 0.85, roughness: 0.3 });
        const handleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 12), handleMat);
        handleStem.rotation.x = Math.PI / 2;
        handleStem.position.set(1.22, 1.25, -0.06);
        hingeGroup.add(handleStem);

        const handleLever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.02), handleMat);
        handleLever.position.set(1.17, 1.25, -0.09);
        hingeGroup.add(handleLever);

        // Keyhole Plate
        const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 16), handleMat);
        keyhole.rotation.x = Math.PI / 2;
        keyhole.position.set(1.22, 1.15, -0.045);
        hingeGroup.add(keyhole);

        doorFrameGroup.add(hingeGroup);

        // Brilliant Sunlit Outside Portal (revealed when door opens)
        const portalGeo = new THREE.PlaneGeometry(1.4, 2.55);
        const portalMat = new THREE.MeshBasicMaterial({
            color: 0xfffae6,
            side: THREE.DoubleSide
        });
        const lightPortal = new THREE.Mesh(portalGeo, portalMat);
        lightPortal.position.set(0, 1.28, 0.15);
        doorFrameGroup.add(lightPortal);

        // Sunlight shaft beam
        const sunBeamGeo = new THREE.CylinderGeometry(1.2, 0.4, 3.5, 16, 1, true);
        const sunBeamMat = new THREE.MeshBasicMaterial({
            color: 0xfff6d0,
            transparent: true,
            opacity: 0.25,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            depthWrite: false
        });
        const sunBeam = new THREE.Mesh(sunBeamGeo, sunBeamMat);
        sunBeam.rotation.x = -Math.PI / 2;
        sunBeam.position.set(0, 1.28, 1.8);
        lightPortal.add(sunBeam);

        this.scene.add(doorFrameGroup);

        // Exit Door Interactable
        const exitDoor = new Door(doorLeaf, {
            hingeGroup: hingeGroup,
            handleMesh: handleLever,
            lightPortal: lightPortal,
            openAngle: -Math.PI * 0.55
        });
        this.interactionManager.register(exitDoor);
        this.animatedObjects.push(exitDoor);
    }

    createKey3D(hexColor = 0xcda250, metalness = 0.85) {
        const keyGroup = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
            color: hexColor,
            metalness: metalness,
            roughness: 0.3
        });

        // Bow / Ring
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 12, 24), mat);
        ring.rotation.x = Math.PI / 2;
        keyGroup.add(ring);

        // Shaft
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.1, 12), mat);
        shaft.position.z = 0.055;
        shaft.rotation.x = Math.PI / 2;
        keyGroup.add(shaft);

        // Bit / Teeth
        const bit = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.024, 0.02), mat);
        bit.position.set(0, 0.012, 0.095);
        keyGroup.add(bit);

        // Generous invisible hit proxy for easy raycasting in first-person
        const hitProxy = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 8, 8),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
        );
        hitProxy.position.set(0, 0, 0.05);
        keyGroup.add(hitProxy);

        return keyGroup;
    }

    update(dt) {
        const time = performance.now() * 0.001;

        // Flicker candle and sconce point lights
        for (const fl of this.flickerLights) {
            const flicker = Math.sin(time * fl.speed) * 0.15 + Math.sin(time * (fl.speed * 2.3)) * 0.08 + (Math.random() - 0.5) * 0.05;
            fl.light.intensity = fl.baseIntensity + flicker;
        }

        // Candle flame gentle scale breathing
        if (this.flameSprite) {
            const s = 1.0 + Math.sin(time * 18.0) * 0.08;
            this.flameSprite.scale.set(0.08 * s, 0.15 * s, 1);
        }

        // Drift dust particles
        if (this.dustParticles && this.dustSpeeds) {
            const positions = this.dustParticles.geometry.attributes.position.array;
            const count = this.dustSpeeds.length;
            for (let i = 0; i < count; i++) {
                // Gently rise & oscillate
                positions[i * 3 + 1] += this.dustSpeeds[i] * dt;
                positions[i * 3] += Math.sin(time + i) * 0.002;
                if (positions[i * 3 + 1] > 3.6) {
                    positions[i * 3 + 1] = 0.2;
                }
            }
            this.dustParticles.geometry.attributes.position.needsUpdate = true;
        }

        // Update animated interactables
        for (const obj of this.animatedObjects) {
            if (obj.update) obj.update(dt);
        }
    }
}
