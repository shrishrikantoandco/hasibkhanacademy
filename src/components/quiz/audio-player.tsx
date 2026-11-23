"use client";

import * as React from "react";
import { Play, Pause, Volume2, AlertTriangle, RotateCcw } from "lucide-react";

interface AudioPlayerProps {
  src: string;
  maxPlays?: number;
}

export function AudioPlayer({ src, maxPlays = 2 }: AudioPlayerProps) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [playCount, setPlayCount] = React.useState(0);
  const [error, setError] = React.useState(false);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);

  const hasReachedLimit = playCount >= maxPlays;

  const handlePlayToggle = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      if (hasReachedLimit && audioRef.current.ended) {
        return;
      }
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setError(true);
        });
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setPlayCount((prev) => prev + 1);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] space-y-2 my-3">
      <audio
        ref={audioRef}
        src={src}
        onEnded={handleEnded}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onError={() => setError(true)}
        preload="metadata"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePlayToggle}
            disabled={hasReachedLimit || error}
            className="w-10 h-10 rounded-full bg-[var(--primary)] text-white flex items-center justify-center hover:opacity-90 disabled:opacity-40 transition-opacity"
            title={isPlaying ? "Pause" : "Play Audio"}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <div className="flex flex-col">
            <span className="text-xs font-bold text-[var(--foreground)] flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>লিসেনিং অডিও (Listening Audio)</span>
            </span>
            <span className="text-[11px] text-[var(--muted-foreground)]">
              {duration > 0 ? `${formatSeconds(currentTime)} / ${formatSeconds(duration)}` : "Audio ready"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span
            className={`px-2.5 py-1 rounded-full border ${
              hasReachedLimit
                ? "bg-[var(--primary-tint)] text-[var(--destructive)] border-[var(--destructive)]/30"
                : "bg-[var(--surface)] text-[var(--foreground)] border-[var(--border)]"
            }`}
          >
            শোনা হয়েছে: {playCount} / {maxPlays} বার
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      {duration > 0 && (
        <div className="w-full bg-[var(--border)] rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-[var(--primary)] h-full transition-all duration-150"
            style={{ width: `${(currentTime / duration) * 100}%` }}
          />
        </div>
      )}

      {error && (
        <div className="p-2.5 rounded bg-[var(--primary-tint)] text-[var(--destructive)] text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>অডিও ফাইলটি লোড করা সম্ভব হয়নি। লিঙ্কটি সঠিক কিনা বা ইন্টারনেট সংযোগ পরীক্ষা করুন।</span>
        </div>
      )}
    </div>
  );
}
