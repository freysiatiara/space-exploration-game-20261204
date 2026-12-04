// The discovery log: every find is written down with its mission time,
// and the log is what the judge reads as proof the game was explored.

/** A fresh, empty log. */
export function createLog() {
  return [];
}

/** Append an entry. `kind` is 'info' | 'find' | 'warn' | 'win'. */
export function addLog(log, missionSeconds, text, kind) {
  const mm = String(Math.floor(missionSeconds / 60)).padStart(2, '0');
  const ss = String(Math.floor(missionSeconds % 60)).padStart(2, '0');
  log.push({ at: `${mm}:${ss}`, text, kind: kind || 'info' });
  if (log.length > 40) log.splice(0, log.length - 40);
}

/** The most recent entries, oldest first, for the HUD panel. */
export function recentLog(log, count) {
  return log.slice(-count);
}
