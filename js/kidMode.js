window.KidOS = window.KidOS || {};

(function () {
  const { useState, useEffect, useRef } = React;

  // =========================================================================
  // SHARED CELEBRATION CONFETTI
  // =========================================================================
  function ConfettiBurst({ active }) {
    if (!active) return null;
    const pieces = ['🎉', '⭐', '🌟', '✨', '🎈', '🎊', '👏'];
    return (
      <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden flex items-center justify-center">
        <div className="relative w-full h-full">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="absolute text-3xl animate-bounce"
              style={{
                left: `${(i * 19 + 7) % 92}%`,
                top: `${(i * 23 + 11) % 75}%`,
                animationDelay: `${(i % 5) * 80}ms`,
              }}
            >
              {pieces[i % pieces.length]}
            </span>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 1. GÓC TIẾNG VIỆT CHUẨN (Thẻ chạm + Gương thu âm 3s + Đồng dao)
  // =========================================================================
  function VietCorner({ onRecordPractice }) {
    const [subTab, setSubTab] = useState('vocab'); // 'vocab' | 'mirror' | 'dongdao'
    const [activeCardId, setActiveCardId] = useState(null);

    // MediaRecorder 3s mirror state
    const [recState, setRecState] = useState('idle'); // 'idle' | 'recording' | 'playing'
    const [countdown, setCountdown] = useState(3);
    const [recError, setRecError] = useState('');
    const [celebrate, setCelebrate] = useState(false);
    const [lastAudioUrl, setLastAudioUrl] = useState(null);
    const mediaStreamRef = useRef(null);

    // Dong dao state
    const [activeSong, setActiveSong] = useState(null);
    const [activeLineIdx, setActiveLineIdx] = useState(-1);
    const songTimerRef = useRef(null);

    useEffect(() => {
      return () => {
        if (songTimerRef.current) clearInterval(songTimerRef.current);
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        }
      };
    }, []);

    const handleTapVocab = (item) => {
      setActiveCardId(item.id);
      KidOS.playSoundEffect('pop');
      KidOS.speak(item.word, 'vi-VN', 0.88);
      onRecordPractice({ channel: 'Cơ miệng', word: item.word, correct: 1 });
    };

    const startMirrorRecord = async () => {
      setRecError('');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
        setRecError('Trình duyệt này chưa hỗ trợ thu âm trực tiếp.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        const chunks = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setLastAudioUrl(url);
          setRecState('playing');
          const audio = new Audio(url);
          audio.onended = () => {
            setRecState('idle');
            KidOS.playSoundEffect('applause');
            setCelebrate(true);
            setTimeout(() => setCelebrate(false), 1800);
            onRecordPractice({ channel: 'Cơ miệng', word: 'Gương thu âm 3s', correct: 1 });
          };
          audio.play().catch(() => setRecState('idle'));
        };

        setRecState('recording');
        setCountdown(3);
        recorder.start();

        let sec = 3;
        const timer = setInterval(() => {
          sec -= 1;
          setCountdown(sec);
          if (sec <= 0) {
            clearInterval(timer);
            if (recorder.state === 'recording') recorder.stop();
          }
        }, 1000);
      } catch (err) {
        setRecError('Bé chưa bật quyền Micro rồi. Hãy cho phép Micro nhé!');
        setRecState('idle');
      }
    };

    const playDongDao = (song) => {
      if (songTimerRef.current) clearInterval(songTimerRef.current);
      setActiveSong(song);
      setActiveLineIdx(0);
      KidOS.speak(song.lines.join('. '), 'vi-VN', 0.85);
      onRecordPractice({ channel: 'Audio', word: song.title, correct: 1 });

      let idx = 0;
      songTimerRef.current = setInterval(() => {
        idx += 1;
        if (idx >= song.lines.length) {
          clearInterval(songTimerRef.current);
          setActiveLineIdx(-1);
        } else {
          setActiveLineIdx(idx);
        }
      }, 1600);
    };

    return (
      <div className="space-y-4">
        <ConfettiBurst active={celebrate} />

        {/* Sub-navigation big pills */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'vocab', label: '🗣️ Tập Nói', cls: 'bg-emerald-500 text-white' },
            { id: 'mirror', label: '🎤 Thu Âm 3s', cls: 'bg-amber-500 text-white' },
            { id: 'dongdao', label: '🎶 Đồng Dao', cls: 'bg-sky-500 text-white' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[54px] rounded-2xl font-extrabold text-sm sm:text-base shadow-sm border-2 transition-all active:scale-95 ${
                subTab === t.id ? `${t.cls} border-transparent shadow-md` : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {subTab === 'vocab' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {KidOS.VIET_VOCAB.map((item) => {
              const active = activeCardId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTapVocab(item)}
                  className={`min-h-[130px] p-4 rounded-3xl border-4 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 shadow-sm ${
                    item.color
                  } ${active ? 'ring-4 ring-emerald-400 scale-[1.02]' : ''}`}
                >
                  <span className="text-5xl">{item.emoji}</span>
                  <span className="text-lg font-extrabold text-slate-800">{item.word}</span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/80 text-slate-600">
                    {item.focus}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {subTab === 'mirror' && (
          <div className="bg-white rounded-3xl border-4 border-amber-200 p-6 text-center space-y-5 shadow-sm">
            <div className="text-6xl">{recState === 'recording' ? '👂' : recState === 'playing' ? '🎉' : '🎙️'}</div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-800">Gương Thu Âm 3 Giây</h3>
              <p className="text-sm text-slate-500 mt-1">Bé bấm nút Micro to, nói to rõ rồi nghe lại giọng mình nhé!</p>
            </div>

            <button
              type="button"
              disabled={recState !== 'idle'}
              onClick={startMirrorRecord}
              className={`w-36 h-36 mx-auto rounded-full flex flex-col items-center justify-center text-white font-extrabold shadow-xl transition-all active:scale-95 ${
                recState === 'recording'
                  ? 'bg-rose-500 animate-pulse'
                  : recState === 'playing'
                  ? 'bg-emerald-500'
                  : 'bg-amber-500 hover:bg-amber-600'
              }`}
            >
              <span className="text-4xl">{recState === 'recording' ? countdown : recState === 'playing' ? '🔊' : '🎤'}</span>
              <span className="text-sm mt-1">
                {recState === 'recording' ? 'Đang thu...' : recState === 'playing' ? 'Nghe lại!' : 'BẤM NÓI'}
              </span>
            </button>

            {lastAudioUrl && recState === 'idle' && (
              <button
                type="button"
                onClick={() => new Audio(lastAudioUrl).play()}
                className="px-5 py-3 rounded-2xl bg-sky-100 text-sky-800 font-bold text-sm"
              >
                🔊 Nghe lại lần nữa
              </button>
            )}

            {recError && <p className="text-sm font-semibold text-rose-600">{recError}</p>}
          </div>
        )}

        {subTab === 'dongdao' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {KidOS.DONG_DAO.map((song) => (
                <button
                  key={song.id}
                  type="button"
                  onClick={() => playDongDao(song)}
                  className={`p-4 rounded-3xl border-4 bg-gradient-to-br ${song.color} flex flex-col items-center gap-2 active:scale-95 transition-all shadow-sm`}
                >
                  <span className="text-5xl">{song.emoji}</span>
                  <span className="text-base font-extrabold text-slate-800">{song.title}</span>
                </button>
              ))}
            </div>

            {activeSong && (
              <div className="bg-white rounded-3xl border-4 border-sky-200 p-5 text-center space-y-2 shadow-sm">
                <h4 className="text-lg font-extrabold text-sky-700">{activeSong.title}</h4>
                <div className="space-y-1.5">
                  {activeSong.lines.map((line, i) => (
                    <p
                      key={i}
                      className={`text-base font-bold py-1 px-3 rounded-xl transition-all ${
                        i === activeLineIdx ? 'bg-amber-200 text-amber-900 scale-105' : 'text-slate-600'
                      }`}
                    >
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. GÓC TIẾNG ANH CHUẨN (30 từ lõi + nhấn mạnh âm cuối + Nghe & Tìm)
  // =========================================================================
  function EnglishCorner({ onRecordPractice }) {
    const [mode, setMode] = useState('cards'); // 'cards' | 'listen'
    const [tagFilter, setTagFilter] = useState('All');
    const [flashWordId, setFlashWordId] = useState(null);

    // Listening game state
    const [targetWord, setTargetWord] = useState(null);
    const [choices, setChoices] = useState([]);
    const [wonWordId, setWonWordId] = useState(null);
    const [celebrate, setCelebrate] = useState(false);

    const startListeningRound = () => {
      const pool = [...KidOS.ENGLISH_30].sort(() => Math.random() - 0.5);
      const picked = pool.slice(0, 4);
      const target = picked[Math.floor(Math.random() * picked.length)];
      setChoices(picked);
      setTargetWord(target);
      setWonWordId(null);
      KidOS.speak(`Where is the ${target.word}?`, 'en-US', 0.88);
    };

    useEffect(() => {
      if (mode === 'listen' && !targetWord) {
        startListeningRound();
      }
    }, [mode]);

    const handleTapWord = (item) => {
      setFlashWordId(item.id);
      KidOS.playSoundEffect(item.sound || 'pop');
      KidOS.speak(item.word, 'en-US', 0.85);
      onRecordPractice({ channel: 'Audio', word: item.word, correct: 1 });
      setTimeout(() => setFlashWordId(null), 1100);
    };

    const handlePickChoice = (item) => {
      if (!targetWord || wonWordId) return;
      if (item.id === targetWord.id) {
        setWonWordId(item.id);
        setCelebrate(true);
        KidOS.playSoundEffect(item.sound === 'horn' ? 'horn' : 'applause');
        KidOS.speak(`Yes! ${item.word}!`, 'en-US', 0.9);
        onRecordPractice({ channel: 'Laptop', word: item.word, correct: 1 });
        setTimeout(() => {
          setCelebrate(false);
          startListeningRound();
        }, 1700);
      } else {
        KidOS.playSoundEffect('wrong');
        KidOS.speak(`Try again! Where is the ${targetWord.word}?`, 'en-US', 0.88);
      }
    };

    const filteredWords = tagFilter === 'All' ? KidOS.ENGLISH_30 : KidOS.ENGLISH_30.filter((w) => w.tag === tagFilter);

    const renderWordWithEndingHighlight = (word, ending, isFlashing) => {
      const idx = word.toLowerCase().lastIndexOf(ending.toLowerCase());
      if (idx === -1) return word;
      const before = word.slice(0, idx);
      const targetChar = word.slice(idx, idx + 1);
      const after = word.slice(idx + 1);
      return (
        <>
          {before}
          <span
            className={`inline-block px-1 rounded-lg transition-all ${
              isFlashing ? 'bg-amber-400 text-white scale-125 animate-pulse shadow' : 'text-rose-600 underline decoration-2'
            }`}
          >
            {targetChar}
          </span>
          {after}
        </>
      );
    };

    return (
      <div className="space-y-4">
        <ConfettiBurst active={celebrate} />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setMode('cards')}
            className={`min-h-[54px] rounded-2xl font-extrabold text-base border-2 transition-all ${
              mode === 'cards' ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            🔤 30 Từ Lõi (Âm cuối)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('listen');
              startListeningRound();
            }}
            className={`min-h-[54px] rounded-2xl font-extrabold text-base border-2 transition-all ${
              mode === 'listen' ? 'bg-rose-500 text-white border-rose-500 shadow-md' : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            🎯 Game Nghe & Tìm
          </button>
        </div>

        {mode === 'cards' ? (
          <>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'All', label: 'Tất cả (30)' },
                { id: 'XeCo', label: '🚚 Xe cộ (10)' },
                { id: 'DongVat', label: '🐶 Động vật (10)' },
                { id: 'HanhDong', label: '🦘 Hành động (10)' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTagFilter(f.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 ${
                    tagFilter === f.id ? 'bg-indigo-100 text-indigo-800 border-indigo-400' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredWords.map((item) => {
                const flashing = flashWordId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTapWord(item)}
                    className={`min-h-[128px] p-3.5 rounded-3xl border-4 bg-white flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 shadow-sm ${
                      flashing ? 'border-amber-400 bg-amber-50 scale-[1.03]' : 'border-indigo-100 hover:border-indigo-300'
                    }`}
                  >
                    <span className="text-5xl">{item.emoji}</span>
                    <span className="text-xl font-extrabold text-slate-800">
                      {renderWordWithEndingHighlight(item.word, item.ending, flashing)}
                    </span>
                    <span className="text-[11px] font-bold text-indigo-600">{item.ipa}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="bg-white rounded-3xl border-4 border-rose-200 p-5 space-y-5 text-center shadow-sm">
            {targetWord && (
              <>
                <button
                  type="button"
                  onClick={() => KidOS.speak(`Where is the ${targetWord.word}?`, 'en-US', 0.88)}
                  className="mx-auto px-6 py-4 rounded-2xl bg-rose-500 text-white font-extrabold text-lg shadow-md flex items-center gap-2 active:scale-95"
                >
                  🔊 Nghe lại: "Where is the {targetWord.word}?"
                </button>

                <div className="grid grid-cols-2 gap-3.5">
                  {choices.map((c) => {
                    const isWon = wonWordId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handlePickChoice(c)}
                        className={`min-h-[140px] rounded-3xl border-4 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 ${
                          isWon
                            ? 'bg-emerald-100 border-emerald-500 animate-bounce shadow-lg'
                            : 'bg-sky-50 border-sky-200 hover:border-sky-400'
                        }`}
                      >
                        <span className={`text-6xl ${isWon ? 'translate-x-2 transition-transform' : ''}`}>{c.emoji}</span>
                        <span className="text-lg font-extrabold text-slate-800">{c.word}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. GAME 1: GHÉP ĐÔI ÂM THANH | GAME 2: PHÂN LOẠI | GAME 3: BẢNG VẼ
  // =========================================================================
  function MiniGamesHub({ onRecordPractice }) {
    const [game, setGame] = useState('sound'); // 'sound' | 'sort' | 'draw'
    const [celebrate, setCelebrate] = useState(false);

    // Game 1: Sound Match
    const SOUND_ITEMS = KidOS.ENGLISH_30.filter((w) => ['horn', 'train', 'cat', 'dog', 'duck', 'bird', 'frog', 'bell'].includes(w.sound));
    const [soundTarget, setSoundTarget] = useState(null);
    const [soundChoices, setSoundChoices] = useState([]);

    const newSoundRound = () => {
      const shuffled = [...SOUND_ITEMS].sort(() => Math.random() - 0.5).slice(0, 4);
      const target = shuffled[Math.floor(Math.random() * shuffled.length)];
      setSoundChoices(shuffled);
      setSoundTarget(target);
      setTimeout(() => KidOS.playSoundEffect(target.sound), 200);
    };

    useEffect(() => {
      if (game === 'sound' && !soundTarget) newSoundRound();
    }, [game]);

    const pickSoundChoice = (c) => {
      if (!soundTarget) return;
      if (c.id === soundTarget.id) {
        KidOS.playSoundEffect('applause');
        KidOS.speak(`Đúng rồi! ${c.vi}`, 'vi-VN');
        setCelebrate(true);
        onRecordPractice({ channel: 'Audio', word: c.vi, correct: 1 });
        setTimeout(() => {
          setCelebrate(false);
          newSoundRound();
        }, 1400);
      } else {
        KidOS.playSoundEffect('wrong');
      }
    };

    // Game 2: Quick Sort
    const [sortSetIdx, setSortSetIdx] = useState(0);
    const [sortItemIdx, setSortItemIdx] = useState(0);
    const currentSet = KidOS.SORT_SETS[sortSetIdx];
    const currentSortItem = currentSet.items[sortItemIdx % currentSet.items.length];

    const handleSortPick = (groupId) => {
      if (currentSortItem.group === groupId) {
        KidOS.playSoundEffect('applause');
        KidOS.speak('Giỏi quá!', 'vi-VN');
        setCelebrate(true);
        onRecordPractice({ channel: 'Laptop', word: currentSortItem.name, correct: 1 });
        setTimeout(() => {
          setCelebrate(false);
          if (sortItemIdx + 1 >= currentSet.items.length) {
            setSortSetIdx((i) => (i + 1) % KidOS.SORT_SETS.length);
            setSortItemIdx(0);
          } else {
            setSortItemIdx((i) => i + 1);
          }
        }, 900);
      } else {
        KidOS.playSoundEffect('wrong');
        KidOS.speak('Thử bên kia xem sao nhé!', 'vi-VN');
      }
    };

    // Game 3: Talking Canvas
    const canvasRef = useRef(null);
    const isDrawingRef = useRef(false);
    const [drawColor, setDrawColor] = useState(KidOS.DRAW_COLORS[0]);
    const [drawLang, setDrawLang] = useState('vi'); // 'vi' | 'en'

    const getCanvasPos = (e) => {
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * canvas.width,
        y: ((clientY - rect.top) / rect.height) * canvas.height,
      };
    };

    const startDraw = (e) => {
      isDrawingRef.current = true;
      const ctx = canvasRef.current.getContext('2d');
      const pos = getCanvasPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    };

    const moveDraw = (e) => {
      if (!isDrawingRef.current) return;
      const ctx = canvasRef.current.getContext('2d');
      const pos = getCanvasPos(e);
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = drawColor.hex;
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    };

    const endDraw = () => {
      isDrawingRef.current = false;
    };

    const clearCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
      KidOS.playSoundEffect('whoosh');
    };

    const pickDrawColor = (c) => {
      setDrawColor(c);
      KidOS.playSoundEffect('pop');
      KidOS.speak(drawLang === 'vi' ? c.vi : c.en, drawLang === 'vi' ? 'vi-VN' : 'en-US');
      onRecordPractice({ channel: 'Laptop', word: c.vi, correct: 1 });
    };

    return (
      <div className="space-y-4">
        <ConfettiBurst active={celebrate} />

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'sound', label: '🔊 Đoán Tiếng' },
            { id: 'sort', label: '📦 Phân Loại' },
            { id: 'draw', label: '🎨 Bảng Vẽ' },
          ].map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGame(g.id)}
              className={`min-h-[52px] rounded-2xl font-extrabold text-sm sm:text-base border-2 transition-all ${
                game === g.id ? 'bg-purple-600 text-white border-purple-600 shadow-md' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {game === 'sound' && soundTarget && (
          <div className="bg-white rounded-3xl border-4 border-purple-200 p-5 text-center space-y-5 shadow-sm">
            <button
              type="button"
              onClick={() => KidOS.playSoundEffect(soundTarget.sound)}
              className="mx-auto px-7 py-4 rounded-2xl bg-purple-600 text-white font-extrabold text-lg shadow-md active:scale-95"
            >
              🔊 Bấm nghe lại tiếng kêu / còi
            </button>
            <div className="grid grid-cols-2 gap-3.5">
              {soundChoices.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pickSoundChoice(c)}
                  className="min-h-[135px] rounded-3xl border-4 border-purple-100 bg-purple-50/40 hover:border-purple-300 flex flex-col items-center justify-center gap-2 active:scale-95"
                >
                  <span className="text-6xl">{c.emoji}</span>
                  <span className="text-base font-extrabold text-slate-800">{c.vi}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {game === 'sort' && (
          <div className="bg-white rounded-3xl border-4 border-emerald-200 p-5 text-center space-y-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-emerald-700">{currentSet.title}</span>
              <button
                type="button"
                onClick={() => {
                  setSortSetIdx((i) => (i + 1) % KidOS.SORT_SETS.length);
                  setSortItemIdx(0);
                }}
                className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700"
              >
                Đổi chủ đề
              </button>
            </div>

            <div className="py-4">
              <div className="inline-flex flex-col items-center p-6 rounded-3xl bg-amber-50 border-4 border-amber-300 shadow">
                <span className="text-7xl">{currentSortItem.emoji}</span>
                <span className="text-lg font-extrabold text-slate-800 mt-2">{currentSortItem.name}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {[currentSet.leftGroup, currentSet.rightGroup].map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => handleSortPick(grp.id)}
                  className={`min-h-[100px] p-4 rounded-3xl border-4 flex flex-col items-center justify-center gap-1.5 active:scale-95 ${grp.color}`}
                >
                  <span className="text-4xl">{grp.emoji}</span>
                  <span className="text-base font-extrabold">{grp.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {game === 'draw' && (
          <div className="bg-white rounded-3xl border-4 border-pink-200 p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setDrawLang((l) => (l === 'vi' ? 'en' : 'vi'))}
                className="px-4 py-2 rounded-xl bg-sky-100 text-sky-800 font-extrabold text-xs"
              >
                {drawLang === 'vi' ? '🇻🇳 Đọc Tiếng Việt' : '🇺🇸 Speak English'}
              </button>
              <button
                type="button"
                onClick={clearCanvas}
                className="px-4 py-2 rounded-xl bg-rose-100 text-rose-700 font-extrabold text-xs"
              >
                🗑️ Xóa bảng
              </button>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {KidOS.DRAW_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => pickDrawColor(c)}
                  aria-label={c.vi}
                  className={`w-11 h-11 rounded-full border-4 transition-transform active:scale-90 ${
                    drawColor.hex === c.hex ? 'border-slate-900 scale-110 shadow-md' : 'border-white shadow'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <canvas
              ref={canvasRef}
              width={600}
              height={360}
              onMouseDown={startDraw}
              onMouseMove={moveDraw}
              onMouseUp={endDraw}
              onMouseLeave={endDraw}
              onTouchStart={startDraw}
              onTouchMove={moveDraw}
              onTouchEnd={endDraw}
              className="w-full h-64 sm:h-80 bg-stone-50 rounded-2xl border-2 border-stone-200 touch-none cursor-crosshair"
            />
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // KID MODE SHELL (PLAY & LEARN + TV-CAM + 15-MIN VETO)
  // =========================================================================
  KidOS.KidMode = function ({ remainingSeconds, isLockedByTimeVeto, onOpenParentLock, onRecordPractice, onRecordDistanceVeto }) {
    const [kidDisplayMode, setKidDisplayMode] = useState('play'); // 'play' | 'tvcam'
    const [playSection, setPlaySection] = useState('viet'); // 'viet' | 'english' | 'games'

    const formatTimer = (sec) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    // Veto Thời lượng (15 phút): Màn hình dịu mắt, chỉ mở khóa bằng PIN Ba Mẹ
    if (isLockedByTimeVeto) {
      return (
        <div className="min-h-screen bg-gradient-to-b from-slate-800 to-indigo-950 text-white flex flex-col items-center justify-center p-6 text-center space-y-6">
          <div className="text-8xl animate-pulse">🚚💤</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-amber-200">
            Xe tải đi ngủ rồi, hẹn bé ngày mai nhé!
          </h1>
          <p className="text-sm text-indigo-200 max-w-md">
            Đã hết 15 phút chơi an toàn. Bé hãy nghỉ mắt, uống nước hoặc đọc sách giấy cùng Ba Mẹ nhé!
          </p>
          <button
            type="button"
            onClick={onOpenParentLock}
            className="mt-4 px-6 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-sm font-bold text-white"
          >
            🔒 Mở khóa Ba Mẹ (PIN)
          </button>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 via-sky-50 to-emerald-50 pb-10">
        {/* Kid Top Bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b-2 border-amber-200 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setKidDisplayMode('play')}
              className={`min-h-[42px] px-3.5 rounded-2xl font-extrabold text-xs sm:text-sm transition-all ${
                kidDisplayMode === 'play' ? 'bg-amber-400 text-amber-950 shadow' : 'bg-stone-100 text-slate-600'
              }`}
            >
              🎮 Play & Learn
            </button>
            <button
              type="button"
              onClick={() => setKidDisplayMode('tvcam')}
              className={`min-h-[42px] px-3.5 rounded-2xl font-extrabold text-xs sm:text-sm transition-all ${
                kidDisplayMode === 'tvcam' ? 'bg-sky-500 text-white shadow' : 'bg-stone-100 text-slate-600'
              }`}
            >
              📺 TV-Cam 16:9
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-bold px-2.5 py-1.5 rounded-xl border ${
                remainingSeconds <= 120 ? 'bg-rose-100 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
              title="Thời gian an toàn còn lại (Veto 15p)"
            >
              ⏱️ {formatTimer(remainingSeconds)}
            </span>
            <button
              type="button"
              onClick={onOpenParentLock}
              className="min-h-[42px] px-3 rounded-2xl bg-slate-800 text-white text-xs font-bold shadow-sm hover:bg-slate-900"
            >
              🔒 Ba Mẹ
            </button>
          </div>
        </header>

        <main className={`${kidDisplayMode === 'tvcam' ? 'max-w-6xl' : 'max-w-3xl'} mx-auto px-3 sm:px-5 pt-4`}>
          {kidDisplayMode === 'play' ? (
            <div className="space-y-4">
              {/* 3 Big Kid Mode Section Cards */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'viet', emoji: '🇻🇳', title: 'Tiếng Việt', bg: 'from-rose-400 to-orange-400' },
                  { id: 'english', emoji: '🇺🇸', title: 'Tiếng Anh', bg: 'from-indigo-500 to-sky-500' },
                  { id: 'games', emoji: '🧩', title: 'Trò Chơi', bg: 'from-emerald-500 to-teal-500' },
                ].map((sec) => {
                  const active = playSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        KidOS.playSoundEffect('pop');
                        setPlaySection(sec.id);
                      }}
                      className={`min-h-[82px] p-3 rounded-3xl flex flex-col items-center justify-center gap-1 font-extrabold transition-all active:scale-95 ${
                        active
                          ? `bg-gradient-to-br ${sec.bg} text-white shadow-lg scale-[1.03]`
                          : 'bg-white text-slate-700 border-2 border-stone-200'
                      }`}
                    >
                      <span className="text-3xl">{sec.emoji}</span>
                      <span className="text-xs sm:text-sm">{sec.title}</span>
                    </button>
                  );
                })}
              </div>

              {playSection === 'viet' && <VietCorner onRecordPractice={onRecordPractice} />}
              {playSection === 'english' && <EnglishCorner onRecordPractice={onRecordPractice} />}
              {playSection === 'games' && <MiniGamesHub onRecordPractice={onRecordPractice} />}
            </div>
          ) : (
            <KidOS.TVCamMode
              onRecordPractice={onRecordPractice}
              onRecordDistanceVeto={onRecordDistanceVeto}
            />
          )}
        </main>
      </div>
    );
  };
})();
