window.KidOS = window.KidOS || {};

(function () {
  const { useState, useEffect, useMemo, useRef } = React;

  // =========================================================================
  // PIN LOCK MODAL
  // =========================================================================
  KidOS.PinLockModal = function ({ open, expectedPin, onSuccess, onClose }) {
    const [pin, setPin] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
      if (open) {
        setPin('');
        setError('');
      }
    }, [open]);

    useEffect(() => {
      if (!open) return;
      const onKey = (e) => {
        if (e.key === 'Escape') onClose();
        else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1));
        else if (/^\d$/.test(e.key)) pressDigit(e.key);
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [open, pin, expectedPin]);

    if (!open) return null;

    const isDefaultPin = expectedPin === KidOS.DEFAULT_PIN;

    const pressDigit = (d) => {
      if (pin.length >= 4) return;
      const next = pin + d;
      setPin(next);
      setError('');
      if (next.length === 4) {
        if (next === expectedPin) {
          setTimeout(() => onSuccess(), 120);
        } else {
          setError(isDefaultPin ? 'Mã PIN chưa đúng (Mặc định: 2024)' : 'Mã PIN chưa đúng. Vui lòng thử lại.');
          setTimeout(() => setPin(''), 450);
        }
      }
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-xs w-full p-6 shadow-2xl space-y-5 text-center">
          <div>
            <div className="text-3xl mb-1">🔐</div>
            <h3 className="text-lg font-bold text-slate-800">Không gian Ba Mẹ</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isDefaultPin ? 'Nhập mã PIN 4 số (Mặc định: 2024)' : 'Nhập mã PIN 4 số của Ba Mẹ'}
            </p>
          </div>

          <div className="flex justify-center gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`w-4 h-4 rounded-full border-2 transition-all ${
                  i < pin.length ? 'bg-sage-600 border-sage-600 scale-110' : 'border-stone-300'
                }`}
              />
            ))}
          </div>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => pressDigit(d)}
                className="min-h-[52px] rounded-2xl bg-stone-100 hover:bg-stone-200 font-bold text-lg text-slate-800 active:scale-95"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[52px] rounded-2xl bg-rose-50 text-rose-700 font-bold text-xs active:scale-95"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => pressDigit('0')}
              className="min-h-[52px] rounded-2xl bg-stone-100 hover:bg-stone-200 font-bold text-lg text-slate-800 active:scale-95"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPin((p) => p.slice(0, -1))}
              className="min-h-[52px] rounded-2xl bg-stone-100 text-slate-600 font-bold text-sm active:scale-95"
            >
              ⌫
            </button>
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // TAB 1: QUICK LOG
  // =========================================================================
  function QuickLogTab({ logs, todayKidStats, onSaveLog, onDeleteLog }) {
    const emptyForm = () => ({
      id: null,
      Ngay: KidOS.formatLocalDateISO(),
      Kenh_Thuc_Hanh: [],
      Thoi_Luong_Man_Hinh: 10,
      Am_Moi_Chuan: '',
      Am_Ngong_Vap: '',
      Muc_Do_Hung_Thu: 4,
      Ghi_Chu_Cam_Xuc: '',
      Link_File_Ghi_Am: '',
    });

    const [form, setForm] = useState(emptyForm);
    const [error, setError] = useState('');
    const [deleteConfirmId, setDeleteConfirmId] = useState(null);
    const formTopRef = useRef(null);

    const toggleChannel = (ch) => {
      setError('');
      setForm((prev) => {
        const exists = prev.Kenh_Thuc_Hanh.includes(ch);
        return {
          ...prev,
          Kenh_Thuc_Hanh: exists ? prev.Kenh_Thuc_Hanh.filter((i) => i !== ch) : [...prev.Kenh_Thuc_Hanh, ch],
        };
      });
    };

    const appendSpeech = (tag) => {
      setForm((prev) => {
        const parts = prev.Am_Ngong_Vap.split(',').map((s) => s.trim()).filter(Boolean);
        if (parts.includes(tag)) return { ...prev, Am_Ngong_Vap: parts.filter((p) => p !== tag).join(', ') };
        return { ...prev, Am_Ngong_Vap: [...parts, tag].join(', ') };
      });
    };

    const prefillFromKidMode = () => {
      setForm((prev) => ({
        ...prev,
        includesKidMode: true,
        Kenh_Thuc_Hanh: Array.from(new Set([...prev.Kenh_Thuc_Hanh, ...todayKidStats.channels])),
        Thoi_Luong_Man_Hinh: Math.round(todayKidStats.minutes),
        Am_Moi_Chuan: todayKidStats.words.slice(0, 5).join(', ') || prev.Am_Moi_Chuan,
        Ghi_Chu_Cam_Xuc:
          prev.Ghi_Chu_Cam_Xuc ||
          `Kid Mode hôm nay: ${todayKidStats.correct} lượt đúng${todayKidStats.distanceVetos > 0 ? `, nhắc khoảng cách ${todayKidStats.distanceVetos} lần` : ''}.`,
      }));
    };

    const handleSubmit = (e) => {
      e.preventDefault();
      if (!form.Ngay) return setError('Vui lòng chọn ngày.');
      if (form.Kenh_Thuc_Hanh.length === 0) return setError('Vui lòng chọn ít nhất 1 kênh thực hành.');
      setError('');
      onSaveLog({
        ...form,
        id: form.id || `log-${Date.now()}`,
        Thoi_Luong_Man_Hinh: Number(form.Thoi_Luong_Man_Hinh),
        Muc_Do_Hung_Thu: Number(form.Muc_Do_Hung_Thu),
        updatedAt: Date.now(),
      });
      setForm(emptyForm());
    };

    const screenMin = Number(form.Thoi_Luong_Man_Hinh);
    const screenBadge =
      screenMin > 20
        ? { text: 'Veto Đỏ (> 20p)', cls: 'bg-rose-100 text-rose-700 border-rose-200' }
        : screenMin >= 16
        ? { text: 'Cảnh báo nhẹ (16–20p)', cls: 'bg-amber-100 text-amber-700 border-amber-200' }
        : { text: 'An toàn (<= 15p)', cls: 'bg-sage-100 text-sage-700 border-sage-200' };

    const sevenDaysAgoISO = KidOS.addDaysISO(KidOS.formatLocalDateISO(), -6);
    const recentLogs = useMemo(
      () => logs.filter((l) => l.Ngay >= sevenDaysAgoISO).sort((a, b) => b.Ngay.localeCompare(a.Ngay) || (b.updatedAt || 0) - (a.updatedAt || 0)),
      [logs, sevenDaysAgoISO]
    );

    return (
      <div className="space-y-4" ref={formTopRef}>
        {/* Auto-synced Kid Mode card */}
        {(todayKidStats.minutes > 0 || todayKidStats.correct > 0) && (
          <div className="bg-sage-50 border border-sage-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="text-xs text-sage-900 space-y-0.5">
              <p className="font-bold">Đồng bộ tự động Kid Mode hôm nay</p>
              <p>
                Thời lượng: <strong>{todayKidStats.minutes}p</strong> • Trả lời đúng: <strong>{todayKidStats.correct}</strong>
                {todayKidStats.words.length > 0 && ` • Đã luyện: ${todayKidStats.words.slice(0, 3).join(', ')}`}
              </p>
            </div>
            <button
              type="button"
              onClick={prefillFromKidMode}
              className="shrink-0 px-3 py-2 rounded-xl bg-sage-600 text-white text-xs font-bold"
            >
              Điền vào Log
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800">{form.id ? 'Sửa Observation Log' : 'Quick Log mỗi tối'}</h2>
            {form.id && (
              <button type="button" onClick={() => setForm(emptyForm())} className="text-xs font-semibold text-slate-500 px-2.5 py-1 rounded-lg bg-stone-100">
                Hủy sửa
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">1. Ngày *</label>
            <input
              type="date"
              value={form.Ngay}
              onChange={(e) => setForm({ ...form, Ngay: e.target.value })}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 bg-stone-50/50 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">2. Kênh thực hành * (6 kênh)</label>
            <div className="flex flex-wrap gap-2">
              {KidOS.CHANNELS.map((ch) => {
                const active = form.Kenh_Thuc_Hanh.includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => toggleChannel(ch)}
                    className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
                      active ? 'bg-sage-600 text-white border-sage-600' : 'bg-stone-50 text-slate-700 border-stone-200'
                    }`}
                  >
                    {active ? '✓ ' : ''}{ch}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase text-slate-500">3. Thời lượng màn hình</label>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${screenBadge.cls}`}>
                {screenMin}p • {screenBadge.text}
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5 mb-2.5">
              {KidOS.SCREEN_QUICK_OPTIONS.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => setForm({ ...form, Thoi_Luong_Man_Hinh: min })}
                  className={`min-h-[42px] rounded-xl text-xs font-bold border ${
                    screenMin === min
                      ? min > 20 ? 'bg-rose-600 text-white border-rose-600' : 'bg-sage-600 text-white border-sage-600'
                      : min > 20 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-stone-50 text-slate-700 border-stone-200'
                  }`}
                >
                  {min}p
                </button>
              ))}
            </div>
            <input
              type="range"
              min="0"
              max="60"
              value={screenMin}
              onChange={(e) => setForm({ ...form, Thoi_Luong_Man_Hinh: Number(e.target.value) })}
              className="w-full h-2 bg-stone-200 rounded-lg cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">4. Âm mới chuẩn</label>
            <input
              type="text"
              placeholder='VD: "quả na, stop"'
              value={form.Am_Moi_Chuan}
              onChange={(e) => setForm({ ...form, Am_Moi_Chuan: e.target.value })}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 bg-stone-50/50 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">5. Âm ngọng / vấp</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {KidOS.SPEECH_SUGGESTIONS.map((tag) => {
                const selected = form.Am_Ngong_Vap.split(',').map((s) => s.trim()).includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => appendSpeech(tag)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border ${
                      selected ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-stone-100 text-slate-600 border-stone-200'
                    }`}
                  >
                    + {tag}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              placeholder="VD: L/N, Âm cuối"
              value={form.Am_Ngong_Vap}
              onChange={(e) => setForm({ ...form, Am_Ngong_Vap: e.target.value })}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 bg-stone-50/50 text-sm"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase text-slate-500">6. Mức độ hứng thú</label>
              <span className="text-xs font-bold text-amber-600">{form.Muc_Do_Hung_Thu} / 5 sao</span>
            </div>
            <div className="flex gap-2 bg-stone-50 p-2 rounded-xl border border-stone-200">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setForm({ ...form, Muc_Do_Hung_Thu: star })}
                  className={`flex-1 min-h-[42px] text-2xl ${star <= form.Muc_Do_Hung_Thu ? 'text-amber-500' : 'text-stone-300'}`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">7. Ghi chú cảm xúc</label>
            <textarea
              rows="2"
              placeholder="Ghi chú nhanh về hợp tác/cảm xúc của bé..."
              value={form.Ghi_Chu_Cam_Xuc}
              onChange={(e) => setForm({ ...form, Ghi_Chu_Cam_Xuc: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50/50 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">8. Link file ghi âm</label>
            <input
              type="url"
              placeholder="https://drive.google.com/..."
              value={form.Link_File_Ghi_Am}
              onChange={(e) => setForm({ ...form, Link_File_Ghi_Am: e.target.value })}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-300 bg-stone-50/50 text-sm"
            />
          </div>

          {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}

          <button type="submit" className="w-full min-h-[50px] rounded-2xl bg-sage-600 hover:bg-sage-700 text-white font-bold text-sm shadow-md">
            {form.id ? 'Cập nhật Observation Log' : 'Lưu Log Hôm Nay'}
          </button>
        </form>

        {/* Lịch sử 7 ngày */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-700 px-1">Lịch sử 7 ngày gần nhất ({recentLogs.length})</h3>
          {recentLogs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-5 text-center text-xs text-slate-500">Chưa có log nào trong 7 ngày qua.</div>
          ) : (
            recentLogs.map((log) => (
              <div key={log.id} className={`bg-white rounded-2xl border p-3.5 shadow-sm ${log.Thoi_Luong_Man_Hinh > 20 ? 'border-rose-300 bg-rose-50/30' : 'border-stone-200/80'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-800">{KidOS.formatDisplayDate(log.Ngay)}</span>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${log.Thoi_Luong_Man_Hinh > 20 ? 'bg-rose-100 text-rose-700' : log.Thoi_Luong_Man_Hinh >= 16 ? 'bg-amber-100 text-amber-700' : 'bg-sage-100 text-sage-700'}`}>
                        {log.Thoi_Luong_Man_Hinh}p
                      </span>
                      <span className="text-xs">
                        <span className="text-amber-500">{'★'.repeat(log.Muc_Do_Hung_Thu)}</span>
                        <span className="text-stone-300">{'☆'.repeat(5 - log.Muc_Do_Hung_Thu)}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {(log.Kenh_Thuc_Hanh || []).map((ch) => (
                        <span key={ch} className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-stone-100 text-slate-700">{ch}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ ...log });
                        formTopRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-slate-700"
                    >
                      Sửa
                    </button>
                    {deleteConfirmId === log.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteLog(log.id);
                          setDeleteConfirmId(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white"
                      >
                        Xác nhận
                      </button>
                    ) : (
                      <button type="button" onClick={() => setDeleteConfirmId(log.id)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600">
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
                {(log.Am_Moi_Chuan || log.Am_Ngong_Vap || log.Ghi_Chu_Cam_Xuc || log.Link_File_Ghi_Am) && (
                  <div className="mt-2 pt-2 border-t border-stone-100 text-xs text-slate-600 space-y-0.5">
                    {log.Am_Moi_Chuan && <p><strong>Âm chuẩn:</strong> {log.Am_Moi_Chuan}</p>}
                    {log.Am_Ngong_Vap && <p><strong>Ngọng/vấp:</strong> {log.Am_Ngong_Vap}</p>}
                    {log.Ghi_Chu_Cam_Xuc && <p><strong>Cảm xúc:</strong> {log.Ghi_Chu_Cam_Xuc}</p>}
                    {log.Link_File_Ghi_Am && (
                      <p className="truncate">
                        <strong>Ghi âm:</strong>{' '}
                        <a href={log.Link_File_Ghi_Am} target="_blank" rel="noreferrer" className="text-sage-600 underline">
                          {log.Link_File_Ghi_Am}
                        </a>
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      </div>
    );
  }

  // =========================================================================
  // TAB 2: DASHBOARD & VETO MONITOR
  // =========================================================================
  function DashboardTab({ analysis }) {
    const { avgScreen7d, loggedDays7d, channelCounts7d, alerts, todayKidStats } = analysis;
    const screenStatus =
      avgScreen7d > 20
        ? { label: 'Vượt ngưỡng Veto', color: '#DC2626', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
        : avgScreen7d > 15
        ? { label: 'Cận ngưỡng (16–20p)', color: '#D97706', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
        : { label: 'Đạt chuẩn (<= 15p)', color: '#2D6A4F', cls: 'bg-sage-50 text-sage-700 border-sage-200' };

    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const pct = Math.min(100, Math.round((avgScreen7d / 30) * 100));
    const dashOffset = circumference - (pct / 100) * circumference;
    const maxCount = Math.max(1, ...Object.values(channelCounts7d));

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-800">Đồng hồ Màn hình (7 ngày)</h2>
              <p className="text-xs text-slate-500">Trung bình trên {loggedDays7d} ngày có dữ liệu</p>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${screenStatus.cls}`}>{screenStatus.label}</span>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={radius} fill="none" stroke="#E7E5E4" strokeWidth="11" />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={screenStatus.color}
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-slate-800">{avgScreen7d}</span>
                <span className="text-[10px] text-slate-500">phút/ngày</span>
              </div>
            </div>
            <div className="text-xs space-y-1.5 text-slate-600">
              <p><span className="inline-block w-2.5 h-2.5 rounded-full bg-sage-600 mr-1.5"></span>Xanh: &le; 15 phút</p>
              <p><span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 mr-1.5"></span>Vàng: 16–20 phút</p>
              <p><span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-600 mr-1.5"></span>Đỏ: &gt; 20 phút (Veto)</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 space-y-3">
          <h2 className="text-base font-bold text-slate-800">Cân bằng 6 Kênh (7 ngày)</h2>
          {KidOS.CHANNELS.map((ch) => {
            const cnt = channelCounts7d[ch] || 0;
            return (
              <div key={ch}>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-700">{ch}</span>
                  <span className={cnt === 0 ? 'text-amber-600' : 'text-sage-700'}>{cnt} lần</span>
                </div>
                <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${cnt === 0 ? 'bg-stone-300' : 'bg-sage-600'}`} style={{ width: `${Math.max(cnt > 0 ? 8 : 0, Math.round((cnt / maxCount) * 100))}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800">Bảng Cảnh báo Veto</h2>
            <span className="text-xs font-semibold text-slate-500">{alerts.length} cảnh báo</span>
          </div>

          {todayKidStats.distanceVetos > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <strong>Veto Khoảng cách TV-Cam hôm nay:</strong> Bé đã tiến lại quá gần (&lt; 2.5m) {todayKidStats.distanceVetos} lần và được chú gấu nhắc lùi lại.
            </div>
          )}

          {alerts.length === 0 ? (
            <div className="p-3.5 rounded-xl bg-sage-50 border border-sage-200 text-xs text-sage-800 font-semibold">
              ✓ Không có vi phạm Veto Màn hình hay Hứng thú thấp.
            </div>
          ) : (
            alerts.map((al) => (
              <div key={al.id} className={`p-3 rounded-xl border text-xs ${al.type === 'RED' ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
                <div className="flex justify-between font-bold">
                  <span>{al.title}</span>
                  <span>{KidOS.formatDisplayDate(al.date)}</span>
                </div>
                <p className="mt-0.5 opacity-90">{al.detail}</p>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // TAB 3: AI STUDIO HUB
  // =========================================================================
  function AIHubTab({ apiKey, setApiKey, model, setModel, recent7DaysLogs, weeklyMenu, setWeeklyMenu, coachResult, setCoachResult, toast }) {
    const [showKey, setShowKey] = useState(false);
    const [loadingMenu, setLoadingMenu] = useState(false);
    const [loadingCoach, setLoadingCoach] = useState(false);
    const [situation, setSituation] = useState('');
    const [aiError, setAiError] = useState('');

    const handleGenerateMenu = async () => {
      setAiError('');
      setLoadingMenu(true);
      try {
        const logSummary =
          recent7DaysLogs.length === 0
            ? 'Chưa có log 7 ngày qua.'
            : recent7DaysLogs.map((l) => `- ${l.Ngay}: Kênh [${(l.Kenh_Thuc_Hanh || []).join(', ')}], Màn hình ${l.Thoi_Luong_Man_Hinh}p, Ngọng "${l.Am_Ngong_Vap || 'không'}", Hứng thú ${l.Muc_Do_Hung_Thu}/5★`).join('\n');

        const text = await KidOS.callGemini({
          apiKey,
          model,
          expectJSON: true,
          systemPrompt: `Bạn là Curriculum Agent Kid-OS v4.0 cho bé trai sinh 21/01/2024 (${KidOS.getChildAgeLabel()}). Cân bằng 6 kênh (Sách, Cơ miệng, Laptop, TV-Cam, Audio, Tự lập), màn hình <= 15-20p/ngày. Trả về DUY NHẤT JSON array 7 ngày (Thứ 2 -> Chủ Nhật): [{"day":"Thứ 2","channels":"...","activity":"...","speechFocus":"...","screenLimit":"..."}]`,
          userPrompt: `Log 7 ngày:\n${logSummary}`,
        });
        try {
          const parsed = KidOS.extractJSONBlock(text);
          setWeeklyMenu({ type: Array.isArray(parsed) ? 'table' : 'text', data: Array.isArray(parsed) ? parsed : text, createdAt: new Date().toLocaleString('vi-VN') });
        } catch {
          setWeeklyMenu({ type: 'text', data: text, createdAt: new Date().toLocaleString('vi-VN') });
        }
        toast('Đã tạo Thực đơn Tuần mới!');
      } catch (err) {
        setAiError(err.message);
      } finally {
        setLoadingMenu(false);
      }
    };

    const handleCoach = async () => {
      if (!situation.trim()) return setAiError('Vui lòng nhập tình huống.');
      setAiError('');
      setLoadingCoach(true);
      try {
        const text = await KidOS.callGemini({
          apiKey,
          model,
          expectJSON: true,
          systemPrompt: `Bạn là Parent Coach Agent cho bé trai ${KidOS.getChildAgeLabel()}. Trả về DUY NHẤT JSON object: {"step1_connect":"Kết nối cảm xúc ngắn gọn","step2_boundary":"Đặt giới hạn bình tĩnh"}`,
          userPrompt: `Tình huống: ${situation.trim()}`,
        });
        try {
          const parsed = KidOS.extractJSONBlock(text);
          setCoachResult({ type: 'structured', step1: parsed.step1_connect || text, step2: parsed.step2_boundary || '' });
        } catch {
          setCoachResult({ type: 'text', text });
        }
      } catch (err) {
        setAiError(err.message);
      } finally {
        setLoadingCoach(false);
      }
    };

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-800">Gemini API Key (LocalStorage)</h2>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${apiKey ? 'bg-sage-100 text-sage-700' : 'bg-stone-100 text-slate-500'}`}>
              {apiKey ? 'Đã lưu' : 'Chưa có Key'}
            </span>
          </div>
          <div className="flex gap-2">
            <input type={showKey ? 'text' : 'password'} placeholder="AIza..." value={apiKey} onChange={(e) => setApiKey(e.target.value)} className="flex-1 min-h-[42px] px-3 rounded-xl border border-stone-300 bg-stone-50/50 text-sm" />
            <button type="button" onClick={() => setShowKey((s) => !s)} className="px-3 rounded-xl bg-stone-100 text-xs font-bold text-slate-700">{showKey ? 'Ẩn' : 'Hiện'}</button>
          </div>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="w-full py-2.5 px-3 rounded-xl border border-stone-300 bg-stone-50/50 text-xs font-medium leading-normal">
            {KidOS.GEMINI_MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </div>

        {aiError && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{aiError}</div>}

        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 space-y-3">
          <h3 className="text-base font-bold text-slate-800">1. Curriculum Agent – Thực đơn Tuần</h3>
          <button type="button" disabled={loadingMenu} onClick={handleGenerateMenu} className="w-full min-h-[46px] rounded-xl bg-sage-600 text-white font-bold text-sm">
            {loadingMenu ? 'Đang tạo thực đơn...' : 'Tạo Thực đơn Tuần'}
          </button>
          {weeklyMenu && (
            weeklyMenu.type === 'table' && Array.isArray(weeklyMenu.data) ? (
              <div className="space-y-2 pt-1">
                {weeklyMenu.data.map((r, i) => (
                  <div key={i} className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-1">
                    <div className="flex justify-between font-bold text-sage-700"><span>{r.day}</span><span>{r.channels}</span></div>
                    <p className="text-slate-800 font-medium">{r.activity}</p>
                    <p className="text-slate-500">Âm: {r.speechFocus} • Màn hình: {r.screenLimit}</p>
                  </div>
                ))}
              </div>
            ) : (
              <pre className="whitespace-pre-wrap text-xs bg-stone-50 p-3 rounded-xl border border-stone-200 font-sans">{weeklyMenu.data}</pre>
            )
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 space-y-3">
          <h3 className="text-base font-bold text-slate-800">2. Parent Coach – Cứu hộ Tình huống</h3>
          <textarea rows="2" placeholder="Bé đang ăn vạ / không hợp tác..." value={situation} onChange={(e) => setSituation(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50/50 text-sm" />
          <button type="button" disabled={loadingCoach} onClick={handleCoach} className="w-full min-h-[46px] rounded-xl bg-amber-600 text-white font-bold text-sm">
            {loadingCoach ? 'Đang tạo kịch bản...' : 'Cứu hộ Tình huống ngay'}
          </button>
          {coachResult && (
            coachResult.type === 'structured' ? (
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-sage-50 border border-sage-200 text-xs">
                  <strong className="text-sage-800">Bước 1: Kết nối cảm xúc</strong>
                  <p className="mt-1 text-slate-800">{coachResult.step1}</p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                  <strong className="text-amber-800">Bước 2: Đặt giới hạn</strong>
                  <p className="mt-1 text-slate-800">{coachResult.step2}</p>
                </div>
              </div>
            ) : (
              <pre className="whitespace-pre-wrap text-xs bg-stone-50 p-3 rounded-xl border border-stone-200 font-sans">{coachResult.text}</pre>
            )
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // TAB 4: ANKI CSV & BACKUP
  // =========================================================================
  function AnkiTab({ cards, setCards, apiKey, model, allState, onRestoreAll, toast }) {
    const [mode, setMode] = useState('single');
    const [tag, setTag] = useState('XeCo');
    const [english, setEnglish] = useState('');
    const [ipa, setIpa] = useState('');
    const [vietnamese, setVietnamese] = useState('');
    const [bulkText, setBulkText] = useState('');
    const [confirmClearAll, setConfirmClearAll] = useState(false);
    const [aiLoading, setAiLoading] = useState(false);
    const [error, setError] = useState('');
    const fileRef = useRef(null);

    const handleLoad30Core = () => {
      const existing = new Set(cards.map((c) => c.English.toLowerCase()));
      const newOnes = KidOS.ENGLISH_30
        .filter((w) => !existing.has(w.word.toLowerCase()))
        .map((w) => KidOS.buildAnkiCard({ english: w.word, ipa: w.ipa, vietnamese: w.vi, tag: w.tag }));
      if (newOnes.length === 0) return toast('Bộ 30 từ lõi đã có sẵn trong danh sách.');
      setCards((prev) => [...newOnes, ...prev]);
      toast(`Đã nạp ${newOnes.length} từ lõi Kid-OS!`);
    };

    const handleAiIPA = async () => {
      if (!english.trim()) return setError('Nhập từ Tiếng Anh trước.');
      setError('');
      setAiLoading(true);
      try {
        const text = await KidOS.callGemini({
          apiKey,
          model,
          systemPrompt: 'Trả về DUY NHẤT phiên âm IPA + ghi chú bật âm cuối ngắn gọn bằng tiếng Việt (VD: /trʌk/ (bật /k/)).',
          userPrompt: `Từ: ${english.trim()}`,
        });
        setIpa(text.trim().replace(/^["']|["']$/g, ''));
      } catch (err) {
        setError(err.message);
      } finally {
        setAiLoading(false);
      }
    };

    const handleAddSingle = (e) => {
      e.preventDefault();
      if (!english.trim() || !vietnamese.trim()) return setError('Nhập Tiếng Anh và Tiếng Việt.');
      const dup = cards.some((c) => c.English.toLowerCase() === english.trim().toLowerCase());
      if (dup) return setError(`Thẻ "${KidOS.capitalizeFirst(english)}" đã tồn tại trong danh sách.`);
      setError('');
      const card = KidOS.buildAnkiCard({ english, ipa, vietnamese, tag });
      setCards((prev) => [card, ...prev]);
      setEnglish('');
      setIpa('');
      setVietnamese('');
      toast(`Đã thêm "${card.English}"`);
    };

    const handleAddBulk = () => {
      const lines = bulkText.split('\n').map((l) => l.trim()).filter(Boolean);
      const existing = new Set(cards.map((c) => c.English.toLowerCase()));
      const added = [];
      lines.forEach((line) => {
        const p = line.split('|').map((s) => s.trim());
        if (p.length >= 2) {
          const key = p[0].toLowerCase();
          if (!existing.has(key)) {
            existing.add(key);
            added.push(KidOS.buildAnkiCard({ english: p[0], ipa: p.length >= 3 ? p[1] : '', vietnamese: p.length >= 3 ? p[2] : p[1], tag }));
          }
        }
      });
      if (added.length === 0) return setError('Không có thẻ mới hợp lệ (định dạng: English | IPA | Vietnamese).');
      setError('');
      setCards((prev) => [...added, ...prev]);
      setBulkText('');
      toast(`Đã thêm ${added.length} thẻ!`);
    };

    const handleExportJSON = () => {
      const backup = { app: 'Kid-OS All-in-One', version: '4.0', exportedAt: new Date().toISOString(), ...allState };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
      KidOS.triggerDownload(blob, `kidos-v4-backup-${KidOS.formatLocalDateISO()}.json`);
      toast('Đã xuất file sao lưu JSON!');
    };

    const handleImportJSON = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          KidOS.validateBackupSchema(parsed);
          const ok = window.confirm('Khôi phục dữ liệu từ file JSON sẽ ghi đè dữ liệu hiện tại (trừ Gemini API Key). Tiếp tục?');
          if (!ok) return;
          setError('');
          onRestoreAll(parsed);
          toast('Đã khôi phục dữ liệu thành công!');
        } catch (err) {
          setError(err.message || 'File JSON không hợp lệ.');
        }
      };
      reader.readAsText(file, 'UTF-8');
      e.target.value = '';
    };

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-800">Anki CSV (6 cột)</h2>
            <button type="button" onClick={handleLoad30Core} className="px-3 py-1.5 rounded-xl bg-sage-50 border border-sage-200 text-sage-700 text-xs font-bold">
              + Nạp 30 từ lõi
            </button>
          </div>

          <div className="flex bg-stone-100 p-1 rounded-xl text-xs font-semibold">
            <button type="button" onClick={() => setMode('single')} className={`flex-1 py-1.5 rounded-lg ${mode === 'single' ? 'bg-white text-sage-700 shadow-sm' : 'text-slate-500'}`}>Từng từ</button>
            <button type="button" onClick={() => setMode('bulk')} className={`flex-1 py-1.5 rounded-lg ${mode === 'bulk' ? 'bg-white text-sage-700 shadow-sm' : 'text-slate-500'}`}>Dán nhanh</button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {KidOS.ANKI_TAGS.map((t) => (
              <button key={t.id} type="button" onClick={() => setTag(t.id)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${tag === t.id ? 'bg-sage-600 text-white border-sage-600' : 'bg-stone-50 text-slate-700 border-stone-200'}`}>
                {t.label}
              </button>
            ))}
          </div>

          {mode === 'single' ? (
            <form onSubmit={handleAddSingle} className="space-y-2.5">
              <input type="text" placeholder="English (VD: Truck)" value={english} onChange={(e) => setEnglish(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm" />
              <div className="flex gap-2">
                <input type="text" placeholder="IPA (VD: /trʌk/ (bật /k/))" value={ipa} onChange={(e) => setIpa(e.target.value)} className="flex-1 min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm" />
                <button type="button" disabled={aiLoading} onClick={handleAiIPA} className="px-3 rounded-xl bg-sage-50 border border-sage-200 text-sage-700 text-xs font-bold">{aiLoading ? '...' : 'AI IPA'}</button>
              </div>
              <input type="text" placeholder="Vietnamese (VD: Xe tải)" value={vietnamese} onChange={(e) => setVietnamese(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm" />
              <button type="submit" className="w-full min-h-[44px] rounded-xl bg-sage-600 text-white font-bold text-sm">+ Thêm thẻ</button>
            </form>
          ) : (
            <div className="space-y-2.5">
              <textarea rows="4" placeholder={'Truck | /trʌk/ (bật /k/) | Xe tải\nBus | /bʌs/ (xì /s/) | Xe buýt'} value={bulkText} onChange={(e) => setBulkText(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono" />
              <button type="button" onClick={handleAddBulk} className="w-full min-h-[44px] rounded-xl bg-sage-600 text-white font-bold text-sm">+ Thêm danh sách</button>
            </div>
          )}

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-800">Danh sách thẻ ({cards.length})</h3>
            {cards.length > 0 && (
              confirmClearAll ? (
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => { setCards([]); setConfirmClearAll(false); }} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Xác nhận xóa</button>
                  <button type="button" onClick={() => setConfirmClearAll(false)} className="px-2 py-1 rounded-lg bg-stone-100 text-slate-600 text-xs font-semibold">Hủy</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmClearAll(true)} className="text-xs font-semibold text-rose-600">Xóa hết</button>
              )
            )}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {cards.map((c) => (
              <div key={c.id} className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex justify-between items-start text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-slate-800">{c.English} <span className="font-normal text-sage-700">{c.IPA_Ending_Focus}</span></p>
                  <p className="text-slate-600">{c.Vietnamese} • <span className="text-[10px] bg-stone-200 px-1.5 py-0.5 rounded">{c.Tags}</span></p>
                  <p className="text-[10px] text-slate-400 truncate">{c.Image_File} | {c.Audio_File}</p>
                </div>
                <button type="button" onClick={() => setCards((p) => p.filter((x) => x.id !== c.id))} className="text-rose-600 font-semibold px-2">Xóa</button>
              </div>
            ))}
          </div>

          <button type="button" disabled={cards.length === 0} onClick={() => { KidOS.downloadAnkiCSV(cards); toast('Đã xuất CSV chuẩn UTF-8 (có BOM)!'); }} className="w-full min-h-[46px] rounded-xl bg-slate-800 disabled:opacity-40 text-white font-bold text-sm">
            Xuất file .CSV cho Anki (UTF-8 BOM)
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-800">Sao lưu & Khôi phục toàn bộ (.JSON)</h3>
          <p className="text-[11px] text-slate-500">Không bao gồm Gemini API Key để đảm bảo an toàn bảo mật.</p>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={handleExportJSON} className="min-h-[44px] rounded-xl border border-sage-600 text-sage-700 font-bold text-xs">Xuất .JSON</button>
            <button type="button" onClick={() => fileRef.current?.click()} className="min-h-[44px] rounded-xl border border-stone-300 text-slate-700 font-bold text-xs">Nhập .JSON</button>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImportJSON} className="hidden" />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PARENT MODE SHELL
  // =========================================================================
  KidOS.ParentMode = function ({
    logs,
    cards,
    setCards,
    apiKey,
    setApiKey,
    model,
    setModel,
    weeklyMenu,
    setWeeklyMenu,
    coachResult,
    setCoachResult,
    kidSessions,
    pin,
    setPin,
    analysis,
    onSaveLog,
    onDeleteLog,
    onRestoreAll,
    onSwitchToKid,
    onResetKidTimer,
    toast,
  }) {
    const [activeTab, setActiveTab] = useState('log');
    const [showPinChange, setShowPinChange] = useState(false);
    const [newPinInput, setNewPinInput] = useState('');
    const [confirmPinInput, setConfirmPinInput] = useState('');

    useEffect(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, [activeTab]);

    const handleChangePin = () => {
      if (!/^\d{4}$/.test(newPinInput)) return toast('Mã PIN phải gồm đúng 4 chữ số.');
      if (newPinInput !== confirmPinInput) return toast('Mã PIN xác nhận chưa khớp.');
      setPin(newPinInput);
      setNewPinInput('');
      setConfirmPinInput('');
      setShowPinChange(false);
      toast('Đã đổi mã PIN Ba Mẹ!');
    };

    const tabs = [
      { id: 'log', label: 'Quick Log', icon: '📝' },
      { id: 'dashboard', label: 'Veto', icon: '📊', badge: analysis.recentAlertsCount },
      { id: 'ai', label: 'AI Hub', icon: '✨' },
      { id: 'anki', label: 'Anki CSV', icon: '🗂️' },
    ];

    return (
      <div className="min-h-screen bg-cream flex flex-col max-w-xl mx-auto pb-24">
        <header className="sticky top-0 z-30 bg-cream/95 backdrop-blur-md border-b border-stone-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div>
            <h1 className="text-sm font-bold text-slate-800">Ba Mẹ • Kid-OS v4.0</h1>
            <p className="text-[11px] text-slate-500">Bé trai ({KidOS.getChildAgeLabel()})</p>
          </div>

          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setShowPinChange((s) => !s)} className="px-2.5 py-1.5 rounded-xl bg-stone-100 text-slate-700 text-xs font-semibold">
              Đổi PIN
            </button>
            <button type="button" onClick={onResetKidTimer} className="px-2.5 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-semibold">
              Reset 15p
            </button>
            <button type="button" onClick={onSwitchToKid} className="px-3 py-1.5 rounded-xl bg-sage-600 text-white text-xs font-bold shadow-sm">
              👶 Chế độ Bé
            </button>
          </div>
        </header>

        {showPinChange && (
          <div className="mx-3.5 mt-3 p-3 bg-white rounded-2xl border border-stone-200 space-y-2">
            <div className="flex gap-2">
              <input
                type="password"
                maxLength="4"
                inputMode="numeric"
                placeholder="PIN mới (4 số)"
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="flex-1 min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="password"
                maxLength="4"
                inputMode="numeric"
                placeholder="Nhập lại PIN"
                value={confirmPinInput}
                onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="flex-1 min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <button type="button" onClick={handleChangePin} className="w-full min-h-[40px] rounded-xl bg-sage-600 text-white text-xs font-bold">
              Lưu PIN mới
            </button>
          </div>
        )}

        <main className="flex-1 px-3.5 pt-4">
          {activeTab === 'log' && (
            <QuickLogTab logs={logs} todayKidStats={analysis.todayKidStats} onSaveLog={onSaveLog} onDeleteLog={onDeleteLog} />
          )}
          {activeTab === 'dashboard' && <DashboardTab analysis={analysis} />}
          {activeTab === 'ai' && (
            <AIHubTab
              apiKey={apiKey}
              setApiKey={setApiKey}
              model={model}
              setModel={setModel}
              recent7DaysLogs={analysis.recent7DaysLogs}
              weeklyMenu={weeklyMenu}
              setWeeklyMenu={setWeeklyMenu}
              coachResult={coachResult}
              setCoachResult={setCoachResult}
              toast={toast}
            />
          )}
          {activeTab === 'anki' && (
            <AnkiTab
              cards={cards}
              setCards={setCards}
              apiKey={apiKey}
              model={model}
              allState={{ logs, cards, kidSessions, pin, weeklyMenu, coachResult }}
              onRestoreAll={onRestoreAll}
              toast={toast}
            />
          )}
        </main>

        <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 safe-bottom">
          <div className="max-w-xl mx-auto grid grid-cols-4">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex flex-col items-center justify-center py-2.5 min-h-[58px] ${active ? 'text-sage-600' : 'text-slate-400'}`}
                >
                  <div className="relative text-xl">
                    {tab.icon}
                    {tab.badge > 0 && (
                      <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                        {tab.badge}
                      </span>
                    )}
                  </div>
                  <span className={`text-[11px] mt-0.5 ${active ? 'font-bold' : 'font-medium'}`}>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  };
})();
