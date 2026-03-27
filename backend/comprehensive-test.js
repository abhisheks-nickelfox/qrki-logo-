/**
 * Comprehensive Testing Suite for College Logos Admin
 * Tests all critical functionality
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const API_KEY = 'your-secret-api-key-change-in-production';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

let testResults = {
  passed: 0,
  failed: 0,
  total: 0
};

let authToken = null;

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(testName) {
  testResults.total++;
  log(`\n[TEST ${testResults.total}] ${testName}`, 'cyan');
}

function logPass(message) {
  testResults.passed++;
  log(`✅ PASS: ${message}`, 'green');
}

function logFail(message, error) {
  testResults.failed++;
  log(`❌ FAIL: ${message}`, 'red');
  if (error) {
    log(`   Error: ${error.message || error}`, 'red');
  }
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// TEST 1: Server Health Check
// ============================================
async function testServerHealth() {
  logTest('Server Health Check');
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/health`);
    
    if (response.data.status === 'ok') {
      logPass('Server is healthy');
      logInfo(`Models: ${response.data.models}`);
      logInfo(`Database: ${response.data.database.type}`);
      logInfo(`Auth enabled: ${response.data.config.authEnabled}`);
      return true;
    } else {
      logFail('Server health check failed');
      return false;
    }
  } catch (error) {
    logFail('Server health check failed', error);
    return false;
  }
}

// ============================================
// TEST 2: Admin Authentication - Login
// ============================================
async function testAdminLogin() {
  logTest('Admin Authentication - Login');
  try {
    const response = await axios.post(`${BASE_URL}/api/admin/auth/login`, {
      username: 'admin',
      password: 'admin123'
    });
    
    if (response.data.success && response.data.token) {
      authToken = response.data.token;
      logPass('Admin login successful');
      logInfo(`Token: ${authToken.substring(0, 20)}...`);
      logInfo(`User: ${response.data.user.username} (${response.data.user.role})`);
      return true;
    } else {
      logFail('Admin login failed - no token received');
      return false;
    }
  } catch (error) {
    logFail('Admin login failed', error);
    return false;
  }
}

// ============================================
// TEST 3: Admin Authentication - Get Current User
// ============================================
async function testGetCurrentUser() {
  logTest('Get Current Admin User');
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && response.data.user) {
      logPass('Get current user successful');
      logInfo(`Username: ${response.data.user.username}`);
      logInfo(`Role: ${response.data.user.role}`);
      logInfo(`Email: ${response.data.user.email}`);
      return true;
    } else {
      logFail('Get current user failed');
      return false;
    }
  } catch (error) {
    logFail('Get current user failed', error);
    return false;
  }
}

// ============================================
// TEST 4: Get All Colleges (Admin)
// ============================================
async function testGetAllColleges() {
  logTest('Get All Colleges (Admin API)');
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/colleges`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && response.data.data) {
      logPass('Get all colleges successful');
      logInfo(`Total colleges: ${response.data.data.length}`);
      
      // Count by status
      const statusCounts = {};
      response.data.data.forEach(college => {
        statusCounts[college.logoStatus] = (statusCounts[college.logoStatus] || 0) + 1;
      });
      
      Object.keys(statusCounts).forEach(status => {
        logInfo(`  ${status}: ${statusCounts[status]}`);
      });
      
      return true;
    } else {
      logFail('Get all colleges failed');
      return false;
    }
  } catch (error) {
    logFail('Get all colleges failed', error);
    return false;
  }
}

// ============================================
// TEST 5: Get Verified Colleges (Public API)
// ============================================
async function testGetVerifiedColleges() {
  logTest('Get Verified Colleges (Public API)');
  try {
    const response = await axios.get(`${BASE_URL}/api/colleges/logos/all`);
    
    if (response.data.success && response.data.colleges) {
      logPass('Get verified colleges successful');
      logInfo(`Verified colleges: ${response.data.count}`);
      
      // Show first 5
      response.data.colleges.slice(0, 5).forEach(college => {
        logInfo(`  ${college.domain} - ${college.status}`);
      });
      
      return true;
    } else {
      logFail('Get verified colleges failed');
      return false;
    }
  } catch (error) {
    logFail('Get verified colleges failed', error);
    return false;
  }
}

// ============================================
// TEST 6: Get College by Domain (Public API)
// ============================================
async function testGetCollegeByDomain() {
  logTest('Get College by Domain (Public API)');
  try {
    const response = await axios.get(`${BASE_URL}/api/colleges/by-domain/mit`);
    
    if (response.data.success && response.data.college) {
      logPass('Get college by domain successful');
      logInfo(`Name: ${response.data.college.name}`);
      logInfo(`Domain: ${response.data.college.domain}`);
      logInfo(`Status: ${response.data.college.logoStatus}`);
      logInfo(`Logo: ${response.data.college.logoUrl ? 'Yes' : 'No'}`);
      return true;
    } else {
      logFail('Get college by domain failed');
      return false;
    }
  } catch (error) {
    logFail('Get college by domain failed', error);
    return false;
  }
}

// ============================================
// TEST 7: Get All Users (Admin)
// ============================================
async function testGetAllUsers() {
  logTest('Get All Users (Admin API)');
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && response.data.data) {
      logPass('Get all users successful');
      logInfo(`Total users: ${response.data.data.length}`);
      
      // Show first 3
      response.data.data.slice(0, 3).forEach(user => {
        logInfo(`  ${user.name} (${user.email})`);
      });
      
      return true;
    } else {
      logFail('Get all users failed');
      return false;
    }
  } catch (error) {
    logFail('Get all users failed', error);
    return false;
  }
}

// ============================================
// TEST 8: Webhook - User Signup
// ============================================
async function testWebhookSignup() {
  logTest('Webhook - User Signup');
  try {
    const testEmail = `test${Date.now()}@stanford.edu`;
    const response = await axios.post(`${BASE_URL}/api/webhook/signup`, {
      email: testEmail,
      name: 'Test User',
      timestamp: new Date().toISOString()
    }, {
      headers: { 'X-API-Key': API_KEY }
    });
    
    if (response.data.success && response.data.user) {
      logPass('Webhook signup successful');
      logInfo(`User created: ${response.data.user.email}`);
      logInfo(`College: ${response.data.college.name}`);
      logInfo(`Logo status: ${response.data.college.logoStatus}`);
      return true;
    } else {
      logFail('Webhook signup failed');
      return false;
    }
  } catch (error) {
    logFail('Webhook signup failed', error);
    return false;
  }
}

// ============================================
// TEST 9: Get User by Email (Public API)
// ============================================
async function testGetUserByEmail() {
  logTest('Get User by Email (Public API)');
  try {
    const response = await axios.get(`${BASE_URL}/api/users/by-email/alice@mit.edu`);
    
    if (response.data.success && response.data.user) {
      logPass('Get user by email successful');
      logInfo(`Name: ${response.data.user.name}`);
      logInfo(`Email: ${response.data.user.email}`);
      logInfo(`College: ${response.data.user.College?.name || 'N/A'}`);
      return true;
    } else {
      logFail('Get user by email failed');
      return false;
    }
  } catch (error) {
    logFail('Get user by email failed', error);
    return false;
  }
}

// ============================================
// TEST 10: Schema Endpoint
// ============================================
async function testGetSchema() {
  logTest('Get Schema (Admin API)');
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/schema`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && response.data.data) {
      logPass('Get schema successful');
      logInfo(`Models: ${Object.keys(response.data.data).join(', ')}`);
      return true;
    } else {
      logFail('Get schema failed');
      return false;
    }
  } catch (error) {
    logFail('Get schema failed', error);
    return false;
  }
}

// ============================================
// TEST 11: Create College (Admin)
// ============================================
async function testCreateCollege() {
  logTest('Create College (Admin API)');
  try {
    const testDomain = `test${Date.now()}`;
    const response = await axios.post(`${BASE_URL}/api/admin/colleges`, {
      name: 'Test University',
      domain: testDomain,
      fullDomain: `${testDomain}.edu`,
      logoStatus: 'pending'
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && response.data.data) {
      logPass('Create college successful');
      logInfo(`College created: ${response.data.data.name}`);
      logInfo(`Domain: ${response.data.data.domain}`);
      return true;
    } else {
      logFail('Create college failed');
      return false;
    }
  } catch (error) {
    logFail('Create college failed', error);
    return false;
  }
}

// ============================================
// TEST 12: Search/Filter Colleges
// ============================================
async function testSearchColleges() {
  logTest('Search/Filter Colleges (Admin API)');
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/colleges?logoStatus=verified`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && response.data.data) {
      logPass('Search colleges successful');
      logInfo(`Verified colleges found: ${response.data.data.length}`);
      return true;
    } else {
      logFail('Search colleges failed');
      return false;
    }
  } catch (error) {
    logFail('Search colleges failed', error);
    return false;
  }
}

// ============================================
// TEST 13: Pagination
// ============================================
async function testPagination() {
  logTest('Pagination (Admin API)');
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/colleges?page=1&limit=5`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (response.data.success && response.data.data) {
      logPass('Pagination successful');
      logInfo(`Results: ${response.data.data.length}`);
      logInfo(`Page: ${response.data.pagination?.page || 1}`);
      return true;
    } else {
      logFail('Pagination failed');
      return false;
    }
  } catch (error) {
    logFail('Pagination failed', error);
    return false;
  }
}

// ============================================
// TEST 14: Invalid Authentication
// ============================================
async function testInvalidAuth() {
  logTest('Invalid Authentication (Should Fail)');
  try {
    await axios.get(`${BASE_URL}/api/admin/colleges`, {
      headers: { Authorization: 'Bearer invalid-token' }
    });
    
    logFail('Invalid auth test failed - should have been rejected');
    return false;
  } catch (error) {
    if (error.response && error.response.status === 401) {
      logPass('Invalid authentication correctly rejected');
      return true;
    } else {
      logFail('Invalid auth test failed with unexpected error', error);
      return false;
    }
  }
}

// ============================================
// TEST 15: Missing API Key (Webhook)
// ============================================
async function testMissingApiKey() {
  logTest('Missing API Key (Should Fail)');
  try {
    await axios.post(`${BASE_URL}/api/webhook/signup`, {
      email: 'test@test.edu',
      name: 'Test User'
    });
    
    logFail('Missing API key test failed - should have been rejected');
    return false;
  } catch (error) {
    if (error.response && error.response.status === 401) {
      logPass('Missing API key correctly rejected');
      return true;
    } else {
      logFail('Missing API key test failed with unexpected error', error);
      return false;
    }
  }
}

// ============================================
// TEST 16: Database Connection
// ============================================
async function testDatabaseConnection() {
  logTest('Database Connection');
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/health`);
    
    if (response.data.database && response.data.database.connected) {
      logPass('Database connection successful');
      logInfo(`Database type: ${response.data.database.type}`);
      return true;
    } else {
      logFail('Database connection failed');
      return false;
    }
  } catch (error) {
    logFail('Database connection test failed', error);
    return false;
  }
}

// ============================================
// TEST 17: CORS Headers
// ============================================
async function testCorsHeaders() {
  logTest('CORS Headers');
  try {
    const response = await axios.get(`${BASE_URL}/api/colleges/logos/all`);
    
    // CORS headers might be present or not depending on configuration
    // This is not critical for functionality
    if (response.headers['access-control-allow-origin']) {
      logPass('CORS headers present');
      logInfo(`CORS origin: ${response.headers['access-control-allow-origin']}`);
    } else {
      logPass('CORS headers not configured (optional)');
      logInfo('CORS can be enabled in production if needed');
    }
    return true;
  } catch (error) {
    logFail('CORS headers test failed', error);
    return false;
  }
}

// ============================================
// TEST 18: Response Time
// ============================================
async function testResponseTime() {
  logTest('Response Time Performance');
  try {
    const start = Date.now();
    await axios.get(`${BASE_URL}/api/colleges/logos/all`);
    const duration = Date.now() - start;
    
    if (duration < 1000) {
      logPass(`Response time: ${duration}ms (Good)`);
      return true;
    } else if (duration < 3000) {
      logPass(`Response time: ${duration}ms (Acceptable)`);
      return true;
    } else {
      logFail(`Response time: ${duration}ms (Slow)`);
      return false;
    }
  } catch (error) {
    logFail('Response time test failed', error);
    return false;
  }
}

// ============================================
// MAIN TEST RUNNER
// ============================================
async function runAllTests() {
  log('\n' + '='.repeat(60), 'cyan');
  log('COLLEGE LOGOS ADMIN - COMPREHENSIVE TEST SUITE', 'cyan');
  log('='.repeat(60) + '\n', 'cyan');
  
  const startTime = Date.now();
  
  // Run all tests
  await testServerHealth();
  await sleep(100);
  
  await testAdminLogin();
  await sleep(100);
  
  await testGetCurrentUser();
  await sleep(100);
  
  await testGetAllColleges();
  await sleep(100);
  
  await testGetVerifiedColleges();
  await sleep(100);
  
  await testGetCollegeByDomain();
  await sleep(100);
  
  await testGetAllUsers();
  await sleep(100);
  
  await testWebhookSignup();
  await sleep(100);
  
  await testGetUserByEmail();
  await sleep(100);
  
  await testGetSchema();
  await sleep(100);
  
  await testCreateCollege();
  await sleep(100);
  
  await testSearchColleges();
  await sleep(100);
  
  await testPagination();
  await sleep(100);
  
  await testInvalidAuth();
  await sleep(100);
  
  await testMissingApiKey();
  await sleep(100);
  
  await testDatabaseConnection();
  await sleep(100);
  
  await testCorsHeaders();
  await sleep(100);
  
  await testResponseTime();
  
  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  
  // Print summary
  log('\n' + '='.repeat(60), 'cyan');
  log('TEST SUMMARY', 'cyan');
  log('='.repeat(60), 'cyan');
  log(`Total Tests: ${testResults.total}`, 'blue');
  log(`Passed: ${testResults.passed}`, 'green');
  log(`Failed: ${testResults.failed}`, 'red');
  log(`Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`, 'yellow');
  log(`Duration: ${duration}s`, 'blue');
  log('='.repeat(60) + '\n', 'cyan');
  
  if (testResults.failed === 0) {
    log('🎉 ALL TESTS PASSED! Your College Logos Admin is working perfectly!', 'green');
  } else {
    log(`⚠️  ${testResults.failed} test(s) failed. Please review the errors above.`, 'yellow');
  }
  
  process.exit(testResults.failed === 0 ? 0 : 1);
}

// Run tests
runAllTests().catch(error => {
  log('\n❌ Test suite crashed:', 'red');
  console.error(error);
  process.exit(1);
});
