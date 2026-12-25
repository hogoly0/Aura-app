// No. 70.: everything loose in the flat of the model railwayman (called once by main.js).
import { flushLamps, flushPics } from './h70k.js';
import { rails, buildTrain, buildSignals, buildStations } from './h70r.js';
import { layout, desk } from './h70l.js';
import { hall, salon, dining, kitchen, parcel, washroom } from './h70m.js';
import { library, bedroom, luggage, bath, workshop, showcase, gateway } from './h70n.js';
export function furnish70() {
  rails(); buildStations(); layout(); desk(); buildTrain(buildSignals());
  hall(); salon(); dining(); kitchen(); washroom(); parcel(); library(); bedroom(); luggage(); bath(); workshop(); showcase(); gateway();
  flushLamps(); flushPics(); return { spots: [] };
}
