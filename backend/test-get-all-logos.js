/**
 * Test Get All Logos API
 * Tests the public college logos endpoint
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testGetAllLogos() {
  console.log('\n📋 Testing GET /api/colleges/logos/all...');
  
  try {
    const response = await axios.get(`${BASE_URL}/api/colleges/logos/all`);
    
    console.log('✅ Success!');
    console.log(`Total colleges: ${response.data.count}`);
    
    if (response.data.colleges.length > 0) {
      console.log('\nFirst 5 colleges:');
      response.data.colleges.slice(0, 5).forEach((college, index) => {
        console.log(`${index + 1}. ${college.domain}`);
        console.log(`   Logo: ${college.logoUrl}`);
        console.log(`   Status: ${college.status}`);
      });
      
      // Validate data
      console.log('\n🔍 Validating data...');
      
      let validCount = 0;
      let invalidCount = 0;
      
      response.data.colleges.forEach((college) => {
        const hasValidUrl = college.logoUrl && 
                           (college.logoUrl.startsWith('http://') || 
                            college.logoUrl.startsWith('https://'));
        const hasValidStatus = ['verified', 'manual'].includes(college.status);
        
        if (hasValidUrl && hasValidStatus) {
          validCount++;
        } else {
          invalidCount++;
          console.log(`⚠️  Invalid entry: ${college.domain}`);
          if (!hasValidUrl) console.log(`   - Invalid URL: ${college.logoUrl}`);
          if (!hasValidStatus) console.log(`   - Invalid status: ${college.status}`);
        }
      });
      
      console.log(`\n✅ Valid entries: ${validCount}`);
      if (invalidCount > 0) {
        console.log(`❌ Invalid entries: ${invalidCount}`);
      }
      
      // Check for excluded statuses
      const excludedStatuses = ['pending', 'not_found', 'found', 'rejected'];
      const hasExcluded = response.data.colleges.some(c => 
        excludedStatuses.includes(c.status)
      );
      
      if (hasExcluded) {
        console.log('❌ Found excluded statuses in response!');
      } else {
        console.log('✅ No excluded statuses found (correct)');
      }
      
      // Check for blank/null logos
      const hasBlankLogos = response.data.colleges.some(c => 
        !c.logoUrl || c.logoUrl.trim() === ''
      );
      
      if (hasBlankLogos) {
        console.log('❌ Found blank/null logos in response!');
      } else {
        console.log('✅ No blank/null logos found (correct)');
      }
    } else {
      console.log('ℹ️  No colleges found in database');
    }
    
    return response.data;
  } catch (error) {
    console.error('❌ Error:', error.response?.data?.error || error.message);
    throw error;
  }
}

async function testGetLogoByDomain(domain) {
  console.log(`\n🔍 Testing GET /api/colleges/logo/${domain}...`);
  
  try {
    const response = await axios.get(`${BASE_URL}/api/colleges/logo/${domain}`);
    
    console.log('✅ Success!');
    console.log('College:', response.data.college);
    
    if (response.data.college.logoUrl) {
      console.log('✅ Logo URL:', response.data.college.logoUrl);
    } else {
      console.log('ℹ️  No logo available');
    }
    
    return response.data;
  } catch (error) {
    if (error.response?.status === 404) {
      console.log('ℹ️  College not found (expected for non-existent domain)');
    } else {
      console.error('❌ Error:', error.response?.data?.error || error.message);
    }
  }
}

async function testNonExistentDomain() {
  console.log('\n🔍 Testing non-existent domain (should return 404)...');
  
  try {
    await axios.get(`${BASE_URL}/api/colleges/logo/nonexistent-college-xyz`);
    console.log('❌ Should have returned 404 but succeeded!');
  } catch (error) {
    if (error.response?.status === 404) {
      console.log('✅ Correctly returned 404: College not found');
    } else {
      console.log('❌ Unexpected error:', error.response?.data?.error || error.message);
    }
  }
}

async function testPerformance() {
  console.log('\n⚡ Testing API performance...');
  
  const startTime = Date.now();
  
  try {
    const response = await axios.get(`${BASE_URL}/api/colleges/logos/all`);
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log(`✅ Response time: ${duration}ms`);
    console.log(`✅ Colleges returned: ${response.data.count}`);
    
    if (duration < 1000) {
      console.log('✅ Performance: Excellent (< 1s)');
    } else if (duration < 3000) {
      console.log('⚠️  Performance: Good (1-3s)');
    } else {
      console.log('❌ Performance: Slow (> 3s)');
    }
  } catch (error) {
    console.error('❌ Performance test failed:', error.message);
  }
}

async function runAllTests() {
  console.log('='.repeat(60));
  console.log('🧪 GET ALL LOGOS API TEST SUITE');
  console.log('='.repeat(60));
  console.log(`Base URL: ${BASE_URL}`);
  
  try {
    // Test get all logos
    const allLogos = await testGetAllLogos();
    
    // Test get specific logo (if we have data)
    if (allLogos && allLogos.colleges.length > 0) {
      const firstDomain = allLogos.colleges[0].domain;
      await testGetLogoByDomain(firstDomain);
    }
    
    // Test non-existent domain
    await testNonExistentDomain();
    
    // Test performance
    await testPerformance();
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ ALL TESTS COMPLETED');
    console.log('='.repeat(60));
  } catch (error) {
    console.log('\n' + '='.repeat(60));
    console.log('❌ TESTS FAILED');
    console.log('='.repeat(60));
    console.error('Error:', error.message);
  }
}

// Run tests
runAllTests();
