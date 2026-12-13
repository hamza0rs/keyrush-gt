import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity, ArrowDownRight, ArrowRight, Award, BarChart3, BookOpen, CarFront, Check, ChevronRight,
  CircleHelp, Clock3, Command, Crown, Flame, Gauge, Home, Keyboard, LogOut, Moon,
  Play, Settings, ShieldCheck, Sparkles, Sun, Target, Trophy, Volume2, VolumeX, Zap,
} from 'lucide-react';
import { RaceView } from './components/RaceView';
import { LESSONS } from './lib/passages';
import { addRaceResult, createDefaultProfile, deriveAchievements, loadProfile, saveProfile } from './lib/storage';
import { getLevelProgress, getRank } from './lib/typing';
import type { GameMode, Page, RaceConfig, RaceResult, UserProfile } from './types';

const navItems: { id: Page; label: string; icon: typeof Home; section?: string }[] = [
  { id: 'dashboard', label: 'Overview', icon: Home, section: 'WORKSPACE' },
  { id: 'race', label: 'Race', icon: CarFront },
  { id: 'practice', label: 'Practice', icon: Keyboard },
  { id: 'career', label: 'Career', icon: Crown, section: 'YOUR JOURNEY' },
  { id: 'garage', label: 'Garage', icon: CarFront },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'PREFERENCES' },
];

const gameModes: { id: GameMode; title: string; description: string; icon: typeof Zap; color: string; tag?: string }[] = [
  { id: 'quick', title: 'Quick race', description: 'A straight sprint against three AI drivers.', icon: Target, color: 'cyan', tag: 'POPULAR' },
  { id: 'time', title: 'Time attack', description: 'Go all out before the clock hits zero.', icon: Clock3, color: 'orange' },
  { id: 'endless', title: 'Endless highway', description: 'Find your flow and build a long streak.', icon: Activity, color: 'purple' },
  { id: 'ghost', title: 'Ghost racing', description: 'Chase the pace of your personal best.', icon: Sparkles, color: 'cyan' },
  { id: 'accuracy', title: 'Precision run', description: 'Keep your accuracy above 96%.', icon: ShieldCheck, color: 'green' },
  { id: 'daily', title: 'Daily challenge', description: 'A fresh passage and target every day.', icon: Target, color: 'orange', tag: 'DAILY' },
  { id: 'boss', title: 'Boss race', description: 'Take on elite pace and hold 96% accuracy.', icon: Trophy, color: 'purple', tag: 'ELITE' },
];

