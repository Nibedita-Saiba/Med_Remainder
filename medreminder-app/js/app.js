// ═══════════════════════════════════════════
// app.js — Core App Logic
// Handles: navigation, dashboard, medicine
//          form (add/edit/delete), library
// ═══════════════════════════════════════════

// ── STORAGE KEYS ──
const MEDS_KEY  = 'mr_medicines';
const DOSES_KEY = 'mr_doses';

// ── ACTIVE STATE ──
let selectedColor = '#2a7d6f';
let editingId     = null;

// ─────────────────────────────────────────
// STORAGE HELPERS
// ─────────────────────────────────────────

/** Get all medicines from localStorage */
function getMeds() {
  return JSON.parse(localStorage.getItem(MEDS_KEY)) || [];
}

/** Save medicines array to localStorage */
function saveMeds(arr) {
  localStorage.setItem(MEDS_KEY, JSON.stringify(arr));
}

/** Get all dose records from localStorage */
function getDoses() {
  return JSON.parse(localStorage.getItem(DOSES_KEY)) || {};
}

/** Save dose records object to localStorage */
function saveDoses(obj) {
  localStorage.setItem(DOSES_KEY, JSON.stringify(obj));
}

/** Returns today's date as YYYY-MM-DD string */
function today() {
  return new Date().toISOString().slice(0, 10);
}

/** Unique key for each dose: medicineId_date_time */
function doseKey(medId, date, time) {
  return `${medId}_${date}_${time}`;
}

// ─────────────────────────────────────────
// NAVIGATION
// ─────────────────────────────────────────

/**
 * Switch between pages: dashboard, add, medicines, report
 * @param {string} name - page name
 */
function showPage(name) {
  // Hide all pages and deactivate all nav buttons
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  // Show chosen page and activate its nav button
  document.getElementById('page-' + name).classList.add('active');
  document.getElementById('nav-' + name).classList.add('active');

  // Render page-specific content
  if (name === 'dashboard') renderDashboard();
  if (name === 'medicines') renderLibrary();
  if (name === 'report')    renderReport();
  if (name === 'add' && !editingId) resetForm();
}

// ─────────────────────────────────────────
// GREETING
// ─────────────────────────────────────────

/** Update greeting text and date based on time of day */
function updateGreeting() {
  const h     = new Date().getHours();
  const greet = h < 12 ? 'Good morning! 👋'
              : h < 17 ? 'Good afternoon! ☀️'
              :           'Good evening! 🌙';

  document.getElementById('greetingText').textContent = greet;

  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('dateText').textContent =
    new Date().toLocaleDateString('en-IN', opts);
}

// ─────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────

