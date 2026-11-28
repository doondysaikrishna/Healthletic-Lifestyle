process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://localhost:27017/test_db';
process.env.JWT_SECRET = 'test-jwt-secret-key-12345';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const User = require('../src/models/User');

describe('User Login API Test Suite', () => {
  let mongoServer;
  const testUser = {
    fullName: 'Jane Doe',
    email: 'jane.doe@example.com',
    password: 'Password123!',
    phoneNumber: '+1-555-555-5555'
  };

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await User.deleteMany({});
    // Seed test user (password will be hashed via pre-save hook)
    const user = new User(testUser);
    await user.save();
  });

  describe('POST /api/v1/auth/login - Credential Verification & Success', () => {
    it('should successfully login with valid email and password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        })
        .expect('Content-Type', /json/)
        .expect(200);

      assert.equal(res.body.success, true);
      assert.equal(res.body.message, 'Login successful');
      assert.ok(res.body.data.user);
      assert.equal(res.body.data.user.email, testUser.email);
      assert.equal(res.body.data.user.fullName, testUser.fullName);

      // Verify password is not exposed in response
      assert.equal(res.body.data.user.password, undefined);

      // Verify token is provided and has JWT structure (header.payload.signature)
      assert.ok(res.body.data.token);
      const tokenParts = res.body.data.token.split('.');
      assert.equal(tokenParts.length, 3, 'Token must be a 3-part JWT string');
    });

    it('should allow login with case-insensitive email', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'JANE.DOE@EXAMPLE.COM',
          password: testUser.password
        })
        .expect(200);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.user.email, testUser.email);
    });

    it('should also work on the alternative route /api/auth/login', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        })
        .expect(200);

      assert.equal(res.body.success, true);
      assert.ok(res.body.data.token);
    });
  });

  describe('POST /api/v1/auth/login - Error Responses for Invalid Credentials', () => {
    it('should return 401 when password is incorrect', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: testUser.email,
          password: 'WrongPassword123!'
        })
        .expect(401);

      assert.equal(res.body.success, false);
      assert.equal(res.body.message, 'Invalid email or password');
    });

    it('should return 401 when email does not exist', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'Password123!'
        })
        .expect(401);

      assert.equal(res.body.success, false);
      assert.equal(res.body.message, 'Invalid email or password');
    });
  });

  describe('POST /api/v1/auth/login - Input Validation', () => {
    it('should return 400 when email or password is missing', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({})
        .expect(400);

      assert.equal(res.body.success, false);
      assert.equal(res.body.message, 'Validation failed');
      const fields = res.body.errors.map((e) => e.field);
      assert.ok(fields.includes('email'));
      assert.ok(fields.includes('password'));
    });

    it('should return 400 when email format is invalid', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'not-an-email',
          password: 'Password123!'
        })
        .expect(400);

      assert.equal(res.body.success, false);
      const emailErr = res.body.errors.find((e) => e.field === 'email');
      assert.ok(emailErr);
      assert.match(emailErr.message, /valid email/i);
    });
  });

  describe('Basic Secure Authentication & Protected Route Verification', () => {
    it('should grant access to protected route GET /api/v1/auth/me with valid token', async () => {
      // 1. Login to get token
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        })
        .expect(200);

      const token = loginRes.body.data.token;

      // 2. Access protected route with Bearer token
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      assert.equal(meRes.body.success, true);
      assert.equal(meRes.body.data.user.email, testUser.email);
      assert.equal(meRes.body.data.user.fullName, testUser.fullName);
      assert.equal(meRes.body.data.user.password, undefined);
    });

    it('should deny access to protected route when token is missing', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .expect(401);

      assert.equal(res.body.success, false);
      assert.match(res.body.message, /token required/i);
    });

    it('should deny access to protected route when token is tampered/invalid', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.token.signature')
        .expect(401);

      assert.equal(res.body.success, false);
      assert.match(res.body.message, /Authentication failed/i);
    });
  });
});
