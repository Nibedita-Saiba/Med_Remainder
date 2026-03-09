// ═══════════════════════════════════════════
// report.js — Weekly Report Logic
// Handles: 7-day bar chart, adherence stats,
//          per-medicine breakdown
// ═══════════════════════════════════════════

/** Day name abbreviations (Sun=0 … Sat=6) */
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────

/**
 * Get the last 7 days as YYYY-MM-DD strings
 * Index 0 = 6 days ago, Index 6 = today
 * @returns {string[]}
 */
function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

/**
 * Choose a bar color based on adherence percentage
 * @param {number} pct       - 0–100
 * @param {number} scheduled - total doses that day
 * @returns {string} hex color
 */
function barColor(pct, scheduled) {
  if (scheduled === 0) return '#d1d5db';  // grey — no medicines that day
  if (pct >= 80)       return '#2e7d52';  // green — great adherence
  if (pct >= 50)       return '#d4822a';  // amber — partial
  return '#c05060';                        // rose  — poor adherence
}

// ─────────────────────────────────────────
// MAIN RENDER FUNCTION
// ─────────────────────────────────────────

/** Render the full weekly report page */
function renderReport() {
  const meds  = getMeds();
  const doses = getDoses();
  const days  = getLast7Days();
  const td    = today();

  renderDayGrid(meds, doses, days, td);
  renderBreakdown(meds, doses, days);
}

// ─────────────────────────────────────────
// DAY GRID (bar chart)
// ─────────────────────────────────────────

/**
 * Render the 7-day bar chart grid
 */
function renderDayGrid(meds, doses, days, td) {
  const gridEl = document.getElementById('reportGrid');

  gridEl.innerHTML = days.map(date => {
    // Count scheduled and taken doses for this day
    let scheduled = 0;
    let taken     = 0;

    meds.forEach(m => {
      m.times.forEach(t => {
        scheduled++;
        if (doses[doseKey(m.id, date, t)] === 'taken') taken++;
      });
    });

    const pct     = scheduled ? Math.round((taken / scheduled) * 100) : 0;
    const dd      = new Date(date + 'T00:00:00');
    const isToday = date === td;
    const color   = barColor(pct, scheduled);

    return `
      <div class="day-col${isToday ? ' today' : ''}">
        <div class="day-name">${DAY_NAMES[dd.getDay()]}</div>
        <div class="day-date">${dd.getDate()}</div>
        <div class="day-bar-wrap">
          <div class="day-bar-fill" style="height:${pct}%; background:${color}"></div>
        </div>
        <div class="day-pct">${scheduled ? pct + '%' : '—'}</div>
      </div>`;
  }).join('');
}

// ─────────────────────────────────────────
// PER-MEDICINE BREAKDOWN
// ─────────────────────────────────────────

/**
 * Render per-medicine stats and update summary cards
 */
function renderBreakdown(meds, doses, days) {
  const breakdownEl = document.getElementById('reportBreakdown');

  // Handle no medicines case
  if (!meds.length) {
    breakdownEl.innerHTML = `
      <p style="color:var(--muted); font-weight:700; text-align:center; padding:20px;">
        No medicines to show. Add some medicines first!
      </p>`;
    updateSummaryCards(0, 0, 0);
    return;
  }

  // Calculate stats per medicine
  let totalScheduled = 0;
  let totalTaken     = 0;
  let totalMissed    = 0;

  const rows = meds.map(med => {
    let scheduled = 0;
    let taken     = 0;
    let missed    = 0;

    days.forEach(date => {
      med.times.forEach(t => {
        scheduled++;
        const status = doses[doseKey(med.id, date, t)];
        if (status === 'taken')  taken++;
        if (status === 'missed') missed++;
      });
    });

    // Accumulate totals
    totalScheduled += scheduled;
    totalTaken     += taken;
    totalMissed    += missed;

    const adherenceRate = scheduled ? Math.round((taken / scheduled) * 100) : 0;

    return `
      <div class="breakdown-row">
        <div class="br-dot" style="background:${med.color}"></div>
        <div class="br-name">
          ${med.name}
          <br/>
          <span style="font-size:0.78rem; color:var(--muted); font-weight:600">${med.dosage}</span>
        </div>
        <div class="br-stats">
          <div class="br-stat">
            <div class="br-stat-num" style="color:var(--green)">${taken}</div>
            <div class="br-stat-label">Taken</div>
          </div>
          <div class="br-stat">
            <div class="br-stat-num" style="color:var(--rose)">${missed}</div>
            <div class="br-stat-label">Missed</div>
          </div>
          <div class="br-stat">
            <div class="br-stat-num" style="color:var(--teal)">${adherenceRate}%</div>
            <div class="br-stat-label">Rate</div>
          </div>
        </div>
      </div>`;
  });

  breakdownEl.innerHTML = rows.join('');
  updateSummaryCards(totalScheduled, totalTaken, totalMissed);
}

// ─────────────────────────────────────────
// SUMMARY STAT CARDS
// ─────────────────────────────────────────

/**
 * Update the 4 summary stat cards at the top of the report
 * @param {number} scheduled
 * @param {number} taken
 * @param {number} missed
 */
function updateSummaryCards(scheduled, taken, missed) {
  const overallPct = scheduled
    ? Math.round((taken / scheduled) * 100)
    : null;

  document.getElementById('rStatScheduled').textContent = scheduled;
  document.getElementById('rStatTaken').textContent     = taken;
  document.getElementById('rStatMissed').textContent    = missed;
  document.getElementById('rStatPct').textContent       = overallPct !== null
    ? overallPct + '%'
    : '—';
}
