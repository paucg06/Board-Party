import React, { useEffect, useState } from 'react';
import {
  Flame,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Volume2,
  VolumeX,
  Users,
  MessageCircleQuestion,
  Zap,
  Bomb,
  Trophy,
} from 'lucide-react';
import AvatarCircle from './AvatarCircle.jsx';
import { speakSpanish, stopSpeaking } from '../utils/sounds.js';

const OPTION_STYLES = [
  { label: 'A', bg: '#ef4444', shadow: '#b91c1c' },
  { label: 'B', bg: '#3b82f6', shadow: '#1d4ed8' },
  { label: 'C', bg: '#eab308', shadow: '#a16207' },
  { label: 'D', bg: '#22c55e', shadow: '#15803d' },
  { label: 'E', bg: '#a855f7', shadow: '#7e22ce' },
  { label: 'F', bg: '#f97316', shadow: '#c2410c' },
];

const TYPE_META = {
  what_would: { title: '¿QUÉ HARÍA SI...?', color: '#2563eb', icon: Sparkles },
  spicy: { title: 'MODO SPICY +18', color: '#e11d48', icon: Flame },
  trivia: { title: 'INFO GENERAL', color: '#10b981', icon: MessageCircleQuestion },
  majority: { title: '¿QUÉ ELEGIRÍA LA MAYORÍA?', color: '#9333ea', icon: Users },
  who_most_likely: { title: '¿QUIÉN ES MÁS PROBABLE?', color: '#ec4899', icon: Users },
  tap_race: { title: 'CARRERA DE TAPS', color: '#f97316', icon: Zap },
  fastest_finger: { title: 'REFLEJOS RELÁMPAGO', color: '#0ea5e9', icon: Zap },
  hot_potato: { title: 'BOMBA RELOJ', color: '#dc2626', icon: Bomb },
};

