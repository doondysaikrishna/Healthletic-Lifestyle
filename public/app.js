/**
 * Healthletic Lifestyle — Client Frontend Controller
 */

// Configuration
const API_BASE = window.location.origin;

// State
const state = {
  token: localStorage.getItem('healthletic_token') || null,
  user: null,
  healthProfile: null
};

// DOM Elements
const elements = {
  // Status
  apiStatusBadge: document.getElementById('api-status-badge'),
  apiStatusText: document.getElementById('api-status-text'),
  // Auth Elements
  userMenu: document.getElementById('user-menu'),
  userAvatar: document.getElementById('user-avatar'),
  userFullName: document.getElementById('user-fullname'),
  userEmail: document.getElementById('user-email'),
  logoutBtn: document.getElementById('logout-btn'),
  authSection: document.getElementById('auth-section'),
  dashboardSection: document.getElementById('dashboard-section'),
  // Tab Switcher
  tabRegisterBtn: document.getElementById('tab-register-btn'),
  tabLoginBtn: document.getElementById('tab-login-btn'),
  registerTabPane: document.getElementById('register-tab-pane'),
  loginTabPane: document.getElementById('login-tab-pane'),
  // Register Form
  registerForm: document.getElementById('register-form'),
  regFullName: document.getElementById('reg-fullname'),
  regEmail: document.getElementById('reg-email'),
  regPassword: document.getElementById('reg-password'),
  regPhone: document.getElementById('reg-phone'),
  btnFillDemoReg: document.getElementById('btn-fill-demo-reg'),
  // Login Form
  loginForm: document.getElementById('login-form'),
  loginEmail: document.getElementById('login-email'),
  loginPassword: document.getElementById('login-password'),
  btnFillDemoLogin: document.getElementById('btn-fill-demo-login'),
  // Dashboard Elements
  dashUserName: document.getElementById('dash-user-name'),
  metricAge: document.getElementById('metric-age'),
  metricHeight: document.getElementById('metric-height'),
  metricWeight: document.getElementById('metric-weight'),
  metricBmiValue: document.getElementById('metric-bmi-value'),
  metricBmiBadge: document.getElementById('metric-bmi-badge'),
  bmiNeedle: document.getElementById('bmi-needle'),
  profileStateBadge: document.getElementById('profile-state-badge'),
  // Health Form
  healthForm: document.getElementById('health-form'),
  healthAge: document.getElementById('health-age'),
  healthHeight: document.getElementById('health-height'),
  healthWeight: document.getElementById('health-weight'),
  healthGoal: document.getElementById('health-goal'),
  healthActivity: document.getElementById('health-activity'),
  btnSaveHealth: document.getElementById('btn-save-health'),
  btnDeleteHealth: document.getElementById('btn-delete-health'),
  // Target Display
  targetGoalDisplay: document.getElementById('target-goal-display'),
  targetActivityDisplay: document.getElementById('target-activity-display'),
  targetAssessmentDisplay: document.getElementById('target-assessment-display'),
  // Live API Console
  apiConsoleLog: document.getElementById('api-console-log'),
  consoleStatus: document.getElementById('console-status'),
  toastContainer: document.getElementById('toast-container')
};

