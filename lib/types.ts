// v2.9.1: Curriculum type re-exports (actual types defined in lib/curriculum/types.ts)
export type {
  SkillId,
  CurriculumProfile,
  LearnerProfile,
  TextbookEdition,
  Semester,
  SemesterProgress,
  MasteryStatus,
  SkillMastery,
  UsageStage,
  DifficultyDistribution,
  DailyDifficultyPlan,
  CurriculumAnnotation,
  KnowledgePoint,
  AssessmentTier,
  DifficultyProfile,
  ReasoningFrame,
  CurriculumSkill,
  ReadingSkill,
  TrainingMode,
  TrainingPreferences,
  CalibrationCategory,
  CalibrationQuestion,
  SkillSupplyInfo,
} from './curriculum/types';

// ========== 年级与领域 ==========

export type ProblemType =
  | 'basic_arithmetic'
  | 'multi_step'
  | 'information_check'
  | 'planting_problem'
  | 'age_problem'
  | 'shape_counting'
  | 'pattern'              // v2.6.7: 规律题
  | 'sequence_arithmetic'  // v2.7: 等差数列题
  | 'ratio_distribution'
  | 'logic_ranking'
  | 'logic_truth'
  | 'logic_ordering'
  | 'unknown';

export interface RankingAnswer {
  first: string;
  second?: string;
  third?: string;
  fourth?: string;
  fifth?: string;
  order?: string[];
}

export interface Statement {
  speaker: string;
  text: string;
  means: string;
}

export interface SolutionStepDetailed {
  stepTitle: string;
  explanation: string;
  /** v2.6.7: 该步骤是否直接暴露最终答案（答题前默认隐藏） */
  revealsAnswer?: boolean;
}

export type AnswerType =
  | 'number'                    // 数字答案：11, 79
  | 'text'                      // 文本答案："小华"
  | 'money'                     // v2.11.0: 金额答案（人民币等）
  | 'ranking'                   // 排序答案：完整排序选择
  | 'multi_answer'              // 多答案：两个或多个输入框
  | 'choice'                    // 选择题：点击选项
  | 'expression'                // 表达式：要求输入算式
  | 'not_enough_information';   // 信息不足：无法计算

/** v2.7: 多答案题的子答案定义 */
export interface SubAnswer {
  id: string;              // "term20" / "sum20"
  label: string;           // "第20个数" / "前20个数的和"
  answer: number | string; // 79 / 820
  unit?: string;           // "个" / "人"
}

/** v2.6.6: 排名选择题选项 */
export interface RankingOption {
  id: string;
  label: string;
  order: string[];
  correct: boolean;
}

/** v2.6.6: 分层提示等级 */
export type HintLevel = 'light' | 'medium' | 'full';

/** v2.6.6: 结构化分层提示 */
export interface StructuredHints {
  light: string;
  medium?: string;
  fullSteps?: SolutionStepDetailed[];
}

export type GradeBand = 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'OlympiadIntro';

export type MathDomain =
  | 'addition_subtraction'
  | 'multiplication_division'
  | 'comparison'
  | 'money'
  | 'time'
  | 'measurement'
  | 'geometry'
  | 'fractions'
  | 'decimals'
  | 'percent'
  | 'ratio'
  | 'equation_thinking'
  | 'pattern'
  | 'logic_reasoning'
  | 'word_problem_reading';

export type CognitiveSkill =
  | 'find_numbers'
  | 'find_keywords'
  | 'remove_noise'
  | 'understand_question'
  | 'choose_operation'
  | 'find_compare_numbers'
  | 'spot_extra_info'
  | 'spot_missing_info'
  | 'build_model'
  | 'multi_step_reasoning'
  | 'estimate'
  | 'explain_reasoning';

export type OperationType =
  | 'addition'
  | 'subtraction'
  | 'multiplication'
  | 'division'
  | 'mixed'
  | 'comparison'
  | 'fraction'
  | 'decimal'
  | 'geometry'
  | 'logic'
  | 'ratio';

// ========== 统一题型体系 (v2.6 P0修复) ==========

