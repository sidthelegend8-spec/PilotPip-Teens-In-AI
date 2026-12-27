import { afterEach, beforeEach, expect, test, vi } from "vitest";

let clips;
beforeEach(async () => {
  vi.resetModules();
  clips = await import("../clips");
  let n = 0;
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:${++n}`);
});
afterEach(() => vi.restoreAllMocks() && vi.unstubAllGlobals());

const answer = (ok = true) => vi.fn(async () => ({ ok, blob: async () => new Blob(["sound"]) }));

test("a kept clip plays from memory, with no network at that moment", async () => {
  vi.stubGlobal("fetch", answer());
  await clips.keepClips(["/radio/a.mp3", "/radio/b.mp3"]);
  expect(clips.clipAddress("/radio/a.mp3")).toBe("blob:1");
  expect(clips.clipAddress("/radio/b.mp3")).toBe("blob:2");
});

test("a clip that is not here yet still plays from the site", async () => {
  vi.stubGlobal("fetch", () => new Promise(() => {}));
  clips.keepClips(["/radio/a.mp3"]);
  expect(clips.clipAddress("/radio/a.mp3")).toBe("/radio/a.mp3");
  expect(clips.clipAddress("/radio/never-asked.mp3")).toBe("/radio/never-asked.mp3");
});

test("each clip is fetched once, however often it is asked for", async () => {
  const fetch = answer();
  vi.stubGlobal("fetch", fetch);
  await Promise.all([clips.keepClips(["/radio/a.mp3", "/radio/a.mp3"]), clips.keepClips(["/radio/a.mp3"])]);
  await clips.keepClips(["/radio/a.mp3"]);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test.each([
  ["no connection", vi.fn(async () => { throw new TypeError("offline"); })],
  ["a missing file", answer(false)],
])("after %s nothing breaks, and the next try can work", async (_, broken) => {
  vi.stubGlobal("fetch", broken);
  await clips.keepClips(["/radio/a.mp3"]);
  expect(clips.clipAddress("/radio/a.mp3")).toBe("/radio/a.mp3");
  vi.stubGlobal("fetch", answer());
  await clips.keepClips(["/radio/a.mp3"]);
  expect(clips.clipAddress("/radio/a.mp3")).toBe("blob:1");
});
