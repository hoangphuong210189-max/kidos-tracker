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
  if (typeof isoStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) {
    return new Date();
  }
  const [y, m, d] = isoStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

KidOS.addDaysISO = function (isoStr, deltaDays) {
  const d = KidOS.parseLocalDate(isoStr);
  d.setDate(d.getDate() + deltaDays);
  return KidOS.formatLocalDateISO(d);
};

KidOS.formatDisplayDate = function (isoStr) {
  if (!isoStr || typeof isoStr !== 'string' || !isoStr.includes('-')) return '';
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
// WEB SPEECH API (VOICES CACHED + SAFE CANCEL)
// =========================================================================
let _cachedVoices = [];
function refreshVoices() {
  if (!('speechSynthesis' in window)) return;
  const v = window.speechSynthesis.getVoices();
  if (v && v.length > 0) _cachedVoices = v;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
  }
}

// =========================================================================
// PRE-GENERATED AUDIO MAP (audio/vi & audio/en) + WEB SPEECH FALLBACK
// =========================================================================
KidOS.AUDIO_MAP = {
  // Tiếng Việt (vi-VN-NamMinhNeural)
  'vi:xe lửa': './audio/vi/vn1.mp3',
  'vi:xe tải': './audio/vi/vn2.mp3',
  'vi:xe cứu hỏa': './audio/vi/vn3.mp3',
  'vi:xe trộn bê tông': './audio/vi/vn4.mp3',
  'vi:con trâu': './audio/vi/vn5.mp3',
  'vi:chú chó': './audio/vi/vn6.mp3',
  'vi:con lợn': './audio/vi/vn7.mp3',
  'vi:con ngỗng': './audio/vi/vn8.mp3',
  'vi:quả na': './audio/vi/vn9.mp3',
  'vi:quả chuối': './audio/vi/vn10.mp3',
  'vi:quả bưởi': './audio/vi/vn11.mp3',
  'vi:quả nhãn': './audio/vi/vn12.mp3',
  'vi:chi chi chành chành. cái đanh thổi lửa. con ngựa đứt cương. ba vương ngũ đế. chấp chế đi tìm. ù à ù ập!': './audio/vi/dd1.mp3',
  'vi:dung dăng dung dẻ. dắt trẻ đi chơi. đến cổng nhà trời. lạy cậu lạy mợ. cho cháu về quê. cho dê đi học!': './audio/vi/dd2.mp3',
  'vi:nu na nu nống. đánh trống phất cờ. mở cuộc thi đua. chân ai sạch sẽ. gót đỏ hồng hào. không bẩn tí nào!': './audio/vi/dd3.mp3',
  'vi:kéo cưa lừa xẻ. ông thợ nào khỏe. về ăn cơm vua. ông thợ nào thua. về bú tí mẹ!': './audio/vi/dd4.mp3',
  'vi:màu đỏ': './audio/vi/color_vi_red.mp3',
  'vi:màu vàng': './audio/vi/color_vi_yellow.mp3',
  'vi:màu xanh lá': './audio/vi/color_vi_green.mp3',
  'vi:màu xanh dương': './audio/vi/color_vi_blue.mp3',
  'vi:màu tím': './audio/vi/color_vi_purple.mp3',
  'vi:màu hồng': './audio/vi/color_vi_pink.mp3',
  'vi:màu đen': './audio/vi/color_vi_black.mp3',
  'vi:lùi lại vạch vàng mới chơi tiếp được nhé!': './audio/vi/veto_distance.mp3',
  'vi:xe tải đi ngủ rồi, hẹn bé ngày mai nhé!': './audio/vi/veto_sleep.mp3',
  'vi:giỏi quá!': './audio/vi/praise_good.mp3',
  // Tiếng Anh (en-US-GuyNeural)
  'en:truck': './audio/en/en1.mp3',
  'en:bus': './audio/en/en2.mp3',
  'en:boat': './audio/en/en3.mp3',
  'en:ship': './audio/en/en4.mp3',
  'en:train': './audio/en/en5.mp3',
  'en:bike': './audio/en/en6.mp3',
  'en:jet': './audio/en/en7.mp3',
  'en:jeep': './audio/en/en8.mp3',
  'en:cart': './audio/en/en9.mp3',
  'en:sled': './audio/en/en10.mp3',
  'en:cat': './audio/en/en11.mp3',
  'en:dog': './audio/en/en12.mp3',
  'en:duck': './audio/en/en13.mp3',
  'en:pig': './audio/en/en14.mp3',
  'en:bird': './audio/en/en15.mp3',
  'en:goat': './audio/en/en16.mp3',
  'en:sheep': './audio/en/en17.mp3',
  'en:mouse': './audio/en/en18.mp3',
  'en:frog': './audio/en/en19.mp3',
  'en:crab': './audio/en/en20.mp3',
  'en:jump': './audio/en/en21.mp3',
  'en:clap': './audio/en/en22.mp3',
  'en:stop': './audio/en/en23.mp3',
  'en:sit': './audio/en/en24.mp3',
  'en:stand': './audio/en/en25.mp3',
  'en:kick': './audio/en/en26.mp3',
  'en:eat': './audio/en/en27.mp3',
  'en:sleep': './audio/en/en28.mp3',
  'en:kiss': './audio/en/en29.mp3',
  'en:read': './audio/en/en30.mp3',
  'en:red': './audio/en/color_en_red.mp3',
  'en:yellow': './audio/en/color_en_yellow.mp3',
  'en:green': './audio/en/color_en_green.mp3',
  'en:blue': './audio/en/color_en_blue.mp3',
  'en:purple': './audio/en/color_en_purple.mp3',
  'en:pink': './audio/en/color_en_pink.mp3',
  'en:black': './audio/en/color_en_black.mp3',
  'en:jump!': './audio/en/tpr_jump.mp3',
  'en:clap!': './audio/en/tpr_clap.mp3',
  'en:stop!': './audio/en/tpr_stop.mp3',
  'en:great job!': './audio/en/praise_en.mp3',
};