/** 关卡/教学目标类型 */
export type LessonType =
  | 'number_clue'           // 找到数字线索
  | 'add_sub_action'        // 找到动作线索（加减）
  | 'compare_more_less'     // 比较多少线索
  | 'equal_groups_intro'    // 几个一样多
  | 'times_intro'           // 认识倍
  | 'guarantee_worst_case'  // 保证问题/最坏情况/抽屉原理
  | 'irrelevant_info'       // 识别多余信息
  | 'logic_reasoning'       // 逻辑推理（排序/排除/判断）
  | 'planting_interval'     // 植树/间隔问题
  | 'geometry_count';       // 图形计数

/** 关键词类型 */
export type KeywordType =
  | 'add_action'            // 增加：来了、又来了、加入等
  | 'subtract_action'       // 减少：走了、吃掉、用掉等
  | 'compare'               // 比较：比……多、比……少、差几
  | 'equal_groups'          // 一样多的份：每份、每组、每人
  | 'times_intro'           // 倍：倍、几倍
  | 'guarantee_worst_case'  // 保证/最坏情况：至少、保证、一定
  | 'number_extract'        // 数字线索：题干中明确出现数字
  | 'logic_condition'        // 逻辑条件：不是、比谁快、排第几
  | 'irrelevant_info';      // 多余信息：年龄、颜色、编号等

/** 数字角色分类 */
export type NumberRole = 'useful_number' | 'background_number' | 'irrelevant_number';

// LessonType -> LessonStepType 映射
export const LESSON_TYPE_TO_STEP_TYPE: Record<LessonType, LessonStepType> = {
  number_clue: 'find_numbers',
  add_sub_action: 'find_action_words',
  compare_more_less: 'find_compare_numbers',
  equal_groups_intro: 'find_compare_numbers',
  times_intro: 'find_compare_numbers',
  guarantee_worst_case: 'find_action_words',  // 独立关卡类型
  irrelevant_info: 'spot_extra_info',
  logic_reasoning: 'full_solve',              // 独立推理关卡
  planting_interval: 'full_solve',
  geometry_count: 'full_solve',
};

// 每种 lessonType 允许的 keywordType
export const ALLOWED_KEYWORD_TYPES: Record<LessonType, KeywordType[]> = {
  number_clue: ['number_extract'],
  add_sub_action: ['add_action', 'subtract_action'],
  compare_more_less: ['compare', 'number_extract'],
  equal_groups_intro: ['equal_groups'],
  times_intro: ['times_intro'],
  guarantee_worst_case: ['guarantee_worst_case'],
  irrelevant_info: ['irrelevant_info', 'number_extract'],
  logic_reasoning: ['logic_condition'],
  planting_interval: ['number_extract'],
  geometry_count: ['number_extract'],
};

// 每种 lessonType 禁止的 keywordType
export const FORBIDDEN_KEYWORD_TYPES: Record<LessonType, KeywordType[]> = {
  number_clue: ['logic_condition', 'guarantee_worst_case', 'times_intro'],
  add_sub_action: ['guarantee_worst_case', 'times_intro', 'compare', 'equal_groups', 'logic_condition'],
  compare_more_less: ['guarantee_worst_case', 'times_intro', 'logic_condition'],
  equal_groups_intro: ['guarantee_worst_case', 'add_action', 'subtract_action'],
  times_intro: ['guarantee_worst_case', 'add_action', 'subtract_action', 'logic_condition'],
  guarantee_worst_case: ['add_action', 'subtract_action', 'times_intro', 'compare'],
  irrelevant_info: ['guarantee_worst_case', 'logic_condition'],
  logic_reasoning: ['number_extract', 'add_action', 'subtract_action', 'times_intro'],
  planting_interval: ['guarantee_worst_case', 'logic_condition'],
  geometry_count: ['guarantee_worst_case', 'logic_condition'],
};

// ========== 错误类型 ==========

export type ErrorType =
  | 'number_missing'
  | 'keyword_missing'
  | 'operation_wrong'
  | 'equation_wrong'
  | 'answer_wrong'
  | 'noise_wrong'
  | 'unit_missing'
  | 'meaning_wrong';

// ========== 题目可视化 ==========

