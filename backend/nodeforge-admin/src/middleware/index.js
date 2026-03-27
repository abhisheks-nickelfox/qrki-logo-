/**
 * Middleware Module Exports
 */

const { 
  RateLimiter, 
  createRateLimiter, 
  createStrictRateLimiter, 
  createLenientRateLimiter 
} = require('./RateLimiter');

module.exports = {
  RateLimiter,
  createRateLimiter,
  createStrictRateLimiter,
  createLenientRateLimiter
};
