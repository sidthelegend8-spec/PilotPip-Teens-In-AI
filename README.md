# AeroPip

**Practice the radio call before anyone is listening.** AeroPip is one short practice flight for students who want to fly.
You load the airplane, talk to the tower out loud, and find out what to practice next. An AI on your own device hears what
you say. It is free, there is no account, and your voice never leaves your device.

**Try it: https://aeropip-teens.vercel.app**

![A radio call marked by AeroPip](src/app/opengraph-image.png)

## The problem

Talking to air traffic control scares many student pilots. You have to say the right words, in the right order, while
everyone on the frequency listens. Most people first try it in a real airplane, where every hour costs money. Teenagers who
only dream of flying have nowhere to try it at all.

AeroPip is for them: high school students, school aviation clubs, and anyone at the start of flight training.

## What it does

1. **Load.** Three flights start out unsafe. Move the people, the bags and the fuel until takeoff and landing are both inside
   the limits. Ten short lessons explain the numbers.
2. **Talk.** Six radio missions with 27 calls, from the first call to the day things go wrong. Hold the button and say the
   call. The app writes down what it heard, marks every part, and the controller answers.
3. **Debrief.** See what you keep getting wrong and where to practice it. Then ask Flare, a helper that only quotes the
   lessons, the radio guide and your own logbook.

No microphone, or a quiet classroom? Every call also works by tapping phrases.

## Test it in two minutes

1. Open the link and press **Make your first radio call**.
2. Press **Turn on voice**. This downloads the speech model once (94 MB). Allow the microphone.
3. Hold the yellow button and say: *"Cedar Valley Ground, Skyhawk Eight Four Two Bravo."*
4. Now make a mistake on purpose: say *Tower* instead of *Ground*. Then open **Debrief**.

Can't talk right now? Press **Use a sample recording**, or skip voice and tap the phrases.

## How the AI works

```
your voice -> speech model (in your browser) -> text -> our matching code -> phrases -> fixed rules -> marks
```

- **The speech model** is [Moonshine Base](https://huggingface.co/onnx-community/moonshine-base-ONNX), an open model by Useful
  Sensors. It is a neural network that turns sound into text. We did not train it. It runs with Transformers.js and ONNX
  Runtime (WebAssembly) in a Web Worker, so the page never freezes. ([worker.js](public/voice/worker.js))
- **The model knows nothing about flying.** It writes "skyhook 42 bravo" for "Skyhawk Four Two Bravo". So our own code turns
  the text and every phrase of the call into rows of sounds and finds the closest match.
  ([understand.js](src/lib/voice/understand.js), [sounds.js](src/lib/voice/sounds.js))
- **The AI never decides if you were right.** Fixed rules, written from FAA books, mark each part of the call.
  ([missions.js](src/content/radio/missions.js))
- **When the app isn't sure, it asks.** A guess is never marked as your mistake, and "That's not what I said" takes a try back.
- **Flare is a search, not a chatbot.** It finds the right passage and quotes it with a link, or says that the lessons don't
  cover it. ([src/lib/flare](src/lib/flare))

### Choosing the model

52 calls mixed with cockpit noise, on one core of a desktop computer:

| Model | Size | Right | Usual wait |
|---|---|---|---|
| **Moonshine Base (used)** | 64 MB | 49 of 52 | 0.6 s |
| Moonshine Tiny | 31 MB | 39 of 52 | 0.3 s |
| Whisper Base | 76 MB | 51 of 52 | 2.3 s |
| Whisper Tiny | 42 MB | 47 of 52 | 1.7 s |

### How well it hears

156 calls from 24 voices through the finished app. Half of them had a real mistake in them, such as the wrong runway.

| Sound | Understood | Asked again | Got wrong |
|---|---|---|---|
| Clear | 155 | 1 | 0 |
| Cockpit noise | 122 | 34 | 0 |

**Read these numbers with care.** The voices were made by a computer (Kokoro), and we set our limits on the same recordings.
Real people, strong accents and cheap microphones will do worse. That is why the app asks, and why tapping always works.

## Privacy and safety

- A recording only ever lives in the memory of your tab. The worker that hears it is not allowed to contact any other website,
  and the browser enforces that. ([next.config.mjs](next.config.mjs))
- Every piece of the model is checked against its SHA-256 fingerprint before it runs.
- No account, no tracking, no database, no cookies, no API keys. The logbook stays in your browser and can be erased.
- For learning only. The airports, call signs and airplane numbers are made up. AeroPip is not connected to or approved by the
  FAA, and it does not replace a flight instructor.

**What it can't do:** it understands the calls in its missions, not every call a pilot could make. It is in English and checks
calls the way they are made in the United States. It marks the words, not how calm or fast you say them.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer. No keys and no settings.

```bash
npm install
npm run dev     # downloads the speech model the first time (67 MB), then opens on http://localhost:3000
```

```bash
npm test        # 490 checks, no internet needed
npm run lint
npm run build
```

| Folder | What is in it |
|---|---|
| `src/app` | the pages |
| `src/components` | what you see: the radio, the loading lab, lessons, debrief, Flare |
| `src/lib/voice` | from microphone to phrases |
| `src/lib/radio` | how a call is marked |
| `src/content` | missions, radio guide, flights and lessons |
| `public/voice` | the speech worker and the program that runs the model |

## What existed before, and what is new

AeroPip is the small sister of [PilotPip](https://pilotpip.com), a full ground-school course that Siddharth Karthikeyan started
in October 2026 under the name Contrail. **PilotPip began before this hackathon. AeroPip did not.**

- **New for AeroPip:** the speech recognition, the matching code, the practice flight and its three loading puzzles, the radio
  guide, the debrief, and this app around them.
- **First built for PilotPip after December 19, 2026, and brought over:** the radio missions, the loading lab, the performance
  lessons, Flare, the look, and the pictures of Pip.
- **Older code that AeroPip needed was written again** for this app.

The older commits of PilotPip are still in this repository with their real dates, so anyone can check.

## Made with AI

Most of the code was written with [Claude](https://claude.com/claude-code) by Anthropic. Siddharth chose what to build and how
it should look, and decided what was good enough. The voices of the controller and of the sample calls are computer voices.

## Credits

- [Moonshine](https://github.com/moonshine-ai/moonshine) by Useful Sensors (MIT), as
  [ONNX files](https://huggingface.co/onnx-community/moonshine-base-ONNX) by the ONNX community
- [Transformers.js](https://github.com/huggingface/transformers.js) by Hugging Face (Apache 2.0),
  [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) by Microsoft (MIT)
- [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) voices (Apache 2.0)
- [Next.js](https://nextjs.org), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), Geist fonts by Vercel
- Radio and flying facts: the FAA's Aeronautical Information Manual, Pilot's Handbook of Aeronautical Knowledge, Weight and
  Balance Handbook and Airplane Flying Handbook, named in each lesson and in the radio guide
