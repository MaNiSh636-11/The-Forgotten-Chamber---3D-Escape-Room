/**
 * Inventory.js
 * Manages player's carried items, selection, and usage.
 */

export class Inventory {
    constructor() {
        this.items = [];
        this.selectedSlot = 0;
        this.listeners = new Map();
    }

    addItem(item) {
        if (!this.hasItem(item.id)) {
            this.items.push(item);
            this.selectedSlot = this.items.length - 1;
            this.emit('itemAdded', item);
            this.emit('inventoryChanged', this.items);
            return true;
        }
        return false;
    }

    removeItem(itemId) {
        const idx = this.items.findIndex(i => i.id === itemId);
        if (idx !== -1) {
            const removed = this.items.splice(idx, 1)[0];
            if (this.selectedSlot >= this.items.length) {
                this.selectedSlot = Math.max(0, this.items.length - 1);
            }
            this.emit('itemRemoved', removed);
            this.emit('inventoryChanged', this.items);
            return removed;
        }
        return null;
    }

    hasItem(itemId) {
        return this.items.some(i => i.id === itemId);
    }

    getSelectedItem() {
        if (this.items.length === 0) return null;
        return this.items[this.selectedSlot] || this.items[0];
    }

    selectSlot(index) {
        if (index >= 0 && index < this.items.length) {
            this.selectedSlot = index;
            this.emit('selectionChanged', this.getSelectedItem());
        }
    }

    selectNext() {
        if (this.items.length <= 1) return;
        this.selectedSlot = (this.selectedSlot + 1) % this.items.length;
        this.emit('selectionChanged', this.getSelectedItem());
    }

    selectPrev() {
        if (this.items.length <= 1) return;
        this.selectedSlot = (this.selectedSlot - 1 + this.items.length) % this.items.length;
        this.emit('selectionChanged', this.getSelectedItem());
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    emit(event, data) {
        if (this.listeners.has(event)) {
            for (const cb of this.listeners.get(event)) {
                cb(data);
            }
        }
    }
}
