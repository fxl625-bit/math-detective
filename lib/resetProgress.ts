import { DEFAULT_GAME_STATE, DEFAULT_PARENT_REWARDS, type GameState } from './types';

export type ProgressReset = 'today' | 'learning' | 'all';

/** Build one snapshot; the caller persists it before notifying subscribers. */
export function resetProgress(state: GameState, scope: ProgressReset, now = new Date()): GameState {
  const lessonReset = {
    lastCommittedLesson: undefined,
    lessonPersistenceRevision: (state.lessonPersistenceRevision || 0) + 1,
    lessonGeneration: (Number.isSafeInteger(state.lessonGeneration) && (state.lessonGeneration || 0) >= 0 ? state.lessonGeneration! : 0) + 1,
    completedToday: 0,
    lastPlayDate: '',
  };
  if (scope === 'today') {
    return { ...state, ...lessonReset };
  }
  if (scope === 'all') {
    return {
      ...DEFAULT_GAME_STATE, ...lessonReset,
      parentRewards: DEFAULT_PARENT_REWARDS.map((reward, i) => ({ ...reward, id: `pr_default_${i}`, createdAt: now.toISOString() })),
      pointsWallet: state.pointsWallet,
      lastCheckinDate: state.lastCheckinDate,
      childProfileId: state.childProfileId,
      deviceId: state.deviceId,
    };
  }
  return {
    ...state, ...lessonReset,
    stars: 0, streak: 0, totalCompleted: 0, correctCount: 0, wrongCount: 0,
    answerAttempts: 0, attemptRecords: [], level: 1, badges: [], completedQuestions: [],
    mistakes: [], mistakeReviewAttempts: [], resumeCards: 1, lastStreakCheckDate: '', skillMistakes: {},
    learningEvents: [], learningDifficultyProgress: {}, needsReinforcementQueue: [],
    reviewExplanationViews: {}, mentalMathRecords: [], learnerProfile: undefined,
    weeklySnapshots: [], skillLevel: 1, usageStage: undefined,
    questionReviewDates: {}, questionReviewCounts: {},
  };
}
