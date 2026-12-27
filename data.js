window.KidOS = window.KidOS || {};

KidOS.CHILD_DOB = '2024-01-21';
KidOS.DEFAULT_PIN = '2024';
KidOS.KID_SESSION_LIMIT_SEC = 15 * 60; // 15 phút = 900 giây

KidOS.CHANNELS = ['Sách', 'Cơ miệng', 'Laptop', 'TV-Cam', 'Audio', 'Tự lập'];
KidOS.SPEECH_SUGGESTIONS = ['L/N', 'Tr/Ch', 'S/X', 'Âm cuối'];
KidOS.SCREEN_QUICK_OPTIONS = [0, 10, 15, 20, 25, 30];

KidOS.ANKI_TAGS = [
  { id: 'XeCo', label: 'Xe cộ (XeCo)' },
  { id: 'DongVat', label: 'Động vật (DongVat)' },
  { id: 'HanhDong', label: 'Hành động (HanhDong)' },
  { id: 'Phonics', label: 'Phonics' },
];

KidOS.GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Nhanh - Khuyên dùng)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Chuyên sâu)' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
];

KidOS.STORAGE_KEYS = {
  LOGS: 'kidos_observation_logs_v1',
  CARDS: 'kidos_anki_cards_v1',
  KID_SESSIONS: 'kidos_kid_sessions_v1',
  PIN: 'kidos_parent_pin_v1',
  KID_TIMER: 'kidos_kid_timer_v1',
  API_KEY: 'kidos_gemini_api_key_v1',
  MODEL: 'kidos_gemini_model_v1',
  WEEKLY_MENU: 'kidos_weekly_menu_v1',
  COACH_RESULT: 'kidos_coach_result_v1',
};

// =========================================================================
// GÓC TIẾNG VIỆT CHUẨN (6 thanh điệu, nhấn mạnh L/N, Tr/Ch, Hỏi/Ngã)
// =========================================================================
KidOS.VIET_VOCAB = [
  // Xe cộ
  { id: 'vn1', word: 'Xe lửa', emoji: '🚂', category: 'Xe cộ', focus: 'L/N + Hỏi', color: 'bg-rose-100 border-rose-300' },
  { id: 'vn2', word: 'Xe tải', emoji: '🚚', category: 'Xe cộ', focus: 'Thanh Hỏi', color: 'bg-amber-100 border-amber-300' },
  { id: 'vn3', word: 'Xe cứu hỏa', emoji: '🚒', category: 'Xe cộ', focus: 'Thanh Hỏi', color: 'bg-red-100 border-red-300' },
  { id: 'vn4', word: 'Xe trộn bê tông', emoji: '🚛', category: 'Xe cộ', focus: 'Tr/Ch', color: 'bg-orange-100 border-orange-300' },
  // Động vật
  { id: 'vn5', word: 'Con trâu', emoji: '🐃', category: 'Động vật', focus: 'Tr/Ch', color: 'bg-emerald-100 border-emerald-300' },
  { id: 'vn6', word: 'Chú chó', emoji: '🐶', category: 'Động vật', focus: 'Tr/Ch', color: 'bg-sky-100 border-sky-300' },
  { id: 'vn7', word: 'Con lợn', emoji: '🐷', category: 'Động vật', focus: 'L/N', color: 'bg-pink-100 border-pink-300' },
  { id: 'vn8', word: 'Con ngỗng', emoji: '🦢', category: 'Động vật', focus: 'Thanh Ngã', color: 'bg-teal-100 border-teal-300' },
  // Hoa quả
  { id: 'vn9', word: 'Quả na', emoji: '🍈', category: 'Hoa quả', focus: 'L/N + Hỏi', color: 'bg-lime-100 border-lime-300' },
  { id: 'vn10', word: 'Quả chuối', emoji: '🍌', category: 'Hoa quả', focus: 'Tr/Ch', color: 'bg-yellow-100 border-yellow-300' },
  { id: 'vn11', word: 'Quả bưởi', emoji: '🍊', category: 'Hoa quả', focus: 'Thanh Hỏi', color: 'bg-amber-100 border-amber-300' },
  { id: 'vn12', word: 'Quả nhãn', emoji: '🫐', category: 'Hoa quả', focus: 'Thanh Ngã', color: 'bg-indigo-100 border-indigo-300' },
];

