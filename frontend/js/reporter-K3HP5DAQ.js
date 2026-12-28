import{a as xe,b as dt,c as pt}from"./chunk-CRV3KNTO.js";var vt=xe(dt());var ht=xe(pt());window.VeilReporter=(()=>{let x=window.VeilUI,{html:r,raw:E}=window.VeilHTML,m=e=>E(x.icon(e)),u={stage:1,type:"",title:"",summary:"",details:"",files:[],retention:"30d",burnOnRead:!1,evidenceConfirm:!1},R=null,Z=["Details","Evidence","Retention","Review","Protect"],ke=[{v:"24h",ttl:1,title:"24 hours",desc:"Open for 24 hours. At expiry, the case can no longer be opened."},{v:"7d",ttl:7,title:"7 days",desc:"Open for 7 days. At expiry, the case can no longer be opened."},{v:"30d",ttl:30,title:"30 days",desc:"Open for 30 days. At expiry, the case can no longer be opened."},{v:"90d",ttl:90,title:"90 days",desc:"Open for 90 days. At expiry, the case can no longer be opened."}],$e=20,Se=100*1024*1024,_e="https://www.wikipedia.org/",Te={stage:1,type:"",title:"",summary:"",details:"",files:[],retention:"30d",burnOnRead:!1,evidenceConfirm:!1};function ne(){Object.assign(u,{...Te,files:[]})}function ee(){let e=window.VeilConfig||{};return{quickExitUrl:e.quickExitUrl||_e,maxFiles:Number(e.maxFilesPerCase)>0?Number(e.maxFilesPerCase):$e,maxUploadSize:Number(e.maxUploadSize)>0?Number(e.maxUploadSize):Se}}let ie=!1;function Ee(){return!!(u.type||u.title||u.summary||u.details||u.files.length||u.burnOnRead||u.evidenceConfirm||u.retention!=="30d"||u.stage>1)}function Ce(){if(document.getElementById("wizard-body"))return Ee();let e=document.getElementById("case-created-root");return e?e.dataset.saved!=="true":!1}window.addEventListener("beforeunload",e=>{ie||!Ce()||(e.preventDefault(),e.returnValue="")});function Le(){ie=!0,ne(),z=null;try{sessionStorage.removeItem("veildrop-case-id")}catch{}window.location.replace(ee().quickExitUrl)}function te(e){let t=e.querySelector("[data-quick-exit]");t&&t.addEventListener("click",s=>{s.preventDefault(),Le()})}function j(e,t){e&&(e.textContent="",window.setTimeout(()=>{e.isConnected&&(e.textContent=t)},30))}let qe="";async function H(e,t={}){t=Object.assign({},t);let s=Object.assign({},t.headers||{}),a=/^\/api\/v1\/reporter\/cases\/([^/?#]+)/.exec(e);a&&z&&z.proof&&decodeURIComponent(a[1])===z.case_id&&(s["X-Reporter-Proof"]=z.proof),t.headers=s;let c=await fetch(qe+e,t),n=null;try{n=await c.json()}catch{}if(!c.ok){let i=new Error(n&&n.detail||"HTTP "+c.status);throw i.status=c.status,i.detail=n&&n.detail,i}return n}let z=null;function re(e,t,s){z={case_id:e,recovery:t,proof:s||null}}function Ae(){return z}function oe(e){try{sessionStorage.setItem("veildrop-case-id",e)}catch{}}function Ie(){z=null;try{sessionStorage.removeItem("veildrop-reporter"),sessionStorage.removeItem("veildrop-case-id")}catch{}}function Re(){try{return sessionStorage.getItem("veildrop-case-id")||null}catch{return null}}let b=window.VeilCrypto,C=window.VeilPQ,V=null;async function ce(){if(V!==null)return V;try{let e=await H("/api/v1/config");V=e&&e.case_code_salt||""}catch{V=""}return V}async function le(e){let t=String(e||"").trim();if(!t)return null;let s=C?C.parseCode(t):null;try{return s?(await C.deriveCaseKeys(s,await ce())).kek:await b.deriveKek(b.hexToBytes(t.toLowerCase()))}catch{return null}}function B(e){let t=new Error(e);return t.security=!0,t}async function De(e){if(!C)throw B("The post-quantum encryption module did not load. The report was not sent.");let t;try{t=await H("/api/v1/recipient-keys")}catch{throw B("Recipient keys could not be loaded. The report was not sent.")}let s=t&&Array.isArray(t.keys)?t.keys:null;if(!s)throw B("The vault sent an invalid recipient key list. The report was not sent.");if(!s.length)return{envelopes:[],skipped:0};let c=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"";if(!c)throw B("This build has no pinned org root key. The report was not sent.");let n=b.hexToBytes(c);if(t.root_public_key&&String(t.root_public_key).toLowerCase()!==c.toLowerCase())throw B("The vault published an unexpected root key. The report was not sent.");let i=[],d=0;for(let l of s){let y=String(l&&l.algorithm||""),g="";if(y===C.RECIPIENT_ALGORITHM_V1)g=C.ENVELOPE_ALGORITHM_V1;else if(y===C.RECIPIENT_ALGORITHM_V2)g=C.ENVELOPE_ALGORITHM_V2;else throw B("The vault sent a recipient key with an unsupported algorithm. The report was not sent.");let _,w,v,p;try{_=b.hexToBytes(l.mlkem_public_key),w=b.hexToBytes(l.mldsa_public_key),v=b.hexToBytes(l.x25519_public_key),p=b.hexToBytes(l.root_signature)}catch{throw B("The vault sent a malformed recipient key. The report was not sent.")}if(!C.verifyRecipientKey(n,p,l.investigator_id,_,w,v,y))throw B("A recipient key failed signature verification. The report was not sent.");let o,f;try{o=C.hybridEncapsulateFor(g,_,v),f=await b.wrapDek(o.sharedSecret,e)}catch{d+=1;continue}let $=new Uint8Array(o.xCipherText.length+o.kemCipherText.length+f.length);$.set(o.xCipherText,0),$.set(o.kemCipherText,o.xCipherText.length),$.set(f,o.xCipherText.length+o.kemCipherText.length),i.push({investigator_id:l.investigator_id,algorithm:g,wrapped_dek:b.bytesToHex($)})}if(!i.length)throw B("No recipient key could be used, so the report was not sent. Ask an investigator to register their keys again.");return{envelopes:i,skipped:d}}async function de(e,t){if(!e||!e.envelope||!t)return{ok:!1,report:null,messages:[]};try{let s=await b.deriveReporterProof(t),a=await b.unwrapDek(t,b.hexToBytes(e.envelope.wrapped_dek)),c=[],n=null;for(let i of e.messages||[]){let d=i.aad?b.parseObjectAad(b.hexToBytes(i.aad)):null,l=null,y=i.burn_after_read&&i.sender_type==="investigator"&&!i.consumed_at;if(d&&!y)try{let g=await b.decryptObject(a,d.purpose,d.objectId,b.hexToBytes(i.ciphertext),b.hexToBytes(i.nonce),b.hexToBytes(i.tag),d.version);if(l=b.toUtf8(g),d.purpose==="report")try{n=JSON.parse(l)}catch{n={title:"",summary:l}}}catch{l=null}c.push({...i,_plaintext:l,_parsed:d})}return{ok:!0,dek:a,messages:c,report:n,proof:s}}catch{return{ok:!1,report:null,messages:[]}}}async function He(e,t){let s=await le(t);return s?de(e,s):{ok:!1,report:null,messages:[]}}function ze(e,t){let s=new Date(t).getTime()-new Date(e).getTime();if(!Number.isFinite(s))return x.formatDate(t);let a=Math.round(s/864e5);return`${x.formatDate(t)} (${a} day${a===1?"":"s"} after creation)`}function Be(e){return Math.max(0,Math.ceil((new Date(e).getTime()-Date.now())/864e5))}function U(e){return e>=1024*1024?(e/(1024*1024)).toFixed(1)+" MB":e>=1024?Math.round(e/1024)+" KB":e+" B"}function pe(e){let t=String(e&&e.type||"").toLowerCase(),s=String(e&&e.name||"").toLowerCase(),a=s.includes(".")?s.split(".").pop():"";return t.startsWith("image/")?"Image":t==="application/pdf"||a==="pdf"?"PDF":t.includes("spreadsheet")||t.includes("excel")||["xls","xlsx","csv","ods"].includes(a)?"Spreadsheet":t.includes("word")||t.includes("document")||["doc","docx","odt","rtf"].includes(a)?"Document":t.includes("zip")||t.includes("archive")||t.includes("compressed")||["zip","rar","7z","tar","gz"].includes(a)?"Archive":t.startsWith("audio/")||["mp3","wav","ogg","m4a"].includes(a)?"Audio":t.startsWith("video/")||["mp4","mov","webm","avi","mkv"].includes(a)?"Video":t.startsWith("text/")||["txt","md","log"].includes(a)?"Text":t.includes("json")||a==="json"?"Data":"File"}function Oe(e){return{open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"}[e]||e}function Me(e){return e==="open"||e==="under_review"?"badge-success":e==="closed"||e==="expired"?"badge-outline":"badge-info"}function ue(e){return!e||e==="application/octet-stream"?"File":e.includes("pdf")?"PDF":e.includes("spreadsheet")||e.includes("excel")||e.includes("csv")?"Spreadsheet":e.includes("image")?"Image":e.includes("zip")||e.includes("archive")?"Archive":e.includes("json")||e.includes("text")?"Text":e.split("/").pop().toUpperCase()}function P(e,t={}){return r`
      <div class="site reporter-site">
        <header class="site-nav flow-nav${t.quickExit?" quick-flow":""}" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <span class="flow-nav-note">${m("lock")} Sealed in your browser</span>
            <nav class="nav-actions" aria-label="Primary">
              ${t.quickExit?r`<button type="button" class="btn btn-ghost quick-exit-btn" data-quick-exit aria-describedby="quick-exit-note">Quick exit</button>`:""}
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${E(x.themeIcon(window.VeilTheme?window.VeilTheme.current():"light"))}</button>
              <a class="btn btn-ghost flow-nav-back" href="${t.actionHref||"#/"}">${t.actionLabel||"Back to home"}</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">${e}</main>
      </div>`}function Y(e,t,s,a){return r`
      <div class="flow-head">
        ${a?r`<span class="flow-head-icon">${m(a)}</span>`:""}
        <span class="kicker">${e}</span>
        <h1>${t}</h1>
        <p>${s}</p>
      </div>`}function Ue(e){R=e,ne(),e.innerHTML=E(P(r`
      <section class="flow-section submit-flow">
        <div class="container flow-narrow">
          ${Y("Confidential report","Submit a confidential report","Encrypted in your browser before upload. Take your time. Nothing leaves this page until you seal and submit.")}
          <p class="quick-exit-note" id="quick-exit-note">Quick exit opens a neutral page in this tab. It does not erase your browser history. Use a private window if you need more privacy.</p>
          <div class="wizard-progress">
            <ol class="wizard-steps" aria-label="Report progress">
              ${Z.map((t,s)=>r`
                <li class="wstep" data-step="${s+1}">
                  <span class="ws-dot" aria-hidden="true">${s+1}</span>
                  <span class="ws-label">${t}</span>
                  <span class="ws-state sr-only" data-state-label></span>
                </li>`)}
            </ol>
            <p class="wizard-steps-compact" aria-hidden="true">Step 1 of 5: Details</p>
          </div>
          <div id="wizard-live" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
          <div id="wizard-body"></div>
        </div>
      </section>`,{actionHref:"#/",actionLabel:"Cancel",quickExit:!0})),te(e),D(e,{focus:!1})}function D(e,{focus:t=!0}={}){let s=e.querySelector("#wizard-body"),a=u.stage;e.querySelectorAll(".wstep").forEach(n=>{let i=Number(n.dataset.step),d=i<a,l=i===a,y=i>a;n.classList.toggle("active",l),n.classList.toggle("done",d),n.dataset.state=d?"done":l?"current":"upcoming";let g=n.querySelector(".ws-dot");g&&(g.textContent=d?"\u2713":String(i));let _=n.querySelector("[data-state-label]");_&&(_.textContent=d?"Completed":l?"Current step":"Upcoming"),l?n.setAttribute("aria-current","step"):n.removeAttribute("aria-current"),y?n.setAttribute("data-upcoming","true"):n.removeAttribute("data-upcoming")});let c=e.querySelector(".wizard-steps-compact");if(c&&(c.textContent=`Step ${a} of 5: ${Z[a-1]}`),a===1?Pe(s):a===2?je(s):a===3?Ve(s):a===4?Ke(s):a===5&&Xe(s,e),t){let n=e.querySelector("#wizard-live");j(n,`Step ${a} of 5: ${Z[a-1]}`);let i=s.querySelector("#wizard-step-heading");i&&i.focus()}}function J(e,{back:t=!0,nextLabel:s="Continue",nextDisabled:a=!1,nextAction:c,backAction:n}={}){let i=document.createElement("div");i.className="wizard-nav",i.innerHTML=r`
      ${t?r`<button type="button" class="btn btn-ghost" data-wz="back">Back</button>`:r`<span class="wizard-nav-spacer"></span>`}
      <button type="button" class="btn btn-primary" data-wz="next" ${a?E("disabled"):""}>${s}</button>`,i.querySelector("[data-wz='back']")?.addEventListener("click",()=>{if(n){n();return}u.stage--,D(R)}),i.querySelector("[data-wz='next']")?.addEventListener("click",d=>{d.currentTarget.disabled||c&&c()}),e.appendChild(i)}function Ne(e,t){let s=e.querySelector("#error-summary");s&&(s.innerHTML=r`
      <h3>There is a problem</h3>
      <ul>${t.map(a=>r`<li><a href="#${a.id}" data-error-link="${a.id}">${a.message}</a></li>`)}</ul>`,s.classList.remove("hidden"),s.querySelectorAll("[data-error-link]").forEach(a=>a.addEventListener("click",c=>{c.preventDefault();let n=e.querySelector(`#${a.dataset.errorLink}`);n&&n.focus()})))}function Fe(e){let t=e.querySelector("#error-summary");t&&(t.classList.add("hidden"),t.innerHTML="")}function Pe(e){let t=[{id:"Ethics & conduct",desc:"Harassment, discrimination, conflicts of interest",icon:"users"},{id:"Fraud & finance",desc:"Misuse of funds, kickbacks, misstatement",icon:"file"},{id:"Security & safety",desc:"Breaches, insider threats, unsafe practices",icon:"shield"},{id:"Privacy concern",desc:"Handling of personal or confidential data",icon:"lock"},{id:"Organizational misconduct",desc:"Abuse of process or authority",icon:"alert"},{id:"Other",desc:"Something else you need to share",icon:"edit"}],s=u.type||t[0].id;e.innerHTML=r`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Details</h2>
        <p class="wizard-sub">Tell the receiving team what this is about. Nothing here is required.</p>
        <div class="alert alert-info">
          <span class="icon">${m("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Protected on this device first</span>
            <span>Nothing you type or attach leaves this browser until you choose to seal and submit.</span>
          </div>
        </div>
        <div class="field cat-field">
          <span class="field-label" id="cat-label">What are you reporting?</span>
          <span class="field-hint" id="cat-hint">Optional. Choose the closest category so the right team can review it.</span>
          <div class="cat-grid" role="radiogroup" aria-labelledby="cat-label" aria-describedby="cat-hint">
            ${t.map(d=>r`
              <button type="button" class="cat-card ${u.type===d.id?"selected":""}" data-cat="${d.id}" role="radio" aria-checked="${u.type===d.id?"true":"false"}" tabindex="${d.id===s?0:-1}">
                <span class="cat-icon">${m(d.icon)}</span>
                <strong>${d.id}</strong>
                <span>${d.desc}</span>
              </button>`)}
          </div>
        </div>
        <div class="field">
          <label for="f-title">Title <span class="field-hint">— optional, keep it factual</span></label>
          <input class="input" id="f-title" type="text" maxlength="120" value="${u.title}" placeholder="e.g. Undisclosed vendor payments in procurement" autocomplete="off" aria-describedby="f-title-hint" />
          <p class="field-hint" id="f-title-hint">A short line helps the receiving team find your report. Do not include your name.</p>
        </div>
        <div class="field">
          <label for="f-summary">Summary <span class="field-hint">— optional, one or two lines</span></label>
          <textarea class="textarea" id="f-summary" rows="3" maxlength="400" placeholder="A short overview for the receiving team." aria-describedby="f-summary-count">${u.summary}</textarea>
          <div class="char-count" id="f-summary-count" data-count="f-summary">${u.summary.length}/400</div>
        </div>
        <div class="field">
          <label for="f-details">What happened? <span class="field-hint">— optional, add as much as you're comfortable sharing</span></label>
          <textarea class="textarea" id="f-details" rows="6" placeholder="Who, what, when, where — and anything you think matters. Avoid identifying yourself." aria-describedby="f-details-count">${u.details}</textarea>
          <div class="char-count" id="f-details-count" data-count="f-details">${u.details.length} characters</div>
        </div>
      </div>`;let a=[...e.querySelectorAll(".cat-card")],c=(d,l=!1)=>{a.forEach(y=>{let g=y===d;y.classList.toggle("selected",g),y.setAttribute("aria-checked",String(g)),y.tabIndex=g?0:-1}),u.type=d.dataset.cat||"",l&&d.focus()};a.forEach((d,l)=>{d.addEventListener("click",()=>c(d)),d.addEventListener("keydown",y=>{let g=l;if(y.key==="ArrowRight"||y.key==="ArrowDown")g=(l+1)%a.length;else if(y.key==="ArrowLeft"||y.key==="ArrowUp")g=(l-1+a.length)%a.length;else if(y.key==="Home")g=0;else if(y.key==="End")g=a.length-1;else if(y.key===" "||y.key==="Enter"){y.preventDefault(),c(d,!0);return}else return;y.preventDefault(),c(a[g],!0)})});let n=()=>{u.type=e.querySelector(".cat-card.selected")?.dataset.cat||"",u.title=e.querySelector("#f-title").value.trim(),u.summary=e.querySelector("#f-summary").value.trim(),u.details=e.querySelector("#f-details").value.trim(),u.stage=2,D(R)},i=()=>{u.title=e.querySelector("#f-title").value,u.summary=e.querySelector("#f-summary").value,u.details=e.querySelector("#f-details").value};["#f-title","#f-summary","#f-details"].forEach(d=>e.querySelector(d).addEventListener("input",i)),e.querySelector("#f-details").addEventListener("input",d=>{e.querySelector('[data-count="f-details"]').textContent=d.target.value.length+" characters"}),e.querySelector("#f-summary").addEventListener("input",d=>{let l=e.querySelector('[data-count="f-summary"]');l.textContent=d.target.value.length+"/400",l.classList.toggle("near",d.target.value.length>350)}),J(e,{back:!1,nextLabel:"Continue",nextAction:n})}function je(e){let t=ee(),s=t.maxFiles,a=t.maxUploadSize;e.innerHTML=r`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Evidence</h2>
        <p class="wizard-sub">Attach files that support your report. You can continue with no files.</p>
        <div id="error-summary" class="error-summary hidden" role="alert" tabindex="-1"></div>
        <p class="field-hint" id="evidence-limits">Limits: up to ${s} files, ${U(a)} per file.</p>
        <div class="field" id="drop-field">
          <span class="field-label" id="evidence-files-label">Files</span>
          <div class="dropzone-wrap" id="dropzone-wrap">
            <button type="button" class="dropzone" id="dropzone" aria-labelledby="evidence-files-label evidence-drop-title evidence-drop-hint" aria-describedby="evidence-limits evidence-meta evidence-file-error">
              <span class="dropzone-icon">${m("file")}</span>
              <span class="dropzone-title" id="evidence-drop-title">Add files</span>
              <span class="dropzone-hint" id="evidence-drop-hint">Select files or drop them here.</span>
            </button>
          </div>
          <p class="field-hint" id="evidence-meta">Images are re-encoded on this device, which strips metadata. Other files may still contain metadata such as author and location — remove it first if that matters to you.</p>
          <p class="field-error" id="evidence-file-error"></p>
        </div>
        <ul class="file-list" id="file-list"></ul>
        <div class="field" id="ev-confirm-field">
          <label class="check">
            <input type="checkbox" id="f-ev-confirm" aria-describedby="f-ev-confirm-hint f-ev-confirm-error" ${u.evidenceConfirm?E("checked"):""} />
            <span class="check-text">I understand my files may contain personal details or metadata, and I have removed what I do not want to share.<span class="hint" id="f-ev-confirm-hint">Images are re-encoded on this device. Other files are sent as they are.</span></span>
          </label>
          <p class="field-error" id="f-ev-confirm-error">Confirm this before you continue.</p>
        </div>
      </div>`;let c=e.querySelector("#file-list"),n=e.querySelector("#f-ev-confirm"),i=e.querySelector("#drop-field"),d=e.querySelector("#dropzone"),l=e.querySelector("#dropzone-wrap"),y=e.querySelector("#evidence-file-error"),g=()=>{y.textContent="",i.classList.remove("invalid"),d.setAttribute("aria-invalid","false")},_=o=>{y.textContent=o,i.classList.add("invalid"),d.setAttribute("aria-invalid","true")},w=()=>{c.innerHTML=r`${u.files.map((o,f)=>r`
        <li class="file-row">
          <span class="file-icon">${m("file")}</span>
          <div class="file-meta">
            <div class="file-name">${o.name}</div>
            <div class="file-info"><span class="file-type">${pe(o.raw)}</span><span class="file-size">${U(o.raw?o.raw.size:0)}</span></div>
            <div class="file-states">
              <span class="file-status">${m("check")} <span>${o.fp===null?"Fingerprinting on this device\u2026":o.fp?"Fingerprinted on this device":"Fingerprint unavailable"}</span></span>
              <span class="file-next">${m("lock")} <span>Encrypted when you seal</span></span>
            </div>
          </div>
          <button type="button" class="btn-icon sm" data-remove="${f}" aria-label="Remove ${o.name}">${m("trash")}</button>
        </li>`)}`,c.querySelectorAll("[data-remove]").forEach(o=>o.addEventListener("click",()=>{u.files.splice(Number(o.dataset.remove),1),w(),d.focus()}))};w();let v=async o=>{try{let f=await o.raw.arrayBuffer(),$=await crypto.subtle.digest("SHA-256",f);o.fp=b.bytesToHex(new Uint8Array($)).slice(0,16)}catch{o.fp=""}},p=async o=>{let f=[...o];if(!f.length)return;g();let $=[],q=[];for(let S of f){if(u.files.length+$.length>=s){q.push(`${S.name} is over the ${s} file limit`);continue}if(S.size>a){q.push(`${S.name} is larger than ${U(a)}`);continue}let T=S;if(S.type&&S.type.startsWith("image/")&&typeof createImageBitmap=="function")try{let h=await createImageBitmap(S),k=document.createElement("canvas");k.width=h.width,k.height=h.height,k.getContext("2d").drawImage(h,0,0);let L=await new Promise(I=>k.toBlob(I,"image/png"));h.close&&h.close(),L&&(T=new File([L],S.name.replace(/\.[^.]+$/,"")+".png",{type:"image/png"}))}catch{T=S}$.push({name:T.name,raw:T,fp:null})}q.length&&_(`Some files were not added. ${q.join("; ")}.`),$.length&&(u.files.push(...$),w(),await Promise.all($.map(v)),w())};d.addEventListener("click",()=>{let o=document.createElement("input");o.type="file",o.multiple=!0,o.addEventListener("change",()=>p(o.files)),o.click()}),["dragover","dragenter"].forEach(o=>l.addEventListener(o,f=>{f.preventDefault(),d.classList.add("dragover")})),["dragleave","drop"].forEach(o=>l.addEventListener(o,f=>{f.preventDefault(),d.classList.remove("dragover")})),l.addEventListener("drop",o=>{o.dataTransfer&&p(o.dataTransfer.files)}),n.addEventListener("change",()=>{u.evidenceConfirm=n.checked,n.checked&&(n.closest(".field").classList.remove("invalid"),n.setAttribute("aria-invalid","false"),Fe(e))}),J(e,{back:!0,nextLabel:"Continue",nextAction:()=>{if(!n.checked){n.closest(".field").classList.add("invalid"),n.setAttribute("aria-invalid","true"),Ne(e,[{id:"f-ev-confirm",message:"Confirm you have removed what you do not want to share."}]),n.focus();return}u.evidenceConfirm=!0,u.stage=3,D(R)}})}function Ve(e){e.innerHTML=r`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Retention</h2>
        <p class="wizard-sub">Choose how long your report and evidence stay open. Retention is fixed once you seal the report.</p>
        <div class="field">
          <span class="field-label" id="retention-label">How long should this case stay open?</span>
          <p class="field-hint" id="retention-help">When retention ends, the case is marked expired and can no longer be opened. Encrypted data stays in storage; it is not deleted automatically.</p>
          <div class="retention-options" role="radiogroup" aria-labelledby="retention-label" aria-describedby="retention-help">
            ${ke.map(s=>r`
              <label class="retention-card ${u.retention===s.v?"selected":""}" data-ret="${s.v}">
                <input type="radio" name="retention" value="${s.v}" ${u.retention===s.v?E("checked"):""} />
                <strong>${s.title}</strong>
                <span class="retention-desc">${s.desc}</span>
                <span class="retention-pick">${m("check")} Selected</span>
              </label>`)}
          </div>
        </div>
        <div class="field">
          <label class="check">
            <input type="checkbox" id="f-burn" aria-describedby="burn-help" ${u.burnOnRead?E("checked"):""} />
            <span class="check-text">Mark my first message as burn-on-read<span class="hint">Optional</span></span>
          </label>
          <p class="field-hint" id="burn-help">The receiving team can open this message once. After the first open, the vault clears its encrypted payload so it cannot be opened again. The message record stays in the database.</p>
        </div>
      </div>`,e.querySelectorAll(".retention-card").forEach(s=>{s.querySelector("input").addEventListener("change",()=>{e.querySelectorAll(".retention-card").forEach(a=>{a.classList.toggle("selected",a===s)}),u.retention=s.dataset.ret||"30d"})});let t=e.querySelector("#f-burn");t.addEventListener("change",()=>{u.burnOnRead=t.checked}),J(e,{back:!0,nextLabel:"Continue",nextAction:()=>{let s=e.querySelector('input[name="retention"]:checked');u.retention=s?s.value:"30d",u.burnOnRead=t.checked,u.stage=4,D(R)}})}function Ye(e){return{"24h":"24 hours","7d":"7 days","30d":"30 days","90d":"90 days",org:"Organization policy (90 days)"}[e]||e}function We(e){return{"24h":1,"7d":7,"30d":30,"90d":90,org:90}[e]||30}function Ke(e){let t=a=>()=>{u.stage=a,D(R)},s=u.files;e.innerHTML=r`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Review</h2>
        <p class="wizard-sub">Check what will be sealed. Use Edit to change any section.</p>
        <div class="review-grid">
          <section class="card review-card" aria-labelledby="review-details-title">
            <div class="card-header">
              <h2 id="review-details-title">Report details</h2>
              <button type="button" class="btn btn-ghost btn-sm edit-link" data-edit="1" aria-label="Edit report details">${m("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${u.type||"Not selected"}</span></div>
                <div class="kv-row"><span class="kv-label">Title</span><span class="kv-value">${u.title||"Not included"}</span></div>
                <div class="kv-row"><span class="kv-label">Summary</span><span class="kv-value">${u.summary||"\u2014"}</span></div>
              </div>
              ${u.details?r`<p>${u.details}</p>`:""}
            </div>
          </section>
          <section class="card review-card" aria-labelledby="review-files-title">
            <div class="card-header">
              <h2 id="review-files-title">Evidence files</h2>
              <button type="button" class="btn btn-ghost btn-sm edit-link" data-edit="2" aria-label="Edit evidence files">${m("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              ${s.length?r`
                <ul class="review-file-list">
                  ${s.map(a=>r`
                    <li class="review-file">
                      <span class="review-file-name">${a.name}</span>
                      <span class="review-file-meta">${pe(a.raw)} · ${U(a.raw?a.raw.size:0)}</span>
                    </li>`)}
                </ul>`:r`<p class="field-hint">No files attached.</p>`}
            </div>
          </section>
          <section class="card review-card" aria-labelledby="review-handling-title">
            <div class="card-header">
              <h2 id="review-handling-title">Retention &amp; handling</h2>
              <button type="button" class="btn btn-ghost btn-sm edit-link" data-edit="3" aria-label="Edit retention and handling">${m("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Retention</span><span class="kv-value">${Ye(u.retention)}</span></div>
                <div class="kv-row"><span class="kv-label">First message</span><span class="kv-value">${u.burnOnRead?"Burn-on-read":"Standard"}</span></div>
                <div class="kv-row"><span class="kv-label">At expiry</span><span class="kv-value">The case can no longer be opened. Encrypted data stays in storage.</span></div>
              </div>
            </div>
          </section>
        </div>
        <div class="alert alert-info">
          <span class="icon">${m("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Ready to seal</span>
            <span>Sealing encrypts your report and files in this browser before anything is sent. You will get a case ID and a 7-part case code. Save both: no one, including VeilDrop, can recover or reset the case code.</span>
          </div>
        </div>
      </div>`,e.querySelectorAll("[data-edit]").forEach(a=>a.addEventListener("click",t(Number(a.dataset.edit)))),J(e,{back:!0,nextLabel:"Seal and submit",nextAction:()=>{u.stage=5,D(R)}})}function Xe(e,t){e.innerHTML=r`
      <div class="wizard-body protect">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Protect</h2>
        <p class="wizard-sub">Sealing your report on this device. Keep this tab open until it finishes.</p>
        <div id="protect-live" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
        <div class="progress-list" id="protect-progress" aria-label="Sealing progress">
          <div class="progress-item" data-phase="prepare"><span class="progress-marker">1</span><span><span class="progress-label">Preparing</span><div class="progress-sub" data-phase-sub>Collecting your report</div></span></div>
          <div class="progress-item" data-phase="encrypt"><span class="progress-marker">2</span><span><span class="progress-label">Encrypting</span><div class="progress-sub" data-phase-sub>Waiting</div></span></div>
          <div class="progress-item" data-phase="upload"><span class="progress-marker">3</span><span><span class="progress-label">Uploading</span><div class="progress-sub" data-phase-sub>Waiting</div></span></div>
        </div>
        <ul class="protect-files hidden" id="protect-files" aria-label="File progress"></ul>
        <div class="wizard-nav protect-actions" id="protect-cancel-row">
          <button type="button" class="btn btn-ghost" id="protect-cancel">Cancel</button>
        </div>
        <div id="protect-result"></div>
      </div>`;let s=e.querySelector("#protect-live"),a=["prepare","encrypt","upload"],c={};a.forEach(h=>{c[h]=e.querySelector(`[data-phase="${h}"]`)});let n=e.querySelector("#protect-files"),i=e.querySelector("#protect-result"),d=e.querySelector("#protect-cancel-row"),l=e.querySelector("#protect-cancel"),y=!1,g=(h,k)=>{let L=c[h]&&c[h].querySelector("[data-phase-sub]");L&&(L.textContent=k)},_=h=>{let k=a.indexOf(h);a.forEach((I,W)=>{let N=c[I];N&&(N.classList.toggle("done",W<k),N.classList.toggle("active",W===k))}),j(s,{prepare:"Preparing your report.",encrypt:"Encrypting on this device.",upload:"Uploading sealed data."}[h]||"")},w=()=>{e.querySelectorAll(".progress-item").forEach(h=>{h.classList.remove("active"),h.classList.add("done")})},v=()=>u.files.filter(h=>h.raw),p=ee().maxUploadSize,o=()=>{let h=v();if(!h.length){n.classList.add("hidden");return}n.classList.remove("hidden"),n.innerHTML=r`${h.map((k,L)=>r`
        <li class="protect-file" data-pfile="${L}">
          <span class="protect-file-name">${k.name}</span>
          <span class="protect-file-state" data-pfile-state="${L}" data-state="waiting">Waiting</span>
        </li>`)}`},f=(h,k,L)=>{let I=e.querySelector(`[data-pfile-state="${h}"]`);I&&(I.textContent=k,I.dataset.state=L||"")};o(),l.addEventListener("click",()=>{y||(y=!0,l.disabled=!0,l.textContent="Cancelling\u2026",j(s,"Cancelling after the current step."))});let $=()=>{e.querySelectorAll(".progress-item.active").forEach(h=>h.classList.remove("active"))},q=h=>{$(),d.classList.add("hidden"),i.innerHTML=r`
        <div class="alert alert-danger alert-spaced protect-result-alert" role="alert" tabindex="-1">
          <span class="icon">${m("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">Your report was not submitted</span>
            <span>${h} Nothing was sent to the vault, and no case was created. Your report is still here — you can try again.</span>
          </div>
        </div>
        <div class="wizard-nav">
          <button type="button" class="btn btn-ghost" id="protect-back">Back to review</button>
          <button type="button" class="btn btn-primary" id="protect-retry">Try again</button>
        </div>`,i.querySelector("#protect-back").addEventListener("click",()=>{u.stage=4,D(R)}),i.querySelector("#protect-retry").addEventListener("click",()=>{u.stage=5,D(R)});let k=i.querySelector(".protect-result-alert");k&&(k.focus({preventScroll:!0}),k.scrollIntoView({block:"center"}))},S=()=>{$(),d.classList.add("hidden"),i.innerHTML=r`
        <div class="alert alert-info alert-spaced protect-result-alert" role="status" tabindex="-1">
          <span class="icon">${m("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Sealing cancelled</span>
            <span>Nothing was sent to the vault, and no case was created. Your report and files are still here.</span>
          </div>
        </div>
        <div class="wizard-nav">
          <button type="button" class="btn btn-ghost" id="protect-back">Back to review</button>
          <button type="button" class="btn btn-primary" id="protect-retry">Try again</button>
        </div>`,i.querySelector("#protect-back").addEventListener("click",()=>{u.stage=4,D(R)}),i.querySelector("#protect-retry").addEventListener("click",()=>{u.stage=5,D(R)});let h=i.querySelector(".protect-result-alert");h&&(h.focus({preventScroll:!0}),h.scrollIntoView({block:"center"}))},T=h=>{if(h&&h.security)return h.message;let k=h&&h.status;return k?k===413?"One of your files is larger than the vault accepts.":k===429?"Too many attempts from this connection. Wait a moment.":k===400||k===422?"The vault could not accept this report. Check your details.":k>=500?"The vault had a problem.":"The vault could not accept the report.":"The vault could not be reached. Check your connection."};(async()=>{try{_("prepare"),g("prepare","Collecting your report");let h=We(u.retention),k="msg-"+b.uuid(),L=JSON.stringify({category:u.type,title:u.title,summary:u.summary||"",details:u.details||""});if(y){S();return}_("encrypt"),g("prepare","Report collected"),g("encrypt","Deriving your case keys");let I=b.randomBytes(32),W=C.pickWords(7),N=C.wordsToCode(W),ye=(await C.deriveCaseKeys(W,await ce())).kek,ae=await b.deriveReporterProof(ye),be=await De(I),ge=be.envelopes,ct=await b.wrapDek(ye,I);g("encrypt","Encrypting the report on this device");let se=await b.encryptObject(I,"report",k,b.toBytes(L));if(g("encrypt","Report encrypted"),y){S();return}_("upload"),g("upload","Creating your case");let F=new FormData;F.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-casecode-argon2id-aes256gcm-v1",wrapped_key:b.bytesToHex(ct),nonce:b.bytesToHex(se.nonce),tag:b.bytesToHex(se.tag),aad:b.bytesToHex(b.objectAad("report",k)),ciphertext:b.bytesToHex(se.ciphertext),crypto_version:1})),F.append("ttl_days",String(h)),F.append("burn_after_read",u.burnOnRead?"true":"false"),u.type&&F.append("category",u.type),F.append("reporter_proof",ae),ge.length&&F.append("recipient_envelopes",JSON.stringify(ge));let K=await H("/api/v1/reporter/cases",{method:"POST",body:F});z={case_id:K.case_id,recovery:N,proof:ae},g("upload","Uploading sealed data");let O=v(),Q=[];if(y)O.forEach((A,G)=>{Q.push(A.name),f(G,"Not uploaded","skipped")});else for(let A=0;A<O.length;A++){let G=O[A];if(y){for(let M=A;M<O.length;M++)Q.push(O[M].name),f(M,"Not uploaded","skipped");break}try{f(A,"Encrypting on this device\u2026","encrypting"),g("upload",`Encrypting file ${A+1} of ${O.length}`),j(s,`Encrypting file ${A+1} of ${O.length}.`);let M="file-"+b.uuid(),me=new Uint8Array(await G.raw.arrayBuffer()),we=b.bucketSize(me.length,p),lt=await b.encryptFileV4(I,M,me,p);f(A,"Uploading\u2026","uploading"),g("upload",`Uploading file ${A+1} of ${O.length}`),j(s,`Uploading file ${A+1} of ${O.length}.`);let X=new FormData;X.append("encrypted_data",b.bytesToHex(lt)),X.append("crypto_metadata",JSON.stringify({algorithm:"AES-256-GCM",version:4,file_id:M,size_bucket:we})),X.append("original_size",String(we)),X.append("content_type","application/octet-stream"),await H(`/api/v1/reporter/cases/${encodeURIComponent(K.case_id)}/evidence`,{method:"POST",body:X}),f(A,"Uploaded","uploaded")}catch{Q.push(G.name),f(A,"Not uploaded","failed")}}w(),be.skipped&&x.toast("One or more recipient keys could not be used; the other recipients still received your report.","warning"),re(K.case_id,N,ae),oe(K.case_id),ve(t,K,{recovery:N,failedFiles:Q,cancelled:y})}catch(h){y?S():q(T(h))}})()}function ve(e,t,s){if(!t||!t.case_id||!s||!s.recovery){e.innerHTML=E(P(r`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${Y("Case credentials","No sealed report to show","Credentials are shown once, immediately after a report is sealed. Start a new report to submit one.","alert")}
            <p class="quick-exit-note" id="quick-exit-note">Quick exit opens a neutral page in this tab. It does not erase your browser history. Use a private window if you need more privacy.</p>
            <div class="flow-actions-center">
              <a class="btn btn-primary" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`,{actionHref:"#/",actionLabel:"Back to home",quickExit:!0})),te(e);let T=e.querySelector(".flow-head h1");T&&(T.setAttribute("tabindex","-1"),T.focus());return}let a=(s.failedFiles||[]).filter(Boolean),c=String(s.recovery||"").trim().split(/[\s\-_]+/).filter(Boolean),n="\u2022\u2022\u2022\u2022\u2022\u2022",i=!1;e.innerHTML=E(P(r`
      <section class="flow-section" id="case-created-root" data-saved="false">
        <div class="container flow-narrow">
          <div class="success-stack">
            ${a.length?r`
              <div class="alert alert-warning" role="alert" id="failed-attachments-alert">
                <span class="icon">${m("alert")}</span>
                <div class="alert-body">
                  <span class="alert-title">${a.length} attachment${a.length===1?"":"s"} did not upload</span>
                  <span>Your report itself is sealed on the vault. ${s.cancelled?"You cancelled before these files finished uploading: ":"These files were not attached: "}${a.join(", ")}. Submit a new report if you need to send them.</span>
                </div>
              </div>`:""}
            ${Y("Report sealed","Your report is sealed.","Your receipt was signed. Your case ID and case code are shown only on this screen. Save both now: without them you cannot open this case again.","shield")}
            <p class="quick-exit-note" id="quick-exit-note">Quick exit opens a neutral page in this tab. It does not erase your browser history. Use a private window if you need more privacy.</p>

            <div class="credential-card" aria-labelledby="credentials-title">
              <div class="credential-head">
                <h2 class="credential-title" id="credentials-title">Your case credentials</h2>
                <span class="badge badge-warning"><span class="dot"></span> Shown once · Save now</span>
              </div>
              <p class="field-hint">Keep this screen private until you have saved both fields.</p>
              <div class="credential-field">
                <span class="credential-label" id="case-id-label">Case ID</span>
                <div class="credential-value mono" id="case-id-value" role="group" aria-labelledby="case-id-label">${t.case_id}</div>
              </div>
              <div class="credential-field">
                <span class="credential-label" id="case-code-label">Case code (7 parts)</span>
                <p class="field-hint" id="case-code-state">Hidden. Select Reveal case code to show it.</p>
                <div class="case-code-grid" id="recovery-value" role="group" aria-labelledby="case-code-label" aria-describedby="case-code-state">
                  ${c.map(()=>r`<span class="code-chip masked" aria-hidden="true">${n}</span>`)}
                </div>
                <div class="code-field-actions">
                  <button type="button" class="btn btn-secondary btn-sm" id="reveal-recovery" aria-controls="recovery-value" aria-expanded="false">${m("eye")} Reveal case code</button>
                </div>
              </div>
              <p class="credential-warn" id="case-code-warning">${m("alert")} <strong>This case code cannot be recovered or reset by anyone, including VeilDrop.</strong> If you lose it, you cannot open this case again.</p>
            </div>

            <div class="rec-card">
              <div class="rec-actions">
                <button type="button" class="btn btn-secondary" id="copy-creds">${m("copy")} Copy</button>
                <button type="button" class="btn btn-secondary" id="download-creds">${m("download")} Download (.txt)</button>
              </div>
              <p class="rec-feedback" id="save-feedback" role="status" aria-live="polite"></p>
              <div class="rec-confirm">
                <label class="check">
                  <input type="checkbox" id="creds-confirm" aria-describedby="creds-confirm-hint continue-reason" />
                  <span class="check-text">I have saved my case ID and case code<span class="hint" id="creds-confirm-hint">You need both to return. VeilDrop cannot recover them for you.</span></span>
                </label>
              </div>
            </div>

            <div class="success-actions">
              <button type="button" class="btn btn-primary btn-lg" id="continue-case" disabled aria-describedby="continue-reason">Continue to my case ${m("arrow")}</button>
            </div>
            <p class="field-hint continue-reason" id="continue-reason">Continue is disabled until you tick the box confirming you saved your case ID and case code.</p>
            <div class="alert alert-info">
              <span class="icon">${m("shield")}</span>
              <div class="alert-body">
                <span class="alert-title">Need to verify your receipt?</span>
                <span>You can verify the signed receipt and envelope fingerprint from your case workspace.</span>
              </div>
            </div>
          </div>
        </div>
      </section>`,{actionHref:"#/",actionLabel:"Back to home",quickExit:!0})),te(e);let d=e.querySelector(".flow-head h1");d&&(d.setAttribute("tabindex","-1"),d.focus());let l=e.querySelector("#case-created-root"),y=[...e.querySelectorAll("#recovery-value .code-chip")],g=e.querySelector("#case-code-state"),_=e.querySelector("#reveal-recovery"),w=()=>{y.forEach((T,h)=>{T.textContent=i?c[h]||"":n,T.classList.toggle("masked",!i),i?T.removeAttribute("aria-hidden"):T.setAttribute("aria-hidden","true")}),e.querySelector("#recovery-value").classList.toggle("revealed",i),g.textContent=i?"Case code revealed. Keep this screen private.":"Hidden. Select Reveal case code to show it.",_.setAttribute("aria-expanded",String(i)),_.innerHTML=r`${m(i?"eyeOff":"eye")}${i?" Hide case code":" Reveal case code"}`};_.addEventListener("click",()=>{i=!i,w()});let v=`VeilDrop \u2014 case credentials

Case ID: ${t.case_id}
Case code (7 parts): ${s.recovery}

Store this somewhere safe. It is the only way to return to your report. VeilDrop cannot recover or reset it.`,p=e.querySelector("#save-feedback"),o=(T,h=!1)=>{p.textContent=T,p.classList.toggle("is-error",h)};e.querySelector("#copy-creds").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(v),o("Copied case ID and case code to the clipboard.")}catch{o("Clipboard is not available. Reveal the case code, then select and copy it manually.",!0)}}),e.querySelector("#download-creds").addEventListener("click",()=>{let T=new Blob([v],{type:"text/plain"}),h=URL.createObjectURL(T),k=document.createElement("a");k.href=h,k.download="veildrop-case.txt",document.body.appendChild(k),k.click(),k.remove(),window.setTimeout(()=>URL.revokeObjectURL(h),0),o("Downloaded veildrop-case.txt.")});let f=e.querySelector("#creds-confirm"),$=e.querySelector("#continue-case"),q=e.querySelector("#continue-reason"),S=()=>{let T=f.checked;$.disabled=!T,l.dataset.saved=T?"true":"false",q.textContent=T?"Saved. Continue opens your case workspace.":"Continue is disabled until you tick the box confirming you saved your case ID and case code."};f.addEventListener("change",S),S(),$.addEventListener("click",()=>{$.disabled||!f.checked||(window.location.hash="#/case")})}function Je(e,t){let s=t&&t.id||"";e.innerHTML=E(P(r`
      <section class="flow-section">
        <div class="container flow-narrow access-flow">
          ${Y("Case access","Access your case","Enter the case ID and case code from your sealed receipt. They decrypt the case on your device.")}
          <div class="card card-pad flow-card">
            <form id="access-form" novalidate>
              <div class="field">
                <label for="a-caseid">Case ID</label>
                <input class="input mono" id="a-caseid" type="text" value="${s}" placeholder="VEIL-XXXXXXXXXXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="a-caseid-error" />
                <p class="field-error" id="a-caseid-error"></p>
              </div>
              <div class="field">
                <label for="a-secret">Case code</label>
                <div class="secret-input">
                  <input class="input mono" id="a-secret" type="password" placeholder="7-part case code" autocomplete="off" spellcheck="false" aria-describedby="a-secret-hint a-secret-error" />
                  <button class="btn-icon" type="button" data-secret-toggle="a-secret" aria-label="Show case code">${m("eye")}</button>
                </div>
                <p class="field-hint" id="a-secret-hint">Older cases may call this a recovery secret. It's the same thing.</p>
                <p class="field-error" id="a-secret-error"></p>
              </div>
              <div class="alert alert-danger alert-spaced hidden" id="access-error" role="alert">
                <span class="icon">${m("alert")}</span>
                <div class="alert-body">
                  <span class="alert-title">Could not open this case</span>
                  <span id="access-error-text"></span>
                </div>
              </div>
              <button class="btn btn-primary btn-block" type="submit">Unlock my case</button>
            </form>
            <hr class="divider" />
            <div class="stack-xs">
              <a class="btn btn-ghost btn-block" href="#/submit">${m("plus")} Submit a new report</a>
              <p class="field-hint text-center">Your case ID and a proof derived from your case code are checked against the vault. Your case code never leaves this device.</p>
            </div>
          </div>
          <div class="alert alert-info alert-top">
            <span class="icon">${m("shield")}</span>
            <div class="alert-body">
              <span class="alert-title">Lost your case code?</span>
              <span>By design, VeilDrop cannot restore it for you. If you still have the case ID, contact the receiving team for help with next steps.</span>
            </div>
          </div>
        </div>
      </section>`,{actionHref:"#/",actionLabel:"Back to home"})),x.secretToggles(e);let a=e.querySelector("#access-form"),c=a.querySelector("#a-caseid"),n=a.querySelector("#a-secret"),i=a.querySelector('button[type="submit"]'),d=e.querySelector("#access-error"),l=e.querySelector("#access-error-text"),y=w=>{w.closest(".field").classList.remove("invalid"),w.setAttribute("aria-invalid","false");let v=w.closest(".field").querySelector(".field-error");v&&(v.textContent="")},g=(w,v)=>{w.closest(".field").classList.add("invalid"),w.setAttribute("aria-invalid","true");let p=w.closest(".field").querySelector(".field-error");p&&(p.textContent=v)},_=()=>{d&&d.classList.add("hidden"),l&&(l.textContent="")};a.addEventListener("submit",w=>{w.preventDefault();let v=c.value.trim().toUpperCase(),p=n.value.trim();y(c),y(n),_();let o=!0,f=null;if(v||(g(c,"Enter your case ID."),f=c,o=!1),p||(g(n,"Enter your case code."),f=f||n,o=!1),!o){f&&f.focus();return}x.setLoading(i,!0),i.textContent="Unlocking\u2026";let $=(S,T,h)=>{x.setLoading(i,!1),i.textContent="Unlock my case",y(c),y(n),T&&g(T,h||S),d&&l&&(l.textContent=S,d.classList.remove("hidden")),x.toast(S,"error")},q=async()=>{try{let S=await le(p);if(!S)return{ok:!1,reason:"wrong-secret"};let T=await b.deriveReporterProof(S),h;try{h=await H("/api/v1/reporter/cases/"+encodeURIComponent(v),{headers:{"X-Reporter-Proof":T}})}catch(L){if(L.status===403)return{ok:!1,reason:"wrong-secret"};throw L}if(!h.envelope||!h.envelope.wrapped_dek)return{ok:!1,reason:"no-envelope"};let k=await de(h,S);return!k.ok||!k.dek?{ok:!1,reason:"wrong-secret"}:(oe(v),re(v,p,T),window.location.hash="#/case",{ok:!0})}catch(S){return S.status===410?{ok:!1,reason:"expired"}:S.status===404?{ok:!1,reason:"not-found"}:{ok:!1,reason:"unreachable"}}};(async()=>{let S=await q();S.ok||(S.reason==="expired"?$("This case has expired."):S.reason==="wrong-secret"?$("That case code doesn't unlock this case.",n,"Check the case code and try again."):S.reason==="no-envelope"?$("This case has no reporter envelope.",n,"Check the case code and try again."):S.reason==="not-found"?$("No case matches that ID on the vault.",c,"Check the case ID."):S.reason==="unreachable"?$("The vault is unreachable, so your credentials could not be checked. Try again in a moment."):$("We couldn't unlock that case."))})()}),[c,n].forEach(w=>{w.addEventListener("input",()=>y(w))})}function Qe(e,t){let s=Ae(),a=Re(),c=["Conversation","Evidence","Timeline","Details"];if(!a||!s||!s.recovery){try{a&&sessionStorage.removeItem("veildrop-case-id")}catch{}e.innerHTML=E(P(r`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${Y("Case workspace","Case locked","Your case code is held only in the page where you unlocked the case. Reloading or opening a new tab clears it. Enter your case ID and case code to open your case again.","lock")}
            <div class="flow-actions-center">
              <a class="btn btn-primary btn-lg" href="#/access">Access my case</a>
              <a class="btn btn-secondary btn-lg" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`,{actionHref:"#/",actionLabel:"Back to home"}));return}e.innerHTML=E(P(r`
      <div class="container workspace-wrap">
        <header class="case-top">
          <div class="case-top-copy">
            <div class="case-meta">
              <span class="badge badge-outline mono" id="case-id">${a}</span>
              <span class="badge badge-outline" id="case-status"><span class="dot"></span> Loading</span>
            </div>
            <h1 id="case-title">Loading case…</h1>
            <p class="case-sub" id="case-sub"></p>
          </div>
          <aside class="card card-pad case-side" aria-label="Case facts">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Case created</span><span class="kv-value" id="case-created">—</span></div>
              <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value" id="case-retention">—</span></div>
              <div class="kv-row"><span class="kv-label">Your role</span><span class="kv-value" id="case-role">Reporter</span></div>
            </div>
            <a class="btn btn-secondary btn-block" href="#/access" id="leave-case">${m("lock")} Leave case securely</a>
          </aside>
        </header>

        <div id="case-demo-banner"></div>

        <div class="tabs" role="tablist" aria-label="Case sections">
          ${c.map((v,p)=>r`<button class="tab" role="tab" id="tab-${p}" aria-selected="${p===0?"true":"false"}" aria-controls="case-tab" tabindex="${p===0?0:-1}" data-tab="${p}">${v}${p<2?r`<span class="tab-count" data-tab-count="${p}" hidden></span>`:""}</button>`)}
        </div>
        <div class="tab-panel" id="case-tab" role="tabpanel" aria-labelledby="tab-0"></div>
      </div>`,{actionHref:"#/access",actionLabel:"Switch case"}));let n=e.querySelector("#case-tab"),i=null,d=()=>{let v=i;e.querySelector("#case-id").textContent=v.case_id;let p=e.querySelector("#case-status");p.className="badge "+Me(v.status),p.innerHTML=r`<span class="dot"></span> ${Oe(v.status)}`,e.querySelector("#case-title").textContent=i._report&&i._report.title?i._report.title:"Confidential report",e.querySelector("#case-sub").textContent=i._report&&i._report.summary?i._report.summary:"Report contents are sealed under your case envelope. The vault stores only ciphertext \u2014 it becomes readable here once your case code unwraps it.",e.querySelector("#case-created").textContent=x.formatDate(v.created_at),e.querySelector("#case-retention").textContent=v.expires_at?ze(v.created_at,v.expires_at):"\u2014";let o=e.querySelector("#case-demo-banner");i._decrypted?v.envelope?o.innerHTML="":o.innerHTML=r`
          <div class="alert alert-info">
            <span class="icon">${m("lock")}</span>
            <div class="alert-body">
              <span class="alert-title">Sealed case · live vault</span>
              <span>This case is stored as ciphertext. Message contents are only readable with your case code on your device.</span>
            </div>
          </div>`:o.innerHTML=r`
          <div class="alert alert-warning" role="alert">
            <span class="icon">${m("alert")}</span>
            <div class="alert-body">
              <span class="alert-title">This case could not be decrypted</span>
              <span>Your case code didn't unwrap this case's key, so message and report contents stay sealed. Re-enter your credentials to try again.</span>
            </div>
          </div>`},l=()=>{if(!i)return;let v=[(i.messages||[]).length,(i.evidence||[]).length];e.querySelectorAll("[data-tab-count]").forEach(p=>{let o=v[Number(p.dataset.tabCount)];Number.isFinite(o)&&(p.textContent=String(o),p.hidden=!1)})},y=v=>{v===0?Ze(n,i,a,l):v===1?et(n,i,a):v===2?it(n,i):ot(n,i)},g=v=>{let p=e.querySelector("#case-status"),o=e.querySelector("#case-title"),f=e.querySelector("#case-sub"),$=e.querySelector(".tabs");$&&($.hidden=!0),v===410?(p.className="badge badge-outline",p.innerHTML=r`<span class="dot"></span> Expired`,o.textContent="This case has expired",f.textContent="Retention has ended. This case can no longer be opened."):v===404?(p.className="badge badge-danger",p.innerHTML=r`<span class="dot"></span> Not found`,o.textContent="Case not found",f.textContent="No case matches that ID on the vault."):(p.className="badge badge-danger",p.innerHTML=r`<span class="dot"></span> Unavailable`,o.textContent="Couldn't load your case",f.textContent="The vault didn't respond. Nothing about your case has changed \u2014 this is a problem reaching the vault, not with your report.")},_=async()=>{n.innerHTML=r`<div class="card card-pad">${E(x.skeleton(5))}</div>`;try{i=await H("/api/v1/reporter/cases/"+encodeURIComponent(a))}catch(f){if(!e.isConnected)return;if(g(f.status),f.status===404||f.status===410){n.innerHTML=r`
            <section class="empty" role="alert">
              <div class="empty-icon">${m("alert")}</div>
              <h2>${f.status===410?"This case has expired":"Case not found"}</h2>
              <p>${f.status===410?"Retention has ended. This case has expired and can no longer be opened.":"No case matches that ID on the vault."}</p>
              <a class="btn btn-primary" href="#/access">Try another case</a>
            </section>`;return}n.innerHTML=r`
          <section class="empty" role="alert">
            <div class="empty-icon">${m("alert")}</div>
            <h2>Couldn't load your case</h2>
            <p>${x.errText(f,"The vault didn't respond.")} Nothing about your case has changed — this is a problem reaching the vault, not with your report.</p>
            <button class="btn btn-primary" id="case-retry">Try again</button>
          </section>`,n.querySelector("#case-retry").addEventListener("click",_);return}if(!e.isConnected||!e.querySelector("#case-id"))return;let v=s&&s.recovery||"",p=await He(i,v);s&&p.proof&&(s.proof=p.proof),i._dek=p.ok?p.dek:null,i._decrypted=p.ok,i._report=p.report,p.ok&&(i.messages=p.messages);let o=e.querySelector(".tabs");o&&(o.hidden=!1),d(),l(),y(0)},w=(v,p=!1)=>{if(!i)return;let o=Number(v.dataset.tab);e.querySelectorAll(".tab").forEach((f,$)=>{f.setAttribute("aria-selected",String($===o)),f.setAttribute("tabindex",$===o?"0":"-1")}),n.setAttribute("aria-labelledby","tab-"+o),y(o),p&&v.focus()};e.querySelectorAll(".tab").forEach(v=>v.addEventListener("click",()=>w(v))),e.querySelectorAll(".tab").forEach(v=>v.addEventListener("keydown",p=>{let o=[...e.querySelectorAll(".tab")],f=o.indexOf(v);p.key==="ArrowRight"||p.key==="ArrowDown"?(p.preventDefault(),w(o[(f+1)%o.length],!0)):p.key==="ArrowLeft"||p.key==="ArrowUp"?(p.preventDefault(),w(o[(f-1+o.length)%o.length],!0)):p.key==="Home"?(p.preventDefault(),w(o[0],!0)):p.key==="End"&&(p.preventDefault(),w(o[o.length-1],!0))})),e.querySelector("#leave-case").addEventListener("click",v=>{v.preventDefault();let p=x.openDialog(E(r`
        <div class="dialog-header">
          <h2>Leave this case?</h2>
          <button class="btn-icon" data-dlg-close aria-label="Close">${m("x")}</button>
        </div>
        <div class="dialog-body">
          <p>Your case ID and case code will be removed from this browser. You need both to return. VeilDrop cannot recover them for you.</p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-secondary" data-dlg-close>Stay</button>
          <button class="btn btn-danger" id="confirm-leave-case">${m("lock")} Leave case</button>
        </div>`));p.overlay.querySelector("#confirm-leave-case").addEventListener("click",()=>{Ie(),p.close(),x.toast("Case closed. Your credentials were cleared from this browser.","success"),window.location.hash="#/access"})}),_()}function Ge(e){return e.burn_after_read?e.consumed_at?r`<span class="badge badge-danger"><span class="dot"></span> Consumed</span>`:r`<span class="badge badge-warning"><span class="dot"></span> Burn-on-read</span>`:""}function fe(e){try{let t=JSON.parse(e);if(t&&typeof t=="object"&&(t.category||t.title)){let s=[];if(t.category&&s.push(r`<div class="report-field"><span class="report-label">Category</span><span>${t.category}</span></div>`),t.title&&s.push(r`<div class="report-field"><span class="report-label">Title</span><span>${t.title}</span></div>`),t.summary&&s.push(r`<div class="report-field"><span class="report-label">Summary</span><span>${t.summary}</span></div>`),t.details&&s.push(r`<div class="report-field"><span class="report-label">Details</span><span>${t.details}</span></div>`),s.length)return r`<div class="report-body">${s}</div>`}}catch{}return r`${e}`}function he(e){return e._plaintext&&!(e.burn_after_read&&e.sender_type==="investigator"&&!e.consumed_at)?r`
        <div class="msg ${e.sender_type==="investigator"?"investigator":"reporter"}">
          <div class="msg-meta">
            <span class="msg-name">${e.sender_type==="investigator"?"Investigator":"You (reporter)"}</span>
            <span>·</span>
            <span>${x.timeAgo(e.created_at)}</span>
            ${e.burn_after_read?r`<span class="badge badge-danger"><span class="dot"></span> Burn-on-read</span>`:""}
          </div>
          <div class="msg-bubble">${fe(e._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally · AES-256-GCM v1</span></div>
        </div>`:e.burn_after_read&&e.sender_type==="investigator"&&!e.consumed_at?r`
        <div class="burn-card sealed-card" data-burn="${e.message_id}">
          <span class="file-icon icon-warning">${m("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${x.timeAgo(e.created_at)} · Sealed under your case envelope</div>
            <div class="file-info">A one-time message is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${e.message_id}">Reveal message</button>
        </div>`:e.burn_after_read&&e.consumed_at?r`
        <div class="sealed-card dim">
          <span class="file-icon">${m("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>Investigator</strong>
              <span class="badge badge-danger"><span class="dot"></span> Consumed</span>
            </div>
            <div class="file-info mt-1">${x.timeAgo(e.created_at)}</div>
            <div class="file-info">This one-time message was opened and is no longer readable.</div>
          </div>
        </div>`:r`
      <div class="sealed-card">
        <span class="file-icon">${m("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${e.sender_type==="investigator"?"Investigator":"You (reporter)"}</strong>
            <span class="badge badge-outline">v${e.crypto_version}</span>
            ${Ge(e)}
          </div>
          <div class="file-info mt-1">${x.timeAgo(e.created_at)}</div>
          <div class="file-info mono">${e.sender_type==="investigator"?"Investigator":"Reporter"} ciphertext · ${e.ciphertext.length/2} bytes</div>
        </div>
      </div>`}function Ze(e,t,s,a){let c=t.messages||[],n=!t._dek;e.innerHTML=r`
      <div class="conversation-layout">
        <div class="alert alert-info">
          <span class="icon">${m("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">End-to-end encrypted conversation</span>
            <span>The vault stores only ciphertext. ${c.length?"Messages below show their sealed state on the server.":"Send a message below \u2014 it will be sealed before it reaches the vault."}</span>
          </div>
        </div>
        <div class="thread" id="sealed-thread" aria-label="Case messages">
          ${c.map(he)}
          ${c.length?"":r`
            <section class="empty">
              <div class="empty-icon">${m("file")}</div>
              <h2>No messages yet</h2>
              <p>Your report is the first message. Send a note below when you're ready.</p>
            </section>`}
        </div>
        <div class="composer">
          <label class="sr-only" for="composer-input">New message</label>
          <textarea id="composer-input" placeholder="${n?"Unlock this case to write a message":"Write a message\u2026 (sealed on your device before sending)"}" aria-describedby="composer-note" ${n?E("disabled"):""}></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="composer-note">
              ${m("lock")} <span>${n?"Case locked \u2014 messages can only be sealed with your case code":"Sealed locally \xB7 Ctrl+Enter to send"}</span>
            </div>
            <div class="row-tight">
              <button class="btn btn-secondary" type="button" id="composer-burn" title="Send as burn-on-read" ${n?E("disabled"):""}>${m("flame")} Burn-on-read</button>
              <button class="btn btn-primary" type="button" id="composer-send" ${n?E("disabled"):""}>Send</button>
            </div>
          </div>
        </div>
      </div>`,e.querySelectorAll("[data-reveal]").forEach(l=>l.addEventListener("click",()=>{let y=l.dataset.reveal,g=c.find(w=>w.message_id===y);if(!g)return;(async()=>{if(!t._dek){x.toast("This case isn't unlocked on this device, so the message can't be decrypted.","error");return}let w=l.textContent;l.disabled=!0,l.textContent="Revealing\u2026";try{await H(`/api/v1/reporter/cases/${encodeURIComponent(s)}/messages/${encodeURIComponent(y)}/consume`,{method:"POST"})}catch(f){l.disabled=!1,l.textContent=w,x.toast("Couldn't reveal: "+x.errText(f,"the vault didn't respond")+". The message is still sealed.","error");return}let v=null;try{let f=g.aad?b.parseObjectAad(b.hexToBytes(g.aad)):null;if(f){let $=await b.decryptObject(t._dek,f.purpose,f.objectId,b.hexToBytes(g.ciphertext),b.hexToBytes(g.nonce),b.hexToBytes(g.tag),f.version);v=b.toUtf8($)}}catch{v=null}g.consumed_at=new Date().toISOString(),g._plaintext=v;let p=l.closest("[data-burn]"),o=v===null?r`<div class="msg-bubble"><em>This message was consumed on the vault, but it could not be decrypted here — its envelope doesn't match your case key. The contents are unrecoverable.</em></div>`:r`<div class="msg-bubble">${fe(v)}</div>`;p.outerHTML=r`
          <div class="msg investigator">
            <div class="msg-meta"><span class="msg-name">Investigator</span><span>·</span><span>just now</span><span class="badge badge-danger"><span class="dot"></span> Consumed</span></div>
            ${o}
            <div class="file-info info-tight"><span class="mono">burn-on-read · revealed once</span></div>
          </div>`,x.toast(v===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")})()}));let i=l=>{if(!e.querySelector("#composer-input").value.trim()){x.toast("Write a message first.","error");return}let g=()=>d(l);if(l){let{overlay:_,close:w}=x.openDialog(E(r`
          <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${m("x")}</button></div>
          <div class="dialog-body">
            <p>This message becomes unreadable immediately after the receiving team opens it once. It cannot be retrieved afterwards.</p>
          </div>
          <div class="dialog-footer">
            <button class="btn btn-ghost" data-dlg-close>Cancel</button>
            <button class="btn btn-danger" data-confirm-burn>${m("flame")} Confirm burn-on-read</button>
          </div>`));_.querySelector("[data-confirm-burn]").addEventListener("click",()=>{w(),g()}),_.querySelectorAll("[data-dlg-close]").forEach(v=>v.addEventListener("click",()=>w()))}else g()},d=async l=>{let y=e.querySelector("#composer-input").value.trim();if(!y){x.toast("Write a message first.","error");return}let g=e.querySelector("#composer-send");x.setLoading(g,!0);try{if(!t._dek)throw new Error("this case isn't unlocked on this device");let _="msg-"+b.uuid(),w=await b.encryptObject(t._dek,"message",_,b.toBytes(y)),v=b.bytesToHex(w.ciphertext),p=b.bytesToHex(w.nonce),o=b.bytesToHex(w.tag),f=b.bytesToHex(b.objectAad("message",_)),$=new FormData;$.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:p,tag:o,aad:f,ciphertext:v,crypto_version:1})),$.append("burn_after_read",l?"true":"false");let q=await H("/api/v1/reporter/cases/"+encodeURIComponent(s)+"/messages",{method:"POST",body:$}),S=new Date().toISOString(),T={message_id:q.message_id,sender_type:"reporter",ciphertext:v,nonce:p,tag:o,aad:f,crypto_version:1,burn_after_read:l,consumed_at:null,created_at:S};T._parsed=b.parseObjectAad(b.hexToBytes(f)),T._plaintext=y,Array.isArray(t.messages)||(t.messages=[]),t.messages.push(T);let h=e.querySelector("#sealed-thread");if(h){let k=h.querySelector(".empty");k&&k.remove(),h.insertAdjacentHTML("beforeend",r`${he(T)}`)}typeof a=="function"&&a(),e.querySelector("#composer-input").value="",l&&x.openDialog(E(r`
            <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${m("x")}</button></div>
            <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
            <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`)),x.toast(l?"Sent as burn-on-read.":"Message sent.","success")}catch(_){x.toast("Couldn't send: "+x.errText(_,"the vault didn't respond")+".","error")}finally{x.setLoading(g,!1)}};n||(e.querySelector("#composer-send").addEventListener("click",()=>i(!1)),e.querySelector("#composer-burn").addEventListener("click",()=>i(!0)),e.querySelector("#composer-input").addEventListener("keydown",l=>{l.key==="Enter"&&(l.ctrlKey||l.metaKey)&&(l.preventDefault(),i(!1))}))}function et(e,t,s){let a=t.evidence||[],c=!!t._dek;e.innerHTML=r`
      <div class="evidence-grid">
        <section class="card" aria-labelledby="evidence-list-title">
          <div class="card-header"><h2 id="evidence-list-title">Sealed evidence (${a.length})</h2></div>
          <div class="card-body">
            ${a.length?r`
              <div class="file-list">
                ${a.map((n,i)=>r`
                  <div class="file-row">
                    <span class="file-icon">${m("file")}</span>
                    <div class="file-meta">
                      <div class="file-name" id="ev-name-${i}">${ue(n.content_type)} · ${String(n.evidence_id||"").slice(0,8)}</div>
                      <div class="file-info">
                        ${n.available===!1?r`<span>This file is no longer stored on this server</span>`:r`<span>${U(n.original_size)} original</span>
                        <span>${U(n.encrypted_size)} sealed</span>
                        <span>${x.formatDate(n.created_at)}</span>`}
                      </div>
                    </div>
                    <div class="file-actions">
                      <button class="btn btn-ghost btn-sm" type="button" data-download="${n.evidence_id}" aria-describedby="ev-name-${i}" ${n.available===!1?E("disabled title='This file is no longer stored on this server'"):c?"":E("disabled title='Unlock the case with your case code to download'")}>
                        ${m("download")} Download
                      </button>
                    </div>
                  </div>`)}
              </div>`:r`
              <section class="empty">
                <div class="empty-icon">${m("file")}</div>
                <h2>No evidence yet</h2>
                <p>Files you upload are sealed under this case envelope.</p>
              </section>`}
            ${!c&&a.length?r`
              <p class="muted mt-3">
                ${m("lock")} Decryption happens on this device. Enter your case code to enable downloads.
              </p>`:""}
          </div>
        </section>
        <section class="card" aria-labelledby="evidence-notes-title">
          <div class="card-header"><h2 id="evidence-notes-title">Evidence notes</h2></div>
          <div class="card-body">
            <p class="muted">Evidence is content-addressed and stored as ciphertext. The vault keeps the sealed bytes, sizes, and content type — never the plaintext. Downloads decrypt in your browser before saving.</p>
          </div>
        </section>
      </div>`,e.querySelectorAll("[data-download]").forEach(n=>{n.addEventListener("click",()=>tt(n,t,s))})}async function tt(e,t,s){let a=e.dataset.download;if(t._dek){e.disabled=!0,e.classList.add("loading");try{let c=await H(`/api/v1/reporter/cases/${encodeURIComponent(s)}/evidence/${encodeURIComponent(a)}`),n=c.crypto_metadata;if(typeof n=="string")try{n=JSON.parse(n)}catch{n={}}n=n||{};let i=n.file_id||n.object_key||"";if(!i)throw new Error("Evidence object id missing from metadata");let d=await b.decryptFileAny(t._dek,i,b.hexToBytes(c.encrypted_data)),l=at(c.content_type);l===".bin"&&(l=st(d));let y="veildrop-evidence-"+a.slice(0,8)+l;nt(d,y,c.content_type||"application/octet-stream"),e.textContent="Downloaded",e.classList.remove("loading"),e.classList.add("btn-success"),x.toast("Evidence decrypted and downloaded")}catch(c){e.classList.remove("loading"),e.disabled=!1,e.textContent="Retry download",e.classList.add("btn-danger"),x.toast(x.errText(c,"Couldn't download this file. Try again."),"error")}}}function at(e){if(!e)return".bin";let t={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(t[e])return t[e];let s=e.split("/");return s.length===2&&s[0]==="image"?"."+s[1]:".bin"}function st(e){let t=e||[];if(t.length>=5&&t[0]===37&&t[1]===80&&t[2]===68&&t[3]===70&&t[4]===45)return".pdf";if(t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255)return".jpg";if(t.length>=8&&t[0]===137&&t[1]===80&&t[2]===78&&t[3]===71&&t[4]===13&&t[5]===10&&t[6]===26&&t[7]===10)return".png";if(t.length>=6&&t[0]===71&&t[1]===73&&t[2]===70&&t[3]===56&&(t[4]===55||t[4]===57)&&t[5]===97)return".gif";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80)return".webp";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===87&&t[9]===65&&t[10]===86&&t[11]===69)return".wav";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===65&&t[9]===86&&t[10]===73&&t[11]===32)return".avi";if(t.length>=8&&t[4]===102&&t[5]===116&&t[6]===121&&t[7]===112)return".mp4";if(t.length>=10&&t[0]===73&&t[1]===68&&t[2]===51&&(t[3]===2||t[3]===3||t[3]===4))return".mp3";if(t.length>=4&&t[0]===102&&t[1]===76&&t[2]===97&&t[3]===67)return".flac";if(t.length>=27&&t[0]===79&&t[1]===103&&t[2]===103&&t[3]===83&&t[4]===0)return".ogg";if(t.length>=4&&t[0]===26&&t[1]===69&&t[2]===223&&t[3]===163)return".webm";if(t.length>=4&&t[0]===80&&t[1]===75&&(t[2]===3||t[2]===5||t[2]===7)&&(t[3]===4||t[3]===6||t[3]===8)){let c=new TextDecoder("utf-8",{fatal:!1}).decode(t.subarray(0,Math.min(t.length,65536)));return c.includes("word/")?".docx":c.includes("xl/")?".xlsx":c.includes("ppt/")?".pptx":".zip"}if(t.length>=4&&t[0]===82&&t[1]===97&&t[2]===114&&t[3]===33)return".rar";if(t.length>=6&&t[0]===55&&t[1]===122&&t[2]===188&&t[3]===175&&t[4]===39&&t[5]===28)return".7z";if(t.length>=2&&t[0]===31&&t[1]===139)return".gz";if(t.length>=14&&t[0]===66&&t[1]===77&&t[6]===0&&t[7]===0&&t[8]===0&&t[9]===0)return".bmp";if(t.length>=4&&(t[0]===73&&t[1]===73&&t[2]===42&&t[3]===0||t[0]===77&&t[1]===77&&t[2]===0&&t[3]===42))return".tif";let s=t.subarray(0,Math.min(t.length,4096)),a=s.length>0;for(let c=0;c<s.length;c++){let n=s[c];if(n===0||n<9||n>13&&n<32){a=!1;break}}if(a)try{return new TextDecoder("utf-8",{fatal:!0}).decode(s),".txt"}catch{}return".bin"}function nt(e,t,s){let a=new Blob([e],{type:s}),c=URL.createObjectURL(a),n=document.createElement("a");n.href=c,n.download=t,document.body.appendChild(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(c),5e3)}function it(e,t){let s=[];s.push({at:t.created_at,title:"Report submitted",detail:"Case sealed under the recipient envelope."}),(t.messages||[]).forEach(a=>s.push({at:a.created_at,title:a.burn_after_read?"Burn-on-read message sent":"Message sent",detail:`${a.sender_type==="investigator"?"Investigator":"Reporter"} \xB7 crypto v${a.crypto_version}`})),(t.evidence||[]).forEach(a=>s.push({at:a.created_at,title:"Evidence sealed",detail:`${ue(a.content_type)} \xB7 ${U(a.original_size)}`})),t.expires_at&&s.push({at:t.expires_at,title:"Retention ends",detail:"The case is marked expired and stops being served. Encrypted data stays in storage; it is not deleted automatically."}),s.sort((a,c)=>new Date(a.at)-new Date(c.at)),e.innerHTML=r`
      <section class="card card-pad" aria-labelledby="timeline-title">
        <h2 class="mb-6 case-panel-title" id="timeline-title">Case timeline</h2>
        ${s.length?r`
          <div class="timeline">
            ${s.slice().reverse().map((a,c)=>r`
              <div class="timeline-item ${c===0?"current":""}">
                <div class="timeline-title">${a.title}</div>
                <div class="timeline-time">${a.detail}</div>
                <div class="timeline-time">${x.formatDateTime(a.at)}</div>
              </div>`)}
          </div>`:r`
          <section class="empty"><div class="empty-icon">${m("clock")}</div><h2>No events yet</h2></section>`}
      </section>`}function rt(e,t){if(!e||!C)return"unavailable";let s=window.VeilTrustAnchor||{},a=s.receiptEd25519PublicKeyHex||"",c=s.receiptMldsa65PublicKeyHex||"";if(!a)return"unavailable";try{let n=b.hexToBytes(e.signature||""),i=b.hexToBytes(a),d=c?b.hexToBytes(c):null,l=e.case_id||t||"",y=e.ciphertext_hash||"",g=e.crypto_version||1,_=e.timestamp||e.created_at||"";return!n.length||!y||!_?"failed":n.length===C.RECEIPT_HYBRID_SIG_SIZE?d?C.verifyHybridReceipt(l,y,g,_,n,i,d)?"verified":"failed":"unavailable":C.verifyEd25519Receipt(l,y,g,_,n,i)?"verified":"failed"}catch{return"failed"}}function ot(e,t){let s=t.envelope,a=t.receipt,c=t.expires_at?Be(t.expires_at):null,n=rt(a,t.case_id),i=n==="verified"?r`<span class="sec-badge verified">${m("check")} Verified</span>`:n==="failed"?r`<span class="badge badge-danger">${m("alert")} Signature check failed</span>`:r`<span class="badge badge-outline">Unverified</span>`;e.innerHTML=r`
      <div class="grid g2">
        <section class="card" aria-labelledby="env-status-title">
          <div class="card-header">
            <h2 id="env-status-title">Envelope status</h2>
            ${s?r`<span class="sec-badge verified">${m("shield")} Active</span>`:""}
          </div>
          <div class="card-body">
            ${s?r`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Encryption scheme</span><span class="kv-value mono">${s.algorithm}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value">v${s.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value">v${t.crypto_version}</span></div>
                <div class="kv-row"><span class="kv-label">Vault record</span><span class="kv-value mono">reporter-${t.case_id}</span></div>
              </div>
              <p class="field-hint mt-4">Your report is stored as ciphertext. Only you can read it, with your case code.</p>`:r`
              <section class="empty">
                <div class="empty-icon">${m("key")}</div>
                <h2>Envelope unavailable</h2>
                <p>No envelope record was returned for this case.</p>
              </section>`}
          </div>
        </section>
        <section class="card" aria-labelledby="retention-title">
          <div class="card-header"><h2 id="retention-title">Retention</h2></div>
          <div class="card-body">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${x.formatDateTime(t.created_at)}</span></div>
              <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${t.expires_at?x.formatDateTime(t.expires_at):"\u2014"}</span></div>
              <div class="kv-row"><span class="kv-label">Days remaining</span><span class="kv-value">${c===null?"\u2014":c+(c===1?" day":" days")}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(t.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(t.evidence||[]).length}</span></div>
            </div>
          </div>
        </section>
        <section class="card" aria-labelledby="receipt-title">
          <div class="card-header">
            <h2 id="receipt-title">Receipt</h2>
            ${a?i:r`<span class="badge badge-outline">Preview</span>`}
          </div>
          <div class="card-body">
            ${a?r`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Ciphertext hash</span><span class="kv-value mono" data-copy="${a.ciphertext_hash}" title="Copy">${String(a.ciphertext_hash||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy ciphertext hash">${m("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signature</span><span class="kv-value mono" data-copy="${a.signature}" title="Copy">${String(a.signature||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy signature">${m("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Verification key</span><span class="kv-value mono" data-copy="${a.verification_key}" title="Copy">${String(a.verification_key||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy verification key">${m("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signed</span><span class="kv-value">${x.formatDateTime(a.created_at)}</span></div>
              </div>
              ${n==="verified"?r`<p class="field-hint mt-4">Hybrid (Ed25519 + ML-DSA-65) signature checked on this device against the pinned receipt keys. The vault holds exactly this ciphertext.</p>`:n==="failed"?r`<p class="field-hint mt-4"><strong>This receipt's signature did not verify.</strong> The vault may have altered the record, or the receipt keys changed since it was signed. Treat this case as untrusted.</p>`:r`<p class="field-hint mt-4">This receipt could not be checked on this device (no pinned receipt key). Do not treat it as proof.</p>`}`:r`
              <p class="field-hint">This preview case has no signed receipt on the vault. Live cases include one you can verify anytime.</p>`}
          </div>
        </section>
      </div>`,x.copyAttr(e)}return{renderSubmit:Ue,renderCaseCreated:ve,renderAccess:Je,renderReporterCase:Qe}})();
