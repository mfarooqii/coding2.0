'use strict';
/**
 * Express Chapter 10 — OIDC Fundamentals
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
      id: 'express-ch10',
      title: 'OIDC Fundamentals',
      description: 'OpenID Connect (OIDC) is how modern apps handle login via Google, GitHub, Okta, etc. It\'s built on OAuth 2.0 but adds identity. Understanding OIDC unlocks SSO, enterprise auth, and multi-tenant apps. This chapter demystifies the flows, tokens, and the discovery protocol that ties it all together.',
      order: 10,
      exercises: [
        {
          id: 'ex-10-1', order: 1,
          title: 'PKCE Code Generation',
          description: 'PKCE (Proof Key for Code Exchange, pronounced "pixy") prevents authorization code interception attacks in public clients (SPAs, mobile apps). The concept: generate a random secret (verifier), transform it (challenge), send the challenge when starting login, prove the secret when exchanging the code. This exercise builds both halves.',
          instructions: `Implement the PKCE helpers:

**\`generateVerifier()\`** — returns a 43-character random alphanumeric string (URL-safe characters: A-Z, a-z, 0-9, -, _, ~)

**\`generateChallenge(verifier)\`** — for our simplified implementation without crypto.subtle, use this formula:
- Reverse the verifier string
- Base64-encode it using \`btoa()\`
- Replace \`+\` with \`-\`, \`/\` with \`_\`, remove \`=\` padding
- Return the result

This is a simplified version of the real SHA-256 based PKCE — the real one uses \`crypto.subtle.digest('SHA-256', ...)\`. Our version tests the same structural concepts.

**\`createPKCEPair()\`** — returns \`{ verifier, challenge }\`

Verify the implementation:
- \`verifier.length\` should be exactly 43
- \`challenge\` should be a non-empty string with no \`+\`, \`/\`, or \`=\` characters`,
          initialCode: `// PKCE Code Generation (simplified — uses btoa instead of SHA-256)
// Real PKCE uses crypto.subtle.digest('SHA-256', verifier) but concepts are the same

const PKCE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_~';

function generateVerifier() {
  // return a 43-char string using PKCE_CHARS
}

function generateChallenge(verifier) {
  // simplified: reverse, btoa, make URL-safe
}

function createPKCEPair() {
  // return { verifier, challenge }
}`,
          hints: [
            'generateVerifier: Array.from({length:43}, () => PKCE_CHARS[Math.floor(Math.random()*PKCE_CHARS.length)]).join(\'\')',
            'generateChallenge: btoa(verifier.split(\'\').reverse().join(\'\'))',
            'Make URL-safe: .replace(/\\+/g,\'-\').replace(/\\//g,\'_\').replace(/=/g,\'\')',
            'createPKCEPair: const verifier = generateVerifier(); return { verifier, challenge: generateChallenge(verifier) }'
          ],
          solution: `const PKCE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_~';

function generateVerifier() {
  return Array.from({ length: 43 }, () => PKCE_CHARS[Math.floor(Math.random() * PKCE_CHARS.length)]).join('');
}

function generateChallenge(verifier) {
  return btoa(verifier.split('').reverse().join('')).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=/g, '');
}

function createPKCEPair() {
  const verifier = generateVerifier();
  return { verifier, challenge: generateChallenge(verifier) };
}`,
          testMode: 'sync',
          tests: [
            { description: 'generateVerifier returns 43-char string', code: `const v=generateVerifier(); if(v.length!==43) throw new Error('expected 43 chars, got: '+v.length);` },
            { description: 'generateVerifier uses only valid PKCE chars', code: `const v=generateVerifier(); if(/[^A-Za-z0-9\\-_~]/.test(v)) throw new Error('invalid chars in verifier: '+v);` },
            { description: 'generateChallenge returns non-empty string', code: `const c=generateChallenge('test-verifier-abc'); if(!c||typeof c!=='string'||c.length===0) throw new Error('empty challenge');` },
            { description: 'generateChallenge has no +, /, or = chars', code: `const c=generateChallenge('testverifiertestverifiertestverifiertestverif'); if(/[+/=]/.test(c)) throw new Error('challenge not URL-safe: '+c);` },
            { description: 'createPKCEPair returns verifier and challenge', code: `const {verifier,challenge}=createPKCEPair(); if(!verifier||!challenge) throw new Error('missing fields: '+JSON.stringify({verifier,challenge}));` },
            { description: 'each createPKCEPair call produces unique verifier', code: `const a=createPKCEPair(); const b=createPKCEPair(); if(a.verifier===b.verifier) throw new Error('verifiers should be unique');` }
          ]
        },
        {
          id: 'ex-10-2', order: 2,
          title: 'JWT Claims Validation',
          description: 'When your app receives an OIDC ID token, you can\'t just trust the payload. You must verify the claims. Wrong issuer? Reject. Expired? Reject. Wrong audience? Reject. Nonce mismatch? Reject. This exercise builds the validation logic that\'s the heart of every OIDC client.',
          instructions: `Write a \`validateClaims(payload, options)\` function that validates an OIDC JWT payload:

**Rules to implement:**
1. \`iss\` (issuer) — must equal \`options.issuer\`. Error: \`'invalid issuer'\`
2. \`aud\` (audience) — payload.aud must equal or include \`options.clientId\`. Error: \`'invalid audience'\`
3. \`exp\` (expiry) — must be a Unix timestamp > \`options.now\` (default: Date.now()/1000). Error: \`'token expired'\`
4. \`nonce\` — if \`options.nonce\` is provided, payload.nonce must match. Error: \`'invalid nonce'\`

The function should:
- Throw an Error with the appropriate message on failure
- Return \`true\` on success
- Check in order: iss → aud → exp → nonce`,
          initialCode: `function validateClaims(payload, options = {}) {
  // Validate issuer
  
  // Validate audience (aud can be string or array)
  
  // Validate expiry (payload.exp > now)
  
  // Validate nonce (only if options.nonce provided)
  
  return true;
}`,
          hints: [
            'iss check: if(payload.iss !== options.issuer) throw new Error(\'invalid issuer\')',
            'aud check: const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud]; if(!aud.includes(options.clientId)) throw',
            'exp check: const now = options.now ?? Date.now()/1000; if(payload.exp <= now) throw',
            'nonce check: if(options.nonce && payload.nonce !== options.nonce) throw'
          ],
          solution: `function validateClaims(payload, options = {}) {
  if (payload.iss !== options.issuer) throw new Error('invalid issuer');
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(options.clientId)) throw new Error('invalid audience');
  const now = options.now ?? Date.now() / 1000;
  if (payload.exp <= now) throw new Error('token expired');
  if (options.nonce && payload.nonce !== options.nonce) throw new Error('invalid nonce');
  return true;
}`,
          testMode: 'sync',
          tests: [
            { description: 'valid claims return true', code: `const ok=validateClaims({iss:'https://auth.example.com',aud:'myapp',exp:9999999999,nonce:'abc'},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000,nonce:'abc'}); if(ok!==true) throw new Error('expected true');` },
            { description: 'wrong issuer throws "invalid issuer"', code: `try{validateClaims({iss:'https://evil.com',aud:'myapp',exp:9999999999},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000});}catch(e){if(e.message!=='invalid issuer') throw new Error('wrong message: '+e.message); return;} throw new Error('should have thrown');` },
            { description: 'wrong audience throws "invalid audience"', code: `try{validateClaims({iss:'https://auth.example.com',aud:'other',exp:9999999999},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000});}catch(e){if(e.message!=='invalid audience') throw new Error('wrong message: '+e.message); return;} throw new Error('should have thrown');` },
            { description: 'expired token throws "token expired"', code: `try{validateClaims({iss:'https://auth.example.com',aud:'myapp',exp:1000},{issuer:'https://auth.example.com',clientId:'myapp',now:9999999999});}catch(e){if(e.message!=='token expired') throw new Error('wrong message: '+e.message); return;} throw new Error('should have thrown');` },
            { description: 'array audience works when clientId included', code: `const ok=validateClaims({iss:'https://auth.example.com',aud:['myapp','other'],exp:9999999999},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000}); if(ok!==true) throw new Error('array aud should work');` },
            { description: 'wrong nonce throws "invalid nonce"', code: `try{validateClaims({iss:'https://auth.example.com',aud:'myapp',exp:9999999999,nonce:'wrong'},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000,nonce:'expected'});}catch(e){if(e.message!=='invalid nonce') throw new Error('wrong message: '+e.message); return;} throw new Error('should have thrown');` }
          ]
        },
        {
          id: 'ex-10-3', order: 3,
          title: 'OIDC Discovery Provider',
          description: 'Every OIDC provider publishes a discovery document at \`/.well-known/openid-configuration\`. It\'s just JSON telling clients: "here\'s my authorization endpoint, here\'s my token endpoint, here\'s my public keys URL, here\'s what I support." Building one from scratch is the best way to understand what all those fields actually mean.',
          instructions: `Build an Express app that acts as a mini OIDC discovery provider:

**Config:** Define a \`ISSUER = 'https://auth.myapp.com'\`

**\`GET /.well-known/openid-configuration\`** returns:
\`\`\`json
{
  "issuer": "https://auth.myapp.com",
  "authorization_endpoint": "https://auth.myapp.com/authorize",
  "token_endpoint": "https://auth.myapp.com/token",
  "userinfo_endpoint": "https://auth.myapp.com/userinfo",
  "jwks_uri": "https://auth.myapp.com/.well-known/jwks.json",
  "response_types_supported": ["code"],
  "subject_types_supported": ["public"],
  "id_token_signing_alg_values_supported": ["RS256"],
  "scopes_supported": ["openid", "profile", "email"],
  "claims_supported": ["sub", "iss", "aud", "exp", "iat", "email", "name"],
  "code_challenge_methods_supported": ["S256"]
}
\`\`\`

**\`GET /authorize\`** — returns \`{ message: 'Authorization endpoint', query: req.query }\`

**\`GET /token\`** — returns \`{ message: 'Token endpoint' }\`

The discovery document must be dynamically built from the ISSUER constant (all URLs derive from it).`,
          initialCode: `const express = require('express');
const app = express();

const ISSUER = 'https://auth.myapp.com';

app.get('/.well-known/openid-configuration', (req, res) => {
  // return the OIDC discovery document using ISSUER
});

app.get('/authorize', (req, res) => {
  // return { message: 'Authorization endpoint', query: req.query }
});

app.get('/token', (req, res) => {
  // return { message: 'Token endpoint' }
});

app.listen(3000);`,
          hints: [
            'Build all URLs from ISSUER: authorization_endpoint: ISSUER + \'/authorize\'',
            'response_types_supported and other array fields are static',
            'id_token_signing_alg_values_supported: ["RS256"] — RS256 is the standard for OIDC',
            'code_challenge_methods_supported: ["S256"] — this is what PKCE uses'
          ],
          solution: `const express = require('express');
const app = express();

const ISSUER = 'https://auth.myapp.com';

app.get('/.well-known/openid-configuration', (req, res) => {
  res.json({
    issuer: ISSUER,
    authorization_endpoint: ISSUER + '/authorize',
    token_endpoint: ISSUER + '/token',
    userinfo_endpoint: ISSUER + '/userinfo',
    jwks_uri: ISSUER + '/.well-known/jwks.json',
    response_types_supported: ['code'],
    subject_types_supported: ['public'],
    id_token_signing_alg_values_supported: ['RS256'],
    scopes_supported: ['openid', 'profile', 'email'],
    claims_supported: ['sub', 'iss', 'aud', 'exp', 'iat', 'email', 'name'],
    code_challenge_methods_supported: ['S256']
  });
});

app.get('/authorize', (req, res) => {
  res.json({ message: 'Authorization endpoint', query: req.query });
});

app.get('/token', (req, res) => {
  res.json({ message: 'Token endpoint' });
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /.well-known/openid-configuration returns 200', code: `const r=__request('GET','/.well-known/openid-configuration'); if(r.status!==200) throw new Error('status: '+r.status);` },
            { description: 'Discovery doc has correct issuer', code: `const r=__request('GET','/.well-known/openid-configuration'); if(r.body.issuer!=='https://auth.myapp.com') throw new Error('issuer: '+r.body.issuer);` },
            { description: 'Discovery doc has authorization_endpoint', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!r.body.authorization_endpoint||!r.body.authorization_endpoint.includes('/authorize')) throw new Error('auth endpoint: '+r.body.authorization_endpoint);` },
            { description: 'Discovery doc has token_endpoint', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!r.body.token_endpoint||!r.body.token_endpoint.includes('/token')) throw new Error('token endpoint: '+r.body.token_endpoint);` },
            { description: 'Discovery doc has jwks_uri', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!r.body.jwks_uri||!r.body.jwks_uri.includes('jwks')) throw new Error('jwks_uri: '+r.body.jwks_uri);` },
            { description: 'scopes_supported includes openid', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!Array.isArray(r.body.scopes_supported)||!r.body.scopes_supported.includes('openid')) throw new Error('scopes: '+JSON.stringify(r.body.scopes_supported));` },
            { description: 'code_challenge_methods_supported includes S256', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!Array.isArray(r.body.code_challenge_methods_supported)||!r.body.code_challenge_methods_supported.includes('S256')) throw new Error('pkce methods: '+JSON.stringify(r.body.code_challenge_methods_supported));` },
            { description: 'GET /authorize returns message', code: `const r=__request('GET','/authorize'); if(!r.body.message||!r.body.message.includes('Authorization')) throw new Error('body: '+JSON.stringify(r.body));` }
          ]
        }
      ]
};
