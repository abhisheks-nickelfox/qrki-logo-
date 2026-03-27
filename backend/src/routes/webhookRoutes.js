/**
 * Webhook Routes
 * Handles external webhook events (e.g., user signups)
 */

const express = require('express');
const router = express.Router();

module.exports = (userService, collegeService, domainExtractorService) => {
  /**
   * Middleware: Verify API Key
   * Checks X-API-Key header for authentication
   */
  const verifyApiKey = (req, res, next) => {
    const apiKey = req.headers['x-api-key'];
    const validApiKey = process.env.WEBHOOK_API_KEY || 'your-secret-api-key-change-in-production';

    if (!apiKey) {
      return res.status(401).json({
        success: false,
        error: 'API key is required. Please provide X-API-Key header.'
      });
    }

    if (apiKey !== validApiKey) {
      return res.status(403).json({
        success: false,
        error: 'Invalid API key'
      });
    }

    next();
  };

  /**
   * POST /api/webhook/signup
   * Webhook endpoint for user signups from external website
   * 
   * Headers:
   * - X-API-Key: your-secret-api-key (required)
   * 
   * Request Body:
   * {
   *   "email": "student@mit.edu",
   *   "name": "John Doe",
   *   "timestamp": "2024-01-15T10:30:00Z" (optional)
   * }
   * 
   * Response:
   * {
   *   "success": true,
   *   "user": { id, email, name, collegeId },
   *   "college": { id, name, domain, logoUrl (if approved), logoStatus },
   *   "message": "College logo pending admin approval" (if not approved)
   * }
   */
  router.post('/signup', verifyApiKey, async (req, res) => {
    try {
      const { email, name, timestamp } = req.body;
      
      // Validate input
      if (!email || !name) {
        return res.status(400).json({
          success: false,
          error: 'Email and name are required'
        });
      }

      // Validate email format
      if (!domainExtractorService.isValidEmail(email)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid email format'
        });
      }

      console.log(`\n📨 Webhook received: User signup`);
      console.log(`   Email: ${email}`);
      console.log(`   Name: ${name}`);
      console.log(`   Timestamp: ${timestamp || 'not provided'}`);

      // Extract domains from email
      const { fullDomain, mainDomain } = domainExtractorService.extractDomains(email);
      console.log(`   Main domain: ${mainDomain}`);
      console.log(`   Full domain: ${fullDomain}`);

      // Check if college exists
      let college = await collegeService.getCollegeByDomain(mainDomain);
      
      if (!college) {
        // College doesn't exist - create and trigger logo scraping
        console.log(`   🆕 New college detected: ${mainDomain}`);
        college = await collegeService.createCollegeWithLogo(mainDomain, fullDomain);
        console.log(`   ✅ College created, logo scraping queued`);
      } else {
        console.log(`   ✅ College found: ${college.name}`);
      }

      // Create or get user
      const user = await userService.createOrGetUser({ email, name });

      // Prepare response
      const response = {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          collegeId: user.collegeId
        },
        college: {
          id: college.id,
          name: college.name,
          domain: college.domain,
          fullDomain: college.fullDomain,
          logoStatus: college.logoStatus
        }
      };

      // Only include logoUrl if approved
      if (college.logoApproved && college.logoUrl) {
        response.college.logoUrl = college.logoUrl;
        console.log(`   ✅ Logo approved - included in response`);
      } else if (college.logoUrl && !college.logoApproved) {
        response.message = 'College logo pending admin approval';
        console.log(`   ⏳ Logo found but not approved - excluded from response`);
      } else {
        response.message = 'College logo not available yet';
        console.log(`   ℹ️  No logo available`);
      }

      console.log(`   ✅ Webhook processed successfully\n`);

      res.json(response);

    } catch (error) {
      console.error('❌ Webhook error:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error'
      });
    }
  });

  /**
   * GET /api/webhook/health
   * Health check endpoint for webhook service
   */
  router.get('/health', (req, res) => {
    res.json({
      success: true,
      service: 'webhook',
      status: 'healthy',
      timestamp: new Date().toISOString()
    });
  });

  return router;
};
