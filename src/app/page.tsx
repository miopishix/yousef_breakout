"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  const [soundEnabled, setSoundEnabled] = useState(false);

  // 🔗 اینجا لینک خروج رو بذار
  const EXIT_URL = "https://pornhub.com"; // <-- اینو بکن آدرس سایت خودت

  // ویدیوهای مخفی فقط برای preload
  const preloadIdleRef = useRef<HTMLVideoElement | null>(null);
  const preloadHitRef = useRef<HTMLVideoElement | null>(null);

  // قبل از شروع، صفحه /game رو prefetch کن که bundle و کد بازی لود بشه
  useEffect(() => {
    router.prefetch("/game");
  }, [router]);

  const handleEnableSound = () => {
    setSoundEnabled(true);

    const idle = preloadIdleRef.current;
    const hit = preloadHitRef.current;

    // ویدیو hit رو قطع و ریست کن (فقط برای احتیاط)
    if (hit) {
      hit.pause();
      hit.currentTime = 0;
    }

    // یک لحظه idle رو play کن تا مرورگر اجازه‌ی پخش با صدا بده
    if (idle) {
      idle
        .play()
        .then(() => {
          // لازم نیست واقعاً ادامه پخش بشه، می‌تونیم متوقفش کنیم
          idle.pause();
          idle.currentTime = 0;
        })
        .catch(() => {
          // اگر مرورگر خطا داد، کاری نمی‌کنیم
        });
    }
  };

  const handleStartGame = () => {
    if (!soundEnabled) return;
    router.push("/game");
  };

  const handleExit = () => {
    // 🔁 ریدایرکت به لینک خروج
    if (typeof window !== "undefined") {
      window.location.href = EXIT_URL;
    }
  };

  return (
    <div className="relative h-screen w-screen bg-black flex items-center justify-center">
      {/* ویدیوهای مخفی برای preload شدن قبل از ورود به /game */}
      <video
        ref={preloadIdleRef}
        preload="auto"
        className="hidden"
      >
        <source src="/videos/idle.mp4" type="video/mp4" />
      </video>

      <video
        ref={preloadHitRef}
        preload="auto"
        className="hidden"
      >
        <source src="/videos/hit.mp4" type="video/mp4" />
      </video>

      {/* منوی اصلی */}
      <div className="bg-gray-900 border border-gray-700 rounded-2xl px-8 py-6 text-center shadow-2xl max-w-sm w-[90%]">
        <h1 className="text-white text-2xl mb-4">بازی یوسف</h1>
        <p className="text-gray-300 text-sm mb-6">
          اگر حرامزاده نیستی صدای بازی رو قبل از بازی کردن فعال کن
        </p>

        <button
          onClick={handleEnableSound}
          disabled={soundEnabled}
          className={`
            w-full mb-4 px-4 py-2 rounded-xl text-sm font-medium
            flex items-center justify-center gap-2
            ${
              soundEnabled
                ? "bg-gray-700 text-gray-300 cursor-default"
                : "bg-indigo-500 hover:bg-indigo-400 text-white"
            }
          `}
        >
          <span>🔊</span>
          <span>
            {soundEnabled ? "Sound enabled ✔" : "Enable sound"}
          </span>
        </button>

        <button
          onClick={handleStartGame}
          disabled={!soundEnabled}
          className={`
            w-full mb-3 px-4 py-2 rounded-xl text-sm font-medium
            ${
              soundEnabled
                ? "bg-emerald-500 hover:bg-emerald-400 text-white"
                : "bg-emerald-500/40 text-white/60 cursor-not-allowed"
            }
          `}
        >
          Start
        </button>

        <button
          onClick={handleExit}
          className="
            w-full px-4 py-2 rounded-xl text-sm font-medium
            bg-red-500/80 hover:bg-red-500 text-white
          "
        >
          Exit
        </button>
      </div>
    </div>
  );
}
