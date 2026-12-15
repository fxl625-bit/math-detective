import assert from 'node:assert/strict';
import { APP_VERSION } from '@/lib/appVersion';
import { createDataSnapshot } from '@/lib/dataExport';
import { BACKUP_STORAGE_KEYS, parseBackup, restoreBackup, type StoragePort } from '@/lib/dataTransfer';
import { DEFAULT_GAME_STATE } from '@/lib/types';

const keys = BACKUP_STORAGE_KEYS;
const staleLesson = {
  lessonId: 'course-before-latest-answer', date: '2026-12-15', persistenceRevision: 7,
  currentStepIndex: 0, completed: false, steps: [
    { id: 'step-1', questionId: 'g1_01', type: 'answer_only', status: 'current', currentPhaseIndex: 0 },
    { id: 'step-2', questionId: 'g1_02', type: 'answer_only', status: 'locked', currentPhaseIndex: 0 },
  ],
};
const latestLesson = {
  ...staleLesson, persistenceRevision: 8, currentStepIndex: 1, steps: [
    { ...staleLesson.steps[0], status: 'completed' },
    { ...staleLesson.steps[1], status: 'current' },
  ],
};

function storage(seed: Record<string, string>) {
  const data = { ...seed };
  const port: StoragePort = {
    getItem: key => data[key] ?? null,
    setItem: (key, value) => { data[key] = value; },
    removeItem: key => { delete data[key]; },
  };
  return { data, port };
}

Object.defineProperty(globalThis, 'window', { value: globalThis, configurable: true });
Object.defineProperty(globalThis, 'navigator', {
  value: { userAgent: 'synthetic backup test', language: 'zh-CN' }, configurable: true,
});

function transfer(stateFields: Record<string, unknown>, mirror: string) {
  const state = { ...DEFAULT_GAME_STATE, ...stateFields };
  const source = storage({
    [keys.state]: JSON.stringify(state), [keys.todayLesson]: mirror,
    [keys.stateVersion]: '9', [keys.appVersion]: '2.6.9',
  });
  Object.defineProperty(globalThis, 'localStorage', { value: source.port, configurable: true });
  const before = { ...source.data };
  const backup = createDataSnapshot();
  const preview = parseBackup(JSON.stringify(backup));
  assert.deepEqual(source.data, before, 'export and preview leave the original device unchanged');

  const target = storage({
    [keys.state]: 'old target state', [keys.todayLesson]: JSON.stringify(staleLesson),
    [keys.stateVersion]: '8', [keys.appVersion]: '2.6.9', unrelated: 'preserve',
  });
  restoreBackup(preview, target.port);
  assert.equal(target.data[keys.state], JSON.stringify(state));
  assert.equal(backup.appVersion, APP_VERSION);
  assert.equal(target.data[keys.appVersion], APP_VERSION);
  assert.equal(target.data[keys.stateVersion], backup.stateVersion);
  assert.equal(target.data.unrelated, 'preserve');
  return { backup, preview, target };
}

for (const mirror of [JSON.stringify(staleLesson), '{broken compatibility copy']) {
  const result = transfer({ lastCommittedLesson: latestLesson, lessonPersistenceRevision: 8, version: 10 }, mirror);
  assert.deepEqual(result.backup.data.todayLesson, latestLesson);
  assert.equal(result.backup.stateVersion, '10');
  assert.equal(result.preview.completed, 1);
  assert.equal(result.backup.summary.completedLessons, 1);
  assert.deepEqual(JSON.parse(result.target.data[keys.todayLesson]), latestLesson);
}

const reset = transfer({ lessonGeneration: 2, lessonPersistenceRevision: 9, version: 10 }, JSON.stringify(staleLesson));
assert.equal(reset.backup.data.todayLesson, null);
assert.equal(reset.backup.stateVersion, '10');
assert.ok(!reset.backup.summary.dataKeys.includes('todayLesson'));
assert.equal(reset.target.port.getItem(keys.todayLesson), null, 'restoring a reset removes a target device\'s older lesson');
const resetAtTarget = JSON.parse(reset.target.data[keys.state]);
assert.equal(resetAtTarget.lessonGeneration, 2);
assert.equal(resetAtTarget.lessonPersistenceRevision, 9);

const legacy = transfer({}, JSON.stringify(staleLesson));
assert.deepEqual(legacy.backup.data.todayLesson, staleLesson);
assert.equal(legacy.backup.stateVersion, '9');
assert.deepEqual(JSON.parse(legacy.target.data[keys.todayLesson]), staleLesson);
console.log('PASS backup restores the primary lesson or reset and preserves legacy copies and version metadata');
