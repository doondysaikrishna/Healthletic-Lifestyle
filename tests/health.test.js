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
const { HealthProfile } = require('../src/models/HealthProfile');
const { signToken } = require('../src/utils/token');

describe('User Health Information API Test Suite', () => {
  let mongoServer;
  let testUser;
  let authToken;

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
    await HealthProfile.deleteMany({});
    await User.deleteMany({});

    // Seed test user
    testUser = await User.create({
      fullName: 'Sarah Connor',
      email: 'sarah.connor@example.com',
      password: 'StrongPassword123!',
      phoneNumber: '+1-555-019-2834'
    });

    // Generate valid auth token
    authToken = signToken({
      id: testUser._id.toString(),
      email: testUser.email
    });
  });

  describe('Authentication Requirement', () => {
    it('should reject GET /api/v1/health without auth token (401)', async () => {
      const res = await request(app).get('/api/v1/health').expect(401);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /token required/i);
    });

    it('should reject POST /api/v1/health without auth token (401)', async () => {
      const res = await request(app)
        .post('/api/v1/health')
        .send({
          age: 28,
          height: 175,
          weight: 70,
          fitnessGoal: 'Muscle Gain',
          activityLevel: 'Moderately Active'
        })
        .expect(401);
      assert.equal(res.body.success, false);
    });
  });

  describe('POST /api/v1/health - Create Health Profile', () => {
    it('should successfully save user health information with all required fields', async () => {
      const payload = {
        age: 29,
        height: 175, // cm
        weight: 68, // kg
        fitnessGoal: 'Muscle Gain & Strength',
        activityLevel: 'Very Active'
      };

      const res = await request(app)
        .post('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .send(payload)
        .expect(201);

      assert.equal(res.body.success, true);
      assert.equal(res.body.message, 'Health profile created successfully');
      assert.ok(res.body.data.healthProfile);

      const profile = res.body.data.healthProfile;
      assert.equal(profile.age, 29);
      assert.equal(profile.height, 175);
      assert.equal(profile.weight, 68);
      assert.equal(profile.fitnessGoal, 'Muscle Gain & Strength');
      assert.equal(profile.activityLevel, 'Very Active');

      // Verify computed health metrics (BMI = 68 / (1.75^2) ≈ 22.2)
      assert.equal(profile.bmi, 22.2);
      assert.equal(profile.bmiCategory, 'Normal weight');

      // Verify stored document in MongoDB
      const stored = await HealthProfile.findOne({ user: testUser._id });
      assert.ok(stored);
      assert.equal(stored.age, 29);
    });

    it('should normalize case for activityLevel (e.g. lightly active -> Lightly Active)', async () => {
      const payload = {
        age: 35,
        height: 168,
        weight: 62,
        fitnessGoal: 'Weight Loss',
        activityLevel: 'lightly active'
      };

      const res = await request(app)
        .post('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .send(payload)
        .expect(201);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.healthProfile.activityLevel, 'Lightly Active');
    });

    it('should upsert profile if already exists when using POST or PUT', async () => {
      // Create initial
      await request(app)
        .post('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          age: 30,
          height: 180,
          weight: 80,
          fitnessGoal: 'Maintenance',
          activityLevel: 'Moderately Active'
        })
        .expect(201);

      // Update with new weight & goal
      const res = await request(app)
        .put('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          age: 31,
          height: 180,
          weight: 76,
          fitnessGoal: 'Fat Loss',
          activityLevel: 'Very Active'
        })
        .expect(200);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.healthProfile.weight, 76);
      assert.equal(res.body.data.healthProfile.age, 31);
      assert.equal(res.body.data.healthProfile.fitnessGoal, 'Fat Loss');

      // Ensure only 1 document exists for this user
      const count = await HealthProfile.countDocuments({ user: testUser._id });
      assert.equal(count, 1);
    });
  });

  describe('POST /api/v1/health - Validation Failures', () => {
    it('should reject when required fields are missing', async () => {
      const res = await request(app)
        .post('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);

      assert.equal(res.body.success, false);
      const fields = res.body.errors.map((e) => e.field);
      assert.ok(fields.includes('age'));
      assert.ok(fields.includes('height'));
      assert.ok(fields.includes('weight'));
      assert.ok(fields.includes('fitnessGoal'));
      assert.ok(fields.includes('activityLevel'));
    });

    it('should reject out-of-range numerical fields (negative or extreme values)', async () => {
      const res = await request(app)
        .post('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          age: -5,
          height: 500, // max 300
          weight: 0,
          fitnessGoal: 'F', // min length 2
          activityLevel: 'Sedentary'
        })
        .expect(400);

      assert.equal(res.body.success, false);
      const fields = res.body.errors.map((e) => e.field);
      assert.ok(fields.includes('age'));
      assert.ok(fields.includes('height'));
      assert.ok(fields.includes('weight'));
      assert.ok(fields.includes('fitnessGoal'));
    });

    it('should reject invalid activity level', async () => {
      const res = await request(app)
        .post('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          age: 25,
          height: 170,
          weight: 65,
          fitnessGoal: 'General Health',
          activityLevel: 'NonStopRunning'
        })
        .expect(400);

      assert.equal(res.body.success, false);
      const actError = res.body.errors.find((e) => e.field === 'activityLevel');
      assert.ok(actError);
    });
  });

  describe('GET /api/v1/health - Retrieve Health Profile', () => {
    it('should return 404 when no profile has been saved yet', async () => {
      const res = await request(app)
        .get('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      assert.equal(res.body.success, false);
      assert.match(res.body.message, /not found/i);
    });

    it('should return 200 with health details when profile exists', async () => {
      await HealthProfile.create({
        user: testUser._id,
        age: 27,
        height: 182,
        weight: 78,
        fitnessGoal: 'Athletic Conditioning',
        activityLevel: 'Very Active'
      });

      const res = await request(app)
        .get('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.healthProfile.age, 27);
      assert.equal(res.body.data.healthProfile.height, 182);
      assert.equal(res.body.data.healthProfile.weight, 78);
      assert.equal(res.body.data.healthProfile.fitnessGoal, 'Athletic Conditioning');
      assert.ok(res.body.data.healthProfile.user);
      assert.equal(res.body.data.healthProfile.user.email, testUser.email);
    });
  });

  describe('PATCH /api/v1/health - Partial Update', () => {
    it('should allow updating specific fields such as weight and recalculate BMI', async () => {
      await HealthProfile.create({
        user: testUser._id,
        age: 25,
        height: 180,
        weight: 85,
        fitnessGoal: 'Weight Loss',
        activityLevel: 'Sedentary'
      });

      const res = await request(app)
        .patch('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          weight: 75,
          activityLevel: 'Moderately Active'
        })
        .expect(200);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.healthProfile.weight, 75);
      assert.equal(res.body.data.healthProfile.activityLevel, 'Moderately Active');
      // Recalculated BMI: 75 / (1.8^2) ≈ 23.1
      assert.equal(res.body.data.healthProfile.bmi, 23.1);
      assert.equal(res.body.data.healthProfile.bmiCategory, 'Normal weight');
    });

    it('should return 400 when no valid fields are provided in PATCH', async () => {
      await HealthProfile.create({
        user: testUser._id,
        age: 25,
        height: 180,
        weight: 80,
        fitnessGoal: 'Weight Loss',
        activityLevel: 'Sedentary'
      });

      const res = await request(app)
        .patch('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ unknownField: 'test' })
        .expect(400);

      assert.equal(res.body.success, false);
    });
  });

  describe('DELETE /api/v1/health - Delete Health Profile', () => {
    it('should successfully delete health profile and return 404 on subsequent get', async () => {
      await HealthProfile.create({
        user: testUser._id,
        age: 26,
        height: 172,
        weight: 65,
        fitnessGoal: 'Flexibility',
        activityLevel: 'Lightly Active'
      });

      const delRes = await request(app)
        .delete('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      assert.equal(delRes.body.success, true);
      assert.match(delRes.body.message, /deleted successfully/i);

      // Verify GET now returns 404
      await request(app)
        .get('/api/v1/health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });
});
