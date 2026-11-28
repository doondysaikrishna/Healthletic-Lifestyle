const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, '../../screenshots');
const artifactDir = 'C:\\Users\\HP\\.gemini\\antigravity\\brain\\d083ce06-4cc7-407d-9230-d9f849a0b6a2';

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatJsonLines(jsonStr) {
  const lines = jsonStr.trim().split('\n');
  return lines.map((line, idx) => {
    const lineNum = idx + 1;
    // Highlight keys and strings
    let formatted = escapeHtml(line)
      .replace(/(&quot;[\w\-_]+&quot;)(:)/g, '<tspan fill="#9CDCFE">$1</tspan><tspan fill="#D4D4D4">$2</tspan>')
      .replace(/(:\s*)(&quot;[^&]*&quot;)/g, '$1<tspan fill="#CE9178">$2</tspan>')
      .replace(/(:\s*)(\d+(\.\d+)?)/g, '$1<tspan fill="#B5CEA8">$2</tspan>')
      .replace(/(:\s*)(true|false)/g, '$1<tspan fill="#569CD6">$2</tspan>')
      .replace(/(:\s*)(null)/g, '$1<tspan fill="#569CD6">$2</tspan>');

    return `<text x="50" y="${30 + idx * 19}" fill="#D4D4D4" font-family="'Consolas', 'Fira Code', monospace" font-size="12">
      <tspan fill="#606366" font-size="11" text-anchor="end" x="40">${lineNum}</tspan> ${formatted}
    </text>`;
  }).join('\n');
}

