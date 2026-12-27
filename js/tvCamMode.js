window.KidOS = window.KidOS || {};

(function () {
  const { useState, useEffect, useRef } = React;

  const MEDIAPIPE_BUNDLE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
  const MEDIAPIPE_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';

  const MODEL_URLS = {
    face: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    hand: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    pose: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  };

  const TPR_COMMANDS = [
    { id: 'jump', label: 'Jump!', vi: 'Nhảy lên nào!', emoji: '🦘' },
    { id: 'clap', label: 'Clap!', vi: 'Vỗ tay nào!', emoji: '👏' },
    { id: 'stop', label: 'Stop!', vi: 'Đứng yên nào!', emoji: '🛑' },
  ];

  const BUBBLE_POOL = [
    { word: 'Truck', emoji: '🚚', color: '#FCA5A5' },
    { word: 'Bus', emoji: '🚌', color: '#FDE047' },
    { word: 'Dog', emoji: '🐶', color: '#93C5FD' },
    { word: 'Cat', emoji: '🐱', color: '#F9A8D4' },
    { word: 'Duck', emoji: '🦆', color: '#86EFAC' },
  ];

  KidOS.TVCamMode = function ({ onRecordPractice, onRecordDistanceVeto }) {
    const [activeGame, setActiveGame] = useState('face'); // 'face' | 'pose' | 'hand'
    const [camStatus, setCamStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
    const [statusMsg, setStatusMsg] = useState('Đang khởi tạo Camera & MediaPipe cục bộ...');
    const [tooCloseVeto, setTooCloseVeto] = useState(false);

    // Game 1 (Face) states
    const [faceAction, setFaceAction] = useState('idle'); // 'idle' | 'roar' | 'bubble' | 'pop'
    const [bubblesCount, setBubblesCount] = useState(0);

    // Game 2 (Pose + Mic) states
    const [tprIdx, setTprIdx] = useState(0);
    const [tprPraise, setTprPraise] = useState(false);
    const [truckZooming, setTruckZooming] = useState(false);
    const [micActive, setMicActive] = useState(false);

    // Game 3 (Hand) states
    const [handTarget, setHandTarget] = useState(BUBBLE_POOL[0]);
    const [handScore, setHandScore] = useState(0);

    const videoRef = useRef(null);
    const overlayCanvasRef = useRef(null);
    const landmarkerRef = useRef(null);
    const visionModuleRef = useRef(null);
    const streamRef = useRef(null);
    const rafRef = useRef(null);
    const lastInferTimeRef = useRef(0);
    const lastActionTimeRef = useRef(0);
    const vetoCooldownRef = useRef(false);

    // Pose baseline & bubbles refs for RAF loop
    const poseBaselineYRef = useRef(null);
    const bubblesRef = useRef([]);
    const handTargetRef = useRef(handTarget);
    const tprIdxRef = useRef(tprIdx);
    const activeGameRef = useRef(activeGame);

    useEffect(() => {
      handTargetRef.current = handTarget;
    }, [handTarget]);

    useEffect(() => {
      tprIdxRef.current = tprIdx;
    }, [tprIdx]);

    useEffect(() => {
      activeGameRef.current = activeGame;
    }, [activeGame]);

    // Stop camera & RAF on unmount
    useEffect(() => {
      let cancelled = false;

      async function initCamera() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCamStatus('error');
          setStatusMsg('Trình duyệt không hỗ trợ Camera (cần HTTPS hoặc localhost).');
          return;
        }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 360 } },
            audio: false,
          });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play();
          }
          await loadLandmarker(activeGameRef.current);
        } catch (err) {
          if (!cancelled) {
            setCamStatus('error');
            setStatusMsg('Chưa có quyền truy cập Camera. Ba Mẹ hãy cho phép Camera trên trình duyệt nhé.');
          }
        }
      }

      initCamera();

      return () => {
        cancelled = true;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }
        if (landmarkerRef.current && typeof landmarkerRef.current.close === 'function') {
          landmarkerRef.current.close();
        }
      };
    }, []);

    // Switch MediaPipe Landmarker when game changes
    useEffect(() => {
      if (streamRef.current) {
        loadLandmarker(activeGame);
      }
      if (activeGame === 'hand') {
        initBubbles();
        KidOS.speak(`Touch the ${handTargetRef.current.word}!`, 'en-US', 0.88);
      } else if (activeGame === 'pose') {
        const cmd = TPR_COMMANDS[tprIdxRef.current];
        KidOS.speak(cmd.label, 'en-US', 0.88);
      }
    }, [activeGame]);

    async function loadLandmarker(mode) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setCamStatus('loading');
      setStatusMsg(`Đang tải AI cục bộ (${mode.toUpperCase()})...`);

      try {
        if (!visionModuleRef.current) {
          visionModuleRef.current = await import(MEDIAPIPE_BUNDLE_URL);
        }
        const { FilesetResolver, FaceLandmarker, HandLandmarker, PoseLandmarker } = visionModuleRef.current;
        const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);

        if (landmarkerRef.current && typeof landmarkerRef.current.close === 'function') {
          landmarkerRef.current.close();
          landmarkerRef.current = null;
        }

        if (mode === 'face') {
          landmarkerRef.current = await FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL_URLS.face, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numFaces: 1,
            outputFaceBlendshapes: true,
          });
        } else if (mode === 'hand') {
          landmarkerRef.current = await HandLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL_URLS.hand, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numHands: 2,
          });
        } else {
          landmarkerRef.current = await PoseLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL_URLS.pose, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numPoses: 1,
          });
        }

        setCamStatus('ready');
        setStatusMsg('Sẵn sàng!');
        startDetectionLoop();
      } catch (err) {
        console.error('MediaPipe init error:', err);
        setCamStatus('error');
        setStatusMsg('Không thể tải mô hình MediaPipe (cần kết nối mạng lần đầu để tải WASM).');
      }
    }

    function initBubbles() {
      bubblesRef.current = BUBBLE_POOL.map((b, idx) => ({
        ...b,
        x: 0.14 + idx * 0.18,
        y: -0.15 - idx * 0.22,
        speed: 0.0045 + (idx % 2) * 0.0015,
        r: 42,
      }));
    }

    function triggerDistanceVeto(isTooClose) {
      if (isTooClose) {
        setTooCloseVeto(true);
        if (!vetoCooldownRef.current) {
          vetoCooldownRef.current = true;
          KidOS.speak('Lùi lại vạch vàng mới chơi tiếp được nhé!', 'vi-VN', 0.9);
          onRecordDistanceVeto();
          setTimeout(() => {
            vetoCooldownRef.current = false;
          }, 5000);
        }
      } else {
        setTooCloseVeto(false);
      }
    }

    function startDetectionLoop() {
      const loop = (now) => {
        rafRef.current = requestAnimationFrame(loop);
        const video = videoRef.current;
        const canvas = overlayCanvasRef.current;
        const detector = landmarkerRef.current;
        if (!video || !canvas || !detector || video.readyState < 2) return;

        // Throttle inference to ~16 FPS for mobile battery & smoothness
        if (now - lastInferTimeRef.current < 62) return;
        lastInferTimeRef.current = now;

        const ctx = canvas.getContext('2d');
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 360;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const mode = activeGameRef.current;
        const results = detector.detectForVideo(video, now);

        if (mode === 'face') {
          processFaceResults(results, now);
        } else if (mode === 'pose') {
          processPoseResults(results, now);
        } else if (mode === 'hand') {
          processHandResults(results, ctx, canvas, now);
        }
      };

      rafRef.current = requestAnimationFrame(loop);
    }

    function processFaceResults(results, now) {
      const landmarks = results?.faceLandmarks?.[0];
      if (!landmarks) {
        setTooCloseVeto(false);
        return;
      }

      // Distance Veto: Face bounding box width > 40% of frame width
      let minX = 1, maxX = 0;
      for (let i = 0; i < landmarks.length; i += 4) {
        if (landmarks[i].x < minX) minX = landmarks[i].x;
        if (landmarks[i].x > maxX) maxX = landmarks[i].x;
      }
      const faceWidthRatio = maxX - minX;
      if (faceWidthRatio > 0.40) {
        triggerDistanceVeto(true);
        return;
      }
      if (faceWidthRatio < 0.36) setTooCloseVeto(false);

      const shapes = results?.faceBlendshapes?.[0]?.categories || [];
      const getScore = (name) => shapes.find((c) => c.categoryName === name)?.score || 0;
      const jawOpen = getScore('jawOpen');
      const mouthPucker = getScore('mouthPucker');
      const cheekPuff = getScore('cheekPuff');

      if (now - lastActionTimeRef.current < 1200) return;

      if (jawOpen > 0.42) {
        lastActionTimeRef.current = now;
        setFaceAction('roar');
        KidOS.playSoundEffect('roar');
        onRecordPractice({ channel: 'TV-Cam', word: 'Há miệng (Sư tử)', correct: 1 });
        setTimeout(() => setFaceAction('idle'), 1100);
      } else if (mouthPucker > 0.45) {
        lastActionTimeRef.current = now;
        setFaceAction('bubble');
        setBubblesCount((c) => c + 1);
        KidOS.playSoundEffect('pop');
        onRecordPractice({ channel: 'TV-Cam', word: 'Chu môi (Thổi bóng)', correct: 1 });
        setTimeout(() => setFaceAction('idle'), 1100);
      } else if (cheekPuff > 0.38) {
        lastActionTimeRef.current = now;
        setFaceAction('pop');
        KidOS.playSoundEffect('boing');
        onRecordPractice({ channel: 'TV-Cam', word: 'Phồng má (Nổ bóng)', correct: 1 });
        setTimeout(() => setFaceAction('idle'), 1100);
      }
    }

    function processPoseResults(results, now) {
      const lm = results?.landmarks?.[0];
      if (!lm) return;

      // Distance check via ear-to-ear span (landmarks 7 & 8) * 1.35 approximation
      if (lm[7] && lm[8]) {
        const headSpan = Math.abs(lm[7].x - lm[8].x) * 1.35;
        if (headSpan > 0.40) {
          triggerDistanceVeto(true);
          return;
        }
        if (headSpan < 0.36) setTooCloseVeto(false);
      }

      if (now - lastActionTimeRef.current < 1800) return;

      const cmd = TPR_COMMANDS[tprIdxRef.current];
      const leftShoulder = lm[11];
      const rightShoulder = lm[12];
      const leftWrist = lm[15];
      const rightWrist = lm[16];
      const avgShoulderY = (leftShoulder.y + rightShoulder.y) / 2;

      if (poseBaselineYRef.current === null) {
        poseBaselineYRef.current = avgShoulderY;
      } else {
        poseBaselineYRef.current = poseBaselineYRef.current * 0.94 + avgShoulderY * 0.06;
      }

      let matched = false;
      if (cmd.id === 'jump' && poseBaselineYRef.current - avgShoulderY > 0.045) {
        matched = true;
      } else if (cmd.id === 'clap' && leftWrist && rightWrist) {
        const dist = Math.hypot(leftWrist.x - rightWrist.x, leftWrist.y - rightWrist.y);
        if (dist < 0.14) matched = true;
      } else if (cmd.id === 'stop' && leftWrist && rightWrist) {
        // Hands up/out stop pose
        if (leftWrist.y < leftShoulder.y && rightWrist.y < rightShoulder.y) matched = true;
      }

      if (matched) {
        lastActionTimeRef.current = now;
        setTprPraise(true);
        KidOS.playSoundEffect('applause');
        KidOS.speak('Great job!', 'en-US', 0.92);
        onRecordPractice({ channel: 'TV-Cam', word: cmd.label, correct: 1 });
        setTimeout(() => {
          setTprPraise(false);
          const next = (tprIdxRef.current + 1) % TPR_COMMANDS.length;
          setTprIdx(next);
          KidOS.speak(TPR_COMMANDS[next].label, 'en-US', 0.88);
        }, 1600);
      }
    }

    function processHandResults(results, ctx, canvas, now) {
      // Draw falling bubbles
      const target = handTargetRef.current;
      const fingers = [];
      (results?.landmarks || []).forEach((hand) => {
        if (hand[8]) {
          // Mirror X to match mirrored video
          fingers.push({ x: (1 - hand[8].x) * canvas.width, y: hand[8].y * canvas.height });
        }
      });

      // Draw finger wand cursor
      fingers.forEach((f) => {
        ctx.beginPath();
        ctx.arc(f.x, f.y, 16, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      });

      bubblesRef.current.forEach((b) => {
        b.y += b.speed;
        if (b.y > 1.1) {
          b.y = -0.12;
          b.x = 0.12 + Math.random() * 0.76;
        }
        const bx = b.x * canvas.width;
        const by = b.y * canvas.height;

        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.globalAlpha = 0.88;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.lineWidth = b.word === target.word ? 5 : 2;
        ctx.strokeStyle = b.word === target.word ? '#16A34A' : '#FFFFFF';
        ctx.stroke();

        ctx.font = '34px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.emoji, bx, by);

        // Collision check with index finger
        for (const f of fingers) {
          if (Math.hypot(f.x - bx, f.y - by) < b.r + 18) {
            b.y = -0.18;
            if (b.word === target.word && now - lastActionTimeRef.current > 900) {
              lastActionTimeRef.current = now;
              KidOS.playSoundEffect('pop');
              KidOS.speak(b.word, 'en-US', 0.9);
              setHandScore((s) => s + 1);
              onRecordPractice({ channel: 'TV-Cam', word: b.word, correct: 1 });
              const next = BUBBLE_POOL[Math.floor(Math.random() * BUBBLE_POOL.length)];
              setHandTarget(next);
              setTimeout(() => KidOS.speak(`Touch the ${next.word}!`, 'en-US', 0.88), 900);
            }
          }
        }
      });
    }

    // Mic burst for Game 2 ("nói to từ tiếng Anh -> Xe tải chạy vù")
    const triggerMicTruck = async () => {
      if (micActive) return;
      try {
        setMicActive(true);
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const Ctx = window.AudioContext || window.webkitAudioContext;
        const ctx = new Ctx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        let checks = 0;
        const timer = setInterval(() => {
          checks += 1;
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((a, b) => a + b, 0) / data.length;
          if (avg > 28 || checks > 35) {
            clearInterval(timer);
            stream.getTracks().forEach((t) => t.stop());
            ctx.close().catch(() => {});
            setMicActive(false);
            if (avg > 28) {
              setTruckZooming(true);
              KidOS.playSoundEffect('horn');
              KidOS.speak('Truck! Great!', 'en-US');
              onRecordPractice({ channel: 'TV-Cam', word: 'Truck (Bật âm)', correct: 1 });
              setTimeout(() => setTruckZooming(false), 1600);
            }
          }
        }, 100);
      } catch {
        setMicActive(false);
      }
    };

    return (
      <div className="space-y-3">
        {/* Privacy Veto & Game Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border-2 border-sky-200 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'face', label: '🦁 Gương Cơ Miệng' },
              { id: 'pose', label: '🦘 TPR & Bật Âm' },
              { id: 'hand', label: '🎈 Chạm Bóng' },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGame(g.id)}
                className={`min-h-[44px] px-3.5 rounded-xl font-extrabold text-xs sm:text-sm transition-all ${
                  activeGame === g.id ? 'bg-sky-600 text-white shadow' : 'bg-stone-100 text-slate-700'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            🔒 100% On-Device • Không lưu video
          </span>
        </div>

        {/* 16:9 Stage */}
        <div className="relative bg-slate-900 rounded-3xl overflow-hidden border-4 border-sky-300 shadow-xl aspect-video">
          <div className={`grid ${activeGame === 'hand' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} w-full h-full`}>
            {/* Camera Pane */}
            <div className="relative w-full h-full bg-slate-950 overflow-hidden">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
                style={{ transform: 'scaleX(-1)' }}
              />
              <canvas
                ref={overlayCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
              {camStatus !== 'ready' && (
                <div className="absolute inset-0 bg-slate-900/85 text-white flex flex-col items-center justify-center p-4 text-center">
                  <div className="text-4xl mb-2">{camStatus === 'loading' ? '⏳' : '📷'}</div>
                  <p className="text-sm font-bold">{statusMsg}</p>
                </div>
              )}
            </div>

            {/* Right Animation Stage (for Face & Pose) */}
            {activeGame !== 'hand' && (
              <div className="relative bg-gradient-to-br from-amber-50 to-sky-100 flex flex-col items-center justify-center p-4 text-center overflow-hidden">
                {activeGame === 'face' && (
                  <>
                    <div className={`text-8xl transition-transform duration-300 ${faceAction !== 'idle' ? 'scale-125' : ''}`}>
                      {faceAction === 'roar' ? '🦁' : faceAction === 'bubble' ? '🎈' : faceAction === 'pop' ? '💥' : '🐻'}
                    </div>
                    <h3 className="text-xl font-extrabold text-slate-800 mt-3">
                      {faceAction === 'roar'
                        ? 'SƯ TỬ GẦM! GÀO!!'
                        : faceAction === 'bubble'
                        ? `Thổi bong bóng (${bubblesCount})!`
                        : faceAction === 'pop'
                        ? 'BÙM! Nổ bóng bay!'
                        : 'Há miệng • Chu môi • Phồng má'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">Bé làm động tác trước camera bên trái nhé!</p>
                  </>
                )}

                {activeGame === 'pose' && (
                  <>
                    <div className={`text-7xl transition-all ${tprPraise ? 'scale-125 animate-bounce' : ''}`}>
                      {tprPraise ? '🌟' : TPR_COMMANDS[tprIdx].emoji}
                    </div>
                    <h3 className="text-2xl font-extrabold text-indigo-800 mt-2">
                      {tprPraise ? 'Great job!' : TPR_COMMANDS[tprIdx].label}
                    </h3>
                    <p className="text-sm font-bold text-slate-600">{TPR_COMMANDS[tprIdx].vi}</p>

                    {truckZooming && (
                      <div className="mt-3 text-5xl animate-bounce">🚚💨 VÙ!</div>
                    )}

                    <button
                      type="button"
                      onClick={triggerMicTruck}
                      className={`mt-4 px-5 py-2.5 rounded-2xl font-extrabold text-xs shadow ${
                        micActive ? 'bg-rose-500 text-white animate-pulse' : 'bg-amber-400 text-amber-950'
                      }`}
                    >
                      {micActive ? '🎤 Đang nghe bé nói "Truck"...' : '🎤 Nói to "TRUCK!" cho xe chạy'}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Hand Game HUD */}
            {activeGame === 'hand' && (
              <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between">
                <div className="bg-white/90 px-4 py-2 rounded-2xl shadow font-extrabold text-sm text-slate-800">
                  🎯 Chạm bóng: {handTarget.emoji} {handTarget.word}
                </div>
                <div className="bg-emerald-500 text-white px-4 py-2 rounded-2xl shadow font-extrabold text-sm">
                  ⭐ {handScore}
                </div>
              </div>
            )}
          </div>

          {/* VETO KHOẢNG CÁCH (< 2.5m / khuôn mặt > 40%) */}
          {tooCloseVeto && (
            <div className="absolute inset-0 z-30 bg-amber-400/95 text-amber-950 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <div className="text-7xl animate-bounce">🐻✋</div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Lùi lại vạch vàng mới chơi tiếp được nhé!
              </h2>
              <p className="text-sm font-bold opacity-80">
                Bé đang đứng quá gần màn hình (&lt; 2.5m). Hãy lùi ra xa để bảo vệ mắt!
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };
})();
