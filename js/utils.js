window.KidOS = window.KidOS || {};

// =========================================================================
// DATE & STORAGE UTILITIES
// =========================================================================
KidOS.formatLocalDateISO = function (dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

KidOS.parseLocalDate = function (isoStr) {
  const [y, m, d] = isoStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

KidOS.addDaysISO = function (isoStr, deltaDays) {
  const d = KidOS.parseLocalDate(isoStr);
  d.setDate(d.getDate() + deltaDays);
  return KidOS.formatLocalDateISO(d);
};

KidOS.formatDisplayDate = function (isoStr) {
  if (!isoStr) return '';
  const [y, m, d] = isoStr.split('-');
  return `${d}/${m}/${y}`;
};

KidOS.getChildAgeLabel = function () {
  const dob = KidOS.parseLocalDate(KidOS.CHILD_DOB);
  const now = new Date();
  let months = (now.getFullYear() - dob.getFullYear()) * 12 + (now.getMonth() - dob.getMonth());
  if (now.getDate() < dob.getDate()) months -= 1;
  if (months < 0) return 'Bé trai';
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  return years > 0 ? `${years} tuổi ${remMonths} tháng` : `${remMonths} tháng`;
};

KidOS.loadJSON = function (key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

KidOS.saveJSON = function (key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('LocalStorage save error:', e);
  }
};

// =========================================================================
// WEB SPEECH API & WEB AUDIO SYNTHESIS (100% OFFLINE FRIENDLY)
// =========================================================================
KidOS.speak = function (text, lang = 'vi-VN', rate = 0.92, onEnd = null) {
  if (!('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  utter.rate = rate;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase().slice(0, 2)));
  if (match) utter.voice = match;
  if (onEnd) utter.onend = onEnd;
  window.speechSynthesis.speak(utter);
};

let _audioCtx = null;
function getAudioCtx() {
  if (!_audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) _audioCtx = new Ctx();
  }
  if (_audioCtx && _audioCtx.state === 'suspended') {
    _audioCtx.resume().catch(() => {});
  }
  return _audioCtx;
}

KidOS.playSoundEffect = function (type = 'chime') {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const tone = (freq, start, dur, wave = 'sine', vol = 0.2, endFreq = null) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur);
  };

  switch (type) {
    case 'horn':
      tone(340, now, 0.14, 'sawtooth', 0.15);
      tone(420, now, 0.14, 'sawtooth', 0.15);
      tone(340, now + 0.18, 0.22, 'sawtooth', 0.15);
      tone(420, now + 0.18, 0.22, 'sawtooth', 0.15);
      break;
    case 'train':
      tone(523, now, 0.2, 'triangle', 0.2);
      tone(659, now, 0.2, 'triangle', 0.18);
      tone(523, now + 0.25, 0.35, 'triangle', 0.2);
      break;
    case 'bell':
      tone(880, now, 0.25, 'sine', 0.2);
      tone(1320, now + 0.08, 0.3, 'sine', 0.15);
      break;
    case 'pop':
      tone(220, now, 0.09, 'sine', 0.25, 680);
      break;
    case 'boing':
      tone(180, now, 0.28, 'sine', 0.25, 520);
      break;
    case 'roar':
      tone(140, now, 0.45, 'sawtooth', 0.22, 65);
      tone(110, now + 0.05, 0.4, 'square', 0.12, 55);
      break;
    case 'whoosh':
      tone(600, now, 0.25, 'triangle', 0.15, 180);
      break;
    case 'cat':
      tone(620, now, 0.25, 'triangle', 0.18, 420);
      break;
    case 'dog':
      tone(260, now, 0.1, 'sawtooth', 0.18, 160);
      tone(280, now + 0.14, 0.12, 'sawtooth', 0.18, 150);
      break;
    case 'duck':
      tone(420, now, 0.1, 'square', 0.14, 340);
      tone(420, now + 0.14, 0.1, 'square', 0.14, 340);
      break;
    case 'bird':
      tone(1100, now, 0.08, 'sine', 0.16, 1600);
      tone(1200, now + 0.1, 0.08, 'sine', 0.16, 1800);
      break;
    case 'frog':
      tone(190, now, 0.12, 'sawtooth', 0.16, 260);
      tone(190, now + 0.15, 0.12, 'sawtooth', 0.16, 280);
      break;
    case 'clap':
    case 'applause':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, now + i * 0.07, 0.22, 'triangle', 0.2));
      break;
    case 'wrong':
      tone(220, now, 0.18, 'sine', 0.15, 160);
      break;
    default:
      tone(523, now, 0.12, 'sine', 0.18);
      tone(784, now + 0.1, 0.22, 'sine', 0.18);
  }
};

