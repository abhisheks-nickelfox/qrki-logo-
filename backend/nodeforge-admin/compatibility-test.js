#!/usr/bin/env node

/**
 * NodeForge Admin Compatibility Test
 * Tests core functionality and compatibility for packaging
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api/nodeforge-admin';

async function runCompatibilityTests() {
  console.log('🔍 NodeForge Admin Compatibility Test');
  console.log('=====================================\n');

  const results = {
    passed: 0,
    failed: 0,
    tests: []
  };

  // Test 1: Schema Endpoint
  try {
    console.log('1. Testing Schema Endpoint...');
    const schemaResponse = await axios.get(`${BASE_URL}/schema`);
    
    if (schemaResponse.data && schemaResponse.data.success && schemaResponse.data.data) {
      const models = Object.keys(schemaResponse.data.data);
      console.log(`   ✅ Schema loaded successfully (${models.length} models)`);
      results.passed++;
      results.tests.push({ name: 'Schema Endpoint', status: 'PASS', details: `${models.length} models` });
    } else {
      throw new Error('Invalid schema response structure');
    }
  } catch (error) {
    console.log(`   ❌ Schema test failed: ${error.message}`);
    results.failed++;
    results.tests.push({ name: 'Schema Endpoint', status: 'FAIL', details: error.message });
  }

  // Test 2: Data Endpoint (Cities)
  try {
    console.log('2. Testing Data Endpoint (Cities)...');
    const dataResponse = await axios.get(`${BASE_URL}/cities`);
    
    if (dataResponse.data && dataResponse.data.success && Array.isArray(dataResponse.data.data)) {
      const cities = dataResponse.data.data;
      const firstCity = cities[0];
      
      // Check for timestamp fields
      const hasTimestamps = firstCity && (
        firstCity.created_at || firstCity.createdAt ||
        firstCity.updated_at || firstCity.updatedAt
      );
      
      console.log(`   ✅ Data loaded successfully (${cities.length} cities)`);
      console.log(`   ✅ Timestamps present: ${hasTimestamps ? 'Yes' : 'No'}`);
      
      if (firstCity) {
        console.log(`   📋 Sample fields: ${Object.keys(firstCity).join(', ')}`);
      }
      
      results.passed++;
      results.tests.push({ 
        name: 'Data Endpoint', 
        status: 'PASS', 
        details: `${cities.length} records, timestamps: ${hasTimestamps}` 
      });
    } else {
      throw new Error('Invalid data response structure');
    }
  } catch (error) {
    console.log(`   ❌ Data test failed: ${error.message}`);
    results.failed++;
    results.tests.push({ name: 'Data Endpoint', status: 'FAIL', details: error.message });
  }

  // Test 3: Field Naming Consistency
  try {
    console.log('3. Testing Field Naming Consistency...');
    const dataResponse = await axios.get(`${BASE_URL}/cities`);
    const schemaResponse = await axios.get(`${BASE_URL}/schema`);
    
    if (dataResponse.data.data[0] && schemaResponse.data.data.City) {
      const dataFields = Object.keys(dataResponse.data.data[0]);
      const schemaFields = Object.keys(schemaResponse.data.data.City.fields);
      
      // Check for duplicate timestamp fields
      const timestampFields = dataFields.filter(field => 
        field.includes('created') || field.includes('updated') || field.includes('deleted')
      );
      
      const hasDuplicates = timestampFields.length > 3; // Should only have created_at, updated_at, deleted_at
      
      console.log(`   📋 Data fields: ${dataFields.length}`);
      console.log(`   📋 Schema fields: ${schemaFields.length}`);
      console.log(`   📋 Timestamp fields: ${timestampFields.join(', ')}`);
      console.log(`   ${hasDuplicates ? '❌' : '✅'} Duplicate check: ${hasDuplicates ? 'Found duplicates' : 'No duplicates'}`);
      
      if (!hasDuplicates) {
        results.passed++;
        results.tests.push({ 
          name: 'Field Naming', 
          status: 'PASS', 
          details: `No duplicates, ${timestampFields.length} timestamp fields` 
        });
      } else {
        throw new Error(`Duplicate timestamp fields found: ${timestampFields.join(', ')}`);
      }
    }
  } catch (error) {
    console.log(`   ❌ Field naming test failed: ${error.message}`);
    results.failed++;
    results.tests.push({ name: 'Field Naming', status: 'FAIL', details: error.message });
  }

  // Summary
  console.log('\n📊 Test Summary');
  console.log('===============');
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`📈 Success Rate: ${Math.round((results.passed / (results.passed + results.failed)) * 100)}%`);

  console.log('\n📋 Detailed Results:');
  results.tests.forEach(test => {
    const icon = test.status === 'PASS' ? '✅' : '❌';
    console.log(`   ${icon} ${test.name}: ${test.details}`);
  });

  // Packaging Recommendation
  console.log('\n🎁 Packaging Recommendation');
  console.log('===========================');
  
  if (results.failed === 0) {
    console.log('🎉 NodeForge Admin is READY for packaging!');
    console.log('   All core functionality is working correctly.');
    console.log('   No compatibility issues detected.');
  } else if (results.failed <= 1) {
    console.log('⚠️  NodeForge Admin is MOSTLY ready for packaging.');
    console.log('   Minor issues detected that should be addressed.');
  } else {
    console.log('🚫 NodeForge Admin is NOT ready for packaging.');
    console.log('   Multiple issues need to be resolved first.');
  }

  return results;
}

// Run the tests
runCompatibilityTests().catch(console.error);