// =========================================================================
// HỘP ĐỒNG DAO 4 CHỮ THEO NHỊP
// =========================================================================
KidOS.DONG_DAO = [
  {
    id: 'dd1',
    title: 'Chi chi chành chành',
    emoji: '🖐️',
    color: 'from-amber-100 to-orange-100 border-amber-300',
    lines: [
      'Chi chi chành chành',
      'Cái đanh thổi lửa',
      'Con ngựa đứt cương',
      'Ba vương ngũ đế',
      'Chấp chế đi tìm',
      'Ù à ù ập!',
    ],
  },
  {
    id: 'dd2',
    title: 'Dung dăng dung dẻ',
    emoji: '🧒',
    color: 'from-emerald-100 to-teal-100 border-emerald-300',
    lines: [
      'Dung dăng dung dẻ',
      'Dắt trẻ đi chơi',
      'Đến cổng nhà trời',
      'Lạy cậu lạy mợ',
      'Cho cháu về quê',
      'Cho dê đi học!',
    ],
  },
  {
    id: 'dd3',
    title: 'Nu na nu nống',
    emoji: '🦶',
    color: 'from-sky-100 to-indigo-100 border-sky-300',
    lines: [
      'Nu na nu nống',
      'Đánh trống phất cờ',
      'Mở cuộc thi đua',
      'Chân ai sạch sẽ',
      'Gót đỏ hồng hào',
      'Không bẩn tí nào!',
    ],
  },
  {
    id: 'dd4',
    title: 'Kéo cưa lừa xẻ',
    emoji: '⚒️',
    color: 'from-rose-100 to-pink-100 border-rose-300',
    lines: [
      'Kéo cưa lừa xẻ',
      'Ông thợ nào khỏe',
      'Về ăn cơm vua',
      'Ông thợ nào thua',
      'Về bú tí mẹ!',
    ],
  },
];