export interface QuestionVisual {
  itemName: string;
  itemEmoji: string;
  unit: string;
  scene: string;
}

// ========== v2.11.0: Answer Schema System ==========

/** 答案选项 */
export interface AnswerOption {
  id: string;
  label: string;
  value: string | number;
}

/** 多字段答案的单个字段 */
export interface AnswerField {
  id: string;
  label: string;
  kind: 'integer' | 'decimal' | 'fraction' | 'ratio' | 'percent' | 'text';
  unit?: string;
  min?: number;
  max?: number;
}

/**
 * 统一答案模式 — 控制答案输入控件的渲染和校验。
 * stepType 控制学习流程，answerSchema 控制答案界面。两者不得混用。
 */
export type AnswerSchema =
  | { kind: 'integer'; min?: number; max?: number; allowNegative?: boolean }
  | { kind: 'decimal'; decimalPlaces?: number; unit?: string; min?: number; max?: number }
  | { kind: 'fraction' | 'ratio' | 'percent' }
  | { kind: 'fraction' | 'ratio' | 'percent' }
  | { kind: 'money'; currency: 'CNY'; inputMode: 'yuan_jiao' | 'decimal_yuan'; allowEquivalentFormats: boolean }
  | { kind: 'choice'; options: AnswerOption[]; multiple: boolean }
  | { kind: 'multi_field'; fields: AnswerField[] }
  | { kind: 'comparison_symbol'; options: ('>' | '<' | '=')[] }
  | { kind: 'expression' }
  | { kind: 'text'; acceptedAnswers: string[] }
  | { kind: 'not_enough_information' }
  | { kind: 'ordering'; itemIds: string[] };

// ========== 题目 ==========

export interface KeywordItem {
  word: string;
  type: 'add' | 'subtract' | 'multiply' | 'divide';
}

/** 题目校验结果 */
export interface QuestionValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  questionId: string;
  lessonType: LessonType | null;
  keywordType: KeywordType | null;
  grade: GradeBand;
}

