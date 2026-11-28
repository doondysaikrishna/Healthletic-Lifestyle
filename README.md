# Healthletic Lifestyle - User Registration API

A production-ready RESTful User Registration API built with **Node.js**, **Express**, **MongoDB (Mongoose)**, **bcryptjs**, and **express-validator**.

---

## Features & Requirements

- **Accepts User Information**:
  - Full Name (`fullName`)
  - Email Address (`email`)
  - Password (`password`)
  - Phone Number (`phoneNumber`)
- **Robust Input Validation**:
  - Full Name: Required, 2-100 characters, letters and standard name punctuation only.
  - Email Address: Required, standardized email validation format, automatically normalized & lowercased.
  - Password: Required, minimum 8 characters, enforces at least one uppercase letter, one lowercase letter, and one number.
  - Phone Number: Required, validated against standard international/national phone number patterns.
- **MongoDB Integration**:
  - Stored in a dedicated `users` collection using Mongoose.
  - Includes automatic timestamps (`createdAt`, `updatedAt`).
- **Duplicate Email Prevention**:
  - Case-insensitive unique indexing in MongoDB.
  - Application-level pre-check returning `409 Conflict`.
  - MongoDB duplicate key error code (`11000`) safety net against race conditions.
- **Secure Password Hashing**:
  - Hashes passwords with `bcryptjs` (salt rounds configurable via `.env`).
  - Passwords are encrypted before saving via Mongoose pre-save hooks.
  - Passwords and internal versions (`__v`) are automatically sanitized and stripped from API JSON responses (`toJSON` transform).

---

## Project Structure

```
├── .env.example              # Environment variables template
├── .env                      # Local environment configuration
├── package.json              # Project dependencies and npm scripts
├── requests.http             # Visual/HTTP client test requests
├── src/
│   ├── app.js                # Express app setup, CORS, Helmet, routes, error handlers
│   ├── server.js             # Server startup and graceful shutdown
│   ├── config/
│   │   └── db.js             # MongoDB connection and disconnection handlers
│   ├── controllers/
│   │   └── authController.js # Registration business logic & duplicate check
│   ├── middlewares/
│   │   └── errorHandler.js   # Centralized error handler
│   ├── models/
│   │   └── User.js           # Mongoose User schema, bcrypt pre-save hook, sanitization
│   ├── routes/
│   │   └── authRoutes.js     # Route definitions for /register
│   └── validators/
│       └── authValidator.js  # express-validator rules and response formatter
└── tests/
    └── registration.test.js  # Automated integration tests using in-memory MongoDB
```

---

## Getting Started

### 1. Installation

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/healthletic_lifestyle
BCRYPT_SALT_ROUNDS=10
```

### 3. Start the Server

```bash
# Production mode
npm start

# Development mode (with auto-reload)
npm run dev
```

---

## API Documentation

### Register User

- **URL**: `/api/v1/auth/register` (also supports `/api/auth/register`)
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`

#### Request Body

| Field | Type | Required | Description | Constraints |
|---|---|---|---|---|
| `fullName` | `string` | Yes | User's full name | 2–100 chars, letters/spaces/hyphens |
| `email` | `string` | Yes | Unique email address | Valid email format, lowercase |
| `password` | `string` | Yes | Plaintext password | Min 8 chars, 1 uppercase, 1 lowercase, 1 number |
| `phoneNumber` | `string` | Yes | Contact phone number | Valid phone format (e.g. +1234567890) |

#### Example Request

```json
{
  "fullName": "Alex Johnson",
  "email": "alex.johnson@example.com",
  "password": "SecurePassword123!",
  "phoneNumber": "+1-555-123-4567"
}
```

#### Success Response (`201 Created`)

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "67484df2435f21ba99d2112a",
      "fullName": "Alex Johnson",
      "email": "alex.johnson@example.com",
      "phoneNumber": "+1-555-123-4567",
      "createdAt": "2026-11-28T15:30:00.000Z",
      "updatedAt": "2026-11-28T15:30:00.000Z"
    }
  }
}
```
*(Notice that `password` and `__v` are omitted for security).*

---

### Login User

- **URL**: `/api/v1/auth/login` (also supports `/api/auth/login`)
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`

#### Request Body

| Field | Type | Required | Description |
|---|---|---|---|
| `email` | `string` | Yes | Registered email address (case-insensitive) |
| `password` | `string` | Yes | User's plaintext password |

#### Example Request

```json
{
  "email": "alex.johnson@example.com",
  "password": "SecurePassword123!"
}
```

#### Success Response (`200 OK`)

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "_id": "67484df2435f21ba99d2112a",
      "fullName": "Alex Johnson",
      "email": "alex.johnson@example.com",
      "phoneNumber": "+1-555-123-4567",
      "createdAt": "2026-11-28T15:30:00.000Z",
      "updatedAt": "2026-11-28T15:30:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Invalid Credentials Response (`401 Unauthorized`)

```json
{
  "success": false,
  "message": "Invalid email or password"
}
```

