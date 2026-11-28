/* Ghost Workspace Suite: local-first projects, memory, agents, files, code and voice. */
(() => {
"use strict";
const K={projects:"ghost_projects_v1",active:"ghost_active_project_v1",memory:"ghost_memory_v1"};
const $=id=>document.getElementById(id);
const storage={get(k){try{return window.localStorage.getItem(k)}catch(error){console.warn("Ghost storage read blocked:",error);return null}},set(k,v){try{window.localStorage.setItem(k,v);return true}catch(error){console.warn("Ghost storage write blocked:",error);return false}}};
const read=(k,d)=>{try{return JSON.parse(storage.get(k)||"null")??d}catch{return d}};
const save=(k,v)=>storage.set(k,JSON.stringify(v));
let projects=read(K.projects,[]), memories=read(K.memory,[]), active=storage.get(K.active)||"";
let agent="general", file=null, recognition=null;
let voiceMode=false, voiceRecognition=null, waitingForVoiceReply=false, voiceReplyObserver=null;
const agents={
general:["المساعد العام","أجب بدقة وبأسلوب عملي."],
developer:["مهندس البرمجيات","تصرف كمهندس برمجيات خبير. راجع المتطلبات والقيود والحالات الطرفية. قدم كوداً متوافقاً وقابلاً للصيانة ولا تدّع تشغيله."],
researcher:["الباحث","تحقق من الحقائق وافصلها عن الاستنتاجات، ولا تخترع مصادر أو نتائج."],
tutor:["المعلم","اشرح تدريجياً وبأمثلة واضحة تناسب مستوى المتعلم."],
planner:["مخطط المشاريع","حوّل الهدف إلى مراحل ومخرجات قابلة للتحقق، وحدد الاعتماديات والمخاطر."],
reviewer:["مراجع الجودة","راجع العمل باستقلالية وابحث عن الأخطاء والثغرات والحالات غير المغطاة."]
};
const project=()=>projects.find(p=>p.id===active)||null;
function addStyles(){
const s=document.createElement("style");s.textContent=".gw-live-voice-status{font-size:11px;color:#9bd6bd;text-align:center;padding:5px 2px;min-height:22px}.voice-active{background:#642828!important;border-color:#ff6868!important}.ghost-workspace-btn,.gw-action{background:#193d34;color:#e5fff2;border:1px solid #39755f;padding:9px 12px;border-radius:10px;font-size:12px}.gw-back{position:fixed;inset:0;z-index:1500;display:none;align-items:center;justify-content:center;padding:12px;background:#02070bdd}.gw-back.open{display:flex}.gw-panel{width:min(760px,100%);max-height:92dvh;overflow:auto;background:#0d1721;border:1px solid #2d4857;border-radius:18px;padding:16px;color:#eaf5f1}.gw-head,.gw-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.gw-head h2{color:#80e8bb;font-size:19px}.gw-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}.gw-tabs button{background:#1a2b38;color:#e4f4ef;border:1px solid #344c5d;padding:8px 10px;border-radius:9px}.gw-tabs button[aria-selected=true]{background:#174638;border-color:#4c9c7d}.gw-section{display:none;gap:10px}.gw-section.active{display:grid}.gw-section input,.gw-section textarea,.gw-section select{width:100%;background:#09111a;border:1px solid #30485a;color:#fff;border-radius:9px;padding:10px;font:inherit}.gw-section textarea{min-height:85px;resize:vertical}.gw-muted,.gw-status{font-size:11px;color:#91a9a0;line-height:1.7}.gw-list{display:grid;gap:7px;max-height:200px;overflow:auto}.gw-item{display:flex;gap:8px;align-items:center;background:#132330;border:1px solid #2b4051;border-radius:9px;padding:9px}.gw-item span{flex:1;overflow-wrap:anywhere;font-size:12px}#gwCode{min-height:220px;direction:ltr;text-align:left;font:13px/1.6 monospace}.gw-chip{display:none;background:#132c28;border:1px solid #356b58;padding:8px;border-radius:8px;font-size:11px}@media(max-width:600px){.ghost-workspace-btn{font-size:10px;padding:8px}.gw-panel{padding:12px}}";
document.head.appendChild(s);
}
function initUI(){
const header=document.querySelector("header > div:last-child");
if(header&&!$("gwOpen")){const b=document.createElement("button");b.id="gwOpen";b.className="ghost-workspace-btn";b.textContent="مساحة العمل";b.type="button";header.insertBefore(b,header.querySelector(".new-chat-btn"))}
const left=document.querySelector(".composer .actions .action-left");
if(left&&!$("gwVoice")){const b=document.createElement("button");b.id="gwVoice";b.className="icon-btn";b.type="button";b.textContent="🎙️";b.title="إملاء صوتي";left.appendChild(b)}
const openButton=$("gwOpen");if(openButton)openButton.addEventListener("click",open);
const voiceButton=$("gwVoice");if(voiceButton){voiceButton.title="محادثة صوتية مباشرة";voiceButton.setAttribute("aria-label","تشغيل أو إيقاف المحادثة الصوتية");voiceButton.addEventListener("click",toggleVoiceChat);}
if(!$("gwLiveVoiceStatus")){const status=document.createElement("div");status.id="gwLiveVoiceStatus";status.className="gw-live-voice-status";status.setAttribute("role","status");status.textContent="الصوت متوقف";const composer=document.querySelector(".composer");if(composer)composer.appendChild(status);}
const back=$("gwModal");if(!back)return;
$("gwClose").onclick=close;back.onclick=e=>{if(e.target===back)close()};
back.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
$("gwCreate").onclick=createProject;$("gwSaveProject").onclick=saveProject;$("gwProject").onchange=e=>{active=e.target.value;storage.set(K.active,active);renderProjects()};
$("gwAgent").onchange=e=>{agent=e.target.value;$("gwAgentStatus").textContent="الوكيل النشط: "+agents[agent][0]};
$("gwAddMemory").onclick=addMemory;$("gwFile").onchange=readFile;$("gwClearFile").onclick=clearFile;
$("gwCopy").onclick=copyCode;$("gwDownload").onclick=downloadCode;$("gwInsert").onclick=insertCode;
$("gwStartVoice").onclick=startVoice;$("gwStopVoice").onclick=stopVoice;$("gwSpeak").onclick=speakLast;
renderProjects();renderAgents();renderMemory();
}
function tab(name){document.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===name)));document.querySelectorAll("[data-section]").forEach(s=>s.classList.toggle("active",s.dataset.section===name))}
function open(){ $("gwModal").classList.add("open");renderProjects();renderMemory()}
function close(){ $("gwModal").classList.remove("open")}
function renderProjects(){const s=$("gwProject");if(!s)return;s.replaceChildren(new Option("بدون مشروع",""));projects.forEach(p=>s.add(new Option(p.name,p.id)));if(!projects.some(p=>p.id===active))active="";s.value=active;storage.set(K.active,active);$("gwInstructions").value=project()?.instructions||""}
function createProject(){const name=$("gwProjectName").value.trim();if(!name)return $("gwProjectStatus").textContent="اكتب اسم المشروع.";if(projects.length>=30)return $("gwProjectStatus").textContent="الحد الأقصى 30 مشروعاً.";projects.unshift({id:"p"+Date.now(),name,instructions:""});active=projects[0].id;const ok=save(K.projects,projects);storage.set(K.active,active);$("gwProjectName").value="";renderProjects();$("gwProjectStatus").textContent=ok?"تم إنشاء المشروع.":"تعذر الحفظ؛ مساحة التخزين ممتلئة."}
function saveProject(){const p=project();if(!p)return $("gwProjectStatus").textContent="أنشئ مشروعاً أو اختره أولاً.";p.instructions=$("gwInstructions").value.trim();save(K.projects,projects);$("gwProjectStatus").textContent="تم حفظ تعليمات المشروع."}
function renderAgents(){const s=$("gwAgent");Object.entries(agents).forEach(([id,a])=>s.add(new Option(a[0],id)));s.value=agent}
function renderMemory(){const list=$("gwMemoryList");if(!list)return;list.replaceChildren();if(!memories.length){list.textContent="لا توجد معلومات محفوظة.";return}memories.forEach(m=>{const row=document.createElement("div");row.className="gw-item";const span=document.createElement("span");span.textContent=m.text;const b=document.createElement("button");b.className="gw-action";b.textContent="حذف";b.onclick=()=>{memories=memories.filter(x=>x.id!==m.id);save(K.memory,memories);renderMemory()};row.append(span,b);list.append(row)})}
function addMemory(){const text=$("gwMemoryText").value.trim();if(!text)return;if(memories.length>=30)return alert("الحد الأقصى 30 معلومة.");memories.unshift({id:"m"+Date.now(),text});if(!save(K.memory,memories))return alert("تعذر الحفظ محلياً.");$("gwMemoryText").value="";renderMemory()}
async function readFile(e){const f=e.target.files?.[0];if(!f)return;if(!/\.(txt|md|csv|json|js|ts|py|html|css|xml|ya?ml|log)$/i.test(f.name)||f.size>1048576){$("gwFileStatus").textContent="صيغة غير مدعومة أو حجم يتجاوز 1MB.";e.target.value="";return}try{const text=await f.text();if(!text.trim())throw Error("الملف فارغ.");file={name:f.name,text:text.slice(0,50000)};$("gwFileChip").style.display="block";$("gwFileChip").textContent="مرفق: "+f.name;$("gwFileStatus").textContent=text.length>50000?"قُرئ أول 50 ألف حرف.":"تمت قراءة الملف."}catch(err){$("gwFileStatus").textContent=err.message}}
function clearFile(){file=null;$("gwFile").value="";$("gwFileChip").style.display="none";$("gwFileStatus").textContent="تمت إزالة الملف."}
async function copyCode(){try{await navigator.clipboard.writeText($("gwCode").value);$("gwCodeStatus").textContent="تم النسخ."}catch{$("gwCode").select();$("gwCodeStatus").textContent="انسخ النص المحدد يدوياً."}}
function downloadCode(){const text=$("gwCode").value;if(!text)return;const url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="ghost-code."+$("gwExt").value;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function insertCode(){const code=$("gwCode").value;if(!code)return;const ticks=String.fromCharCode(96).repeat(3);const input=$("input");input.value+=(input.value?"\n\n":"")+ticks+$("gwExt").value+"\n"+code+"\n"+ticks;input.focus();close()}
function startVoice(){const API=window.SpeechRecognition||window.webkitSpeechRecognition;if(!API)return $("gwVoiceStatus").textContent="الإملاء الصوتي غير مدعوم في هذا المتصفح.";if(recognition)recognition.stop();recognition=new API();recognition.lang=$("gwVoiceLang").value;recognition.continuous=true;recognition.interimResults=true;recognition.onresult=e=>{let t="";for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)t+=e.results[i][0].transcript+" ";if(t){$("input").value+=($("input").value?" ":"")+t.trim();$("input").dispatchEvent(new Event("input",{bubbles:true}))}};recognition.onerror=e=>$("gwVoiceStatus").textContent="تعذر الإملاء: "+e.error;recognition.onend=()=>{recognition=null;$("gwVoiceStatus").textContent="توقف الإملاء.";if($("gwVoice"))$("gwVoice").textContent="🎙️"};try{recognition.start();$("gwVoiceStatus").textContent="يستمع الآن...";if($("gwVoice"))$("gwVoice").textContent="⏹️"}catch{$("gwVoiceStatus").textContent="تحقق من إذن الميكروفون."}}
function stopVoice(){if(recognition)recognition.stop()}
function toggleVoice(){if(recognition)return stopVoice();open();tab("voice");startVoice()}
function voiceStatus(message){const a=$("gwLiveVoiceStatus"),b=$("gwVoiceStatus");if(a)a.textContent=message;if(b)b.textContent=message}
function voiceSupported(){return window.SpeechRecognition||window.webkitSpeechRecognition||null}
function startVoiceChat(){
  const API=voiceSupported();
  if(!API){voiceStatus("المحادثة الصوتية غير مدعومة في هذا المتصفح. جرّب Chrome على Android.");return}
  if(!window.speechSynthesis){voiceStatus("تشغيل الصوت غير مدعوم في هذا المتصفح.");return}
  voiceMode=true;waitingForVoiceReply=false;
  const button=$("gwVoice");if(button){button.textContent="⏹️";button.classList.add("voice-active")}
  voiceStatus("المحادثة الصوتية تعمل. تكلّم الآن.");
  startVoiceListening();
}
function stopVoiceChat(){
  voiceMode=false;waitingForVoiceReply=false;
  if(voiceRecognition){try{voiceRecognition.onend=null;voiceRecognition.stop()}catch{}voiceRecognition=null}
  if(window.speechSynthesis)speechSynthesis.cancel();
  const button=$("gwVoice");if(button){button.textContent="🎙️";button.classList.remove("voice-active")}
  voiceStatus("تم إيقاف المحادثة الصوتية.");
}
function toggleVoiceChat(){if(voiceMode){stopVoiceChat();return}startVoiceChat()}
function startVoiceListening(){
  if(!voiceMode||waitingForVoiceReply||voiceRecognition)return;
  const API=voiceSupported();if(!API)return;
  try{
    const r=new API();voiceRecognition=r; r.lang=$("gwVoiceLang")?.value||"ar-IQ";r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
    r.onresult=e=>{
      const spoken=Array.from(e.results||[]).map(x=>x[0]?.transcript||"").join(" ").trim();
      if(!spoken||!voiceMode)return;
      const input=$("input");if(!input)return;
      input.value=spoken;input.dispatchEvent(new Event("input",{bubbles:true}));
      waitingForVoiceReply=true;voiceStatus("سمعتك. Ghost يجهّز الرد...");
      if(typeof window.send==="function")window.send();
      else{waitingForVoiceReply=false;voiceStatus("تعذر العثور على وظيفة إرسال الرسالة.");}
    };
    r.onerror=e=>{
      voiceStatus(e.error==="not-allowed"?"اسمح للمتصفح باستخدام الميكروفون ثم اضغط المايك مجدداً.":"مشكلة في الميكروفون: "+e.error);
      if(e.error==="not-allowed"||e.error==="service-not-allowed")stopVoiceChat();
    };
    r.onend=()=>{
      if(voiceRecognition===r)voiceRecognition=null;
      if(voiceMode&&!waitingForVoiceReply&&!window.speechSynthesis.speaking)setTimeout(startVoiceListening,350);
    };
    r.start();voiceStatus("أستمع إليك...");
  }catch(error){voiceRecognition=null;voiceStatus("تعذر تشغيل الميكروفون. تحقق من إذن الموقع.");}
}
function speakVoiceReply(node){
  if(!voiceMode||!waitingForVoiceReply||!node)return;
  const text=(node.innerText||node.textContent||"").trim();
  if(!text)return;
  waitingForVoiceReply=false;
  const utterance=new SpeechSynthesisUtterance(text.slice(0,5000));
  utterance.lang="ar-IQ";utterance.rate=1;utterance.pitch=1;
  const voices=speechSynthesis.getVoices();
  const arabic=voices.find(v=>/^ar(-|_)/i.test(v.lang));
  if(arabic)utterance.voice=arabic;
  utterance.onstart=()=>voiceStatus("Ghost يتحدث... اضغط المايك لإيقاف المحادثة.");
  utterance.onend=()=>{if(voiceMode){voiceStatus("انتهى الرد. أستمع إليك...");startVoiceListening();}};
  utterance.onerror=()=>{if(voiceMode){voiceStatus("تعذر تشغيل الرد الصوتي؛ سأعود للاستماع.");startVoiceListening();}};
  speechSynthesis.cancel();speechSynthesis.speak(utterance);
}
function watchVoiceReplies(){
  if(voiceReplyObserver||!$("messages"))return;
  voiceReplyObserver=new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes){
      if(node.nodeType!==1)continue;
      const replies=node.matches?.("#messages .ai")?[node]:Array.from(node.querySelectorAll?.("#messages .ai,.ai")||[]);
      for(const reply of replies)if(waitingForVoiceReply){speakVoiceReply(reply);return;}
    }
  });
  voiceReplyObserver.observe($("messages"),{childList:true,subtree:true});
}
function speakLast(){if(!window.speechSynthesis)return $("gwVoiceStatus").textContent="قراءة الصوت غير مدعومة.";const list=[...document.querySelectorAll("#messages .ai")],last=list[list.length-1];if(!last)return $("gwVoiceStatus").textContent="لا يوجد رد بعد.";speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(last.innerText.slice(0,5000));u.lang="ar-IQ";const v=speechSynthesis.getVoices().find(x=>/^ar(-|_)/i.test(x.lang));if(v)u.voice=v;speechSynthesis.speak(u);$("gwVoiceStatus").textContent="تتم قراءة آخر رد."}
function modelContext(){const out=[],p=project();if(p)out.push("المشروع النشط: "+p.name+"\n"+p.instructions);if(agents[agent])out.push("الدور الحالي: "+agents[agent][0]+"\n"+agents[agent][1]);if(memories.length)out.push("ذاكرة المستخدم المحلية:\n"+memories.map((m,i)=>(i+1)+". "+m.text).join("\n"));if(file)out.push("ملف المستخدم ("+file.name+"):\n"+file.text);return out.filter(Boolean).join("\n\n")}
function wrapModel(){window.GhostWorkspaceContext=modelContext}
function init(){
  addStyles();
  initUI();
  watchVoiceReplies();
  wrapModel();
  const openButton=$("gwOpen"),voiceButton=$("gwVoice");
  if(!openButton||!voiceButton) throw new Error("لم يتم العثور على أزرار مساحة العمل أو المايك.");
  console.info("Ghost Workspace initialized",{openButton:!!openButton,voiceButton:!!voiceButton,modal:!!$("gwModal")});
}
try{init();}catch(error){
  console.error("Ghost Workspace initialization failed:",error);
  const status=document.getElementById("status");
  if(status){status.textContent="● تعذر تحميل مساحة العمل";status.style.color="#ff8585";}
  const openButton=document.getElementById("gwOpen");
  if(openButton)openButton.addEventListener("click",()=>alert("تعذر تشغيل مساحة العمل: "+error.message));
  const voiceButton=document.getElementById("gwVoice");
  if(voiceButton)voiceButton.addEventListener("click",()=>alert("تعذر تشغيل المايك: "+error.message));
}
})();