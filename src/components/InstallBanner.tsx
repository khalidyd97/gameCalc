import { Capacitor } from '@capacitor/core';
import { IonIcon } from '@ionic/react';
import { shareOutline } from 'ionicons/icons';
import { useState } from 'react';

import { isIos, promptInstall, usePwa } from '../pwa';

const KEY = 'baloot-score-install-dismissed';
const SNOOZE_DAYS = 14;

function snoozed(): boolean {
  try {
    const t = Number(localStorage.getItem(KEY) || 0);
    return Date.now() - t < SNOOZE_DAYS * 864e5;
  } catch {
    return false;
  }
}

/** Invites the visitor to install the web app: the browser's prompt on Android/desktop, the steps on iPhone. */
const InstallBanner: React.FC = () => {
  const pwa = usePwa();
  const [hidden, setHidden] = useState(snoozed);

  if (Capacitor.isNativePlatform() || pwa.standalone || hidden) return null;
  const ios = isIos();
  if (!pwa.canPrompt && !ios) return null;

  function later() {
    setHidden(true);
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch {
      /* storage unavailable */
    }
  }

  return (
    <div className="install-card" role="region" aria-label="تثبيت التطبيق">
      <img src="/icons/icon-192.png" alt="" width="44" height="44" />
      <div className="install-text">
        <b>ثبّت حاسبة بلوت على جوالك</b>
        {ios && !pwa.canPrompt ? (
          <span>
            اضغط زر المشاركة <IonIcon icon={shareOutline} aria-label="مشاركة" /> ثم «إضافة إلى الشاشة الرئيسية».
          </span>
        ) : (
          <span>تفتح من الشاشة الرئيسية وتشتغل بدون إنترنت.</span>
        )}
      </div>
      <div className="install-actions">
        {pwa.canPrompt && (
          <button type="button" className="install-go" onClick={promptInstall}>
            ثبّت
          </button>
        )}
        <button type="button" className="install-later" onClick={later}>
          {pwa.canPrompt ? 'لاحقًا' : 'تمام'}
        </button>
      </div>
    </div>
  );
};

export default InstallBanner;