export interface Question {
  questionVersion?: string;
  id: string;
  gradeBand: GradeBand;
  domain: MathDomain;
  cognitiveSkills: CognitiveSkill[];
  text: string;
  numbers: number[];
  keywords: KeywordItem[];
  noisePhrases: string[];
  usefulPhrases: string[];
  questionMeaningOptions: string[];
  correctMeaning: string;
  /** Choice asks learners to select an interpretation; direct presents no pre-answer meaning options. */
  questionMeaningMode?: 'choice' | 'direct';
  operation: OperationType;
  equation: string;
  answer: number | string;
  answerSentence: string;
  explanation: string;
  solutionSteps: string[];
  hints: string[];
  /** v2.6.6: 结构化分层提示（替代 hints 数组用于逻辑题） */
  structuredHints?: StructuredHints;
  difficulty: 1 | 2 | 3 | 4 | 5;
  category: 'addition' | 'subtraction' | 'multiplication' | 'division' | 'mixed';
  visualKey: string;
  requiresAnswer: boolean;
  stepCompatibility?: LessonStepType[];
  isExtendedThinking?: boolean;
  extraNumbers?: number[];
  isInsufficient?: boolean;
  gradeFriendlyEquation?: Partial<Record<GradeBand, string>>;
  /** v2.6 P0修复：统一题型分类 */
  lessonType?: LessonType;
  /** v2.6 P0修复：关键词类型 */
  keywordType?: KeywordType;
  /** v2.6 P0修复：案件编号 */
  caseId?: string;
  /** v2.6 P0修复：关卡编号 */
  levelId?: string;
  /** v2.6 P0修复：故事标题 */
  storyTitle?: string;
  /** v2.6.5: 题型分类 */
  problemType?: ProblemType;
  /** v2.6.5: 是否需要列算式（逻辑题/排序题不需要） */
  requiresEquation?: boolean;
  /** v2.6.5: 答案类型 */
  answerType?: AnswerType;
  /** v2.11.0: 统一答案模式 — 控制交互控件与校验 */
  answerSchema?: AnswerSchema;
  /** v2.6.5: 场景类型 */
  sceneType?: string;
  /** v2.6.5: 主题标签 */
  themeTags?: string[];
  /** v2.6.5: 逻辑排序题人物列表 */
  people?: string[];
  /** v2.6.5: 逻辑排序题陈述 */
  statements?: Statement[];
  /** v2.6.5: 排序答案 */
  correctRanking?: RankingAnswer;
  /** v2.6.6: 排名选择题选项 */
  rankingOptions?: RankingOption[];
  /** v2.6.5: 详细解题步骤 */
  solutionStepsDetailed?: SolutionStepDetailed[];
  /** v2.7: 多答案题的子答案列表 */
  subAnswers?: SubAnswer[];
  /** v2.8.1 */
  hasNoiseText?: boolean;
  hasIrrelevantNumbers?: boolean;
  irrelevantNumbers?: Array<{ value: number | string; phrase: string; reason: string; }>;
  usefulNumbers?: Array<{ value: number | string; phrase: string; role: string; }>;
  qualityStatus?: 'pass' | 'fail' | 'unsafe' | 'needs_review';
  // v2.9.0: Curriculum annotation
  skillIds?: string[];
  curriculumGrade?: number;
  curriculumSemester?: 'upper' | 'lower' | 'both';
  isReview?: boolean;
  isStretch?: boolean;
  prerequisiteSkills?: string[];
  // v2.9.1: Assessment tier (textbook/practice/test/challenge)
  assessmentTier?: 'textbook' | 'practice' | 'test' | 'challenge';
  // v2.9.1: Six-dimensional difficulty profile
  difficultyProfile?: {
    knowledgeLevel: 1 | 2 | 3 | 4 | 5;
    readingLoad: 1 | 2 | 3 | 4 | 5;
    relationComplexity: 1 | 2 | 3 | 4 | 5;
    informationNoise: 1 | 2 | 3 | 4 | 5;
    reasoningSteps: 1 | 2 | 3 | 4 | 5;
    transferLevel: 1 | 2 | 3 | 4 | 5;
  };
  // v2.9.1: Structured reasoning framework
  reasoningFrame?: {
    knownFacts: Array<{
      text: string;
      quantity?: number | string;
      unit?: string;
      object?: string;
      role: string;
    }>;
    targetQuestion: {
      text: string;
      targetQuantity: string;
      targetUnit?: string;
      questionType: string;
    };
    plan: {
      firstStep: string;
      secondStep?: string;
      thirdStep?: string;
      operationReason: string;
    };
    check: {
      answeredTarget: boolean;
      unitCorrect: boolean;
      resultReasonable: boolean;
    };
  };
  // v2.9.1: Whether question requires explicit planning step
  requiresPlan?: boolean;
  // v2.9.1: Whether this is a two-step problem
  isTwoStep?: boolean;
  // v2.9.1: True math curriculum skills (subset of skillIds, excluding reading/lesson skills)
  curriculumSkillIds?: string[];
}

// ========== 关卡阶段 ==========

export type StepPhase =
  // Legacy phases (kept for backward compat)
  | 'read'
  | 'find_numbers'
  | 'find_keywords'
  | 'remove_noise'
  | 'simulation'
  | 'choose_operation'
  | 'build_equation'
  | 'answer'
  | 'explain'
  | 'find_compare_numbers'
  | 'spot_extra_info'
  | 'spot_missing_info'
  | 'understand_clues'
  | 'logic_elimination'
  | 'ranking_answer'
  | 'completed'
  // v2.9.1: Three-question method (三问法) phases
  | 'known_facts'     // ① 题目告诉了我们什么？
  | 'target'          // ② 题目让我们干什么？
  | 'plan'            // ③ 我准备怎么做？
  | 'check'           // ④ 我的答案回答了问题吗？

export type LessonStepType =
  | 'find_numbers'
  | 'find_action_words'
  | 'simulation'
  | 'remove_noise'
  | 'full_solve'
  | 'find_compare_numbers'
  | 'spot_extra_info'
  | 'spot_missing_info'
  | 'answer_only';  // v2.11.0: Simple answer step, replaces full_solve degradation