// ============================================================================
// HELPER UTILITIES
// ============================================================================

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span>${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
    <span>${escapeHtml(message)}</span>
  `;
  elements.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function escapeHtml(str) {
  if (!str) return '';
  return str.toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function logApiCall(method, url, status, body) {
  if (elements.apiConsoleLog) {
    const time = new Date().toLocaleTimeString();
    elements.apiConsoleLog.textContent = `[${time}] ${method} ${url} -> HTTP ${status}\n` +
      JSON.stringify(body, null, 2);
  }
}

async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(state.token ? { 'Authorization': `Bearer ${state.token}` } : {}),
    ...(options.headers || {})
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers
    });

    const data = await res.json().catch(() => ({}));
    logApiCall(options.method || 'GET', endpoint, res.status, data);

    if (res.status === 401 && endpoint !== '/api/v1/auth/login') {
      // Session expired
      logout();
      showToast('Session expired. Please sign in again.', 'info');
      return null;
    }

    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    logApiCall(options.method || 'GET', endpoint, 'ERR', { error: error.message });
    showToast(`Network error: ${error.message}`, 'error');
    return { ok: false, status: 0, data: { message: error.message } };
  }
}

// ============================================================================
// SYSTEM & HEALTH CHECK
// ============================================================================

async function checkApiHealth() {
  const res = await apiRequest('/api/health');
  if (res && res.ok) {
    elements.apiStatusBadge.className = 'status-pill status-online';
    elements.apiStatusText.textContent = 'API Online';
  } else {
    elements.apiStatusBadge.className = 'status-pill status-loading';
    elements.apiStatusText.textContent = 'API Connecting...';
  }
}

// ============================================================================
// AUTHENTICATION FLOW
// ============================================================================

function setAuthSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('healthletic_token', token);

  updateAuthUI();
  fetchHealthProfile();
}

function logout() {
  state.token = null;
  state.user = null;
  state.healthProfile = null;
  localStorage.removeItem('healthletic_token');

  updateAuthUI();
  showToast('You have been signed out.', 'info');
}

function updateAuthUI() {
  if (state.token && state.user) {
    // Show Dashboard, Hide Auth Cards
    elements.authSection.classList.add('hidden');
    elements.dashboardSection.classList.remove('hidden');
    elements.userMenu.classList.remove('hidden');

    elements.dashUserName.textContent = state.user.fullName;
    elements.userFullName.textContent = state.user.fullName;
    elements.userEmail.textContent = state.user.email;

    const initials = state.user.fullName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
    elements.userAvatar.textContent = initials || 'U';
  } else {
    // Show Auth Cards, Hide Dashboard
    elements.authSection.classList.remove('hidden');
    elements.dashboardSection.classList.add('hidden');
    elements.userMenu.classList.add('hidden');
  }
}

async function verifyActiveSession() {
  if (!state.token) {
    updateAuthUI();
    return;
  }

  const res = await apiRequest('/api/v1/auth/me');
  if (res && res.ok && res.data && res.data.data && res.data.data.user) {
    state.user = res.data.data.user;
    updateAuthUI();
    fetchHealthProfile();
  } else {
    logout();
  }
}

// ============================================================================
// HEALTH PROFILE FLOW
// ============================================================================

async function fetchHealthProfile() {
  const res = await apiRequest('/api/v1/health');
  if (res && res.ok && res.data && res.data.data && res.data.data.healthProfile) {
    renderHealthProfile(res.data.data.healthProfile);
  } else {
    renderHealthProfile(null);
  }
}

function renderHealthProfile(profile) {
  state.healthProfile = profile;

  if (profile) {
    elements.profileStateBadge.className = 'badge badge-accent';
    elements.profileStateBadge.textContent = 'Profile Active';
    elements.btnDeleteHealth.classList.remove('hidden');

    // Populate Metrics Cards
    elements.metricAge.textContent = profile.age;
    elements.metricHeight.textContent = profile.height;
    elements.metricWeight.textContent = profile.weight;

    // Body Mass Index (BMI)
    const bmi = profile.bmi || calculateBMI(profile.weight, profile.height);
    const category = profile.bmiCategory || getBMICategory(bmi);

    elements.metricBmiValue.textContent = bmi;
    elements.metricBmiBadge.textContent = category;
    updateBmiNeedleAndBadge(bmi, category);

    // Target summary
    elements.targetGoalDisplay.textContent = profile.fitnessGoal;
    elements.targetGoalDisplay.classList.remove('empty');

    elements.targetActivityDisplay.textContent = profile.activityLevel;
    elements.targetActivityDisplay.classList.remove('empty');

    elements.targetAssessmentDisplay.textContent = getBMIAssessment(category, profile.fitnessGoal);

    // Populate Form fields for editing
    elements.healthAge.value = profile.age;
    elements.healthHeight.value = profile.height;
    elements.healthWeight.value = profile.weight;
    elements.healthGoal.value = profile.fitnessGoal;
    elements.healthActivity.value = profile.activityLevel;
  } else {
    elements.profileStateBadge.className = 'badge badge-subtle';
    elements.profileStateBadge.textContent = 'No Profile Saved';
    elements.btnDeleteHealth.classList.add('hidden');

    elements.metricAge.textContent = '—';
    elements.metricHeight.textContent = '—';
    elements.metricWeight.textContent = '—';
    elements.metricBmiValue.textContent = '—';
    elements.metricBmiBadge.textContent = 'Pending';
    elements.metricBmiBadge.className = 'bmi-category-badge badge-subtle';

    elements.targetGoalDisplay.textContent = 'No goal established yet.';
    elements.targetGoalDisplay.classList.add('empty');
    elements.targetActivityDisplay.textContent = 'Not selected';
    elements.targetActivityDisplay.classList.add('empty');
    elements.targetAssessmentDisplay.textContent = 'Complete the form to calculate your BMI and generate your health score.';
  }
}

function calculateBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

function getBMICategory(bmi) {
  if (!bmi) return 'Unknown';
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal weight';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

function getBMIAssessment(category, goal) {
  switch (category) {
    case 'Underweight':
      return `Your BMI suggests you are underweight. Consider focusing on nutrient-dense calorie surplus and strength training for goal: "${goal}".`;
    case 'Normal weight':
      return `Excellent! Your BMI is in the healthy reference range. Maintain balanced fitness with consistent activity and your goal: "${goal}".`;
    case 'Overweight':
      return `Your BMI indicates you are in the overweight category. Regular aerobic exercise and balanced nutrition can help achieve your goal: "${goal}".`;
    case 'Obese':
      return `Your BMI falls into the higher category. Sustainable lifestyle modifications and progressive activity will support your goal: "${goal}".`;
    default:
      return 'Maintain active nutrition and consistent workout habits.';
  }
}

function updateBmiNeedleAndBadge(bmi, category) {
  const badge = elements.metricBmiBadge;
  badge.className = 'bmi-category-badge';

  if (category === 'Underweight') badge.classList.add('badge-underweight');
  else if (category === 'Normal weight') badge.classList.add('badge-normal');
  else if (category === 'Overweight') badge.classList.add('badge-overweight');
  else badge.classList.add('badge-obese');

  // Calculate needle position (range: 15 to 35 BMI mapped to 0% to 100%)
  const minBMI = 15;
  const maxBMI = 35;
  const percentage = Math.max(5, Math.min(95, ((bmi - minBMI) / (maxBMI - minBMI)) * 100));
  elements.bmiNeedle.style.left = `${percentage}%`;
}

// ============================================================================
// EVENT LISTENERS & FORM HANDLERS
// ============================================================================

// Tab Switcher
elements.tabRegisterBtn.addEventListener('click', () => {
  elements.tabRegisterBtn.classList.add('active');
  elements.tabLoginBtn.classList.remove('active');
  elements.registerTabPane.classList.remove('hidden');
  elements.loginTabPane.classList.add('hidden');
});

elements.tabLoginBtn.addEventListener('click', () => {
  elements.tabLoginBtn.classList.add('active');
  elements.tabRegisterBtn.classList.remove('active');
  elements.loginTabPane.classList.remove('hidden');
  elements.registerTabPane.classList.add('hidden');
});

// Password toggles
document.querySelectorAll('.pw-toggle-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (target.type === 'password') {
      target.type = 'text';
      btn.textContent = '🔒';
    } else {
      target.type = 'password';
      btn.textContent = '👁';
    }
  });
});

// Goal Quick Selection Chips
document.querySelectorAll('.goal-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    elements.healthGoal.value = chip.dataset.goal;
    elements.healthGoal.focus();
  });
});

// Register Form Submit
elements.registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors();

  const payload = {
    fullName: elements.regFullName.value.trim(),
    email: elements.regEmail.value.trim(),
    password: elements.regPassword.value,
    phoneNumber: elements.regPhone.value.trim()
  };

  const res = await apiRequest('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (res && res.ok) {
    showToast('Registration successful! Signing in...', 'success');
    // Auto-login after successful registration
    const loginRes = await apiRequest('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: payload.email, password: payload.password })
    });

    if (loginRes && loginRes.ok) {
      setAuthSession(loginRes.data.data.token, loginRes.data.data.user);
    } else {
      elements.tabLoginBtn.click();
    }
  } else if (res && res.data && res.data.errors) {
    res.data.errors.forEach((err) => {
      const errElem = document.getElementById(`err-reg-${err.field.toLowerCase()}`);
      if (errElem) errElem.textContent = err.message;
    });
    showToast('Please fix the errors in the form.', 'error');
  } else if (res && res.data) {
    showToast(res.data.message || 'Registration failed.', 'error');
  }
});

// Login Form Submit
elements.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors();

  const payload = {
    email: elements.loginEmail.value.trim(),
    password: elements.loginPassword.value
  };

  const res = await apiRequest('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (res && res.ok && res.data.data) {
    showToast('Welcome back! Login successful.', 'success');
    setAuthSession(res.data.data.token, res.data.data.user);
  } else if (res && res.data) {
    showToast(res.data.message || 'Login failed. Check your credentials.', 'error');
  }
});

// Save Health Information Form Submit
elements.healthForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors();

  const payload = {
    age: parseInt(elements.healthAge.value, 10),
    height: parseFloat(elements.healthHeight.value),
    weight: parseFloat(elements.healthWeight.value),
    fitnessGoal: elements.healthGoal.value.trim(),
    activityLevel: elements.healthActivity.value
  };

  const res = await apiRequest('/api/v1/health', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (res && res.ok && res.data.data) {
    showToast(res.data.message || 'Health information saved!', 'success');
    renderHealthProfile(res.data.data.healthProfile);
  } else if (res && res.data && res.data.errors) {
    res.data.errors.forEach((err) => {
      const fieldName = err.field.toLowerCase().replace('fitnessgoal', 'goal').replace('activitylevel', 'activity');
      const errElem = document.getElementById(`err-health-${fieldName}`);
      if (errElem) errElem.textContent = err.message;
    });
    showToast('Validation failed on health inputs.', 'error');
  } else if (res && res.data) {
    showToast(res.data.message || 'Failed to save health information.', 'error');
  }
});

// Delete Health Profile
elements.btnDeleteHealth.addEventListener('click', async () => {
  if (!confirm('Are you sure you want to delete your health profile?')) return;

  const res = await apiRequest('/api/v1/health', {
    method: 'DELETE'
  });

  if (res && res.ok) {
    showToast('Health profile deleted successfully.', 'info');
    elements.healthForm.reset();
    renderHealthProfile(null);
  } else if (res && res.data) {
    showToast(res.data.message || 'Failed to delete profile.', 'error');
  }
});

// Logout Button
elements.logoutBtn.addEventListener('click', logout);

// Demo Autofill Helpers
elements.btnFillDemoReg.addEventListener('click', () => {
  const rand = Math.floor(Math.random() * 900) + 100;
  elements.regFullName.value = 'Jordan Lee';
  elements.regEmail.value = `jordan.lee.${rand}@example.com`;
  elements.regPassword.value = 'Healthletic123!';
  elements.regPhone.value = '+1-555-839-4920';
});

elements.btnFillDemoLogin.addEventListener('click', () => {
  elements.loginEmail.value = 'alex.johnson@example.com';
  elements.loginPassword.value = 'SecurePassword123!';
});

function clearFieldErrors() {
  document.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
  });
}

// Live preview of BMI when typing in height/weight
[elements.healthHeight, elements.healthWeight].forEach((input) => {
  input.addEventListener('input', () => {
    const h = parseFloat(elements.healthHeight.value);
    const w = parseFloat(elements.healthWeight.value);
    if (h && w) {
      const bmi = calculateBMI(w, h);
      const cat = getBMICategory(bmi);
      elements.metricBmiValue.textContent = bmi;
      elements.metricBmiBadge.textContent = cat;
      updateBmiNeedleAndBadge(bmi, cat);
    }
  });
});

// ============================================================================
// INITIALIZATION
// ============================================================================

window.addEventListener('DOMContentLoaded', () => {
  checkApiHealth();
  verifyActiveSession();
  setInterval(checkApiHealth, 15000); // Check API health every 15s
});
