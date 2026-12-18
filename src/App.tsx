import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppPreferences,
  ImportExecutionResult,
  NavSection,
  StudySession,
} from './types/study';
import { generateSmartAlerts } from './utils/alerts';
import {
  calculateStudyStreaks,
  calculateWeeklyMetrics,
  sortSessionsNewestFirst,
} from './utils/calculations';
import { getTodayLocalISO } from './utils/dateUtils';
import { createDemoSessions, DEFAULT_DEMO_GOAL_HOURS } from './utils/demoData';
import { generateStudyInsights } from './utils/insights';
import {
  generateSessionId,
  loadPreferences,
  loadSessionsStore,
  loadWeeklyGoal,
  savePreferences,
  saveSessionsStore,
  saveWeeklyGoal,
} from './utils/storage';
import { ValidatedSessionPayload } from './utils/validation';
import { ConfirmDialog } from './components/ConfirmDialog';
import { EditSessionModal } from './components/EditSessionModal';
import { Layout } from './components/Layout';
import { OverviewPage } from './pages/OverviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudyHistoryPage } from './pages/StudyHistoryPage';
import { StudyInsightsPage } from './pages/StudyInsightsPage';
import { StudyLogPage } from './pages/StudyLogPage';

type PendingConfirmAction =
  | { type: 'delete-session'; session: StudySession }
  | { type: 'load-demo' }
  | { type: 'clear-demo-only' }
  | { type: 'reset-all' }
  | null;

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [todayISO, setTodayISO] = useState<string>(() => getTodayLocalISO());

  const [sessions, setSessions] = useState<StudySession[]>(() => {
    const loaded = loadSessionsStore();
    return sortSessionsNewestFirst(loaded.sessions);
  });

  const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(() => loadWeeklyGoal());
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());

  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync dark theme class on document root
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [preferences.theme]);

  // Refresh local calendar date if the browser tab stays open past midnight
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = getTodayLocalISO();
      setTodayISO((prev) => (prev === current ? prev : current));
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-dismiss transient toast feedback
  useEffect(() => {
    if (!toastMessage) return;
    const timeout = window.setTimeout(() => setToastMessage(null), 3600);
    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  // Derived data — always recomputed from actual sessions & goal, never stale
  const sortedSessions = useMemo(() => sortSessionsNewestFirst(sessions), [sessions]);

  const metrics = useMemo(
    () => calculateWeeklyMetrics(sortedSessions, weeklyGoalHours, todayISO),
    [sortedSessions, weeklyGoalHours, todayISO]
  );

  const studyStreak = useMemo(
    () => calculateStudyStreaks(sortedSessions, todayISO),
    [sortedSessions, todayISO]
  );

  const alerts = useMemo(
    () => generateSmartAlerts(sortedSessions, metrics, todayISO),
    [sortedSessions, metrics, todayISO]
  );

  const insightsReport = useMemo(
    () => generateStudyInsights(sortedSessions, metrics, todayISO),
    [sortedSessions, metrics, todayISO]
  );

  const demoCount = useMemo(
    () => sortedSessions.filter((s) => s.isDemo === true).length,
    [sortedSessions]
  );
  const userCount = sortedSessions.length - demoCount;

  // F1 — Add study session
  const handleAddSession = useCallback(
    (payload: ValidatedSessionPayload) => {
      const nowISO = new Date().toISOString();
      const newSession: StudySession = {
        id: generateSessionId(),
        date: payload.date,
        subject: payload.subject,
        minutes: payload.minutes,
        confidence: payload.confidence,
        createdAt: nowISO,
        updatedAt: nowISO,
        isDemo: false,
      };

      setSessions((prev) => {
        const next = sortSessionsNewestFirst([newSession, ...prev]);
        saveSessionsStore(next);
        return next;
      });
      showToast(`Recorded ${payload.minutes}m of ${payload.subject}.`);
    },
    [showToast]
  );

  // F3 — Edit existing study session
  const handleSaveEditedSession = useCallback(
    (id: string, payload: ValidatedSessionPayload) => {
      const nowISO = new Date().toISOString();
      setSessions((prev) => {
        const next = sortSessionsNewestFirst(
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  date: payload.date,
                  subject: payload.subject,
                  minutes: payload.minutes,
                  confidence: payload.confidence,
                  updatedAt: nowISO,
                }
              : item
          )
        );
        saveSessionsStore(next);
        return next;
      });
      setEditingSession(null);
      showToast(`Updated ${payload.subject} session.`);
    },
    [showToast]
  );

  // F5 — Update weekly goal
  const handleUpdateWeeklyGoal = useCallback(
    (hours: number) => {
      setWeeklyGoalHours(hours);
      saveWeeklyGoal(hours);
      showToast(`Weekly study goal updated to ${hours.toFixed(1)} hours.`);
    },
    [showToast]
  );

  // Preferences
  const handleUpdatePreferences = useCallback((next: AppPreferences) => {
    setPreferences(next);
    savePreferences(next);
  }, []);

  const handleChangeChartView = useCallback(
    (chartView: 'bar' | 'donut') => {
      handleUpdatePreferences({ ...preferences, chartView });
    },
    [preferences, handleUpdatePreferences]
  );

  // JSON Import / Restore — state sync after atomic LocalStorage commit
  const handleImportCommitted = useCallback(
    (result: ImportExecutionResult) => {
      if (!result.ok) return;
      if (result.nextSessions) {
        setSessions(sortSessionsNewestFirst(result.nextSessions));
      }
      if (result.nextGoalHours !== undefined) {
        setWeeklyGoalHours(result.nextGoalHours);
      }
      if (result.nextPreferences) {
        setPreferences(result.nextPreferences);
      }

      if (result.mode === 'merge') {
        showToast(
          `Merged backup: ${result.importedCount} imported, ${result.skippedDuplicateCount} duplicate skipped.`
        );
      } else {
        showToast(
          `Restored workspace: ${result.restoredCount} ${result.restoredCount === 1 ? 'session' : 'sessions'} loaded.`
        );
      }
    },
    [showToast]
  );

  // Confirm Dialog Handler
  const handleConfirmAction = useCallback(() => {
    if (!pendingConfirm) return;

    if (pendingConfirm.type === 'delete-session') {
      const target = pendingConfirm.session;
      setSessions((prev) => {
        const next = prev.filter((item) => item.id !== target.id);
        saveSessionsStore(next);
        return next;
      });
      showToast(`Deleted ${target.subject} session (${target.date}).`);
    } else if (pendingConfirm.type === 'load-demo') {
      const freshDemo = createDemoSessions(getTodayLocalISO());
      setSessions((prev) => {
        const userOnly = prev.filter((item) => !item.isDemo);
        const next = sortSessionsNewestFirst([...freshDemo, ...userOnly]);
        saveSessionsStore(next);
        return next;
      });
      setWeeklyGoalHours(DEFAULT_DEMO_GOAL_HOURS);
      saveWeeklyGoal(DEFAULT_DEMO_GOAL_HOURS);
      showToast('Loaded fresh demonstration records anchored to today.');
    } else if (pendingConfirm.type === 'clear-demo-only') {
      setSessions((prev) => {
        const next = prev.filter((item) => !item.isDemo);
        saveSessionsStore(next);
        return next;
      });
      showToast('Removed demonstration data while preserving your personal entries.');
    } else if (pendingConfirm.type === 'reset-all') {
      setSessions([]);
      saveSessionsStore([]);
      showToast('Workspace reset. Your study ledger is now empty.');
    }

    setPendingConfirm(null);
  }, [pendingConfirm, showToast]);

  const handleNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const confirmDialogProps = useMemo(() => {
    if (!pendingConfirm) return null;
    switch (pendingConfirm.type) {
      case 'delete-session':
        return {
          title: 'Delete Study Session?',
          description: `This will permanently remove your ${pendingConfirm.session.minutes}-minute ${pendingConfirm.session.subject} session on ${pendingConfirm.session.date} and recalculate all dashboard statistics and alerts.`,
          confirmLabel: 'Delete Session',
          destructive: true,
        };
      case 'load-demo':
        return {
          title: 'Load Fresh Demo Data?',
          description:
            'This loads fictional, relative-dated sample sessions labeled DEMO DATA (preserving any personal entries you have added) and sets the weekly goal to 14 hours.',
          confirmLabel: 'Load Demo Data',
          destructive: false,
        };
      case 'clear-demo-only':
        return {
          title: 'Remove Demo Data Only?',
          description: `This will delete all ${demoCount} demonstration records while keeping your ${userCount} personal study ${userCount === 1 ? 'entry' : 'entries'} intact.`,
          confirmLabel: 'Remove Demo Data',
          destructive: false,
        };
      case 'reset-all':
        return {
          title: 'Reset Workspace to Empty?',
          description:
            'This will permanently clear every stored study session from LocalStorage so you can start with a blank workspace. This action cannot be undone.',
          confirmLabel: 'Erase All Sessions',
          destructive: true,
        };
    }
  }, [pendingConfirm, demoCount, userCount]);

  return (
    <Layout
      activeSection={activeSection}
      onNavigate={handleNavigate}
      hasDemoData={demoCount > 0}
      demoCount={demoCount}
      alertCount={alerts.length}
    >
      {/* Subtle Live Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-18 z-40 max-w-sm border border-atelier-dark bg-atelier-dark px-4 py-3 font-mono text-xs text-[#F4F1E9] shadow-sm lg:right-8 lg:bottom-8"
        >
          {toastMessage}
        </div>
      )}

      {activeSection === 'overview' && (
        <OverviewPage
          todayISO={todayISO}
          metrics={metrics}
          studyStreak={studyStreak}
          alerts={alerts}
          recentSessions={sortedSessions.slice(0, 5)}
          chartView={preferences.chartView}
          theme={preferences.theme}
          onChangeChartView={handleChangeChartView}
          onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
          onNavigate={handleNavigate}
          onEditSession={setEditingSession}
          onRequestDeleteSession={(session) =>
            setPendingConfirm({ type: 'delete-session', session })
          }
        />
      )}

      {activeSection === 'log' && (
        <StudyLogPage
          todayISO={todayISO}
          metrics={metrics}
          recentSessions={sortedSessions}
          onAddSession={handleAddSession}
          onNavigate={handleNavigate}
        />
      )}

      {activeSection === 'history' && (
        <StudyHistoryPage
          sessions={sortedSessions}
          metrics={metrics}
          onEditSession={setEditingSession}
          onRequestDeleteSession={(session) =>
            setPendingConfirm({ type: 'delete-session', session })
          }
          onNavigate={handleNavigate}
        />
      )}

      {activeSection === 'insights' && (
        <StudyInsightsPage
          report={insightsReport}
          metrics={metrics}
          theme={preferences.theme}
          onNavigate={handleNavigate}
        />
      )}

      {activeSection === 'settings' && (
        <SettingsPage
          weeklyGoalHours={weeklyGoalHours}
          preferences={preferences}
          sessions={sortedSessions}
          demoCount={demoCount}
          userCount={userCount}
          onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
          onUpdatePreferences={handleUpdatePreferences}
          onImportCommitted={handleImportCommitted}
          onRequestLoadDemo={() => setPendingConfirm({ type: 'load-demo' })}
          onRequestClearDemoOnly={() => setPendingConfirm({ type: 'clear-demo-only' })}
          onRequestResetAll={() => setPendingConfirm({ type: 'reset-all' })}
        />
      )}

      <EditSessionModal
        session={editingSession}
        onSave={handleSaveEditedSession}
        onClose={() => setEditingSession(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmDialogProps)}
        title={confirmDialogProps?.title ?? ''}
        description={confirmDialogProps?.description ?? ''}
        confirmLabel={confirmDialogProps?.confirmLabel ?? 'Confirm'}
        destructive={confirmDialogProps?.destructive ?? false}
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingConfirm(null)}
      />
    </Layout>
  );
}
