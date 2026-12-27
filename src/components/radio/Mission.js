"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Volume2, VolumeX } from "@/components/icons";
import { RadioScene } from "@/components/lab/RadioScene";
import { Button } from "@/components/ui/Button";
import { Meter } from "@/components/ui/Meter";
import { logbook } from "@/components/use-logbook";
import { useRadio } from "@/components/voice/use-radio";
import { callText, modelText } from "@/lib/radio/check";
import { keepClips } from "@/lib/radio/clips";
import { missionStep, startMission, triesLabel } from "@/lib/radio/session";
import { Marks } from "./Marks";
import { PhraseBank } from "./PhraseBank";
import { Talk } from "./Talk";
import { Transmission } from "./Transmission";
import { useSpeaker } from "./use-speaker";

const lineClip = (id) => `/radio/${id}.mp3`;
const callClip = (mission, exchange) => `/radio/call-${mission.id}-${exchange.id}.mp3`;
const isSilent = (exchange) => exchange.phrases.some((p) => p.silent && p.id === exchange.model[0]);

/** One radio mission, call by call. `lines` holds what the controllers say, `next` is the mission after this one. */
export function Mission({ mission, lines, next }) {
  const speaker = useSpeaker();
  const { power } = useRadio();
  const [state, setState] = useState(startMission);
  const [soundOn, setSoundOn] = useState(true);
  const [phrasesOpen, setPhrasesOpen] = useState(false);
  const [spoken, setSpoken] = useState(false); // was the last call said, or tapped?
  const [misheard, setMisheard] = useState(0);
  const exchange = mission.exchanges[state.index];
  const passed = Boolean(state.result?.passed);

  useEffect(() => {
    const calls = mission.exchanges.filter((e) => !isSilent(e)).map((e) => callClip(mission, e));
    keepClips([...Object.keys(lines).map(lineClip), ...calls]);
  }, [mission, lines]);

  // After each step the screen moves to what is new, and so does the keyboard.
  const heading = useRef(null);
  const outcome = useRef(null);
  const goTo = useRef(null);
  useEffect(() => {
    const target = goTo.current?.current;
    goTo.current = null;
    if (!target) return;
    target.focus({ preventScroll: true });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ block: target === heading.current ? "start" : "nearest", behavior: calm ? "auto" : "smooth" });
  }, [state]);

  const say = (...clips) => soundOn && clips.length > 0 && speaker.play(...clips);

  const transmit = (before, how) => {
    const after = missionStep(mission, before, { type: "transmit" });
    const { result } = after;
    if (before.tries === 0 && !before.shown) logbook.addCall({ mission: mission.id, call: exchange.id, right: result.passed, good: result.good, missed: result.missed, how });
    goTo.current = outcome;
    setSpoken(how === "voice");
    setState(after);
    speaker.stop();
    if (result.reply) say(lineClip(result.reply));
  };

  const takeBack = () => {
    if (state.tries === 1) logbook.takeBack(mission.id, exchange.id);
    goTo.current = heading;
    setMisheard((n) => n + 1);
    setState(missionStep(mission, state, { type: "undo" }));
    speaker.stop();
  };

  const goOn = () => {
    const after = missionStep(mission, state, { type: "next" });
    goTo.current = heading;
    setPhrasesOpen(false);
    setState(after);
    speaker.stop();
    if (after.done) logbook.finish("missions", mission.id);
    else say(...mission.exchanges[after.index].hear.map(lineClip));
  };

  if (state.done) return <MissionDone mission={mission} log={state.log} next={next} speaker={speaker} headingRef={heading} onAgain={() => setState(startMission())} />;

  const reply = state.result?.reply && lines[state.result.reply];
  const complete = modelText(exchange);
  const showPhrases = phrasesOpen || power !== "on" || isSilent(exchange);

  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-4">
        <Meter value={state.index + (passed ? 1 : 0)} max={mission.exchanges.length} label="Calls made" className="flex-1" />
        <button
          type="button"
          aria-pressed={soundOn}
          onClick={() => {
            if (soundOn) speaker.stop();
            setSoundOn(!soundOn);
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-button px-3 text-sm font-semibold hover:bg-key"
        >
          {soundOn ? <Volume2 /> : <VolumeX />} Sound {soundOn ? "on" : "off"}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
        <section aria-labelledby="where" className="grid content-start gap-4">
          <h2 id="where" ref={heading} tabIndex={-1} className="scroll-mt-6 text-lg font-semibold text-soft outline-none">
            Call {state.index + 1} of {mission.exchanges.length}
          </h2>
          <RadioScene scene={exchange.scene} />
          <p className="text-lg leading-relaxed">{exchange.situation}</p>
          {exchange.hear.map((id) => (
            <Transmission key={id} who={lines[id].who} text={lines[id].text} clip={lineClip(id)} speaker={speaker} />
          ))}
        </section>

        <section aria-labelledby="task" className="grid content-start gap-5">
          <h2 id="task" className="text-2xl font-semibold sm:text-3xl">
            {exchange.task}
          </h2>

          {!passed && (
            <>
              <Talk
                key={`${exchange.id} ${misheard}`}
                phrases={exchange.phrases}
                sample={isSilent(exchange) ? null : callClip(mission, exchange)}
                onStart={speaker.stop}
                onCall={(ids) => transmit(missionStep(mission, state, { type: "say", ids }), "voice")}
              />
              {showPhrases ? (
                <div className="grid gap-3">
                  <p className="font-semibold text-soft">{power === "on" ? "The phrases, right and wrong ones" : "Or build the call by tapping"}</p>
                  <PhraseBank
                    phrases={exchange.phrases}
                    sent={state.sent}
                    onTap={(id) => setState(missionStep(mission, state, { type: "tap", id }))}
                    onClear={() => setState(missionStep(mission, state, { type: "clear" }))}
                    onSend={() => transmit(state, "tap")}
                  />
                </div>
              ) : (
                <Button look="ghost" size="sm" className="justify-self-start" onClick={() => setPhrasesOpen(true)}>
                  Not sure what to say? Show the phrases
                </Button>
              )}
            </>
          )}

          {state.result && (
            <div ref={outcome} tabIndex={-1} role="group" aria-label="How your call went" className="grid scroll-my-6 gap-4 border-t border-hair pt-5 outline-none">
              <p className={`text-xl font-semibold ${passed ? "text-good" : "text-bad"}`}>{passed ? "Good call" : "Not quite. Fix the call and send it again."}</p>
              <Transmission who="You" text={callText(exchange, state.result.said)} speaker={speaker} you />
              {reply && <Transmission who={reply.who} text={reply.text} clip={lineClip(state.result.reply)} speaker={speaker} />}
              {state.result.note && <p className="leading-relaxed text-soft">{state.result.note}</p>}
              <Marks marks={state.result.marks} />
              {!passed && (
                <div className="flex flex-wrap gap-3 empty:hidden">
                  {spoken && (
                    <Button look="secondary" onClick={takeBack}>
                      That&apos;s not what I said
                    </Button>
                  )}
                  {state.tries >= 2 && (
                    <Button
                      look="secondary"
                      onClick={() => {
                        goTo.current = outcome;
                        setState(missionStep(mission, state, { type: "show" }));
                      }}
                    >
                      Show me the answer
                    </Button>
                  )}
                </div>
              )}
              {passed && callText(exchange, state.result.said) !== complete && <Transmission who="A complete call" text={complete} clip={callClip(mission, exchange)} speaker={speaker} you />}
              {passed && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Button size="lg" onClick={goOn}>
                    {state.index === mission.exchanges.length - 1 ? "Finish the mission" : "Next call"} <ArrowRight />
                  </Button>
                  <p className="text-sm text-muted">Based on {exchange.source}</p>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MissionDone({ mission, log, next, speaker, headingRef, onAgain }) {
  const first = log.filter((entry) => entry.tries === 1 && !entry.shown).length;
  return (
    <div className="grid gap-6">
      <div className="max-w-2xl">
        <h2 ref={headingRef} tabIndex={-1} className="text-3xl font-semibold outline-none">
          Mission complete
        </h2>
        <p className="mt-2 text-lg leading-relaxed text-soft">
          {first} of {log.length} calls were right on the first try. Your debrief knows which parts to practice next.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" href="/debrief">
          See my debrief <ArrowRight />
        </Button>
        {next && (
          <Button size="lg" look="secondary" href={`/radio/${next.id}`}>
            Next: {next.title}
          </Button>
        )}
        <Button size="lg" look="ghost" onClick={onAgain}>
          Fly it again
        </Button>
      </div>
      <h3 className="mt-2 text-xl font-semibold">One good way to say each call</h3>
      <ol className="grid gap-3 lg:grid-cols-2">
        {mission.exchanges.map((exchange, i) => (
          <li key={exchange.id}>
            <Transmission who={`Call ${i + 1}: ${triesLabel(log[i]).toLowerCase()}`} text={modelText(exchange)} clip={isSilent(exchange) ? null : callClip(mission, exchange)} speaker={speaker} />
          </li>
        ))}
      </ol>
    </div>
  );
}
