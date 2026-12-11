/**
 * TextureGenerator.js
 * Generates high-resolution procedural canvas textures for stone walls, flagstone floors,
 * dark oak wood grain, parchment notes, celestial rotating dials, framed wall paintings with clues,
 * and keypad panels. Ensures stunning visual fidelity without external image files.
 */

import * as THREE from '../libs/three.module.js';

export class TextureGenerator {
    /**
     * Dark carved stone wall texture with mortar seams and weathered surface detail
     */
    static createStoneWallTexture(width = 512, height = 512) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Base dark stone fill
        ctx.fillStyle = '#222327';
        ctx.fillRect(0, 0, width, height);

        // Stone blocks grid (staggered bricks)
        const rows = 8;
        const rowHeight = height / rows;
        const brickWidth = width / 4;

        for (let r = 0; r < rows; r++) {
            const y = r * rowHeight;
            const offset = (r % 2) * (brickWidth * 0.5);

            for (let c = -1; c < 6; c++) {
                const x = c * brickWidth + offset;
                // Vary block color slightly
                const stoneTone = Math.floor(32 + Math.random() * 20);
                ctx.fillStyle = `rgb(${stoneTone}, ${stoneTone + 2}, ${stoneTone + 6})`;
                ctx.fillRect(x + 2, y + 2, brickWidth - 4, rowHeight - 4);

                // Subtle block beveling
                ctx.strokeStyle = `rgba(255, 255, 255, 0.05)`;
                ctx.lineWidth = 1;
                ctx.strokeRect(x + 3, y + 3, brickWidth - 6, rowHeight - 6);

                // Dark inner shadow
                ctx.strokeStyle = `rgba(0, 0, 0, 0.4)`;
                ctx.strokeRect(x + 2, y + 2, brickWidth - 4, rowHeight - 4);
            }
        }

