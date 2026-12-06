"use client";

import * as React from "react";
import { Play, Pause, Volume2, VolumeX, AlertCircle, RotateCcw } from "lucide-react";

interface CbtAudioPlayerProps {
  src: string;
  maxPlays?: number;
  questionId: string;
}

export function CbtAudioPlayer({ src, maxPlays = 2, questionId }: CbtAudioPlayerProps) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [playCount, setPlayCount] = React.useState(0);
  const [error, setError] = React.useState(false);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [volume, setVolume] = React.useState(0.9);

  // Load playCount from sessionStorage so refreshes preserve play limit
  React.useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError(false);
    try {
      const stored = sessionStorage.getItem(`cbt_audio_${questionId}`);
      setPlayCount(stored ? parseInt(stored, 10) || 0 : 0);
    } catch {
      setPlayCount(0);
    }
  }, [questionId, src]);

  React.useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const hasReachedLimit = playCount >= maxPlays;

  const handlePlayToggle = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      if (hasReachedLimit && (audioRef.current.ended || audioRef.current.currentTime === 0)) {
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
    setPlayCount((prev) => {
      const next = prev + 1;
      try {
        sessionStorage.setItem(`cbt_audio_${questionId}`, next.toString());
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
      audioRef.current.volume = volume;
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="border border-slate-400 rounded-[2px] bg-[#f8fafc] text-slate-900 p-3 space-y-2.5">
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
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handlePlayToggle}
            disabled={(hasReachedLimit && !isPlaying) || error}
            className={`h-9 px-3.5 rounded-[2px] border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              hasReachedLimit && !isPlaying
                ? "bg-slate-200 border-slate-300 text-slate-500 cursor-not-allowed"
                : isPlaying
                ? "bg-amber-600 border-amber-700 text-white hover:bg-amber-500"
                : "bg-[#6d912a] border-[#597721] text-white hover:bg-[#7aa230]"
            }`}
            title={hasReachedLimit && !isPlaying ? "Play limit reached" : isPlaying ? "Pause" : "Play Audio"}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? "Pause" : "Play"}</span>
          </button>

          <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <span>聴解音声</span>
            <span className="text-[11px] text-slate-500 font-mono">
              {error ? "Unavailable" : duration > 0 ? `${formatSeconds(currentTime)} / ${formatSeconds(duration)}` : "0:00"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" title="Volume">
            <button
              type="button"
              onClick={() => setVolume((v) => (v > 0 ? 0 : 0.9))}
              className="text-slate-600 hover:text-slate-900"
              aria-label="Toggle mute"
            >
              {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-20 accent-[#6d912a] cursor-pointer"
              aria-label="Audio volume"
            />
          </div>

          <div
            className={`px-2 py-0.5 rounded-[2px] text-[11px] font-bold border font-mono ${
              hasReachedLimit
                ? "bg-rose-50 text-rose-700 border-rose-300"
                : playCount > 0
                ? "bg-amber-50 text-amber-800 border-amber-300"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            再生回数: {playCount}/{maxPlays}
          </div>
        </div>
      </div>

      <div className="w-full bg-slate-200 h-2 rounded-[1px] overflow-hidden border border-slate-300">
        <div className="bg-[#6d912a] h-full transition-all duration-150" style={{ width: `${progressPct}%` }} />
      </div>

      {hasReachedLimit && (
        <div className="flex items-center gap-1.5 text-[11px] text-rose-700 font-semibold bg-rose-50 px-2.5 py-1.5 rounded-[2px] border border-rose-200">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>এই প্রশ্নের অডিও সর্বোচ্চ {maxPlays} বারই শোনা যাবে।</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-800 font-semibold bg-amber-50 px-2.5 py-1.5 rounded-[2px] border border-amber-200">
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Audio could not be loaded. Please continue the test.</span>
        </div>
      )}
    </div>
  );
}
