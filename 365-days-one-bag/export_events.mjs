import fs from 'node:fs';
import { buildTimeline } from './src/timeline.js';

const { frames, audioEvents } = buildTimeline();
fs.writeFileSync('audio/events.json', JSON.stringify(audioEvents, null, 2));

const last = frames[frames.length - 1];
const endDay1 = frames[Math.round(13.49 * 30)];
const endDay30 = frames[Math.round(23.49 * 30)];
const endDay100 = frames[Math.round(34.49 * 30)];
console.log(`Day1 end:   ${endDay1.motCount} | ${endDay1.disCount} | ${endDay1.obsCount}`);
console.log(`Day30 end:  ${endDay30.motCount} | ${endDay30.disCount} | ${endDay30.obsCount}`);
console.log(`Day100 end: ${endDay100.motCount} | ${endDay100.disCount} | ${endDay100.obsCount}`);
console.log(`Day365 end: ${last.motCount} | ${last.disCount} | ${last.obsCount}`);
console.log(`Exported ${audioEvents.length} audio events to audio/events.json`);
