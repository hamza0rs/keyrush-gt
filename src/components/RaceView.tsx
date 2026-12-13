import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ArrowLeft, Clock3, Download, Expand, Flag, Gauge, Keyboard, Minimize2, RotateCcw, ShieldCheck, Sparkles, Trophy, Zap } from 'lucide-react';
import { GameCanvas } from './GameCanvas';
import { calculateMetrics } from '../lib/typing';
import { getPassage } from '../lib/passages';
import { calculateXpEarned } from '../lib/storage';
import { playSoundCue } from '../lib/sound';
import type { Difficulty, ExerciseLanguage, GameMode, RaceConfig, RaceResult, UserProfile } from '../types';

interface RaceViewProps {
  config: RaceConfig;
  profile: UserProfile;
  onComplete: (result: RaceResult) => void;
  onExit: () => void;
}

const difficultyNames: Difficulty[] = ['beginner', 'intermediate', 'advanced', 'professional', 'elite'];
const difficultyWpm: Record<Difficulty, number> = { beginner: 23, intermediate: 32, advanced: 43, professional: 57, elite: 70 };
function countWordsTyped(text: string, typedCharacters: number, looping: boolean): number {
  if (!text.length || typedCharacters <= 0) return 0;
  const fullLoops = looping ? Math.floor(typedCharacters / text.length) : 0;
  const remainder = looping ? typedCharacters % text.length : Math.min(typedCharacters, text.length);
  const wordsPerLoop = (text.match(/\S+\s/g) ?? []).length + (text.endsWith(' ') ? 0 : 1);
  const prefix = text.slice(0, remainder);
  const completedInPrefix = (prefix.match(/\S+\s/g) ?? []).length;
  const lastWordCompleted = remainder > 0 && !/\s$/.test(prefix) && (remainder === text.length || /\s/.test(text[remainder] ?? ''));
  return fullLoops * wordsPerLoop + completedInPrefix + Number(lastWordCompleted);
}

const labels: Record<GameMode, string> = {
  quick: 'QUICK RACE', time: 'TIME ATTACK', endless: 'ENDLESS HIGHWAY', ghost: 'GHOST RACE', accuracy: 'PRECISION RUN', daily: 'DAILY CHALLENGE', boss: 'BOSS RACE', practice: 'PRACTICE SESSION',
};