function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(date));
}
function localDateId(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function average(values: number[]): number { return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0; }

function MiniChart({ values, color = '#45d8ff', height = 72 }: { values: number[]; color?: string; height?: number }) {
  if (values.length < 2) return <div className="chart-empty"><span>Complete a few races to see your trend.</span></div>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = Math.max(1, max - min);
  const coords = values.map((value, index) => `${(index / (values.length - 1)) * 100},${height - 8 - ((value - min) / spread) * (height - 20)}`);
  const path = `M ${coords.join(' L ')}`;
  const area = `${path} L 100,${height} L 0,${height} Z`;
  return <svg className="mini-chart" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" role="img" aria-label="Performance trend chart"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".26"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs><path d={area} fill="url(#chartFill)"/><path d={path} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function Logo({ compact = false }: { compact?: boolean }) {
  return <div className={`brand-lockup ${compact ? 'compact' : ''}`}><div className="brand-mark"><Zap size={18} fill="currentColor" /></div>{!compact && <div className="brand-name">KEYRUSH<span>GT</span></div>}</div>;
}

function LandingPage({ onRace, onExplore }: { onRace: () => void; onExplore: () => void }) {
  return (
    <div className="landing-page">
      <header className="landing-nav"><Logo /><div className="landing-links"><a href="#how-it-works">How it works</a><a href="#modes">Game modes</a><a href="#progress">Progress</a></div><button className="nav-cta" onClick={onExplore}>Open dashboard <ArrowRight size={15}/></button></header>
      <main>
        <section className="landing-hero">
          <div className="landing-grid-glow" />
          <div className="hero-copy">
            <div className="eyebrow hero-eyebrow"><span className="eyebrow-line"/> THE ARCADE TYPING EXPERIENCE <span className="status-pill">BETA 1.0</span></div>
            <h1>Your keyboard<br/>is your <span>engine.</span></h1>
            <p className="hero-subtitle">Master touch typing, build unstoppable focus, and leave your rivals behind. Every accurate keystroke takes you closer to the finish line.</p>
            <div className="hero-actions"><button className="primary-button hero-start" onClick={onRace}><Play size={17} fill="currentColor"/> START RACING <ArrowRight size={16}/></button><button className="ghost-button" onClick={onExplore}>Explore the cockpit <ChevronRight size={16}/></button></div>
            <div className="hero-social-proof"><div className="avatar-stack"><span>R</span><span>K</span><span>A</span><span>+</span></div><div><strong>Built for your next personal best</strong><small>No account. No pressure. Just progress.</small></div></div>
          </div>
          <div className="hero-visual">
            <div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/>
            <div className="hero-stat-card hero-stat-wpm"><span>PACE PREVIEW</span><strong>72 <small>WPM</small></strong><i><span/></i><small className="stat-positive"><ArrowDownRight size={12}/> Improving rhythm</small></div>
            <div className="hero-track-grid"><div className="hero-track-road"><div className="track-lane lane-one"/><div className="track-lane lane-two"/><div className="track-lane lane-three"/><div className="track-dashes"/></div>
              <div className="hero-car hero-car-rival"><span/><i/></div><div className="hero-car hero-car-player"><span/><i/></div><div className="hero-speed-lines"><i/><i/><i/><i/></div>
              <div className="track-badge"><span>01</span><div><strong>NEON CIRCUIT</strong><small>SECTOR 01 · NIGHT RUN</small></div></div>
            </div>
            <div className="hero-stat-card hero-stat-accuracy"><div className="accuracy-ring"><strong>98<small>%</small></strong></div><div><span>PRECISION</span><strong>On point.</strong><small>Accuracy drives consistency.</small></div></div>
            <div className="hero-floating-chip"><Zap size={14} fill="currentColor"/> DEMO STREAK × 24</div>
          </div>
          <div className="hero-scroll-note"><span/> SCROLL TO EXPLORE</div>
        </section>
        <section className="landing-proof-row"><div><strong>01</strong><span>TYPE WITH PURPOSE</span></div><div><strong>02</strong><span>RACE YOUR PROGRESS</span></div><div><strong>03</strong><span>OWN YOUR PERSONAL BEST</span></div><div className="proof-note">A better way to build a faster habit.</div></section>
        <section className="landing-section how-section" id="how-it-works"><div className="section-kicker">THE ENGINE BEHIND IT</div><div className="section-heading-row"><h2>Easy to start.<br/><em>Hard to put down.</em></h2><p>KEYRUSH GT turns repetitive typing drills into an experience you actually want to come back to.</p></div><div className="how-grid"><article className="how-card"><div className="step-number">01 / INPUT</div><Keyboard size={22}/><h3>Type naturally</h3><p>Follow the live passage. Correct characters move your car; accuracy keeps your combo alive.</p></article><article className="how-card featured"><div className="step-number">02 / MOMENTUM</div><Gauge size={22}/><h3>Build your pace</h3><p>Watch WPM, precision, and race position respond in real time as your rhythm improves.</p></article><article className="how-card"><div className="step-number">03 / PROGRESS</div><Trophy size={22}/><h3>Earn your next rank</h3><p>Turn completed sessions into XP, milestones, and measurable improvement over time.</p></article></div></section>
        <section className="landing-section modes-section" id="modes"><div className="section-kicker">PICK YOUR LINE</div><div className="section-heading-row"><h2>One keyboard.<br/><em>Seven ways to race.</em></h2><p>Change the challenge to match your mood, from short sprints to precision-focused training.</p></div><div className="landing-mode-grid">{gameModes.map((mode, index) => <div className={`landing-mode-card mode-${mode.color}`} key={mode.id}><div className="mode-card-top"><span>0{index + 1}</span><mode.icon size={19}/></div><h3>{mode.title}</h3><p>{mode.description}</p><div className="mode-card-line"/></div>)}</div></section>
        <section className="landing-section progress-section" id="progress"><div className="progress-visual"><div className="progress-visual-top"><span>YOUR DRIVER PROFILE</span><span className="profile-live-dot">LOCAL SAVE</span></div><div className="profile-level"><div className="profile-level-icon"><Crown size={26}/></div><div><small>STARTING RANK</small><strong>Rookie Driver</strong></div><span>LV. 01</span></div><div className="xp-track"><i/></div><div className="progress-sample-stats"><div><small>BEST WPM</small><strong>—</strong></div><div><small>ACCURACY</small><strong>—</strong></div><div><small>RACES</small><strong>0</strong></div></div><div className="progress-visual-footer"><ShieldCheck size={14}/> Your progress stays on this device.</div></div><div className="progress-copy"><div className="section-kicker">BUILT AROUND IMPROVEMENT</div><h2>Not just faster.<br/><em>More consistent.</em></h2><p>Speed is only part of the story. KEYRUSH GT tracks your precision, common mistakes, streaks, and personal records so you can see exactly where you're getting better.</p><button className="primary-button" onClick={onRace}>Find your starting pace <ArrowRight size={16}/></button></div></section>
        <section className="landing-bottom-cta"><div className="cta-abstract"><div/><div/><div/></div><div className="section-kicker">THE LIGHTS ARE ON</div><h2>Ready to make<br/>every keystroke count?</h2><p>Your first race is one click away.</p><button className="primary-button hero-start" onClick={onRace}><Play size={17} fill="currentColor"/> START YOUR FIRST RACE <ArrowRight size={16}/></button></section>
      </main>
      <footer className="landing-footer"><Logo/><span>© 2026 KEYRUSH GT. Build speed, one character at a time.</span><span>LOCAL-FIRST · BUILT TO IMPROVE</span></footer>
    </div>
  );
}

function Sidebar({ page, setPage, profile, onLeave }: { page: Page; setPage: (page: Page) => void; profile: UserProfile; onLeave: () => void }) {
  const level = getLevelProgress(profile.xp);
  return <aside className="sidebar"><div className="sidebar-brand"><Logo/></div><div className="sidebar-player"><div className="player-avatar">{profile.username.slice(0, 1).toUpperCase()}</div><div className="player-details"><strong>{profile.username}</strong><span>LEVEL {level.level} · {getRank(profile.xp).toUpperCase()}</span></div></div><div className="sidebar-nav">{navItems.map((item) => <div key={item.id}>{item.section && <div className="nav-section-label">{item.section}</div>}<button className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => setPage(item.id)}><item.icon size={17}/><span>{item.label}</span>{item.id === 'achievements' && profile.unlockedAchievements.length > 0 && <b>{profile.unlockedAchievements.length}</b>}</button></div>)}</div><div className="sidebar-bottom"><div className="sidebar-xp-card"><div className="xp-card-top"><span>DRIVER XP</span><Zap size={14}/></div><div className="xp-card-value">{profile.xp.toLocaleString()} <small>XP</small></div><div className="xp-card-track"><i style={{ width: `${level.percent}%` }}/></div><div className="xp-card-foot"><span>LEVEL {level.level}</span><span>{level.next - level.current} XP TO NEXT</span></div></div><button className="nav-item support-link" onClick={() => setPage('settings')}><CircleHelp size={17}/><span>Help & settings</span></button><button className="sidebar-logout" onClick={onLeave}><LogOut size={15}/> Exit to landing page</button></div></aside>;
}

function Topbar({ title, profile, onTheme }: { title: string; profile: UserProfile; onTheme: () => void }) {
  return <header className="app-topbar"><div className="breadcrumb"><span>KEYRUSH GT</span><ChevronRight size={13}/><strong>{title}</strong></div><div className="topbar-actions"><div className="streak-pill"><Flame size={15}/><strong>{profile.streak}</strong><span>DAY STREAK</span></div><button className="topbar-icon" onClick={onTheme} aria-label="Toggle theme">{profile.settings.theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button><div className="topbar-user"><div className="player-avatar small-avatar">{profile.username.slice(0, 1).toUpperCase()}</div><span>{profile.username}</span></div></div></header>;
}

function RaceHub({ profile, onSelect, onPractice }: { profile: UserProfile; onSelect: (mode: GameMode) => void; onPractice: () => void }) {
  const todayId = localDateId(new Date());
  const dailyComplete = profile.completedDailyChallenges.includes(todayId);
  const bestWpm = Math.max(0, ...profile.races.map((race) => race.wpm));
  return <div className="page-content race-hub-page">
    <div className="page-heading"><div><div className="eyebrow">RACE CONTROL / SELECT YOUR EVENT</div><h1>Choose your challenge.</h1><p>Pick a format, set your pace, and turn every accurate keystroke into momentum.</p></div><span className="local-data-badge"><CarFront size={14}/> LOCAL RACES</span></div>
    <section className="race-hub-feature">
      <div className="race-hub-feature-copy"><span className="eyebrow">TODAY'S SPECIAL EVENT</span><h2>Daily challenge <em>· one run, one target.</em></h2><p>Finish today's passage with at least 40 WPM and 95% accuracy to earn a one-time 75 XP bonus.</p><div className="race-hub-targets"><span>40 WPM</span><span>95% ACCURACY</span><span>+75 BONUS XP</span></div></div>
      <div className="race-hub-feature-action"><span className={dailyComplete ? 'daily-complete-label' : 'daily-ready-label'}>{dailyComplete ? 'COMPLETED TODAY' : 'AVAILABLE NOW'}</span><button className="primary-button" onClick={() => onSelect('daily')}>{dailyComplete ? 'Practice again' : 'Start daily challenge'} <ArrowRight size={15}/></button></div>
    </section>
    <div className="section-subheading"><div><span className="eyebrow">THE GRID</span><h3>All race modes</h3></div><span className="side-muted">7 ways to test your typing</span></div>
    <div className="race-hub-grid">{gameModes.filter((mode) => mode.id !== 'daily').map((mode, index) => <button className={`race-hub-card mode-${mode.color}`} key={mode.id} onClick={() => onSelect(mode.id)}><div className="race-hub-card-top"><span>0{index + 1}</span><span className="race-hub-icon"><mode.icon size={19}/></span></div><h3>{mode.title}</h3><p>{mode.description}</p><span className="race-hub-launch">Configure event <ArrowRight size={14}/></span>{mode.tag && <b className="race-hub-tag">{mode.tag}</b>}</button>)}</div>
    <section className="race-hub-practice"><div><span className="eyebrow">BUILD YOUR SKILL</span><h3>Not ready to race?</h3><p>Choose a focused lesson, bring your own text, or train the keys you miss most.</p></div><button className="subtle-button" onClick={onPractice}>Open practice lab <ArrowRight size={14}/></button></section>
    <div className="race-hub-record"><span><Trophy size={15}/> PERSONAL BEST</span><strong>{bestWpm ? `${bestWpm} WPM` : 'No record yet'}</strong><small>Your best result is saved on this device.</small></div>
  </div>;
}

function Dashboard({ profile, onRace, onNavigate }: { profile: UserProfile; onRace: (mode?: GameMode) => void; onNavigate: (page: Page) => void }) {
  const races = profile.races;
  const bestWpm = Math.max(0, ...races.map((race) => race.wpm));
  const averageWpm = average(races.map((race) => race.wpm));
  const averageAccuracy = average(races.map((race) => race.accuracy));
  const words = races.reduce((sum, race) => sum + race.words, 0);
  const progress = getLevelProgress(profile.xp);
  const recentWpm = races.slice(0, 8).reverse().map((race) => race.wpm);
  const latest = races.slice(0, 4);
  const todayId = localDateId(new Date());
  const todayRaces = races.filter((race) => localDateId(new Date(race.date)) === todayId);
  const missionDone = [todayRaces.length > 0, todayRaces.some((race) => race.accuracy >= 95), todayRaces.some((race) => race.maxCombo >= 20)];
  const missionCount = missionDone.filter(Boolean).length;
  return <div className="page-content dashboard-page">
    <div className="page-heading"><div><div className="eyebrow">{new Intl.DateTimeFormat('en', { weekday: 'long' }).format(new Date()).toUpperCase()} · DRIVER OVERVIEW</div><h1>Good to see you, {profile.username}.</h1><p>Your next personal best is one clean run away.</p></div><button className="primary-button" onClick={() => onRace('quick')}><Play size={16} fill="currentColor"/> Start a race</button></div>
    <div className="dashboard-hero"><div className="dashboard-hero-copy"><div className="hero-tag"><span/> DRIVER BRIEFING <span className="briefing-index">01 / 04</span></div><h2>Make every<br/><em>keystroke count.</em></h2><p>Build your pace with a quick sprint, or head to practice to sharpen the keys that slow you down.</p><div className="dashboard-hero-actions"><button className="light-button" onClick={() => onRace('quick')}>Enter the track <ArrowRight size={15}/></button><button className="dashboard-text-button" onClick={() => onNavigate('practice')}>Practice skills <ChevronRight size={14}/></button></div></div><div className="dashboard-hero-art"><div className="dashboard-hero-sun"/><div className="dashboard-hero-road"><div className="road-markings"/></div><div className="dashboard-car"><div className="car-window"/><div className="car-wheel front"/><div className="car-wheel back"/><div className="car-light"/></div><div className="hero-art-speed"><span>ENGINE</span><strong>READY</strong><i/></div><div className="hero-art-label">NEON CIRCUIT <span>01</span></div></div></div>
    <div className="stat-grid"><StatCard label="BEST SPEED" value={bestWpm ? `${bestWpm}` : '—'} suffix={bestWpm ? 'WPM' : 'NO RECORD'} icon={<Gauge size={17}/>} note={bestWpm ? 'Personal best' : 'Your first run awaits'} tone="cyan"/><StatCard label="AVG. ACCURACY" value={races.length ? `${averageAccuracy}` : '—'} suffix={races.length ? '%' : 'NO DATA'} icon={<ShieldCheck size={17}/>} note={races.length ? 'Across all sessions' : 'Precision comes first'} tone="green"/><StatCard label="TOTAL WORDS" value={words.toLocaleString()} suffix="WORDS" icon={<Keyboard size={17}/>} note="Typed in completed sessions" tone="purple"/><StatCard label="RACES COMPLETED" value={`${races.length}`} suffix="SESSIONS" icon={<Target size={17}/>} note={`${profile.streak} day practice streak`} tone="orange"/></div>
    <div className="dashboard-main-grid"><section className="panel performance-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR PACE</span><h3>Speed progression</h3></div><button className="panel-link" onClick={() => onNavigate('statistics')}>Full analytics <ArrowRight size={14}/></button></div><div className="chart-main-metric"><strong>{averageWpm || '—'}</strong><span>average WPM</span>{bestWpm > averageWpm && <b><ArrowDownRight size={13}/> BEST {bestWpm}</b>}</div><MiniChart values={recentWpm} height={100}/><div className="chart-axis"><span>EARLIER SESSIONS</span><span>RECENT</span></div></section><section className="panel daily-panel"><div className="panel-heading"><div><span className="eyebrow">TODAY'S PIT STOP</span><h3>Daily missions</h3></div><span className="mission-date">TODAY</span></div><MissionRow title="Warm up the engine" detail="Complete 1 typing session" done={missionDone[0]}/><MissionRow title="Stay in control" detail="Reach 95% accuracy" done={missionDone[1]}/><MissionRow title="Find your rhythm" detail="Build a 20 character combo" done={missionDone[2]}/><div className="mission-footer"><span>PROGRESS IS SAVED LOCALLY</span><span>{missionCount}/3</span></div></section></div>
    <div className="dashboard-bottom-grid"><section className="panel recent-panel"><div className="panel-heading"><div><span className="eyebrow">THE LOGBOOK</span><h3>Recent sessions</h3></div><button className="panel-link" onClick={() => onNavigate('statistics')}>View all <ArrowRight size={14}/></button></div>{latest.length ? <div className="recent-list">{latest.map((race) => <div className="recent-row" key={race.id}><div className={`recent-mode-icon ${race.won ? 'good' : ''}`}><CarFront size={17}/></div><div className="recent-info"><strong>{race.mode.replace('-', ' ').toUpperCase()}</strong><small>{formatDate(race.date)} · {race.durationMs ? `${Math.round(race.durationMs / 1000)} sec` : ''}</small></div><div className="recent-result"><strong>{race.wpm} <small>WPM</small></strong><span>{race.accuracy}% ACC</span></div><span className={`result-status ${race.won ? 'win' : 'loss'}`}>{race.won ? 'FINISHED' : 'ENDED'}</span></div>)}</div> : <EmptyState icon={<Target size={19}/>} title="Your logbook is clear" text="Complete your first race and your sessions will appear here." action="Start first race" onAction={() => onRace('quick')}/>}</section><section className="panel rank-panel"><div className="panel-heading"><div><span className="eyebrow">CAREER STATUS</span><h3>Your current rank</h3></div><button className="panel-link" onClick={() => onNavigate('career')}>Career <ArrowRight size={14}/></button></div><div className="rank-emblem"><div className="rank-emblem-inner"><Crown size={29}/></div><div className="rank-emblem-lines"/></div><div className="rank-name">{getRank(profile.xp)}</div><div className="rank-level">LEVEL {progress.level} <span>·</span> {profile.xp.toLocaleString()} TOTAL XP</div><div className="rank-progress"><div><span>LEVEL PROGRESS</span><b>{progress.current} / {progress.next} XP</b></div><i><span style={{ width: `${progress.percent}%` }}/></i></div><div className="rank-next-note"><Sparkles size={14}/> Keep practicing to unlock your next title.</div></section></div>
    </div>;
}

function StatCard({ label, value, suffix, icon, note, tone }: { label: string; value: string; suffix: string; icon: ReactNode; note: string; tone: string }) {
  return <div className={`stat-card stat-${tone}`}><div className="stat-card-top"><span>{label}</span><div>{icon}</div></div><div className="stat-card-value">{value}<small>{suffix}</small></div><div className="stat-card-note">{note}</div></div>;
}
function MissionRow({ title, detail, done }: { title: string; detail: string; done: boolean }) { return <div className={`mission-row ${done ? 'mission-done' : ''}`}><div className="mission-check">{done && <Check size={13}/>}</div><div><strong>{title}</strong><small>{detail}</small></div><span>{done ? 'COMPLETE' : 'IN PROGRESS'}</span></div>; }
function EmptyState({ icon, title, text, action, onAction }: { icon: ReactNode; title: string; text: string; action?: string; onAction?: () => void }) { return <div className="empty-state"><div>{icon}</div><strong>{title}</strong><p>{text}</p>{action && onAction && <button className="subtle-button" onClick={onAction}>{action} <ArrowRight size={13}/></button>}</div>; }

function PracticePage({ profile, onStart }: { profile: UserProfile; onStart: (text: string) => void }) {
  const [customText, setCustomText] = useState('');
  const [category, setCategory] = useState('All');
  const categories = ['All', 'Beginner', 'Intermediate', 'Advanced'];
  const keyMistakes = profile.races.reduce<Record<string, number>>((all, race) => {
    Object.entries(race.mistakesByKey).forEach(([key, count]) => { all[key] = (all[key] ?? 0) + count; });
    return all;
  }, {});
  const maxMistake = Math.max(1, ...Object.values(keyMistakes));
  const weakestKey = Object.entries(keyMistakes).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const recommendedLesson = !weakestKey ? LESSONS[0]
    : /^\d$/.test(weakestKey) || ['%', '=', '/', '+'].includes(weakestKey) ? LESSONS.find((lesson) => lesson.id === 'numbers')!
    : ['.', ',', ';', ':', '!', '?', "'", '"'].includes(weakestKey) ? LESSONS.find((lesson) => lesson.id === 'punctuation')!
    : 'qwertasdfgzxcv'.includes(weakestKey.toLowerCase()) ? LESSONS.find((lesson) => lesson.id === 'left-hand')!
    : 'yuiophjklnm'.includes(weakestKey.toLowerCase()) ? LESSONS.find((lesson) => lesson.id === 'right-hand')!
    : LESSONS.find((lesson) => lesson.id === 'long-form')!;
  const keyboardMap = profile.settings.keyboardLayout === 'azerty' ? 'AZERTYUIOPQSDFGHJKLMWXCVBN' : 'QWERTYUIOPASDFGHJKL;ZXCVBNM';
  const filtered = LESSONS.filter((lesson) => category === 'All' || lesson.category === category);
  return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">TRAINING DEPARTMENT</div><h1>Sharpen your reflexes.</h1><p>Small, focused drills build the muscle memory behind real speed.</p></div><div className="heading-icon-badge"><BookOpen size={20}/></div></div><div className="practice-layout"><div className="practice-main"><div className="practice-intro-card"><div><span className="eyebrow">RECOMMENDED ROUTE</span><h2>{weakestKey ? `Reinforce the “${weakestKey}” key.` : profile.races.length ? 'Keep your accuracy sharp.' : 'Start with the fundamentals.'}</h2><p>{weakestKey ? `${keyMistakes[weakestKey]} recorded misses on this key. Your next drill: ${recommendedLesson.title}.` : profile.races.length ? 'Your next step is a short control drill. Focus on clean keystrokes before pushing the pace.' : 'Learn your home row and build a comfortable rhythm before heading to the circuit.'}</p><button className="primary-button" onClick={() => onStart(recommendedLesson.text)}><Play size={15} fill="currentColor"/> {weakestKey ? 'Start recommended drill' : 'Begin warm-up'}</button></div><div className="practice-key-art"><div className="key-key">A</div><div className="key-key active">S</div><div className="key-key">D</div><div className="key-key">F</div><div className="key-key">J</div><div className="key-key">K</div><div className="key-key">L</div><div className="key-key">;</div></div></div><div className="lesson-header"><div><span className="eyebrow">THE TRAINING LIBRARY</span><h3>Pick a drill</h3></div><div className="filter-tabs">{categories.map((item) => <button className={category === item ? 'selected' : ''} onClick={() => setCategory(item)} key={item}>{item}</button>)}</div></div><div className="lesson-grid">{filtered.map((lesson, index) => <article className="lesson-card" key={lesson.id}><div className="lesson-card-top"><span className={`lesson-level ${lesson.category.toLowerCase()}`}>{lesson.category}</span><span>0{index + 1}</span></div><h4>{lesson.title}</h4><p>{lesson.detail}</p><div className="lesson-card-bottom"><span><Clock3 size={13}/> 2–4 MIN</span><button onClick={() => onStart(lesson.text)}>Train <ArrowRight size={14}/></button></div></article>)}</div><div className="custom-practice panel"><div><span className="eyebrow">MAKE IT PERSONAL</span><h3>Bring your own text</h3><p>Paste a paragraph, a code snippet, or anything you want to practice.</p></div><textarea value={customText} onChange={(event) => setCustomText(event.target.value)} placeholder="Paste or write a practice passage here…" rows={4}/><div className="custom-practice-footer"><span>{customText.trim().length} characters · {Math.max(0, Math.round(customText.trim().length / 5))} estimated words</span><button className="primary-button" disabled={customText.trim().length < 10} onClick={() => onStart(customText.trim())}>Practice custom text <ArrowRight size={14}/></button></div></div></div><aside className="practice-side"><section className="panel key-heatmap"><div className="panel-heading"><div><span className="eyebrow">ACCURACY MAP</span><h3>Keyboard focus</h3></div><Keyboard size={17}/></div><p className="side-muted">Keys with more recorded mistakes appear brighter. Complete sessions to build your own map.</p><div className="heatmap-grid">{keyboardMap.split('').map((key) => <div key={key} className={`heat-key ${keyMistakes[key.toLowerCase()] ? 'has-mistakes' : ''}`} style={{ '--heat': keyMistakes[key.toLowerCase()] ? Math.min(0.9, 0.2 + keyMistakes[key.toLowerCase()] / maxMistake * 0.65) : 0.06 } as CSSProperties}>{key}</div>)}</div><div className="heatmap-legend"><span>LESS</span><i/><span>MORE MISTAKES</span></div></section><section className="panel focus-tip"><div className="tip-icon"><Target size={18}/></div><span className="eyebrow">DRIVER TIP</span><h3>Accuracy first. Speed follows.</h3><p>Slow down enough to stay relaxed. A steady 97% accuracy is a stronger foundation than a fast, inconsistent sprint.</p></section></aside></div></div>;
}

function CareerPage({ profile, onNavigate }: { profile: UserProfile; onNavigate: (page: Page) => void }) {
  const level = getLevelProgress(profile.xp);
  const ranks = ['Rookie Driver', 'Street Racer', 'Speed Hunter', 'Pro Driver', 'Elite Racer', 'Keyboard Legend', 'Grand Champion'];
  const thresholds = [0, 350, 1000, 2200, 4000, 7000, 12000];
  return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">CAREER MODE</div><h1>Your road to the top.</h1><p>Every session adds experience. Every milestone earns you a new title.</p></div><button className="primary-button" onClick={() => onNavigate('race')}><Play size={15} fill="currentColor"/> Earn XP</button></div><div className="career-hero"><div className="career-hero-left"><span className="eyebrow">CURRENT DRIVER RANK</span><div className="career-title"><div className="career-crown"><Crown size={29}/></div><div><h2>{getRank(profile.xp)}</h2><span>LEVEL {level.level} · {profile.xp.toLocaleString()} TOTAL XP</span></div></div><p>You're building your racing identity one accurate session at a time. Keep the momentum going.</p><div className="career-xp"><div><span>LEVEL {level.level} PROGRESS</span><strong>{level.current} / {level.next} XP</strong></div><i><b style={{ width: `${level.percent}%` }}/></i></div></div><div className="career-hero-right"><div className="career-big-number">{profile.races.length.toString().padStart(2, '0')}<span>SESSIONS</span></div><div className="career-big-number">{Math.max(0, ...profile.races.map((race) => race.wpm))}<span>BEST WPM</span></div><div className="career-big-number">{profile.streak}<span>DAY STREAK</span></div></div></div><div className="section-subheading"><div><span className="eyebrow">THE LADDER</span><h3>Rank progression</h3></div><span className="side-muted">7 ranks to master</span></div><div className="rank-ladder">{ranks.map((rank, index) => { const unlocked = profile.xp >= thresholds[index]; return <div className={`rank-ladder-item ${unlocked ? 'unlocked' : ''} ${rank === getRank(profile.xp) ? 'current-rank' : ''}`} key={rank}><div className="rank-ladder-icon">{unlocked ? <Check size={17}/> : <span>{String(index + 1).padStart(2, '0')}</span>}</div><div><strong>{rank}</strong><small>{thresholds[index].toLocaleString()} XP required</small></div>{rank === getRank(profile.xp) ? <b>CURRENT</b> : unlocked ? <span className="unlocked-label">UNLOCKED</span> : <span className="locked-label">LOCKED</span>}</div>; })}</div></div>;
}

function GaragePage({ profile, onColor, onCar }: { profile: UserProfile; onColor: (color: string) => void; onCar: (car: string) => void }) {
  const cars = [{ name: 'Apex GT', type: 'Street racer', minXp: 0 }, { name: 'Volt X', type: 'Electric racer', minXp: 350 }, { name: 'Vortex R', type: 'Hypercar', minXp: 1000 }, { name: 'Retro 88', type: 'Classic racer', minXp: 2200 }, { name: 'Neon Phantom', type: 'Concept racer', minXp: 4000 }];
  const colors = ['#31d8ff', '#ff8b4a', '#b39aff', '#9be6a2', '#f1f4f8', '#ff5f83'];
  return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">VEHICLE WORKSHOP</div><h1>Your ride. Your rules.</h1><p>Customize your racing identity and take your favorite machine to the track.</p></div><span className="garage-unlock-count"><CarFront size={16}/> {cars.filter((car) => profile.xp >= car.minXp).length} / {cars.length} UNLOCKED</span></div><div className="garage-feature"><div className="garage-feature-label"><span className="eyebrow">CURRENT VEHICLE</span><span className="garage-equipped"><Check size={12}/> EQUIPPED</span></div><div className="garage-car-stage"><div className="garage-stage-grid"/><div className="garage-light-beam"/><div className="garage-car-illustration" style={{ '--car-color': profile.settings.carColor } as CSSProperties}><div className="garage-car-roof"/><div className="garage-car-glass"/><div className="garage-car-wheel wheel-left"/><div className="garage-car-wheel wheel-right"/><div className="garage-car-wing"/></div><div className="garage-stage-info"><strong>{profile.settings.selectedCar}</strong><span>STREET PERFORMANCE · CLASS A</span><small>Paint finish: custom</small></div></div><div className="garage-customize"><div><span className="eyebrow">BODY COLOR</span><div className="color-options">{colors.map((color) => <button key={color} className={profile.settings.carColor === color ? 'color-selected' : ''} style={{ background: color }} onClick={() => onColor(color)} aria-label={`Set car color ${color}`}/>)}</div></div><div className="garage-selected-color"><span>SELECTED FINISH</span><b>{profile.settings.carColor.toUpperCase()}</b><i style={{ background: profile.settings.carColor }}/></div></div></div><div className="section-subheading"><div><span className="eyebrow">THE COLLECTION</span><h3>Choose your machine</h3></div><span className="side-muted">Unlock new rides as you rank up</span></div><div className="garage-collection">{cars.map((car, index) => { const unlocked = profile.xp >= car.minXp; return <button key={car.name} disabled={!unlocked} className={`garage-car-card ${profile.settings.selectedCar === car.name ? 'car-equipped' : ''} ${!unlocked ? 'car-locked' : ''}`} onClick={() => onCar(car.name)}><div className="garage-card-art" style={{ '--car-color': colors[index] } as CSSProperties}><div className="mini-car-shape"><i/><b/><span/></div>{!unlocked && <div className="garage-lock-overlay"><span>LOCKED</span><small><Zap size={11}/> {car.minXp.toLocaleString()} XP</small></div>}</div><div className="garage-card-info"><strong>{car.name}</strong><span>{car.type}</span></div><span className="garage-car-action">{profile.settings.selectedCar === car.name ? 'EQUIPPED' : unlocked ? 'EQUIP' : 'LOCKED'}</span></button>; })}</div></div>;
}

function StatisticsPage({ profile }: { profile: UserProfile }) {
  const races = [...profile.races].reverse();
  const speeds = races.map((race) => race.wpm);
  const accuracies = races.map((race) => race.accuracy);
  const avgWpm = average(speeds);
  const avgAccuracy = average(accuracies);
  const best = Math.max(0, ...speeds);
  const mistakes = profile.races.reduce<Record<string, number>>((all, race) => { Object.entries(race.mistakesByKey).forEach(([key, count]) => { all[key] = (all[key] ?? 0) + count; }); return all; }, {});
  const commonMistakes = Object.entries(mistakes).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">TELEMETRY & ANALYTICS</div><h1>Measure the momentum.</h1><p>Real numbers from your local race history. No simulated stats.</p></div><span className="local-data-badge"><ShieldCheck size={14}/> LOCAL DATA</span></div><div className="analytics-top-grid"><StatCard label="AVERAGE SPEED" value={avgWpm ? `${avgWpm}` : '—'} suffix="WPM" icon={<Gauge size={17}/>} note="All completed sessions" tone="cyan"/><StatCard label="PERSONAL BEST" value={best ? `${best}` : '—'} suffix="WPM" icon={<Trophy size={17}/>} note="Fastest recorded run" tone="orange"/><StatCard label="AVG. ACCURACY" value={profile.races.length ? `${avgAccuracy}` : '—'} suffix="%" icon={<ShieldCheck size={17}/>} note="Correct keystrokes" tone="green"/><StatCard label="TIME ON TRACK" value={`${Math.round(profile.races.reduce((sum, race) => sum + race.durationMs, 0) / 60_000)}`} suffix="MIN" icon={<Clock3 size={17}/>} note="Across saved sessions" tone="purple"/></div><div className="analytics-grid"><section className="panel analytics-chart-panel"><div className="panel-heading"><div><span className="eyebrow">SPEED OVER TIME</span><h3>WPM progression</h3></div><span className="chart-unit">WORDS / MIN</span></div><div className="analytics-chart-value">{avgWpm || '—'} <small>AVG. WPM</small></div><MiniChart values={speeds} height={150}/><div className="chart-axis"><span>OLDEST SESSION</span><span>LATEST SESSION</span></div></section><section className="panel analytics-chart-panel"><div className="panel-heading"><div><span className="eyebrow">PRECISION OVER TIME</span><h3>Accuracy trend</h3></div><span className="chart-unit">PERCENT</span></div><div className="analytics-chart-value">{profile.races.length ? `${avgAccuracy}%` : '—'} <small>AVG. ACCURACY</small></div><MiniChart values={accuracies} color="#9e8aff" height={150}/><div className="chart-axis"><span>OLDEST SESSION</span><span>LATEST SESSION</span></div></section></div><div className="analytics-bottom-grid"><section className="panel mistake-panel"><div className="panel-heading"><div><span className="eyebrow">TRAINING SIGNAL</span><h3>Most missed keys</h3></div><Keyboard size={18}/></div>{commonMistakes.length ? commonMistakes.map(([key, count]) => <div className="mistake-bar-row" key={key}><kbd>{key === ' ' ? 'SPACE' : key.toUpperCase()}</kbd><div><i style={{ width: `${count / (commonMistakes[0]?.[1] ?? 1) * 100}%` }}/></div><b>{count}</b></div>) : <EmptyState icon={<Keyboard size={19}/>} title="No key errors yet" text="Your most frequently mistyped keys will appear after your first session."/>}</section><section className="panel history-panel"><div className="panel-heading"><div><span className="eyebrow">RACE ARCHIVE</span><h3>Session history</h3></div><span className="chart-unit">LATEST 8</span></div>{profile.races.length ? profile.races.slice(0, 8).map((race) => <div className="history-row" key={race.id}><span>{formatDate(race.date)}</span><strong>{race.wpm} <small>WPM</small></strong><span>{race.accuracy}% ACC</span><b className={race.won ? 'text-win' : 'text-muted'}>{race.won ? 'WIN' : 'RUN'}</b></div>) : <EmptyState icon={<Activity size={19}/>} title="No telemetry yet" text="Complete a race to start building your performance history."/>}</section></div></div>;
}

function AchievementsPage({ profile }: { profile: UserProfile }) {
  const all = [
    { id: 'first-race', title: 'Green flag', detail: 'Complete your first race.', icon: Target, reward: '50 XP' },
    { id: 'forty-wpm', title: 'Finding pace', detail: 'Reach 40 WPM in a session.', icon: Gauge, reward: '75 XP' },
    { id: 'seventy-wpm', title: 'Fast lane', detail: 'Reach 70 WPM in a session.', icon: Zap, reward: '150 XP' },
    { id: 'precision-driver', title: 'Precision driver', detail: 'Finish a run with at least 98% accuracy.', icon: ShieldCheck, reward: '100 XP' },
    { id: 'combo-master', title: 'Combo master', detail: 'Build a 50-character combo.', icon: Sparkles, reward: '100 XP' },
    { id: 'ten-races', title: 'Regular at the circuit', detail: 'Complete 10 race sessions.', icon: Trophy, reward: '200 XP' },
    { id: 'three-day-streak', title: 'Three-day streak', detail: 'Practice on three consecutive days.', icon: Flame, reward: '150 XP' },
    { id: 'speed-hunter', title: 'Speed hunter', detail: 'Earn 1,000 total XP.', icon: Crown, reward: '250 XP' },
  ];
  const earned = new Set([...profile.unlockedAchievements, ...deriveAchievements(profile)]);
  return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">THE TROPHY ROOM</div><h1>Proof of progress.</h1><p>Every badge reflects something you have actually achieved.</p></div><div className="achievement-score"><Trophy size={17}/><strong>{earned.size}</strong><span>/ {all.length} UNLOCKED</span></div></div><div className="achievement-summary"><div><span className="eyebrow">COLLECTION COMPLETION</span><strong>{Math.round(earned.size / all.length * 100)}<small>%</small></strong></div><div className="achievement-progress"><i style={{ width: `${earned.size / all.length * 100}%` }}/></div><span>{all.length - earned.size} achievements left to discover</span></div><div className="achievement-grid">{all.map((item) => { const unlocked = earned.has(item.id); return <article className={`achievement-card ${unlocked ? 'achievement-unlocked' : 'achievement-locked'}`} key={item.id}><div className="achievement-card-icon"><item.icon size={22}/></div><div className="achievement-card-copy"><span className="eyebrow">{unlocked ? 'UNLOCKED' : 'LOCKED'}</span><h3>{item.title}</h3><p>{item.detail}</p></div><div className="achievement-reward">{unlocked ? <Check size={16}/> : <span>{item.reward}</span>}</div></article>; })}</div></div>;
}

function SettingsPage({ profile, onSetting, onName, onReset }: { profile: UserProfile; onSetting: (key: keyof UserProfile['settings'], value: string | boolean) => void; onName: (name: string) => void; onReset: () => void }) {
  const [name, setName] = useState(profile.username);
  return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">CONTROL ROOM</div><h1>Set up your cockpit.</h1><p>Make the experience fit your preferences and your keyboard.</p></div><div className="heading-icon-badge"><Settings size={20}/></div></div><div className="settings-layout"><section className="panel settings-section"><div className="settings-section-heading"><div><span className="eyebrow">DRIVER PROFILE</span><h3>Your identity</h3></div><div className="settings-section-icon"><Command size={17}/></div></div><label className="setting-row setting-name"><div><strong>Display name</strong><small>This name appears in your local driver profile.</small></div><div className="name-input-wrap"><input value={name} maxLength={18} onChange={(event) => setName(event.target.value)} onBlur={() => onName(name.trim() || 'Racer')}/><button onClick={() => onName(name.trim() || 'Racer')}>Save</button></div></label><div className="settings-section-heading second"><div><span className="eyebrow">APPEARANCE</span><h3>Make it yours</h3></div></div><div className="setting-row"><div><strong>Color theme</strong><small>Choose a comfortable cockpit look.</small></div><div className="setting-actions"><button className={`choice-button ${profile.settings.theme === 'dark' ? 'chosen' : ''}`} onClick={() => onSetting('theme', 'dark')}><Moon size={14}/> Dark</button><button className={`choice-button ${profile.settings.theme === 'light' ? 'chosen' : ''}`} onClick={() => onSetting('theme', 'light')}><Sun size={14}/> Light</button></div></div><div className="setting-row"><div><strong>Interface language</strong><small>Language for menus and labels.</small></div><select value={profile.settings.interfaceLanguage} onChange={(event) => onSetting('interfaceLanguage', event.target.value)}><option value="en">English</option><option value="fr">Français</option><option value="ar">العربية</option></select></div><div className="settings-section-heading second"><div><span className="eyebrow">TYPING PREFERENCES</span><h3>Your keyboard setup</h3></div></div><div className="setting-row"><div><strong>Exercise language</strong><small>Text used in your typing sessions.</small></div><select value={profile.settings.exerciseLanguage} onChange={(event) => onSetting('exerciseLanguage', event.target.value)}><option value="en">English</option><option value="fr">Français</option><option value="ar">العربية</option></select></div><div className="setting-row"><div><strong>Keyboard layout</strong><small>Choose your physical keyboard layout.</small></div><div className="setting-actions"><button className={`choice-button ${profile.settings.keyboardLayout === 'qwerty' ? 'chosen' : ''}`} onClick={() => onSetting('keyboardLayout', 'qwerty')}>QWERTY</button><button className={`choice-button ${profile.settings.keyboardLayout === 'azerty' ? 'chosen' : ''}`} onClick={() => onSetting('keyboardLayout', 'azerty')}>AZERTY</button></div></div><div className="settings-section-heading second"><div><span className="eyebrow">ACCESSIBILITY & SOUND</span><h3>Comfort and focus</h3></div></div><ToggleSetting icon={profile.settings.soundEnabled ? <Volume2 size={17}/> : <VolumeX size={17}/>} title="Sound effects" detail="Generated UI and racing cues. Off by default." checked={profile.settings.soundEnabled} onChange={(value) => onSetting('soundEnabled', value)}/><ToggleSetting icon={<Sparkles size={17}/>} title="Reduced motion" detail="Tone down decorative movement and transitions." checked={profile.settings.reducedMotion} onChange={(value) => onSetting('reducedMotion', value)}/></section><aside className="settings-side"><div className="panel privacy-card"><div className="privacy-icon"><ShieldCheck size={22}/></div><span className="eyebrow">LOCAL-FIRST BY DESIGN</span><h3>Your stats stay yours.</h3><p>Profile, race history, settings, and progress are stored in this browser. No account or remote database is required.</p><div className="privacy-line"><Check size={14}/> Saved on this device</div><div className="privacy-line"><Check size={14}/> No remote leaderboard</div><div className="privacy-line"><Check size={14}/> No external tracking</div></div><div className="panel danger-zone"><span className="eyebrow">RESET DATA</span><h3>Start from zero</h3><p>Clear your local race history, XP, achievements, and preferences.</p><button onClick={onReset}>Reset local profile</button></div></aside></div></div>;
}
function ToggleSetting({ icon, title, detail, checked, onChange }: { icon: ReactNode; title: string; detail: string; checked: boolean; onChange: (checked: boolean) => void }) { return <div className="setting-row"><div className="setting-leading-icon">{icon}</div><div className="setting-description"><strong>{title}</strong><small>{detail}</small></div><button role="switch" aria-checked={checked} className={`switch ${checked ? 'switch-on' : ''}`} onClick={() => onChange(!checked)}><i/></button></div>; }

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [entered, setEntered] = useState(false);
  const [page, setPage] = useState<Page>('dashboard');
  const [raceActive, setRaceActive] = useState(false);
  const [raceConfig, setRaceConfig] = useState<RaceConfig>({ mode: 'quick', difficulty: 'beginner' });
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => { saveProfile(profile); }, [profile]);
  useEffect(() => {
    document.documentElement.dataset.theme = profile.settings.theme;
    document.documentElement.dataset.reducedMotion = profile.settings.reducedMotion ? 'true' : 'false';
  }, [profile.settings.theme, profile.settings.reducedMotion]);

  const openRace = useCallback((mode: GameMode = 'quick', customText?: string) => {
    setRaceConfig({ mode, difficulty: mode === 'boss' ? 'elite' : mode === 'daily' ? 'intermediate' : 'beginner', ...(customText ? { customText } : {}), language: profile.settings.exerciseLanguage });
    setRaceActive(true);
    setPage('race');
    setEntered(true);
  }, [profile.settings.exerciseLanguage]);
  const navigate = useCallback((nextPage: Page) => {
    if (nextPage === 'race') setRaceActive(false);
    setPage(nextPage);
  }, []);
  const returnToRaceHub = useCallback(() => { setRaceActive(false); setPage('race'); }, []);
  const handleComplete = useCallback((result: RaceResult) => {
    setProfile((current) => addRaceResult(current, result));
  }, []);
  const updateSetting = useCallback((key: keyof UserProfile['settings'], value: string | boolean) => {
    setProfile((current) => ({ ...current, settings: { ...current.settings, [key]: value } as UserProfile['settings'] }));
  }, []);
  const updateName = useCallback((username: string) => setProfile((current) => ({ ...current, username: username.slice(0, 18) || 'Racer' })), []);
  const leaveApp = () => { setEntered(false); setPage('dashboard'); setRaceActive(false); };
  const title = navItems.find((item) => item.id === page)?.label ?? 'Overview';
  const pageContent = useMemo(() => {
    if (page === 'dashboard') return <Dashboard profile={profile} onRace={openRace} onNavigate={navigate}/>;
    if (page === 'practice') return <PracticePage profile={profile} onStart={(text) => openRace('practice', text)}/>;
    if (page === 'career') return <CareerPage profile={profile} onNavigate={navigate}/>;
    if (page === 'garage') return <GaragePage profile={profile} onColor={(color) => updateSetting('carColor', color)} onCar={(car) => updateSetting('selectedCar', car)}/>;
    if (page === 'statistics') return <StatisticsPage profile={profile}/>;
    if (page === 'achievements') return <AchievementsPage profile={profile}/>;
    if (page === 'settings') return <SettingsPage profile={profile} onSetting={updateSetting} onName={updateName} onReset={() => setConfirmReset(true)}/>;
    if (page === 'race' && !raceActive) return <RaceHub profile={profile} onSelect={openRace} onPractice={() => navigate('practice')}/>;
    return <RaceView key={`${raceConfig.mode}-${raceConfig.customText ?? ''}`} config={raceConfig} profile={profile} onComplete={handleComplete} onExit={returnToRaceHub}/>;
  }, [page, profile, raceConfig, raceActive, openRace, navigate, returnToRaceHub, handleComplete, updateSetting, updateName]);

  if (!entered) return <LandingPage onRace={() => openRace('quick')} onExplore={() => setEntered(true)}/>;

  return <div className="app-shell"><Sidebar page={page} setPage={navigate} profile={profile} onLeave={leaveApp}/><div className="app-main"><Topbar title={title} profile={profile} onTheme={() => updateSetting('theme', profile.settings.theme === 'dark' ? 'light' : 'dark')}/><main className={`app-scroll-area ${page === 'race' && raceActive ? 'app-scroll-area-race' : ''}`}><AnimatePresence mode="wait"><motion.div key={page} initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: profile.settings.reducedMotion ? 0 : 0.2 }}>{pageContent}</motion.div></AnimatePresence></main></div>
    {confirmReset && <div className="modal-backdrop"><div className="confirm-modal"><div className="danger-modal-icon"><Settings size={22}/></div><span className="eyebrow">ARE YOU SURE?</span><h2>Reset your driver profile?</h2><p>This permanently clears local race history, XP, achievements, streaks, and settings from this browser.</p><div className="modal-actions"><button className="subtle-button" onClick={() => setConfirmReset(false)}>Keep my progress</button><button className="danger-confirm" onClick={() => { setProfile(createDefaultProfile()); setConfirmReset(false); }}>Reset everything</button></div></div></div>}
  </div>;
}
