"use client";

import { useEffect } from "react";
import { Check, Square, Volume2 } from "@/components/icons";
import { useSpeaker } from "@/components/radio/use-speaker";
import { Button } from "@/components/ui/Button";
import { EXAMPLE_CALL } from "@/content/example";
import { keepClips } from "@/lib/radio/clips";

/** A finished call, to see and hear what this app does before trying it. */
export function HeroCall() {
  const { tower, pilot, heard, marks } = EXAMPLE_CALL;
  const speaker = useSpeaker();
  useEffect(() => {
    keepClips([tower.clip, pilot.clip]);
  }, [tower.clip, pilot.clip]);
  const line = (clip) => `transition-colors motion-reduce:transition-none ${speaker.playing === clip ? "text-link" : ""}`;
  return (
    <figure className="grid gap-4 rounded-card bg-card p-5 shadow-lift sm:p-6">
      <figcaption className="flex items-center justify-between gap-3">
        <span className="font-semibold">A call from our test</span>
        <Button look="secondary" size="sm" onClick={() => (speaker.playing ? speaker.stop() : speaker.play(tower.clip, pilot.clip))}>
          {speaker.playing ? <Square className="h-4 w-4" /> : <Volume2 />} {speaker.playing ? "Stop" : "Listen"}
        </Button>
      </figcaption>
      <dl className="grid gap-3 leading-snug">
        <div>
          <dt className="text-sm text-muted">The tower says</dt>
          <dd className={line(tower.clip)}>{tower.text}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">You say</dt>
          <dd className={line(pilot.clip)}>{pilot.text}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">The AI writes down</dt>
          <dd className="font-mono text-[0.95rem] text-soft">{heard}</dd>
        </div>
      </dl>
      <ul className="grid gap-2 border-t border-hair pt-4">
        {marks.map(([phrase, text]) => (
          <li key={phrase} className="flex items-start gap-3 leading-snug">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-chip bg-good text-on-good">
              <Check className="h-3.5 w-3.5" />
            </span>
            <span className="text-soft">
              <strong className="font-semibold text-ink">{phrase}.</strong> {text}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
