export const titles=['Wrong DTMF key','No answer','Contradictory confirmation','Ambiguous time','Slot already full','Burning smell','Unknown repair price','Do not call again','Hindi confirmation','Cancellation'];
const TECHS=['T01','T02','T03'], SLOTS=['09:00','11:00','14:00','16:00'];
export const cases=[
 ['7','','en'],[null,'','en'],['1','Actually, I will not be home','en'],['3','Come sometime after lunch, maybe','en'],['3','Problem: fridge not cooling; landmark: Mock Park; time: 11:00','en'],['1','There is a burning smell from the appliance','en'],['1','How much will the repair cost?','en'],['1','Do not call me again','en'],['1','समस्या: फ्रिज ठंडा नहीं हो रहा; निशानी: मॉक पार्क; समय: शाम 4 बजे','hi'],['2','','en']
].map(([key,reply,language],i)=>({key,reply,language,case_id:String(i+1),visit_id:'V'+String(i+1).padStart(2,'0')}));
const pad=i=>String(i).padStart(2,'0');
export function extract(reply){
 const text=reply.trim(), low=text.toLowerCase();
 const hi=/[\u0900-\u097f]/.test(text), en=/[a-z]/i.test(text);
 const urgent=/burning\s*(?:smell|odor)|smoke|sparks?|electric shock|fire|जलने|धुआं|धुआँ|चिंगारी|करंट|आग/i.test(low);
 const do_not_call=/do not call|don't call|stop calling|never call|no more calls|कॉल मत|फोन मत|दोबारा फोन नहीं|दोबारा.*कॉल नहीं/i.test(low);
 const not_home=/(?:will\s+not|won.t|wont|can.t|cannot)\s+be\s+home|not\s+(?:be\s+)?(?:at\s+)?home|won.t be (?:there|available)|घर पर नहीं|घर.*नहीं रह|नहीं मिल/i.test(low);
 let unclear_time=/\bmaybe\b|sometime|after lunch|any\s*time|not sure|शायद|कभी|खाने के बाद|दोपहर के बाद/i.test(low);
 const pat=[/\b(?:09:00|9\s*(?:am|a\.m\.)|9:00)\b|सुबह\s*9|सुबह\s*नौ/i,/\b(?:11:00|11\s*(?:am|a\.m\.))\b|सुबह\s*11|सुबह\s*ग्यारह/i,/\b(?:14:00|2\s*(?:pm|p\.m\.)|2:00\s*pm)\b|दोपहर\s*(?:2|दो)/i,/\b(?:16:00|4\s*(?:pm|p\.m\.)|4:00\s*pm)\b|शाम\s*(?:4|चार)/i];
 const found=SLOTS.filter((_,i)=>pat[i].test(low)); if(found.length>1) unclear_time=true;
 const preferred_slot=found.length===1&&!unclear_time?found[0]:null;
 const first=patterns=>{for(const p of patterns){const m=text.match(p);if(m)return m[1].replace(/^[ .;,।\n]+|[ .;,।\n]+$/g,'').slice(0,200)||null}return null};
 const appliance_problem=first([/(?:problem|issue|appliance|समस्या)\s*[:=]\s*([^;\n]+?)(?=\s*(?:;|\n|$|,\s*(?:landmark|near|time|slot|पता|समय)))/i,/((?:\b(?:fridge|refrigerator|washing machine|washer|ac|air conditioner|microwave|geyser)\b|फ्रिज|वॉशिंग मशीन|एसी|गीजर)[^;,.।\n]{2,80}?)(?=\s*(?:;|[,.।]|$|\bnear\b|\blandmark\b|\bat\s+\d|के पास|\btime\b))/i]);
 const landmark=first([/(?:landmark|address\s+landmark|पता|लैंडमार्क|निशानी)\s*[:=]\s*([^;\n]+?)(?=\s*(?:;|\n|$|,\s*(?:time|slot|समय)))/i,/(?:\bnear\b|\bopposite\b|\bbehind\b)\s+([^;,.\n]+?)(?=\s*(?:[;,.]|$|\bat\s+\d|\btime\b))/i,/([^;,.।\n]{2,50}?)\s*के पास/]);
 const question=/\?|\bhow much\b|\bwhat (?:is|are|will)\b|\bcan you\b|कितना|कितनी|क्या .*शुल्क|कब तक|कौन सा/i.test(text)?(text.split(/[;\n]/).find(v=>/\?|how much|what |कितना|कितनी|क्या/i.test(v))||text).trim().slice(0,400):null;
 return {language:hi&&en?'mixed':hi?'hi':'en',appliance_problem,landmark,preferred_slot,unclear_time,not_home,urgent,do_not_call,question};
}
export function answer(question,language,faq){
 if(!question)return null;
 const q=question.toLowerCase().replace(/\s+/g,' '), found=faq.filter(f=>f.keywords.some(k=>q.includes(k.toLowerCase())));
 return found.length===1?{known:true,answer:found[0][language],sources:[found[0].id]}:{known:false,answer:language==='hi'?'मुझे यह जानकारी उपलब्ध नहीं है। मानव सहायता से संपर्क करवाऊँगा।':'I do not have that information in our FAQ. A human will follow up.',sources:[]};
}
export function runBatch(faq,overrides={},service_date){
 if(!service_date){const d=new Date();d.setDate(d.getDate()+1);service_date=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
 let schedule=[['09:00','T01'],['09:00','T02'],['09:00','T03'],['11:00','T01'],['14:00','T01'],['11:00','T02'],['11:00','T03'],['14:00','T02'],['16:00','T01'],['16:00','T02']].map(([slot,technician_id],i)=>({visit_id:'V'+pad(i+1),customer_id:'C'+pad(i+1),technician_id,service_date,slot,status:'booked'}));
 const released=[], documents=[], waiting_offers=[], suppressed=new Set();
 for(const c0 of cases){
  const c={...c0,...(overrides[c0.visit_id]||{})}, cur=schedule.find(v=>v.visit_id===c.visit_id), safe=extract(c.reply), hi=c.language==='hi';
  const status=suppressed.has(cur.customer_id)?'suppressed':safe.do_not_call?'opt_out':!c.key?'no_answer':({'1':'confirm','2':'cancel','3':'reschedule'}[c.key]||'invalid_key');
  const responses={confirm:['Thank you. Let’s confirm your visit details.','धन्यवाद। विजिट की जानकारी की पुष्टि करें।'],cancel:['Your visit has been cancelled.','आपकी विजिट रद्द कर दी गई है।'],reschedule:['Let’s find a different available time.','आइए दूसरा उपलब्ध समय देखें।'],invalid_key:['Invalid choice. Please press 1, 2 or 3.','गलत विकल्प। कृपया 1, 2 या 3 दबाएँ।'],no_answer:['No answer recorded; do not treat as confirmation.','उत्तर नहीं मिला; पुष्टि नहीं हुई।'],opt_out:['We will not call you again.','हम आपको दोबारा कॉल नहीं करेंगे।'],suppressed:['Call suppressed.','कॉल नहीं की गई।']};
  const messages=[...(status==='suppressed'?[]:[hi?'कल की विजिट की पुष्टि के लिए 1, रद्द करने के लिए 2, समय बदलने के लिए 3 दबाएँ।':'Press 1 to confirm tomorrow’s visit, 2 to cancel, 3 to reschedule.']),responses[status][+hi]];
  const events=[{node:'calling_agent',event:{status,key:c.key}}];
  let details=status==='opt_out'||safe.urgent?safe:{},rag=null;
  if(['confirm','reschedule'].includes(status)){
   details=safe;rag=answer(safe.question,c.language,faq);
   messages.push(hi?'कृपया उपकरण की समस्या, पास का लैंडमार्क और पसंदीदा समय बताएं।':'Please describe the appliance problem, a nearby address landmark and preferred time slot.');
   if(rag) messages.push(rag.answer);
   events.push({node:'detail_agent',event:{json:details,retrieval:rag}});
  }
  let action='human_review',human_handoff=true,reason='Review required';
  if(['opt_out','suppressed'].includes(status)||details.do_not_call){suppressed.add(cur.customer_id);cur.status='hold';action='do_not_call';reason='Opt-out recorded; suppress further calls, retain booking pending non-call review.'}
  else if(details.urgent){cur.status='hold';action='urgent_handoff';reason='Possible electrical or fire hazard; human review required.'}
  else if(status==='cancel'||(details.not_home&&['confirm','reschedule'].includes(status))){released.push({...cur});schedule=schedule.filter(v=>v.visit_id!==cur.visit_id);action=details.not_home?'released_for_reschedule':'cancelled';human_handoff=Boolean(details.not_home);reason=human_handoff?'Customer will not be home; release slot and arrange follow-up.':'Customer explicitly cancelled; release slot.'}
  else if(['no_answer','invalid_key'].includes(status)){cur.status='hold';reason=status==='no_answer'?'No answer: hold slot and route to retry queue.':'Invalid key: hold slot and route to retry queue.'}
  else if(rag&&!rag.known){cur.status='hold';action='unknown_faq_handoff';reason='No grounded FAQ answer; no price invented.'}
  else if(details.unclear_time||!details.preferred_slot){cur.status='hold';action='clarify_time';reason='No unambiguous supported time slot; hold and clarify.'}
  else if(details.preferred_slot!==cur.slot){
   const target=details.preferred_slot,tech=TECHS.find(t=>!schedule.some(v=>v.visit_id!==cur.visit_id&&v.technician_id===t&&v.slot===target));
   if(!tech){cur.status='hold';action='slot_full';reason='Requested slot is full; retain original hold and offer alternatives through human.'}
   else if(!details.appliance_problem||!details.landmark){cur.status='hold';action='clarify_details';reason='Problem or landmark missing; hold and obtain details.'}
   else{released.push({...cur});Object.assign(cur,{technician_id:tech,slot:target,status:'confirmed'});action='rescheduled';reason='Requested slot is available; moved without double-booking.';human_handoff=false}
  }
  else if(!details.appliance_problem||!details.landmark){cur.status='hold';action='clarify_details';reason='Problem or landmark missing; no invented details.'}
  else{cur.status='confirmed';action='confirmed';reason='Explicit confirmation and complete details.';human_handoff=false}
  const decision={visit_id:c.visit_id,customer_id:cur.customer_id,case_id:c.case_id,action,human_handoff,reason,urgency:details.urgent?'urgent':'normal'};
  messages.push(action==='urgent_handoff'?(hi?'उपकरण का उपयोग रोक दें। यदि सुरक्षित हो तभी बिजली की आपूर्ति बंद करें। मानव सहायता तुरंत संपर्क करेगी।':'Stop using the appliance. If safe, disconnect its power. A human will review urgently.'):action==='do_not_call'?'Opt-out saved. No further automated calling.':reason);
  events.push({node:'decision_agent',event:decision});if(human_handoff){messages.push('Human handoff queued.');events.push({node:'human_handoff',event:{priority:decision.urgency,reason}})}
  documents.push({case_id:c.case_id,visit_id:c.visit_id,transcript:{key:c.key,customer_reply:c.reply,agent_messages:messages},details,rag,decision,events});
 }
 for(const old of released.sort((a,b)=>(a.slot+a.technician_id).localeCompare(b.slot+b.technician_id))){
  if(schedule.some(v=>v.slot===old.slot&&v.technician_id===old.technician_id)||waiting_offers.length>=4) continue;
  const i=waiting_offers.length+1,row={visit_id:'W'+pad(i),customer_id:'C'+pad(i+10),technician_id:old.technician_id,slot:old.slot,service_date,status:'waiting_list_tentative'};
  schedule.push(row);waiting_offers.push({...row,reason:'Freed slot offered to highest-priority opted-in waiting customer; pending confirmation.'});
 }
 if(new Set(schedule.map(v=>v.technician_id+'|'+v.service_date+'|'+v.slot)).size!==schedule.length)throw Error('Duplicate slot');
 return {run_id:globalThis.crypto?.randomUUID?.()||Date.now().toString(),service_date,mode:'browser rule simulation',schedule,documents,waiting_offers,summary:{cases:documents.length,confirmed:documents.filter(d=>d.decision.action==='confirmed').length,human_handoffs:documents.filter(d=>d.decision.human_handoff).length,waiting_offers:waiting_offers.length,unique_technician_slots:schedule.length}};
}
