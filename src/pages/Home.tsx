import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { IonContent, IonIcon, IonPage, useIonRouter, useIonViewWillEnter } from '@ionic/react';
import { timeOutline, trophy, volumeHigh, volumeMute } from 'ionicons/icons';
import { useEffect, useRef, useState } from 'react';

import {
  announce,
  arabicVoiceStatus,
  canOpenVoiceInstall,
  openVoiceInstall,
  stopAnnouncements,
  VoiceStatus,
} from '../announce';
import { HandResult } from '../calc';
import AdvancedEntry from '../components/AdvancedEntry';
import Celebration from '../components/Celebration';
import InstallBanner from '../components/InstallBanner';
import SaveButton from '../components/SaveButton';
import { archiveGame, loadRows, Row, saveRows, sum, TARGET } from '../storage';
import './Home.css';

const SOUND_KEY = 'baloot-score-sound';
const ENTRY_KEY = 'baloot-score-entry-mode';
const VOICE_TIP_KEY = 'baloot-score-voice-tip';
const CHIPS = [16, 26, 25, 44];

function loadAdvanced(): boolean {
  try {
    return localStorage.getItem(ENTRY_KEY) === 'advanced';
  } catch {
    return false;
  }
}
function loadSound(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}
const num = (v: string) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const tap = () => Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);