/** Render today's dose schedule on the dashboard */
function renderDashboard() {
  updateGreeting();

  const meds  = getMeds();
  const doses = getDoses();
  const td    = today();
  const list  = document.getElementById('todayList');

  // Build flat list of today's doses sorted by time
  let todayDoses = [];
  meds.forEach(med => {
    med.times.forEach(t => {
      todayDoses.push({ med, time: t, key: doseKey(med.id, td, t) });
    });
  });
  todayDoses.sort((a, b) => a.time.localeCompare(b.time));

  // Update stats
  const total  = todayDoses.length;
  const taken  = todayDoses.filter(d => doses[d.key] === 'taken').length;
  const missed = todayDoses.filter(d => doses[d.key] === 'missed').length;
  const pct    = total ? Math.round((taken / total) * 100) : 0;

  document.getElementById('statTotal').textContent  = total;
  document.getElementById('statTaken').textContent  = taken;
  document.getElementById('statMissed').textContent = missed;
  document.getElementById('progressPct').textContent    = pct + '%';
  document.getElementById('progressFill').style.width   = pct + '%';

  // Show empty state if no medicines
  if (!todayDoses.length) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="es-icon">💊</div>
        <h3>No medicines today</h3>
        <p>Add medicines from the Add Medicine page</p>
      </div>`;
    return;
  }

  // Render each dose card
  list.innerHTML = todayDoses.map(d => {
    const status = doses[d.key];

    // Convert 24h time to 12h format
    const [hh, mm] = d.time.split(':');
    const h12 = ((+hh % 12) || 12) + ':' + mm + ' ' + (+hh >= 12 ? 'PM' : 'AM');

    // Status chip or action buttons
    const actions = status
      ? `<span class="status-chip ${status === 'taken' ? 'status-taken' : 'status-missed'}">
           ${status === 'taken' ? '✅ Taken' : '⚠️ Missed'}
         </span>`
      : `<div class="dose-actions">
           <button class="btn-taken"  onclick="markDose('${d.key}', 'taken')">✅ Taken</button>
           <button class="btn-missed" onclick="markDose('${d.key}', 'missed')">⚠️ Missed</button>
         </div>`;

    return `
      <div class="med-card">
        <div class="med-color-dot" style="background:${d.med.color}"></div>
        <div class="med-info">
          <div class="med-name">${d.med.name}</div>
          <div class="med-meta">${d.med.dosage}${d.med.notes ? ' · ' + d.med.notes : ''}</div>
        </div>
        <div class="med-time-badge">🕐 ${h12}</div>
        ${actions}
      </div>`;
  }).join('');
}

/**
 * Mark a dose as taken or missed
 * @param {string} key    - unique dose key
 * @param {string} status - 'taken' or 'missed'
 */
function markDose(key, status) {
  const doses  = getDoses();
  doses[key]   = status;
  saveDoses(doses);
  renderDashboard();

  const isTaken = status === 'taken';
  showToast(
    isTaken ? '✅ Great job!'      : '⚠️ Marked as missed',
    isTaken ? 'Dose marked as taken.' : 'This dose has been marked as missed.',
    !isTaken
  );
}

// ─────────────────────────────────────────
// ADD / EDIT MEDICINE FORM
// ─────────────────────────────────────────

/** Add a new time input row to the form */
function addTimeRow(value = '') {
  const row = document.createElement('div');
  row.className = 'time-row';
  row.innerHTML = `
    <input type="time" class="form-input" value="${value}"/>
    <button class="btn-remove-time" onclick="this.parentElement.remove()">✕</button>`;
  document.getElementById('timesContainer').appendChild(row);
}

// Colour picker click handler
document.getElementById('colorPicker').addEventListener('click', e => {
  const opt = e.target.closest('.color-opt');
  if (!opt) return;
  document.querySelectorAll('.color-opt').forEach(o => o.classList.remove('selected'));
  opt.classList.add('selected');
  selectedColor = opt.dataset.color;
});

/** Read form, validate, and save medicine to localStorage */
function saveMedicine() {
  const name      = document.getElementById('medName').value.trim();
  const dosage    = document.getElementById('medDosage').value.trim();
  const frequency = document.getElementById('medFrequency').value;
  const notes     = document.getElementById('medNotes').value.trim();
  const timeInputs = document.querySelectorAll('#timesContainer input[type="time"]');
  const times     = [...timeInputs].map(i => i.value).filter(Boolean);

  // Validation
  if (!name)          { showToast('⚠️ Required', 'Please enter a medicine name.', true);       return; }
  if (!dosage)        { showToast('⚠️ Required', 'Please enter the dosage.', true);             return; }
  if (!times.length)  { showToast('⚠️ Required', 'Please add at least one dose time.', true);  return; }

  const meds = getMeds();

  if (editingId) {
    // Update existing medicine
    const idx = meds.findIndex(m => m.id === editingId);
    if (idx !== -1) {
      meds[idx] = { ...meds[idx], name, dosage, frequency, times, notes, color: selectedColor };
    }
    showToast('✅ Updated', `${name} has been updated.`);
  } else {
    // Add new medicine
    meds.push({
      id: Date.now().toString(),
      name, dosage, frequency, times, notes,
      color: selectedColor
    });
    showToast('✅ Saved', `${name} has been added to your medicines.`);
  }

  saveMeds(meds);
  resetForm();
  showPage('medicines');
}

/** Reset form to blank state (for adding a new medicine) */
function resetForm() {
  editingId = null;
  document.getElementById('editId').value          = '';
  document.getElementById('medName').value          = '';
  document.getElementById('medDosage').value        = '';
  document.getElementById('medFrequency').value     = 'daily';
  document.getElementById('medNotes').value         = '';
  document.getElementById('timesContainer').innerHTML =
    `<div class="time-row"><input type="time" class="form-input" value="08:00"/></div>`;

  document.querySelectorAll('.color-opt').forEach(o => o.classList.remove('selected'));
  document.querySelector('.color-opt[data-color="#2a7d6f"]').classList.add('selected');
  selectedColor = '#2a7d6f';
  document.getElementById('formPageTitle').textContent = 'Add Medicine';
}

/**
 * Load medicine data into form for editing
 * @param {string} id - medicine ID
 */
function editMed(id) {
  const med = getMeds().find(m => m.id === id);
  if (!med) return;

  editingId = id;
  document.getElementById('medName').value      = med.name;
  document.getElementById('medDosage').value    = med.dosage;
  document.getElementById('medFrequency').value = med.frequency;
  document.getElementById('medNotes').value     = med.notes || '';

  // Populate time rows
  document.getElementById('timesContainer').innerHTML = '';
  med.times.forEach(t => addTimeRow(t));

  // Set colour
  document.querySelectorAll('.color-opt').forEach(o => o.classList.remove('selected'));
  const co = document.querySelector(`.color-opt[data-color="${med.color}"]`);
  if (co) co.classList.add('selected');
  selectedColor = med.color;

  document.getElementById('formPageTitle').textContent = 'Edit Medicine';
  showPage('add');
  document.getElementById('nav-add').classList.add('active');
}

/**
 * Delete a medicine after confirmation
 * @param {string} id - medicine ID
 */
function deleteMed(id) {
  if (!confirm('Are you sure you want to delete this medicine?')) return;
  const meds = getMeds().filter(m => m.id !== id);
  saveMeds(meds);
  renderLibrary();
  showToast('🗑️ Deleted', 'Medicine has been removed.');
}

// ─────────────────────────────────────────
// MY MEDICINES LIBRARY
// ─────────────────────────────────────────

/** Render the medicine library grid */
function renderLibrary() {
  const meds = getMeds();
  const grid = document.getElementById('libraryGrid');

  if (!meds.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="es-icon">📋</div>
        <h3>No medicines saved</h3>
        <p>Go to Add Medicine to get started</p>
      </div>`;
    return;
  }

  const freqLabel = { daily: 'Daily', alternate: 'Every other day', weekly: 'Weekly' };

  grid.innerHTML = meds.map(m => `
    <div class="lib-card">
      <div class="lib-color" style="background:${m.color}"></div>
      <div class="lib-info">
        <div class="lib-name">${m.name}</div>
        <div class="lib-detail">
          ${m.dosage} · ${freqLabel[m.frequency] || m.frequency}<br/>
          ⏰ ${m.times.map(formatTime).join(', ')}
          ${m.notes ? '<br/>📝 ' + m.notes : ''}
        </div>
      </div>
      <div class="lib-actions">
        <button class="btn-edit"   onclick="editMed('${m.id}')"   title="Edit">✏️</button>
        <button class="btn-delete" onclick="deleteMed('${m.id}')" title="Delete">🗑️</button>
      </div>
    </div>`).join('');
}

/**
 * Convert 24h time string to 12h format
 * @param {string} t - "HH:MM"
 * @returns {string} "H:MM AM/PM"
 */
function formatTime(t) {
  const [hh, mm] = t.split(':');
  return ((+hh % 12) || 12) + ':' + mm + ' ' + (+hh >= 12 ? 'PM' : 'AM');
}

// ─────────────────────────────────────────
// TOAST NOTIFICATIONS (in-app)
// ─────────────────────────────────────────

/**
 * Show an in-app toast message
 * @param {string}  title   - bold title text
 * @param {string}  body    - description text
 * @param {boolean} isError - red style if true
 */
function showToast(title, body, isError = false) {
  const container = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = 'toast' + (isError ? ' error' : '');
  t.innerHTML = `
    <div class="toast-icon">${isError ? '⚠️' : '✅'}</div>
    <div>
      <div class="toast-title">${title}</div>
      <div class="toast-body">${body}</div>
    </div>`;
  container.appendChild(t);

  // Auto-remove after 3.5 seconds
  setTimeout(() => {
    t.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => t.remove(), 300);
  }, 3500);
}

// ─────────────────────────────────────────
// INITIALISE APP
// ─────────────────────────────────────────
updateGreeting();
renderDashboard();