export default function MinigameOverlay({ roomState, onContinue }) {
  const mg = roomState?.minigame;
  const [secondsLeft, setSecondsLeft] = useState(25);
  const [revealSecondsLeft, setRevealSecondsLeft] = useState(8);
  const [voiceOn, setVoiceOn] = useState(true);

  useEffect(() => {
    if (!mg?.endsAt || roomState.phase !== 'MINIGAME_VOTE') return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((mg.endsAt - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [mg?.endsAt, roomState.phase]);

  useEffect(() => {
    if (!mg?.revealEndsAt || roomState.phase !== 'MINIGAME_REVEAL') return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((mg.revealEndsAt - Date.now()) / 1000));
      setRevealSecondsLeft(rem);
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [mg?.revealEndsAt, roomState.phase]);

  useEffect(() => {
    if (roomState.phase === 'MINIGAME_VOTE' && mg?.prompt) {
      speakSpanish(mg.prompt, voiceOn);
    } else {
      stopSpeaking();
    }
    return () => stopSpeaking();
  }, [mg?.id, mg?.prompt, roomState.phase, voiceOn]);

  if (!mg) return null;

  const subject = roomState.players.find((p) => p.id === mg.subjectPlayerId);
  const isReveal = roomState.phase === 'MINIGAME_REVEAL';
  const results = mg.results;
  const votedSet = new Set(mg.votedPlayerIds || []);
  const tMeta = TYPE_META[mg.type] || TYPE_META.what_would;
  const TypeIcon = tMeta.icon;
  const isMajorityMode = mg.type === 'majority' || mg.type === 'who_most_likely';
  const isQuizMode = mg.type === 'trivia';
  const isActionMode = mg.type === 'tap_race' || mg.type === 'fastest_finger' || mg.type === 'hot_potato';
  const winIdx = results?.winningOption ?? results?.subjectChoice ?? 0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        background: 'rgba(15, 23, 42, 0.78)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        className="glass-panel animate-pop"
        style={{
          width: 'min(960px, 96vw)',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '28px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {/* Top Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              className="font-display"
              style={{
                background: tMeta.color || '#2563eb',
                color: '#fff',
                padding: '7px 16px',
                borderRadius: '999px',
                fontSize: 16,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              {mg.type === 'spicy' ? <Flame size={17} /> : <TypeIcon size={17} />}
              {mg.type === 'who_most_likely'
                ? '¿QUIÉN ES MÁS PROBABLE? (SEÑALA A UNO)'
                : isActionMode
                  ? tMeta.title
                  : isQuizMode
                    ? 'CULTURA GENERAL (TODOS VOTAN)'
                    : isMajorityMode
                      ? '¿QUÉ ELEGIRÍA LA MAYORÍA? (VOTO DE GRUPO)'
                      : mg.type === 'spicy'
                        ? `MODO SPICY: SOBRE ${subject?.name?.toUpperCase() || ''}`
                        : `ADIVINA SOBRE ${subject?.name?.toUpperCase() || ''}`}
            </span>

            {mg.isRoundMinigame && (
              <span
                className="font-display"
                style={{
                  background: '#f59e0b',
                  color: '#0f172a',
                  padding: '6px 14px',
                  borderRadius: '999px',
                  fontSize: 14,
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Trophy size={15} /> MINIJUEGO DE RONDA · 1º = DADO DORADO
              </span>
            )}

            <button
              className="party-btn"
              onClick={() => {
                const next = !voiceOn;
                setVoiceOn(next);
                if (!next) stopSpeaking();
                else if (mg.prompt) speakSpanish(mg.prompt, true);
              }}
              style={{
                padding: '6px 12px',
                fontSize: 13,
                background: voiceOn ? '#e0f2fe' : '#f1f5f9',
                color: voiceOn ? '#0369a1' : '#64748b',
              }}
            >
              {voiceOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              {voiceOn ? 'Voz ON' : 'Voz OFF'}
            </button>
          </div>

          {!isReveal ? (
            <div
              className="font-display"
              style={{
                background: secondsLeft <= 5 ? '#ef4444' : '#0f172a',
                color: '#fff',
                padding: '6px 18px',
                borderRadius: '999px',
                fontSize: 22,
                fontWeight: 700,
                minWidth: 74,
                textAlign: 'center',
              }}
            >
              {secondsLeft}s
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                className="font-display"
                style={{
                  background: '#0f172a',
                  color: '#fde047',
                  padding: '8px 16px',
                  borderRadius: '999px',
                  fontSize: 16,
                  fontWeight: 700,
                  border: '2px solid #f59e0b',
                }}
              >
                Volviendo al tablero en {revealSecondsLeft}s...
              </div>
              <button
                className="party-btn btn-emerald"
                style={{ padding: '10px 20px', fontSize: 16 }}
                onClick={onContinue}
              >
                Seguir ya <ArrowRight size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Question Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            background: '#fffbeb',
            border: '3px solid #fde68a',
            borderRadius: 20,
            padding: '18px 22px',
          }}
        >
          {!isMajorityMode && !isQuizMode && !isActionMode && <AvatarCircle player={subject} size={78} borderWidth={4} />}
          <div>
            <h2 style={{ fontSize: 'clamp(22px, 2.8vw, 34px)', lineHeight: 1.2, color: '#0f172a' }}>
              {mg.prompt}
            </h2>
            <p style={{ marginTop: 6, fontSize: 15, color: '#475569', fontWeight: 800 }}>
              {isReveal
                ? results?.summaryNote || '¡Puntos repartidos para la Tienda de Puteo!'
                : mg.type === 'tap_race'
                  ? 'Machaca el botón de tu móvil durante 9 segundos: quien más taps haga gana.'
                  : mg.type === 'fastest_finger'
                    ? 'Cuando la pantalla cambie a VERDE, pulsa antes que nadie. Si te adelantas quedas eliminado.'
                    : mg.type === 'hot_potato'
                      ? 'Cuanto más aguantes antes de saltar, más puntos ganas... pero si explota, 0 puntos.'
                      : mg.type === 'who_most_likely'
                        ? 'Señala a un jugador del grupo en tu móvil. Quien coincida con la mayoría gana puntos.'
                        : isQuizMode
                          ? 'Votad todos la respuesta correcta: cuanto más rápido aciertes, más puntos ganas.'
                          : isMajorityMode
                            ? 'Voto de grupo: quienes elijan la opción más votada por la mayoría ganan puntos según su rapidez.'
                            : `Adivina qué elegirá ${subject?.name}: si aciertan algunos (ni todos ni ninguno), acertantes ganan por velocidad y ${subject?.name} x1.5.`}
            </p>
          </div>
        </div>

        {/* ACTION MINIGAMES LIVE ARENA OR REVEAL PODIUM */}
        {isActionMode ? (
          isReveal && results?.ranking ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {results.ranking.map((entry, idx) => {
                const pl = roomState.players.find((p) => p.id === entry.playerId);
                if (!pl) return null;
                const rew = results.rewards?.[pl.id];
                const medal = idx === 0 ? '#f59e0b' : idx === 1 ? '#94a3b8' : idx === 2 ? '#b45309' : '#334155';
                return (
                  <div
                    key={pl.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 18px',
                      borderRadius: 16,
                      background: idx === 0 ? '#fef3c7' : '#f8fafc',
                      border: `3px solid ${idx === 0 ? '#f59e0b' : '#e2e8f0'}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span
                        className="font-display"
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          background: medal,
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 18,
                          fontWeight: 800,
                        }}
                      >
                        {idx + 1}º
                      </span>
                      <AvatarCircle player={pl} size={46} borderWidth={3} />
                      <div>
                        <div className="font-display" style={{ fontSize: 20, color: '#0f172a' }}>{pl.name}</div>
                        <div style={{ fontSize: 14, fontWeight: 800, color: '#475569' }}>{entry.scoreLabel}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {rew?.goldDice && (
                        <span
                          className="font-display"
                          style={{
                            background: '#fbbf24',
                            color: '#0f172a',
                            padding: '5px 12px',
                            borderRadius: 999,
                            fontSize: 14,
                            fontWeight: 800,
                          }}
                        >
                          DADO DORADO
                        </span>
                      )}
                      {rew?.points > 0 && (
                        <span
                          className="font-display"
                          style={{
                            background: '#16a34a',
                            color: '#fff',
                            padding: '5px 14px',
                            borderRadius: 999,
                            fontSize: 16,
                            fontWeight: 800,
                          }}
                        >
                          +{rew.points} pts
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : mg.type === 'tap_race' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {roomState.players.map((pl) => {
                const count = mg.taps?.[pl.id] || 0;
                const maxTaps = Math.max(25, ...Object.values(mg.taps || {}));
                const pct = Math.min(100, Math.round((count / maxTaps) * 100));
                return (
                  <div
                    key={pl.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      background: '#f8fafc',
                      padding: '10px 14px',
                      borderRadius: 16,
                      border: '2px solid #e2e8f0',
                    }}
                  >
                    <AvatarCircle player={pl} size={44} borderWidth={3} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span className="font-display" style={{ fontSize: 16, color: '#0f172a' }}>{pl.name}</span>
                        <span className="font-display" style={{ fontSize: 16, color: '#ea580c' }}>{count} taps</span>
                      </div>
                      <div style={{ height: 18, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: pl.color || '#f97316',
                            transition: 'width 0.1s linear',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : mg.type === 'fastest_finger' ? (
            <div
              style={{
                borderRadius: 24,
                padding: '44px 24px',
                textAlign: 'center',
                background: mg.reflexState === 'GO' ? '#16a34a' : '#dc2626',
                color: '#ffffff',
                boxShadow: '0 10px 28px rgba(0,0,0,0.22)',
                transition: 'background 0.08s ease',
              }}
            >
              <div className="font-display" style={{ fontSize: 'clamp(36px, 5vw, 64px)', fontWeight: 900 }}>
                {mg.reflexState === 'GO' ? '¡PULSA YA!' : 'ESPERA... ¡NO PULSES!'}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
                {roomState.players.map((pl) => {
                  const ms = mg.reflexTimes?.[pl.id];
                  const failed = mg.reflexFalseStarts?.includes(pl.id);
                  return (
                    <div
                      key={pl.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        background: 'rgba(15,23,42,0.55)',
                        padding: '6px 14px',
                        borderRadius: 999,
                      }}
                    >
                      <AvatarCircle player={pl} size={30} borderWidth={2} />
                      <span style={{ fontWeight: 800, fontSize: 14 }}>
                        {pl.name}: {failed ? 'ELIMINADO' : ms !== undefined ? `${ms} ms` : '...'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              style={{
                borderRadius: 24,
                padding: '36px 24px',
                textAlign: 'center',
                background: '#7f1d1d',
                color: '#ffffff',
                border: '4px solid #f97316',
              }}
            >
              <div className="font-display" style={{ fontSize: 'clamp(32px, 4.5vw, 54px)', fontWeight: 900 }}>
                BOMBA ACTIVA — TIC, TAC...
              </div>
              <p style={{ marginTop: 8, fontSize: 16, fontWeight: 700, color: '#fde68a' }}>
                ¡Pulsa SALTAR en tu móvil antes de que reviente!
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
                {roomState.players.map((pl) => {
                  const bailed = mg.bombBailed?.[pl.id];
                  return (
                    <div
                      key={pl.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        background: bailed !== undefined ? '#16a34a' : 'rgba(15,23,42,0.65)',
                        padding: '7px 14px',
                        borderRadius: 999,
                      }}
                    >
                      <AvatarCircle player={pl} size={32} borderWidth={2} />
                      <span style={{ fontWeight: 800, fontSize: 14 }}>
                        {pl.name}: {bailed !== undefined ? `¡A SALVO (${(bailed / 1000).toFixed(1)}s)!` : 'Aguantando...'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        ) : (
          /* Dynamic Kahoot Option Cards (2, 4, or up to 6 for Most Likely!) */
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 16,
            }}
          >
          {mg.options.map((opt, idx) => {
            const st = OPTION_STYLES[idx % OPTION_STYLES.length];
            const isCorrect = isReveal && winIdx === idx;
            const voters = isReveal
              ? roomState.players.filter((p) => mg.votes?.[p.id] === idx)
              : [];

            return (
              <div
                key={idx}
                style={{
                  background: st.bg,
                  color: '#ffffff',
                  borderRadius: 22,
                  padding: mg.options.length === 2 ? '32px 24px' : '20px 22px',
                  boxShadow: isCorrect
                    ? `0 0 0 5px #fde047, 0 8px 0 ${st.shadow}`
                    : `0 6px 0 ${st.shadow}`,
                  opacity: isReveal && !isCorrect ? 0.5 : 1,
                  transform: isCorrect ? 'scale(1.02)' : 'scale(1)',
                  transition: 'all 0.25s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span
                    className="font-display"
                    style={{
                      background: 'rgba(0,0,0,0.22)',
                      width: 42,
                      height: 42,
                      minWidth: 42,
                      borderRadius: 14,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      fontWeight: 700,
                    }}
                  >
                    {st.label}
                  </span>
                  <span
                    className="font-display"
                    style={{
                      fontSize: mg.options.length === 2 ? 'clamp(24px, 2.8vw, 34px)' : 'clamp(20px, 2.2vw, 28px)',
                      fontWeight: 700,
                      lineHeight: 1.15,
                    }}
                  >
                    {opt}
                  </span>
                </div>

                {isReveal && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {voters.map((vp) => (
                        <AvatarCircle key={vp.id} player={vp} size={34} borderWidth={2} />
                      ))}
                    </div>
                    {isCorrect && (
                      <span
                        className="font-display"
                        style={{
                          background: '#fef08a',
                          color: '#0f172a',
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 13,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <CheckCircle2 size={15} /> {isMajorityMode ? 'MAYORÍA' : subject?.name?.toUpperCase()}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}

        {/* Bottom Status: Who has voted / Board Rewards */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {roomState.players.map((p) => {
            const hasVoted = votedSet.has(p.id);
            const reward = isReveal ? results?.rewards?.[p.id] : null;
            return (
              <div
                key={p.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '5px 12px 5px 6px',
                  borderRadius: 999,
                  background: isReveal
                    ? reward
                      ? '#dcfce7'
                      : '#f1f5f9'
                    : hasVoted
                      ? '#dbeafe'
                      : '#f1f5f9',
                  border: `2px solid ${hasVoted ? '#3b82f6' : '#cbd5e1'}`,
                  opacity: hasVoted || isReveal ? 1 : 0.65,
                }}
              >
                <AvatarCircle player={p} size={28} borderWidth={2} />
                <span style={{ fontWeight: 800, fontSize: 13 }}>{p.name}</span>
                {!isReveal && hasVoted && <CheckCircle2 size={16} color="#16a34a" />}
                {isReveal && reward?.points && (
                  <span
                    className="font-display"
                    style={{
                      background: '#f59e0b',
                      color: '#0f172a',
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 12,
                    }}
                  >
                    +{reward.points} pts
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
