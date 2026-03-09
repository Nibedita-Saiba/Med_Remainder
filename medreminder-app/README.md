# MedReminder — Your Daily Medicine Companion

A clean, accessible web app for patients, elderly people, and caregivers to track medicines, receive reminders, and view weekly health reports.

---

## 📁 Project Structure

```
medreminder-app/
├── index.html          ← Main HTML (all pages in one file)
├── css/
│   └── style.css       ← All styles & responsive layout
├── js/
│   ├── app.js          ← Core logic: navigation, dashboard, form, library
│   ├── reminder.js     ← Browser notification system
│   └── report.js       ← Weekly report rendering
├── assets/
│   └── icon.png        ← App icon (add your own 192×192px PNG)
└── README.md
```

---

## 🚀 How to Run Locally (VS Code)

1. Open the `medreminder-app` folder in VS Code
2. Install the **Live Server** extension (by Ritwick Dey)
3. Right-click `index.html` → **Open with Live Server**
4. App opens at `http://127.0.0.1:5500`

---

## 🌐 How to Deploy (GitHub Pages)

1. Push this folder to a GitHub repository
2. Go to repo **Settings → Pages**
3. Set Source to `main` branch, `/ (root)` folder
4. Click **Save** — live in ~60 seconds at:
   `https://YOUR-USERNAME.github.io/medreminder-app`

---

## ✨ Features

- ✅ Add medicine with name, dosage, frequency, times, colour tag, notes
- ✅ Dashboard with today's schedule sorted by time
- ✅ Mark doses as Taken or Missed
- ✅ Daily progress bar
- ✅ Browser push notification reminders (checks every minute)
- ✅ My Medicines library with edit and delete
- ✅ Weekly Report — 7-day bar chart + per-medicine adherence stats
- ✅ All data saved in browser localStorage (no server needed)
- ✅ Fully responsive — works on mobile, tablet, desktop

---

## 🔮 Version 2 Ideas

- Firebase Auth for user accounts
- Cloud sync with Firestore
- PWA / install as phone app
- SMS alerts via Twilio
- Caregiver shared view
- PDF export of weekly report
