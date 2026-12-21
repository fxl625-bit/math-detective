'use client';

import { useState } from 'react';
import { ArrowRight, Check, Flag, LockKeyhole, MapPin } from 'lucide-react';
import { caseChapter, stationNames } from '@/lib/caseChapters';
import type { LearningEvent, TodayLesson } from '@/lib/types';
import { CaseBook, playChime } from './CaseSignal';

const points = [[10,55],[26,33],[42,57],[58,36],[74,57],[90,32]];
const route = 'M70 116 C118 116 126 69 182 69 S242 120 294 120 S352 76 406 76 S462 120 518 120 S572 67 630 67';
function Coast() {
  return <svg className="chart-land" viewBox="0 0 700 210" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern id="sea-ripples" width="74" height="44" patternUnits="userSpaceOnUse"><path d="M8 8q5 5 10 0 5 5 10 0m23 22h11" stroke="#fff" opacity=".53" strokeWidth="2" fill="none" strokeLinecap="round"/></pattern>
      <path id="island" d="M-6 48Q35 26 84 46T160 28Q184 11 228 29T306 54C367 58 354 10 431 24Q461 28 487 52Q516 68 566 33T707 2V122Q670 108 636 144T543 184Q488 183 469 160T389 158Q341 196 267 190T153 168Q128 161 90 184T-6 177Z"/>
      <g id="pine" stroke="#286e60" strokeLinecap="round" strokeWidth="2.3" strokeLinejoin="round">
        <path d="M0 0v-15"/><path d="M-9 -7L0 -24 9 -7Z" fill="#55a76e"/><path d="M-7 -15L0 -30 7 -15Z" fill="#86cc70"/>
      </g>
      <g id="grove"><use href="#pine"/><use href="#pine" transform="translate(12 3) scale(.7)"/></g>
      <g id="rock" stroke="#91775a" strokeWidth="1.4" strokeLinejoin="round"><path d="m0 0 4-7 7-1 6 8Z" fill="#b5aa8b"/><path d="M4-7 11-8 8-3Z" fill="#fff5d3" stroke="none"/></g>
    </defs>
    <path fill="var(--lagoon)" d="M0 0h700v210H0z"/><path fill="url(#sea-ripples)" d="M0 0h700v210H0z"/>
    <use href="#island" fill="#ffffe5" stroke="#effff6" strokeWidth="21" opacity=".75"/>
    <use href="#island" fill="#ffe6a6" stroke="#e8bc77" strokeWidth="11" transform="translate(0 4)"/>
    <use href="#island" fill="var(--land)" stroke="#fff0c0" strokeWidth="10"/>
    <path d="M0 88Q55 55 103 74L117 52M196 29q30 2 62 38t79-6M383 156q21-32 65-9M497 60q41 32 85-24M107 166q22-22 78-7" stroke="#68b964" opacity=".4" strokeWidth="3" fill="none" strokeLinecap="round"/>
    <g fill="#f6ffd4" opacity=".7">{Array.from({ length: 36 }, (_, i) => <ellipse key={i} cx={(97*i+17)%694} cy={53+((51*i)%105)} rx="3.5" ry="1.8"/>)}</g>
    <path d={route} stroke="#e7b16b" strokeWidth="21" fill="none"/><path d={route} stroke="#fff0bb" strokeWidth="18" fill="none"/>
    <path d={route} stroke="#a4814a" strokeWidth="3" strokeDasharray="3 9" strokeLinecap="round" fill="none"/>
    <use href="#grove" x="21" y="90"/><use href="#pine" x="112" y="166"/><use href="#grove" x="250" y="73"/>
    <use href="#grove" x="362" y="156"/><use href="#pine" x="478" y="64"/><use href="#grove" x="583" y="148"/>
    <use href="#rock" x="145" y="148"/><use href="#rock" x="311" y="81"/><use href="#rock" x="452" y="145"/>
    <g stroke="#624630" strokeWidth="1.8" strokeLinejoin="round" transform="translate(667 43)">
      <path fill="#f8f3dc" d="M-8 0H8L12 38H-12Z"/><path fill="#ec7750" d="M-9 9L8 3 9 11 -10 18ZM-11 26L10 19 11 27 -12 34Z"/>
      <path fill="#faca4a" d="M-7-10H7V0H-7Z"/><path fill="#ed6948" d="M-12-10 0-20 12-10Z"/><path d="M0-20V-32L11-28 0-25Z" fill="#e54d30"/>
    </g>
    <g className="map-ship" stroke="#215a71" strokeWidth="1.7" strokeLinejoin="round" transform="translate(310 23)">
      <path d="M-19 0H19L11 8H-12Z" fill="#df774e"/><path d="M-3-21V-3H-17Z" fill="#fffbea"/><path d="M1-15 14-3H1Z" fill="#fff097"/>
    </g>
    <g transform="translate(652 166)" stroke="#377987" strokeWidth="1.4" fill="#fffade">
      <circle r="17" fill="none"/><path d="M-22 0-5-5 0-23 5-5 22 0 5 5 0 23-5 5Z"/><path d="M0-23 5-5 0 0-5-5Z" fill="#e76e49"/><circle r="3" fill="#24657a"/>
    </g>
  </svg>;
}

export default function IslandChart({lesson, events}: { lesson: TodayLesson; events?: LearningEvent[] }) {
  const chapter = caseChapter(lesson, events);
  const [inspect, setInspect] = useState<number | null>(null);
  const count = lesson.steps.filter(step => step.status === 'completed').length;
  const current = lesson.currentStepIndex;
  const selected = inspect === null ? undefined : lesson.steps[inspect];
  return <section className="chart" data-testid="lesson-progress" aria-label="今日路线">
    <div className="chart-head">
      <h2><MapPin size={19} />{chapter.district}</h2>
      <span role="progressbar" aria-label="本课任务进度" aria-valuenow={count} aria-valuemin={0} aria-valuemax={lesson.steps.length}>{count} / {lesson.steps.length} 关</span>
      <CaseBook lesson={lesson} events={events}/>
    </div>
    <div className="chart-map">
      <Coast/>
      <ol>{lesson.steps.map((step,i) => {
        const done = step.status === 'completed';
        const active = i === current && !lesson.completed && !done;
        const [left, top] = points[i] || [92,70];
        const name = stationNames[i] || step.title;
        return <li key={step.id} style={{left:left+'%',top:top+'%'}} className={done ? 'found' : active ? 'now' : 'waiting'}>
          <button type="button" aria-expanded={inspect === i} aria-current={active ? 'step' : undefined}
            aria-label={'第'+(i+1)+'关 '+name+(done ? ' 已完成' : active ? ' 进行中' : ' 未解锁')}
            onClick={() => { setInspect(inspect === i ? null : i); playChime(); }}>
            <b>{done ? <Check size={22} strokeWidth={4}/> : active ? i+1 : <LockKeyhole size={17} strokeWidth={2.5}/>}</b>
            <span>{name}</span>
          </button>
        </li>;
      })}</ol>
    </div>
    <div className="chart-caption" aria-live="polite">
      <Flag size={18}/>
      {selected && inspect !== null ? <><p><b>{chapter.methods[inspect]}　</b>{selected.status === 'completed' ? chapter.story.clues[inspect] : inspect === current ? '这就是下一站。' : '完成前面的关卡后开启。'}</p>
        {inspect === current && !lesson.completed && <a href="/play">出发<ArrowRight size={16}/></a>}</>
        : <p>{count ? chapter.story.clues[Math.min(count-1,5)] : chapter.story.intro}</p>}
    </div>
  </section>;
}