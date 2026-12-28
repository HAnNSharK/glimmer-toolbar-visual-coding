// Executes the actual production app.js against an isolated minimal DOM and timing harness.
// This verifies semantics and animation lifecycle, not browser paint/native input or CSS metrics.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const source=fs.readFileSync(path.join(root,"solution/app.js"),"utf8");
const markup=fs.readFileSync(path.join(root,"solution/index.html"),"utf8");
const spec=JSON.parse(fs.readFileSync(path.join(root,"input/motion-spec.json")));
let serial=0,clock=0,focus=null,mediaListener,storage=new Map(),timers=new Map();
const media={matches:false,addEventListener(k,fn){mediaListener=fn;},addListener(fn){mediaListener=fn;}};
function newClock(ms){clock+=ms;for(const [id,t] of [...timers])if(t.at<=clock){timers.delete(id);t.fn();}}
function timer(fn,ms){let id=++serial;timers.set(id,{fn,at:clock+ms});return id;}
class El {
 constructor(tag){Object.assign(this,{tag,children:[],dataset:{},attrs:{},className:"",events:{},disabled:false,hidden:false,_text:"",value:"",offsetWidth:80});this.style={setProperty(k,v){this[k]=v;}};}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;this._text="";}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join("");}
 set textContent(v){this.children=[];this._text=String(v);}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==="class")this.className=String(v);}
 getAttribute(k){return this.attrs[k]??null;}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
 emit(k,extra={}){for(const fn of this.events[k]??[])fn({target:this,preventDefault(){},...extra});}
 click(){if(!this.disabled)this.emit("click");}
 focus(){if(!this.disabled)focus=this;}
 querySelector(s){return this.querySelectorAll(s)[0]??null;}
 querySelectorAll(s){let [head,tail]=s.split(" "),result=[];for(const c of this.children){if(matches(c,head))result.push(c);result.push(...c.querySelectorAll(head));}return tail?result.flatMap(c=>c.querySelectorAll(tail)):result;}
}
function matches(e,s){
 if(s.startsWith("#"))return e.id===s.slice(1)||e.attrs.id===s.slice(1);
 if(s.startsWith("."))return s.slice(1).split(".").every(c=>e.className.split(" ").includes(c));
 if(s.startsWith("[")){const m=s.match(/^\[([^=\]]+)(?:="?([^"\]]+)"?)?\]$/);if(!m)return false;let key=m[1],v=m[2];let x=key.startsWith("data-")?e.dataset[key.slice(5)]:e.attrs[key];return v===undefined?x!==undefined:String(x)===v;}
 return e.tag===s;
}
function environment(){
 const tree=new El("html"),body=new El("body");tree.append(body);
 for(const m of markup.matchAll(/<([a-z][a-z0-9]*)\b[^>]*\bid="([^"]+)"[^>]*>/gi)){let e=new El(m[1]);e.id=m[2];e.hidden=m[0].includes(" hidden");e.disabled=m[0].includes(" disabled");e.className=m[0].match(/class="([^"]+)"/)?.[1]??"";body.append(e);}
 const document={body,querySelector:s=>tree.querySelector(s),querySelectorAll:s=>tree.querySelectorAll(s),createElement:t=>new El(t),createElementNS:(_,t)=>new El(t)};
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const ctx={document,window:{matchMedia:()=>media},fetch:async()=>({ok:true,json:async()=>spec}),localStorage,setTimeout:timer,clearTimeout:id=>timers.delete(id),console};
 vm.createContext(ctx);vm.runInContext(source,ctx);return document;
}
let document=environment();async function ready(){for(let i=0;i<6;i++)await new Promise(r=>setImmediate(r));}await ready();
const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s),act=id=>$('[data-id="'+id+'"]'),row=id=>$('[data-task="'+id+'"]'),click=id=>act(id).click(),press=(s)=>$(s).click(),val=s=>$(s).textContent;
const report=[];function ok(name,cond){report.push({test:name,status:cond?"PASS":"FAIL"});console.log(cond?"PASS":"FAIL",name);if(!cond)throw new Error(name);}
ok("6 original icons and 4 task controls",all(".action").length===6&&all(".task-row").length===4);
ok("each icon SVG has source viewBox and native aria label",spec.icons.every(i=>act(i.id).querySelector("svg").getAttribute("viewBox")==="0 0 24 24"&&act(i.id).getAttribute("aria-label").includes(i.label)));
ok("duration tokens match source data",spec.icons.every(i=>act(i.id).style["--motion-ms"]===i.durationMs+"ms"));
ok("initial selection and open count",row("t2").getAttribute("aria-pressed")==="true"&&val("#open-total")==="3");
ok("initial toggle semantics",["search","favorite","complete","filter"].every(id=>act(id).getAttribute("aria-pressed")==="false")&&act("save").getAttribute("aria-pressed")===null);
click("save");ok("save writes actual local demo snapshot",JSON.parse(storage.get("glimmer-toolbar-demo-v1")).selected==="t2"&&val("#action-name")==="Save");
ok("command active and busy during animation",act("save").dataset.active==="true"&&act("save").dataset.animating==="true"&&act("save").getAttribute("aria-busy")==="true");
newClock(259);ok("save animation remains before deadline",act("save").dataset.animating==="true");
newClock(1);ok("save returns to idle at 260ms",act("save").dataset.active==="false"&&act("save").dataset.animating==="false"&&val("#action-state")==="Idle");
click("favorite");ok("favorite toggles selected task + active",row("t2").dataset.favorite==="true"&&act("favorite").getAttribute("aria-pressed")==="true");
newClock(280);ok("favorite remains active after motion",act("favorite").dataset.active==="true"&&act("favorite").dataset.animating==="false");
click("favorite");newClock(280);ok("second favorite removes flag",row("t2").dataset.favorite==="false"&&act("favorite").getAttribute("aria-pressed")==="false");
click("complete");ok("complete updates task count and state",row("t2").dataset.done==="true"&&val("#open-total")==="2"&&act("complete").getAttribute("aria-pressed")==="true");
newClock(260);ok("completion persists",act("complete").dataset.active==="true"&&!timers.size);
click("filter");ok("filter hides completed and selects visible task",row("t2").hidden&&row("t4").hidden&&row("t1").getAttribute("aria-pressed")==="true"&&val("#list-count")==="2 of 4 shown");
newClock(240);ok("filter remains active",act("filter").dataset.active==="true"&&act("filter").dataset.animating==="false");
click("filter");newClock(240);ok("filter off restores four tasks",all(".task-row").every(r=>!r.hidden));
click("search");ok("search opens and focuses real input",!$("#search-panel").hidden&&focus===$("#search-input")&&act("search").getAttribute("aria-pressed")==="true");
$("#search-input").value="keyboard";$("#search-input").emit("input");ok("search matches title",val("#list-count")==="1 of 4 shown"&&!row("t3").hidden&&row("t3").getAttribute("aria-pressed")==="true");
$("#search-input").value="not-a-match";$("#search-input").emit("input");ok("empty search disables task-relative actions",act("favorite").disabled&&act("complete").disabled&&!$("#empty-list").hidden);
press("#clear-search");ok("clear search restores all tasks and selected task",val("#list-count")==="4 of 4 shown"&&!act("favorite").disabled&&$("#empty-list").hidden);
$("#search-input").emit("keydown",{key:"Escape"});ok("escape closes search and restores focus",$("#search-panel").hidden&&focus===act("search")&&act("search").getAttribute("aria-pressed")==="false");
newClock(240);
click("sync");ok("sync status explicitly simulated and no-network",val("#live-status").includes("Simulated local sync #1")&&val("#live-status").includes("No network"));
newClock(100);click("sync");newClock(100);click("sync");ok("rapid repeats keep one timer per icon",timers.size===1&&val("#live-status").includes("#3")&&act("sync").dataset.animating==="true");
newClock(319);ok("latest repeat still active before own deadline",act("sync").dataset.animating==="true");
newClock(1);ok("latest repeat ends normally",!timers.size&&act("sync").dataset.animating==="false"&&act("sync").dataset.active==="false");
click("sync");press("#disable-toggle");ok("disabling during motion cancels timer and all native buttons",!timers.size&&all(".action").every(b=>b.disabled&&b.dataset.animating==="false"));
const oldLog=val("#event-log"),oldState=val("#live-status");for(const i of spec.icons)click(i.id);
ok("disabled clicks neither log nor mutate",val("#event-log")===oldLog&&val("#live-status")===oldState&&!timers.size);
press("#disable-toggle");ok("re-enabled native actions available",all(".action").every(b=>!b.disabled));
click("save");press("#motion-toggle");ok("manual reduced cancels animation and changes effective duration",!timers.size&&document.body.dataset.reducedMotion==="true"&&val("#motion-value")==="0 ms (reduced)");
row("t3").click();click("favorite");ok("manual reduced preserves toggle feedback",!timers.size&&row("t3").dataset.favorite==="true"&&val("#motion-value")==="0 ms (reduced)");
press("#motion-toggle");ok("manual reduced off",document.body.dataset.reducedMotion==="false");
media.matches=true;mediaListener();click("sync");ok("OS reduced takes precedence",!timers.size&&document.body.dataset.reducedMotion==="true"&&val("#motion-value")==="0 ms (reduced)"&&$("#motion-toggle").getAttribute("aria-checked")==="false");
media.matches=false;mediaListener();ok("restoring OS preference restores animation",document.body.dataset.reducedMotion==="false");
click("save");newClock(260);ok("save current favorite state genuinely persisted",JSON.parse(storage.get("glimmer-toolbar-demo-v1")).tasks.find(t=>t.id==="t3").favorite===true);
ok("recent events bounded four",all("#event-log li").length===4);
document=environment();await ready();ok("page reinitialization restores saved demo state",row("t3").dataset.favorite==="true"&&row("t2").dataset.done==="true");
press("#reset-demo");ok("reset restores original and clears local storage",row("t2").dataset.done==="false"&&row("t3").dataset.favorite==="false"&&val("#open-total")==="3"&&!storage.size&&!timers.size);
ok("reset restores selection and preview switches",row("t2").getAttribute("aria-pressed")==="true"&&$("#motion-toggle").getAttribute("aria-checked")==="false"&&$("#disable-toggle").getAttribute("aria-checked")==="false"&&val("#action-name")==="Ready");
for(const i of spec.icons){if(i.kind==="toggle"&&i.id==="search"&&!$("#search-panel").hidden)throw Error("Unexpected search state");click(i.id);ok(i.id+" uses exact "+i.durationMs+"ms lifecycle",act(i.id).dataset.animating==="true"&&val("#motion-value")===i.durationMs+" ms");newClock(i.durationMs);ok(i.id+" clears animation without stale timer",act(i.id).dataset.animating==="false"&&act(i.id).getAttribute("aria-busy")==="false"&&!timers.size);}
const out={method:"Actual production JavaScript in an isolated Node DOM/event/timer harness. Not a browser-rendering or native input test.",total:report.length,passed:report.filter(x=>x.status==="PASS").length,tests:report};
fs.writeFileSync(path.join(root,"evidence/logic-results.json"),JSON.stringify(out,null,2)+"\n");console.log(out.passed+"/"+out.total+" PASS");
