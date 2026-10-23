// Add approved teacher accounts here. Use the verified Firebase email as the key
// and the institution ID whose learners this teacher may view as the value.
// This file is backend-only and must never be copied into frontend assets.
export const TEACHER_INSTITUTIONS = new Map([
  ['parwez4400@gmail.com', 'learneasy-pilot'],
]);

// Learners without an institution claim join the current pilot so its verified teacher can see their progress.
export const DEFAULT_LEARNER_INSTITUTION_ID = 'learneasy-pilot';