export const STEP_DEFAULT_PHASES: Record<LessonStepType, StepPhase[]> = {
  find_numbers: ['answer', 'explain'],
  find_action_words: ['answer', 'explain'],
  simulation: ['answer', 'explain'],
  remove_noise: ['answer', 'explain'],
  full_solve: ['answer', 'explain'],
  find_compare_numbers: ['answer', 'explain'],
  spot_extra_info: ['answer', 'explain'],
  spot_missing_info: ['answer', 'explain'],
  answer_only: ['answer', 'explain'],
};

export interface LessonStep {
  id: string;
  type: LessonStepType;
  title: string;
  description: string;
  questionId: string;
  phases: StepPhase[];
  currentPhaseIndex: number;
  status: 'locked' | 'current' | 'completed';
  requiresAnswer: boolean;
  /** v2.8.4: 幂等积分标记 — 若已发奖励则不重复加分 */
  awardedStars?: number;
  awardedAt?: string;
  role?: 'due_review' | 'current_concept' | 'same_skill_variant' | 'application' | 'stretch' | 'olympiad';
  skill?: string;
  method?: string;
  tier?: 'tier1' | 'tier2' | 'tier3';
  questionInstanceId?: string;
  settingSnapshot?: Partial<LearningSettings>;
  solving?: import('./independentSolving').SolvingEvidence;
  transfer?: {
    questionId: string;
    questionInstanceId: string;
    parentQuestionInstanceId: string;
    status: 'pending' | 'answering' | 'correct' | 'deferred';
    solving: import('./independentSolving').SolvingEvidence;
    unavailableReason?: string;
  };
  resolvedAt?: string;
  nextReviewAt?: string;
  helpFeedback?: { taskId: string; feedback: string; scaffold?: string; correct: boolean };
}

export interface TodayLesson {
  date: string;
  steps: LessonStep[];
  currentStepIndex: number;
  completed: boolean;
  caseStoryId?: string;
  lessonId?: string;
  lessonSignature?: string;
  contentVersion?: string;
  persistenceRevision?: number;
  settingSnapshot?: LearningSettings;
  /** New curriculum planner's honest six-slot completion accounting. */
  requestedCore?: number;
  actualCore?: number;
  coreGapReasons?: string[];
  coreSelectionNotes?: string[];
  unitSource?: 'manual' | 'default_for_grade' | 'unknown';
  /** v2.6.3: 完成时间 */
  completedAt?: string;
  /** v2.6.3: 奖励是否已发放（防重复加星） */
  rewardClaimed?: boolean;
  /** v2.6.3: 奖励弹窗是否已展示（防重复弹） */
  rewardShown?: boolean;
  /** v2.6.3: 奖励发放时间 */
  rewardClaimedAt?: string;
  /** v2.6.3: 奖励弹窗展示时间 */
  rewardShownAt?: string;
  /** v2.8.2: state machine transition tracking */
  lastTransitions?: Array<{
    at: string;
    fromStepIndex: number;
    toStepIndex: number;
    fromPhaseIndex: number;
    toPhaseIndex: number;
    action: string;
    questionId: string;
    reason?: string;
  }>;
  /** v2.8.2: loop detected flag */
  _loopDetected?: boolean;
  /** v2.9.1: Diagnostic metadata */
  _diagnostics?: {
    generatedByVersion?: string;
    generatorVersion?: number;
    curriculumSnapshot?: {
      grade: number;
      semester: string;
      semesterProgress?: string;
      usageStage: number;
      currentDifficultyLevel: number;
      singleDigitLimit: number;
    };
    learnerProfileSnapshot?: {
      totalCompleted: number;
      recentAccuracy: number;
      currentDifficultyLevel: number;
    };
    fallbackUsed?: boolean;
    fallbackReason?: string;
    stepDegradedCount?: number;
    fullSolveFallbackCount?: number;
    incompatibleQuestionCount?: number;
  };

}

// ========== 错题记录 ==========

