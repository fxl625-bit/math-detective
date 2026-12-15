'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type WorkerMessage = {
  type?: string;
  message?: string;
  ready?: boolean;
  current?: boolean;
};

export default function OfflineSupport({ compact = false }: { compact?: boolean }) {
  const [online, setOnline] = useState(true);
  const [workerReady, setWorkerReady] = useState(false);
  const [prepared, setPrepared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [waitingUpdate, setWaitingUpdate] = useState(false);
  const timer = useRef<number | null>(null);
  const pending = useRef(false);
  const waiting = useRef(false);

  const finish = useCallback(() => {
    pending.current = false;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setBusy(false);
  }, []);

  const prepareOffline = useCallback(() => {
    if (pending.current || !navigator.onLine || !navigator.serviceWorker?.controller) return;
    pending.current = true;
    setBusy(true);
    setNotice('');
    timer.current = window.setTimeout(() => {
      finish();
      setNotice('准备时间较长，请检查网络后重试。');
    }, 90000);
    navigator.serviceWorker.controller.postMessage({ type: 'PREPARE_OFFLINE' });
  }, [finish]);

  useEffect(() => {
    let active = true;
    setOnline(navigator.onLine);
    const secure = window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const supported = secure && 'serviceWorker' in navigator;
    const status = () => navigator.serviceWorker.controller?.postMessage({ type: 'OFFLINE_STATUS' });
    const goOnline = () => {
      setOnline(true);
      if (supported) status();
    };
    const goOffline = () => {
      setOnline(false);
      if (pending.current) {
        finish();
        setNotice('网络已断开，恢复联网后可重试准备。');
      }
    };
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    if (!supported) {
      setNotice('此连接环境不支持离线准备。联网学习仍可继续。');
      return () => {
        window.removeEventListener('online', goOnline);
        window.removeEventListener('offline', goOffline);
      };
    }
    const controllerChanged = () => {
      if (!active) return;
      setWorkerReady(!!navigator.serviceWorker.controller);
      status();
    };
    let unwatch: (() => void) | undefined;
    const onMessage = (event: MessageEvent<WorkerMessage>) => {
      if (!active) return;
      if (event.data?.type === 'OFFLINE_STATUS_RESULT') {
        setPrepared(!!event.data.ready);
        // Only the compact instance starts automatic preparation.
        if (compact && !event.data.current && !waiting.current) prepareOffline();
      } else if (event.data?.type === 'OFFLINE_PREPARE_DONE') {
        finish();
        setPrepared(true);
        setNotice('离线学习已就绪。学习记录保存在本机。');
      } else if (event.data?.type === 'OFFLINE_PREPARE_FAILED') {
        finish();
        setNotice(event.data.message || '离线准备未完成，请联网后重试。');
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    navigator.serviceWorker.addEventListener('controllerchange', controllerChanged);
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(registration => {
      if (!active) return;
      waiting.current = !!registration.waiting;
      setWaitingUpdate(waiting.current);
      const watch = () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (active && installing.state === 'installed' && navigator.serviceWorker.controller) {
            waiting.current = true;
            setWaitingUpdate(true);
          }
        });
      };
      registration.addEventListener('updatefound', watch);
      unwatch = () => registration.removeEventListener('updatefound', watch);
      watch();
      controllerChanged();
      void registration.update().catch(() => undefined);
    }).catch(() => {
      if (active) setNotice('离线支持暂时无法启动，请联网后重试。');
    });
    return () => {
      active = false;
      unwatch?.();
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
      navigator.serviceWorker.removeEventListener('message', onMessage);
      navigator.serviceWorker.removeEventListener('controllerchange', controllerChanged);
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [compact, finish, prepareOffline]);

  if (compact) {
    if (online && !waitingUpdate && (busy || !notice || prepared)) return null;
    return (
      <aside aria-label="离线状态" aria-live="polite" className="mx-auto w-full max-w-6xl px-4 py-1 text-right text-xs text-stone-700">
        {!online ? (prepared ? '当前离线，可继续已准备的学习。' : '当前离线，部分页面可能需要联网。')
          : waitingUpdate ? '有更新，完成本课后关闭全部页面再打开。'
          : notice}
      </aside>
    );
  }

  return (
    <section aria-label="离线学习支持" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold text-slate-800">离线学习：{!online ? '当前离线' : busy ? '准备中' : prepared ? '已就绪' : '等待准备'}</p>
          <p className="mt-1 text-sm text-slate-600">联网时可准备首页、课程、错题本、口算和家长页面。学习记录保存在本机。</p>
        </div>
        <button type="button" disabled={!workerReady || busy || !online} onClick={prepareOffline} className="min-h-11 rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? '正在准备…' : prepared ? '检查离线准备' : '准备离线学习'}
        </button>
      </div>
      {notice && <p role="status" className="mt-3 text-sm text-slate-700">{notice}</p>}
      {waitingUpdate && <p role="status" className="mt-3 rounded-lg bg-white p-3 text-sm text-slate-700">有可用更新。请先完成当前课程，再关闭本应用所有页面并重新打开，以应用更新。</p>}
      {!workerReady && !notice && <p className="mt-2 text-xs text-slate-500">正在检查离线支持…</p>}
    </section>
  );
}
