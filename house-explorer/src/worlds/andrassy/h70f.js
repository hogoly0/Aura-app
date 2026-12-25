// No. 70.: everything loose in the flat of the model railwayman (called once by main.js).
import { FL, flushLamps, flushPics } from './h70k.js';
import { rails, buildTrain, buildSignals, buildStations } from './h70r.js';
import { layout, desk } from './h70l.js';
export function furnish70() {
  const spots = []; rails(); buildStations(); layout(); desk(); buildTrain(buildSignals());
  flushLamps(); const h = flushPics(); void h; void FL; return { spots };
}