// =========================================================================
// BỘ 30 TỪ LÕI TIẾNG ANH (Tắm âm & Âm cuối /s/, /t/, /k/, /p/, /d/)
// =========================================================================
KidOS.ENGLISH_30 = [
  // 10 Xe cộ (XeCo)
  { id: 'en1', word: 'Truck', ending: 'k', ipa: '/trʌk/ (bật /k/)', vi: 'Xe tải', emoji: '🚚', tag: 'XeCo', sound: 'horn' },
  { id: 'en2', word: 'Bus', ending: 's', ipa: '/bʌs/ (xì /s/)', vi: 'Xe buýt', emoji: '🚌', tag: 'XeCo', sound: 'horn' },
  { id: 'en3', word: 'Boat', ending: 't', ipa: '/boʊt/ (bật /t/)', vi: 'Thuyền', emoji: '⛵', tag: 'XeCo', sound: 'horn' },
  { id: 'en4', word: 'Ship', ending: 'p', ipa: '/ʃɪp/ (bật /p/)', vi: 'Tàu thủy', emoji: '🚢', tag: 'XeCo', sound: 'horn' },
  { id: 'en5', word: 'Train', ending: 'n', ipa: '/treɪn/ (ngân /n/)', vi: 'Tàu hỏa', emoji: '🚂', tag: 'XeCo', sound: 'train' },
  { id: 'en6', word: 'Bike', ending: 'k', ipa: '/baɪk/ (bật /k/)', vi: 'Xe đạp', emoji: '🚲', tag: 'XeCo', sound: 'bell' },
  { id: 'en7', word: 'Jet', ending: 't', ipa: '/dʒet/ (bật /t/)', vi: 'Máy bay phản lực', emoji: '✈️', tag: 'XeCo', sound: 'whoosh' },
  { id: 'en8', word: 'Jeep', ending: 'p', ipa: '/dʒiːp/ (bật /p/)', vi: 'Xe Jeep', emoji: '🚙', tag: 'XeCo', sound: 'horn' },
  { id: 'en9', word: 'Cart', ending: 't', ipa: '/kɑːrt/ (bật /t/)', vi: 'Xe đẩy', emoji: '🛒', tag: 'XeCo', sound: 'bell' },
  { id: 'en10', word: 'Sled', ending: 'd', ipa: '/sled/ (bật /d/)', vi: 'Xe trượt tuyết', emoji: '🛷', tag: 'XeCo', sound: 'whoosh' },
  // 10 Động vật (DongVat)
  { id: 'en11', word: 'Cat', ending: 't', ipa: '/kæt/ (bật /t/)', vi: 'Con mèo', emoji: '🐱', tag: 'DongVat', sound: 'cat' },
  { id: 'en12', word: 'Dog', ending: 'g', ipa: '/dɔːɡ/ (bật /g/)', vi: 'Con chó', emoji: '🐶', tag: 'DongVat', sound: 'dog' },
  { id: 'en13', word: 'Duck', ending: 'k', ipa: '/dʌk/ (bật /k/)', vi: 'Con vịt', emoji: '🦆', tag: 'DongVat', sound: 'duck' },
  { id: 'en14', word: 'Pig', ending: 'g', ipa: '/pɪɡ/ (bật /g/)', vi: 'Con lợn', emoji: '🐷', tag: 'DongVat', sound: 'pig' },
  { id: 'en15', word: 'Bird', ending: 'd', ipa: '/bɜːrd/ (bật /d/)', vi: 'Con chim', emoji: '🐦', tag: 'DongVat', sound: 'bird' },
  { id: 'en16', word: 'Goat', ending: 't', ipa: '/ɡoʊt/ (bật /t/)', vi: 'Con dê', emoji: '🐐', tag: 'DongVat', sound: 'goat' },
  { id: 'en17', word: 'Sheep', ending: 'p', ipa: '/ʃiːp/ (bật /p/)', vi: 'Con cừu', emoji: '🐑', tag: 'DongVat', sound: 'sheep' },
  { id: 'en18', word: 'Mouse', ending: 's', ipa: '/maʊs/ (xì /s/)', vi: 'Con chuột', emoji: '🐭', tag: 'DongVat', sound: 'squeak' },
  { id: 'en19', word: 'Frog', ending: 'g', ipa: '/frɔːɡ/ (bật /g/)', vi: 'Con ếch', emoji: '🐸', tag: 'DongVat', sound: 'frog' },
  { id: 'en20', word: 'Crab', ending: 'b', ipa: '/kræb/ (bật /b/)', vi: 'Con cua', emoji: '🦀', tag: 'DongVat', sound: 'pop' },
  // 10 Hành động (HanhDong)
  { id: 'en21', word: 'Jump', ending: 'p', ipa: '/dʒʌmp/ (bật /p/)', vi: 'Nhảy lên', emoji: '🦘', tag: 'HanhDong', sound: 'boing' },
  { id: 'en22', word: 'Clap', ending: 'p', ipa: '/klæp/ (bật /p/)', vi: 'Vỗ tay', emoji: '👏', tag: 'HanhDong', sound: 'clap' },
  { id: 'en23', word: 'Stop', ending: 'p', ipa: '/stɑːp/ (bật /p/)', vi: 'Dừng lại', emoji: '🛑', tag: 'HanhDong', sound: 'bell' },
  { id: 'en24', word: 'Sit', ending: 't', ipa: '/sɪt/ (bật /t/)', vi: 'Ngồi xuống', emoji: '🪑', tag: 'HanhDong', sound: 'pop' },
  { id: 'en25', word: 'Stand', ending: 'd', ipa: '/stænd/ (bật /d/)', vi: 'Đứng lên', emoji: '🧍', tag: 'HanhDong', sound: 'whoosh' },
  { id: 'en26', word: 'Kick', ending: 'k', ipa: '/kɪk/ (bật /k/)', vi: 'Đá bóng', emoji: '⚽', tag: 'HanhDong', sound: 'boing' },
  { id: 'en27', word: 'Eat', ending: 't', ipa: '/iːt/ (bật /t/)', vi: 'Ăn', emoji: '🍽️', tag: 'HanhDong', sound: 'pop' },
  { id: 'en28', word: 'Sleep', ending: 'p', ipa: '/sliːp/ (bật /p/)', vi: 'Đi ngủ', emoji: '😴', tag: 'HanhDong', sound: 'chime' },
  { id: 'en29', word: 'Kiss', ending: 's', ipa: '/kɪs/ (xì /s/)', vi: 'Hôn', emoji: '😘', tag: 'HanhDong', sound: 'pop' },
  { id: 'en30', word: 'Read', ending: 'd', ipa: '/riːd/ (bật /d/)', vi: 'Đọc sách', emoji: '📖', tag: 'HanhDong', sound: 'chime' },
];

