# Rate Limiting

Protect your admin API from abuse with configurable rate limiting.

## Overview

Rate Limiting prevents API abuse by limiting the number of requests from a single source within a time window. This protects your admin panel from brute force attacks, DDoS, and excessive usage.

## Features

- Configurable rate limits per endpoint
- Custom key generators (IP, user ID, etc.)
- Skip successful/failed requests options
- Custom handlers for rate limit exceeded
- Automatic cleanup of expired entries
- Rate limit headers (X-RateLimit-*)
- Retry-After header support

## Basic Usage

```javascript
const express = require('express');
const { createRateLimiter } = require('nodeforge-admin');

const app = express();

// Basic rate limiter
const limiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100,          // 100 requests per window
  message: 'Too many requests, please try again later.'
});

// Apply to all admin routes
app.use('/admin/api', limiter);
```

## Preset Limiters

### Strict Limiter (Sensitive Endpoints)

```javascript
const { createStrictRateLimiter } = require('nodeforge-admin');

const strictLimiter = createStrictRateLimiter();
// 10 requests per 15 minutes

app.post('/admin/api/auth/login', strictLimiter);
app.post('/admin/api/auth/reset-password', strictLimiter);
```

### Lenient Limiter (Public Endpoints)

```javascript
const { createLenientRateLimiter } = require('nodeforge-admin');

const lenientLimiter = createLenientRateLimiter();
// 1000 requests per 15 minutes, only counts failed requests

app.get('/admin/api/public/*', lenientLimiter);
```

## Configuration Options

```javascript
const limiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,        // Time window in milliseconds
  maxRequests: 100,                 // Max requests per window
  message: 'Too many requests',     // Error message
  skipSuccessfulRequests: false,    // Don't count successful requests
  skipFailedRequests: false,        // Don't count failed requests
  keyGenerator: (req) => req.ip,    // Custom key generator
  handler: (req, res) => {          // Custom handler
    res.status(429).json({ error: 'Rate limit exceeded' });
  }
});
```

## Custom Key Generator

Rate limit by user ID instead of IP:

```javascript
const limiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  keyGenerator: (req) => {
    // Use user ID if authenticated, otherwise use IP
    return req.user?.id || req.ip;
  }
});
```

## Skip Successful Requests

Only count failed requests (useful for login endpoints):

```javascript
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  skipSuccessfulRequests: true,  // Only count failed logins
  message: 'Too many failed login attempts'
});

app.post('/admin/api/auth/login', loginLimiter);
```

## Skip Failed Requests

Only count successful requests:

```javascript
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 100,
  skipFailedRequests: true  // Only count successful API calls
});
```

## Custom Handler

```javascript
const limiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  handler: (req, res) => {
    res.status(429).json({
      error: 'RateLimitExceeded',
      message: 'You have exceeded the rate limit',
      retryAfter: 60,
      tip: 'Consider upgrading to a premium plan'
    });
  }
});
```

## Rate Limit Headers

The middleware automatically sets these headers:

```
X-RateLimit-Limit: 100          # Maximum requests allowed
X-RateLimit-Remaining: 95       # Requests remaining
X-RateLimit-Reset: 2024-01-01T12:00:00Z  # When limit resets
Retry-After: 60                 # Seconds to wait (when limited)
```

## Different Limits for Different Endpoints

```javascript
// Strict limit for authentication
app.post('/admin/api/auth/*', createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5
}));

// Moderate limit for API endpoints
app.use('/admin/api/*', createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 100
}));

// Lenient limit for public endpoints
app.use('/admin/api/public/*', createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 1000
}));
```

## RateLimiter Class

For more control, use the RateLimiter class directly:

```javascript
const { RateLimiter } = require('nodeforge-admin');

const limiter = new RateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10
});

// Get middleware
app.use('/admin/api', limiter.middleware());

// Reset rate limit for a key
limiter.reset('192.168.1.1');

// Reset all rate limits
limiter.resetAll();

// Get current count for a key
const count = limiter.getCount('192.168.1.1');
console.log(`Requests: ${count.count}, Resets at: ${count.resetTime}`);

// Stop cleanup interval
limiter.stopCleanup();
```

## Testing Rate Limits

```bash
# Test with curl
for i in {1..15}; do
  curl http://localhost:3000/admin/api/users
  echo ""
done

# Check headers
curl -i http://localhost:3000/admin/api/users
```

## Best Practices

1. **Use strict limits for authentication** - Prevent brute force attacks
2. **Use moderate limits for API** - Balance security and usability
3. **Use lenient limits for public endpoints** - Allow legitimate traffic
4. **Monitor rate limit hits** - Track when users hit limits
5. **Provide clear error messages** - Tell users when they can retry
6. **Consider user tiers** - Different limits for different user types
7. **Log rate limit violations** - Track potential abuse

## Example: Complete Setup

```javascript
const express = require('express');
const { 
  createRateLimiter, 
  createStrictRateLimiter 
} = require('nodeforge-admin');

const app = express();

// Strict limit for authentication
const authLimiter = createStrictRateLimiter();
app.post('/admin/api/auth/login', authLimiter);

// Moderate limit for general API
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 100
});
app.use('/admin/api', apiLimiter);

// Custom limit for specific endpoint
const uploadLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 10,
  message: 'Upload limit exceeded. Try again in an hour.'
});
app.post('/admin/api/upload', uploadLimiter);

app.listen(3000);
```

## See Also

- [Authentication](./AUTHENTICATION.md)
- [Performance Guards](./PERFORMANCE_GUARDS.md)
- [API Reference](./API_REFERENCE.md)
- [Examples](./examples/rate-limit-example.js)