const Home: React.FC = () => {
  const router = useIonRouter();
  const [rows, setRows] = useState<Row[]>(loadRows);
  const [inUs, setInUs] = useState('');
  const [inThem, setInThem] = useState('');
  const [sound, setSound] = useState(loadSound);
  const [advanced, setAdvanced] = useState(loadAdvanced);
  const [voice, setVoice] = useState<VoiceStatus>('ok');
  const [voiceTipHidden, setVoiceTipHidden] = useState(() => {
    try {
      return localStorage.getItem(VOICE_TIP_KEY) === 'hidden';
    } catch {
      return false;
    }
  });
  function hideVoiceTip() {
    setVoiceTipHidden(true);
    try {
      localStorage.setItem(VOICE_TIP_KEY, 'hidden');
    } catch {
      /* storage unavailable */
    }
  }
  const [armed, setArmed] = useState(false);
  const [party, setParty] = useState<{ team: 'us' | 'them'; key: number } | null>(null);
  const armTimer = useRef<number | undefined>(undefined);
  const usRef = useRef<HTMLInputElement>(null);
  const usTotalRef = useRef<HTMLDivElement>(null);
  const themTotalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveRows(rows);
  }, [rows]);
  useEffect(() => {
    try {
      localStorage.setItem(SOUND_KEY, sound ? 'on' : 'off');
    } catch {
      /* storage unavailable */
    }
  }, [sound]);
  useEffect(() => {
    try {
      localStorage.setItem(ENTRY_KEY, advanced ? 'advanced' : 'simple');
    } catch {
      /* storage unavailable */
    }
  }, [advanced]);
  useIonViewWillEnter(() => {
    setRows(loadRows());
    arabicVoiceStatus().then(setVoice);
  });

  const us = sum(rows, 0);
  const them = sum(rows, 1);
  const over = (us >= TARGET || them >= TARGET) && us !== them;
  const tied = us >= TARGET && us === them;
  const winTeam = over ? (us > them ? 'us' : 'them') : null;
  const colState = (t: 'us' | 'them') => (winTeam ? (winTeam === t ? 'winner' : 'loser') : '');

  const say = (text: string) => {
    if (sound) announce(text);
  };

  function disarm() {
    window.clearTimeout(armTimer.current);
    setArmed(false);
  }

  function addHand(e: React.FormEvent) {
    e.preventDefault();
    if (over) return;
    const a = num(inUs);
    const b = num(inThem);
    if (!a && !b) {
      usRef.current?.focus();
      return;
    }
    setInUs('');
    setInThem('');
    commit(a, b);
  }

  function addAdvanced(a: number, b: number, result: HandResult) {
    if (over) return;
    if (result.gahwa) {
      // قهوة: the winning team takes the whole game, so lift their score past the target and the other side
      const w = result.winner === 'us' ? 0 : 1;
      const tot = [us + a, them + b];
      const need = Math.max(TARGET - (w === 0 ? us : them), tot[1 - w] - (w === 0 ? us : them) + 1);
      if (w === 0) a = Math.max(a, need);
      else b = Math.max(b, need);
    }
    commit(a, b);
  }

  function commit(a: number, b: number) {
    const next: Row[] = [...rows, [a, b]];
    setRows(next);
    disarm();
    tap();

    const nu = sum(next, 0);
    const nt = sum(next, 1);
    if ((nu >= TARGET || nt >= TARGET) && nu !== nt) {
      setParty({ team: nu > nt ? 'us' : 'them', key: Date.now() });
      Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
      if (nu > nt) say(`مبروك! فزنا. لنا ${nu}، لهم ${nt}`);
      else say(`هاردلك. فازوا. لهم ${nt}، لنا ${nu}`);
    } else if (nu >= TARGET && nu === nt) {
      say(`تعادل على ${nu}. العبوا يد ثانية`);
    } else {
      say(`لنا ${nu}، لهم ${nt}`);
    }
  }

  function undo() {
    if (!rows.length) return;
    const next = rows.slice(0, -1);
    setRows(next);
    setParty(null);
    disarm();
    tap();
    say(`تم التراجع. لنا ${sum(next, 0)}، لهم ${sum(next, 1)}`);
  }

  function startNew() {
    archiveGame(rows);
    setRows([]);
    setParty(null);
    disarm();
    tap();
    say('صكة جديدة. بالتوفيق');
  }

  function reset() {
    if (!rows.length) return;
    if (armed || over) {
      startNew();
      return;
    }
    setArmed(true);
    armTimer.current = window.setTimeout(() => setArmed(false), 3000);
  }

  function toggleSound() {
    const next = !sound;
    setSound(next);
    if (next) {
      arabicVoiceStatus().then(setVoice);
      announce('الصوت شغال');
    } else stopAnnouncements();
  }

  const pct = (v: number) => `${Math.min(100, (v / TARGET) * 100)}%`;

  return (
    <IonPage>
      <IonContent fullscreen className="carpet">
        <div className="sheet">
          <div className="titlebar">
            <button
              type="button"
              className={`sound ${sound ? 'on' : ''}`}
              onClick={toggleSound}
              aria-label={sound ? 'كتم الصوت' : 'تشغيل الصوت'}
              aria-pressed={sound}
            >
              <IonIcon icon={sound ? volumeHigh : volumeMute} />
            </button>
            <h1>حاسبة بلوت</h1>
            <button type="button" className="sound" onClick={() => router.push('/history')} aria-label="سجل الصكات">
              <IonIcon icon={timeOutline} />
            </button>
          </div>
          <div className="sub">اللعبة على {TARGET}</div>

          <InstallBanner />

          {sound && voice === 'basic' && !voiceTipHidden && (
            <div className="voice-note tip" role="status">
              <b>صوت أوضح للإعلانات</b>
              <span>
                في الآيفون: الإعدادات ← تسهيلات الاستخدام ← المحتوى المنطوق ← الأصوات ← العربية، ونزّل صوت «ماجد» المحسّن
                أو الممتاز. التطبيق يستخدمه لحاله بعد التنزيل.
              </span>
              <button type="button" onClick={hideVoiceTip}>
                تمام
              </button>
            </div>
          )}

          {sound && voice !== 'ok' && voice !== 'basic' && (
            <div className="voice-note" role="status">
              {voice === 'unsupported'
                ? 'هذا المتصفح ما يدعم النطق، فالإعلانات الصوتية ما راح تشتغل.'
                : canOpenVoiceInstall()
                  ? 'ما فيه صوت عربي في جوالك، فالإعلانات الصوتية ما راح تشتغل.'
                  : 'ما فيه صوت عربي في هذا المتصفح، فالإعلانات الصوتية ما راح تشتغل. جرّب Safari أو Edge، أو ثبّت اللغة العربية في إعدادات الكلام بجهازك.'}
              {voice === 'missing' && canOpenVoiceInstall() && (
                <button type="button" onClick={openVoiceInstall}>
                  ثبّت الصوت العربي
                </button>
              )}
            </div>
          )}

          <div className="cols">
            <div className={`col us ${colState('us')}`}>
              {winTeam === 'us' && <IonIcon icon={trophy} className="trophy" />}
              <div className="name">لنا</div>
              <div className="total" ref={usTotalRef}>
                {us}
              </div>
              <div className="track">
                <span className="fill" style={{ width: pct(us) }} />
              </div>
              <div className="need">{us >= TARGET ? 'وصلنا' : `باقي ${TARGET - us}`}</div>
            </div>
            <div className={`col them ${colState('them')}`}>
              {winTeam === 'them' && <IonIcon icon={trophy} className="trophy" />}
              <div className="name">لهم</div>
              <div className="total" ref={themTotalRef}>
                {them}
              </div>
              <div className="track">
                <span className="fill" style={{ width: pct(them) }} />
              </div>
              <div className="need">{them >= TARGET ? 'وصلوا' : `باقي ${TARGET - them}`}</div>
            </div>
          </div>

          {over && (
            <div className={`win ${us > them ? 'us' : 'them'}`}>
              <span className="win-title">{us > them ? 'فزنا!' : 'فازوا'}</span>
              <small>
                {Math.max(us, them)} – {Math.min(us, them)}
              </small>
              <button type="button" className="win-new" onClick={startNew}>
                احفظها وابدأ صكة جديدة
              </button>
            </div>
          )}
          {tied && (
            <div className="win us">
              تعادل فوق {TARGET}
              <small>العبوا يد ثانية</small>
            </div>
          )}

          {!over && (
            <div className="entry-head">
              <div className="seg" role="radiogroup" aria-label="طريقة الإدخال">
                <button
                  type="button"
                  role="radio"
                  aria-checked={!advanced}
                  className={!advanced ? 'on' : ''}
                  onClick={() => setAdvanced(false)}
                >
                  بسيط
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={advanced}
                  className={advanced ? 'on' : ''}
                  onClick={() => setAdvanced(true)}
                >
                  متقدم
                </button>
              </div>
            </div>
          )}

          {!over && advanced && <AdvancedEntry onAdd={addAdvanced} />}

          {!over && !advanced && (
            <form className="entry" autoComplete="off" onSubmit={addHand}>
              <div className="cols">
                <div className="col us">
                  <input
                    ref={usRef}
                    id="inUs"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    placeholder="0"
                    aria-label="نقاطنا في هذي اليد"
                    value={inUs}
                    onChange={(e) => setInUs(e.target.value)}
                  />
                  <div className="chips">
                    {CHIPS.map((c) => (
                      <button type="button" className="chip" key={c} onClick={() => setInUs(String(c))}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="col them">
                  <input
                    id="inThem"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    placeholder="0"
                    aria-label="نقاطهم في هذي اليد"
                    value={inThem}
                    onChange={(e) => setInThem(e.target.value)}
                  />
                  <div className="chips">
                    {CHIPS.map((c) => (
                      <button type="button" className="chip" key={c} onClick={() => setInThem(String(c))}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <SaveButton />
            </form>
          )}

          <div className="list">
            {rows.length ? (
              rows.map((r, i) => (
                <div className="row" key={i}>
                  <span className="n">{i + 1}</span>
                  <span>{r[0] || '—'}</span>
                  <span>{r[1] || '—'}</span>
                </div>
              ))
            ) : (
              <div className="empty">ما فيه أيدي مسجلة. اكتب نقاط كل فريق واضغط سجّل.</div>
            )}
          </div>

          <div className="tools">
            <button type="button" onClick={undo} disabled={!rows.length}>
              تراجع
            </button>
            <button type="button" onClick={reset} disabled={!rows.length} className={armed ? 'warn' : ''}>
              {armed ? 'متأكد؟ اضغط مرة ثانية' : 'صكة جديدة'}
            </button>
          </div>
        </div>
        {party && (
          <Celebration
            key={party.key}
            color={party.team === 'us' ? '#17463f' : '#b4352c'}
            origin={party.team === 'us' ? usTotalRef.current : themTotalRef.current}
            onDone={() => setParty(null)}
          />
        )}
      </IonContent>
    </IonPage>
  );
};

export default Home;
