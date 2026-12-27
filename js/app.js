window.KidOS = window.KidOS || {};

(function () {
  const { useState, useEffect, useMemo } = React;

  function App() {
    const [space, setSpace] = useState('kid'); // 'kid' | 'parent'
    const [pinModalOpen, setPinModalOpen] = useState(false);

    const [logs, setLogs] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.LOGS, []));
    const [cards, setCards] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.CARDS, []));
    const [kidSessions, setKidSessions] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.KID_SESSIONS, []));
    const [pin, setPin] = useState(() => localStorage.getItem(KidOS.STORAGE_KEYS.PIN) || KidOS.DEFAULT_PIN);
    const [apiKey, setApiKey] = useState(() => localStorage.getItem(KidOS.STORAGE_KEYS.API_KEY) || '');
    const [model, setModel] = useState(() => localStorage.getItem(KidOS.STORAGE_KEYS.MODEL) || 'gemini-2.5-flash');
    const [weeklyMenu, setWeeklyMenu] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.WEEKLY_MENU, null));
    const [coachResult, setCoachResult] = useState(() => KidOS.loadJSON(KidOS.STORAGE_KEYS.COACH_RESULT, null));

    const [remainingSeconds, setRemainingSeconds] = useState(KidOS.KID_SESSION_LIMIT_SEC);
    const [isLockedByTimeVeto, setIsLockedByTimeVeto] = useState(false);
    const [toastMsg, setToastMsg] = useState('');

    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.LOGS, logs), [logs]);
    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.CARDS, cards), [cards]);
    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.KID_SESSIONS, kidSessions), [kidSessions]);
    useEffect(() => localStorage.setItem(KidOS.STORAGE_KEYS.PIN, pin), [pin]);
    useEffect(() => localStorage.setItem(KidOS.STORAGE_KEYS.API_KEY, apiKey), [apiKey]);
    useEffect(() => localStorage.setItem(KidOS.STORAGE_KEYS.MODEL, model), [model]);
    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.WEEKLY_MENU, weeklyMenu), [weeklyMenu]);
    useEffect(() => KidOS.saveJSON(KidOS.STORAGE_KEYS.COACH_RESULT, coachResult), [coachResult]);

    const toast = (msg) => {
      setToastMsg(msg);
      setTimeout(() => setToastMsg(''), 2800);
    };

    // 15-minute Veto countdown in Kid Mode
    useEffect(() => {
      if (space !== 'kid' || isLockedByTimeVeto) return;
      const timer = setInterval(() => {
        setRemainingSeconds((prev) => {
          const next = prev - 1;
          if (next <= 0) {
            setIsLockedByTimeVeto(true);
            KidOS.speak('Xe tải đi ngủ rồi, hẹn bé ngày mai nhé!', 'vi-VN', 0.9);
            return 0;
          }
          // Every 30 seconds, sync 0.5 minute of Kid Mode screen time to LocalStorage
          if (next % 30 === 0) {
            const today = KidOS.formatLocalDateISO();
            setKidSessions((curr) => [
              ...curr,
              { date: today, durationMinutes: 0.5, correctCount: 0, channels: ['Laptop'], words: [], distanceVetos: 0 },
            ]);
          }
          return next;
        });
      }, 1000);
      return () => clearInterval(timer);
    }, [space, isLockedByTimeVeto]);

    const handleRecordPractice = ({ channel, word, correct = 1 }) => {
      const today = KidOS.formatLocalDateISO();
      setKidSessions((prev) => [
        ...prev,
        {
          date: today,
          durationMinutes: 0,
          correctCount: correct,
          channels: channel ? [channel] : [],
          words: word ? [word] : [],
          distanceVetos: 0,
        },
      ]);
    };

    const handleRecordDistanceVeto = () => {
      const today = KidOS.formatLocalDateISO();
      setKidSessions((prev) => [
        ...prev,
        { date: today, durationMinutes: 0, correctCount: 0, channels: ['TV-Cam'], words: [], distanceVetos: 1 },
      ]);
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
      if (parsed.weeklyMenu) setWeeklyMenu(parsed.weeklyMenu);
      if (parsed.coachResult) setCoachResult(parsed.coachResult);
    };

    return (
      <>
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
      </>
    );
  }

  ReactDOM.createRoot(document.getElementById('root')).render(<App />);

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
