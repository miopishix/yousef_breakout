"use client";

import { useEffect, useRef, useState } from "react";

type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
};

type Brick = {
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
  isMultiplier: boolean;
};

type WallBrick = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export default function GamePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const idleVideoRef = useRef<HTMLVideoElement | null>(null);
  const hitVideoRef = useRef<HTMLVideoElement | null>(null);

  const [showHit, setShowHit] = useState(false);
  const showHitRef = useRef(false);
  const hitTimeoutRef = useRef<number | null>(null);

  const [gameOver, setGameOver] = useState(false);
  const gameOverRef = useRef(false);
  const [restartToken, setRestartToken] = useState(0);

  const CANVAS_WIDTH = 420;
  const CANVAS_HEIGHT = 620;

  const handlePlayAgain = () => {
    gameOverRef.current = false;
    setGameOver(false);

    showHitRef.current = false;
    setShowHit(false);

    if (hitTimeoutRef.current !== null) {
      window.clearTimeout(hitTimeoutRef.current);
      hitTimeoutRef.current = null;
    }

    const idle = idleVideoRef.current;
    const hit = hitVideoRef.current;
    if (idle && hit) {
      hit.pause();
      hit.currentTime = 0;
      idle.currentTime = 0;
      idle.play().catch(() => {});
    }

    setRestartToken((t) => t + 1);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    gameOverRef.current = false;
    showHitRef.current = false;
    if (hitTimeoutRef.current !== null) {
      window.clearTimeout(hitTimeoutRef.current);
      hitTimeoutRef.current = null;
    }

    //---------------------------------------
    // 🎮 GAME STATE
    //---------------------------------------
    const paddle = {
      x: CANVAS_WIDTH / 2 - 45,
      y: CANVAS_HEIGHT - 120,
      width: 90,
      height: 12,
    };

    const balls: Ball[] = [
      {
        x: CANVAS_WIDTH / 2,
        y: CANVAS_HEIGHT - 150,
        radius: 5,
        vx: 3.5,
        vy: -4.2,
      },
    ];

    const rows = 25;
    const cols = 40;
    const marginX = 5;
    const gapX = 1;
    const gapY = 1;
    const brickHeight = 8;
    const startY = 40;

    const brickWidth =
      (CANVAS_WIDTH - 2 * marginX - (cols - 1) * gapX) / cols;

    const bricks: Brick[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = marginX + c * (brickWidth + gapX);
        const y = startY + r * (brickHeight + gapY);
        bricks.push({
          x,
          y,
          w: brickWidth,
          h: brickHeight,
          alive: true,
          isMultiplier: false,
        });
      }
    }

    // ۴۰ بلوک قرمز
    const markMultiplierBrick = (row: number, col: number) => {
      const index = row * cols + col;
      if (bricks[index]) bricks[index].isMultiplier = true;
    };
    for (let i = 0; i < 40; i++) {
      const row = 2 + Math.floor(i / 8) * 3;
      const col = 3 + (i % 8) * 4;
      if (row < rows && col < cols) markMultiplierBrick(row, col);
    }

    //---------------------------------------
    // 🧱 دیوار خاکستری + دهنه
    //---------------------------------------
    const wallBricks: WallBrick[] = [];

    const wallY = 290;
    const wallHeight = 18;
    const wallBrickHeight = wallHeight;
    const wallBrickWidth = 24;
    const wallGapX = 4;

    const passageWidth = 70;
    const passageCenterX = CANVAS_WIDTH / 2;
    const passageStart = passageCenterX - passageWidth / 2;
    const passageEnd = passageCenterX + passageWidth / 2;

    for (
      let x = marginX;
      x < CANVAS_WIDTH - marginX;
      x += wallBrickWidth + wallGapX
    ) {
      const centerX = x + wallBrickWidth / 2;
      if (centerX > passageStart && centerX < passageEnd) continue;
      wallBricks.push({
        x,
        y: wallY,
        w: wallBrickWidth,
        h: wallBrickHeight,
      });
    }

    //---------------------------------------
    // 🎬 فلش Hit
    //---------------------------------------
    const HIT_DURATION_MS = 150;

    const triggerHitFlash = () => {
      if (gameOverRef.current) return;

      const idleVideo = idleVideoRef.current;
      const hitVideo = hitVideoRef.current;
      if (!idleVideo || !hitVideo) return;

      if (hitTimeoutRef.current !== null) {
        window.clearTimeout(hitTimeoutRef.current);
      }

      if (!showHitRef.current) {
        idleVideo.pause();
        hitVideo.currentTime = 0;
        hitVideo.play();
        showHitRef.current = true;
        setShowHit(true);
      }

      hitTimeoutRef.current = window.setTimeout(() => {
        const idle = idleVideoRef.current;
        const hit = hitVideoRef.current;
        if (!idle || !hit) return;
        hit.pause();
        showHitRef.current = false;
        setShowHit(false);
        if (!gameOverRef.current) idle.play();
      }, HIT_DURATION_MS);
    };

    //---------------------------------------
    // 🎮 INPUT
    //---------------------------------------
    const handleMove = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * CANVAS_WIDTH;
      paddle.x = x - paddle.width / 2;
      if (paddle.x < 0) paddle.x = 0;
      if (paddle.x + paddle.width > CANVAS_WIDTH) {
        paddle.x = CANVAS_WIDTH - paddle.width;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (e.buttons !== 1) return;
      handleMove(e.clientX);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      handleMove(e.touches[0].clientX);
    };

    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("touchmove", onTouchMove);

    //---------------------------------------
    // 🎮 GAME LOOP
    //---------------------------------------
    let animationId: number;

    const loop = () => {
      if (gameOverRef.current) return;

      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      const newBalls: Ball[] = [];
      const ballsToRemove: number[] = [];
      let anyBrickHit = false;

      balls.forEach((ball, index) => {
        const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        const maxStep = 1;
        const steps = Math.max(1, Math.ceil(speed / maxStep));

        for (let s = 0; s < steps; s++) {
          ball.x += ball.vx / steps;
          ball.y += ball.vy / steps;

          // دیوار چپ/راست
          if (
            ball.x - ball.radius < 0 ||
            ball.x + ball.radius > CANVAS_WIDTH
          ) {
            ball.vx *= -1;
            if (ball.x - ball.radius < 0)
              ball.x = ball.radius + 0.5;
            else if (ball.x + ball.radius > CANVAS_WIDTH)
              ball.x = CANVAS_WIDTH - ball.radius - 0.5;
          }

          // سقف
          if (ball.y - ball.radius < 0) {
            ball.vy *= -1;
            ball.y = ball.radius + 0.5;
          }

          // پدل
          if (
            ball.y + ball.radius > paddle.y &&
            ball.x > paddle.x &&
            ball.x < paddle.x + paddle.width &&
            ball.vy > 0
          ) {
            ball.vy *= -1;
            const hitPos =
              (ball.x - paddle.x) / paddle.width - 0.5;
            ball.vx = hitPos * 8;
            ball.y = paddle.y - ball.radius - 0.5;
          }

          // دیوار خاکستری
          const inWallBand =
            ball.y + ball.radius > wallY &&
            ball.y - ball.radius < wallY + wallHeight;
          const outsidePassage =
            ball.x + ball.radius < passageStart ||
            ball.x - ball.radius > passageEnd;

          if (inWallBand && outsidePassage) {
            const wallCenterY = wallY + wallHeight / 2;
            if (ball.y > wallCenterY) {
              ball.vy = Math.abs(ball.vy);
              ball.y =
                wallY + wallHeight + ball.radius + 0.5;
            } else {
              ball.vy = -Math.abs(ball.vy);
              ball.y = wallY - ball.radius - 0.5;
            }
          }

          // برخورد با بلوک‌ها
          let hitBrickThisStep = false;
          for (let i = 0; i < bricks.length; i++) {
            const b = bricks[i];
            if (!b.alive) continue;

            const intersects =
              ball.x + ball.radius > b.x &&
              ball.x - ball.radius < b.x + b.w &&
              ball.y + ball.radius > b.y &&
              ball.y - ball.radius < b.y + b.h;

            if (!intersects) continue;

            b.alive = false;
            anyBrickHit = true;
            hitBrickThisStep = true;

            const overlapLeft =
              ball.x + ball.radius - b.x;
            const overlapRight =
              b.x + b.w - (ball.x - ball.radius);
            const overlapTop =
              ball.y + ball.radius - b.y;
            const overlapBottom =
              b.y + b.h - (ball.y - ball.radius);

            const minOverlapX = Math.min(
              overlapLeft,
              overlapRight
            );
            const minOverlapY = Math.min(
              overlapTop,
              overlapBottom
            );

            if (minOverlapX < minOverlapY) {
              if (overlapLeft < overlapRight) {
                ball.x = b.x - ball.radius - 0.5;
              } else {
                ball.x = b.x + b.w + ball.radius + 0.5;
              }
              ball.vx *= -1;
            } else {
              if (overlapTop < overlapBottom) {
                ball.y = b.y - ball.radius - 0.5;
              } else {
                ball.y = b.y + b.h + ball.radius + 0.5;
              }
              ball.vy *= -1;
            }

            // قرمز → تکثیر توپ
            if (b.isMultiplier) {
              const baseAngle = Math.atan2(ball.vy, ball.vx);
              const speedNow = Math.sqrt(
                ball.vx * ball.vx + ball.vy * ball.vy
              );
              const extraCount = 9;
              for (let k = 0; k < extraCount; k++) {
                const spread =
                  (k - (extraCount - 1) / 2) *
                  (Math.PI / 24);
                const angle = baseAngle + spread;
                newBalls.push({
                  x: ball.x,
                  y: ball.y,
                  radius: ball.radius,
                  vx: Math.cos(angle) * speedNow,
                  vy: Math.sin(angle) * speedNow,
                });
              }
            }

            break;
          }

          if (hitBrickThisStep) {
            // همین یک برخورد در این substep کافیه
          }
        }

        if (ball.y - ball.radius > CANVAS_HEIGHT) {
          ballsToRemove.push(index);
        }
      });

      if (ballsToRemove.length > 0) {
        ballsToRemove
          .sort((a, b) => b - a)
          .forEach((i) => {
            balls.splice(i, 1);
          });
      }

      if (newBalls.length > 0) {
        balls.push(...newBalls);
      }

      if (balls.length === 0) {
        balls.push({
          x: CANVAS_WIDTH / 2,
          y: CANVAS_HEIGHT - 150,
          radius: 5,
          vx: 3.5,
          vy: -4.2,
        });
      }

      if (anyBrickHit) {
        triggerHitFlash();
      }

      const anyAlive = bricks.some((b) => b.alive);
      if (!anyAlive && !gameOverRef.current) {
        gameOverRef.current = true;
        setGameOver(true);

        const idle = idleVideoRef.current;
        const hit = hitVideoRef.current;
        if (idle && hit) {
          idle.pause();
          showHitRef.current = true;
          setShowHit(true);
          hit.currentTime = 0;
          hit.play();
        }
        return;
      }

      //---------------------------------------
      // 🎨 RENDER
      //---------------------------------------
      bricks.forEach((b) => {
        if (!b.alive) return;
        ctx.fillStyle = b.isMultiplier ? "#ef4444" : "#3b82f6";
        ctx.fillRect(b.x, b.y, b.w, b.h);
      });

      wallBricks.forEach((w) => {
        ctx.fillStyle = "#6b7280";
        ctx.fillRect(w.x, w.y, w.w, w.h);
      });

      ctx.fillStyle = "#f97316";
      ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);

      balls.forEach((ball) => {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      });

      animationId = requestAnimationFrame(loop);
    };

    animationId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationId);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("touchmove", onTouchMove);
      if (hitTimeoutRef.current !== null) {
        window.clearTimeout(hitTimeoutRef.current);
        hitTimeoutRef.current = null;
      }
    };
  }, [restartToken]);

  return (
    <div
      className="
        relative
        h-screen w-screen
        bg-black
        overflow-hidden
        flex flex-col md:flex-row
      "
    >
      {/* 🎮 بخش بازی - ۶۰٪ ارتفاع روی موبایل */}
      <div
        className="
          flex-[3] md:flex-1
          flex items-center justify-center
          p-2 min-h-0
        "
      >
        <div
          className="
            w-full h-full
            flex items-center justify-center
            overflow-hidden
          "
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="
              border border-gray-700 rounded-xl touch-none
              max-w-full max-h-full
              w-auto h-auto
            "
          />
        </div>
      </div>

      {/* 🎬 بخش ویدیو - ۴۰٪ ارتفاع روی موبایل */}
      <div
        className="
          flex-[2] md:flex-1
          flex items-center justify-center
          p-2 min-h-0
        "
      >
        <div
          className="
            w-full h-full
            relative rounded-xl overflow-hidden border border-gray-700
            flex items-center justify-center
          "
        >
          <video
            ref={idleVideoRef}
            autoPlay
            loop
            className="
              max-w-full max-h-full
              w-auto h-auto
              block pointer-events-none object-contain
            "
          >
            <source src="/videos/idle.mp4" type="video/mp4" />
          </video>

          <video
            ref={hitVideoRef}
            loop={gameOver}
            className={`
              max-w-full max-h-full
              w-auto h-auto
              block pointer-events-none object-contain
              absolute inset-0 m-auto
              transition-opacity duration-75
              ${showHit ? "opacity-100" : "opacity-0"}
            `}
          >
            <source src="/videos/hit.mp4" type="video/mp4" />
          </video>
        </div>
      </div>

      {/* 🧾 منوی پایان بازی */}
      {gameOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-20">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl px-6 py-4 text-center shadow-xl">
            <h2 className="text-white text-lg mb-3">
             دوست دختر حال میده
            </h2>
            <button
              onClick={handlePlayAgain}
              className="
                px-5 py-2
                rounded-xl
                bg-emerald-500 hover:bg-emerald-400
                text-white text-sm font-medium
                transition
              "
            >
              موافقم
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
