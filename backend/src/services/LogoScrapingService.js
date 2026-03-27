/**
 * LogoScrapingService
 * Finds and validates college logos from various sources
 */

const axios = require('axios');

class LogoScrapingService {
  constructor() {
    this.sources = [
      { 
        name: 'clearbit', 
        url: (domain) => `https://logo.clearbit.com/${domain}`,
        priority: 1
      },
      { 
        name: 'google', 
        url: (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
        priority: 2
      },
      { 
        name: 'duckduckgo', 
        url: (domain) => `https://icons.duckduckgo.com/ip3/${domain}.ico`,
        priority: 3
      },
      { 
        name: 'favicon', 
        url: (domain) => `https://${domain}/favicon.ico`,
        priority: 4
      }
    ];

    // Sort sources by priority
    this.sources.sort((a, b) => a.priority - b.priority);
  }

  /**
   * Scrape logo for college using FULL DOMAIN
   * @param {College} college - College instance
   * @returns {Promise<Object>} - { success, logoUrl?, source?, message? }
   */
  async scrapeLogo(college) {
    // Use fullDomain for scraping, not main domain
    const domainToScrape = college.fullDomain || college.domain;

    console.log(`Trying to find logo for domain: ${domainToScrape}`);

    for (const source of this.sources) {
      try {
        const logoUrl = source.url(domainToScrape);
        console.log(`  Checking ${source.name}: ${logoUrl}`);
        
        const isValid = await this.validateLogoUrl(logoUrl);
        
        if (isValid) {
          // Update college with found logo
          await college.update({
            logoUrl: logoUrl,
            logoStatus: 'found',
            logoSource: source.name,
            logoLastChecked: new Date()
          });
          
          return { 
            success: true, 
            logoUrl, 
            source: source.name 
          };
        }
      } catch (error) {
        console.log(`  ❌ Failed to fetch from ${source.name}: ${error.message}`);
      }
    }
    
    // No logo found from any source
    await college.update({
      logoStatus: 'not_found',
      logoLastChecked: new Date()
    });
    
    return { 
      success: false, 
      message: `Logo not found for domain: ${domainToScrape}` 
    };
  }

  /**
   * Validate logo URL by making a HEAD request
   * @param {string} url - Logo URL to validate
   * @returns {Promise<boolean>}
   */
  async validateLogoUrl(url) {
    try {
      const response = await axios.head(url, {
        timeout: 5000,
        maxRedirects: 5,
        validateStatus: (status) => status >= 200 && status < 400
      });
      
      const contentType = response.headers['content-type'];
      
      // Check if response is an image
      const isImage = contentType && contentType.startsWith('image/');
      
      // Check content length (reject very small images, likely placeholders)
      const contentLength = parseInt(response.headers['content-length'] || '0');
      const hasReasonableSize = contentLength === 0 || contentLength > 100; // 0 means unknown, > 100 bytes
      
      return isImage && hasReasonableSize;
    } catch (error) {
      // If HEAD fails, try GET with a small range
      try {
        const response = await axios.get(url, {
          timeout: 5000,
          maxRedirects: 5,
          responseType: 'arraybuffer',
          maxContentLength: 1024, // Only download first 1KB to check
          validateStatus: (status) => status >= 200 && status < 400
        });
        
        const contentType = response.headers['content-type'];
        return contentType && contentType.startsWith('image/');
      } catch (getError) {
        return false;
      }
    }
  }

  /**
   * Re-scrape logo for a college (manual trigger)
   * @param {College} college - College instance
   * @returns {Promise<Object>}
   */
  async rescrapelogo(college) {
    console.log(`Re-scraping logo for ${college.name}...`);
    
    // Reset status to pending
    await college.update({ logoStatus: 'pending' });
    
    // Scrape again
    return await this.scrapeLogo(college);
  }
}

module.exports = LogoScrapingService;
