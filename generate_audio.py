"""
Kid-OS All-in-One v4.1 — Bộ tạo audio phát âm chuẩn (Offline MP3 - 100% Open Source)
Sử dụng Piper VITS (chạy cục bộ, không bị chặn IP):
  - Tiếng Việt: vi_VN-diemdam-medium (Giọng nam miền Bắc / Hà Nội điềm đạm, rõ chữ)
    Nguồn: https://huggingface.co/vnhellboy/vietnamese-piper-voices
  - Tiếng Anh : en_US-ryan-medium (Giọng nam Mỹ chuẩn, rõ âm cuối)
    Nguồn: https://huggingface.co/rhasspy/piper-voices

Cách chạy:
  pip install piper-tts
  (Cần có ffmpeg để nén WAV -> MP3)
  python generate_audio.py
"""

import os
import shutil
import subprocess
import sys
import urllib.request

try:
    from piper.voice import PiperVoice
    from piper.config import SynthesisConfig
except ImportError:
    try:
        from piper import PiperVoice  # older piper-tts fallback
        SynthesisConfig = None
    except ImportError:
        print("Chưa cài đặt piper-tts. Vui lòng chạy: pip install piper-tts")
        sys.exit(1)

import wave

VI_MODEL_URL = "https://huggingface.co/vnhellboy/vietnamese-piper-voices/resolve/main/vits-piper-vi_VN-diemdam-medium/vi_VN-diemdam-medium.onnx"
VI_CONFIG_URL = "https://huggingface.co/vnhellboy/vietnamese-piper-voices/resolve/main/vits-piper-vi_VN-diemdam-medium/vi_VN-diemdam-medium.onnx.json"

EN_MODEL_URL = "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/en/en_US/ryan/medium/en_US-ryan-medium.onnx"
EN_CONFIG_URL = "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/en/en_US/ryan/medium/en_US-ryan-medium.onnx.json"

VI_ITEMS = [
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
    ("color_vi_red", "Màu đỏ"),
    ("color_vi_yellow", "Màu vàng"),
    ("color_vi_green", "Màu xanh lá"),
    ("color_vi_blue", "Màu xanh dương"),
    ("color_vi_purple", "Màu tím"),
    ("color_vi_pink", "Màu hồng"),
    ("color_vi_black", "Màu đen"),
    ("veto_distance", "Lùi lại vạch vàng mới chơi tiếp được nhé!"),
    ("veto_sleep", "Xe tải đi ngủ rồi, hẹn bé ngày mai nhé!"),
    ("praise_good", "Giỏi quá!"),
]

EN_ITEMS = [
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
    ("color_en_red", "Red"),
    ("color_en_yellow", "Yellow"),
    ("color_en_green", "Green"),
    ("color_en_blue", "Blue"),
    ("color_en_purple", "Purple"),
    ("color_en_pink", "Pink"),
    ("color_en_black", "Black"),
    ("tpr_jump", "Jump!"),
    ("tpr_clap", "Clap!"),
    ("tpr_stop", "Stop!"),
    ("praise_en", "Great job!"),
]


def download_file(url: str, dest: str) -> None:
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return
    print(f"Đang tải: {url}")
    req = urllib.request.Request(url, headers={"User-Agent": "KidOS-Audio-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=180) as resp, open(dest, "wb") as out:
        shutil.copyfileobj(resp, out)


def synth_to_mp3(voice: PiperVoice, text: str, mp3_path: str, length_scale: float = 1.1) -> None:
    wav_path = mp3_path[:-4] + ".wav"
    with wave.open(wav_path, "wb") as wav_file:
        if SynthesisConfig is not None:
            cfg = SynthesisConfig(length_scale=length_scale)
            voice.synthesize_wav(text, wav_file, syn_config=cfg)
        else:
            voice.synthesize(text, wav_file, length_scale=length_scale)

    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", wav_path,
            "-codec:a", "libmp3lame",
            "-b:a", "48k",
            "-ar", "22050",
            mp3_path,
        ],
        check=True,
    )
    os.remove(wav_path)
    print(f"  [OK] {os.path.basename(mp3_path)} <- {text[:40]}")


def main() -> None:
    if not shutil.which("ffmpeg"):
        print("Không tìm thấy ffmpeg. Vui lòng cài ffmpeg trước khi chạy.")
        sys.exit(1)

    base_dir = os.path.dirname(os.path.abspath(__file__))
    models_dir = os.path.join(base_dir, ".piper_models")
    vi_dir = os.path.join(base_dir, "audio", "vi")
    en_dir = os.path.join(base_dir, "audio", "en")
    os.makedirs(models_dir, exist_ok=True)
    os.makedirs(vi_dir, exist_ok=True)
    os.makedirs(en_dir, exist_ok=True)

    vi_onnx = os.path.join(models_dir, "vi_VN-diemdam-medium.onnx")
    vi_json = vi_onnx + ".json"
    en_onnx = os.path.join(models_dir, "en_US-ryan-medium.onnx")
    en_json = en_onnx + ".json"

    download_file(VI_MODEL_URL, vi_onnx)
    download_file(VI_CONFIG_URL, vi_json)
    download_file(EN_MODEL_URL, en_onnx)
    download_file(EN_CONFIG_URL, en_json)

    print(f"\n=== Đang tạo {len(VI_ITEMS)} file Tiếng Việt (Piper vi_VN-diemdam-medium) ===")
    vi_voice = PiperVoice.load(vi_onnx, config_path=vi_json)
    for item_id, text in VI_ITEMS:
        synth_to_mp3(vi_voice, text, os.path.join(vi_dir, f"{item_id}.mp3"), length_scale=1.15)

    print(f"\n=== Đang tạo {len(EN_ITEMS)} file Tiếng Anh (Piper en_US-ryan-medium) ===")
    en_voice = PiperVoice.load(en_onnx, config_path=en_json)
    for item_id, text in EN_ITEMS:
        synth_to_mp3(en_voice, text, os.path.join(en_dir, f"{item_id}.mp3"), length_scale=1.08)

    print("\nHoàn tất! Đã tạo xong toàn bộ 67 file MP3 trong thư mục audio/vi và audio/en.")


if __name__ == "__main__":
    main()