// =========================================================================
// VETO & DASHBOARD ANALYSIS (OBS LOG + AUTO-SYNCED KID SESSIONS)
// =========================================================================
KidOS.analyzeData = function (logs, kidSessions = []) {
  const todayISO = KidOS.formatLocalDateISO();
  const sevenDaysStartISO = KidOS.addDaysISO(todayISO, -6);

  const byDate = {};
  const ensureDate = (d) => {
    if (!byDate[d]) {
      byDate[d] = { date: d, screenMinutes: 0, minInterest: 5, hasInterest: false };
    }
    return byDate[d];
  };

  logs.forEach((log) => {
    if (!log.Ngay) return;
    const item = ensureDate(log.Ngay);
    item.screenMinutes += Number(log.Thoi_Luong_Man_Hinh || 0);
    item.minInterest = Math.min(item.minInterest, Number(log.Muc_Do_Hung_Thu || 5));
    item.hasInterest = true;
  });

  // Auto-sync Kid Mode sessions into channel counts & screen time if date has no manual log
  const kidByDate = {};
  kidSessions.forEach((s) => {
    if (!s.date) return;
    if (!kidByDate[s.date]) kidByDate[s.date] = { minutes: 0, correct: 0, words: new Set(), channels: new Set(), distanceVetos: 0 };
    kidByDate[s.date].minutes += Number(s.durationMinutes || 0);
    kidByDate[s.date].correct += Number(s.correctCount || 0);
    (s.words || []).forEach((w) => kidByDate[s.date].words.add(w));
    (s.channels || []).forEach((c) => kidByDate[s.date].channels.add(c));
    kidByDate[s.date].distanceVetos += Number(s.distanceVetos || 0);
  });

  Object.keys(kidByDate).forEach((d) => {
    // Only add kid screen minutes if parent hasn't manually logged that day yet (prevents double-counting)
    const hasManualLog = logs.some((l) => l.Ngay === d);
    if (!hasManualLog && kidByDate[d].minutes > 0) {
      ensureDate(d).screenMinutes += Math.round(kidByDate[d].minutes * 10) / 10;
    }
  });

  const sortedDates = Object.keys(byDate).sort();
  const alerts = [];

  sortedDates.forEach((date) => {
    const dayData = byDate[date];
    if (dayData.screenMinutes > 20) {
      alerts.push({
        id: `red-${date}`,
        type: 'RED',
        date,
        title: 'Veto Đỏ: Vượt giới hạn màn hình',
        detail: `Tổng thời lượng màn hình ${Math.round(dayData.screenMinutes)} phút (> 20 phút).`,
      });
    }

    const prevDate = KidOS.addDaysISO(date, -1);
    const prevData = byDate[prevDate];
    if (dayData.hasInterest && dayData.minInterest <= 2 && prevData && prevData.hasInterest && prevData.minInterest <= 2) {
      alerts.push({
        id: `yellow-${date}`,
        type: 'YELLOW',
        date,
        title: 'Veto Vàng: Hứng thú thấp 2 ngày liên tiếp',
        detail: `Ngày ${KidOS.formatDisplayDate(prevDate)} (${prevData.minInterest}★) và ${KidOS.formatDisplayDate(date)} (${dayData.minInterest}★).`,
      });
    }
  });

  alerts.sort((a, b) => b.date.localeCompare(a.date));

  const recent7DaysLogs = logs
    .filter((l) => l.Ngay >= sevenDaysStartISO && l.Ngay <= todayISO)
    .sort((a, b) => b.Ngay.localeCompare(a.Ngay) || (b.updatedAt || 0) - (a.updatedAt || 0));

  const recentDates = sortedDates.filter((d) => d >= sevenDaysStartISO && d <= todayISO);
  const totalScreen7d = recentDates.reduce((sum, d) => sum + byDate[d].screenMinutes, 0);
  const avgScreen7d = recentDates.length > 0 ? Math.round((totalScreen7d / recentDates.length) * 10) / 10 : 0;

  const channelCounts7d = {};
  KidOS.CHANNELS.forEach((c) => (channelCounts7d[c] = 0));
  recent7DaysLogs.forEach((l) => {
    (l.Kenh_Thuc_Hanh || []).forEach((ch) => {
      if (channelCounts7d[ch] !== undefined) channelCounts7d[ch] += 1;
    });
  });
  // Also count auto-synced Kid Mode channels in last 7 days
  kidSessions
    .filter((s) => s.date >= sevenDaysStartISO && s.date <= todayISO)
    .forEach((s) => {
      (s.channels || []).forEach((ch) => {
        if (channelCounts7d[ch] !== undefined) channelCounts7d[ch] += 1;
      });
    });

  const todayKidStats = kidByDate[todayISO] || { minutes: 0, correct: 0, words: new Set(), channels: new Set(), distanceVetos: 0 };

  return {
    alerts,
    recentAlertsCount: alerts.filter((a) => a.date >= sevenDaysStartISO).length,
    avgScreen7d,
    loggedDays7d: recentDates.length,
    channelCounts7d,
    recent7DaysLogs,
    todayKidStats: {
      minutes: Math.round(todayKidStats.minutes * 10) / 10,
      correct: todayKidStats.correct,
      words: Array.from(todayKidStats.words),
      channels: Array.from(todayKidStats.channels),
      distanceVetos: todayKidStats.distanceVetos,
    },
  };
};

