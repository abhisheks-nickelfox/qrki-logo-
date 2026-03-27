# College Logos API - Frontend Developer Guide

Complete documentation for integrating college logo APIs into your frontend application.

---

## Table of Contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [API Endpoints](#api-endpoints)
   - [Webhook: User Signup](#1-webhook-user-signup)
   - [Get All College Logos](#2-get-all-college-logos)
   - [Get Logo by Domain](#3-get-logo-by-domain)
4. [Frontend Integration Examples](#frontend-integration-examples)
5. [Error Handling](#error-handling)
6. [Testing](#testing)

---

## Overview

This API provides two main functionalities:

1. **Webhook API**: Handle user signups and automatically create college records with logo scraping
2. **Public Logos API**: Retrieve approved college logos for display in your application

**Base URL**: `http://localhost:3000` (development)

**Important**: Only approved and verified logos are returned by the public API. Logos with status `pending`, `not_found`, `found`, or `rejected` are excluded.

---

## Authentication

### Webhook API (Protected)

Requires API key authentication via header.

**Header**: `X-API-Key: your-secret-api-key-here`

### Public Logos API (Open)

No authentication required.

---

## API Endpoints

### 1. Webhook: User Signup

**Endpoint**: `POST /api/webhook/signup`

**Description**: Creates a new user and automatically handles college creation and logo scraping.

**Authentication**: Required (API Key)

#### Request

**Headers**:
```
Content-Type: application/json
X-API-Key: your-secret-api-key-here
```

**Body**:
```json
{
  "email": "student@mit.edu",
  "name": "John Doe",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Fields**:
- `email` (required): User's email address
- `name` (required): User's full name
- `timestamp` (optional): ISO 8601 timestamp

#### Response

**Success (200 OK)**:
```json
{
  "success": true,
  "user": {
    "id": 1,
    "email": "student@mit.edu",
    "name": "John Doe",
    "collegeId": 5
  },
  "college": {
    "id": 5,
    "name": "MIT",
    "domain": "mit",
    "fullDomain": "mit.edu",
    "logoStatus": "verified",
    "logoUrl": "https://logo.clearbit.com/mit.edu"
  }
}
```

**Note**: `logoUrl` is only included if approved by admin.

#### Error Responses

| Status | Error | Description |
|--------|-------|-------------|
| 401 | API key is required | Missing X-API-Key header |
| 403 | Invalid API key | Wrong API key |
| 400 | Email and name are required | Missing required fields |
| 400 | Invalid email format | Invalid email |
| 500 | Internal server error | Server error |

---

### 2. Get All College Logos

**Endpoint**: `GET /api/colleges/logos/all`

**Description**: Returns all approved college logos with their domains.

**Authentication**: None required

#### Request

```
GET /api/colleges/logos/all
```

#### Response

**Success (200 OK)**:
```json
{
  "success": true,
  "count": 150,
  "colleges": [
    {
      "domain": "harvard",
      "logoUrl": "https://logo.clearbit.com/harvard.edu",
      "status": "verified"
    },
    {
      "domain": "mit",
      "logoUrl": "https://logo.clearbit.com/mit.edu",
      "status": "manual"
    }
  ]
}
```

**Filtering Rules**:
- Only returns logos with `logoApproved === true`
- Only returns logos with status `verified` or `manual`
- Excludes: `pending`, `not_found`, `found`, `rejected`
- Only returns valid HTTP/HTTPS URLs
- Excludes null, empty, or blank logos

---

### 3. Get Logo by Domain

**Endpoint**: `GET /api/colleges/logo/:domain`

**Description**: Get a specific college logo by domain.

**Authentication**: None required

#### Request

```
GET /api/colleges/logo/mit
```

#### Response

**Success (200 OK)**:
```json
{
  "success": true,
  "college": {
    "id": 5,
    "name": "MIT",
    "domain": "mit",
    "fullDomain": "mit.edu",
    "logoUrl": "https://logo.clearbit.com/mit.edu",
    "logoStatus": "verified",
    "logoSource": "clearbit",
    "logoApproved": true
  }
}
```

**Not Found (404)**:
```json
{
  "success": false,
  "error": "College not found"
}
```

---

## Frontend Integration Examples

### JavaScript (Fetch API)

#### Webhook Signup

```javascript
async function signupUser(email, name) {
  try {
    const response = await fetch('http://localhost:3000/api/webhook/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': 'your-secret-api-key-here'
      },
      body: JSON.stringify({
        email,
        name,
        timestamp: new Date().toISOString()
      })
    });

    const data = await response.json();

    if (data.success) {
      console.log('User created:', data.user);
      console.log('College:', data.college);
      
      if (data.college.logoUrl) {
        // Display logo
        return data.college.logoUrl;
      } else {
        // Show placeholder
        console.log('Logo pending approval');
        return null;
      }
    } else {
      throw new Error(data.error);
    }
  } catch (error) {
    console.error('Signup failed:', error);
    throw error;
  }
}
```

#### Get All Logos

```javascript
async function getAllCollegeLogos() {
  try {
    const response = await fetch('http://localhost:3000/api/colleges/logos/all');
    const data = await response.json();

    if (data.success) {
      console.log(`Found ${data.count} college logos`);
      return data.colleges;
    } else {
      throw new Error(data.error);
    }
  } catch (error) {
    console.error('Failed to fetch logos:', error);
    throw error;
  }
}
```

### React Example

```jsx
import React, { useState, useEffect } from 'react';

function CollegeLogos() {
  const [logos, setLogos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchLogos() {
      try {
        const response = await fetch('http://localhost:3000/api/colleges/logos/all');
        const data = await response.json();
        
        if (data.success) {
          setLogos(data.colleges);
        } else {
          setError(data.error);
        }
      } catch (err) {
        setError('Failed to load logos');
      } finally {
        setLoading(false);
      }
    }

    fetchLogos();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="college-logos">
      <h2>College Logos ({logos.length})</h2>
      <div className="logo-grid">
        {logos.map((college) => (
          <div key={college.domain} className="logo-item">
            <img 
              src={college.logoUrl} 
              alt={college.domain}
              onError={(e) => {
                e.target.src = '/placeholder-logo.png';
              }}
            />
            <p>{college.domain}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CollegeLogos;
```

### React Signup Form

```jsx
import React, { useState } from 'react';

function SignupForm() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [college, setCollege] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:3000/api/webhook/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.REACT_APP_WEBHOOK_API_KEY
        },
        body: JSON.stringify({
          email,
          name,
          timestamp: new Date().toISOString()
        })
      });

      const data = await response.json();

      if (data.success) {
        setCollege(data.college);
        // Handle success
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        required
      />
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name"
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Signing up...' : 'Sign Up'}
      </button>
      
      {error && <div className="error">{error}</div>}
      
      {college && (
        <div className="college-info">
          <h3>{college.name}</h3>
          {college.logoUrl ? (
            <img src={college.logoUrl} alt={college.name} />
          ) : (
            <p>Logo pending approval</p>
          )}
        </div>
      )}
    </form>
  );
}

export default SignupForm;
```

### Vue.js Example

```vue
<template>
  <div class="college-logos">
    <h2>College Logos ({{ logos.length }})</h2>
    <div v-if="loading">Loading...</div>
    <div v-else-if="error">Error: {{ error }}</div>
    <div v-else class="logo-grid">
      <div v-for="college in logos" :key="college.domain" class="logo-item">
        <img 
          :src="college.logoUrl" 
          :alt="college.domain"
          @error="handleImageError"
        />
        <p>{{ college.domain }}</p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      logos: [],
      loading: true,
      error: null
    };
  },
  async mounted() {
    try {
      const response = await fetch('http://localhost:3000/api/colleges/logos/all');
      const data = await response.json();
      
      if (data.success) {
        this.logos = data.colleges;
      } else {
        this.error = data.error;
      }
    } catch (err) {
      this.error = 'Failed to load logos';
    } finally {
      this.loading = false;
    }
  },
  methods: {
    handleImageError(e) {
      e.target.src = '/placeholder-logo.png';
    }
  }
};
</script>
```

### Axios Example

```javascript
import axios from 'axios';

// Get all logos
async function getAllLogos() {
  try {
    const response = await axios.get('http://localhost:3000/api/colleges/logos/all');
    return response.data.colleges;
  } catch (error) {
    console.error('Error:', error.response?.data?.error || error.message);
    throw error;
  }
}

// Webhook signup
async function signupUser(email, name) {
  try {
    const response = await axios.post(
      'http://localhost:3000/api/webhook/signup',
      {
        email,
        name,
        timestamp: new Date().toISOString()
      },
      {
        headers: {
          'X-API-Key': process.env.WEBHOOK_API_KEY
        }
      }
    );
    
    return response.data;
  } catch (error) {
    console.error('Error:', error.response?.data?.error || error.message);
    throw error;
  }
}
```

---

## Error Handling

### Best Practices

```javascript
async function fetchWithErrorHandling(url, options = {}) {
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    
    if (!data.success) {
      throw new Error(data.error || 'Request failed');
    }
    
    return data;
  } catch (error) {
    // Log error
    console.error('API Error:', error);
    
    // User-friendly messages
    const errorMessages = {
      'Email and name are required': 'Please fill in all fields',
      'Invalid email format': 'Please enter a valid email address',
      'Invalid API key': 'Authentication failed',
      'College not found': 'College not found in our database'
    };
    
    const userMessage = errorMessages[error.message] || 'Something went wrong';
    
    // Show to user
    alert(userMessage);
    
    throw error;
  }
}
```

### Handle Image Loading Errors

```javascript
function handleImageError(event) {
  event.target.src = '/placeholder-logo.png';
  event.target.alt = 'Logo not available';
}

// In React
<img 
  src={logoUrl} 
  alt={collegeName}
  onError={handleImageError}
/>

// In Vue
<img 
  :src="logoUrl" 
  :alt="collegeName"
  @error="handleImageError"
/>
```

---

## Testing

### Test Scripts

Two test scripts are provided:

1. **test-webhook.js**: Test webhook signup endpoint
2. **test-get-all-logos.js**: Test get all logos endpoint

Run them with:
```bash
node test-webhook.js
node test-get-all-logos.js
```

### Manual Testing with cURL

#### Test Webhook

```bash
# Success case
curl -X POST http://localhost:3000/api/webhook/signup \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-secret-api-key-here" \
  -d '{
    "email": "student@mit.edu",
    "name": "John Doe"
  }'