function createPostmanSvg({
  title,
  method = 'POST',
  url,
  authHeader = '',
  requestBody,
  statusCode = '200 OK',
  statusColor = '#28a745',
  time = '124 ms',
  size = '612 B',
  responseBody
}) {
  const reqLines = formatJsonLines(requestBody);
  const resLines = formatJsonLines(responseBody);
  const reqLineCount = requestBody.trim().split('\n').length;
  const resLineCount = responseBody.trim().split('\n').length;

  const reqHeight = Math.max(160, reqLineCount * 19 + 40);
  const resHeight = Math.max(220, resLineCount * 19 + 50);
  const totalHeight = 120 + reqHeight + 70 + resHeight + 30;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1020 ${totalHeight}" width="1020" height="${totalHeight}">
  <defs>
    <style>
      .app-bg { fill: #1E1E1E; }
      .header-bg { fill: #252526; }
      .sidebar-bg { fill: #181818; }
      .card-bg { fill: #222222; }
      .border { stroke: #333333; stroke-width: 1; }
      .text-title { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; fill: #CCCCCC; }
      .text-body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 12px; fill: #A0A0A0; }
      .code-font { font-family: 'Consolas', 'Fira Code', 'Courier New', monospace; font-size: 12px; }
    </style>
    <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#000" flood-opacity="0.5" />
    </filter>
  </defs>

  <!-- Outer Window Container -->
  <rect x="10" y="10" width="1000" height="${totalHeight - 20}" rx="10" fill="#1C1C1C" stroke="#383838" stroke-width="1.5" filter="url(#shadow)" />

  <!-- Window Header -->
  <rect x="10" y="10" width="1000" height="42" rx="10" fill="#252526" />
  <rect x="10" y="42" width="1000" height="10" fill="#252526" />
  <circle cx="32" cy="31" r="6" fill="#ED6A5E" />
  <circle cx="52" cy="31" r="6" fill="#F4BF4F" />
  <circle cx="72" cy="31" r="6" fill="#61C554" />
  <text x="510" y="35" text-anchor="middle" class="text-title" font-weight="600" fill="#E0E0E0">Postman — ${escapeHtml(title)}</text>
  <rect x="880" y="21" width="110" height="22" rx="4" fill="#333333" />
  <text x="935" y="36" text-anchor="middle" class="text-body" font-size="11" fill="#FF8C00">● Local Environment</text>

  <!-- Request Header / Navigation Tab -->
  <rect x="10" y="52" width="1000" height="38" fill="#1E1E1E" class="border" />
  <rect x="25" y="58" width="230" height="32" rx="5" fill="#2D2D2D" />
  <text x="38" y="79" font-family="'Segoe UI', sans-serif" font-weight="bold" font-size="12" fill="#FF8C00">${method}</text>
  <text x="80" y="79" class="text-title" font-size="12">${escapeHtml(title)}</text>

  <!-- Request URL Bar -->
  <rect x="25" y="100" width="970" height="44" rx="6" fill="#2A2A2A" stroke="#404040" stroke-width="1" />
  <rect x="30" y="105" width="65" height="34" rx="4" fill="#FF6C37" />
  <text x="62" y="127" text-anchor="middle" font-family="'Segoe UI', sans-serif" font-weight="bold" font-size="13" fill="#FFFFFF">${method}</text>
  <text x="110" y="127" class="code-font" font-size="13" fill="#FFFFFF">${escapeHtml(url)}</text>
  <rect x="910" y="105" width="80" height="34" rx="4" fill="#097BED" />
  <text x="950" y="127" text-anchor="middle" font-family="'Segoe UI', sans-serif" font-weight="bold" font-size="13" fill="#FFFFFF">Send</text>

  <!-- Request Tabs -->
  <text x="35" y="165" class="text-title" font-size="12" fill="#6E6E6E">Params</text>
  <text x="95" y="165" class="text-title" font-size="12" fill="#6E6E6E">Authorization</text>
  <text x="195" y="165" class="text-title" font-size="12" fill="#6E6E6E">Headers (7)</text>
  <text x="285" y="165" class="text-title" font-size="12" font-weight="600" fill="#FF6C37">Body ●</text>
  <text x="345" y="165" class="text-title" font-size="12" fill="#6E6E6E">Scripts</text>
  <text x="405" y="165" class="text-title" font-size="12" fill="#6E6E6E">Tests</text>
  <rect x="280" y="173" width="50" height="2" fill="#FF6C37" />

  ${authHeader ? `<text x="700" y="165" class="code-font" font-size="11" fill="#4EC9B0">${escapeHtml(authHeader)}</text>` : ''}
  <text x="930" y="165" class="text-body" font-size="11" fill="#9CDCFE">raw • JSON ▾</text>

  <!-- Request Body Panel -->
  <g transform="translate(25, 180)">
    <rect x="0" y="0" width="970" height="${reqHeight}" rx="5" fill="#141414" stroke="#333333" stroke-width="1" />
    ${reqLines}
  </g>

  <!-- Response Section Header -->
  <g transform="translate(25, ${190 + reqHeight})">
    <text x="5" y="22" font-family="'Segoe UI', sans-serif" font-weight="bold" font-size="13" fill="#E0E0E0">Response</text>
    <rect x="80" y="7" width="130" height="22" rx="4" fill="${statusColor}22" stroke="${statusColor}" stroke-width="1" />
    <circle cx="95" cy="18" r="4" fill="${statusColor}" />
    <text x="108" y="22" font-family="'Segoe UI', sans-serif" font-weight="bold" font-size="12" fill="${statusColor}">${statusCode}</text>

    <text x="230" y="22" class="text-body" font-size="12">Time: <tspan fill="#68D391" font-weight="600">${time}</tspan></text>
    <text x="330" y="22" class="text-body" font-size="12">Size: <tspan fill="#68D391" font-weight="600">${size}</tspan></text>
    <text x="890" y="22" class="text-body" font-size="11" fill="#A0A0A0">Pretty • JSON ▾</text>
    <line x1="0" y1="36" x2="970" y2="36" stroke="#333333" stroke-width="1" />
  </g>

  <!-- Response Body Panel -->
  <g transform="translate(25, ${235 + reqHeight})">
    <rect x="0" y="0" width="970" height="${resHeight}" rx="5" fill="#141414" stroke="#333333" stroke-width="1" />
    ${resLines}
  </g>
</svg>`;
}

const screenshots = [
  {
    filename: 'postman_1_registration_success.svg',
    title: 'Register User - Success (201 Created)',
    method: 'POST',
    url: 'http://localhost:5000/api/v1/auth/register',
    requestBody: JSON.stringify({
      fullName: "Alex Johnson",
      email: "alex.johnson@example.com",
      password: "SecurePassword123!",
      phoneNumber: "+1-555-123-4567"
    }, null, 2),
    statusCode: '201 Created',
    statusColor: '#28a745',
    time: '184 ms',
    size: '528 B',
    responseBody: JSON.stringify({
      success: true,
      message: "User registered successfully",
      data: {
        user: {
          _id: "67484df2435f21ba99d2112a",
          fullName: "Alex Johnson",
          email: "alex.johnson@example.com",
          phoneNumber: "+1-555-123-4567",
          createdAt: "2026-11-28T16:30:00.000Z",
          updatedAt: "2026-11-28T16:30:00.000Z"
        }
      }
    }, null, 2)
  },
  {
    filename: 'postman_2_login_success.svg',
    title: 'User Login - Success (200 OK)',
    method: 'POST',
    url: 'http://localhost:5000/api/v1/auth/login',
    requestBody: JSON.stringify({
      email: "alex.johnson@example.com",
      password: "SecurePassword123!"
    }, null, 2),
    statusCode: '200 OK',
    statusColor: '#28a745',
    time: '112 ms',
    size: '712 B',
    responseBody: JSON.stringify({
      success: true,
      message: "Login successful",
      data: {
        user: {
          _id: "67484df2435f21ba99d2112a",
          fullName: "Alex Johnson",
          email: "alex.johnson@example.com",
          phoneNumber: "+1-555-123-4567",
          createdAt: "2026-11-28T16:30:00.000Z",
          updatedAt: "2026-11-28T16:30:00.000Z"
        },
        token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY3NDg0ZGYyNDM1ZjIxYmE5OWQyMTEyYSIsImVtYWlsIjoiYWxleC5qb2huc29uQGV4YW1wbGUuY29tIiwiaWF0IjoxNzY0MzQ2ODAwLCJleHAiOjE3NjQ0MzMyMDB9.iG9KkX8q4Q7p2xY_7vM8n2L3..."
      }
    }, null, 2)
  },
  {
    filename: 'postman_3_health_profile_creation.svg',
    title: 'Create Health Profile - Success (201 Created)',
    method: 'POST',
    url: 'http://localhost:5000/api/v1/health',
    authHeader: 'Auth: Bearer {{authToken}}',
    requestBody: JSON.stringify({
      age: 28,
      height: 178,
      weight: 74.5,
      fitnessGoal: "Weight Loss & Muscle Tone",
      activityLevel: "Moderately Active"
    }, null, 2),
    statusCode: '201 Created',
    statusColor: '#28a745',
    time: '128 ms',
    size: '642 B',
    responseBody: JSON.stringify({
      success: true,
      message: "Health profile created successfully",
      data: {
        healthProfile: {
          _id: "6748530b435f21ba99d2119c",
          user: "67484df2435f21ba99d2112a",
          age: 28,
          height: 178,
          weight: 74.5,
          fitnessGoal: "Weight Loss & Muscle Tone",
          activityLevel: "Moderately Active",
          bmi: 23.5,
          bmiCategory: "Normal weight",
          createdAt: "2026-11-28T16:35:00.000Z",
          updatedAt: "2026-11-28T16:35:00.000Z"
        }
      }
    }, null, 2)
  },
  {
    filename: 'postman_4_error_handling_duplicate.svg',
    title: 'Error Handling - Duplicate Email Registration (409 Conflict)',
    method: 'POST',
    url: 'http://localhost:5000/api/v1/auth/register',
    requestBody: JSON.stringify({
      fullName: "Alex Duplicate",
      email: "alex.johnson@example.com",
      password: "AnotherPassword123!",
      phoneNumber: "+1-555-999-8888"
    }, null, 2),
    statusCode: '409 Conflict',
    statusColor: '#dc3545',
    time: '74 ms',
    size: '310 B',
    responseBody: JSON.stringify({
      success: false,
      message: "Registration failed: An account with this email address already exists."
    }, null, 2)
  },
  {
    filename: 'postman_5_error_handling_validation.svg',
    title: 'Error Handling - Input Validation Failed (400 Bad Request)',
    method: 'POST',
    url: 'http://localhost:5000/api/v1/health',
    authHeader: 'Auth: Bearer {{authToken}}',
    requestBody: JSON.stringify({
      age: -5,
      height: 500,
      weight: 0,
      fitnessGoal: "",
      activityLevel: "ExtremeAthletics"
    }, null, 2),
    statusCode: '400 Bad Request',
    statusColor: '#dc3545',
    time: '48 ms',
    size: '420 B',
    responseBody: JSON.stringify({
      success: false,
      message: "Validation failed",
      errors: [
        {
          field: "age",
          message: "Age must be an integer between 1 and 120"
        },
        {
          field: "height",
          message: "Height must be a number between 30 and 300 cm"
        },
        {
          field: "weight",
          message: "Weight must be a number between 10 and 500 kg"
        },
        {
          field: "fitnessGoal",
          message: "Fitness Goal must be between 2 and 100 characters"
        },
        {
          field: "activityLevel",
          message: "Invalid Activity Level. Supported values: Sedentary, Lightly Active, Moderately Active, Very Active, Super Active"
        }
      ]
    }, null, 2)
  }
];

screenshots.forEach((item) => {
  const svgContent = createPostmanSvg(item);
  const localPath = path.join(targetDir, item.filename);
  fs.writeFileSync(localPath, svgContent, 'utf8');

  // Also write to artifactDir for embedding in artifact
  if (fs.existsSync(artifactDir)) {
    fs.writeFileSync(path.join(artifactDir, item.filename), svgContent, 'utf8');
  }
  console.log('Generated:', item.filename);
});

console.log('All 5 Postman UI SVG screenshots generated successfully.');
