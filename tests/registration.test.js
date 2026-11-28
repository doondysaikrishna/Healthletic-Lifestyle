process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://localhost:27017/test_db';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const bcrypt = require('bcryptjs');

const app = require('../src/app');
const User = require('../src/models/User');

describe('User Registration API Test Suite', () => {
  let mongoServer;

  before(async () => {
    // Spin up an in-memory MongoDB instance for fast, isolated tests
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
    // Clean up users collection before each test
    await User.deleteMany({});
  });

  describe('POST /api/v1/auth/register - Successful Registrations', () => {
    it('should successfully register a new user with valid details', async () => {
      const payload = {
        fullName: 'Alex Johnson',
        email: 'alex.johnson@example.com',
        password: 'SecurePassword123!',
        phoneNumber: '+1-555-123-4567'
      };

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(payload)
        .expect('Content-Type', /json/)
        .expect(201);

      assert.equal(res.body.success, true);
      assert.equal(res.body.message, 'User registered successfully');
      assert.ok(res.body.data.user);
      assert.equal(res.body.data.user.fullName, 'Alex Johnson');
      assert.equal(res.body.data.user.email, 'alex.johnson@example.com');
      assert.equal(res.body.data.user.phoneNumber, '+1-555-123-4567');

      // Requirement: Do NOT expose password in response
      assert.equal(res.body.data.user.password, undefined);

      // Verify user document was stored in MongoDB
      const storedUser = await User.findOne({ email: 'alex.johnson@example.com' });
      assert.ok(storedUser);
      assert.equal(storedUser.fullName, 'Alex Johnson');

      // Requirement: Securely hash passwords before storing them
      assert.notEqual(storedUser.password, payload.password);
      const isMatch = await bcrypt.compare(payload.password, storedUser.password);
      assert.equal(isMatch, true, 'Hashed password must verify against original password');
    });

    it('should work with the alternative route /api/auth/register', async () => {
      const payload = {
        fullName: 'Sam Taylor',
        email: 'sam.taylor@example.com',
        password: 'Password999#',
        phoneNumber: '+919876543210'
      };

      const res = await request(app)
        .post('/api/auth/register')
        .send(payload)
        .expect(201);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.user.email, 'sam.taylor@example.com');
    });
  });

  describe('POST /api/v1/auth/register - Prevent Duplicate Email Registrations', () => {
    it('should reject registration if the email is already registered', async () => {
      const existingUserPayload = {
        fullName: 'Existing User',
        email: 'duplicate@example.com',
        password: 'Password123!',
        phoneNumber: '+1234567890'
      };

      // Register first user
      await request(app)
        .post('/api/v1/auth/register')
        .send(existingUserPayload)
        .expect(201);

      // Attempt second registration with the same email
      const duplicatePayload = {
        fullName: 'Another Person',
        email: 'duplicate@example.com',
        password: 'DifferentPassword123!',
        phoneNumber: '+9876543210'
      };

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(duplicatePayload)
        .expect(409);

      assert.equal(res.body.success, false);
      assert.match(res.body.message, /already exists/i);

      // Confirm only 1 document exists in DB
      const userCount = await User.countDocuments({ email: 'duplicate@example.com' });
      assert.equal(userCount, 1);
    });

    it('should treat email uniqueness as case-insensitive', async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Case Tester',
          email: 'testuser@example.com',
          password: 'Password123!',
          phoneNumber: '+1234567890'
        })
        .expect(201);

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Case Tester Two',
          email: 'TestUser@Example.COM',
          password: 'Password123!',
          phoneNumber: '+1234567890'
        })
        .expect(409);

      assert.equal(res.body.success, false);
    });
  });

  describe('POST /api/v1/auth/register - Input Validation Requirements', () => {
    it('should reject registration when required fields are missing', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({})
        .expect(400);

      assert.equal(res.body.success, false);
      assert.equal(res.body.message, 'Validation failed');
      assert.ok(Array.isArray(res.body.errors));

      const fieldsWithErrors = res.body.errors.map((e) => e.field);
      assert.ok(fieldsWithErrors.includes('fullName'));
      assert.ok(fieldsWithErrors.includes('email'));
      assert.ok(fieldsWithErrors.includes('password'));
      assert.ok(fieldsWithErrors.includes('phoneNumber'));
    });

    it('should reject an invalid email address format', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Valid Name',
          email: 'not-a-valid-email',
          password: 'ValidPassword123!',
          phoneNumber: '+1234567890'
        })
        .expect(400);

      assert.equal(res.body.success, false);
      const emailError = res.body.errors.find((e) => e.field === 'email');
      assert.ok(emailError);
      assert.match(emailError.message, /valid email/i);
    });

    it('should reject weak passwords (< 8 characters or missing character types)', async () => {
      // Too short (< 8 chars)
      const resShort = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Valid Name',
          email: 'shortpass@example.com',
          password: 'Pass1',
          phoneNumber: '+1234567890'
        })
        .expect(400);

      assert.equal(resShort.body.success, false);
      const shortErr = resShort.body.errors.find((e) => e.field === 'password');
      assert.ok(shortErr);

      // Missing number
      const resNoNum = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Valid Name',
          email: 'nonum@example.com',
          password: 'PasswordOnly',
          phoneNumber: '+1234567890'
        })
        .expect(400);

      assert.equal(resNoNum.body.success, false);
      const noNumErr = resNoNum.body.errors.find((e) => e.field === 'password');
      assert.ok(noNumErr);
    });

    it('should reject invalid phone numbers', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Valid Name',
          email: 'phone@example.com',
          password: 'Password123!',
          phoneNumber: 'abc-invalid-phone'
        })
        .expect(400);

      assert.equal(res.body.success, false);
      const phoneErr = res.body.errors.find((e) => e.field === 'phoneNumber');
      assert.ok(phoneErr);
      assert.match(phoneErr.message, /valid phone number/i);
    });

    it('should handle malformed JSON payloads gracefully', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .set('Content-Type', 'application/json')
        .send('{"fullName": "Broken JSON,')
        .expect(400);

      assert.equal(res.body.success, false);
      assert.match(res.body.message, /malformed json/i);
    });
  });

  describe('GET /api/health', () => {
    it('should return 200 OK for health check', async () => {
      const res = await request(app)
        .get('/api/health')
        .expect(200);

      assert.equal(res.body.success, true);
    });
  });
});
