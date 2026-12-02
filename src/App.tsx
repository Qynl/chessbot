import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Cpu,
  Palette,
  SearchCheck,
  ShieldCheck,
  Swords,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PlayCoachView } from './components/PlayCoachView';
import { GameReviewView } from './components/GameReviewView';
import { BlunderClinicView } from './components/BlunderClinicView';
import { OpeningLabView } from './components/OpeningLabView';
import { stockfishService } from './lib/stockfishService';
import { soundManager } from './lib/sound';
import {
  BOARD_THEMES,
  loadPersonalMistakes,
  loadSettings,
  loadStats,
  saveSettings,
  saveStats,
} from './lib/storage';
import type {
  AppTab,
  BoardThemeId,
  MistakeDrill,
  PlayerColor,
  UserSettings,
  UserTrainingStats,
} from './types/chess';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('play');
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [stats, setStats] = useState<UserTrainingStats>(() => loadStats());
  const [personalMistakes, setPersonalMistakes] = useState<MistakeDrill[]>(() =>
    loadPersonalMistakes()
  );
  const [engineStatus, setEngineStatus] = useState<'loading' | 'ready' | 'fallback'>(
    'loading'
  );

  // Cross-tab handoffs (e.g. Opening Lab -> Spar vs Bot; Game Review -> Drill My Mistakes)
  const [sparHandoff, setSparHandoff] = useState<{
    fen: string;
    playerColor: PlayerColor;
    label: string;
  } | null>(null);
  const [startDrillsInPersonal, setStartDrillsInPersonal] = useState(false);

  useEffect(() => {
    soundManager.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  useEffect(() => {
    const unsub = stockfishService.onStatusChange(setEngineStatus);
    stockfishService.init();
    return unsub;
  }, []);

  const updateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const updateStats = (updater: (prev: UserTrainingStats) => UserTrainingStats) => {
    setStats((prev) => {
      const next = updater(prev);
      saveStats(next);
      return next;
    });
  };

  const cycleTheme = () => {
    const order: BoardThemeId[] = ['tournament', 'walnut', 'slate'];
    const idx = order.indexOf(settings.boardTheme);
    const nextTheme = order[(idx + 1) % order.length];
    updateSettings({ boardTheme: nextTheme });
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    {
      id: 'play',
      label: 'Play with Coach',
      shortLabel: 'Play Coach',
      icon: Swords,
    },
    {
      id: 'review',
      label: 'Chess.com Review',
      shortLabel: 'Review',
      icon: SearchCheck,
    },
    {
      id: 'drills',
      label: 'Blunder Clinic',
      shortLabel: 'Drills',
      icon: Target,
      badge: personalMistakes.length > 0 ? personalMistakes.length : undefined,
    },
    {
      id: 'openings',
      label: 'Opening Lab',
      shortLabel: 'Openings',
      icon: BookOpen,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0d1117] text-slate-100">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-[#0d1117]/90 backdrop-blur-md border-b border-white/8">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-15 flex items-center justify-between gap-2">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#739552] to-[#4f6b35] flex items-center justify-center shadow-md ring-1 ring-white/20 text-lg">
              ♞
            </div>
            <div className="hidden sm:block">
              <div className="text-sm font-extrabold tracking-tight text-white leading-none">
                EloCraft
              </div>
              <div className="text-[10.5px] text-slate-400 font-medium mt-0.5">
                Chess Coach Studio
              </div>
            </div>
          </button>

          {/* Segmented Mode Switcher */}
          <nav className="flex items-center gap-1 bg-[#151a24] p-1 rounded-xl border border-white/8 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id !== 'drills') setStartDrillsInPersonal(false);
                    setActiveTab(item.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#739552] text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">{item.label}</span>
                  <span className="md:hidden">{item.shortLabel}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                        active
                          ? 'bg-black/30 text-white'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Bar */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              title={
                engineStatus === 'ready'
                  ? 'Stockfish 18 NNUE WebAssembly Engine Active'
                  : engineStatus === 'loading'
                  ? 'Initializing Stockfish 18 WASM...'
                  : 'Built-in Tactical Engine Active'
              }
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#151a24] border border-white/8 text-[11px] font-medium text-slate-300"
            >
              <Cpu className="w-3.5 h-3.5 text-[#9cc473]" />
              <span>
                {engineStatus === 'ready'
                  ? 'Stockfish 18'
                  : engineStatus === 'loading'
                  ? 'Loading SF18...'
                  : 'Coach Engine'}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  engineStatus === 'ready'
                    ? 'bg-emerald-400'
                    : engineStatus === 'loading'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-sky-400'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={cycleTheme}
              title={`Board Theme: ${BOARD_THEMES[settings.boardTheme].name} (click to switch)`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#151a24] hover:bg-[#1e2636] border border-white/10 text-xs text-slate-300 transition cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-[#9cc473]" />
              <span className="hidden xl:inline">
                {BOARD_THEMES[settings.boardTheme].name}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                updateSettings({ soundEnabled: !settings.soundEnabled })
              }
              title={settings.soundEnabled ? 'Mute board sounds' : 'Enable board sounds'}
              className="p-2 rounded-lg bg-[#151a24] hover:bg-[#1e2636] border border-white/10 text-slate-300 transition cursor-pointer"
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#9cc473]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5">
        {activeTab === 'play' && (
          <PlayCoachView
            settings={settings}
            onUpdateSettings={updateSettings}
            stats={stats}
            onUpdateStats={updateStats}
            onMistakesUpdated={setPersonalMistakes}
            initialSparPosition={sparHandoff}
            onConsumedInitialPosition={() => setSparHandoff(null)}
          />
        )}

        {activeTab === 'review' && (
          <GameReviewView
            settings={settings}
            onUpdateSettings={updateSettings}
            onLaunchMistakeDrills={(drills) => {
              setPersonalMistakes(loadPersonalMistakes().length > 0 ? loadPersonalMistakes() : drills);
              setStartDrillsInPersonal(true);
              setActiveTab('drills');
            }}
          />
        )}

        {activeTab === 'drills' && (
          <BlunderClinicView
            settings={settings}
            stats={stats}
            onUpdateStats={updateStats}
            personalMistakes={personalMistakes}
            onUpdatePersonalMistakes={setPersonalMistakes}
            startInPersonalMode={startDrillsInPersonal}
          />
        )}

        {activeTab === 'openings' && (
          <OpeningLabView
            settings={settings}
            stats={stats}
            onUpdateStats={updateStats}
            onSparFromPosition={(pos) => {
              setSparHandoff(pos);
              setActiveTab('play');
            }}
          />
        )}
      </main>

      {/* Clean Fair-Play Footer */}
      <footer className="border-t border-white/6 py-3.5 px-4 text-center text-[11px] text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-[#9cc473]" />
            <span>
              <strong>Fair-Play Training Only:</strong> Designed strictly for sparring,
              opening study, and post-game review of completed games.
            </span>
          </div>
          <div>
            Powered in-browser by Stockfish 18 NNUE WASM · Static &amp; GitHub Pages Ready
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
