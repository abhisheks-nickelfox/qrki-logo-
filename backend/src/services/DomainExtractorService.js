/**
 * DomainExtractorService
 * Extracts and validates domain information from email addresses
 */

class DomainExtractorService {
  /**
   * Extract full domain from email
   * @param {string} email - User email address
   * @returns {string} - Full domain (e.g., "abhi.havord.in")
   */
  extractFullDomain(email) {
    if (!email || typeof email !== 'string') {
      throw new Error('Invalid email: email must be a non-empty string');
    }

    const match = email.match(/@(.+)$/);
    if (!match) {
      throw new Error('Invalid email format: missing @ symbol or domain');
    }

    return match[1].toLowerCase().trim();
  }

  /**
   * Extract main domain name (without TLD)
   * @param {string} fullDomain - Full domain (e.g., "abhi.havord.in")
   * @returns {string} - Main domain (e.g., "havord")
   * 
   * Examples:
   * - "havord.in" -> "havord"
   * - "abhi.havord.in" -> "havord"
   * - "mit.edu" -> "mit"
   * - "cs.stanford.edu" -> "stanford"
   * - "mail.google.com" -> "google"
   */
  extractMainDomain(fullDomain) {
    if (!fullDomain || typeof fullDomain !== 'string') {
      throw new Error('Invalid domain: domain must be a non-empty string');
    }

    const parts = fullDomain.split('.');
    
    // Handle different cases:
    // "havord.in" -> ["havord", "in"] -> "havord"
    // "abhi.havord.in" -> ["abhi", "havord", "in"] -> "havord"
    // "mit.edu" -> ["mit", "edu"] -> "mit"
    // "cs.stanford.edu" -> ["cs", "stanford", "edu"] -> "stanford"
    
    if (parts.length >= 2) {
      // Take second-to-last part (before TLD)
      return parts[parts.length - 2];
    }
    
    // Fallback for single part domains (shouldn't happen with valid emails)
    return parts[0];
  }

  /**
   * Extract both full and main domain from email
   * @param {string} email - User email address
   * @returns {Object} - { fullDomain, mainDomain }
   * 
   * Example:
   * extractDomains("user@abhi.havord.in")
   * Returns: { fullDomain: "abhi.havord.in", mainDomain: "havord" }
   */
  extractDomains(email) {
    const fullDomain = this.extractFullDomain(email);
    const mainDomain = this.extractMainDomain(fullDomain);
    
    return { fullDomain, mainDomain };
  }

  /**
   * Validate domain format
   * @param {string} domain - Domain to validate
   * @returns {boolean}
   */
  isValidDomain(domain) {
    if (!domain || typeof domain !== 'string') {
      return false;
    }

    // Basic domain validation regex
    // Allows: letters, numbers, hyphens, dots
    // Must have at least one dot and valid TLD
    const domainRegex = /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}$/i;
    return domainRegex.test(domain);
  }

  /**
   * Validate email format
   * @param {string} email - Email to validate
   * @returns {boolean}
   */
  isValidEmail(email) {
    if (!email || typeof email !== 'string') {
      return false;
    }

    // Basic email validation regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

module.exports = DomainExtractorService;