# Missing API key (should fail)
curl -X POST http://localhost:3000/api/webhook/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@mit.edu",
    "name": "John Doe"
  }'

# Invalid email (should fail)
curl -X POST http://localhost:3000/api/webhook/signup \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-secret-api-key-here" \
  -d '{
    "email": "invalid-email",
    "name": "John Doe"
  }'
```

#### Test Get All Logos

```bash
# Get all logos
curl http://localhost:3000/api/colleges/logos/all

# Get specific logo
curl http://localhost:3000/api/colleges/logo/mit
```

### Postman Collection

Import these requests into Postman:

**Webhook Signup**:
- Method: POST
- URL: `http://localhost:3000/api/webhook/signup`
- Headers:
  - `Content-Type: application/json`
  - `X-API-Key: your-secret-api-key-here`
- Body (raw JSON):
```json
{
  "email": "student@mit.edu",
  "name": "John Doe",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Get All Logos**:
- Method: GET
- URL: `http://localhost:3000/api/colleges/logos/all`

**Get Logo by Domain**:
- Method: GET
- URL: `http://localhost:3000/api/colleges/logo/mit`

---

## Environment Variables

### Frontend (.env)

```bash
# React
REACT_APP_API_BASE_URL=http://localhost:3000
REACT_APP_WEBHOOK_API_KEY=your-secret-api-key-here

# Vue.js
VUE_APP_API_BASE_URL=http://localhost:3000
VUE_APP_WEBHOOK_API_KEY=your-secret-api-key-here

# Next.js
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
NEXT_PUBLIC_WEBHOOK_API_KEY=your-secret-api-key-here
```

**⚠️ Security**: Never commit API keys to version control!

---

## Logo Status Values

| Status | Description | Included in API? |
|--------|-------------|------------------|
| `verified` | Scraped and approved | ✅ Yes |
| `manual` | Manually uploaded and approved | ✅ Yes |
| `pending` | Scraping not started | ❌ No |
| `found` | Found but not approved | ❌ No |
| `not_found` | No logo found | ❌ No |
| `rejected` | Rejected by admin | ❌ No |

---

## Production Checklist

- [ ] Replace API key with secure random key
- [ ] Use HTTPS for all requests
- [ ] Store API key in environment variables
- [ ] Add `.env` to `.gitignore`
- [ ] Test error handling
- [ ] Implement retry logic
- [ ] Add loading states
- [ ] Add image error handling
- [ ] Test CORS configuration
- [ ] Monitor API usage

---

## Support

For issues:

1. Check this documentation
2. Run test scripts (`test-webhook.js`, `test-get-all-logos.js`)
3. Test with cURL to isolate issues
4. Contact backend team with:
   - Request details
   - Response received
   - Error messages
   - Console logs

---

**Last Updated**: March 20, 2026  
**API Version**: 1.0.0  
**Base URL**: `http://localhost:3000` (development)
