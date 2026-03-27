/**
 * Rate Limiter Middleware
 * Protects API from abuse by limiting request rates
 */

class RateLimiter {
  constructor(options = {}) {
    this.config = {
      windowMs: options.windowMs || 15 * 60 * 1000, // 15 minutes
      maxRequests: options.maxRequests || 100, // Max requests per window
      message: options.message || 'Too many requests, please try again later.',
      skipSuccessfulRequests: options.skipSuccessfulRequests || false,
      skipFailedRequests: options.skipFailedRequests || false,
      keyGenerator: options.keyGenerator || this.defaultKeyGenerator,
      handler: options.handler || this.defaultHandler,
      ...options
    };

    // Store request counts: Map<key, { count, resetTime }>
    this.store = new Map();

    // Cleanup old entries periodically
    this.startCleanup();
  }

  /**
   * Default key generator (uses IP address)
   * @param {Object} req - Express request
   * @returns {string} Key for rate limiting
   */
  defaultKeyGenerator(req) {
    return req.ip || req.connection?.remoteAddress || 'unknown';
  }

  /**
   * Default handler for rate limit exceeded
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  defaultHandler(req, res) {
    res.status(429).json({
      success: false,
      error: 'TooManyRequests',
      message: this.config.message,
      retryAfter: Math.ceil(this.config.windowMs / 1000)
    });
  }

  /**
   * Create rate limiter middleware
   * @returns {Function} Express middleware
   */
  middleware() {
    return (req, res, next) => {
      const key = this.config.keyGenerator(req);
      const now = Date.now();

      // Get or create entry
      let entry = this.store.get(key);

      if (!entry || now > entry.resetTime) {
        // Create new entry
        entry = {
          count: 0,
          resetTime: now + this.config.windowMs
        };
        this.store.set(key, entry);
      }

      // Increment count
      entry.count++;

      // Check if limit exceeded
      if (entry.count > this.config.maxRequests) {
        // Set rate limit headers
        res.setHeader('X-RateLimit-Limit', this.config.maxRequests);
        res.setHeader('X-RateLimit-Remaining', 0);
        res.setHeader('X-RateLimit-Reset', new Date(entry.resetTime).toISOString());
        res.setHeader('Retry-After', Math.ceil((entry.resetTime - now) / 1000));

        // Call handler
        return this.config.handler.call(this, req, res);
      }

      // Set rate limit headers
      res.setHeader('X-RateLimit-Limit', this.config.maxRequests);
      res.setHeader('X-RateLimit-Remaining', this.config.maxRequests - entry.count);
      res.setHeader('X-RateLimit-Reset', new Date(entry.resetTime).toISOString());

      // Handle skipSuccessfulRequests and skipFailedRequests
      if (this.config.skipSuccessfulRequests || this.config.skipFailedRequests) {
        const originalSend = res.send;
        res.send = function (data) {
          const statusCode = res.statusCode;
          
          // Decrement count if we should skip this request
          if ((this.config.skipSuccessfulRequests && statusCode < 400) ||
              (this.config.skipFailedRequests && statusCode >= 400)) {
            entry.count--;
          }

          return originalSend.call(res, data);
        }.bind(this);
      }

      next();
    };
  }

  /**
   * Start cleanup interval
   */
  startCleanup() {
    // Clean up expired entries every minute
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.store.entries()) {
        if (now > entry.resetTime) {
          this.store.delete(key);
        }
      }
    }, 60 * 1000);
  }

  /**
   * Stop cleanup interval
   */
  stopCleanup() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Reset rate limit for a key
   * @param {string} key - Key to reset
   */
  reset(key) {
    this.store.delete(key);
  }

  /**
   * Reset all rate limits
   */
  resetAll() {
    this.store.clear();
  }

  /**
   * Get current count for a key
   * @param {string} key - Key to check
   * @returns {Object|null} Entry or null
   */
  getCount(key) {
    return this.store.get(key) || null;
  }
}

/**
 * Create a rate limiter with default settings
 * @param {Object} options - Rate limiter options
 * @returns {Function} Express middleware
 */
function createRateLimiter(options = {}) {
  const limiter = new RateLimiter(options);
  return limiter.middleware();
}

/**
 * Create a strict rate limiter for sensitive endpoints
 * @returns {Function} Express middleware
 */
function createStrictRateLimiter() {
  return createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 10, // Only 10 requests per 15 minutes
    message: 'Too many requests to this endpoint. Please try again later.'
  });
}

/**
 * Create a lenient rate limiter for public endpoints
 * @returns {Function} Express middleware
 */
function createLenientRateLimiter() {
  return createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 1000, // 1000 requests per 15 minutes
    skipSuccessfulRequests: true // Only count failed requests
  });
}

module.exports = {
  RateLimiter,
  createRateLimiter,
  createStrictRateLimiter,
  createLenientRateLimiter
};
