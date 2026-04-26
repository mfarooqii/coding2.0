'use strict';
/**
 * Express Chapter 15 — Security Patterns
 * --------------------------------------------
 * 6 exercises covering essential security patterns:
 * CORS, Helmet-style headers, rate limiting, input sanitization, CSP, secure cookies.
 *
 * Exercises:
 *  ex-15-1  CORS Configuration Middleware
 *  ex-15-2  Helmet-Style Security Headers
 *  ex-15-3  Rate Limiting Middleware
 *  ex-15-4  Input Sanitization Middleware
 *  ex-15-5  Content Security Policy Middleware
 *  ex-15-6  Secure Cookie Configuration
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports = {
  id: 'express-ch15',
  order: 15,
  title: 'Security Patterns',
  description: 'Secure your Express app against common threats: CORS misconfigurations, clickjacking, XSS, brute force attacks, and cookie theft. Learn essential patterns used in production.',

  exercises: [
    // ─── ex-15-1 ────────────────────────────────────────
    {
      id: 'ex-15-1', order: 1,
      title: 'CORS Configuration Middleware',
      description: 'Configure CORS by checking req.headers.origin against a whitelist.',
      instructions: `Build middleware that configures CORS:
1. Check req.headers.origin (if present)
2. Whitelist: ['https://example.com', 'https://trusted.com']
3. If origin in whitelist, set Access-Control-Allow-Origin header
4. If not in whitelist, return 403 with message "CORS origin not allowed"`,
      initialCode: `const express = require('express');
const app = express();

app.use((req, res, next) => {
  // TODO: Implement CORS middleware
  next();
});

app.get('/api/data', (req, res) => {
  res.json({ data: 'some data' });
});

app.listen(3000);`,
      hints: [
        'Use req.headers.origin to check the origin',
        'Compare against whitelist array',
        'Set CORS headers on res.headers object',
        'Return 403 with message for disallowed origins'
      ],
      solution: `const express = require('express');
const app = express();

app.use((req, res, next) => {
  const whitelist = ['https://example.com', 'https://trusted.com'];
  
  if (req.headers.origin && whitelist.includes(req.headers.origin)) {
    res.set('Access-Control-Allow-Origin', req.headers.origin);
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    next();
  } else if (req.headers.origin) {
    return res.status(403).json({ error: 'CORS origin not allowed' });
  } else {
    next();
  }
});

app.get('/api/data', (req, res) => {
  res.json({ data: 'some data' });
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'Allowlisted origin receives CORS headers', code: `const r=__request('GET','/api/data',{headers:{origin:'https://example.com'}}); if(r.headers['access-control-allow-origin']!=='https://example.com') throw new Error('CORS header missing, got: '+JSON.stringify(r.headers));` },
        { description: 'Non-allowlisted origin returns 403', code: `const r=__request('GET','/api/data',{headers:{origin:'https://evil.com'}}); if(r.status!==403) throw new Error('expected 403 for bad origin, got: '+r.status);` }
      ]
    },

    // ─── ex-15-2 ────────────────────────────────────────
    {
      id: 'ex-15-2', order: 2,
      title: 'Helmet-Style Security Headers',
      description: 'Set security headers to protect against common attacks.',
      instructions: `Build middleware that sets security headers:
1. Use res.set() to set each header
2. Set X-Frame-Options: DENY (prevent clickjacking)
3. Set X-XSS-Protection: 1; mode=block (XSS filter)
4. Set Content-Security-Policy: default-src 'self'
5. Set Strict-Transport-Security: max-age=31536000; includeSubDomains`,
      initialCode: `const express = require('express');
const app = express();

app.use((req, res, next) => {
  // TODO: Set security headers
  next();
});

app.get('/api/data', (req, res) => {
  res.json({ data: 'some data' });
});

app.listen(3000);`,
      hints: [
        'Set X-Frame-Options: DENY',
        'Set X-XSS-Protection: 1; mode=block',
        'Set Content-Security-Policy: default-src self',
        'Set Strict-Transport-Security: max-age=31536000',
        'Use res.set() for each header'
      ],
      solution: `const express = require('express');
const app = express();

app.use((req, res, next) => {
  res.set('X-Frame-Options', 'DENY');
  res.set('X-XSS-Protection', '1; mode=block');
  res.set('Content-Security-Policy', "default-src 'self'");
  res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.set('X-Download-Options', 'noopen');
  res.set('X-Content-Type-NOSNIFF', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('Permissions-Policy', 'geolocation=(), microphone=()');
  
  next();
});

app.get('/api/data', (req, res) => {
  res.json({ data: 'some data' });
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'Security headers set correctly', code: `const r=__request('GET','/api/data'); if(r.headers['x-frame-options']!=='DENY') throw new Error('X-Frame-Options wrong: '+r.headers['x-frame-options']); if(!r.headers['content-security-policy']) throw new Error('CSP header missing');` }
      ]
    },

    // ─── ex-15-3 ────────────────────────────────────────
    {
      id: 'ex-15-3', order: 3,
      title: 'Rate Limiting Middleware',
      description: 'Track request counts per IP to prevent brute force attacks.',
      instructions: `Build rate limiting middleware:
1. Track request counts per IP address
2. Store { count: number, resetAt: timestamp }
3. Allow max requests (e.g., 100 per hour)
4. If rate limit exceeded, return 429 with Retry-After header
5. Include rate limit headers in every response`,
      initialCode: `const express = require('express');
const app = express();

app.use((req, res, next) => {
  // TODO: Implement rate limiting
  next();
});

app.get('/api/data', (req, res) => {
  res.json({ data: 'some data' });
});

app.listen(3000);`,
      hints: [
        'Use an object to track { ip: { count, resetAt } }',
        'Check if count < max before allowing request',
        'If exceeded, return 429 with Retry-After header',
        'Use req.ip for client IP',
        'Add rate limit headers to every response'
      ],
      solution: `const express = require('express');
const app = express();

const rateLimitStore = {};

app.use((req, res, next) => {
  const ip = req.ip;
  const max = 100;
  const windowMs = 3600 * 1000;
  
  if (!rateLimitStore[ip]) {
    rateLimitStore[ip] = { count: 0, resetAt: Date.now() + windowMs };
  }
  
  const store = rateLimitStore[ip];
  const now = Date.now();
  
  if (now >= store.resetAt) {
    store.count = 0;
    store.resetAt = now + windowMs;
  }
  
  res.set('X-RateLimit-Limit', String(max));
  
  if (store.count >= max) {
    res.set('X-RateLimit-Remaining', '0');
    res.set('Retry-After', String(Math.ceil((store.resetAt - now) / 1000)));
    return res.status(429).json({ error: 'Too many requests' });
  }
  
  store.count++;
  res.set('X-RateLimit-Remaining', String(Math.max(0, max - store.count)));
  res.set('X-RateLimit-Reset', String(Math.ceil(store.resetAt / 1000)));
  
  next();
});

app.get('/api/data', (req, res) => {
  res.json({ data: 'some data' });
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'Rate limit headers present on responses', code: `const r=__request('GET','/api/data'); if(!r.headers['x-ratelimit-limit']||!r.headers['x-ratelimit-remaining']) throw new Error('rate limit headers missing: '+JSON.stringify(r.headers));` },
        { description: 'Rate limit exceeded returns 429', code: `const ip='10.0.0.1'; for(let i=0;i<101;i++) __request('GET','/api/data',{headers:{'x-forwarded-for':ip}}); const r=__request('GET','/api/data',{headers:{'x-forwarded-for':ip}}); if(r.status!==429) throw new Error('expected 429 after limit, got: '+r.status);` }
      ]
    },

    // ─── ex-15-4 ────────────────────────────────────────
    {
      id: 'ex-15-4', order: 4,
      title: 'Input Sanitization Middleware',
      description: 'Remove event handlers from user input to prevent XSS attacks.',
      instructions: `Build input sanitization middleware:
1. Parse incoming request body or query params as JSON or form data
2. Find and remove event handlers like <script>alert('xss')</script>
3. Specifically remove: onclick, onmouseover, onload, onerror, etc.
4. Return sanitized data
5. For nested objects, recursively sanitize`,
      initialCode: `const express = require('express');
const app = express();

app.use((req, res, next) => {
  // TODO: Implement input sanitization
  next();
});

app.get('/api/data', (req, res) => {
  res.json({ data: req.body || req.query });
});

app.listen(3000);`,
      hints: [
        'Use regex to find and remove event handlers',
        'Pattern: onclick=".*", onmouseover=".*", etc.',
        'Use string.replace() or string.replaceAll() with regex',
        'Handle nested objects by recursively calling sanitize'
      ],
      solution: `const express = require('express');
const app = express();

const sanitize = (obj) => {
  if (typeof obj === 'string') {
    return obj.replace(/\\s+on\\w+="[^"]*"/gi, '')
               .replace(/<script>.*?<\\/script>|<iframe.*?<\\/iframe>/gi, '');
  }
  if (typeof obj === 'object' && obj !== null) {
    const sanitized = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        sanitized[key] = sanitize(obj[key]);
      }
    }
    return sanitized;
  }
  if (Array.isArray(obj)) {
    return obj.map(sanitize);
  }
  return obj;
};

app.use((req, res, next) => {
  if (req.body) {
    req.body = sanitize(req.body);
  }
  if (req.query) {
    req.query = sanitize(req.query);
  }
  
  next();
});

app.post('/api/data', (req, res) => {
  res.json({ data: req.body || req.query });
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'XSS payloads sanitized', code: `const r=__request('POST','/api/data',{body:{name:'<script>alert("xss")</script>'}}); if(!r.body||!r.body.data||typeof r.body.data.name!=='string') throw new Error('unexpected response: '+JSON.stringify(r.body)); if(r.body.data.name.includes('<script>')) throw new Error('script tag not sanitized: '+r.body.data.name);` }
      ]
    },

    // ─── ex-15-5 ────────────────────────────────────────
    {
      id: 'ex-15-5', order: 5,
      title: 'Content Security Policy Middleware',
      description: 'Set Content-Security-Policy header to prevent XSS and other attacks.',
      instructions: `Build CSP middleware:
1. Build CSP policy string with common directives
2. Use res.setHeader() to set CSP header
3. Directives: default-src 'self', img-src 'self' data:, script-src 'self', etc.
4. Configure for production environment
5. Handle policy violations reporting`,
      initialCode: `const express = require('express');
const app = express();

app.use((req, res, next) => {
  // TODO: Implement CSP middleware
  next();
});

app.get('/api/data', (req, res) => {
  res.json({ data: 'some data' });
});

app.listen(3000);`,
      hints: [
        'Build CSP policy array with directive strings',
        'Join with "; " to create final header value',
        'Use res.setHeader() to set CSP header',
        'Include report-uri or report-to for violation reporting'
      ],
      solution: `const express = require('express');
const app = express();

const csp = [
  "default-src 'self'",
  "img-src 'self' data: https:",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https:",
  "font-src 'self' https:",
  "connect-src 'self' https: http:",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests"
].join('; ');

app.use((req, res, next) => {
  res.set('Content-Security-Policy', csp);
  
  next();
});

app.get('/api/data', (req, res) => {
  res.json({ data: 'some data' });
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'CSP header set correctly', code: `const r=__request('GET','/api/data'); if(!r.headers['content-security-policy']) throw new Error('CSP header missing: '+JSON.stringify(r.headers)); if(!r.headers['content-security-policy'].includes("default-src")) throw new Error('CSP missing default-src: '+r.headers['content-security-policy']);` }
      ]
    },

    // ─── ex-15-6 ────────────────────────────────────────
    {
      id: 'ex-15-6', order: 6,
      title: 'Secure Cookie Configuration',
      description: 'Configure secure cookies with httpOnly, secure, and sameSite flags to protect against CSRF and cookie theft.',
      instructions: `Configure secure cookies:
1. Document secure cookie options: httpOnly: true, secure: true, sameSite: 'Lax'
2. Set cookie path to '/' for all cookies
3. Set maxAge to 7 days (or 30 days for refresh tokens)
4. Return cookie configuration object
5. Document that subsequent cookie calls should use these defaults`,
      initialCode: `const express = require('express');
const app = express();

app.use((req, res, next) => {
  // TODO: Configure secure cookies
  next();
});

app.get('/api/data', (req, res) => {
  // In real app, would use res.cookie() for session/auth cookies
  res.json({ data: 'some data' });
});

app.listen(3000);`,
      hints: [
        'Use res.cookie() to set default cookie options',
        'Options: { httpOnly: true, secure: true, sameSite: Lax, path: /, maxAge: 7*24*60*60*1000 }',
        'Document that subsequent cookie calls should use these defaults'
      ],
      solution: `const express = require('express');
const app = express();

const secureCookieDefaults = {
  httpOnly: true,      // Prevent JS access
  secure: true,        // Only send over HTTPS
  sameSite: 'Lax',     // Mitigate CSRF
  path: '/',           // Apply to all paths
  maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days
};

app.use((req, res, next) => {
  // Document that subsequent res.cookie() calls should use secureCookieDefaults
  next();
});

app.get('/api/session', (req, res) => {
  // In production, you'd generate a session token and set it as a cookie
  // res.cookie('sessionId', 'abc123', secureCookieDefaults);
  
  res.json({ message: 'Session cookie configured' });
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'Secure cookie defaults object has correct properties', code: `if(typeof secureCookieDefaults==='undefined') throw new Error('secureCookieDefaults not defined'); if(!secureCookieDefaults.httpOnly||!secureCookieDefaults.secure||!secureCookieDefaults.sameSite||!secureCookieDefaults.path) throw new Error('missing cookie properties: '+JSON.stringify(secureCookieDefaults));` },
        { description: 'Session route returns 200', code: `const r=__request('GET','/api/session'); if(r.status!==200) throw new Error('expected 200, got: '+r.status);` }
      ]
    }
  ]
};
