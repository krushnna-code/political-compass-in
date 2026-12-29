import { useEffect, useMemo, useState } from 'react';
import {
  AnswerValue,
  computeResults,
  IDEOLOGIES,
  STATEMENTS,
  THINKERS,
} from './lib/scoring';
import {
  clearTestProgress,
  loadAnswers,
  loadCurrentIndex,
  loadTheme,
  saveAnswers,
  saveCurrentIndex,
  saveTheme,
  ThemeMode,
} from './lib/storage';
import { HomePage } from './pages/HomePage';
import { MethodPage } from './pages/MethodPage';
import { ProfileIndexPage } from './pages/ProfileIndexPage';
import { ResultPage } from './pages/ResultPage';
import { TestPage } from './pages/TestPage';

type Route = 'home' | 'test' | 'result' | 'thinkers' | 'ideologies' | 'method';

export function App() {
  const [route, setRoute] = useState<Route>('home');
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(() =>
    loadAnswers()
  );
  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    Math.min(loadCurrentIndex(), STATEMENTS.length - 1)
  );
  const [selectedThinkerId, setSelectedThinkerId] = useState<string | null>(
    null
  );
  const [selectedIdeologyId, setSelectedIdeologyId] = useState<string | null>(
    null
  );
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const isTestComplete = answeredCount >= STATEMENTS.length;
  const result = useMemo(() => computeResults(answers), [answers]);

  const handleStartFresh = () => {
    clearTestProgress();
    setAnswers({});
    setCurrentIndex(0);
    setRoute('test');
  };

  const handleResume = () => {
    if (isTestComplete) {
      setRoute('result');
    } else {
      setRoute('test');
    }
  };

  const advanceOrFinish = (nextAnswers: Record<string, AnswerValue>) => {
    if (currentIndex + 1 < STATEMENTS.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      saveCurrentIndex(nextIdx);
    } else {
      saveCurrentIndex(STATEMENTS.length - 1);
      setRoute('result');
    }
    saveAnswers(nextAnswers);
  };

  const handleAnswer = (statementId: string, value: AnswerValue) => {
    const nextAnswers = { ...answers, [statementId]: value };
    setAnswers(nextAnswers);
    advanceOrFinish(nextAnswers);
  };

  const handleSkip = (statementId: string) => {
    const nextAnswers = { ...answers, [statementId]: 'skip' as AnswerValue };
    setAnswers(nextAnswers);
    advanceOrFinish(nextAnswers);
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      setCurrentIndex(prevIdx);
      saveCurrentIndex(prevIdx);
    }
  };

  const handleNavTakeTest = () => {
    if (isTestComplete) {
      setRoute('result');
    } else {
      setRoute('test');
    }
  };

  const handleOpenThinker = (id: string) => {
    setSelectedThinkerId(id);
    setRoute('thinkers');
  };

  const handleOpenIdeology = (id: string) => {
    setSelectedIdeologyId(id);
    setRoute('ideologies');
  };

  return (
    <div className="shell">
      <header className="site-header">
        <button
          type="button"
          className="site-brand"
          onClick={() => setRoute('home')}
        >
          Which Political Figure Are You?
        </button>

        <div className="header-right">
          <nav className="site-nav" aria-label="Primary">
            <button
              type="button"
              className={`nav-link ${route === 'test' || route === 'result' ? 'active' : ''}`}
              onClick={handleNavTakeTest}
            >
              Take the test
            </button>
            <button
              type="button"
              className={`nav-link ${route === 'thinkers' ? 'active' : ''}`}
              onClick={() => {
                setSelectedThinkerId(null);
                setRoute('thinkers');
              }}
            >
              Thinkers
            </button>
            <button
              type="button"
              className={`nav-link ${route === 'ideologies' ? 'active' : ''}`}
              onClick={() => {
                setSelectedIdeologyId(null);
                setRoute('ideologies');
              }}
            >
              Ideologies
            </button>
            <button
              type="button"
              className={`nav-link ${route === 'method' ? 'active' : ''}`}
              onClick={() => setRoute('method')}
            >
              Method
            </button>
          </nav>

          <button
            type="button"
            className="theme-toggle"
            onClick={() =>
              setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
            }
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </header>

      <main className={route === 'home' ? undefined : 'reading-col'}>
        {route === 'home' && (
          <HomePage
            hasSavedProgress={answeredCount > 0}
            answeredCount={answeredCount}
            totalCount={STATEMENTS.length}
            onStart={handleStartFresh}
            onResume={handleResume}
            onViewResult={() => setRoute('result')}
          />
        )}

        {route === 'test' && (
          <TestPage
            currentIndex={currentIndex}
            answers={answers}
            onAnswer={handleAnswer}
            onBack={handleBack}
            onSkip={handleSkip}
          />
        )}

        {route === 'result' && (
          <ResultPage
            result={result}
            onRetake={handleStartFresh}
            onOpenThinker={handleOpenThinker}
            onOpenIdeology={handleOpenIdeology}
          />
        )}

        {route === 'thinkers' && (
          <ProfileIndexPage
            title="Thinkers"
            intro="Eight figures in modern Indian political thought, coded across nine axes from primary texts."
            entries={THINKERS}
            selectedId={selectedThinkerId}
            onSelect={setSelectedThinkerId}
          />
        )}

        {route === 'ideologies' && (
          <ProfileIndexPage
            title="Ideologies"
            intro="Five broad political traditions used to compute your similarity mix."
            entries={IDEOLOGIES}
            selectedId={selectedIdeologyId}
            onSelect={setSelectedIdeologyId}
          />
        )}

        {route === 'method' && <MethodPage />}
      </main>
    </div>
  );
}

export default App;
