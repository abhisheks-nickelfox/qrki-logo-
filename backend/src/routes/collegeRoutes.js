/**
 * College Routes
 * API endpoints for college management (Public endpoints only)
 * Admin upload functionality is handled by NodeForge auto-generated routes
 */

const express = require('express');
const router = express.Router();

module.exports = (collegeService) => {
  /**
   * GET /api/colleges/logos/all
   * Get all college logos and domains (optimized public endpoint)
   * Returns minimal data for fast loading
   */
  router.get('/logos/all', async (req, res) => {
    try {
      const colleges = await collegeService.getAllCollegeLogos();
      
      res.json({
        success: true,
        count: colleges.length,
        colleges
      });
    } catch (error) {
      console.error('Error getting all college logos:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * GET /api/colleges/logo/:domain
   * Get college logo by domain (public endpoint)
   */
  router.get('/logo/:domain', async (req, res) => {
    try {
      const { domain } = req.params;
      
      const college = await collegeService.getCollegeByDomainWithLogo(domain);
      
      if (!college) {
        return res.status(404).json({
          success: false,
          error: 'College not found'
        });
      }

      res.json({
        success: true,
        college
      });
    } catch (error) {
      console.error('Error getting college logo:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  /**
   * POST /api/colleges/:id/scrape-logo
   * Trigger logo scraping for college (admin only)
   */
  router.post('/:id/scrape-logo', async (req, res) => {
    try {
      const collegeId = parseInt(req.params.id);
      
      // Trigger async scraping
      collegeService.triggerLogoScraping(collegeId);

      res.json({
        success: true,
        message: 'Logo scraping initiated',
        collegeId
      });
    } catch (error) {
      console.error('Error triggering logo scraping:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  return router;
};