export function RaceView({ config, profile, onComplete, onExit }: RaceViewProps) {
  const language = config.language ?? profile.settings.exerciseLanguage;
  const text = useMemo(() => config.customText?.trim() || getPassage(config.mode, language), [config.customText, config.mode, language]);
  const [difficulty, setDifficulty] = useState<Difficulty>(config.difficulty);
  const [durationSeconds, setDurationSeconds] = useState(config.durationSeconds ?? 60);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [lost, setLost] = useState(false);
  const [typedIndex, setTypedIndex] = useState(0);
  const [totalKeys, setTotalKeys] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [nitroUsed, setNitroUsed] = useState(false);
  const [nitroBoost, setNitroBoost] = useState(0);
  const [result, setResult] = useState<RaceResult | null>(null);
  const [mistakesByKey, setMistakesByKey] = useState<Record<string, number>>({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const racePageRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef(0);
  const completedRef = useRef(false);
  const typingRef = useRef<HTMLDivElement>(null);
  const wrongTimeoutRef = useRef<number | null>(null);

  const isTimed = config.mode === 'time';
  const isEndless = config.mode === 'endless';
  const isPractice = config.mode === 'practice';
  const isArabic = language === 'ar';
  const isLooping = isEndless || isTimed;
  const currentIndex = isLooping ? typedIndex % text.length : Math.min(typedIndex, text.length);
  const focusWordIndex = useMemo(() => {
    let index = currentIndex;
    while (index < text.length && /\s/u.test(text[index] ?? '')) index += 1;
    if (index >= text.length && isLooping) index = 0;
    if (index >= text.length && text.length > 0) index = text.length - 1;
    return index;
  }, [currentIndex, text, isLooping]);
  const focusWordStart = useMemo(() => {
    let index = focusWordIndex;
    while (index > 0 && !/\s/u.test(text[index - 1] ?? '')) index -= 1;
    return index;
  }, [focusWordIndex, text]);
  const focusWordEnd = useMemo(() => {
    let index = focusWordIndex;
    while (index < text.length && !/\s/u.test(text[index] ?? '')) index += 1;
    return index;
  }, [focusWordIndex, text]);
  const focusWord = text.slice(focusWordStart, focusWordEnd);
  const typedInFocusWord = Math.max(0, Math.min(focusWord.length, currentIndex - focusWordStart));
  const accuracy = totalKeys === 0 ? 100 : Math.round(((typedIndex) / totalKeys) * 1000) / 10;
  const wpm = elapsedMs > 0 ? Math.round((typedIndex / 5) / (elapsedMs / 60_000)) : 0;
  const basePlayerProgress = isLooping ? (typedIndex % text.length) / text.length * 100 : Math.min(100, typedIndex / text.length * 100);
  const playerProgress = Math.min(100, basePlayerProgress + nitroBoost);
  const aiBase = useMemo(() => config.mode === 'ghost' ? Math.max(22, profile.races.reduce((best, race) => Math.max(best, race.wpm), 0) || 36) : difficultyWpm[difficulty], [config.mode, profile.races, difficulty]);
  const opponentSpeeds = useMemo(() => config.mode === 'ghost' ? [aiBase] : [aiBase * 0.84, aiBase, aiBase * 1.08], [config.mode, aiBase]);
  const opponentProgress = opponentSpeeds.map((speed) => Math.min(100, elapsedMs / 1000 * (speed / 12) / text.length * 100));
  const nitroCharge = Math.min(100, Math.floor(combo / 2) * 5);
  const timeRemaining = Math.max(0, durationSeconds - Math.floor(elapsedMs / 1000));

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === racePageRef.current);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  // Keep the active character visible inside the passage viewport. This scrolls only
  // the text panel, never the whole course page, so the track and controls stay in view.
  useEffect(() => {
    const container = typingRef.current;
    const activeCharacter = container?.querySelector<HTMLElement>('.current-character');
    if (!container || !activeCharacter) return;
    const containerRect = container.getBoundingClientRect();
    const characterRect = activeCharacter.getBoundingClientRect();
    const topEdge = containerRect.top + 18;
    const bottomEdge = containerRect.bottom - 18;
    if (characterRect.bottom > bottomEdge) {
      container.scrollTop += characterRect.bottom - bottomEdge;
    } else if (characterRect.top < topEdge) {
      container.scrollTop -= topEdge - characterRect.top;
    }
  }, [currentIndex]);

  const toggleFullscreen = useCallback(async () => {
    const element = racePageRef.current;
    if (!element) return;
    try {
      if (document.fullscreenElement === element) {
        await document.exitFullscreen();
      } else if (element.requestFullscreen) {
        await element.requestFullscreen();
      }
    } catch (error) {
      console.error('Unable to toggle fullscreen mode:', error);
    }
  }, []);

  const resetRace = useCallback(() => {
    setStarted(false);
    setFinished(false);
    setLost(false);
    setTypedIndex(0);
    setTotalKeys(0);
    setMistakes(0);
    setCombo(0);
    setMaxCombo(0);
    setElapsedMs(0);
    setWrongKey(null);
    setNitroUsed(false);
    setNitroBoost(0);
    setResult(null);
    setMistakesByKey({});
    completedRef.current = false;
  }, []);

  const startRace = useCallback(() => {
    resetRace();
    startTimeRef.current = Date.now();
    setStarted(true);
    playSoundCue('start', profile.settings.soundEnabled);
    window.setTimeout(() => typingRef.current?.focus(), 50);
  }, [profile.settings.soundEnabled, resetRace]);

  const finishRace = useCallback((wasLost = false) => {
    if (completedRef.current) return;
    setLost(wasLost);
    setFinished(true);
  }, []);

  useEffect(() => {
    if (!started || finished) return;
    const timer = window.setInterval(() => {
      const nextElapsed = Date.now() - startTimeRef.current;
      setElapsedMs(nextElapsed);
      const leader = opponentSpeeds.some((speed) => nextElapsed / 1000 * (speed / 12) / text.length >= 1);
      if (!isTimed && !isEndless && !isPractice && config.mode !== 'accuracy' && leader && typedIndex < text.length) finishRace(true);
      if (isTimed && nextElapsed >= durationSeconds * 1000) finishRace(false);
    }, 100);
    return () => window.clearInterval(timer);
  }, [started, finished, opponentSpeeds, text.length, isTimed, isEndless, isPractice, config.mode, durationSeconds, typedIndex, finishRace]);

  useEffect(() => {
    if (!finished || !started || completedRef.current) return;
    completedRef.current = true;
    const actualElapsed = Math.max(1, Date.now() - startTimeRef.current);
    const words = countWordsTyped(text, typedIndex, isLooping);
    const metrics = calculateMetrics(typedIndex, typedIndex, totalKeys, actualElapsed, text.length, words, maxCombo, difficulty);
    const won = !lost && (config.mode === 'daily'
      ? metrics.progress >= 100 && metrics.wpm >= 40 && metrics.accuracy >= 95
      : (isEndless || isTimed || isPractice) ? typedIndex > 0
        : (config.mode === 'accuracy' || config.mode === 'boss') ? metrics.accuracy >= 96 && metrics.progress >= 100
          : metrics.progress >= 100);
    const baseResult: RaceResult = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: new Date().toISOString(),
      mode: config.mode,
      wpm: metrics.wpm,
      accuracy: metrics.accuracy,
      score: metrics.score + (nitroUsed ? 20 : 0),
      correctChars: typedIndex,
      words,
      durationMs: actualElapsed,
      won,
      maxCombo,
      mistakesByKey,
    };
    const nextResult: RaceResult = { ...baseResult, xpEarned: calculateXpEarned(baseResult, profile) };
    setResult(nextResult);
    playSoundCue(won ? 'win' : 'finish', profile.settings.soundEnabled);
    onComplete(nextResult);
  }, [finished, started, text, typedIndex, totalKeys, maxCombo, difficulty, lost, isEndless, isTimed, isPractice, isLooping, config.mode, nitroUsed, mistakesByKey, profile.settings.soundEnabled, onComplete]);

  useEffect(() => () => {
    if (wrongTimeoutRef.current !== null) window.clearTimeout(wrongTimeoutRef.current);
  }, []);

  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (!started || finished || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    event.preventDefault();
    const expected = text[isLooping ? typedIndex % text.length : typedIndex];
    if (expected === undefined) return;
    setTotalKeys((value) => value + 1);
    if (event.key === expected) {
      setTypedIndex((value) => value + 1);
      setCombo((value) => value + 1);
      setMaxCombo((maximum) => Math.max(maximum, combo + 1));
      if ((combo + 1) % 12 === 0) playSoundCue('combo', profile.settings.soundEnabled);
      setWrongKey(null);
      if (!isLooping && typedIndex + 1 >= text.length) finishRace(false);
    } else {
      setMistakes((value) => value + 1);
      setCombo(0);
      setWrongKey(event.key === ' ' ? 'space' : event.key);
      setMistakesByKey((map) => ({ ...map, [event.key]: (map[event.key] ?? 0) + 1 }));
      if (wrongTimeoutRef.current !== null) window.clearTimeout(wrongTimeoutRef.current);
      wrongTimeoutRef.current = window.setTimeout(() => setWrongKey(null), 250);
    }
  }, [started, finished, text, isLooping, typedIndex, combo, profile.settings.soundEnabled, finishRace]);

  const snapshot = useMemo(() => ({
    playerProgress,
    opponentProgress: isPractice || isEndless ? [] : opponentProgress,
    carColor: profile.settings.carColor,
    elapsedSeconds: elapsedMs / 1000,
    nitro: nitroUsed,
    finished,
    reducedMotion: profile.settings.reducedMotion,
  }), [playerProgress, isPractice, isEndless, opponentProgress, profile.settings.carColor, elapsedMs, nitroUsed, finished, profile.settings.reducedMotion]);

  const prettyTime = `${String(Math.floor(elapsedMs / 60_000)).padStart(2, '0')}:${String(Math.floor((elapsedMs % 60_000) / 1000)).padStart(2, '0')}`;
  const targetCharacters = text.split('');
  const liveWords = countWordsTyped(text, typedIndex, isLooping);
  const liveScore = calculateMetrics(typedIndex, typedIndex, totalKeys, Math.max(1, elapsedMs), text.length, liveWords, maxCombo, difficulty).score;
  const hasNitro = nitroCharge >= 100 && !nitroUsed;
  const downloadResultCard = useCallback(() => {
    if (!result) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const context = canvas.getContext('2d');
    if (!context) return;
    const gradient = context.createLinearGradient(0, 0, 1200, 630);
    gradient.addColorStop(0, '#0b1726');
    gradient.addColorStop(1, '#102c40');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1200, 630);
    context.strokeStyle = 'rgba(64,217,255,.35)';
    context.lineWidth = 2;
    context.strokeRect(36, 36, 1128, 558);
    context.fillStyle = '#45d9fa';
    context.font = '700 26px Arial';
    context.fillText('KEYRUSH GT', 78, 105);
    context.fillStyle = '#8ba5ba';
    context.font = '500 18px Arial';
    context.fillText('TYPE FAST. RACE FASTER.', 80, 142);
    context.fillStyle = '#eff8ff';
    context.font = '800 66px Arial';
    context.fillText(`${result.wpm} WPM`, 78, 285);
    context.fillStyle = '#45d9fa';
    context.font = '700 27px Arial';
    context.fillText(`${result.accuracy}% ACCURACY`, 82, 342);
    context.fillStyle = '#d8e8f3';
    context.font = '500 23px Arial';
    context.fillText(`${result.score.toLocaleString()} POINTS  ·  ${result.maxCombo} MAX COMBO`, 82, 405);
    context.fillStyle = '#8ba5ba';
    context.font = '500 18px Arial';
    context.fillText(new Date(result.date).toLocaleDateString(), 82, 520);
    context.textAlign = 'right';
    context.fillStyle = '#8ba5ba';
    context.fillText(result.won ? 'CHECKERED FLAG' : 'NEXT RUN, BETTER RUN', 1115, 520);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'keyrush-gt-result.png';
      anchor.click();
      URL.revokeObjectURL(url);
    });
  }, [result]);

  return (
    <div ref={racePageRef} className={`race-page race-session-layout ${isFullscreen ? 'race-page-fullscreen' : ''}`}>
      <div className="page-heading race-heading">
        <button className="icon-button" onClick={onExit} aria-label="Back to dashboard"><ArrowLeft size={18} /></button>
        <div>
          <div className="eyebrow">RACE CONTROL / {labels[config.mode]}</div>
          <h1>{config.mode === 'practice' ? 'Practice lane' : 'The starting grid'}</h1>
        </div>
        <div className="race-heading-right">
          <span className="live-indicator"><i /> LOCAL SESSION</span>
          <button className="subtle-button fullscreen-button" onClick={toggleFullscreen} aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'} title={isFullscreen ? 'Exit full screen (Esc)' : 'Enter full screen'}>{isFullscreen ? <Minimize2 size={16} /> : <Expand size={16} />}<span>{isFullscreen ? 'EXIT FULL SCREEN' : 'FULL SCREEN'}</span></button>
          <button className="subtle-button" onClick={resetRace}><RotateCcw size={15} /> Reset</button>
        </div>
      </div>

      {!started && !result && (
        <div className="pre-race-banner">
          <div className="pre-race-copy">
            <span className="eyebrow">READY WHEN YOU ARE</span>
            <h2>Find your rhythm.<br /><em>Own the track.</em></h2>
            <p>Every correct character moves your car. Mistakes cost accuracy, not your momentum — keep your focus and build a clean streak.</p>
          </div>
          <div className="pre-race-controls">
            {!isPractice && !isEndless && config.mode !== 'daily' && config.mode !== 'ghost' && (
              <label className="field-label">RACE DIFFICULTY
                <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)}>
                  {difficultyNames.map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}
                </select>
              </label>
            )}
            {isTimed && <label className="field-label">TIME LIMIT
              <select value={durationSeconds} onChange={(event) => setDurationSeconds(Number(event.target.value))}>
                <option value={30}>30 seconds</option><option value={60}>60 seconds</option><option value={120}>120 seconds</option>
              </select>
            </label>}
            {config.mode === 'daily' && <div className="daily-target-note"><strong>DAILY TARGET</strong><span>40 WPM minimum</span><span>95% accuracy minimum</span></div>}
            <button className="primary-button start-race-button" onClick={startRace}><Zap size={18} fill="currentColor" /> START ENGINE</button>
            <span className="helper-text"><Keyboard size={13} /> Use your physical keyboard to type the highlighted text.</span>
          </div>
        </div>
      )}

      {(started || result) && (
        <div className="race-metrics-strip">
          <div className="race-metric"><span>LIVE WPM</span><strong>{result?.wpm ?? wpm}</strong><small>words / min</small></div>
          <div className="race-metric"><span>ACCURACY</span><strong>{result?.accuracy ?? accuracy}<small>%</small></strong><small>precision</small></div>
          <div className="race-metric"><span>COMBO</span><strong>{result?.maxCombo ?? combo}<small>x</small></strong><small>best streak {maxCombo}</small></div>
          <div className="race-metric"><span>{isTimed ? 'TIME LEFT' : 'ELAPSED'}</span><strong>{isTimed ? `00:${String(timeRemaining).padStart(2, '0')}` : prettyTime}</strong><small>{isTimed ? 'countdown' : 'race time'}</small></div>
          <div className="race-metric score-metric"><span>SCORE</span><strong>{result?.score ?? liveScore}</strong><small>points</small></div>
        </div>
      )}

      <div className="track-panel">
        <div className="track-panel-top">
          <div><span className="eyebrow">NEON CIRCUIT / SECTOR 01</span><strong>{started ? 'RACE IN PROGRESS' : result ? 'SESSION COMPLETE' : 'GRID PREVIEW'}</strong></div>
          <div className="track-key"><span className="key-dot player" /> YOU <span className="key-dot rival" /> RIVALS</div>
        </div>
        <GameCanvas snapshot={snapshot} />
        <div className="track-progress-row">
          <span>START</span><div className="track-progress"><i style={{ width: `${playerProgress}%` }} /></div><span>FINISH</span>
        </div>
        <div className="opponent-list">
          {(isPractice || isEndless ? [] : opponentSpeeds.map((speed, index) => ({ speed, progress: opponentProgress[index] ?? 0, name: config.mode === 'ghost' ? 'YOUR PERSONAL BEST' : ['NOVA', 'VECTOR', 'APEX'][index] ?? 'RIVAL' }))).map((opponent) => (
            <div className="opponent-progress" key={opponent.name}><span>{opponent.name}</span><div><i style={{ width: `${opponent.progress}%` }} /></div><b>{Math.round(opponent.speed)} WPM</b></div>
          ))}
          {isPractice && <div className="practice-track-note"><ShieldCheck size={15} /> Practice mode — no rival, just you and the next keystroke.</div>}
          {isEndless && <div className="practice-track-note"><Flag size={15} /> Endless run — stop whenever you are ready to review your session.</div>}
        </div>
      </div>

      <div className="typing-panel">
        <div className="typing-panel-top">
          <div><span className="eyebrow">TYPE THE PASSAGE</span><h3>{isArabic ? 'استمر في الكتابة بدقة' : 'Stay in the flow'}</h3></div>
          <div className="typing-panel-tools">
            <span className="language-chip">{language.toUpperCase()} · {profile.settings.keyboardLayout.toUpperCase()}</span>
            <span className="mistake-count"><span className="mistake-dot" /> {mistakes} mistakes</span>
          </div>
        </div>
        <div className="focus-word-card" dir={isArabic ? 'rtl' : 'ltr'}>
          <div className="focus-word-meta"><span>{isArabic ? 'الكلمة الحالية' : 'CURRENT WORD'}</span><b>{focusWord ? `${Math.min(100, Math.round((typedInFocusWord / focusWord.length) * 100))}%` : '—'}</b></div>
          <div className="focus-word-value" aria-live="polite">
            {focusWord ? <><span className="focus-word-done">{focusWord.slice(0, typedInFocusWord)}</span><span className="focus-word-next">{focusWord.slice(typedInFocusWord)}</span></> : <span className="focus-word-next">{isArabic ? 'أحسنت!' : 'Passage complete!'}</span>}
          </div>
          <div className="focus-word-track"><i style={{ width: `${focusWord ? Math.min(100, (typedInFocusWord / focusWord.length) * 100) : 100}%` }} /></div>
        </div>
        <div
          ref={typingRef}
          className={`typing-target ${started ? 'typing-active' : ''} ${wrongKey ? 'typing-error' : ''}`}
          tabIndex={0}
          role="textbox"
          aria-label="Typing passage. Focus this area and type the displayed text."
          aria-readonly="true"
          dir={isArabic ? 'rtl' : 'ltr'}
          onKeyDown={handleKeyDown}
          onClick={() => started && typingRef.current?.focus()}
        >
          {targetCharacters.map((character, index) => {
            const isCurrent = index === currentIndex;
            const isTyped = index < currentIndex;
            const isInCurrentWord = index >= focusWordStart && index < focusWordEnd;
            return <span key={`${index}-${character}`} className={`${isTyped ? 'typed-character' : ''} ${isInCurrentWord && !isTyped ? 'current-word-character' : ''} ${isCurrent ? 'current-character' : ''}`}>{character === ' ' ? '\u00a0' : character}</span>;
          })}
          {isLooping && typedIndex >= text.length && <span className="lap-indicator"> LAP {Math.floor(typedIndex / text.length) + 1} </span>}
        </div>
        {!started && !result && <div className="typing-idle"><Keyboard size={16} /> Press START ENGINE, then type here. Keep your eyes on the text.</div>}
        {started && !finished && <div className="typing-hint"><span><kbd>SPACE</kbd> advances between words</span><span><kbd>ESC</kbd> exits full screen</span><span className="focus-state"><i /> KEYBOARD READY</span></div>}
        {started && isEndless && !finished && <button className="subtle-button end-run-button" onClick={() => finishRace(false)}>Finish run <Flag size={14} /></button>}
        {hasNitro && started && !finished && <button className="nitro-button" onClick={() => { setNitroUsed(true); setNitroBoost((value) => Math.min(12, value + 5)); playSoundCue('nitro', profile.settings.soundEnabled); }}><Zap size={15} fill="currentColor" /> NITRO READY</button>}
        {started && <div className="nitro-meter"><span><Zap size={13} /> NITRO CHARGE · +5% TRACK BURST</span><div><i style={{ width: `${nitroCharge}%` }} /></div><b>{nitroCharge}%</b></div>}
      </div>

      {result && (
        <div className="result-panel">
          <div className={`result-icon ${result.won ? 'won' : 'lost'}`}>{result.won ? <Trophy size={24} /> : <Flag size={24} />}</div>
          <div className="result-copy"><span className="eyebrow">{result.won ? 'CHECKERED FLAG' : 'RACE ENDED'}</span><h2>{result.won ? 'Clean run. Nice driving.' : 'The rivals got away this time.'}</h2><p>{result.won ? 'Your result has been added to your local career history.' : 'Every run is practice. Tune your rhythm and take another shot.'}</p></div>
          <div className="result-actions"><button className="primary-button" onClick={startRace}><RotateCcw size={16} /> Race again</button><button className="subtle-button" onClick={downloadResultCard}><Download size={14}/> Save result card</button><button className="subtle-button" onClick={onExit}>Back to overview</button></div>
          <div className="result-bottom"><span><Gauge size={14} /> {result.wpm} WPM</span><span><ShieldCheck size={14} /> {result.accuracy}% accuracy</span><span><Sparkles size={14} /> +{result.xpEarned ?? calculateXpEarned(result, profile)} XP</span><span><Clock3 size={14} /> {Math.round(result.durationMs / 1000)} sec</span></div>
        </div>
      )}
    </div>
  );
}
