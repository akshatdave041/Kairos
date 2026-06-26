import React, { useEffect, useRef, useState } from "react";

export function VideoBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let animationFrameId: number;

    const checkTime = () => {
      if (video.duration) {
        const currentTime = video.currentTime;
        const duration = video.duration;

        // Fade in over 0.5s at the start
        if (currentTime < 0.5) {
          setOpacity(currentTime / 0.5);
        }
        // Fade out over 0.5s before the end
        else if (currentTime > duration - 0.5) {
          const timeLeft = duration - currentTime;
          setOpacity(Math.max(0, timeLeft / 0.5));
        }
        // Otherwise, full opacity
        else {
          setOpacity(1);
        }
      }
      animationFrameId = requestAnimationFrame(checkTime);
    };

    animationFrameId = requestAnimationFrame(checkTime);

    const handleEnded = () => {
      setOpacity(0);
      setTimeout(() => {
        if (video) {
          video.currentTime = 0;
          video.play().catch(err => console.log("Video play error:", err));
        }
      }, 100);
    };

    video.addEventListener("ended", handleEnded);

    // Try starting video play (muted so it works automatically)
    video.play().catch(err => console.log("Auto-play blocked or error:", err));

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (video) {
        video.removeEventListener("ended", handleEnded);
      }
    };
  }, []);

  return (
    <div 
      className="absolute z-0 pointer-events-none overflow-hidden" 
      style={{ top: "300px", left: 0, right: 0, bottom: 0 }}
    >
      <video
        ref={videoRef}
        src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_083109_283f3553-e28f-428b-a723-d639c617eb2b.mp4"
        muted
        playsInline
        className="w-full h-full object-cover transition-opacity duration-100"
        style={{ opacity }}
      />
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white via-transparent to-white" />
    </div>
  );
}
