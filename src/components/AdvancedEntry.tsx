import { useMemo, useState } from 'react';

import { cardTotal, EMPTY_PROJECTS, HandResult, Mode, Mult, Projects, scoreHand, Team } from '../calc';

interface Props {
  onAdd: (us: number, them: number, result: HandResult) => void;
}

type ProjKey = keyof Projects;

const PROJ_LABELS: Record<Mode, [ProjKey, string][]> = {
  sun: [
    ['sira', 'سرا'],
    ['fifty', 'خمسين'],
    ['hundred', 'مية'],
    ['fourHundred', 'أربعمية'],
  ],
  hokm: [
    ['sira', 'سرا'],
    ['fifty', 'خمسين'],
    ['hundred', 'مية'],
    ['baloot', 'بلوت'],
  ],
};
const MULTS: Record<Mode, [Mult, string][]> = {
  sun: [
    [1, 'عادي'],
    [2, 'دبل'],
  ],
  hokm: [
    [1, 'عادي'],
    [2, 'دبل'],
    [3, 'ثري'],
    [4, 'فور'],
    ['gahwa', 'قهوة'],
  ],
};
const TEAM_AR: Record<Team, string> = { us: 'لنا', them: 'لهم' };

function Seg<T extends string | number>(props: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg-row">
      <span className="seg-label">{props.label}</span>
      <div className="seg" role="radiogroup" aria-label={props.label}>
        {props.options.map(([v, text]) => (
          <button
            type="button"
            key={String(v)}
            role="radio"
            aria-checked={props.value === v}
            className={props.value === v ? 'on' : ''}
            onClick={() => props.onChange(v)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

const AdvancedEntry: React.FC<Props> = ({ onAdd }) => {
  const [mode, setMode] = useState<Mode>('hokm');
  const [buyer, setBuyer] = useState<Team>('us');
  const [raw, setRaw] = useState<{ side: Team; value: string }>({ side: 'us', value: '' });
  const [kaboot, setKaboot] = useState<Team | 'none'>('none');
  const [mult, setMult] = useState<Mult>(1);
  const [proj, setProj] = useState<{ us: Projects; them: Projects }>({
    us: { ...EMPTY_PROJECTS },
    them: { ...EMPTY_PROJECTS },
  });

  const total = cardTotal(mode);
  const n = raw.value === '' ? null : parseInt(raw.value, 10);
  const valid = n !== null && Number.isFinite(n) && n >= 0 && n <= total;
  const shown = (side: Team) => {
    if (raw.side === side) return raw.value;
    return valid ? String(total - (n as number)) : '';
  };
  const rawUs = n === null || !Number.isFinite(n) ? null : raw.side === 'us' ? n : total - n;

  const result = useMemo(
    () =>
      scoreHand({
        mode,
        buyer,
        rawUs,
        kaboot: kaboot === 'none' ? null : kaboot,
        projects: proj,
        mult,
      }),
    [mode, buyer, rawUs, kaboot, proj, mult],
  );

  function changeMode(m: Mode) {
    setMode(m);
    if (m === 'sun' && mult !== 1 && mult !== 2) setMult(1);
    setProj((p) => ({
      us: { ...p.us, baloot: m === 'sun' ? 0 : p.us.baloot, fourHundred: m === 'hokm' ? 0 : p.us.fourHundred },
      them: {
        ...p.them,
        baloot: m === 'sun' ? 0 : p.them.baloot,
        fourHundred: m === 'hokm' ? 0 : p.them.fourHundred,
      },
    }));
  }
  function step(team: Team, key: ProjKey, d: number) {
    setProj((p) => ({
      ...p,
      [team]: { ...p[team], [key]: Math.max(0, Math.min(key === 'baloot' ? 1 : 4, p[team][key] + d)) },
    }));
  }
  function reset() {
    setRaw({ side: 'us', value: '' });
    setKaboot('none');
    setMult(1);
    setProj({ us: { ...EMPTY_PROJECTS }, them: { ...EMPTY_PROJECTS } });
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!result.ok) return;
    onAdd(result.us, result.them, result);
    reset();
  }

  const outcomeText = () => {
    if (!result.ok) return null;
    const parts: string[] = [];
    if (result.outcome === 'kaboot') parts.push(`كبوت ${TEAM_AR[result.winner]}`);
    else if (result.outcome === 'made') parts.push('المشتري جابها');
    else parts.push('خسرانة، النقاط كلها للخصم');
    if (mult !== 1) parts.push(`×${mult}`);
    return parts.join(' · ');
  };

  return (
    <form className="entry adv" autoComplete="off" onSubmit={submit}>
      <Seg
        label="اللعب"
        value={mode}
        options={[
          ['sun', 'صن'],
          ['hokm', 'حكم'],
        ]}
        onChange={changeMode}
      />
      <Seg
        label="المشتري"
        value={buyer}
        options={[
          ['us', 'لنا'],
          ['them', 'لهم'],
        ]}
        onChange={setBuyer}
      />

      <div className="cols">
        {(['us', 'them'] as Team[]).map((t) => (
          <div className={`col ${t}`} key={t}>
            <label className="adv-label" htmlFor={`raw-${t}`}>
              {t === 'us' ? 'أكلنا' : 'أكلهم'}
            </label>
            <input
              id={`raw-${t}`}
              type="number"
              inputMode="numeric"
              min={0}
              max={total}
              placeholder="0"
              disabled={kaboot !== 'none'}
              value={kaboot !== 'none' ? '' : shown(t)}
              onChange={(e) => setRaw({ side: t, value: e.target.value })}
            />
            <div className="steps">
              {PROJ_LABELS[mode].map(([key, label]) => (
                <div className="step" key={key}>
                  <span>{label}</span>
                  <div className="step-ctl">
                    <button
                      type="button"
                      aria-label={`نقص ${label}`}
                      onClick={() => step(t, key, -1)}
                      disabled={proj[t][key] === 0}
                    >
                      −
                    </button>
                    <b className={proj[t][key] ? 'has' : ''}>{proj[t][key]}</b>
                    <button type="button" aria-label={`زد ${label}`} onClick={() => step(t, key, 1)}>
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="adv-hint">مجموع الأكل {total} مع الأرض. اكتب أكل فريق واحد والثاني يطلع لحاله.</div>

      <Seg
        label="كبوت"
        value={kaboot}
        options={[
          ['none', 'لا'],
          ['us', 'لنا'],
          ['them', 'لهم'],
        ]}
        onChange={setKaboot}
      />
      <Seg label="الدبل" value={mult} options={MULTS[mode]} onChange={setMult} />

      <div className={`preview ${result.ok ? result.winner : 'none'}`} aria-live="polite">
        {result.ok && result.gahwa ? (
          <>
            <div className="preview-nums">
              <span>
                <b>{TEAM_AR[result.winner]}</b> ياخذون اللعبة
              </span>
            </div>
            <small>قهوة: تكتمل نقاطهم إلى 152</small>
          </>
        ) : result.ok ? (
          <>
            <div className="preview-nums">
              <span>
                لنا <b>+{result.us}</b>
              </span>
              <span>
                لهم <b>+{result.them}</b>
              </span>
            </div>
            <small>{outcomeText()}</small>
          </>
        ) : (
          <small>{raw.value === '' ? 'اكتب الأكل عشان تطلع النتيجة' : result.error}</small>
        )}
      </div>

      <button className="add" type="submit" disabled={!result.ok}>
        سجّل
      </button>
    </form>
  );
};

export default AdvancedEntry;
