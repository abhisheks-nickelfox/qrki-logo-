/**
 * Event Bus for event-driven architecture
 * Supports async event handlers and error handling
 */
class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  /**
   * Subscribe to an event
   * @param {string} event - Event name
   * @param {Function} handler - Event handler function
   * @param {number} priority - Handler priority (higher = earlier execution)
   */
  on(event, handler, priority = 0) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }

    this.listeners.get(event).push({ handler, priority });
    
    // Sort by priority (descending)
    this.listeners.get(event).sort((a, b) => b.priority - a.priority);

    return this;
  }

  /**
   * Subscribe to an event (one-time)
   */
  once(event, handler, priority = 0) {
    const wrapper = async (...args) => {
      this.off(event, wrapper);
      return await handler(...args);
    };
    
    return this.on(event, wrapper, priority);
  }

  /**
   * Unsubscribe from an event
   */
  off(event, handler) {
    if (!this.listeners.has(event)) {
      return this;
    }

    const handlers = this.listeners.get(event);
    const index = handlers.findIndex(h => h.handler === handler);
    
    if (index !== -1) {
      handlers.splice(index, 1);
    }

    if (handlers.length === 0) {
      this.listeners.delete(event);
    }

    return this;
  }

  /**
   * Emit an event (async)
   * @param {string} event - Event name
   * @param {*} data - Event data
   * @returns {Promise<Array>} Results from all handlers
   */
  async emit(event, data) {
    if (!this.listeners.has(event)) {
      return [];
    }

    const handlers = this.listeners.get(event);
    const results = [];

    for (const { handler } of handlers) {
      try {
        const result = await handler(data);
        results.push({ success: true, result });
      } catch (error) {
        results.push({ success: false, error });
      }
    }

    return results;
  }

  /**
   * Emit event synchronously (fire and forget)
   */
  emitSync(event, data) {
    this.emit(event, data).catch(error => {
      console.error(`Error in event '${event}':`, error);
    });
  }

  /**
   * Get all event names
   */
  getEvents() {
    return Array.from(this.listeners.keys());
  }

  /**
   * Get listener count for an event
   */
  listenerCount(event) {
    return this.listeners.has(event) ? this.listeners.get(event).length : 0;
  }

  /**
   * Clear all listeners
   */
  clear() {
    this.listeners.clear();
  }

  /**
   * Clear listeners for a specific event
   */
  clearEvent(event) {
    this.listeners.delete(event);
  }
}

module.exports = EventBus;
