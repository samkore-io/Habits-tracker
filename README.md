# Habits-tracker
# Study Tracker

A small, dependency-free study tracker. Mark the days you studied each subject, set a monthly goal per subject, and see progress, streaks, weekly totals and a ranking.

## Run

Open `index.html` in a browser, or serve the folder:

```
npx serve .
```

## Deploy on GitHub Pages

Push the files to a repo, then go to Settings > Pages and select the `main` branch, root folder.

## Notes

- Data is stored in your browser's `localStorage`, so it stays on your device.
- Weeks are 7-day blocks starting on the 1st of the month.
- Streak counts consecutive days with at least one subject completed.