#### Validation Error Response (`400 Bad Request`)

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email address"
    },
    {
      "field": "password",
      "message": "Password is required"
    }
  ]
}
```

---

### Get Authenticated User Profile (Protected)

- **URL**: `/api/v1/auth/me`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "67484df2435f21ba99d2112a",
      "fullName": "Alex Johnson",
      "email": "alex.johnson@example.com",
      "phoneNumber": "+1-555-123-4567"
    }
  }
}
```

---

## Health Information Management API

Base URL: `/api/v1/health` (requires `Authorization: Bearer <token>`)

### Required Fields
- **Age** (`age`): Integer between 1 and 120
- **Height** (`height`): Number in centimeters (cm, between 30 and 300)
- **Weight** (`weight`): Number in kilograms (kg, between 10 and 500)
- **Fitness Goal** (`fitnessGoal`): String (2–100 chars, e.g., "Weight Loss", "Muscle Gain", "Endurance")
- **Activity Level** (`activityLevel`): Supported values: `Sedentary`, `Lightly Active`, `Moderately Active`, `Very Active`, `Super Active`

### Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/health` | Create or update user health information |
| `GET` | `/api/v1/health` | Retrieve current user's health profile and computed metrics |
| `PUT` | `/api/v1/health` | Upsert full health profile |
| `PATCH` | `/api/v1/health` | Partial update of health profile fields |
| `DELETE` | `/api/v1/health` | Delete health profile |

#### Save Health Profile Example (`POST /api/v1/health`)

**Request:**
```json
{
  "age": 28,
  "height": 178,
  "weight": 74.5,
  "fitnessGoal": "Weight Loss & Muscle Tone",
  "activityLevel": "Moderately Active"
}
```

**Response (`201 Created` / `200 OK`):**
```json
{
  "success": true,
  "message": "Health profile created successfully",
  "data": {
    "healthProfile": {
      "_id": "6748530b435f21ba99d2119c",
      "user": "67484df2435f21ba99d2112a",
      "age": 28,
      "height": 178,
      "weight": 74.5,
      "fitnessGoal": "Weight Loss & Muscle Tone",
      "activityLevel": "Moderately Active",
      "bmi": 23.5,
      "bmiCategory": "Normal weight",
      "createdAt": "2026-11-28T16:20:00.000Z",
      "updatedAt": "2026-11-28T16:20:00.000Z"
    }
  }
}
```
*(Includes automatically calculated **BMI** and **BMI Category** based on WHO standards).*

#### Duplicate Email Response (`409 Conflict`)

```json
{
  "success": false,
  "message": "Registration failed: An account with this email address already exists."
}
```

#### Validation Error Response (`400 Bad Request`)

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "password",
      "message": "Password must be at least 8 characters long"
    },
    {
      "field": "phoneNumber",
      "message": "Please provide a valid phone number (e.g., +1234567890 or 9876543210)"
    }
  ]
}
```

---

## Health Check

- **URL**: `/api/health`
- **Method**: `GET`
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Healthletic Lifestyle API is healthy",
  "timestamp": "2026-11-28T15:30:00.000Z"
}
```

---

## Postman Testing & Visual Screenshots

A complete, pre-configured **Postman Collection (v2.1.0)** and **Environment** are available in the project root:

- **Collection**: [`Healthletic_Lifestyle.postman_collection.json`](file:///d:/Healthletic%20Lifestyle/Healthletic_Lifestyle.postman_collection.json)
- **Environment**: [`Healthletic_Lifestyle.postman_environment.json`](file:///d:/Healthletic%20Lifestyle/Healthletic_Lifestyle.postman_environment.json)

### Visual Screenshots
Screenshots covering all test requirements are stored in the [`screenshots/`](file:///d:/Healthletic%20Lifestyle/screenshots) directory:
1. **User Registration Success (201)**: [`postman_1_registration_success.svg`](file:///d:/Healthletic%20Lifestyle/screenshots/postman_1_registration_success.svg)
2. **User Login Success (200)**: [`postman_2_login_success.svg`](file:///d:/Healthletic%20Lifestyle/screenshots/postman_2_login_success.svg)
3. **Health Profile Creation (201)**: [`postman_3_health_profile_creation.svg`](file:///d:/Healthletic%20Lifestyle/screenshots/postman_3_health_profile_creation.svg)
4. **Duplicate Email Error (409)**: [`postman_4_error_handling_duplicate.svg`](file:///d:/Healthletic%20Lifestyle/screenshots/postman_4_error_handling_duplicate.svg)
5. **Validation Error Handling (400)**: [`postman_5_error_handling_validation.svg`](file:///d:/Healthletic%20Lifestyle/screenshots/postman_5_error_handling_validation.svg)

### Quick Postman Import Instructions:
1. Open Postman and click **Import** (top-left).
2. Drag and drop both JSON files (`Healthletic_Lifestyle.postman_collection.json` and `Healthletic_Lifestyle.postman_environment.json`).
3. Select **Healthletic Lifestyle Local Environment** from the top-right environment dropdown.
4. Execute `Login - Success`: the embedded test script automatically extracts the JWT token into `{{authToken}}` so that all subsequent Health Profile endpoints authenticate automatically!

---

## Running Automated Tests

Run the test suite:

```bash
npm test
```
The test suite runs against an isolated in-memory MongoDB server (`mongodb-memory-server`) to verify all registration flows, duplicate prevention, password hashing, validation rules, and edge cases.
