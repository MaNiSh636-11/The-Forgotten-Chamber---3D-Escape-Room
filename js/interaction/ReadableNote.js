/**
 * ReadableNote.js
 * Puzzle 2: Parchment note resting inside the drawer.
 * Interacting opens the inspection modal displaying:
 * SUN ➔ MOON ➔ STAR
 */

import { Interactable } from './Interactable.js';

export class ReadableNote extends Interactable {
    constructor(object3D, options = {}) {
        super(object3D, {
            name: 'Parchment Note',
            promptText: 'Read Ancient Note',
            interactDistance: 2.2,
            ...options
        });
    }

    interact({ gameState, audio, ui }) {
        audio.playClick();
        gameState.set('drawerNoteInspected', true);
        ui.openNoteInspection();
    }
}
