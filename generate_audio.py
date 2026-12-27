"""
Kid-OS All-in-One v4.1 — Bộ tạo audio phát âm chuẩn (Offline MP3)
Sử dụng Microsoft Edge TTS (miễn phí, không cần API Key):
  - Tiếng Việt: vi-VN-NamMinhNeural (Giọng nam miền Bắc / Hà Nội chuẩn, tốc độ -15%)
  - Tiếng Anh : en-US-GuyNeural (Giọng nam Mỹ rõ âm cuối, tốc độ -10%)

Cách chạy:
  pip install edge-tts
  python generate_audio.py
"""

import asyncio
import os
import sys

try:
    import edge_tts
except ImportError:
    print("Chưa cài đặt edge-tts. Vui lòng chạy: pip install edge-tts")
    sys.exit(1)

VI_VOICE = "vi-VN-NamMinhNeural"
VI_RATE = "-15%"

EN_VOICE = "en-US-GuyNeural"
EN_RATE = "-10%"

# Danh sách đồng bộ với js/data.js & js/utils.js (KidOS.AUDIO_MAP)
VI_ITEMS = [
    # 12 từ vựng Tiếng Việt chuẩn
    ("vn1", "Xe lửa"),
    ("vn2", "Xe tải"),
    ("vn3", "Xe cứu hỏa"),
    ("vn4", "Xe trộn bê tông"),
    ("vn5", "Con trâu"),
    ("vn6", "Chú chó"),
    ("vn7", "Con lợn"),
    ("vn8", "Con ngỗng"),
    ("vn9", "Quả na"),
    ("vn10", "Quả chuối"),
    ("vn11", "Quả bưởi"),
    ("vn12", "Quả nhãn"),
    # 4 bài Đồng dao 4 chữ
    (
        "dd1",
        "Chi chi chành chành. Cái đanh thổi lửa. Con ngựa đứt cương. Ba vương ngũ đế. Chấp chế đi tìm. Ù à ù ập!",
    ),
    (
        "dd2",
        "Dung dăng dung dẻ. Dắt trẻ đi chơi. Đến cổng nhà trời. Lạy cậu lạy mợ. Cho cháu về quê. Cho dê đi học!",
    ),
    (
        "dd3",
        "Nu na nu nống. Đánh trống phất cờ. Mở cuộc thi đua. Chân ai sạch sẽ. Gót đỏ hồng hào. Không bẩn tí nào!",
    ),
    (
        "dd4",
        "Kéo cưa lừa xẻ. Ông thợ nào khỏe. Về ăn cơm vua. Ông thợ nào thua. Về bú tí mẹ!",
    ),
    # 7 màu sắc (Bảng vẽ biết nói)
    ("color_vi_red", "Màu đỏ"),
    ("color_vi_yellow", "Màu vàng"),
    ("color_vi_green", "Màu xanh lá"),
    ("color_vi_blue", "Màu xanh dương"),
    ("color_vi_purple", "Màu tím"),
    ("color_vi_pink", "Màu hồng"),
    ("color_vi_black", "Màu đen"),
    # Câu nhắc an toàn & phản hồi phổ biến
    ("veto_distance", "Lùi lại vạch vàng mới chơi tiếp được nhé!"),
    ("veto_sleep", "Xe tải đi ngủ rồi, hẹn bé ngày mai nhé!"),
    ("praise_good", "Giỏi quá!"),
]

EN_ITEMS = [
    # 30 từ lõi Tiếng Anh (Xe cộ, Động vật, Hành động)
    ("en1", "Truck"),
    ("en2", "Bus"),
    ("en3", "Boat"),
    ("en4", "Ship"),
    ("en5", "Train"),
    ("en6", "Bike"),
    ("en7", "Jet"),
    ("en8", "Jeep"),
    ("en9", "Cart"),
    ("en10", "Sled"),
    ("en11", "Cat"),
    ("en12", "Dog"),
    ("en13", "Duck"),
    ("en14", "Pig"),
    ("en15", "Bird"),
    ("en16", "Goat"),
    ("en17", "Sheep"),
    ("en18", "Mouse"),
    ("en19", "Frog"),
    ("en20", "Crab"),
    ("en21", "Jump"),
    ("en22", "Clap"),
    ("en23", "Stop"),
    ("en24", "Sit"),
    ("en25", "Stand"),
    ("en26", "Kick"),
    ("en27", "Eat"),
    ("en28", "Sleep"),
    ("en29", "Kiss"),
    ("en30", "Read"),
    # 7 màu sắc Tiếng Anh
    ("color_en_red", "Red"),
    ("color_en_yellow", "Yellow"),
    ("color_en_green", "Green"),
    ("color_en_blue", "Blue"),
    ("color_en_purple", "Purple"),
    ("color_en_pink", "Pink"),
    ("color_en_black", "Black"),
    # Câu TPR & khen ngợi
    ("tpr_jump", "Jump!"),
    ("tpr_clap", "Clap!"),
    ("tpr_stop", "Stop!"),
    ("praise_en", "Great job!"),
]


async def synth(text: str, voice: str, rate: str, out_path: str) -> None:
    communicate = edge_tts.Communicate(text, voice, rate=rate)
    await communicate.save(out_path)
    print(f"  [OK] {out_path}  <-  {text[:40]}")


async def main() -> None:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    vi_dir = os.path.join(base_dir, "audio", "vi")
    en_dir = os.path.join(base_dir, "audio", "en")
    os.makedirs(vi_dir, exist_ok=True)
    os.makedirs(en_dir, exist_ok=True)

    print(f"\n=== Đang tạo {len(VI_ITEMS)} file Tiếng Việt ({VI_VOICE}, {VI_RATE}) ===")
    for item_id, text in VI_ITEMS:
        await synth(text, VI_VOICE, VI_RATE, os.path.join(vi_dir, f"{item_id}.mp3"))

    print(f"\n=== Đang tạo {len(EN_ITEMS)} file Tiếng Anh ({EN_VOICE}, {EN_RATE}) ===")
    for item_id, text in EN_ITEMS:
        await synth(text, EN_VOICE, EN_RATE, os.path.join(en_dir, f"{item_id}.mp3"))

    print("\nHoàn tất! Đã tạo xong toàn bộ file MP3 trong thư mục audio/vi và audio/en.")
    print("Hãy tải thư mục audio/ lên GitHub Pages để Kid-OS phát giọng chuẩn offline.")


if __name__ == "__main__":
    asyncio.run(main())