let _currentAudioEl = null;
const _missingAudioUrls = new Set();

function speakWithWebSpeech(text, lang, rate, onEnd) {
  if (!('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    refreshVoices();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    const normLang = lang.toLowerCase();
    const prefix = normLang.slice(0, 2);
    const exactMatch = _cachedVoices.find((v) => (v.lang || '').toLowerCase() === normLang);
    const prefixMatch = _cachedVoices.find((v) => (v.lang || '').toLowerCase().startsWith(prefix));
    if (exactMatch || prefixMatch) utter.voice = exactMatch || prefixMatch;
    if (onEnd) utter.onend = onEnd;
    utter.onerror = () => { if (onEnd) onEnd(); };
    window.speechSynthesis.speak(utter);
  } catch {
    if (onEnd) onEnd();
  }
}

KidOS.cancelSpeech = function () {
  if (_currentAudioEl) {
    try {
      _currentAudioEl.pause();
      _currentAudioEl.currentTime = 0;
    } catch {}
    _currentAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
};

KidOS.speak = function (text, lang = 'vi-VN', rate = 0.92, onEnd = null) {
  KidOS.cancelSpeech();
  const prefix = String(lang || 'vi-VN').toLowerCase().slice(0, 2);
  const key = `${prefix}:${String(text || '').trim().toLowerCase()}`;
  const audioUrl = KidOS.AUDIO_MAP[key];

  if (audioUrl && !_missingAudioUrls.has(audioUrl)) {
    const audio = new Audio(audioUrl);
    _currentAudioEl = audio;
    audio.onended = () => {
      if (_currentAudioEl === audio) _currentAudioEl = null;
      if (onEnd) onEnd();
    };
    audio.onerror = () => {
      _missingAudioUrls.add(audioUrl);
      if (_currentAudioEl === audio) _currentAudioEl = null;
      speakWithWebSpeech(text, lang, rate, onEnd);
    };
    audio.play().catch(() => {
      if (_currentAudioEl === audio) _currentAudioEl = null;
      speakWithWebSpeech(text, lang, rate, onEnd);
    });
    return;
  }

  speakWithWebSpeech(text, lang, rate, onEnd);
};

// =========================================================================
// WEB AUDIO SYNTHESIS (100% OFFLINE FRIENDLY)
// =========================================================================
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
    case 'pig':
      tone(150, now, 0.12, 'sawtooth', 0.18, 190);
      tone(140, now + 0.16, 0.14, 'sawtooth', 0.18, 175);
      break;
    case 'goat':
    case 'sheep':
      tone(390, now, 0.08, 'triangle', 0.16, 360);
      tone(400, now + 0.09, 0.08, 'triangle', 0.16, 355);
      tone(395, now + 0.18, 0.12, 'triangle', 0.16, 345);
      break;
    case 'squeak':
      tone(1400, now, 0.07, 'sine', 0.15, 2200);
      tone(1500, now + 0.09, 0.06, 'sine', 0.15, 2100);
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
// KID SESSIONS AGGREGATOR (1 RECORD PER DAY — PREVENTS LOCALSTORAGE BLOAT)
// =========================================================================
KidOS.upsertDailyKidSession = function (sessions, patch) {
  const date = patch.date || KidOS.formatLocalDateISO();
  const list = Array.isArray(sessions) ? [...sessions] : [];
  const idx = list.findIndex((s) => s && s.date === date);
  const existing = idx >= 0
    ? {
        date,
        durationSeconds: Number(list[idx].durationSeconds ?? (Number(list[idx].durationMinutes || 0) * 60)),
        correctCount: Number(list[idx].correctCount || 0),
        words: Array.isArray(list[idx].words) ? [...list[idx].words] : [],
        channels: Array.isArray(list[idx].channels) ? [...list[idx].channels] : [],
        distanceVetos: Number(list[idx].distanceVetos || 0),
      }
    : {
        date,
        durationSeconds: 0,
        correctCount: 0,
        words: [],
        channels: [],
        distanceVetos: 0,
      };

  if (patch.addSeconds) existing.durationSeconds += Number(patch.addSeconds);
  if (patch.addCorrect) existing.correctCount += Number(patch.addCorrect);
  if (patch.addDistanceVeto) existing.distanceVetos += Number(patch.addDistanceVeto);
  if (patch.word && !existing.words.includes(patch.word)) {
    existing.words = existing.words.slice(-29).concat(patch.word);
  }
  if (patch.channel && !existing.channels.includes(patch.channel)) {
    existing.channels = existing.channels.concat(patch.channel);
  }

  if (idx >= 0) {
    list[idx] = existing;
  } else {
    list.push(existing);
  }
  // Keep at most 90 most recent days to protect LocalStorage quota
  return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 90);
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
      byDate[d] = { date: d, screenMinutes: 0, minInterest: 5, hasInterest: false, includesKidMode: false };
    }
    return byDate[d];
  };

  (logs || []).forEach((log) => {
    if (!log || !log.Ngay) return;
    const item = ensureDate(log.Ngay);
    item.screenMinutes += Number(log.Thoi_Luong_Man_Hinh || 0);
    item.minInterest = Math.min(item.minInterest, Number(log.Muc_Do_Hung_Thu || 5));
    item.hasInterest = true;
    if (log.includesKidMode) item.includesKidMode = true;
  });

  // Aggregate kidSessions (also backwards compatible with legacy multi-entry records)
  const kidByDate = {};
  (kidSessions || []).forEach((s) => {
    if (!s || !s.date) return;
    if (!kidByDate[s.date]) {
      kidByDate[s.date] = { seconds: 0, correct: 0, words: new Set(), channels: new Set(), distanceVetos: 0 };
    }
    const sec = s.durationSeconds !== undefined ? Number(s.durationSeconds) : Number(s.durationMinutes || 0) * 60;
    kidByDate[s.date].seconds += sec;
    kidByDate[s.date].correct += Number(s.correctCount || 0);
    (s.words || []).forEach((w) => kidByDate[s.date].words.add(w));
    (s.channels || []).forEach((c) => kidByDate[s.date].channels.add(c));
    kidByDate[s.date].distanceVetos += Number(s.distanceVetos || 0);
  });

  // Add Kid Mode screen time to daily total unless a manual log explicitly already includes it
  Object.keys(kidByDate).forEach((d) => {
    const kidMin = kidByDate[d].seconds / 60;
    if (kidMin <= 0) return;
    const entry = ensureDate(d);
    if (!entry.includesKidMode) {
      entry.screenMinutes += kidMin;
    }
  });

  const sortedDates = Object.keys(byDate).sort();
  const alerts = [];

  sortedDates.forEach((date) => {
    const dayData = byDate[date];
    const displayMin = Math.round(dayData.screenMinutes * 10) / 10;
    if (displayMin > 20) {
      alerts.push({
        id: `red-${date}`,
        type: 'RED',
        date,
        title: 'Veto Đỏ: Vượt giới hạn màn hình',
        detail: `Tổng thời lượng màn hình ${displayMin} phút (> 20 phút).`,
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

  const recent7DaysLogs = (logs || [])
    .filter((l) => l && l.Ngay >= sevenDaysStartISO && l.Ngay <= todayISO)
    .sort((a, b) => b.Ngay.localeCompare(a.Ngay) || (b.updatedAt || 0) - (a.updatedAt || 0));

  const recentDates = sortedDates.filter((d) => d >= sevenDaysStartISO && d <= todayISO);
  const totalScreen7d = recentDates.reduce((sum, d) => sum + byDate[d].screenMinutes, 0);
  const avgScreen7d = recentDates.length > 0 ? Math.round((totalScreen7d / recentDates.length) * 10) / 10 : 0;

  // Deduplicate channels per date so a 15-min Kid Mode session counts as 1 day/channel, not +30
  const channelCounts7d = {};
  KidOS.CHANNELS.forEach((c) => (channelCounts7d[c] = 0));
  recent7DaysLogs.forEach((l) => {
    (l.Kenh_Thuc_Hanh || []).forEach((ch) => {
      if (channelCounts7d[ch] !== undefined) channelCounts7d[ch] += 1;
    });
  });
  Object.keys(kidByDate)
    .filter((d) => d >= sevenDaysStartISO && d <= todayISO)
    .forEach((d) => {
      const manualChannels = new Set();
      recent7DaysLogs.filter((l) => l.Ngay === d).forEach((l) => (l.Kenh_Thuc_Hanh || []).forEach((c) => manualChannels.add(c)));
      kidByDate[d].channels.forEach((ch) => {
        if (channelCounts7d[ch] !== undefined && !manualChannels.has(ch)) {
          channelCounts7d[ch] += 1;
        }
      });
    });

  const todayKid = kidByDate[todayISO] || { seconds: 0, correct: 0, words: new Set(), channels: new Set(), distanceVetos: 0 };

  return {
    alerts,
    recentAlertsCount: alerts.filter((a) => a.date >= sevenDaysStartISO).length,
    avgScreen7d,
    loggedDays7d: recentDates.length,
    channelCounts7d,
    recent7DaysLogs,
    todayKidStats: {
      minutes: Math.round((todayKid.seconds / 60) * 10) / 10,
      seconds: Math.round(todayKid.seconds),
      correct: todayKid.correct,
      words: Array.from(todayKid.words),
      channels: Array.from(todayKid.channels),
      distanceVetos: todayKid.distanceVetos,
    },
  };
};

// =========================================================================
// ANKI CSV (UTF-8 WITH BOM + FORMULA INJECTION GUARD) & JSON BACKUP VALIDATION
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
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

KidOS.downloadAnkiCSV = function (cards) {
  const escapeCSV = (val) => {
    let str = String(val ?? '');
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const headers = ['English', 'IPA_Ending_Focus', 'Vietnamese', 'Image_File', 'Audio_File', 'Tags'];
  const rows = cards.map((c) => headers.map((h) => escapeCSV(c[h])).join(','));
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  KidOS.triggerDownload(blob, `kidos-anki-${KidOS.formatLocalDateISO()}.csv`);
};

KidOS.validateBackupSchema = function (parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('File JSON không phải là dữ liệu sao lưu Kid-OS hợp lệ.');
  }
  const hasKnownKey = ['logs', 'cards', 'kidSessions', 'weeklyMenu', 'coachResult', 'pin'].some((k) => k in parsed);
  if (!hasKnownKey) {
    throw new Error('File JSON không chứa cấu trúc dữ liệu Kid-OS.');
  }
  if (parsed.logs !== undefined && !Array.isArray(parsed.logs)) {
    throw new Error('Trường "logs" trong file backup không hợp lệ.');
  }
  if (parsed.cards !== undefined && !Array.isArray(parsed.cards)) {
    throw new Error('Trường "cards" trong file backup không hợp lệ.');
  }
  if (parsed.kidSessions !== undefined && !Array.isArray(parsed.kidSessions)) {
    throw new Error('Trường "kidSessions" trong file backup không hợp lệ.');
  }
  if (parsed.weeklyMenu && parsed.weeklyMenu.type === 'table' && !Array.isArray(parsed.weeklyMenu.data)) {
    throw new Error('Dữ liệu "weeklyMenu" trong file backup bị lỗi cấu trúc.');
  }
  return true;
};

// =========================================================================
// GEMINI API CLIENT (HEADER KEY + TIMEOUT + SAFE JSON PARSER)
// =========================================================================
KidOS.callGemini = async function ({ apiKey, model, systemPrompt, userPrompt, expectJSON = false }) {
  const key = (apiKey || '').trim();
  if (!key) throw new Error('Vui lòng nhập Gemini API Key ở mục Cài đặt phía trên.');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const generationConfig = { temperature: 0.7 };
    if (expectJSON) generationConfig.responseMimeType = 'application/json';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Lỗi HTTP ${res.status}`);

    const blockReason = data?.promptFeedback?.blockReason;
    if (blockReason) throw new Error(`Nội dung bị chặn bởi bộ lọc an toàn (${blockReason}).`);

    const candidate = data?.candidates?.[0];
    if (candidate?.finishReason === 'SAFETY') {
      throw new Error('Phản hồi bị chặn bởi bộ lọc an toàn của Gemini.');
    }

    const text = (candidate?.content?.parts || [])
      .map((p) => p?.text)
      .filter(Boolean)
      .join('\n')
      .trim();

    if (!text) throw new Error('Gemini không trả về nội dung. Vui lòng thử lại.');
    return text;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Kết nối Gemini quá thời gian (25s). Vui lòng kiểm tra mạng và thử lại.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
};

KidOS.extractJSONBlock = function (text) {
  const clean = String(text || '').trim();
  const fenced = clean.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return JSON.parse(fenced[1].trim());
  try {
    return JSON.parse(clean);
  } catch {
    const arrStart = clean.indexOf('[');
    const arrEnd = clean.lastIndexOf(']');
    if (arrStart !== -1 && arrEnd > arrStart) {
      return JSON.parse(clean.slice(arrStart, arrEnd + 1));
    }
    const objStart = clean.indexOf('{');
    const objEnd = clean.lastIndexOf('}');
    if (objStart !== -1 && objEnd > objStart) {
      return JSON.parse(clean.slice(objStart, objEnd + 1));
    }
    throw new Error('Không phân tích được JSON từ phản hồi.');
  }
};
