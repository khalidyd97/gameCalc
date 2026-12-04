import { useEffect } from 'react';

import { applyUpdate, dismissOfflineReady, dismissUpdate, usePwa } from '../pwa';

/** Bottom notices for the web app: a new version is ready, or the app now works offline. */
const PwaToasts: React.FC = () => {
  const pwa = usePwa();

  useEffect(() => {
    if (!pwa.offlineReady) return;
    const t = window.setTimeout(dismissOfflineReady, 4000);
    return () => window.clearTimeout(t);
  }, [pwa.offlineReady]);

  if (pwa.needRefresh) {
    return (
      <div className="pwa-toast" role="alert">
        <span>فيه نسخة جديدة من التطبيق</span>
        <button type="button" className="go" onClick={applyUpdate}>
          حدّث
        </button>
        <button type="button" onClick={dismissUpdate}>
          بعدين
        </button>
      </div>
    );
  }
  if (pwa.offlineReady) {
    return (
      <div className="pwa-toast" role="status">
        <span>التطبيق جاهز ويشتغل بدون إنترنت</span>
      </div>
    );
  }
  return null;
};

export default PwaToasts;
