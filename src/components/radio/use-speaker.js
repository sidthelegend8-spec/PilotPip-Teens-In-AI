"use client";

import { useEffect, useRef, useState } from "react";
import { clipAddress } from "@/lib/radio/clips";

/** Plays clips one after the other. A blocked or missing clip is skipped: every line is on the screen as text too. */
export function useSpeaker() {
  const audio = useRef(null);
  const turn = useRef(0);
  const [playing, setPlaying] = useState(null);

  const stop = () => {
    turn.current++;
    audio.current?.pause();
    setPlaying(null);
  };

  const play = async (...clips) => {
    const mine = ++turn.current;
    audio.current ??= new Audio(); // one player for all, because phones only trust the one that a tap started
    const player = audio.current;
    for (const clip of clips) {
      setPlaying(clip);
      await new Promise((next) => {
        player.onended = player.onerror = next; // after stop() neither comes, and this turn just ends here
        player.src = clipAddress(clip);
        player.play().catch(next);
      });
      if (turn.current !== mine) return;
    }
    setPlaying(null);
  };

  useEffect(
    () => () => {
      turn.current++;
      audio.current?.pause();
    },
    [],
  );

  return { playing, play, stop };
}
