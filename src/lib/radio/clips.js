/**
 * Keeps sounds in memory, so that a reply never waits for the internet. A learner talks for a while without the page
 * asking for anything, and a connection can be cut in that time without a word. Chrome then waits ten seconds before it
 * tries again, and the tower seems to say nothing.
 */
const kept = new Map(); // the clip's address on the site → its address in memory, or null while it is on its way

export const keepClips = (clips) =>
  Promise.all(
    clips.map(async (clip) => {
      if (kept.has(clip)) return;
      kept.set(clip, null);
      try {
        const answer = await fetch(clip);
        if (!answer.ok) throw new Error("missing clip");
        kept.set(clip, URL.createObjectURL(await answer.blob()));
      } catch {
        kept.delete(clip); // it still plays from the site, and the next page may try again
      }
    }),
  );

/** Where to play a clip from: memory if it is there, the site if not. */
export const clipAddress = (clip) => kept.get(clip) ?? clip;
