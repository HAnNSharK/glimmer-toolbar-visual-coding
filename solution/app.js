"use strict";
const $=s=>document.querySelector(s);
const toolbar=$("#toolbar"), taskList=$("#tasks"), searchInput=$("#search-input");
const media=window.matchMedia("(prefers-reduced-motion: reduce)");
const storageKey="glimmer-toolbar-demo-v1";
let spec=null, tasks=[], selected=null, showSearch=false, hideDone=false, query="", manualReduce=false, blocked=false, syncCount=0, memorySnapshot=null, eventLog=[], latest=null;
const buttons=new Map(), rows=new Map(), animations=new Map();
const reduced=()=>manualReduce||media.matches;
const selectedTask=()=>tasks.find(t=>t.id===selected);
const visibleTasks=()=>tasks.filter(t=>(!hideDone||!t.done)&&(!query||[t.title,t.project].join(" ").toLowerCase().includes(query.toLowerCase())));
const cloneTasks=()=>tasks.map(t=>({...t}));
const def=id=>spec.icons.find(icon=>icon.id===id);
function svg(icon){
  const ns="http://www.w3.org/2000/svg", e=document.createElementNS(ns,"svg");
  e.setAttribute("viewBox",spec.viewBox);e.setAttribute("aria-hidden","true");e.setAttribute("focusable","false");
  e.setAttribute("fill","none");e.setAttribute("stroke","currentColor");e.setAttribute("stroke-width",String(spec.strokeWidth));e.setAttribute("stroke-linecap",spec.strokeLinecap);e.setAttribute("stroke-linejoin",spec.strokeLinejoin);
  for(const p of icon.paths){
    const item=document.createElementNS(ns,p.circle?"circle":"path");
    item.setAttribute("class",p.part);
    if(p.circle)Object.entries(p.circle).forEach(([k,v])=>item.setAttribute(k,String(v)));
    else item.setAttribute("d",p.d);
    e.append(item);
  }
  return e;
}
function span(className,text=""){const e=document.createElement("span");e.className=className;e.textContent=text;return e;}
function init(specData){
  if(!specData||specData.icons?.length!==6||specData.tasks?.length!==4)throw Error("Invalid demo data");
  spec=specData;
  for(const icon of spec.icons){
    const b=document.createElement("button");b.type="button";b.className="action";b.dataset.id=icon.id;
    b.setAttribute("aria-label",icon.label+(icon.id==="sync"?" (local demo)":""));b.setAttribute("title",icon.description);b.setAttribute("aria-busy","false");
    b.style.setProperty("--motion-ms",icon.durationMs+"ms");b.dataset.animating="false";b.dataset.active="false";
    if(icon.kind==="toggle")b.setAttribute("aria-pressed","false");
    b.append(svg(icon),span("action-label",icon.label),span("active-dot"));b.addEventListener("click",()=>dispatch(icon.id));toolbar.append(b);buttons.set(icon.id,b);
  }
  for(const t of spec.tasks){
    const row=document.createElement("button");row.type="button";row.className="task-row";row.dataset.task=t.id;
    const check=span("task-icon"), body=span("task-body"), title=span("task-title",t.title), project=span("task-project",t.project), star=span("task-favorite");
    check.setAttribute("aria-hidden","true");star.setAttribute("aria-hidden","true");body.append(title,project);row.append(check,body,star);
    row.addEventListener("click",()=>{if(!visibleTasks().some(v=>v.id===t.id))return;selected=t.id;render();});taskList.append(row);rows.set(t.id,row);
  }
  const empty=document.createElement("p");empty.id="empty-list";empty.className="empty";empty.textContent="No tasks match these filters.";empty.hidden=true;taskList.append(empty);
  loadInitial();toolbar.setAttribute("aria-busy","false");render();renderLog();
}
function loadInitial(){
  tasks=spec.tasks.map(t=>({...t}));selected=spec.initialSelected;
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey)||"null");
    if(saved?.version===1&&Array.isArray(saved.tasks)&&saved.tasks.length===tasks.length){
      for(const t of tasks){const record=saved.tasks.find(v=>v.id===t.id);if(record&&typeof record.done==="boolean"&&typeof record.favorite==="boolean"){t.done=record.done;t.favorite=record.favorite;}}
      if(tasks.some(t=>t.id===saved.selected))selected=saved.selected;
      syncCount=Number.isInteger(saved.syncCount)&&saved.syncCount>=0?saved.syncCount:0;
    }
  }catch{ /* localStorage may be unavailable; the demo still runs. */ }
}
function persistentActive(id){
  const t=selectedTask();
  return id==="search"?showSearch:id==="favorite"?Boolean(t?.favorite):id==="complete"?Boolean(t?.done):id==="filter"?hideDone:false;
}
function activeState(id){return def(id).kind==="toggle"?(persistentActive(id)?"Active":"Idle"):"Idle";}
function ensureSelection(){
  const visible=visibleTasks();
  if(!visible.some(t=>t.id===selected))selected=visible[0]?.id??null;
}
function render(){
  if(!spec)return;
  ensureSelection();const shown=visibleTasks(), t=selectedTask();
  document.body.dataset.reducedMotion=String(reduced());$("#motion-toggle").setAttribute("aria-checked",String(manualReduce));$("#disable-toggle").setAttribute("aria-checked",String(blocked));
  $("#motion-pref").textContent=media.matches?"System preference: reduced (always respected)":manualReduce?"Manual reduction enabled":"System preference: standard";
  for(const icon of spec.icons){
    const button=buttons.get(icon.id);const disabled=blocked||((icon.id==="favorite"||icon.id==="complete")&&!t);
    button.disabled=disabled;
    button.dataset.active=String(icon.kind==="toggle"?persistentActive(icon.id):animations.has(icon.id));
    button.setAttribute("aria-busy",String(animations.has(icon.id)));
    if(icon.kind==="toggle")button.setAttribute("aria-pressed",String(persistentActive(icon.id)));
  }
  $("#toolbar-state").textContent=blocked?"Actions disabled":"Ready · "+(reduced()?"Reduced motion":"Motion enabled");
  $("#search-panel").hidden=!showSearch;searchInput.disabled=blocked;$("#clear-search").disabled=blocked||!query;
  $("#open-total").textContent=String(tasks.filter(t=>!t.done).length);
  $("#list-count").textContent=shown.length+" of "+tasks.length+" shown";$("#empty-list").hidden=shown.length!==0;
  for(const task of tasks){
    const row=rows.get(task.id);row.hidden=!shown.some(v=>v.id===task.id);row.dataset.done=String(task.done);row.dataset.favorite=String(task.favorite);
    row.setAttribute("aria-pressed",String(task.id===selected));row.setAttribute("aria-label",task.title+", "+task.project+", "+(task.done?"completed":"open")+(task.favorite?", favorite":""));
    row.querySelector(".task-icon").textContent=task.done?"✓":"";row.querySelector(".task-favorite").textContent=task.favorite?"★":"";
  }
  $("#selected-caption").textContent=t?"Selected: "+t.title:"No matching task selected";
}
function renderLog(){
  const el=$("#event-log");el.replaceChildren();
  if(!eventLog.length){const li=document.createElement("li");li.append(span("", "No actions yet"),span("","—"));el.append(li);return;}
  for(const event of eventLog){const li=document.createElement("li");li.append(span("",event.name),span("",event.detail));el.append(li);}
}
function announce(text){$("#live-status").textContent=text;}
function signal(id,outcome,duration){
  const icon=def(id);latest=id;$("#feedback-icon").replaceChildren(svg(icon));$("#action-name").textContent=icon.label;
  $("#action-detail").textContent=outcome;$("#motion-value").textContent=duration?duration+" ms":"0 ms (reduced)";
  $("#action-state").textContent=duration?"Animating":activeState(id);$("#motion-meter").style.width=String(duration/350*100)+"%";
  eventLog.unshift({name:icon.label,detail:duration?duration+" ms":"Reduced"});eventLog=eventLog.slice(0,4);renderLog();announce(outcome);
}
function cancel(id){
  const timer=animations.get(id);if(timer!==undefined)clearTimeout(timer);animations.delete(id);
  const button=buttons.get(id);if(button){button.dataset.animating="false";button.setAttribute("aria-busy","false");}
}
function cancelAll(){for(const id of Array.from(animations.keys()))cancel(id);render();}
function animate(id,duration){
  cancel(id);
  const button=buttons.get(id);
  if(!duration){render();return;}
  // Forced style boundary restarts only this icon on a rapid repeat. One timer per icon.
  void button.offsetWidth;button.dataset.animating="true";
  const timer=setTimeout(()=>{
    // A repeat may have replaced this timeout. Ignore stale completion.
    if(animations.get(id)!==timer)return;
    animations.delete(id);button.dataset.animating="false";render();
    if(latest===id)$("#action-state").textContent=activeState(id);
  },duration);
  animations.set(id,timer);render();
}
function saveLocal(){
  memorySnapshot={version:1,tasks:cloneTasks(),selected,syncCount};
  try{localStorage.setItem(storageKey,JSON.stringify(memorySnapshot));return "Demo snapshot saved on this device.";}
  catch{return "Snapshot retained for this session. Device storage is unavailable.";}
}
function dispatch(id){
  if(!spec||!buttons.has(id)||buttons.get(id).disabled)return;
  const task=selectedTask();let outcome="", focusSearch=false;
  switch(id){
    case "save":outcome=saveLocal();break;
    case "search":
      showSearch=!showSearch;
      if(showSearch){outcome="Search is open. Type a title or project.";focusSearch=true;}
      else{query="";searchInput.value="";outcome="Search closed. Showing the task list.";}
      break;
    case "favorite":
      if(!task)return;task.favorite=!task.favorite;outcome=task.favorite?"Favorite added: "+task.title+".":"Favorite removed: "+task.title+".";break;
    case "sync":syncCount++;outcome="Simulated local sync #"+syncCount+" completed. No network used.";break;
    case "complete":
      if(!task)return;task.done=!task.done;outcome=task.done?"Completed: "+task.title+".":"Reopened: "+task.title+".";break;
    case "filter":hideDone=!hideDone;outcome=hideDone?"Filter on: open tasks only.":"Filter off: all tasks.";break;
    default:return;
  }
  render();
  const duration=reduced()?0:def(id).durationMs;
  signal(id,outcome,duration);animate(id,duration);
  if(focusSearch)searchInput.focus({preventScroll:true});
}
function motionChanged(){
  if(!spec)return;
  if(reduced()){
    cancelAll();
    if(latest){$("#motion-value").textContent="0 ms (reduced)";$("#motion-meter").style.width="0%";$("#action-state").textContent=activeState(latest);}
  }
  render();announce(reduced()?"Reduced motion is active. All task actions still work.":"Standard motion is active.");
}
function resetDemo(){
  if(!spec)return;
  cancelAll();try{localStorage.removeItem(storageKey);}catch{}
  tasks=spec.tasks.map(t=>({...t}));selected=spec.initialSelected;showSearch=false;hideDone=false;query="";searchInput.value="";
  manualReduce=false;blocked=false;syncCount=0;memorySnapshot=null;eventLog=[];latest=null;
  $("#feedback-icon").replaceChildren(span("","✦"));$("#action-name").textContent="Ready";$("#action-detail").textContent="Choose any toolbar icon.";$("#motion-value").textContent="—";$("#action-state").textContent="Idle";$("#motion-meter").style.width="0%";
  render();renderLog();announce("Demo reset to the original synthetic tasks.");
}
$("#clear-search").addEventListener("click",()=>{if(blocked)return;query="";searchInput.value="";render();searchInput.focus();});
searchInput.addEventListener("input",()=>{if(blocked)return;query=searchInput.value.trim();render();});
searchInput.addEventListener("keydown",e=>{if(e.key==="Escape"&&!blocked&&showSearch){e.preventDefault();dispatch("search");buttons.get("search").focus();}});
$("#motion-toggle").addEventListener("click",()=>{if(!spec)return;manualReduce=!manualReduce;motionChanged();});
$("#disable-toggle").addEventListener("click",()=>{if(!spec)return;blocked=!blocked;if(blocked){cancelAll();$("#action-state").textContent="Disabled";announce("Toolbar actions are disabled for preview.");}else{render();if(latest)$("#action-state").textContent=activeState(latest);announce("Toolbar actions enabled.");}});
$("#clear-events").addEventListener("click",()=>{eventLog=[];renderLog();});
$("#reset-demo").addEventListener("click",resetDemo);
if(media.addEventListener)media.addEventListener("change",motionChanged);else media.addListener(motionChanged);
fetch("../input/motion-spec.json").then(r=>{if(!r.ok)throw Error("Could not load spec");return r.json();}).then(init).catch(()=>{toolbar.setAttribute("aria-busy","false");$("#toolbar-state").textContent="Data unavailable";announce("Demo data could not load. Run the local HTTP server described in the README.");});
