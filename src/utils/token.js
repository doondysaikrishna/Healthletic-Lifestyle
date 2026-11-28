const crypto = require('node:crypto');

const DEFAULT_SECRET = process.env.JWT_SECRET || 'healthletic-secure-jwt-super-secret-key-2026';
const DEFAULT_EXPIRATION_SECONDS = parseInt(process.env.JWT_EXPIRES_IN_SECONDS, 10) || 86400; // 24 hours

/**
 * Base64 URL safe encoder
 * @param {string|Buffer} input
 * @returns {string}
 */
const base64UrlEncode = (input) => {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
};

/**
 * Base64 URL safe decoder
 * @param {string} str
 * @returns {string}
 */
const base64UrlDecode = (str) => {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  return Buffer.from(base64, 'base64').toString('utf8');
};

/**
 * Signs a standard RFC 7519 JSON Web Token (HS256)
 * @param {Object} payload - User claims to embed
 * @param {number} [expiresIn=DEFAULT_EXPIRATION_SECONDS] - Expiration time in seconds
 * @param {string} [secret=DEFAULT_SECRET] - Secret key
 * @returns {string} Signed JWT
 */
const signToken = (payload, expiresIn = DEFAULT_EXPIRATION_SECONDS, secret = DEFAULT_SECRET) => {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    ...payload,
    iat: now,
    exp: now + expiresIn
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(claims));
  const data = `${encodedHeader}.${encodedPayload}`;

  const signature = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64url');

  return `${data}.${signature}`;
};

/**
 * Verifies and decodes an RFC 7519 JSON Web Token (HS256)
 * @param {string} token - Signed JWT
 * @param {string} [secret=DEFAULT_SECRET] - Secret key
 * @returns {Object} Decoded payload
 */
const verifyToken = (token, secret = DEFAULT_SECRET) => {
  if (!token || typeof token !== 'string') {
    throw new Error('Token is missing or not a string');
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid token structure');
  }

  const [encodedHeader, encodedPayload, signature] = parts;
  const data = `${encodedHeader}.${encodedPayload}`;

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64url');

  const sigBuffer = Buffer.from(signature);
  const expBuffer = Buffer.from(expectedSignature);

  // Constant-time comparison to prevent timing attacks
  if (sigBuffer.length !== expBuffer.length || !crypto.timingSafeEqual(sigBuffer, expBuffer)) {
    throw new Error('Invalid token signature');
  }

  const payload = JSON.parse(base64UrlDecode(encodedPayload));
  const now = Math.floor(Date.now() / 1000);

  if (payload.exp && now > payload.exp) {
    throw new Error('Token has expired');
  }

  return payload;
};

module.exports = {
  signToken,
  verifyToken
};
