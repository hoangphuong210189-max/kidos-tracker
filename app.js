window.KidOS = window.KidOS || {};

(function () {
  const { useState, useEffect, useMemo, useRef } = React;

  // =========================================================================
  // REACT ERROR BOUNDARY (PREVENTS BLANK WHITE SCREEN)
  // =========================================================================
  class ErrorBoundary extends React.Component {
    constructor(props) {
      super(props);
      this.state = { hasError: false, message: '' };
    }
    static getDerivedStateFromError(error) {
      return { hasError: true, message: error?.message || 'Đã xảy ra lỗi không mong muốn.' };
    }
    componentDidCatch(error) {
      console.error('KidOS ErrorBoundary caught:', error);
    }
    render() {
      if (this.state.hasError) {
        return (
          <div className="p-6 m-4 rounded-3xl bg-rose-50 border-2 border-rose-200 text-center space-y-3">
            <div className="text-4xl">🛠️</div>
            <h2 className="text-base font-bold text-rose-800">
              {this.props.fallbackTitle || 'Ứng dụng gặp sự cố nhỏ'}
            </h2>
            <p className="text-xs text-rose-700">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
            >
              Thử lại
            </button>
          </div>
        );
      }
      return this.props.children;
    }
  }
  KidOS.ErrorBoundary = ErrorBoundary;

  function loadTodayTimer() {
    const today = KidOS.formatLocalDateISO();
    const saved = KidOS.loadJSON(KidOS.STORAGE_KEYS.KID_TIMER, null);
    if (saved && saved.date === today && typeof saved.remainingSeconds === 'number') {
      return {
        remainingSeconds: Math.max(0, Math.min(KidOS.KID_SESSION_LIMIT_SEC, Math.round(saved.remainingSeconds))),
        isLocked: Boolean(saved.isLocked || saved.remainingSeconds <= 0),
      };
    }
    return { remainingSeconds: KidOS.KID_SESSION_LIMIT_SEC, isLocked: false };
  }

  function App() {
    const [space, setSpace] = useState('kid');
    const [pinModalOpen, setPinModalOpen] = useState(false);

    const [logs, setLogs] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.LOGS, []));
    const [cards, setCards] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.CARDS, []));
    const [kidSessions, setKidSessions] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.KID_SESSIONS, []));
    const [pin, setPin] = useState(() => localStorage.getItem(KidOS.STORAGE_KEYS.PIN) || KidOS.DEFAULT_PIN);
    const [apiKey, setApiKey] = useState(() => localStorage.getItem(KidOS.STORAGE_KEYS.API_KEY) || '');
    const [model, setModel] = useState(() => localStorage.getItem(KidOS.STORAGE_KEYS.MODEL) || 'gemini-2.5-flash');
    const [weeklyMenu, setWeeklyMenu] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.WEEKLY_MENU, null));
    const [coachResult, setCoachResult] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.COACH_RESULT, null));

    const initialTimer = useMemo(() => loadTodayTimer(), []);
    const [remainingSeconds, setRemainingSeconds] = useState(initialTimer.remainingSeconds);
    const [isLockedByTimeVeto, setIsLockedByTimeVeto] = useState(initialTimer.isLocked);
    const [toastMsg, setToastMsg] = useState('');

    const toastTimerRef = useRef(null);
    const lastTickRef = useRef(Date.now());
    const unpersistedSecRef = useRef(0);

    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.LOGS, logs), [logs]);
    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.CARDS, cards), [cards]);
    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.KID_SESSIONS, kidSessions), [kidSessions]);
    useEffect(() => localStorage.setItem(KidOS.STORAGE_KEYS.PIN, pin), [pin]);
    useEffect(() => localStorage.setItem(KidOS.STORAGE_KEYS.API_KEY, apiKey), [apiKey]);
    useEffect(() => localStorage.setItem(KidOS.STORAGE_KEYS.MODEL, model), [model]);
    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.WEEKLY_MENU, weeklyMenu), [weeklyMenu]);
    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.COACH_RESULT, coachResult), [coachResult]);

    // Persist 15-min Veto timer per day so refreshing cannot bypass it
    useEffect(() => {
      KidOS.saveJSON(KidOS.STORAGE_KEYS.KID_TIMER, {
        date: KidOS.formatLocalDateISO(),
        remainingSeconds,
        isLocked: isLockedByTimeVeto,
      });
    }, [remainingSeconds, isLockedByTimeVeto]);

    const toast = (msg) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToastMsg(msg);
      toastTimerRef.current = setTimeout(() => setToastMsg(''), 2800);
    };

    useEffect(() => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    }, []);

    const flushElapsedSeconds = () => {
      const sec = unpersistedSecRef.current;
      if (sec <= 0) return;
      unpersistedSecRef.current = 0;
      const today = KidOS.formatLocalDateISO();
      setKidSessions((curr) =>
        KidOS.upsertDailyKidSession(curr, { date: today, addSeconds: sec, channel: 'Laptop' })
      );
    };

    // Drift-free 15-minute Veto countdown in Kid Mode (uses Date.now() delta)
    useEffect(() => {
      if (space !== 'kid' || isLockedByTimeVeto) return;
      lastTickRef.current = Date.now();

      const tick = () => {
        const now = Date.now();
        const elapsedSec = Math.floor((now - lastTickRef.current) / 1000);
        if (elapsedSec <= 0) return;
        lastTickRef.current = now;

        unpersistedSecRef.current += elapsedSec;
        if (unpersistedSecRef.current >= 10) {
          flushElapsedSeconds();
        }

        setRemainingSeconds((prev) => {
          const next = Math.max(0, prev - elapsedSec);
          if (next <= 0) {
            flushElapsedSeconds();
            setIsLockedByTimeVeto(true);
            KidOS.speak('Xe tải đi ngủ rồi, hẹn bé ngày mai nhé!', 'vi-VN', 0.9);
          }
          return next;
        });
      };

      const timer = setInterval(tick, 1000);
      const onVisibility = () => {
        if (document.hidden) flushElapsedSeconds();
        else lastTickRef.current = Date.now();
      };
      document.addEventListener('visibilitychange', onVisibility);
      window.addEventListener('beforeunload', flushElapsedSeconds);

      return () => {
        clearInterval(timer);
        flushElapsedSeconds();
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('beforeunload', flushElapsedSeconds);
      };
    }, [space, isLockedByTimeVeto]);

    const handleRecordPractice = ({ channel, word, correct = 1 }) => {
      const today = KidOS.formatLocalDateISO();
      setKidSessions((prev) =>
        KidOS.upsertDailyKidSession(prev, {
          date: today,
          addCorrect: correct,
          channel,
          word,
        })
      );
    };

    const handleRecordDistanceVeto = () => {
      const today = KidOS.formatLocalDateISO();
      setKidSessions((prev) =>
        KidOS.upsertDailyKidSession(prev, {
          date: today,
          addDistanceVeto: 1,
          channel: 'TV-Cam',
        })
      );
    };

    const analysis = useMemo(() => KidOS.analyzeData(logs, kidSessions), [logs, kidSessions]);

    const handleSaveLog = (entry) => {
      setLogs((prev) => {
        const idx = prev.findIndex((item) => item.id === entry.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = entry;
          return next;
        }
        return [entry, ...prev];
      });
      toast(entry.Thoi_Luong_Man_Hinh > 20 ? 'Đã lưu! Vượt 20p kích hoạt Veto Đỏ.' : 'Đã lưu Observation Log!');
    };

    const handleDeleteLog = (id) => {
      setLogs((prev) => prev.filter((l) => l.id !== id));
      toast('Đã xóa log.');
    };

    const handleRestoreAll = (parsed) => {
      if (Array.isArray(parsed.logs)) setLogs(parsed.logs);
      if (Array.isArray(parsed.cards)) setCards(parsed.cards);
      if (Array.isArray(parsed.kidSessions)) setKidSessions(parsed.kidSessions);
      if (typeof parsed.pin === 'string' && /^\d{4}$/.test(parsed.pin)) setPin(parsed.pin);
      if (parsed.weeklyMenu && typeof parsed.weeklyMenu === 'object') setWeeklyMenu(parsed.weeklyMenu);
      if (parsed.coachResult && typeof parsed.coachResult === 'object') setCoachResult(parsed.coachResult);
    };

    return (
      <ErrorBoundary fallbackTitle="Kid-OS gặp sự cố hiển thị">
        {toastMsg && (
          <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg">
            {toastMsg}
          </div>
        )}

        {space === 'kid' ? (
          <KidOS.KidMode
            remainingSeconds={remainingSeconds}
            isLockedByTimeVeto={isLockedByTimeVeto}
            onOpenParentLock={() => setPinModalOpen(true)}
            onRecordPractice={handleRecordPractice}
            onRecordDistanceVeto={handleRecordDistanceVeto}
          />
        ) : (
          <KidOS.ParentMode
            logs={logs}
            cards={cards}
            setCards={setCards}
            apiKey={apiKey}
            setApiKey={setApiKey}
            model={model}
            setModel={setModel}
            weeklyMenu={weeklyMenu}
            setWeeklyMenu={setWeeklyMenu}
            coachResult={coachResult}
            setCoachResult={setCoachResult}
            kidSessions={kidSessions}
            pin={pin}
            setPin={setPin}
            analysis={analysis}
            onSaveLog={handleSaveLog}
            onDeleteLog={handleDeleteLog}
            onRestoreAll={handleRestoreAll}
            onSwitchToKid={() => setSpace('kid')}
            onResetKidTimer={() => {
              setRemainingSeconds(KidOS.KID_SESSION_LIMIT_SEC);
              setIsLockedByTimeVeto(false);
              toast('Đã đặt lại bộ đếm 15 phút cho Bé!');
            }}
            toast={toast}
          />
        )}

        <KidOS.PinLockModal
          open={pinModalOpen}
          expectedPin={pin}
          onSuccess={() => {
            setPinModalOpen(false);
            setSpace('parent');
          }}
          onClose={() => setPinModalOpen(false)}
        />
      </ErrorBoundary>
    );
  }

  ReactDOM.createRoot(document.getElementById('root')).render(<App />);

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
