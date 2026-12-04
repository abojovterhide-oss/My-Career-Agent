(function(){
var $=function(s){return document.querySelector(s)};
var mem={};
function load(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return mem[k]!==undefined?mem[k]:d}}
function save(k,v){mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}

var STATUSES=["Saved","Applied","Interview","Offer","Rejected"];
var REDFLAGS=[
 [/registration fee|application fee|pay\s.*(to apply|for training|for a uniform)|processing fee/i,"Asks you to pay money"],
 [/whatsapp only|telegram|text us on/i,"Hiring only through chat apps"],
 [/@(gmail|yahoo|hotmail|outlook)\.com/i,"Personal email instead of a company domain"],
 [/no experience (needed|required).*(₦|\$|n)\s?\d{3},?\d{3}/i,"Very high pay for no experience"],
 [/urgent(ly)? (hiring|needed)|apply immediately|limited slots/i,"Pressure to act fast"],
 [/send (a )?copy of (your )?(passport|id|bvn|nin)|bank (details|account number)/i,"Asks for sensitive ID or bank details early"],
 [/guaranteed (job|placement|income)/i,"Guarantees a job or income"],
 [/work from home.*(earn|make).*(daily|per day)/i,"Get-rich-style remote work claim"]
];
function scan(t){var r=[];REDFLAGS.forEach(function(f){if(f[0].test(t))r.push(f[1])});return r}

var jobs=load("ca_jobs",[]);
function persist(){save("ca_jobs",jobs)}

/* ---------- routing ---------- */
var VIEWS=["home","jobs","cv","prep"];
function route(){
  var h=location.hash.slice(1);var v=VIEWS.indexOf(h)>-1?h:"home";
  document.querySelectorAll("[data-view]").forEach(function(s){s.hidden=s.getAttribute("data-view")!==v});
  document.querySelectorAll("nav a").forEach(function(a){a.classList.toggle("on",a.getAttribute("href")==="#"+v)});
  if(v==="home")renderHome();
  if(v==="jobs")renderJobs();
  if(v==="cv"||v==="prep")fillPicks();
}
addEventListener("hashchange",route);

/* ---------- home ---------- */
var TIPS=["Follow up 5 to 7 days after applying. A short, polite email stands out.","Always check the sender’s email domain. Real employers rarely use free email addresses.","Mirror the job description’s exact keywords in your CV where they are true.","Never pay to get a job. Real recruiters do not charge candidates.","Prepare three short stories (problem, action, result) you can reuse in any interview."];
function isDue(j){
  if(!j.followup||j.status==="Offer"||j.status==="Rejected")return false;
  var t=new Date();var today=t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");
  return j.followup<=today;
}
function renderHome(){
  var c={};STATUSES.forEach(function(s){c[s]=0});jobs.forEach(function(j){c[j.status]=(c[j.status]||0)+1});
  $("#stats").innerHTML=STATUSES.map(function(s){return '<div class="stat"><b>'+c[s]+'</b><span>'+s+'</span></div>'}).join("");
  var due=jobs.filter(isDue);
  $("#dueList").innerHTML=due.length?due.map(function(j){return '<div class="due">🔔 '+esc(j.title)+' at '+esc(j.company)+' ('+esc(j.followup)+')</div><br>'}).join(""):'<p class="muted">Nothing due. Add jobs on the Jobs tab.</p>';
  $("#tip").textContent=TIPS[new Date().getDate()%TIPS.length];
}

/* ---------- jobs ---------- */
$("#add").onclick=function(){
  var title=$("#title").value.trim(),company=$("#company").value.trim();
  if(!title||!company){$("#addMsg").textContent="Please enter a title and a company.";return}
  var desc=$("#desc").value;
  jobs.unshift({title:title,company:company,desc:desc,flags:scan(desc),status:"Saved",followup:$("#followup").value});
  persist();
  ["#title","#company","#desc","#followup"].forEach(function(s){$(s).value=""});
  $("#addMsg").textContent="Added ✓";
  renderJobs();
};
function renderJobs(){
  $("#list").innerHTML=jobs.length?jobs.map(function(j,i){
    return '<div class="job"><b>'+esc(j.title)+'</b> at '+esc(j.company)+
    '<div class="row"><select data-i="'+i+'" aria-label="Status">'+STATUSES.map(function(s){return '<option'+(s===j.status?' selected':'')+'>'+s+'</option>'}).join("")+'</select>'+
    '<button class="ghost" data-del="'+i+'">Delete</button></div>'+
    (isDue(j)?'<div class="due">🔔 Time to follow up</div>':'')+
    (j.flags.length?'<div class="flag">⚠️ '+j.flags.map(esc).join("; ")+'</div>':(j.desc?'<div class="good">✅ No red flags found</div>':''))+
    '</div>'}).join(""):'<p class="muted">No jobs yet. Add your first one above.</p>';
}
$("#list").addEventListener("change",function(e){
  var i=e.target.getAttribute("data-i");
  if(i!==null){jobs[i].status=e.target.value;persist();renderJobs()}
});
$("#list").addEventListener("click",function(e){
  var d=e.target.getAttribute("data-del");
  if(d!==null){jobs.splice(+d,1);persist();renderJobs()}
});

/* ---------- keywords ---------- */
var STOP=new Set("the and for with that this from your will have are our you not but can all any has was were their they them than then into out who what when where which while about over under more most such other also able must may should would could just like etc per via within across including include required requirements responsibilities role job work working team years year experience skills ability strong good new use used using well plus candidate position company apply applicants looking join opportunity".split(" "));
function keywords(t,n){
  var c={};(t.toLowerCase().match(/[a-z][a-z+#.\-]{2,}/g)||[]).forEach(function(w){
    w=w.replace(/[.\-]+$/,"");if(w.length>3&&!STOP.has(w))c[w]=(c[w]||0)+1});
  return Object.keys(c).sort(function(a,b){return c[b]-c[a]}).slice(0,n||15);
}
function fillPicks(){
  var o='<option value="">Choose…</option>'+jobs.map(function(j,i){return '<option value="'+i+'">'+esc(j.title)+' – '+esc(j.company)+'</option>'}).join("");
  $("#cvPick").innerHTML=o;$("#prepPick").innerHTML=o;
  $("#cvText").value=load("ca_cv","");
}
$("#cvText").addEventListener("input",function(){save("ca_cv",this.value)});
$("#cvPick").addEventListener("change",function(){
  if(this.value!==""){$("#jd").value=jobs[this.value].desc||"";window._pickedJob=jobs[this.value]}
});

/* ---------- CV tailor ---------- */
$("#analyze").onclick=function(){
  var cv=$("#cvText").value.toLowerCase(),jd=$("#jd").value;
  var out=$("#cvOut");out.hidden=false;
  if(!jd.trim()||!cv.trim()){out.innerHTML='<p class="muted">Paste both your CV and a job description first.</p>';return}
  var kws=keywords(jd,15);
  var hit=kws.filter(function(k){return cv.indexOf(k)>-1}),miss=kws.filter(function(k){return cv.indexOf(k)===-1});
  var pct=Math.round(hit.length/kws.length*100);
  var j=window._pickedJob||{};
  var role=j.title||"this role",co=j.company?" at "+j.company:"";
  var top=hit.slice(0,4).join(", ")||"the key areas of the role";
  var summary="Motivated professional with hands-on experience in "+top+". Applying for "+role+co+", ready to contribute from day one with a focus on quality, accuracy and results.";
  out.innerHTML='<h2>Match: '+pct+'%</h2><div class="bar"><i style="width:'+pct+'%"></i></div>'+
   '<p class="muted">Already in your CV</p>'+(hit.map(function(k){return '<span class="chip hit">'+esc(k)+'</span>'}).join("")||'<span class="muted">None yet</span>')+
   '<p class="muted">Missing. Add them only where they are true.</p>'+(miss.map(function(k){return '<span class="chip miss">'+esc(k)+'</span>'}).join("")||'<span class="muted">Nothing missing 🎉</span>')+
   '<p class="muted">Suggested summary (edit before using)</p><pre id="sum">'+esc(summary)+'</pre><button class="ghost" id="copy">Copy summary</button>';
  $("#copy").onclick=function(){try{navigator.clipboard.writeText(summary);this.textContent="Copied ✓"}catch(e){this.textContent="Select and copy manually"}};
};

/* ---------- interview prep ---------- */
$("#prepGo").onclick=function(){
  var out=$("#prepOut");out.hidden=false;
  var v=$("#prepPick").value;
  if(v===""){out.innerHTML='<p class="muted">Pick a saved job first.</p>';return}
  var j=jobs[v],kws=keywords(j.desc||"",4);
  var qs=["Tell me about yourself and why you applied for the "+j.title+" role.","Why do you want to work at "+j.company+"?","Describe a time you solved a difficult problem at work.","What is your biggest strength, and one area you are improving?","Where do you see yourself in three years?"];
  kws.forEach(function(k){qs.push("Describe a time you used “"+k+"”. What was the result?")});
  out.innerHTML='<h2>'+esc(j.title)+' at '+esc(j.company)+'</h2><p class="muted">Practice answering out loud using Situation, Action, Result.</p><ul class="q">'+qs.map(function(q){return '<li>'+esc(q)+'</li>'}).join("")+'</ul>'+
   '<h2>Before the day</h2><ul class="q"><li>Research '+esc(j.company)+': products, news, values.</li><li>Prepare two questions to ask them.</li><li>Have copies of your certificates ready.</li><li>Plan your route or test your video link early.</li></ul>';
};

route();
})();