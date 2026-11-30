import { IonContent, IonIcon, IonPage, useIonRouter, useIonViewWillEnter } from '@ionic/react';
import { chevronDown, chevronForward } from 'ionicons/icons';
import { useRef, useState } from 'react';

import { formatDate, formatTime, GameRecord, loadHistory, saveHistory } from '../storage';
import './Home.css';

const RESULT: Record<string, string> = { us: 'فزنا', them: 'فازوا' };

function handsLabel(n: number): string {
  if (n === 1) return 'يد وحدة';
  if (n === 2) return 'يدين';
  if (n <= 10) return `${n} أيدي`;
  return `${n} يد`;
}

const History: React.FC = () => {
  const router = useIonRouter();
  const [games, setGames] = useState<GameRecord[]>(loadHistory);
  const [open, setOpen] = useState<string | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const armTimer = useRef<number | undefined>(undefined);

  useIonViewWillEnter(() => setGames(loadHistory()));

  const wins = games.filter((g) => g.winner === 'us').length;
  const losses = games.filter((g) => g.winner === 'them').length;
  const unfinished = games.length - wins - losses;

  function arm(key: string) {
    window.clearTimeout(armTimer.current);
    setArmed(key);
    armTimer.current = window.setTimeout(() => setArmed(null), 3000);
  }
  function remove(id: string) {
    if (armed !== id) return arm(id);
    const next = games.filter((g) => g.id !== id);
    saveHistory(next);
    setGames(next);
    setArmed(null);
    setOpen(null);
  }
  function clearAll() {
    if (armed !== 'all') return arm('all');
    saveHistory([]);
    setGames([]);
    setArmed(null);
  }
  const back = () => (router.canGoBack() ? router.goBack() : router.push('/home', 'back'));

  return (
    <IonPage>
      <IonContent fullscreen className="carpet">
        <div className="sheet">
          <div className="titlebar">
            <button type="button" className="sound" onClick={back} aria-label="رجوع">
              <IonIcon icon={chevronForward} />
            </button>
            <h1>السجل</h1>
            <span />
          </div>
          <div className="sub">كل الصكات محفوظة على جهازك</div>

          <div className="stats">
            <div className="stat us">
              <b>{wins}</b>فزنا
            </div>
            <div className="stat them">
              <b>{losses}</b>فازوا
            </div>
            <div className="stat">
              <b>{unfinished}</b>ما خلصت
            </div>
          </div>

          <div className="games">
            {games.length === 0 && (
              <div className="empty">
                ما فيه صكات محفوظة. كل ما تبدأ صكة جديدة، تنحفظ اللي قبلها هنا.
              </div>
            )}
            {games.map((g) => {
              const isOpen = open === g.id;
              return (
                <div className={`game ${isOpen ? 'open' : ''}`} key={g.id}>
                  <button
                    type="button"
                    className="game-head"
                    onClick={() => setOpen(isOpen ? null : g.id)}
                    aria-expanded={isOpen}
                  >
                    <span className="game-when">
                      {formatDate(g.ended)}
                      <small>
                        {formatTime(g.ended)} · {handsLabel(g.rows.length)}
                      </small>
                    </span>
                    <span className="game-score">
                      <span className="u">{g.us}</span>
                      <span className="dash">–</span>
                      <span className="t">{g.them}</span>
                    </span>
                    <span className={`pill ${g.winner ?? 'none'}`}>{g.winner ? RESULT[g.winner] : 'ما خلصت'}</span>
                    <IonIcon icon={chevronDown} className="caret" />
                  </button>
                  {isOpen && (
                    <div className="game-body">
                      <div className="row head">
                        <span className="n" />
                        <span>لنا</span>
                        <span>لهم</span>
                      </div>
                      {g.rows.map((r, i) => (
                        <div className="row" key={i}>
                          <span className="n">{i + 1}</span>
                          <span>{r[0] || '—'}</span>
                          <span>{r[1] || '—'}</span>
                        </div>
                      ))}
                      <div className="row total-row">
                        <span className="n" />
                        <span>{g.us}</span>
                        <span>{g.them}</span>
                      </div>
                      <button
                        type="button"
                        className={`del ${armed === g.id ? 'warn' : ''}`}
                        onClick={() => remove(g.id)}
                      >
                        {armed === g.id ? 'متأكد؟ اضغط مرة ثانية' : 'احذف هذي الصكة'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {games.length > 0 && (
            <div className="tools">
              <button type="button" className={armed === 'all' ? 'warn' : ''} onClick={clearAll}>
                {armed === 'all' ? 'متأكد؟ اضغط مرة ثانية' : 'امسح السجل كله'}
              </button>
            </div>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default History;
