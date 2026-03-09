// ═══════════════════════════════════════════
// reminder.js — Browser Notification System
// Handles: permission request, time checking,
//          firing notifications every minute
// ═══════════════════════════════════════════

// ─────────────────────────────────────────
// PERMISSION BANNER
// ─────────────────────────────────────────

/**
 * Show or hide the notification permission banner
 * based on current browser permission status
 */
function updatePermBanner() {
  const banner = document.getElementById('permBanner');
  if (Notification.permission === 'granted') {
    banner.classList.add('hidden');
  } else {
    banner.classList.remove('hidden');
  }
}

/**
 * Request browser notification permission from the user.
 * Called when they click "Enable Reminders" button.
 */
function requestNotifPermission() {
  Notification.requestPermission().then(permission => {
    updatePermBanner();
    if (permission === 'granted') {
      showToast('🔔 Enabled!', 'You will now receive medicine reminders.');
    } else {
      showToast('⚠️ Blocked', 'Please allow notifications in your browser settings.', true);
    }
  });
}

// ─────────────────────────────────────────
// REMINDER CHECKER
// ─────────────────────────────────────────

/**
 * Check current time against all scheduled medicine times.
 * Fires a browser notification + in-app toast if a match is found.
 * Runs every 60 seconds via setInterval (see bottom of file).
 *
 * Uses sessionStorage to prevent duplicate alerts within the same session.
 */
function checkReminders() {
  // Do nothing if notifications are not permitted
  if (Notification.permission !== 'granted') return;

  const meds  = getMeds();
  const doses = getDoses();

  // Get current time as "HH:MM" (padded)
  const now     = new Date();
  const hh      = String(now.getHours()).padStart(2, '0');
  const mm      = String(now.getMinutes()).padStart(2, '0');
  const timeStr = hh + ':' + mm;
  const td      = today();

  meds.forEach(med => {
    med.times.forEach(scheduledTime => {

      // Only fire if current time matches scheduled time
      if (scheduledTime !== timeStr) return;

      const key     = doseKey(med.id, td, scheduledTime);
      const sentKey = 'notif_' + key;

      // Skip if already marked taken/missed OR already notified this session
      if (doses[key] || sessionStorage.getItem(sentKey)) return;

      // Mark as notified so we don't repeat within same minute
      sessionStorage.setItem(sentKey, '1');

      // Fire browser push notification
      const notif = new Notification(`💊 Time for ${med.name}`, {
        body: `Take ${med.dosage} now.${med.notes ? ' (' + med.notes + ')' : ''}`,
        icon: 'assets/icon.png',
        badge: 'assets/icon.png'
      });

      // Clicking the notification focuses the app window
      notif.onclick = () => {
        window.focus();
        showPage('dashboard');
      };

      // Also show in-app toast reminder
      showToast(
        `💊 Reminder`,
        `Time to take ${med.name} — ${med.dosage}`
      );
    });
  });
}

// ─────────────────────────────────────────
// INITIALISE REMINDERS
// ─────────────────────────────────────────

// Show/hide permission banner on load
updatePermBanner();

// Check immediately on page load (catches exact-minute loads)
checkReminders();

// Then check every 60 seconds
setInterval(checkReminders, 60 * 1000);
