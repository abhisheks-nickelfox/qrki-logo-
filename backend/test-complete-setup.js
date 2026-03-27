/**
 * Complete Setup Test
 * Tests all seeded data and functionality
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testAdminLogin(username, password, expectedRole) {
  try {
    const response = await axios.post(`${BASE_URL}/api/admin/auth/login`, {
      username,
      password
    });
    
    if (response.data.success && response.data.user.role === expectedRole) {
      log(`✅ ${username} login successful (${expectedRole})`, 'green');
      return response.data.token;
    } else {
      log(`❌ ${username} login failed - unexpected response`, 'red');
      return null;
    }
  } catch (error) {
    log(`❌ ${username} login failed: ${error.response?.data?.error || error.message}`, 'red');
    return null;
  }
}

async function testCollegeData(token) {
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/colleges?limit=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (response.data.success && response.data.meta.total === 20) {
      log(`✅ College data verified: ${response.data.meta.total} colleges`, 'green');
      
      // Count by status
      const colleges = response.data.data;
      const verified = colleges.filter(c => c.logoStatus === 'verified').length;
      const found = colleges.filter(c => c.logoStatus === 'found').length;
      const manual = colleges.filter(c => c.logoStatus === 'manual').length;
      const notFound = colleges.filter(c => c.logoStatus === 'not_found').length;
      const pending = colleges.filter(c => c.logoStatus === 'pending').length;
      
      log(`   - Verified: ${verified}`, 'cyan');
      log(`   - Found: ${found}`, 'cyan');
      log(`   - Manual: ${manual}`, 'cyan');
      log(`   - Not Found: ${notFound}`, 'cyan');
      log(`   - Pending: ${pending}`, 'cyan');
      
      return true;
    } else {
      log(`❌ College data verification failed`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ College data test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testUserData(token) {
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/users?limit=50`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (response.data.success && response.data.meta.total === 42) {
      log(`✅ User data verified: ${response.data.meta.total} users`, 'green');
      return true;
    } else {
      log(`❌ User data verification failed - expected 42 users, got ${response.data.meta?.total}`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ User data test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testPublicEndpoints() {
  try {
    // Test MIT (verified)
    const mit = await axios.get(`${BASE_URL}/api/colleges/by-domain/mit`);
    if (mit.data.success && mit.data.college.logoStatus === 'verified') {
      log(`✅ MIT college data correct (verified)`, 'green');
    } else {
      log(`❌ MIT college data incorrect`, 'red');
      return false;
    }
    
    // Test Princeton (found)
    const princeton = await axios.get(`${BASE_URL}/api/colleges/by-domain/princeton`);
    if (princeton.data.success && princeton.data.college.logoStatus === 'found') {
      log(`✅ Princeton college data correct (found)`, 'green');
    } else {
      log(`❌ Princeton college data incorrect`, 'red');
      return false;
    }
    
    // Test Duke (pending)
    const duke = await axios.get(`${BASE_URL}/api/colleges/by-domain/duke`);
    if (duke.data.success && duke.data.college.logoStatus === 'pending') {
      log(`✅ Duke college data correct (pending)`, 'green');
    } else {
      log(`❌ Duke college data incorrect`, 'red');
      return false;
    }
    
    return true;
  } catch (error) {
    log(`❌ Public endpoints test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testUserLogin() {
  try {
    const response = await axios.post(`${BASE_URL}/api/users/login`, {
      name: 'Alice Johnson',
      email: 'alice@mit.edu'
    });
    
    if (response.data.success && response.data.user.college.domain === 'mit') {
      log(`✅ User login successful (Alice Johnson @ MIT)`, 'green');
      return true;
    } else {
      log(`❌ User login failed`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ User login test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testHealthCheck() {
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/health`);
    if (response.data.status === 'ok' && response.data.models === 3) {
      log(`✅ Health check passed (${response.data.models} models)`, 'green');
      return true;
    } else {
      log(`❌ Health check failed`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ Health check failed: ${error.message}`, 'red');
    return false;
  }
}

async function runTests() {
  log('\n🧪 Starting Complete Setup Tests\n', 'blue');
  log('═══════════════════════════════════════\n', 'blue');
  
  let passed = 0;
  let failed = 0;
  
  // Test 1: Health Check
  log('Test 1: Health Check', 'yellow');
  if (await testHealthCheck()) passed++; else failed++;
  console.log();
  
  // Test 2: Admin Logins
  log('Test 2: Admin Authentication', 'yellow');
  const adminToken = await testAdminLogin('admin', 'admin123', 'SUPER_ADMIN');
  if (adminToken) passed++; else failed++;
  
  const editorToken = await testAdminLogin('editor', 'editor123', 'EDITOR');
  if (editorToken) passed++; else failed++;
  
  const viewerToken = await testAdminLogin('viewer', 'viewer123', 'VIEWER');
  if (viewerToken) passed++; else failed++;
  console.log();
  
  if (!adminToken) {
    log('❌ Cannot continue without admin token', 'red');
    process.exit(1);
  }
  
  // Test 3: College Data
  log('Test 3: College Data', 'yellow');
  if (await testCollegeData(adminToken)) passed++; else failed++;
  console.log();
  
  // Test 4: User Data
  log('Test 4: User Data', 'yellow');
  if (await testUserData(adminToken)) passed++; else failed++;
  console.log();
  
  // Test 5: Public Endpoints
  log('Test 5: Public Endpoints', 'yellow');
  if (await testPublicEndpoints()) passed++; else failed++;
  console.log();
  
  // Test 6: User Login
  log('Test 6: User Login', 'yellow');
  if (await testUserLogin()) passed++; else failed++;
  console.log();
  
  // Summary
  log('═══════════════════════════════════════\n', 'blue');
  log('📊 Test Summary:', 'blue');
  log(`   ✅ Passed: ${passed}`, 'green');
  log(`   ❌ Failed: ${failed}`, failed > 0 ? 'red' : 'green');
  log(`   📈 Success Rate: ${Math.round((passed / (passed + failed)) * 100)}%\n`, 'cyan');
  
  if (failed === 0) {
    log('🎉 All tests passed! Your setup is complete and working correctly.\n', 'green');
    log('Next steps:', 'cyan');
    log('  1. Access admin panel: http://localhost:3000/admin', 'cyan');
    log('  2. Login with: admin / admin123', 'cyan');
    log('  3. Explore the seeded data\n', 'cyan');
  } else {
    log('⚠️  Some tests failed. Please check the errors above.\n', 'yellow');
  }
  
  process.exit(failed > 0 ? 1 : 0);
}

// Run tests
runTests().catch(error => {
  log(`\n❌ Test suite failed: ${error.message}\n`, 'red');
  log('Make sure the server is running: npm start\n', 'yellow');
  process.exit(1);
});
