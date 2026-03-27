/**
 * Test Webhook API
 * Tests the user signup webhook endpoint
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const API_KEY = process.env.WEBHOOK_API_KEY || 'your-secret-api-key-change-in-production';

// Test data
const testUsers = [
  {
    email: 'student@mit.edu',
    name: 'John Doe'
  },
  {
    email: 'jane@harvard.edu',
    name: 'Jane Smith'
  },
  {
    email: 'test@stanford.edu',
    name: 'Test User'
  }
];

async function testWebhookSignup(email, name) {
  console.log(`\n📨 Testing webhook signup for: ${email}`);
  
  try {
    const response = await axios.post(
      `${BASE_URL}/api/webhook/signup`,
      {
        email,
        name,
        timestamp: new Date().toISOString()
      },
      {
        headers: {
          'X-API-Key': API_KEY
        }
      }
    );

    console.log('✅ Success!');
    console.log('User:', response.data.user);
    console.log('College:', response.data.college);
    
    if (response.data.college.logoUrl) {
      console.log('✅ Logo URL:', response.data.college.logoUrl);
    } else {
      console.log('⏳ Logo pending approval');
    }
    
    if (response.data.message) {
      console.log('ℹ️  Message:', response.data.message);
    }
    
    return response.data;
  } catch (error) {
    console.error('❌ Error:', error.response?.data?.error || error.message);
    throw error;
  }
}

async function testMissingApiKey() {
  console.log('\n🔒 Testing missing API key (should fail)...');
  
  try {
    await axios.post(
      `${BASE_URL}/api/webhook/signup`,
      {
        email: 'test@example.com',
        name: 'Test User'
      }
    );
    console.log('❌ Should have failed but succeeded!');
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Correctly rejected: Missing API key');
    } else {
      console.log('❌ Unexpected error:', error.response?.data?.error || error.message);
    }
  }
}

async function testInvalidApiKey() {
  console.log('\n🔒 Testing invalid API key (should fail)...');
  
  try {
    await axios.post(
      `${BASE_URL}/api/webhook/signup`,
      {
        email: 'test@example.com',
        name: 'Test User'
      },
      {
        headers: {
          'X-API-Key': 'wrong-api-key'
        }
      }
    );
    console.log('❌ Should have failed but succeeded!');
  } catch (error) {
    if (error.response?.status === 403) {
      console.log('✅ Correctly rejected: Invalid API key');
    } else {
      console.log('❌ Unexpected error:', error.response?.data?.error || error.message);
    }
  }
}

async function testInvalidEmail() {
  console.log('\n📧 Testing invalid email (should fail)...');
  
  try {
    await axios.post(
      `${BASE_URL}/api/webhook/signup`,
      {
        email: 'not-an-email',
        name: 'Test User'
      },
      {
        headers: {
          'X-API-Key': API_KEY
        }
      }
    );
    console.log('❌ Should have failed but succeeded!');
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ Correctly rejected: Invalid email format');
    } else {
      console.log('❌ Unexpected error:', error.response?.data?.error || error.message);
    }
  }
}

async function testMissingFields() {
  console.log('\n📝 Testing missing required fields (should fail)...');
  
  try {
    await axios.post(
      `${BASE_URL}/api/webhook/signup`,
      {
        email: 'test@example.com'
        // Missing name
      },
      {
        headers: {
          'X-API-Key': API_KEY
        }
      }
    );
    console.log('❌ Should have failed but succeeded!');
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ Correctly rejected: Missing required fields');
    } else {
      console.log('❌ Unexpected error:', error.response?.data?.error || error.message);
    }
  }
}

async function testHealthCheck() {
  console.log('\n🏥 Testing health check endpoint...');
  
  try {
    const response = await axios.get(`${BASE_URL}/api/webhook/health`);
    console.log('✅ Health check passed:', response.data);
  } catch (error) {
    console.error('❌ Health check failed:', error.message);
  }
}

async function runAllTests() {
  console.log('='.repeat(60));
  console.log('🧪 WEBHOOK API TEST SUITE');
  console.log('='.repeat(60));
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`API Key: ${API_KEY.substring(0, 10)}...`);
  
  try {
    // Test health check
    await testHealthCheck();
    
    // Test authentication
    await testMissingApiKey();
    await testInvalidApiKey();
    
    // Test validation
    await testInvalidEmail();
    await testMissingFields();
    
    // Test successful signups
    for (const user of testUsers) {
      await testWebhookSignup(user.email, user.name);
    }
    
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
