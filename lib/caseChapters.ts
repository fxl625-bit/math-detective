import type { LearningEvent, LearningSettings, TodayLesson } from './types';
import { getDateString } from './storage';

type Grade = LearningSettings['grade'];
const districts = {
  G1: '贝壳湾', G2: '风车港', G3: '雾灯岛', G4: '帆船镇', G5: '潮汐站', G6: '经纬港',
};
export const chapters = [
  { title: '灯塔里的来信', intro: '一封空白的信，为什么要送到灯塔？',
    clues: ['沙滩上有只漂流瓶。', '瓶里藏着一封信。', '信上只画了一个太阳。', '纸上有淡淡的蜡印。', '把信举到灯光前试试。', '字出现了！小船邀请我们明天去码头。'] },
  { title: '走丢的小船', intro: '码头的蓝色小船去了哪里？',
    clues: ['拴船的绳子松开了。', '水面漂着一块蓝漆。', '潮水正流向小岛。', '礁石旁有一只木桨。', '芦苇后面露出一角蓝色。', '找到小船了！原来涨潮把它送进了芦苇丛。'] },
  { title: '风车的暗号', intro: '风车不转了，钟声却还在响。',
    clues: ['风车旁有一根细线。', '线一直伸到木桥下。', '桥下挂着一串铜铃。', '铃铛上有一根羽毛。', '燕子又落在线上。', '燕子一落下，铜铃就响了！原来是燕子的来访铃。'] },
  { title: '雾中的脚印', intro: '两排脚印为什么在沙滩中央消失了？',
    clues: ['一排深，一排浅。', '深脚印旁有几个小洞。', '浅脚印朝着海面。', '一根白羽毛落在尽头。', '沙滩上出现了翅膀的影子。', '是两只白鹭！它们从沙滩中央一起飞走了。'] },
  { title: '失踪的航标', intro: '地图上的红色航标从海面消失了。',
    clues: ['岸边的船都停在原位。', '海水比昨天低了。', '平时看不见的石头露了出来。', '礁石背后传来了铃声。', '换到高处再看一眼。', '航标还在！退潮后它被礁石挡住了。'] },
  { title: '星图上的宝藏', intro: '探险队留下了一张没有地名的星图。',
    clues: ['图上有一道弯弯的线。', '弯线和海岸形状相同。', '图上的小点都在岸边。', '傍晚，窗户一扇扇亮了。', '灯光和图上的点重合了。', '每盏灯都是一户人家。宝藏是大家为小船点亮的回家路！'] },
] as const;

export const stationNames = ['热身回顾', '学会方法', '换个问法', '生活应用', '提高挑战', '奥数探案'];
const methods = {
  junior: ['读一读', '摆一摆', '换个想法', '画一画', '找规律', '说说理由'],
  middle: ['寻找线索', '整理条件', '变化对比', '实地调查', '排除干扰', '还原真相'],
  senior: ['复盘旧案', '建立模型', '变式检验', '实际应用', '多步推理', '策略挑战'],
};

export function caseChapter(lesson: TodayLesson, events: LearningEvent[] = [], fallback: Grade = 'G1') {
  const grade = lesson.settingSnapshot?.grade ?? fallback;
  const tier = grade === 'G1' || grade === 'G2' ? 'junior' : grade === 'G3' || grade === 'G4' ? 'middle' : 'senior';
  // A day can advance the story once. Resets and replaying a lesson never skip chapters.
  const dates = new Set<string>();
  for (const e of events) {
    if (e.eventType !== 'lesson_completed' || e.grade !== grade || e.lessonId === (lesson.lessonId || lesson.date)) continue;
    const time = new Date(e.timestamp);
    if (!Number.isFinite(time.getTime())) continue;
    const day = getDateString(time);
    if (day < lesson.date) dates.add(day);
  }
  const index = dates.size % chapters.length;
  return { grade, tier, district: districts[grade], methods: methods[tier], index,
    unlocked: Math.min(chapters.length, dates.size + 1), story: chapters[index] };
}