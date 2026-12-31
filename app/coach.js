/* What the trainer tells the learner, decided here without the page or the simulator, so it can be checked on its own.
   Rule: say what can be seen. Never say that an action is safe. */

/* Where the needle tip is in the image. crossing is the result of needleCrossing(), or null. short fits on the image, text goes in the needle panel. */
function tipState({plane,crossing,seen}){
  const SEEN={state:'seen',short:'Tip in view',text:'Tip in view. Check what lies ahead of it.'},OFF={state:'off',short:'Tip not in the beam',text:'Tip not in the beam. Slide or fan the probe toward the needle.'};
  if(plane==='in') return seen?SEEN:{state:'off',short:'Tip not in view',text:'Tip not in view. Stop, then fan or slide the probe until you see it.'};
  if(!crossing||!crossing.inSeg) return OFF;
  if(crossing.past<=.16) return crossing.tipInBeam===false?OFF:SEEN;
  if(crossing.shaftIn===false) return OFF;
  const mm=Math.round(crossing.past*10);
  return {state:'shaft',short:`Shaft in view. Tip ${mm} mm deeper`,text:`You are seeing the shaft. The tip is ${mm} mm deeper. Slide the probe ahead.`}; }

/* The one needle button to highlight, or null. Test mode gives no hints. ahead: the target vessel is the next thing on the needle's line. */
function primaryAction({exam,step,wire,confirmed,fault,inTarget,inVessel,len,press,tip,ahead}){
  if(exam) return null;
  if(wire) return confirmed?null:'confirm';
  if(fault) return fault.kind==='lung'||fault.kind==='art'?'out':'back';
  if(inTarget) return 'wire';
  if(inVessel||step<2) return null;
  if(len<.05) return press<.3?'fwd':null;
  return tip==='seen'&&ahead?'fwd':null; }

/* A needle mistake that stays on screen until it is corrected. len is how deep the needle was, in cm. */
const FAULTS={
  lung:{short:()=>'Pleura crossed',text:()=>'The tip has crossed the pleura. In a patient this can cause a pneumothorax. Withdraw.'},
  art:{short:()=>'Wrong artery',text:n=>`Artery punctured: ${n}. Withdraw and hold pressure.`},
  post:{short:()=>'Through the back wall',text:()=>'You have gone through the back wall. Withdraw slowly until blood returns.'},
  nerve:{short:()=>'Touching a nerve',text:()=>'The tip is touching a nerve. The patient reports a shooting pain. Withdraw.'},
  hard:{short:n=>`Hit ${n}`,text:n=>`The needle has hit ${n}. Withdraw and change direction.`}};
function newFault(kind,len,name=''){ return {kind,len,short:FAULTS[kind].short(name),text:FAULTS[kind].text(name)}; }
function faultDone(f,{len,inTarget}){
  if(len<.05) return true;
  if(f.kind==='post') return !!inTarget;
  return (f.kind==='nerve'||f.kind==='hard')&&f.len-len>=.3-1e-9; }
function worstFault(list){ return Object.keys(FAULTS).map(k=>list.find(f=>f.kind===k)).find(Boolean)||null; }

/* Mistakes in this attempt, in words. Empty when there are none. */
function tally(s){ const parts=[['lung','pleura punctured'],['art','artery punctured'],['post','back wall punctured'],['nerve','nerve touched'],['bone','bone or windpipe hit']].filter(([k])=>s[k]).map(([k,t])=>`${t} ${s[k]===1?'once':s[k]+' times'}`);
  return parts.length?`This attempt: ${parts.join(', ')}.`:''; }

/* A lesson counts as finished only when no step was skipped. A wrong answer that was put right does not matter. */
function lessonResult({skips}){ return skips?'viewed':'done'; }

/* The one thing to work on next: needle mistakes first, then the first lesson not finished. lines are the saved line placements. */
function nextAdvice({modules,done,lines}){
  if(lines.some(r=>r.art>0)) return 'Work on: artery punctures. Check that the vein flattens, and keep the tip in view.';
  if(lines.some(r=>r.post>0)) return 'Work on: back wall punctures. Try the tip-track drill in a short-axis line lesson.';
  if(lines.some(r=>r.vis!=null&&r.vis<65)) return 'Work on: keeping the tip in view. It was in view for less than 65% of an advance.';
  const next=modules.find(m=>!done[m.id]);
  return next?`Next: ${next.title}.`:'All lessons finished. Keep in practice with mystery patients in Test mode.'; }
