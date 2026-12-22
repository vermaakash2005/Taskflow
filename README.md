# TASKFLOW — Ultimate Productivity Management Application

TASKFLOW is a fast, privacy-first task management and personal productivity workspace built with React, TypeScript, Vite, and Tailwind CSS. All tasks, subtasks, focus sessions, and notification logs are stored locally in IndexedDB and LocalStorage—no mandatory account registration or external APIs required.

## Key Features

- **Dashboard & Personalization**: Collapsible sidebar, time-of-day greeting, overview KPI cards, daily productivity progress ring, weekly velocity chart, 3 dashboard layouts (`Balanced`, `Focus`, `Compact`), Light/Dark/System themes, custom accent colors, and task density modes.
- **Advanced Task Management**: Full CRUD, duplicate, subtasks checklist, 4 priority levels (`Urgent`, `High`, `Medium`, `Low`), custom categories with icons and colors, start/due dates, recurring tasks (`Daily`, `Weekly`, `Monthly`, `Custom`), drag-and-drop + keyboard reordering, bulk actions, archiving, and Undo for deleted tasks.
- **Multiple Productivity Views**: `Dashboard`, `My Day`, `Upcoming`, `Inbox`, `Calendar` (Month & Week), `Kanban` (To Do / In Progress / Completed), `Focus & Eisenhower Matrix`, `Analytics`, and `Completed & Archive`.
- **Smart Notification & Alarm System**: Web Notifications API + Service Worker integration, custom per-task date/time reminders, 5 Web Audio API synthesized alarm tones (`Warm Chime`, `Crystal Bell`, `Soft Pulse`, `Focus Gong`, `Digital Alert`), snooze (`5m`, `10m`, `15m`, `30m`), pre-deadline alerts, overdue alerts, morning/evening summaries, and persistent deduplication keys.
- **Focus & Analytics**: Customizable Pomodoro timer linked directly to task time tracking, distraction-free Focus Mode overlay, 2x2 Eisenhower Matrix, daily streaks, transparent productivity score, and weekly/monthly reports.
- **Search, Filtering & Command Palette**: Instant search, multi-criteria filtering, sorting, saved custom filter presets, and `Ctrl/Cmd + K` Command Palette.
- **Data Management & PWA**: Offline-capable Progressive Web App (`vite-plugin-pwa`), JSON/CSV export, validated JSON/CSV import, full workspace backup & restore.

## Browser Notification & Timer Limitations

Standard browser JavaScript timers only run while the web app or installed PWA window is active. When a browser tab or application is completely closed, browser timers cannot guarantee OS-level wake-up alarms. TASKFLOW persists reminder deduplication keys in IndexedDB so missed reminders catch up cleanly on reopen without duplicates, and uses the Service Worker `showNotification` API where supported.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Running Tests & Verification

```bash
npx --yes tsx --test src/utils/taskLogic.test.ts
npm run lint
npm run build
```

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the project in [Vercel](https://vercel.com).
3. Use the default Vite build settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Deploy—no environment variables or backend databases are required.