export interface MistakeRecord {
  questionId: string;
  questionText: string;
  myAnswer: number | string;
  correctAnswer: number | string;
  errorType: string;
  date: string;
  retriedCorrect: boolean;
  /** Stable source question instance, when the mistake came from a lesson event. */
  instanceId?: string;
  reviewStatus?: 'open' | 'corrected';
  correctedAt?: string;
  questionSnapshot?: {
    id: string;
    gradeBand?: Exclude<GradeBand, 'OlympiadIntro'>;
    text: string;
    answer: number | string;
    answerType: 'number';
    answerSchema?: AnswerSchema;
    answerSentence?: string;
    explanation?: string;
  };
}

export type PointCategory = 'chores' | 'school' | 'homework' | 'other';
export type PointEntryType = 'checkin' | 'perfect_lesson' | 'parent_grant' | 'mistake_review' | 'redemption' | 'redemption_refund';

/** Integer half-point accounting: 2 units equal 1 user-visible point. */
export interface PointEntry {
  id: string;
  actionId: string;
  type: PointEntryType;
  unitsDelta: number;
  createdAt: string;
  category?: PointCategory;
  note?: string;
  referenceId?: string;
  rewardName?: string;
}

export interface PointRedemption {
  id: string;
  actionId: string;
  rewardName: string;
  unitsCost: 30;
  requestedAt: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  resolvedAt?: string;
}

export interface PointsWallet {
  schemaVersion: 1;
  initializedAt: string;
  ledger: PointEntry[];
  redemptions: PointRedemption[];
}

export interface MistakeReviewAttempt {
  id: string;
  recordId: string;
  questionId: string;
  actionId: string;
  answer: string | Record<string, string>;
  correct: boolean;
  submittedAt: string;
  pointsDeltaUnits: number;
}

// ========== 徽章 ==========

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: string;
}

// ========== 奖励 ==========

export interface Reward {
  id: string;
  name: string;
  description: string;
  cost: number;
  icon: string;
  type: 'parent' | 'virtual';
}

// ========== 家长自定义奖励 ==========

export interface ParentReward {
  id: string;
  name: string;
  description: string;
  cost: number;
  icon: string;
  enabled: boolean;
  createdAt: string;
}

