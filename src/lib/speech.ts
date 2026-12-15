type MouthPose = 'closed' | 'parted' | 'rounded';

// Approximate the rhythm of written Swedish. A cue holds a painted mouth shape
// for a whole beat, including silent beats between phrases.
export function speechCues(text: string) {
  const cues: { pose: MouthPose; start: number }[] = [];
  let duration = 0;
  function hold(pose: MouthPose, ms: number) {
    if (cues.at(-1)?.pose !== pose) cues.push({ pose, start: duration });
    duration += ms;
  }

  hold('closed', 75);
  for (const word of text.toLocaleLowerCase('sv').split(/\s+/)) {
    if (/^[bmp]/.test(word)) hold('closed', 75);
    if (/[\p{L}\d]/u.test(word)) {
      // Keep short words connected, with a second beat for longer words.
      const vowels = word.match(/[aeiouyåäö]+/g) ?? ['e'];
      const beats = vowels.length > 1 ? [vowels[0]!, vowels.at(-1)!] : vowels;
      for (const vowel of beats) {
        const pose = /[ouyåö]/.test(vowel) ? 'rounded' : 'parted';
        if (cues.at(-1)?.pose === pose) hold('closed', 80);
        hold(pose, 125 + Math.min(word.length, 8) * 7);
      }
    }
    if (/[.!?…]$/.test(word)) hold('closed', 270);
    else if (/[,;:–—]$/.test(word)) hold('closed', 165);
    else if (/[bmp]$/.test(word)) hold('closed', 85);
  }
  hold('closed', 90);
  return { cues, duration };
}
