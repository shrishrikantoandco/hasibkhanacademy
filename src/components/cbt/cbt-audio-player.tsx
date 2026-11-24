"use client";

import * as React from "react";
import { Play, Pause, Volume2, AlertCircle, RotateCcw } from "lucide-react";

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

  // Load playCount from sessionStorage so refreshes preserve play limit
  React.useEffect(() => {
    try {
      const stored = sessionStorage.getItem(`cbt_audio_${questionId}`);
      if (stored) {
        setPlayCount(parseInt(stored, 10) || 0);
      }
    } catch {
      // ignore
    }
  }, [questionId]);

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
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div className="p-4 rounded-2xl border border-slate-700 bg-slate-900/90 text-slate-100 shadow-md space-y-3">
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
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePlayToggle}
            disabled={hasReachedLimit || error}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md ${
              hasReachedLimit
                ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                : isPlaying
                ? "bg-amber-500 text-black hover:bg-amber-400"
                : "bg-emerald-500 text-white hover:bg-emerald-400"
            }`}
            title={hasReachedLimit ? "Play limit reached" : isPlaying ? "Pause" : "Play Audio"}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          <div>
            <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-emerald-400" />
              <span>聴解音声 (Listening Audio)</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
              {duration > 0
                ? `${formatSeconds(currentTime)} / ${formatSeconds(duration)}`
                : "Audio ready"}
            </div>
          </div>
        </div>

        {/* Prometric Play Limit Badge */}
        <div className="flex items-center gap-2">
          <div
            className={`px-3 py-1 rounded-full text-xs font-bold border ${
              hasReachedLimit
                ? "bg-rose-950/40 text-rose-400 border-rose-800"
                : playCount > 0
                ? "bg-amber-950/40 text-amber-400 border-amber-800"
                : "bg-emerald-950/40 text-emerald-400 border-emerald-800"
            }`}
          >
            再生回数: {playCount} / {maxPlays} 回
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
        <div
          className="bg-emerald-500 h-full transition-all duration-200"
          style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
        />
      </div>

      {hasReachedLimit && (
        <div className="flex items-center gap-1.5 text-[11px] text-rose-400 font-semibold bg-rose-950/30 p-2 rounded-lg border border-rose-900/50">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>এই প্রশ্নের অডিও সর্বোচ্চ ২ বার শোনার সীমা শেষ হয়েছে। (Play limit reached: 2/2)</span>
        </div>
      )}
    </div>
  );
}
