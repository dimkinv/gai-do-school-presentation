import qrcode from '../vendor/qr-live.js';
import {createMap} from './map.js?v=1';

const $=id=>document.getElementById(id);
const slide=$('class-map'), panel=$('live-panel'), info=$('map-info'), controls=$('live-buttons'), warning=$('live-warning');
const endpoint='https://gai-do-school-live.dimkinv.workers.dev';
const local=['http://127.0.0.1:8799','http://127.0.0.1:8080','http://localhost:8080'].includes(location.origin);
const canLogin=location.origin==='https://dimkinv.github.io';
const map=createMap(slide.querySelector('canvas'),$('map-labels'),choose);
const queries=['איזה נושא חזר הכי הרבה?','מה הקשר בין שני רעיונות שונים?','איזו המצאה תחבר בין שני רעיונות?','איך נבדוק אם הפתרון עובד?'];
const samples=[
  ['למידה','הכנה למבחן במשחק','יום־יום'],['הסביבה','צל בדרך לבית הספר','למידה'],
  ['תחבורה','פחות פקקים בבוקר','הסביבה'],['בריאות','שינה טובה יותר','למידה'],
  ['יום־יום','רובוט לסידור החדר',''],['חברה','היכרות עם חברים חדשים','למידה'],
  ['למידה','פחות שיעורי בית',''],['תחבורה','שביל בטוח לאופניים','בריאות'],
  ['חברה','עזרה לאנשים בודדים','בריאות'],['הסביבה','ניקוי הים מפלסטיק',''],
  ['יום־יום','קיצור התור בקפטריה','למידה'],['בריאות','תזכורת לשתות מים','יום־יום']
].map(([topic,title,link],i)=>({id:i+1,topic,title,link}));
let state={phase:'loading'},test=false,demo=false,pass='',login=false,waiting=false,offline=false;
try{test=local&&sessionStorage.getItem('classroom-rehearsal')==='yes'}catch{}
let focus='',selection=0,response=null,asking=false,epoch=0,polling=false,refresh=0;
const active=()=>deck.getCurrentSlide()===slide;
function add(parent,tag,text,cls=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
}
function button(text,fn,cls='',parent=controls){
  const b=add(parent,'button',text,cls);b.type='button';b.onclick=fn;return b;
}
function heading(line,accent){
  const h=add(panel,'h2',line);h.append(document.createElement('br'));add(h,'em',accent);
}
function clearFocus(){focus='';selection=0;response=null;asking=false}
function choose(value){
  if(waiting)return;
  if(typeof value==='string'){clearFocus();focus=value}
  else{selection=value;response=null}
  render();
}
async function post(action,extra={},signal){
  const url=local?'http://127.0.0.1:8799/host':endpoint+'/host';
  const headers={'Content-Type':'application/json'};
  if(!local)headers.Authorization='Bearer '+pass;
  const result=await fetch(url,{method:'POST',headers,body:JSON.stringify({test,action,room:state.room,...extra}),
    signal:signal||AbortSignal.timeout(action==='analyze'?26000:action==='ask'?13500:5200)});
  if(!result.ok)throw Error(String(result.status));
  return result.json();
}
function demoStart(){
  ++epoch;demo=true;login=false;clearFocus();waiting=false;offline=false;
  state={phase:'open',count:12,graph:samples};render();
}
async function sync(force=false){
  if((!local&&!pass)||demo||waiting||(!force&&polling))return;
  const id=epoch;polling=true;
  try{
    const latest=await post('state');
    if(epoch!==id)return;
    const changed=force||offline||JSON.stringify(latest)!==JSON.stringify(state);
    offline=false;login=false;
    if(changed){
      if(latest.room!==state.room)clearFocus();
      state=latest;render();
    }
  }catch(e){
    if(epoch!==id)return;
    offline=true;
    if(e.message==='403'&&!local){pass='';login=true}
    if(force)render();
    warning.textContent=e.message==='403'?'קוד המציג לא תקין או פג תוקף.':'אין חיבור לשרת. נסו שוב או עברו להדגמה.';
  }finally{polling=false}
}
async function act(action,options={}){
  if(waiting)return;
  const id=++epoch;
  const before=state;
  waiting=true;warning.textContent='';
  if(action==='analyze'){state={...state,phase:'busy'};render()}
  if(action==='ask'){asking=true;response=null;selection=0;focus='';render()}
  if(action==='next')$('next-class').disabled=true;
  try{
    const latest=await post(action,options);
    if(id!==epoch)return;
    state=latest;offline=false;clearFocus();
    if(action==='ask')response=state.answer;
    waiting=false;render();
    if(action==='next')deck.slide(0,0,-1);
    if(action==='close')deck.next();
  }catch(e){
    if(id!==epoch)return;
    state=before;waiting=false;asking=false;render();
    const msg=e.message==='409'?'הכיתה השתנתה. מרעננים…':action==='ask'?'לא התקבלה תשובה. נסו שוב או בחרו כוכב.':'הפעולה לא הושלמה. בדקו את החיבור ונסו שוב.';
    if(action==='next')$('next-class').textContent='ניסיון נוסף';
    warning.textContent=msg;
    if(action!=='ask')await sync(true);
  }finally{$('next-class').disabled=false}
}
function switchMode(rehearsal){
  try{sessionStorage.setItem('classroom-rehearsal',rehearsal?'yes':'no')}catch{}
  ++epoch;waiting=false;demo=false;test=rehearsal;clearFocus();state={phase:'loading'};render();sync(true);
}
function ready(){
  panel.className='waiting';
  heading(test?'חזרה עם':'מפת הרעיונות',test?'טלפונים':'של הכיתה');
  if(login){
    add(panel,'p','הדביקו קוד מציג פרטי מהמחשב האישי.');
    const box=add(panel,'div','','login'),field=add(box,'input','');
    field.type='password';field.placeholder='קוד מציג';field.autocomplete='off';
    const submit=()=>{pass=field.value.trim();field.value='';sync(true)};
    button('כניסה',submit,'primary',box);
    field.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')submit()};
    button('חזרה',()=>{login=false;render()});
    return;
  }
  if(local||pass){
    add(panel,'p',test?'חדר נפרד לבדיקת הסריקה והשליחה.':'כל רעיון יהפוך לכוכב. יחד נגלה מה מחבר בין הרעיונות שלכם.');
    if(offline)button('חיבור מחדש',()=>sync(true),'primary');
    else if(state.phase==='loading')button('מתחברים…',()=>{},'primary').disabled=true;
    else button(test?'פתיחת חזרה':'פתיחת הכיתה',()=>act(state.room?'restart':'open'),'primary');
    button(test?'חזרה להרצאה':'חזרה עם טלפונים',()=>switchMode(!test));
    button('הדגמה ללא רשת',demoStart,'quiet');
  }else{
    add(panel,'p','איך הופכים רעיונות שונים למפת ידע אחת?');
    button('הדגמה עם רעיונות לדוגמה',demoStart,'primary');
    if(canLogin)button('כניסת מציג',()=>{login=true;render()},'quiet');
  }
  if(!local&&pass)button('לתחילת המצגת',()=>deck.slide(0,0,-1));
  button('דילוג',()=>deck.next(),'quiet');
}
function collect(){
  const busy=state.phase==='busy';
  if(busy||demo){
    panel.className='waiting';
    heading(busy?'מה מחבר':'לכל רעיון',busy?'בין הרעיונות?':'יש כוכב');
    add(panel,'p',busy?'מחפשים נושאים וקשרים…':'כאן מופיעים רעיונות לדוגמה. אילו מהם יתחברו?');
  }else{
    heading('סרקו ושלחו','רעיון אחד');
    add(panel,'p','בלי שמות או פרטים אישיים. מצאו את הכוכב שלכם!');
    const qr=qrcode(0,'M');qr.addData(endpoint+'/#'+state.room);qr.make();
    const box=add(panel,'div','','class-code');box.innerHTML=qr.createSvgTag(9,36);
    box.querySelector('svg').setAttribute('aria-label','קוד להצטרפות לכיתה');
    add(box,'p','סרקו במצלמה של הטלפון');
  }
  if(!busy){
    button(demo?'יצירת המפה':state.configured?'יצירת המפה בעזרת AI':'יצירת מפה בסיסית',()=>{
      if(demo){state.phase='graph';render()}else act('analyze');
    },'primary').disabled=!state.count;
    if(demo)button('חזרה',()=>switchMode(test));
    else{
      if(test)button('איפוס החזרה',()=>act('restart'));
      button(test?'חזרה להרצאה':'חזרה עם טלפונים',()=>switchMode(!test),'quiet');
      button('הדגמה ללא רשת',demoStart,'quiet');
      button('סגירת הכיתה',()=>act('close'),'quiet');
    }
  }
}
function graph(){
  const items=state.graph;
  const chosen=items.find(item=>item.id===selection);
  const all=()=>{clearFocus();render()};
  if(!items.length){
    add(info,'h2','אין רעיונות להצגה');
    add(info,'p','נסו דוגמה מוכנה או המשיכו לדיון בכיתה.');
    button('הדגמה',demoStart);
  }else if(chosen){
    add(info,'h2','רעיון '+chosen.id);
    if(chosen.title)add(info,'p',chosen.title);
    add(info,'p',[chosen.topic,chosen.link].filter(Boolean).join('  ·  '),'crumbs');
    for(const topic of [chosen.topic,chosen.link].filter(Boolean))button('עוד בנושא '+topic,()=>choose(topic),'',info);
    if(!demo)button('הסתרת הרעיון',()=>act('hide',{id:selection}),'hidden-idea',info);
  }else if(focus){
    add(info,'h2',focus);
    const related=items.filter(item=>[item.topic,item.link].includes(focus));
    add(info,'p',related.length+' כוכבים קשורים לנושא הזה.','small');
    const list=add(info,'div','','examples');
    for(const idea of related.slice(0,5))button(idea.id+' · '+(idea.title||idea.topic),()=>choose(idea.id),'',list);
  }else if(asking){
    add(info,'h2','בודקים את הקשרים…');
  }else if(response){
    add(info,'h2',queries[response.index],'question');
    add(info,'p',response.sentence,'response');
    response.ids.slice(0,3).forEach(id=>{
      const item=items.find(idea=>idea.id===id);
      if(item)button(id+' · '+item.title,()=>choose(id),'reference',info);
    });
  }else{
    add(info,'h2','מפת הרעיונות של הכיתה');
    add(info,'p','בחרו נושא או כוכב כדי לגלות מה מחבר ביניהם.','small');
    if(state.ai)queries.forEach((q,index)=>button(q,()=>act('ask',{index}),'ask',info));
    else add(info,'p',demo?'מה הקשר בין צל ברחוב ללמידה בבית הספר?':'קיבוץ לפי מילות מפתח. בחרו כוכב ובקשו מהכיתה להסביר את הקשר.');
  }
  if(focus||selection||response)button('כל המפה',all,'primary');
  if(state.retry && items.length)button('ניסיון נוסף עם AI',()=>act('analyze'),'primary');
  if(demo)button('חזרה',()=>switchMode(test));
  else if(test){
    button('חזרה להרצאה',()=>switchMode(false));
    button('חזרה חדשה',()=>act('restart'));
  }
  button('סיום',()=>deck.next(),'quiet');
}
function render(){
  if(!active())return;
  panel.replaceChildren();info.replaceChildren();controls.replaceChildren();
  panel.className='';warning.textContent='';
  const {phase,count=0,ai}=state;
  $('class-badge').textContent=demo?'הדגמה · רעיונות לדוגמה':test?'חדר חזרה':state.room&&phase!=='closed'?'כיתה '+state.number+' מתוך 4':'מדע בכיתה';
  $('class-total').textContent=['graph','busy','open'].includes(phase)?
     (phase==='graph'?(demo?'':ai?'מפת הכיתה  ·  ':'מפה בסיסית  ·  ')+(state.graph.length===1?'רעיון אחד':state.graph.length+' רעיונות'):count===1?'רעיון אחד':count+' רעיונות'):'';
  if(phase==='graph')graph();
  else if(phase==='open'||phase==='busy')collect();
  else ready();
  map.configure(phase,phase==='graph'?state.graph:Array.from({length:count},(_,i)=>({id:i+1})),focus,
    selection?[selection]:response?.ids||[]);
}
function navigate(){
  clearInterval(refresh);map.stop();
  const next=$('next-class');
  next.hidden=true;
  if(active()){
    render();sync(true);
    refresh=setInterval(()=>{if(['open','busy'].includes(state.phase)||offline)sync()},1500);
  }else if(deck.getCurrentSlide()?.id==='thanks' && state.room&&!test&&!demo && !(state.phase==='closed'&&state.number===4)){
    const last=state.number===4;
    next.hidden=false;next.textContent=last?'סגירת הפעילות':'לכיתה הבאה  ←';
    next.onclick=async()=>{
      if(last){await act('close');if(state.phase==='closed')next.hidden=true}
      else await act('next');
    };
  }
}
slide.addEventListener('click',e=>e.stopPropagation());
deck.on('slidechanged',navigate);
if(deck.isReady())navigate();else deck.on('ready',navigate);
