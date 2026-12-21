'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, LockKeyhole, Map as MapIcon, Volume2, VolumeX, X } from 'lucide-react';
import { caseChapter, chapters, stationNames } from '@/lib/caseChapters';
import type { LearningEvent, TodayLesson } from '@/lib/types';

const soundKey = 'md-case-sound';
let synth: AudioContext | undefined;

export function playChime(kind: 'open' | 'correct' | 'finish' = 'open') {
  try {
    if (localStorage.getItem(soundKey) !== 'on' || !window.AudioContext) return;
    synth ??= new AudioContext();
    const context = synth;
    if (context.state === 'suspended') void context.resume().catch(() => {});
    const tones = kind === 'finish' ? [523, 659, 784, 1047] : kind === 'correct' ? [659, 880] : [740];
    tones.forEach((note, i) => {
      const t = context.currentTime + i * .085;
      const gain = context.createGain();
      const osc = context.createOscillator();
      osc.frequency.value = note;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(.055, t + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, t + .34);
      osc.connect(gain).connect(context.destination);
      osc.start(t); osc.stop(t + .36);
    });
  } catch { /* Sound is optional on browsers without storage or audio support. */ }
}

export function SoundSwitch() {
  const [sound, setSound] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  useEffect(() => {
    function read() {
      try {
        setUnsupported(!window.AudioContext);
        setSound(localStorage.getItem(soundKey) === 'on');
      } catch { setUnsupported(true); }
    }
    read();
    window.addEventListener('storage', read);
    return () => window.removeEventListener('storage', read);
  }, []);
  if (unsupported) return null;
  return <button type="button" className="sound-switch" aria-label="探案音效" aria-pressed={sound}
    title={sound ? '关闭音效' : '开启音效'} onClick={() => {
      try {
        localStorage.setItem(soundKey, sound ? 'off' : 'on');
        setSound(!sound);
        if (!sound) playChime('correct');
      } catch { setUnsupported(true); }
    }}>{sound ? <Volume2 size={19}/> : <VolumeX size={19}/>}</button>;
}

type Props = { lesson: TodayLesson; events?: LearningEvent[] };
export function CaseBook({ lesson, events, compact = false }: Props & { compact?: boolean }) {
  const file = useRef<HTMLDialogElement>(null);
  const { index, district, unlocked } = caseChapter(lesson, events);
  const [selected, setSelected] = useState(index);
  const chapter = chapters[selected];
  const count = lesson.steps.filter(step => step.status === 'completed').length;
  const read = selected !== index || lesson.completed ? chapter.clues.length : count;
  return <>
    <button type="button" className="case-book-open" aria-label="案件手册" aria-haspopup="dialog" onClick={() => {
      setSelected(index);
      const dialog = file.current;
      if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
      else dialog?.setAttribute('open', '');
      playChime();
    }}><BookOpen size={18}/><span>{compact ? '手册' : '案件手册'}</span></button>
    <dialog ref={file} className="case-book" aria-label="案件手册">
      <header><span><MapIcon size={18}/>{district} · 案件手册</span><button type="button" aria-label="关闭手册" onClick={() => {
          const dialog = file.current;
          if (dialog && typeof dialog.close === 'function') dialog.close();
          else dialog?.removeAttribute('open');
        }}><X size={20}/></button></header>
      <div className="case-chapters">{chapters.map((c, i) => <button key={c.title} type="button" disabled={i >= unlocked}
        aria-label={'第' + (i + 1) + '章 ' + (i >= unlocked ? '未解锁' : c.title)}
        aria-pressed={selected === i} onClick={() => { setSelected(i); playChime(); }}>
        {i >= unlocked ? <LockKeyhole size={17}/> : i + 1}
      </button>)}</div>
      <h2>第 {selected + 1} 章 · {chapter.title}</h2>
      <p>{chapter.intro}</p>
      <ol>{chapter.clues.slice(0, read).map((clue, i) => <li key={clue}><Check size={18}/><div><b>{stationNames[i]}</b>　{clue}</div></li>)}</ol>
      {read < chapter.clues.length && <p className="book-note">完成第 {read + 1} 关，收集下一条线索。</p>}
      {unlocked < chapters.length && <p className="book-note">{lesson.completed ? '明天开启下一章。' : '完成今天的日课，明天开启下一章。'}</p>}
    </dialog>
  </>;
}

export default function CaseSignal({ lesson, events }: Props) {
  const step = lesson.steps[lesson.currentStepIndex];
  const solved = step?.solving?.finalCorrect || step?.transfer?.status === 'correct';
  const previous = useRef(solved);
  useEffect(() => {
    if (solved && !previous.current) playChime('correct');
    previous.current = solved;
  }, [solved]);
  const { story } = caseChapter(lesson, events);
  return <div className="case-signal">{lesson.completed && <p className="solved-story"><b>{story.title} · 结案</b>{story.clues[5]}</p>}<CaseBook lesson={lesson} events={events} compact/><SoundSwitch/></div>;
}