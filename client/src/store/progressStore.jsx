// localStorage-based progress tracking — no backend needed

const key = (courseId) => `progress:${courseId}`;
const triesKey = (exerciseId) => `tries:${exerciseId}`;

export function getProgress(courseId) {
  try {
    const data = localStorage.getItem(key(courseId));
    return data ? JSON.parse(data) : { completed: [] };
  } catch {
    return { completed: [] };
  }
}

export function isCompleted(courseId, exerciseId) {
  return getProgress(courseId).completed.includes(exerciseId);
}

export function markComplete(courseId, exerciseId) {
  const prog = getProgress(courseId);
  if (!prog.completed.includes(exerciseId)) {
    prog.completed.push(exerciseId);
    localStorage.setItem(key(courseId), JSON.stringify(prog));
  }
}

export function getTries(exerciseId) {
  return parseInt(localStorage.getItem(triesKey(exerciseId)) || '0', 10);
}

export function incrementTries(exerciseId) {
  const t = getTries(exerciseId) + 1;
  localStorage.setItem(triesKey(exerciseId), String(t));
  return t;
}

export function resetTries(exerciseId) {
  localStorage.removeItem(triesKey(exerciseId));
}

// Mark a batch of exercise IDs as completed (used by Unlock All)
export function markAllComplete(courseId, exerciseIds) {
  const prog = getProgress(courseId);
  const set = new Set(prog.completed);
  exerciseIds.forEach(id => set.add(id));
  prog.completed = Array.from(set);
  localStorage.setItem(key(courseId), JSON.stringify(prog));
}

// Mark all exercises BEFORE exerciseId as completed (used by Start From Here)
export function markUpToComplete(courseId, exerciseId, allExerciseIds) {
  const idx = allExerciseIds.indexOf(exerciseId);
  if (idx <= 0) return; // already at first — nothing to unlock
  markAllComplete(courseId, allExerciseIds.slice(0, idx));
}

export function clearAllProgress() {
  const keys = Object.keys(localStorage);
  keys.forEach(k => {
    if (k.startsWith('progress:') || k.startsWith('tries:')) {
      localStorage.removeItem(k);
    }
  });
}

export function getCourseStats(courseId, chapters) {
  const { completed } = getProgress(courseId);
  const total = chapters.reduce((n, ch) => n + ch.exercises.length, 0);
  return { completed: completed.length, total, percent: total > 0 ? Math.round((completed.length / total) * 100) : 0 };
}