        // Add fine noise and weather stains
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
            const noise = (Math.random() - 0.5) * 28;
            data[i] = Math.min(255, Math.max(0, data[i] + noise));
            data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
            data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise + 2));
        }
        ctx.putImageData(imgData, 0, 0);

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    /**
     * Flagstone floor texture with pavers and edge highlights
     */
    static createFlagstoneFloorTexture(width = 512, height = 512) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#16171a';
        ctx.fillRect(0, 0, width, height);

        const tileSize = 64;
        for (let y = 0; y < height; y += tileSize) {
            for (let x = 0; x < width; x += tileSize) {
                const shiftX = (Math.random() - 0.5) * 4;
                const shiftY = (Math.random() - 0.5) * 4;
                const shade = Math.floor(25 + Math.random() * 18);
                ctx.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade + 4})`;
                ctx.fillRect(x + shiftX + 2, y + shiftY + 2, tileSize - 4, tileSize - 4);

                // Paver edge bevel
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
                ctx.lineWidth = 2;
                ctx.strokeRect(x + shiftX + 1, y + shiftY + 1, tileSize - 2, tileSize - 2);
            }
        }

        // Noise overlay
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
            const grain = (Math.random() - 0.5) * 20;
            data[i] = Math.min(255, Math.max(0, data[i] + grain));
            data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + grain));
            data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + grain));
        }
        ctx.putImageData(imgData, 0, 0);

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    /**
     * Dark aged oak wood grain for table, doors, and furniture
     */
    static createWoodTexture(width = 512, height = 512, tone = '#452b1b') {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = tone;
        ctx.fillRect(0, 0, width, height);

        // Wood grain streaks
        ctx.lineWidth = 1;
        for (let y = 0; y < height; y += 3) {
            const alpha = 0.08 + Math.random() * 0.15;
            const dark = Math.random() > 0.5;
            ctx.strokeStyle = dark ? `rgba(20, 10, 5, ${alpha})` : `rgba(120, 75, 45, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(
                width * 0.33, y + (Math.random() - 0.5) * 8,
                width * 0.66, y + (Math.random() - 0.5) * 8,
                width, y
            );
            ctx.stroke();
        }

        // Dark plank seams
        const plankHeight = 64;
        for (let y = 0; y < height; y += plankHeight) {
            ctx.strokeStyle = 'rgba(10, 5, 2, 0.7)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(180, 120, 70, 0.15)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, y + 2);
            ctx.lineTo(width, y + 2);
            ctx.stroke();
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    /**
     * Parchment clue note showing: SUN -> MOON -> STAR
     */
    static createParchmentNoteTexture(width = 512, height = 512) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Aged yellowed parchment base
        ctx.fillStyle = '#d9c7a2';
        ctx.fillRect(0, 0, width, height);

        // Burnt/vignette edges
        const gradient = ctx.createRadialGradient(
            width * 0.5, height * 0.5, width * 0.25,
            width * 0.5, height * 0.5, width * 0.55
        );
        gradient.addColorStop(0, 'rgba(217, 199, 162, 0)');
        gradient.addColorStop(0.7, 'rgba(168, 137, 85, 0.4)');
        gradient.addColorStop(1, 'rgba(84, 56, 26, 0.85)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        // Stains and paper creases
        ctx.fillStyle = 'rgba(110, 75, 35, 0.12)';
        for (let i = 0; i < 6; i++) {
            ctx.beginPath();
            ctx.arc(
                Math.random() * width,
                Math.random() * height,
                20 + Math.random() * 50,
                0, Math.PI * 2
            );
            ctx.fill();
        }

        // Title text
        ctx.fillStyle = '#3a2717';
        ctx.textAlign = 'center';
        ctx.font = 'bold 22px serif';
        ctx.fillText('ANCIENT ALIGNMENT', width * 0.5, 95);

        ctx.strokeStyle = '#5a3d24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(width * 0.2, 110);
        ctx.lineTo(width * 0.8, 110);
        ctx.stroke();

        // Draw Sequence: [SUN] -> [MOON] -> [STAR]
        // 1. Sun
        const sunX = 110;
        const sunY = 240;
        ctx.strokeStyle = '#3a2717';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
        ctx.stroke();
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
            ctx.beginPath();
            ctx.moveTo(sunX + Math.cos(a) * 38, sunY + Math.sin(a) * 38);
            ctx.lineTo(sunX + Math.cos(a) * 48, sunY + Math.sin(a) * 48);
            ctx.stroke();
        }
        ctx.font = 'bold 16px serif';
        ctx.fillText('SOL', sunX, 320);

        // Arrow 1
        ctx.font = '32px sans-serif';
        ctx.fillText('➔', 185, 245);

        // 2. Crescent Moon
        const moonX = 256;
        const moonY = 240;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 34, 0.8, Math.PI * 1.6);
        ctx.bezierCurveTo(moonX - 5, moonY - 10, moonX - 5, moonY + 25, moonX + 24, moonY + 24);
        ctx.stroke();
        ctx.fillText('LUNA', moonX, 320);

        // Arrow 2
        ctx.fillText('➔', 327, 245);

        // 3. Five-pointed Star
        const starX = 402;
        const starY = 240;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const outerA = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            const px = starX + Math.cos(outerA) * 36;
            const py = starY + Math.sin(outerA) * 36;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.fillText('ASTRA', starX, 320);

        // Cryptic footer text
        ctx.font = 'italic 16px serif';
        ctx.fillText('"The celestial order reveals the hidden stone."', width * 0.5, 410);

        const texture = new THREE.CanvasTexture(canvas);
        return texture;
    }

    /**
     * Celestial dial face texture for rotating symbol puzzle
     * @param {string} symbol - 'SUN', 'MOON', 'STAR', 'FIRE', 'WATER', 'EYE'
     */
    static createSymbolDialTexture(symbol = 'SUN', size = 256) {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const cx = size * 0.5;
        const cy = size * 0.5;

        // Brass / carved stone metallic circular face
        const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, cx);
        bgGrad.addColorStop(0, '#a37e42');
        bgGrad.addColorStop(0.7, '#6d4e22');
        bgGrad.addColorStop(1, '#2c1e0c');
        ctx.fillStyle = bgGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, cx - 4, 0, Math.PI * 2);
        ctx.fill();

        // Ornate outer rim
        ctx.strokeStyle = '#dfba73';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.strokeStyle = '#251505';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, cx - 18, 0, Math.PI * 2);
        ctx.stroke();

        // Draw the specific engraved symbol in dark antique gold / black
        ctx.strokeStyle = '#180f05';
        ctx.fillStyle = '#180f05';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        switch (symbol) {
            case 'SUN':
                ctx.beginPath();
                ctx.arc(cx, cy, 32, 0, Math.PI * 2);
                ctx.stroke();
                for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
                    ctx.beginPath();
                    ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
                    ctx.lineTo(cx + Math.cos(a) * 56, cy + Math.sin(a) * 56);
                    ctx.stroke();
                }
                break;
            case 'MOON':
                ctx.beginPath();
                ctx.arc(cx - 5, cy, 42, 0.4, Math.PI * 1.6);
                ctx.bezierCurveTo(cx - 8, cy - 18, cx - 8, cy + 28, cx + 26, cy + 30);
                ctx.fill();
                break;
            case 'STAR':
                ctx.beginPath();
                for (let i = 0; i < 5; i++) {
                    const a1 = (i * 4 * Math.PI) / 5 - Math.PI / 2;
                    const px = cx + Math.cos(a1) * 46;
                    const py = cy + Math.sin(a1) * 46;
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                break;
            case 'FIRE':
                ctx.beginPath();
                ctx.moveTo(cx, cy - 45);
                ctx.bezierCurveTo(cx + 40, cy - 10, cx + 45, cy + 40, cx, cy + 45);
                ctx.bezierCurveTo(cx - 45, cy + 40, cx - 40, cy - 10, cx, cy - 45);
                ctx.fill();
                break;
            case 'WATER':
                for (let row = -20; row <= 20; row += 20) {
                    ctx.beginPath();
                    ctx.moveTo(cx - 40, cy + row);
                    ctx.bezierCurveTo(cx - 20, cy + row - 15, cx, cy + row + 15, cx + 20, cy + row - 15);
                    ctx.bezierCurveTo(cx + 30, cy + row - 5, cx + 35, cy + row + 5, cx + 40, cy + row);
                    ctx.stroke();
                }
                break;
            case 'EYE':
                ctx.beginPath();
                ctx.moveTo(cx - 50, cy);
                ctx.quadraticCurveTo(cx, cy - 35, cx + 50, cy);
                ctx.quadraticCurveTo(cx, cy + 35, cx - 50, cy);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(cx, cy, 18, 0, Math.PI * 2);
                ctx.fill();
                break;
        }

        const texture = new THREE.CanvasTexture(canvas);
        return texture;
    }

    /**
     * Environmental Clue Paintings
     * Painting 1: "The Four Monoliths" -> Digit 4
     * Painting 2: "The Seven Wanderers" -> Digit 7
     * Painting 3: "The Twin Moons" -> Digit 2
     */
    static createPaintingTexture(id = 1, width = 512, height = 512) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Ornate gilt frame border
        ctx.fillStyle = '#422d10';
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = '#cda250';
        ctx.lineWidth = 14;
        ctx.strokeRect(10, 10, width - 20, height - 20);

        ctx.strokeStyle = '#1b1206';
        ctx.lineWidth = 4;
        ctx.strokeRect(22, 22, width - 44, height - 44);

        const canvasInnerX = 26;
        const canvasInnerY = 26;
        const canvasInnerW = width - 52;
        const canvasInnerH = height - 52;

        if (id === 1) {
            // Painting 1: FOUR MONOLITHS (Digit 4)
            // Sky & sea
            const sky = ctx.createLinearGradient(0, 0, 0, height);
            sky.addColorStop(0, '#1c2e42');
            sky.addColorStop(0.5, '#486378');
            sky.addColorStop(0.7, '#1b3840');
            ctx.fillStyle = sky;
            ctx.fillRect(canvasInnerX, canvasInnerY, canvasInnerW, canvasInnerH);

            // 4 Distinct Ancient Pillars standing on cliff
            ctx.fillStyle = '#14171a';
            const colW = 28;
            const startX = 110;
            const colH = 200;
            for (let i = 0; i < 4; i++) {
                const px = startX + i * 78;
                ctx.fillRect(px, 190, colW, colH);
                // Capital tops
                ctx.fillRect(px - 6, 180, colW + 12, 14);
            }
            // Cliff
            ctx.beginPath();
            ctx.moveTo(canvasInnerX, 390);
            ctx.lineTo(width - canvasInnerX, 370);
            ctx.lineTo(width - canvasInnerX, height - canvasInnerY);
            ctx.lineTo(canvasInnerX, height - canvasInnerY);
            ctx.fill();

            // Plaque Title
            ctx.fillStyle = '#dfba73';
            ctx.font = 'bold 20px serif';
            ctx.textAlign = 'center';
            ctx.fillText('IV. THE FOUR PILLARS', width * 0.5, height - 42);

        } else if (id === 2) {
            // Painting 2: SEVEN WANDERERS (Digit 7)
            // Deep twilight night
            const night = ctx.createLinearGradient(0, 0, 0, height);
            night.addColorStop(0, '#0a101d');
            night.addColorStop(0.6, '#172238');
            night.addColorStop(1, '#080d17');
            ctx.fillStyle = night;
            ctx.fillRect(canvasInnerX, canvasInnerY, canvasInnerW, canvasInnerH);

            // 7 Glowing Stars / Constellation dots with lines
            const stars = [
                [90, 110], [140, 140], [200, 100], [260, 150],
                [320, 120], [380, 170], [430, 130]
            ];

            ctx.strokeStyle = 'rgba(230, 240, 255, 0.4)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            stars.forEach(([sx, sy], idx) => {
                if (idx === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
            });
            ctx.stroke();

            stars.forEach(([sx, sy]) => {
                const starGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 14);
                starGrad.addColorStop(0, '#ffffff');
                starGrad.addColorStop(0.4, '#a2c8ff');
                starGrad.addColorStop(1, 'rgba(162, 200, 255, 0)');
                ctx.fillStyle = starGrad;
                ctx.beginPath();
                ctx.arc(sx, sy, 14, 0, Math.PI * 2);
                ctx.fill();
            });

            // 7 Masts / Ships on dark horizon
            ctx.fillStyle = '#060a12';
            for (let i = 0; i < 7; i++) {
                const shipX = 75 + i * 54;
                ctx.fillRect(shipX + 10, 280, 4, 60); // mast
                ctx.beginPath();
                ctx.moveTo(shipX, 340);
                ctx.lineTo(shipX + 24, 340);
                ctx.lineTo(shipX + 18, 352);
                ctx.lineTo(shipX + 6, 352);
                ctx.fill(); // hull
            }

            // Plaque Title
            ctx.fillStyle = '#dfba73';
            ctx.font = 'bold 20px serif';
            ctx.textAlign = 'center';
            ctx.fillText('VII. THE SEVEN VOYAGES', width * 0.5, height - 42);

        } else {
            // Painting 3: TWIN MOONS (Digit 2)
            // Cosmic purple / indigo night sky
            const sky = ctx.createLinearGradient(0, 0, 0, height);
            sky.addColorStop(0, '#1a0d2e');
            sky.addColorStop(0.5, '#2e194a');
            sky.addColorStop(1, '#0e061a');
            ctx.fillStyle = sky;
            ctx.fillRect(canvasInnerX, canvasInnerY, canvasInnerW, canvasInnerH);

            // Two celestial moons
            // Moon 1 (Left, large golden moon)
            const m1x = 165;
            const m1y = 190;
            const g1 = ctx.createRadialGradient(m1x, m1y, 10, m1x, m1y, 45);
            g1.addColorStop(0, '#fff4cc');
            g1.addColorStop(0.7, '#f0c765');
            g1.addColorStop(1, 'rgba(240, 199, 101, 0)');
            ctx.fillStyle = g1;
            ctx.beginPath();
            ctx.arc(m1x, m1y, 45, 0, Math.PI * 2);
            ctx.fill();

            // Moon 2 (Right, silver-blue moon)
            const m2x = 345;
            const m2y = 160;
            const g2 = ctx.createRadialGradient(m2x, m2y, 10, m2x, m2y, 38);
            g2.addColorStop(0, '#ffffff');
            g2.addColorStop(0.7, '#9ec5e8');
            g2.addColorStop(1, 'rgba(158, 197, 232, 0)');
            ctx.fillStyle = g2;
            ctx.beginPath();
            ctx.arc(m2x, m2y, 38, 0, Math.PI * 2);
            ctx.fill();

            // Silhouette mountains
            ctx.fillStyle = '#0a0412';
            ctx.beginPath();
            ctx.moveTo(canvasInnerX, height - canvasInnerY);
            ctx.lineTo(canvasInnerX, 330);
            ctx.lineTo(130, 270);
            ctx.lineTo(240, 315);
            ctx.lineTo(370, 250);
            ctx.lineTo(width - canvasInnerX, 310);
            ctx.lineTo(width - canvasInnerX, height - canvasInnerY);
            ctx.fill();

            // Plaque Title
            ctx.fillStyle = '#dfba73';
            ctx.font = 'bold 20px serif';
            ctx.textAlign = 'center';
            ctx.fillText('II. THE DUAL CELESTIALS', width * 0.5, height - 42);
        }

        const texture = new THREE.CanvasTexture(canvas);
        return texture;
    }

    /**
     * Keypad display screen texture (renders "---" or current code digits)
     */
    static createKeypadScreenTexture(displayText = '---', status = 'IDLE') {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');

        // Dark LCD screen background
        ctx.fillStyle = '#0d130e';
        ctx.fillRect(0, 0, 256, 128);

        // Screen bezel
        ctx.strokeStyle = '#223024';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, 250, 122);

        // Color based on status
        let glowColor = '#38e357'; // Green
        if (status === 'ERROR') glowColor = '#ff3333';
        if (status === 'SUCCESS') glowColor = '#00ffcc';

        ctx.fillStyle = glowColor;
        ctx.font = 'bold 44px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 12;

        ctx.fillText(displayText, 128, 64);

        const texture = new THREE.CanvasTexture(canvas);
        return { texture, canvas, ctx };
    }
}
