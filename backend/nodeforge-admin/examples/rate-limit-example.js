/**
 * Rate Limiting Example
 * Demonstrates how to use rate limiting middleware
 */

const express = require('express');
const { 
  createRateLimiter, 
  createStrictRateLimiter, 
  createLenientRateLimiter 
} = require('../src/middleware');

const app = express();
app.use(express.json());

// Example 1: Basic rate limiter
console.log('\n=== Example 1: Basic Rate Limiter ===');
const basicLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 5, // 5 requests per minute
  message: 'Too many requests, please slow down!'
});

app.get('/api/basic', basicLimiter, (req, res) => {
  res.json({ message: 'Success! You are within the rate limit.' });
});

// Example 2: Strict rate limiter for sensitive endpoints
console.log('\n=== Example 2: Strict Rate Limiter ===');
const strictLimiter = createStrictRateLimiter();

app.post('/api/auth/login', strictLimiter, (req, res) => {
  res.json({ message: 'Login successful' });
});

// Example 3: Lenient rate limiter for public endpoints
console.log('\n=== Example 3: Lenient Rate Limiter ===');
const lenientLimiter = createLenientRateLimiter();

app.get('/api/public', lenientLimiter, (req, res) => {
  res.json({ message: 'Public endpoint accessed' });
});

// Example 4: Custom key generator (by user ID instead of IP)
console.log('\n=== Example 4: Custom Key Generator ===');
const userBasedLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  keyGenerator: (req) => {
    // Use user ID if authenticated, otherwise use IP
    return req.user?.id || req.ip;
  }
});

app.get('/api/user-limited', userBasedLimiter, (req, res) => {
  res.json({ message: 'User-based rate limiting' });
});

// Example 5: Skip successful requests
console.log('\n=== Example 5: Skip Successful Requests ===');
const skipSuccessLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 5,
  skipSuccessfulRequests: true, // Only count failed requests
  message: 'Too many failed requests'
});

app.post('/api/validate', skipSuccessLimiter, (req, res) => {
  const { data } = req.body;
  
  if (!data) {
    return res.status(400).json({ error: 'Data is required' });
  }
  
  res.json({ message: 'Validation successful' });
});

// Example 6: Skip failed requests
console.log('\n=== Example 6: Skip Failed Requests ===');
const skipFailedLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 100,
  skipFailedRequests: true, // Only count successful requests
  message: 'Too many successful requests'
});

app.get('/api/data', skipFailedLimiter, (req, res) => {
  res.json({ data: 'Some data' });
});

// Example 7: Custom handler
console.log('\n=== Example 7: Custom Handler ===');
const customHandlerLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 3,
  handler: (req, res) => {
    res.status(429).json({
      error: 'RateLimitExceeded',
      message: 'You have exceeded the rate limit. Please try again later.',
      retryAfter: 60,
      tip: 'Consider upgrading to a premium plan for higher limits'
    });
  }
});

app.get('/api/custom-handler', customHandlerLimiter, (req, res) => {
  res.json({ message: 'Success' });
});

// Example 8: Different limits for different endpoints
console.log('\n=== Example 8: Different Limits for Different Endpoints ===');

// Strict limit for authentication
app.post('/api/auth/*', createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5
}));

// Moderate limit for API endpoints
app.use('/api/*', createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 100
}));

// Lenient limit for public endpoints
app.use('/public/*', createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 1000
}));

// Test endpoint to demonstrate rate limiting
app.get('/test', (req, res) => {
  res.json({
    message: 'Test endpoint',
    headers: {
      'X-RateLimit-Limit': res.getHeader('X-RateLimit-Limit'),
      'X-RateLimit-Remaining': res.getHeader('X-RateLimit-Remaining'),
      'X-RateLimit-Reset': res.getHeader('X-RateLimit-Reset')
    }
  });
});

// Start server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\n✅ Server running on http://localhost:${PORT}`);
  console.log('\nTry these endpoints:');
  console.log(`  - GET  http://localhost:${PORT}/api/basic (5 req/min)`);
  console.log(`  - POST http://localhost:${PORT}/api/auth/login (10 req/15min)`);
  console.log(`  - GET  http://localhost:${PORT}/api/public (1000 req/15min)`);
  console.log(`  - GET  http://localhost:${PORT}/test (check rate limit headers)`);
  console.log('\nRate limit headers:');
  console.log('  - X-RateLimit-Limit: Maximum requests allowed');
  console.log('  - X-RateLimit-Remaining: Requests remaining');
  console.log('  - X-RateLimit-Reset: When the limit resets');
  console.log('  - Retry-After: Seconds to wait before retrying (when limited)');
});

// Example usage with curl:
console.log('\n=== Example curl commands ===');
console.log('# Test basic rate limiter (5 requests per minute)');
console.log('for i in {1..10}; do curl http://localhost:3000/api/basic; echo ""; done');
console.log('');
console.log('# Check rate limit headers');
console.log('curl -i http://localhost:3000/test');
console.log('');
console.log('# Test with custom data');
console.log('curl -X POST http://localhost:3000/api/validate -H "Content-Type: application/json" -d \'{"data":"test"}\'');