// =========================================================================
// GAME DATA (PHÂN LOẠI & BẢNG VẼ)
// =========================================================================
KidOS.SORT_SETS = [
  {
    id: 'vehicles_animals',
    title: 'Xe công trường hay Động vật?',
    leftGroup: { id: 'vehicle', label: 'Xe công trường', emoji: '🚜', color: 'bg-amber-100 border-amber-400 text-amber-900' },
    rightGroup: { id: 'animal', label: 'Động vật', emoji: '🦁', color: 'bg-emerald-100 border-emerald-400 text-emerald-900' },
    items: [
      { id: 's1', name: 'Xe múc', emoji: '🚜', group: 'vehicle' },
      { id: 's2', name: 'Xe tải', emoji: '🚚', group: 'vehicle' },
      { id: 's3', name: 'Cần cẩu', emoji: '🏗️', group: 'vehicle' },
      { id: 's4', name: 'Con sư tử', emoji: '🦁', group: 'animal' },
      { id: 's5', name: 'Con voi', emoji: '🐘', group: 'animal' },
      { id: 's6', name: 'Con hổ', emoji: '🐯', group: 'animal' },
    ],
  },
  {
    id: 'colors',
    title: 'Màu Đỏ hay Màu Xanh?',
    leftGroup: { id: 'red', label: 'Màu Đỏ', emoji: '🔴', color: 'bg-rose-100 border-rose-400 text-rose-900' },
    rightGroup: { id: 'blue', label: 'Màu Xanh', emoji: '🔵', color: 'bg-sky-100 border-sky-400 text-sky-900' },
    items: [
      { id: 'c1', name: 'Quả táo đỏ', emoji: '🍎', group: 'red' },
      { id: 'c2', name: 'Quả dâu tây', emoji: '🍓', group: 'red' },
      { id: 'c3', name: 'Xe cứu hỏa', emoji: '🚒', group: 'red' },
      { id: 'c4', name: 'Cá voi xanh', emoji: '🐳', group: 'blue' },
      { id: 'c5', name: 'Quả việt quất', emoji: '🫐', group: 'blue' },
      { id: 'c6', name: 'Giọt nước', emoji: '💧', group: 'blue' },
    ],
  },
  {
    id: 'shapes',
    title: 'Hình Tròn hay Hình Vuông?',
    leftGroup: { id: 'circle', label: 'Hình Tròn', emoji: '⭕', color: 'bg-purple-100 border-purple-400 text-purple-900' },
    rightGroup: { id: 'square', label: 'Hình Vuông', emoji: '🟧', color: 'bg-orange-100 border-orange-400 text-orange-900' },
    items: [
      { id: 'h1', name: 'Quả bóng', emoji: '⚽', group: 'circle' },
      { id: 'h2', name: 'Mặt trời', emoji: '☀️', group: 'circle' },
      { id: 'h3', name: 'Bánh xe', emoji: '🍩', group: 'circle' },
      { id: 'h4', name: 'Hộp quà', emoji: '🎁', group: 'square' },
      { id: 'h5', name: 'Xúc xắc', emoji: '🎲', group: 'square' },
      { id: 'h6', name: 'Bức tranh', emoji: '🖼️', group: 'square' },
    ],
  },
];

KidOS.DRAW_COLORS = [
  { hex: '#EF4444', vi: 'Màu đỏ', en: 'Red' },
  { hex: '#F59E0B', vi: 'Màu vàng', en: 'Yellow' },
  { hex: '#10B981', vi: 'Màu xanh lá', en: 'Green' },
  { hex: '#3B82F6', vi: 'Màu xanh dương', en: 'Blue' },
  { hex: '#8B5CF6', vi: 'Màu tím', en: 'Purple' },
  { hex: '#EC4899', vi: 'Màu hồng', en: 'Pink' },
  { hex: '#1E293B', vi: 'Màu đen', en: 'Black' },
];