// =========================================================================
// ANKI CSV (UTF-8 WITH BOM) & JSON EXPORT
// =========================================================================
KidOS.capitalizeFirst = function (str) {
  const s = (str || '').trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
};

KidOS.toMediaSlug = function (english) {
  return (english || '').trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_-]/g, '');
};

KidOS.buildAnkiCard = function ({ id, english, ipa, vietnamese, tag }) {
  const cleanEnglish = KidOS.capitalizeFirst(english);
  const slug = KidOS.toMediaSlug(cleanEnglish) || 'word';
  const cleanTag = (tag || 'XeCo').replace(/^KidOS::/, '');
  return {
    id: id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    English: cleanEnglish,
    IPA_Ending_Focus: (ipa || '').trim(),
    Vietnamese: (vietnamese || '').trim(),
    Image_File: `<img src='${slug}.jpg'>`,
    Audio_File: `[sound:${slug}.mp3]`,
    Tags: `KidOS::${cleanTag}`,
  };
};

KidOS.triggerDownload = function (blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

KidOS.downloadAnkiCSV = function (cards) {
  const escapeCSV = (val) => {
    const str = String(val ?? '');
    return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const headers = ['English', 'IPA_Ending_Focus', 'Vietnamese', 'Image_File', 'Audio_File', 'Tags'];
  const rows = cards.map((c) => headers.map((h) => escapeCSV(c[h])).join(','));
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  KidOS.triggerDownload(blob, `kidos-anki-${KidOS.formatLocalDateISO()}.csv`);
};

// =========================================================================
// GEMINI API CLIENT
// =========================================================================
KidOS.callGemini = async function ({ apiKey, model, systemPrompt, userPrompt }) {
  const key = (apiKey || '').trim();
  if (!key) throw new Error('Vui lòng nhập Gemini API Key ở mục Cài đặt phía trên.');
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.7 },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Lỗi HTTP ${res.status}`);
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') || '';
  if (!text) throw new Error('Gemini không trả về nội dung. Vui lòng thử lại.');
  return text;
};

KidOS.extractJSONBlock = function (text) {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(match ? match[1].trim() : text.trim());
};
