import React, { useState } from 'react';
import { Download, Share, WifiOff, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { BottomSheet } from './BottomSheet';

export const PWAInstallHeaderButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F4C81] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0A3761] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Install
        </button>
        <BottomSheet
          open={showIOSGuide}
          title="Install on iPhone or iPad"
          onClose={() => setShowIOSGuide(false)}
        >
          <div className="space-y-4 text-sm text-slate-700">
            <p>Add Outage Log to your home screen so it opens like a native app and works offline at substations.</p>
            <ol className="space-y-3 border-t border-slate-200 pt-3">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold text-slate-900">1</span>
                <span>
                  Tap the <strong className="text-slate-900">Share</strong>{' '}
                  <Share className="inline h-3.5 w-3.5 text-[#0F4C81] -mt-0.5" aria-hidden="true" />{' '}
                  button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold text-slate-900">2</span>
                <span>
                  Scroll down and tap <strong className="text-slate-900">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold text-slate-900">3</span>
                <span>
                  Tap <strong className="text-slate-900">Add</strong> in the top-right corner.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-2 h-12 w-full rounded-xl bg-[#0F4C81] text-sm font-semibold text-white transition hover:bg-[#0A3761] cursor-pointer"
            >
              Done
            </button>
          </div>
        </BottomSheet>
      </>
    );
  }

  return null;
};

export const PWAInstallCard: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900">Install on Your Phone</h3>
          <p className="mt-1 text-sm text-slate-600">
            {isInstalled
              ? 'App is installed on this device and works offline.'
              : 'Use Outage Log full-screen from your home screen with offline storage.'}
          </p>
        </div>
        {isInstalled ? (
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
        ) : (
          <img
            src="/icon.svg"
            alt="11 kV Feeder Outage icon"
            className="h-11 w-11 shrink-0 rounded-xl"
          />
        )}
      </div>

      {!isInstalled && isInstallable && (
        <button
          type="button"
          onClick={() => void install()}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C81] text-sm font-semibold text-white transition hover:bg-[#0A3761] active:scale-[0.98] cursor-pointer"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Install Mobile App
        </button>
      )}

      {!isInstalled && !isInstallable && isIOS && (
        <div className="mt-4 border-t border-slate-200 pt-3 text-sm text-slate-700 space-y-1.5">
          <p className="font-semibold text-slate-900">iPhone / iPad steps:</p>
          <p>
            1. Tap <strong className="text-slate-900">Share</strong>{' '}
            <Share className="inline h-3.5 w-3.5 text-[#0F4C81] -mt-0.5" aria-hidden="true" /> in Safari.
          </p>
          <p>
            2. Choose <strong className="text-slate-900">Add to Home Screen</strong>.
          </p>
        </div>
      )}

      {!isInstalled && !isInstallable && !isIOS && (
        <div className="mt-4 border-t border-slate-200 pt-3 text-sm text-slate-600">
          Open this link in Chrome (Android) or Edge and choose <strong className="text-slate-900">Install app</strong> or <strong className="text-slate-900">Add to Home screen</strong> from the browser menu.
        </div>
      )}
    </section>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 bg-amber-100 border-b border-amber-300 px-4 py-1.5 text-xs font-semibold text-amber-950"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Offline mode — entries are saved on this device</span>
    </div>
  );
};