export interface RewardRedemption {
  id: string;
  rewardId: string;
  rewardName: string;
  starsSpent: number;
  redeemedAt: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

// ========== 家长验证记录 ==========

export interface ParentGateAttempt {
  id: string;
  attemptedAt: string;
  question: string;
  inputAnswer: string;
  correct: boolean;
  reason: 'wrong_answer' | 'empty_answer' | 'cancelled' | 'success';
}

// ========== 虚拟奖励 ==========

export interface VirtualReward {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockCondition: string;
  category: 'badge' | 'decoration' | 'treasure' | 'streak';
}

export const DEFAULT_PARENT_REWARDS: Omit<ParentReward, 'id' | 'createdAt'>[] = [
  {
    name: '让爸爸妈妈陪自己玩10分钟',
    description: '兑换后请找爸爸妈妈确认',
    cost: 50,
    icon: '🎮',
    enabled: true,
  },
  {
    name: '获得一张小贴纸',
    description: '由家长线下发放',
    cost: 80,
    icon: '⭐',
    enabled: true,
  },
  {
    name: '周末亲子活动一次',
    description: '由家长决定具体活动',
    cost: 200,
    icon: '🎪',
    enabled: true,
  },
];

// ========== 明日预告 ==========

export interface TomorrowLessonPreview {
  date: string;
  stepCount: number;
  stepTypes: LessonStepType[];
  difficultyRange: { min: number; max: number };
  gradeBand: GradeBand;
  sampleQuestionPreview: string;
  estimatedStars: number;
}

// ========== 家长设置 ==========

export interface ParentSettings {
  gradeBand: GradeBand;
  dailyGoal: number;
  maxDifficulty: number;
  // v2.9.0: Curriculum settings
  textbookEdition?: 'PEP' | 'BNUP' | 'XISHi' | 'generic_cn';
  semester?: 'upper' | 'lower';
  semesterOverride?: 'upper' | 'lower';
  learningSettings?: LearningSettings;
  difficultyBias?: number;
  // v2.9.1: Training mode and school difficulty settings
  trainingMode?: 'basic_consolidation' | 'school_sync' | 'test_adaptation' | 'thinking_challenge' | 'adaptive';
  schoolHarder?: boolean;
}

/** Canonical learning choices shared by profile, lesson generation, and cache signatures. */
export interface LearningSettings {
  schemaVersion: 1;
  grade: Exclude<GradeBand, 'OlympiadIntro'>;
  semester: 'upper' | 'lower';
  semesterSource: 'auto' | 'manual';
  textbookEdition: 'PEP' | 'BNUP' | 'XISHi' | 'generic_cn';
  unitId: string | null;
  /** null means unknown; [] means the parent explicitly marks no learned rows. */
  learnedTableRange: number[] | null;
  dailyGoal: number;
  challengePreference: 'guided' | 'balanced' | 'stretch';
}

// ========== 学习画像 ==========

export interface WeeklySnapshot {
  weekStart: string;
  skills: Record<string, { correct: number; total: number }>;
  totalCorrect: number;
  totalWrong: number;
}

export interface LearningProfile {
  gradeBand: GradeBand;
  streakDays: number;
  recentAccuracy: number;
  weakSkills: CognitiveSkill[];
  dailyQuestionCount: number;
  skillLevel: number;
}

// ========== 答题记录 ==========

/** 每次提交答案的记录，用于精准统计正确率 */
export interface AttemptRecord {
  questionId: string;
  isCorrect: boolean;
  submittedAt: string;    // ISO 8601 时间戳
  attemptType: 'final_answer' | 'step_answer';
}

export type LearningEventType = 'attempt_submitted' | 'hint_used' | 'support_used' | 'mistake_review_submitted' | 'question_completed' | 'lesson_completed' | 'legacy_snapshot' | 'explanation_viewed' | 'help_task_submitted' | 'transfer_completed';
export type LearningCompletionMode = 'independent' | 'assisted' | 'needs_reinforcement' | 'legacy_unknown';

export interface LearningEvent {
  eventId: string;
  schemaVersion: 1;
  childProfileId: string;
  deviceId: string;
  sessionId: string;
  lessonId: string;
  questionInstanceId: string;
  questionId: string;
  questionVersion: string;
  skillIds: string[];
  grade?: Exclude<GradeBand, 'OlympiadIntro'> | 'unknown';
  semester?: 'upper' | 'lower' | 'unknown';
  unitId?: string | null;
  role?: LessonStep['role'] | 'unknown';
  settingSignature?: string;
  eventType: LearningEventType;
  actionId: string;
  attemptId: string;
  timestamp: string;
  hintLevel: 'none' | 'light' | 'medium' | 'full';
  completionMode: LearningCompletionMode;
  result?: 'correct' | 'incorrect' | 'completed';
  durationMs?: number;
  firstAttemptKnown?: boolean;
  solvingEvidence?: import('./independentSolving').SolvingEvidence;
  source?: 'original' | 'transfer';
  parentQuestionInstanceId?: string;
  helpTaskSkill?: 'target' | 'condition' | 'relation' | 'intermediate';
}

// ========== 正确率统计结果 ==========

/** 统一统计口径的输出 */
export interface AccuracyStats {
  todayCompleted: number;
  overallAccuracy: number;           // 0-100，基于所有已作答记录
  isKnown: boolean;
  unknownLegacyCount: number;
  last7DaysAccuracy: number;         // 0-100，基于最近7天记录
  last7DaysIsKnown: boolean;
  totalAttempts: number;
  correctAttempts: number;
  last7DaysTotalAttempts: number;
  last7DaysCorrectAttempts: number;
}

// ========== 全局状态 ==========

export interface GameState {
  stars: number;
  streak: number;
  lastPlayDate: string;
  lastCheckinDate: string;
  completedToday: number;
  totalCompleted: number;
  correctCount: number;
  wrongCount: number;
  answerAttempts: number;
  level: number;
  badges: string[];
  completedQuestions: string[];
  mistakes: MistakeRecord[];
  mistakeReviewAttempts?: MistakeReviewAttempt[];
  resumeCards: number;
  parentSettings: ParentSettings;
  lastStreakCheckDate: string;
  skillMistakes: Record<string, number>;
  parentRewards: ParentReward[];
  rewardRedemptions: RewardRedemption[];
  parentGateAttempts: ParentGateAttempt[];
  weeklySnapshots: WeeklySnapshot[];
  skillLevel: number;
  decorations: string[];
  /** Previously earned cosmetics; retained independently from currently equipped decorations. */
  unlockedAvatarItemIds?: string[];
  collectibleCards: string[];
  questionReviewDates: Record<string, string>;
  questionReviewCounts: Record<string, number>;
  /** v2.6.8: 每次提交答案的详细记录（用于精准正确率统计），最多保留200条 */
  attemptRecords: AttemptRecord[];
  pointsWallet?: PointsWallet;
  learningEvents?: LearningEvent[];
  /** Consumed evidence windows and earned tier, scoped to grade/unit/role/skill. */
  learningDifficultyProgress?: Record<string, {
    grade: string;
    unitId: string | null;
    role: string;
    skillId: string;
    difficulty: 1 | 2 | 3 | 4 | 5;
    consumedEventIds: string[];
    consumedWindowIds: string[];
  }>;
  needsReinforcementQueue?: Array<{ questionId: string; questionInstanceId: string; lessonId: string; dueAt: string }>;
  reviewExplanationViews?: Record<string, string>;
  childProfileId?: string;
  deviceId?: string;
  /** Recoverable same-snapshot course state if the separate lesson key fails to persist. */
  lastCommittedLesson?: TodayLesson;
  lessonPersistenceRevision?: number;
  /** Incremented by a parent reset to distinguish a new lesson from prior attempts. */
  lessonGeneration?: number;
  // v2.9.0: Curriculum-aware fields
  curriculumProfile?: {
    country: string;
    textbookEdition: string;
    grade: number;
    semester: 'upper' | 'lower';
    semesterOverride?: 'upper' | 'lower';
    detectedAt: string;
    semesterProgress?: 'early' | 'middle' | 'late' | 'review' | 'summer_bridge';
  };
  learnerProfile?: {
    skillMastery: Record<string, {
      skillId: string;
      attempts: number;
      correct: number;
      firstTryCorrect: number;
      streakCorrect: number;
      streakWrong: number;
      masteryScore: number;
      lastPracticedAt: string;
      status: 'unseen' | 'learning' | 'practicing' | 'mastered';
      currentDifficulty: 1 | 2 | 3 | 4 | 5;
    }>;
    currentDifficultyLevel: number;
    startedAt: string;
    totalCompleted: number;
    recentAccuracy: number;
    recentFirstTryAccuracy: number;
    averageAttempts: number;
    fullHintRate: number;
    difficultyBias: number;
    consecutiveCheckInDays?: number;
  };
  usageStage?: number;
  // v2.9.1: Training mode cache
  trainingMode?: 'basic_consolidation' | 'school_sync' | 'test_adaptation' | 'thinking_challenge' | 'adaptive';
  schoolHarder?: boolean;
  // v2.12.0: 口算练习记录
  mentalMathRecords?: import('./mentalMath').MentalMathSession[];
}

export const DEFAULT_GAME_STATE: GameState = {
  stars: 0,
  streak: 0,
  lastPlayDate: '',
  lastCheckinDate: '',
  completedToday: 0,
  totalCompleted: 0,
  correctCount: 0,
  wrongCount: 0,
  answerAttempts: 0,
  level: 1,
  badges: [],
  completedQuestions: [],
  mistakes: [],
  resumeCards: 1,
  parentSettings: {
    gradeBand: 'G1',
    dailyGoal: 5,
    maxDifficulty: 2,
  },
  lastStreakCheckDate: '',
  skillMistakes: {},
  parentRewards: [],
  rewardRedemptions: [],
  parentGateAttempts: [],
  weeklySnapshots: [],
  skillLevel: 1,
  decorations: [],
  collectibleCards: [],
  questionReviewDates: {},
  questionReviewCounts: {},
  attemptRecords: [],
  learningEvents: [],
  learningDifficultyProgress: {},
  mentalMathRecords: [],
};
