import{a as be,b as rt,c as ot}from"./chunk-3N7355UW.js";var lt=be(rt());var pt=be(ot());window.VeilReporter=(()=>{let k=window.VeilUI,{html:o,raw:_}=window.VeilHTML,y=e=>_(k.icon(e)),l={stage:1,type:"",title:"",summary:"",details:"",files:[],retention:"30d",burnOnRead:!1,evidenceConfirm:!1},D=null,Q=["Details","Evidence","Retention","Review","Protect"],ge=[{v:"24h",ttl:1,title:"24 hours",desc:"Open for 24 hours. At expiry, the case can no longer be opened."},{v:"7d",ttl:7,title:"7 days",desc:"Open for 7 days. At expiry, the case can no longer be opened."},{v:"30d",ttl:30,title:"30 days",desc:"Open for 30 days. At expiry, the case can no longer be opened."},{v:"90d",ttl:90,title:"90 days",desc:"Open for 90 days. At expiry, the case can no longer be opened."}],me=20,we=100*1024*1024,xe="https://www.wikipedia.org/",ke={stage:1,type:"",title:"",summary:"",details:"",files:[],retention:"30d",burnOnRead:!1,evidenceConfirm:!1};function ae(){Object.assign(l,{...ke,files:[]})}function se(){let e=window.VeilConfig||{};return{quickExitUrl:e.quickExitUrl||xe,maxFiles:Number(e.maxFilesPerCase)>0?Number(e.maxFilesPerCase):me,maxUploadSize:Number(e.maxUploadSize)>0?Number(e.maxUploadSize):we}}let ne=!1;function $e(){return!!(l.type||l.title||l.summary||l.details||l.files.length||l.burnOnRead||l.evidenceConfirm||l.retention!=="30d"||l.stage>1)}function Se(){if(document.getElementById("wizard-body"))return $e();let e=document.getElementById("case-created-root");return e?e.dataset.saved!=="true":!1}window.addEventListener("beforeunload",e=>{ne||!Se()||(e.preventDefault(),e.returnValue="")});function _e(){ne=!0,ae(),z=null;try{sessionStorage.removeItem("veildrop-case-id")}catch{}window.location.replace(se().quickExitUrl)}function G(e){let t=e.querySelector("[data-quick-exit]");t&&t.addEventListener("click",s=>{s.preventDefault(),_e()})}function j(e,t){e&&(e.textContent="",window.setTimeout(()=>{e.isConnected&&(e.textContent=t)},30))}let Ee="";async function I(e,t={}){t=Object.assign({},t);let s=Object.assign({},t.headers||{}),a=/^\/api\/v1\/reporter\/cases\/([^/?#]+)/.exec(e);a&&z&&z.proof&&decodeURIComponent(a[1])===z.case_id&&(s["X-Reporter-Proof"]=z.proof),t.headers=s;let c=await fetch(Ee+e,t),n=null;try{n=await c.json()}catch{}if(!c.ok){let r=new Error(n&&n.detail||"HTTP "+c.status);throw r.status=c.status,r.detail=n&&n.detail,r}return n}let z=null;function ie(e,t,s){z={case_id:e,recovery:t,proof:s||null}}function Ce(){return z}function re(e){try{sessionStorage.setItem("veildrop-case-id",e)}catch{}}function Le(){z=null;try{sessionStorage.removeItem("veildrop-reporter"),sessionStorage.removeItem("veildrop-case-id")}catch{}}function Te(){try{return sessionStorage.getItem("veildrop-case-id")||null}catch{return null}}let f=window.VeilCrypto,q=window.VeilPQ,P=null;async function oe(){if(P!==null)return P;try{let e=await I("/api/v1/config");P=e&&e.case_code_salt||""}catch{P=""}return P}async function ce(e){let t=String(e||"").trim();if(!t)return null;let s=q?q.parseCode(t):null;try{return s?(await q.deriveCaseKeys(s,await oe())).kek:await f.deriveKek(f.hexToBytes(t.toLowerCase()))}catch{return null}}async function qe(e){try{let t=await I("/api/v1/recipient-keys"),s=t&&Array.isArray(t.keys)?t.keys:[];if(!s.length||!q)return[];let c=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"";if(!c)return[];let n=f.hexToBytes(c);if(t.root_public_key&&String(t.root_public_key).toLowerCase()!==c.toLowerCase())return[];let r=[];for(let i of s)try{let b=f.hexToBytes(i.mlkem_public_key),p=f.hexToBytes(i.mldsa_public_key),g=f.hexToBytes(i.x25519_public_key),u=f.hexToBytes(i.root_signature);if(!q.verifyRecipientKey(n,u,i.investigator_id,b,p,g))continue;let d=q.hybridEncapsulate(b,g),w=await f.wrapDek(d.sharedSecret,e),m=new Uint8Array(d.xCipherText.length+d.kemCipherText.length+w.length);m.set(d.xCipherText,0),m.set(d.kemCipherText,d.xCipherText.length),m.set(w,d.xCipherText.length+d.kemCipherText.length),r.push({investigator_id:i.investigator_id,algorithm:"hybrid-mlkem768-x25519-aes256gcm-v1",wrapped_dek:f.bytesToHex(m)})}catch{}return r}catch{return[]}}async function le(e,t){if(!e||!e.envelope||!t)return{ok:!1,report:null,messages:[]};try{let s=await f.deriveReporterProof(t),a=await f.unwrapDek(t,f.hexToBytes(e.envelope.wrapped_dek)),c=[],n=null;for(let r of e.messages||[]){let i=r.aad?f.parseObjectAad(f.hexToBytes(r.aad)):null,b=null,p=r.burn_after_read&&r.sender_type==="investigator"&&!r.consumed_at;if(i&&!p)try{let g=await f.decryptObject(a,i.purpose,i.objectId,f.hexToBytes(r.ciphertext),f.hexToBytes(r.nonce),f.hexToBytes(r.tag),i.version);if(b=f.toUtf8(g),i.purpose==="report")try{n=JSON.parse(b)}catch{n={title:"",summary:b}}}catch{b=null}c.push({...r,_plaintext:b,_parsed:i})}return{ok:!0,dek:a,messages:c,report:n,proof:s}}catch{return{ok:!1,report:null,messages:[]}}}async function Ae(e,t){let s=await ce(t);return s?le(e,s):{ok:!1,report:null,messages:[]}}function De(e,t){let s=new Date(t).getTime()-new Date(e).getTime();if(!Number.isFinite(s))return k.formatDate(t);let a=Math.round(s/864e5);return`${a} day${a===1?"":"s"} \xB7 ${k.formatDate(t)}`}function Re(e){return Math.max(0,Math.ceil((new Date(e).getTime()-Date.now())/864e5))}function O(e){return e>=1024*1024?(e/(1024*1024)).toFixed(1)+" MB":e>=1024?Math.round(e/1024)+" KB":e+" B"}function de(e){let t=String(e&&e.type||"").toLowerCase(),s=String(e&&e.name||"").toLowerCase(),a=s.includes(".")?s.split(".").pop():"";return t.startsWith("image/")?"Image":t==="application/pdf"||a==="pdf"?"PDF":t.includes("spreadsheet")||t.includes("excel")||["xls","xlsx","csv","ods"].includes(a)?"Spreadsheet":t.includes("word")||t.includes("document")||["doc","docx","odt","rtf"].includes(a)?"Document":t.includes("zip")||t.includes("archive")||t.includes("compressed")||["zip","rar","7z","tar","gz"].includes(a)?"Archive":t.startsWith("audio/")||["mp3","wav","ogg","m4a"].includes(a)?"Audio":t.startsWith("video/")||["mp4","mov","webm","avi","mkv"].includes(a)?"Video":t.startsWith("text/")||["txt","md","log"].includes(a)?"Text":t.includes("json")||a==="json"?"Data":"File"}function Ie(e){return{open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"}[e]||e}function ze(e){return e==="open"||e==="under_review"?"badge-success":e==="closed"||e==="expired"?"badge-outline":"badge-info"}function pe(e){return!e||e==="application/octet-stream"?"File":e.includes("pdf")?"PDF":e.includes("spreadsheet")||e.includes("excel")||e.includes("csv")?"Spreadsheet":e.includes("image")?"Image":e.includes("zip")||e.includes("archive")?"Archive":e.includes("json")||e.includes("text")?"Text":e.split("/").pop().toUpperCase()}function N(e,t={}){return o`
      <div class="site reporter-site">
        <header class="site-nav flow-nav${t.quickExit?" quick-flow":""}" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <span class="flow-nav-note">${y("lock")} Sealed in your browser</span>
            <nav class="nav-actions" aria-label="Primary">
              ${t.quickExit?o`<button type="button" class="btn btn-ghost quick-exit-btn" data-quick-exit aria-describedby="quick-exit-note">Quick exit</button>`:""}
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${_(k.themeIcon(window.VeilTheme?window.VeilTheme.current():"light"))}</button>
              <a class="btn btn-ghost flow-nav-back" href="${t.actionHref||"#/"}">${t.actionLabel||"Back to home"}</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">${e}</main>
      </div>`}function V(e,t,s,a){return o`
      <div class="flow-head">
        ${a?o`<span class="flow-head-icon">${y(a)}</span>`:""}
        <span class="kicker">${e}</span>
        <h1>${t}</h1>
        <p>${s}</p>
      </div>`}function He(e){D=e,ae(),e.innerHTML=_(N(o`
      <section class="flow-section submit-flow">
        <div class="container flow-narrow">
          ${V("Confidential report","Submit a confidential report","Encrypted in your browser before upload. Take your time. Nothing leaves this page until you seal and submit.")}
          <p class="quick-exit-note" id="quick-exit-note">Quick exit opens a neutral page in this tab. It does not erase your browser history. Use a private window if you need more privacy.</p>
          <div class="wizard-progress">
            <ol class="wizard-steps" aria-label="Report progress">
              ${Q.map((t,s)=>o`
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
      </section>`,{actionHref:"#/",actionLabel:"Cancel",quickExit:!0})),G(e),R(e,{focus:!1})}function R(e,{focus:t=!0}={}){let s=e.querySelector("#wizard-body"),a=l.stage;e.querySelectorAll(".wstep").forEach(n=>{let r=Number(n.dataset.step),i=r<a,b=r===a,p=r>a;n.classList.toggle("active",b),n.classList.toggle("done",i),n.dataset.state=i?"done":b?"current":"upcoming";let g=n.querySelector(".ws-dot");g&&(g.textContent=i?"\u2713":String(r));let u=n.querySelector("[data-state-label]");u&&(u.textContent=i?"Completed":b?"Current step":"Upcoming"),b?n.setAttribute("aria-current","step"):n.removeAttribute("aria-current"),p?n.setAttribute("data-upcoming","true"):n.removeAttribute("data-upcoming")});let c=e.querySelector(".wizard-steps-compact");if(c&&(c.textContent=`Step ${a} of 5: ${Q[a-1]}`),a===1?Ue(s):a===2?Me(s):a===3?Fe(s):a===4?Pe(s):a===5&&Ve(s,e),t){let n=e.querySelector("#wizard-live");j(n,`Step ${a} of 5: ${Q[a-1]}`);let r=s.querySelector("#wizard-step-heading");r&&r.focus()}}function K(e,{back:t=!0,nextLabel:s="Continue",nextDisabled:a=!1,nextAction:c,backAction:n}={}){let r=document.createElement("div");r.className="wizard-nav",r.innerHTML=o`
      ${t?o`<button type="button" class="btn btn-ghost" data-wz="back">Back</button>`:o`<span class="wizard-nav-spacer"></span>`}
      <button type="button" class="btn btn-primary" data-wz="next" ${a?_("disabled"):""}>${s}</button>`,r.querySelector("[data-wz='back']")?.addEventListener("click",()=>{if(n){n();return}l.stage--,R(D)}),r.querySelector("[data-wz='next']")?.addEventListener("click",i=>{i.currentTarget.disabled||c&&c()}),e.appendChild(r)}function Be(e,t){let s=e.querySelector("#error-summary");s&&(s.innerHTML=o`
      <h3>There is a problem</h3>
      <ul>${t.map(a=>o`<li><a href="#${a.id}" data-error-link="${a.id}">${a.message}</a></li>`)}</ul>`,s.classList.remove("hidden"),s.querySelectorAll("[data-error-link]").forEach(a=>a.addEventListener("click",c=>{c.preventDefault();let n=e.querySelector(`#${a.dataset.errorLink}`);n&&n.focus()})))}function Oe(e){let t=e.querySelector("#error-summary");t&&(t.classList.add("hidden"),t.innerHTML="")}function Ue(e){let t=[{id:"Ethics & conduct",desc:"Harassment, discrimination, conflicts of interest",icon:"users"},{id:"Fraud & finance",desc:"Misuse of funds, kickbacks, misstatement",icon:"file"},{id:"Security & safety",desc:"Breaches, insider threats, unsafe practices",icon:"shield"},{id:"Privacy concern",desc:"Handling of personal or confidential data",icon:"lock"},{id:"Organizational misconduct",desc:"Abuse of process or authority",icon:"alert"},{id:"Other",desc:"Something else you need to share",icon:"edit"}],s=l.type||t[0].id;e.innerHTML=o`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Details</h2>
        <p class="wizard-sub">Tell the receiving team what this is about. Nothing here is required.</p>
        <div class="alert alert-info">
          <span class="icon">${y("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Protected on this device first</span>
            <span>Nothing you type or attach leaves this browser until you choose to seal and submit.</span>
          </div>
        </div>
        <div class="field cat-field">
          <span class="field-label" id="cat-label">What are you reporting?</span>
          <span class="field-hint" id="cat-hint">Optional. Choose the closest category so the right team can review it.</span>
          <div class="cat-grid" role="radiogroup" aria-labelledby="cat-label" aria-describedby="cat-hint">
            ${t.map(i=>o`
              <button type="button" class="cat-card ${l.type===i.id?"selected":""}" data-cat="${i.id}" role="radio" aria-checked="${l.type===i.id?"true":"false"}" tabindex="${i.id===s?0:-1}">
                <span class="cat-icon">${y(i.icon)}</span>
                <strong>${i.id}</strong>
                <span>${i.desc}</span>
              </button>`)}
          </div>
        </div>
        <div class="field">
          <label for="f-title">Title <span class="field-hint">— optional, keep it factual</span></label>
          <input class="input" id="f-title" type="text" maxlength="120" value="${l.title}" placeholder="e.g. Undisclosed vendor payments in procurement" autocomplete="off" aria-describedby="f-title-hint" />
          <p class="field-hint" id="f-title-hint">A short line helps the receiving team find your report. Do not include your name.</p>
        </div>
        <div class="field">
          <label for="f-summary">Summary <span class="field-hint">— optional, one or two lines</span></label>
          <textarea class="textarea" id="f-summary" rows="3" maxlength="400" placeholder="A short overview for the receiving team." aria-describedby="f-summary-count">${l.summary}</textarea>
          <div class="char-count" id="f-summary-count" data-count="f-summary">${l.summary.length}/400</div>
        </div>
        <div class="field">
          <label for="f-details">What happened? <span class="field-hint">— optional, add as much as you're comfortable sharing</span></label>
          <textarea class="textarea" id="f-details" rows="6" placeholder="Who, what, when, where — and anything you think matters. Avoid identifying yourself." aria-describedby="f-details-count">${l.details}</textarea>
          <div class="char-count" id="f-details-count" data-count="f-details">${l.details.length} characters</div>
        </div>
      </div>`;let a=[...e.querySelectorAll(".cat-card")],c=(i,b=!1)=>{a.forEach(p=>{let g=p===i;p.classList.toggle("selected",g),p.setAttribute("aria-checked",String(g)),p.tabIndex=g?0:-1}),l.type=i.dataset.cat||"",b&&i.focus()};a.forEach((i,b)=>{i.addEventListener("click",()=>c(i)),i.addEventListener("keydown",p=>{let g=b;if(p.key==="ArrowRight"||p.key==="ArrowDown")g=(b+1)%a.length;else if(p.key==="ArrowLeft"||p.key==="ArrowUp")g=(b-1+a.length)%a.length;else if(p.key==="Home")g=0;else if(p.key==="End")g=a.length-1;else if(p.key===" "||p.key==="Enter"){p.preventDefault(),c(i,!0);return}else return;p.preventDefault(),c(a[g],!0)})});let n=()=>{l.type=e.querySelector(".cat-card.selected")?.dataset.cat||"",l.title=e.querySelector("#f-title").value.trim(),l.summary=e.querySelector("#f-summary").value.trim(),l.details=e.querySelector("#f-details").value.trim(),l.stage=2,R(D)},r=()=>{l.title=e.querySelector("#f-title").value,l.summary=e.querySelector("#f-summary").value,l.details=e.querySelector("#f-details").value};["#f-title","#f-summary","#f-details"].forEach(i=>e.querySelector(i).addEventListener("input",r)),e.querySelector("#f-details").addEventListener("input",i=>{e.querySelector('[data-count="f-details"]').textContent=i.target.value.length+" characters"}),e.querySelector("#f-summary").addEventListener("input",i=>{let b=e.querySelector('[data-count="f-summary"]');b.textContent=i.target.value.length+"/400",b.classList.toggle("near",i.target.value.length>350)}),K(e,{back:!1,nextLabel:"Continue",nextAction:n})}function Me(e){let t=se(),s=t.maxFiles,a=t.maxUploadSize;e.innerHTML=o`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Evidence</h2>
        <p class="wizard-sub">Attach files that support your report. You can continue with no files.</p>
        <div id="error-summary" class="error-summary hidden" role="alert" tabindex="-1"></div>
        <p class="field-hint" id="evidence-limits">Limits: up to ${s} files, ${O(a)} per file.</p>
        <div class="field" id="drop-field">
          <span class="field-label" id="evidence-files-label">Files</span>
          <div class="dropzone-wrap" id="dropzone-wrap">
            <button type="button" class="dropzone" id="dropzone" aria-labelledby="evidence-files-label evidence-drop-title evidence-drop-hint" aria-describedby="evidence-limits evidence-meta evidence-file-error">
              <span class="dropzone-icon">${y("file")}</span>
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
            <input type="checkbox" id="f-ev-confirm" aria-describedby="f-ev-confirm-hint f-ev-confirm-error" ${l.evidenceConfirm?_("checked"):""} />
            <span class="check-text">I understand my files may contain personal details or metadata, and I have removed what I do not want to share.<span class="hint" id="f-ev-confirm-hint">Images are re-encoded on this device. Other files are sent as they are.</span></span>
          </label>
          <p class="field-error" id="f-ev-confirm-error">Confirm this before you continue.</p>
        </div>
      </div>`;let c=e.querySelector("#file-list"),n=e.querySelector("#f-ev-confirm"),r=e.querySelector("#drop-field"),i=e.querySelector("#dropzone"),b=e.querySelector("#dropzone-wrap"),p=e.querySelector("#evidence-file-error"),g=()=>{p.textContent="",r.classList.remove("invalid"),i.setAttribute("aria-invalid","false")},u=v=>{p.textContent=v,r.classList.add("invalid"),i.setAttribute("aria-invalid","true")},d=()=>{c.innerHTML=o`${l.files.map((v,$)=>o`
        <li class="file-row">
          <span class="file-icon">${y("file")}</span>
          <div class="file-meta">
            <div class="file-name">${v.name}</div>
            <div class="file-info"><span class="file-type">${de(v.raw)}</span><span class="file-size">${O(v.raw?v.raw.size:0)}</span></div>
            <div class="file-states">
              <span class="file-status">${y("check")} <span>${v.fp===null?"Fingerprinting on this device\u2026":v.fp?"Fingerprinted on this device":"Fingerprint unavailable"}</span></span>
              <span class="file-next">${y("lock")} <span>Encrypted when you seal</span></span>
            </div>
          </div>
          <button type="button" class="btn-icon sm" data-remove="${$}" aria-label="Remove ${v.name}">${y("trash")}</button>
        </li>`)}`,c.querySelectorAll("[data-remove]").forEach(v=>v.addEventListener("click",()=>{l.files.splice(Number(v.dataset.remove),1),d(),i.focus()}))};d();let w=async v=>{try{let $=await v.raw.arrayBuffer(),C=await crypto.subtle.digest("SHA-256",$);v.fp=f.bytesToHex(new Uint8Array(C)).slice(0,16)}catch{v.fp=""}},m=async v=>{let $=[...v];if(!$.length)return;g();let C=[],L=[];for(let E of $){if(l.files.length+C.length>=s){L.push(`${E.name} is over the ${s} file limit`);continue}if(E.size>a){L.push(`${E.name} is larger than ${O(a)}`);continue}let h=E;if(E.type&&E.type.startsWith("image/")&&typeof createImageBitmap=="function")try{let x=await createImageBitmap(E),S=document.createElement("canvas");S.width=x.width,S.height=x.height,S.getContext("2d").drawImage(x,0,0);let A=await new Promise(U=>S.toBlob(U,"image/png"));x.close&&x.close(),A&&(h=new File([A],E.name.replace(/\.[^.]+$/,"")+".png",{type:"image/png"}))}catch{h=E}C.push({name:h.name,raw:h,fp:null})}L.length&&u(`Some files were not added. ${L.join("; ")}.`),C.length&&(l.files.push(...C),d(),await Promise.all(C.map(w)),d())};i.addEventListener("click",()=>{let v=document.createElement("input");v.type="file",v.multiple=!0,v.addEventListener("change",()=>m(v.files)),v.click()}),["dragover","dragenter"].forEach(v=>b.addEventListener(v,$=>{$.preventDefault(),i.classList.add("dragover")})),["dragleave","drop"].forEach(v=>b.addEventListener(v,$=>{$.preventDefault(),i.classList.remove("dragover")})),b.addEventListener("drop",v=>{v.dataTransfer&&m(v.dataTransfer.files)}),n.addEventListener("change",()=>{l.evidenceConfirm=n.checked,n.checked&&(n.closest(".field").classList.remove("invalid"),n.setAttribute("aria-invalid","false"),Oe(e))}),K(e,{back:!0,nextLabel:"Continue",nextAction:()=>{if(!n.checked){n.closest(".field").classList.add("invalid"),n.setAttribute("aria-invalid","true"),Be(e,[{id:"f-ev-confirm",message:"Confirm you have removed what you do not want to share."}]),n.focus();return}l.evidenceConfirm=!0,l.stage=3,R(D)}})}function Fe(e){e.innerHTML=o`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Retention</h2>
        <p class="wizard-sub">Choose how long your report and evidence stay open. Retention is fixed once you seal the report.</p>
        <div class="field">
          <span class="field-label" id="retention-label">How long should this case stay open?</span>
          <p class="field-hint" id="retention-help">When retention ends, the case is marked expired and can no longer be opened. Encrypted data stays in storage; it is not deleted automatically.</p>
          <div class="retention-options" role="radiogroup" aria-labelledby="retention-label" aria-describedby="retention-help">
            ${ge.map(s=>o`
              <label class="retention-card ${l.retention===s.v?"selected":""}" data-ret="${s.v}">
                <input type="radio" name="retention" value="${s.v}" ${l.retention===s.v?_("checked"):""} />
                <strong>${s.title}</strong>
                <span class="retention-desc">${s.desc}</span>
                <span class="retention-pick">${y("check")} Selected</span>
              </label>`)}
          </div>
        </div>
        <div class="field">
          <label class="check">
            <input type="checkbox" id="f-burn" aria-describedby="burn-help" ${l.burnOnRead?_("checked"):""} />
            <span class="check-text">Mark my first message as burn-on-read<span class="hint">Optional</span></span>
          </label>
          <p class="field-hint" id="burn-help">The receiving team can open this message once. After the first open, the vault clears its encrypted payload so it cannot be opened again. The message record stays in the database.</p>
        </div>
      </div>`,e.querySelectorAll(".retention-card").forEach(s=>{s.querySelector("input").addEventListener("change",()=>{e.querySelectorAll(".retention-card").forEach(a=>{a.classList.toggle("selected",a===s)}),l.retention=s.dataset.ret||"30d"})});let t=e.querySelector("#f-burn");t.addEventListener("change",()=>{l.burnOnRead=t.checked}),K(e,{back:!0,nextLabel:"Continue",nextAction:()=>{let s=e.querySelector('input[name="retention"]:checked');l.retention=s?s.value:"30d",l.burnOnRead=t.checked,l.stage=4,R(D)}})}function Ne(e){return{"24h":"24 hours","7d":"7 days","30d":"30 days","90d":"90 days",org:"Organization policy (90 days)"}[e]||e}function je(e){return{"24h":1,"7d":7,"30d":30,"90d":90,org:90}[e]||30}function Pe(e){let t=a=>()=>{l.stage=a,R(D)},s=l.files;e.innerHTML=o`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Review</h2>
        <p class="wizard-sub">Check what will be sealed. Use Edit to change any section.</p>
        <div class="review-grid">
          <section class="card review-card" aria-labelledby="review-details-title">
            <div class="card-header">
              <h2 id="review-details-title">Report details</h2>
              <button type="button" class="btn btn-ghost btn-sm edit-link" data-edit="1" aria-label="Edit report details">${y("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${l.type||"Not selected"}</span></div>
                <div class="kv-row"><span class="kv-label">Title</span><span class="kv-value">${l.title||"Not included"}</span></div>
                <div class="kv-row"><span class="kv-label">Summary</span><span class="kv-value">${l.summary||"\u2014"}</span></div>
              </div>
              ${l.details?o`<p>${l.details}</p>`:""}
            </div>
          </section>
          <section class="card review-card" aria-labelledby="review-files-title">
            <div class="card-header">
              <h2 id="review-files-title">Evidence files</h2>
              <button type="button" class="btn btn-ghost btn-sm edit-link" data-edit="2" aria-label="Edit evidence files">${y("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              ${s.length?o`
                <ul class="review-file-list">
                  ${s.map(a=>o`
                    <li class="review-file">
                      <span class="review-file-name">${a.name}</span>
                      <span class="review-file-meta">${de(a.raw)} · ${O(a.raw?a.raw.size:0)}</span>
                    </li>`)}
                </ul>`:o`<p class="field-hint">No files attached.</p>`}
            </div>
          </section>
          <section class="card review-card" aria-labelledby="review-handling-title">
            <div class="card-header">
              <h2 id="review-handling-title">Retention &amp; handling</h2>
              <button type="button" class="btn btn-ghost btn-sm edit-link" data-edit="3" aria-label="Edit retention and handling">${y("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Retention</span><span class="kv-value">${Ne(l.retention)}</span></div>
                <div class="kv-row"><span class="kv-label">First message</span><span class="kv-value">${l.burnOnRead?"Burn-on-read":"Standard"}</span></div>
                <div class="kv-row"><span class="kv-label">At expiry</span><span class="kv-value">The case can no longer be opened. Encrypted data stays in storage.</span></div>
              </div>
            </div>
          </section>
        </div>
        <div class="alert alert-info">
          <span class="icon">${y("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Ready to seal</span>
            <span>Sealing encrypts your report and files in this browser before anything is sent. You will get a case ID and a 7-part case code. Save both: no one, including VeilDrop, can recover or reset the case code.</span>
          </div>
        </div>
      </div>`,e.querySelectorAll("[data-edit]").forEach(a=>a.addEventListener("click",t(Number(a.dataset.edit)))),K(e,{back:!0,nextLabel:"Seal and submit",nextAction:()=>{l.stage=5,R(D)}})}function Ve(e,t){e.innerHTML=o`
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
      </div>`;let s=e.querySelector("#protect-live"),a=["prepare","encrypt","upload"],c={};a.forEach(h=>{c[h]=e.querySelector(`[data-phase="${h}"]`)});let n=e.querySelector("#protect-files"),r=e.querySelector("#protect-result"),i=e.querySelector("#protect-cancel-row"),b=e.querySelector("#protect-cancel"),p=!1,g=(h,x)=>{let S=c[h]&&c[h].querySelector("[data-phase-sub]");S&&(S.textContent=x)},u=h=>{let x=a.indexOf(h);a.forEach((A,U)=>{let M=c[A];M&&(M.classList.toggle("done",U<x),M.classList.toggle("active",U===x))}),j(s,{prepare:"Preparing your report.",encrypt:"Encrypting on this device.",upload:"Uploading sealed data."}[h]||"")},d=()=>{e.querySelectorAll(".progress-item").forEach(h=>{h.classList.remove("active"),h.classList.add("done")})},w=()=>l.files.filter(h=>h.raw),m=()=>{let h=w();if(!h.length){n.classList.add("hidden");return}n.classList.remove("hidden"),n.innerHTML=o`${h.map((x,S)=>o`
        <li class="protect-file" data-pfile="${S}">
          <span class="protect-file-name">${x.name}</span>
          <span class="protect-file-state" data-pfile-state="${S}" data-state="waiting">Waiting</span>
        </li>`)}`},v=(h,x,S)=>{let A=e.querySelector(`[data-pfile-state="${h}"]`);A&&(A.textContent=x,A.dataset.state=S||"")};m(),b.addEventListener("click",()=>{p||(p=!0,b.disabled=!0,b.textContent="Cancelling\u2026",j(s,"Cancelling after the current step."))});let $=()=>{e.querySelectorAll(".progress-item.active").forEach(h=>h.classList.remove("active"))},C=h=>{$(),i.classList.add("hidden"),r.innerHTML=o`
        <div class="alert alert-danger alert-spaced protect-result-alert" role="alert" tabindex="-1">
          <span class="icon">${y("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">Your report was not submitted</span>
            <span>${h} Nothing was sent to the vault, and no case was created. Your report is still here — you can try again.</span>
          </div>
        </div>
        <div class="wizard-nav">
          <button type="button" class="btn btn-ghost" id="protect-back">Back to review</button>
          <button type="button" class="btn btn-primary" id="protect-retry">Try again</button>
        </div>`,r.querySelector("#protect-back").addEventListener("click",()=>{l.stage=4,R(D)}),r.querySelector("#protect-retry").addEventListener("click",()=>{l.stage=5,R(D)});let x=r.querySelector(".protect-result-alert");x&&(x.focus({preventScroll:!0}),x.scrollIntoView({block:"center"}))},L=()=>{$(),i.classList.add("hidden"),r.innerHTML=o`
        <div class="alert alert-info alert-spaced protect-result-alert" role="status" tabindex="-1">
          <span class="icon">${y("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Sealing cancelled</span>
            <span>Nothing was sent to the vault, and no case was created. Your report and files are still here.</span>
          </div>
        </div>
        <div class="wizard-nav">
          <button type="button" class="btn btn-ghost" id="protect-back">Back to review</button>
          <button type="button" class="btn btn-primary" id="protect-retry">Try again</button>
        </div>`,r.querySelector("#protect-back").addEventListener("click",()=>{l.stage=4,R(D)}),r.querySelector("#protect-retry").addEventListener("click",()=>{l.stage=5,R(D)});let h=r.querySelector(".protect-result-alert");h&&(h.focus({preventScroll:!0}),h.scrollIntoView({block:"center"}))},E=h=>{let x=h&&h.status;return x?x===413?"One of your files is larger than the vault accepts.":x===429?"Too many attempts from this connection. Wait a moment.":x===400||x===422?"The vault could not accept this report. Check your details.":x>=500?"The vault had a problem.":"The vault could not accept the report.":"The vault could not be reached. Check your connection."};(async()=>{try{u("prepare"),g("prepare","Collecting your report");let h=je(l.retention),x="msg-"+f.uuid(),S=JSON.stringify({category:l.type,title:l.title,summary:l.summary||"",details:l.details||""});if(p){L();return}u("encrypt"),g("prepare","Report collected"),g("encrypt","Deriving your case keys");let A=f.randomBytes(32),U=q.pickWords(7),M=q.wordsToCode(U),he=(await q.deriveCaseKeys(U,await oe())).kek,Z=await f.deriveReporterProof(he),ye=await qe(A),nt=await f.wrapDek(he,A);g("encrypt","Encrypting the report on this device");let ee=await f.encryptObject(A,"report",x,f.toBytes(S));if(g("encrypt","Report encrypted"),p){L();return}u("upload"),g("upload","Creating your case");let F=new FormData;F.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-casecode-argon2id-aes256gcm-v1",wrapped_key:f.bytesToHex(nt),nonce:f.bytesToHex(ee.nonce),tag:f.bytesToHex(ee.tag),aad:f.bytesToHex(f.objectAad("report",x)),ciphertext:f.bytesToHex(ee.ciphertext),crypto_version:1})),F.append("ttl_days",String(h)),F.append("burn_after_read",l.burnOnRead?"true":"false"),l.type&&F.append("category",l.type),F.append("reporter_proof",Z),ye.length&&F.append("recipient_envelopes",JSON.stringify(ye));let Y=await I("/api/v1/reporter/cases",{method:"POST",body:F});z={case_id:Y.case_id,recovery:M,proof:Z},g("upload","Uploading sealed data");let H=w(),X=[];if(p)H.forEach((T,J)=>{X.push(T.name),v(J,"Not uploaded","skipped")});else for(let T=0;T<H.length;T++){let J=H[T];if(p){for(let B=T;B<H.length;B++)X.push(H[B].name),v(B,"Not uploaded","skipped");break}try{v(T,"Encrypting on this device\u2026","encrypting"),g("upload",`Encrypting file ${T+1} of ${H.length}`),j(s,`Encrypting file ${T+1} of ${H.length}.`);let B="file-"+f.uuid(),te=new Uint8Array(await J.raw.arrayBuffer()),it=await f.encryptFileV3(A,B,te);v(T,"Uploading\u2026","uploading"),g("upload",`Uploading file ${T+1} of ${H.length}`),j(s,`Uploading file ${T+1} of ${H.length}.`);let W=new FormData;W.append("encrypted_data",f.bytesToHex(it)),W.append("crypto_metadata",JSON.stringify({algorithm:"AES-256-GCM",version:3,file_id:B,size_bucket:f.bucketSize(te.length)})),W.append("original_size",String(f.bucketSize(te.length))),W.append("content_type","application/octet-stream"),await I(`/api/v1/reporter/cases/${encodeURIComponent(Y.case_id)}/evidence`,{method:"POST",body:W}),v(T,"Uploaded","uploaded")}catch{X.push(J.name),v(T,"Not uploaded","failed")}}d(),ie(Y.case_id,M,Z),re(Y.case_id),ue(t,Y,{recovery:M,failedFiles:X,cancelled:p})}catch(h){p?L():C(E(h))}})()}function ue(e,t,s){if(!t||!t.case_id||!s||!s.recovery){e.innerHTML=_(N(o`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${V("Case credentials","No sealed report to show","Credentials are shown once, immediately after a report is sealed. Start a new report to submit one.","alert")}
            <p class="quick-exit-note" id="quick-exit-note">Quick exit opens a neutral page in this tab. It does not erase your browser history. Use a private window if you need more privacy.</p>
            <div class="flow-actions-center">
              <a class="btn btn-primary" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`,{actionHref:"#/",actionLabel:"Back to home",quickExit:!0})),G(e);let h=e.querySelector(".flow-head h1");h&&(h.setAttribute("tabindex","-1"),h.focus());return}let a=(s.failedFiles||[]).filter(Boolean),c=String(s.recovery||"").trim().split(/[\s\-_]+/).filter(Boolean),n="\u2022\u2022\u2022\u2022\u2022\u2022",r=!1;e.innerHTML=_(N(o`
      <section class="flow-section" id="case-created-root" data-saved="false">
        <div class="container flow-narrow">
          <div class="success-stack">
            ${a.length?o`
              <div class="alert alert-warning" role="alert" id="failed-attachments-alert">
                <span class="icon">${y("alert")}</span>
                <div class="alert-body">
                  <span class="alert-title">${a.length} attachment${a.length===1?"":"s"} did not upload</span>
                  <span>Your report itself is sealed on the vault. ${s.cancelled?"You cancelled before these files finished uploading: ":"These files were not attached: "}${a.join(", ")}. Submit a new report if you need to send them.</span>
                </div>
              </div>`:""}
            ${V("Report sealed","Your report is sealed.","Your receipt was signed. Your case ID and case code are shown only on this screen. Save both now: without them you cannot open this case again.","shield")}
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
                  ${c.map(()=>o`<span class="code-chip masked" aria-hidden="true">${n}</span>`)}
                </div>
                <div class="code-field-actions">
                  <button type="button" class="btn btn-secondary btn-sm" id="reveal-recovery" aria-controls="recovery-value" aria-expanded="false">${y("eye")} Reveal case code</button>
                </div>
              </div>
              <p class="credential-warn" id="case-code-warning">${y("alert")} <strong>This case code cannot be recovered or reset by anyone, including VeilDrop.</strong> If you lose it, you cannot open this case again.</p>
            </div>

            <div class="rec-card">
              <div class="rec-actions">
                <button type="button" class="btn btn-secondary" id="copy-creds">${y("copy")} Copy</button>
                <button type="button" class="btn btn-secondary" id="download-creds">${y("download")} Download (.txt)</button>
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
              <button type="button" class="btn btn-primary btn-lg" id="continue-case" disabled aria-describedby="continue-reason">Continue to my case ${y("arrow")}</button>
            </div>
            <p class="field-hint continue-reason" id="continue-reason">Continue is disabled until you tick the box confirming you saved your case ID and case code.</p>
            <div class="alert alert-info">
              <span class="icon">${y("shield")}</span>
              <div class="alert-body">
                <span class="alert-title">Need to verify your receipt?</span>
                <span>You can verify the signed receipt and envelope fingerprint from your case workspace.</span>
              </div>
            </div>
          </div>
        </div>
      </section>`,{actionHref:"#/",actionLabel:"Back to home",quickExit:!0})),G(e);let i=e.querySelector(".flow-head h1");i&&(i.setAttribute("tabindex","-1"),i.focus());let b=e.querySelector("#case-created-root"),p=[...e.querySelectorAll("#recovery-value .code-chip")],g=e.querySelector("#case-code-state"),u=e.querySelector("#reveal-recovery"),d=()=>{p.forEach((h,x)=>{h.textContent=r?c[x]||"":n,h.classList.toggle("masked",!r),r?h.removeAttribute("aria-hidden"):h.setAttribute("aria-hidden","true")}),e.querySelector("#recovery-value").classList.toggle("revealed",r),g.textContent=r?"Case code revealed. Keep this screen private.":"Hidden. Select Reveal case code to show it.",u.setAttribute("aria-expanded",String(r)),u.innerHTML=o`${y(r?"eyeOff":"eye")}${r?" Hide case code":" Reveal case code"}`};u.addEventListener("click",()=>{r=!r,d()});let w=`VeilDrop \u2014 case credentials

Case ID: ${t.case_id}
Case code (7 parts): ${s.recovery}

Store this somewhere safe. It is the only way to return to your report. VeilDrop cannot recover or reset it.`,m=e.querySelector("#save-feedback"),v=(h,x=!1)=>{m.textContent=h,m.classList.toggle("is-error",x)};e.querySelector("#copy-creds").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(w),v("Copied case ID and case code to the clipboard.")}catch{v("Clipboard is not available. Reveal the case code, then select and copy it manually.",!0)}}),e.querySelector("#download-creds").addEventListener("click",()=>{let h=new Blob([w],{type:"text/plain"}),x=URL.createObjectURL(h),S=document.createElement("a");S.href=x,S.download="veildrop-case.txt",document.body.appendChild(S),S.click(),S.remove(),window.setTimeout(()=>URL.revokeObjectURL(x),0),v("Downloaded veildrop-case.txt.")});let $=e.querySelector("#creds-confirm"),C=e.querySelector("#continue-case"),L=e.querySelector("#continue-reason"),E=()=>{let h=$.checked;C.disabled=!h,b.dataset.saved=h?"true":"false",L.textContent=h?"Saved. Continue opens your case workspace.":"Continue is disabled until you tick the box confirming you saved your case ID and case code."};$.addEventListener("change",E),E(),C.addEventListener("click",()=>{C.disabled||!$.checked||(window.location.hash="#/case")})}function Ye(e,t){let s=t&&t.id||"";e.innerHTML=_(N(o`
      <section class="flow-section">
        <div class="container flow-narrow access-flow">
          ${V("Case access","Access your case","Enter the case ID and case code from your sealed receipt. They decrypt the case on your device.")}
          <div class="card card-pad flow-card">
            <form id="access-form" novalidate>
              <div class="field">
                <label for="a-caseid">Case ID</label>
                <input class="input mono" id="a-caseid" type="text" value="${s}" placeholder="VEIL-XXXXXXXXXXXX" autocomplete="off" spellcheck="false" />
              </div>
              <div class="field">
                <label for="a-secret">Case code</label>
                <div class="secret-input">
                  <input class="input mono" id="a-secret" type="password" placeholder="7-part case code" autocomplete="off" spellcheck="false" />
                  <button class="btn-icon" type="button" data-secret-toggle="a-secret" aria-label="Show case code">${y("eye")}</button>
                </div>
                <p class="field-hint">Older cases may call this a recovery secret. It's the same thing.</p>
              </div>
              <div class="alert alert-danger alert-spaced hidden" id="access-error" role="alert">
                <span class="icon">${y("alert")}</span>
                <div class="alert-body">
                  <span class="alert-title">Could not open this case</span>
                  <span id="access-error-text"></span>
                </div>
              </div>
              <button class="btn btn-primary btn-block" type="submit">Unlock my case</button>
            </form>
            <hr class="divider" />
            <div class="stack-xs">
              <a class="btn btn-ghost btn-block" href="#/submit">${y("plus")} Submit a new report</a>
              <p class="field-hint text-center">Your credentials are checked against the vault — they are never sent anywhere else.</p>
            </div>
          </div>
          <div class="alert alert-info alert-top">
            <span class="icon">${y("shield")}</span>
            <div class="alert-body">
              <span class="alert-title">Lost your recovery information?</span>
              <span>By design, VeilDrop cannot restore it for you. If you still have the case ID, contact the receiving team for help with next steps.</span>
            </div>
          </div>
        </div>
      </section>`,{actionHref:"#/",actionLabel:"Back to home"})),k.secretToggles(e);let a=e.querySelector("#access-form");a.addEventListener("submit",c=>{c.preventDefault();let n=a.querySelector("#a-caseid").value.trim().toUpperCase(),r=a.querySelector("#a-secret").value.trim(),i=!0,b=null;if(a.querySelectorAll(".field.invalid").forEach(m=>m.classList.remove("invalid")),a.querySelectorAll("#a-caseid, #a-secret").forEach(m=>m.setAttribute("aria-invalid","false")),n||(a.querySelector("#a-caseid").closest(".field").classList.add("invalid"),a.querySelector("#a-caseid").setAttribute("aria-invalid","true"),b=a.querySelector("#a-caseid"),i=!1),r||(a.querySelector("#a-secret").closest(".field").classList.add("invalid"),a.querySelector("#a-secret").setAttribute("aria-invalid","true"),b=b||a.querySelector("#a-secret"),i=!1),!i){b&&b.focus();return}let p=a.querySelector('button[type="submit"]'),g=e.querySelector("#access-error"),u=e.querySelector("#access-error-text");g&&g.classList.add("hidden"),k.setLoading(p,!0),p.textContent="Unlocking\u2026";let d=m=>{k.setLoading(p,!1),p.textContent="Unlock my case",a.querySelectorAll(".field.invalid").forEach(v=>v.classList.remove("invalid")),a.querySelector("#a-caseid").closest(".field").classList.add("invalid"),a.querySelector("#a-secret").closest(".field").classList.add("invalid"),a.querySelector("#a-caseid").setAttribute("aria-invalid","true"),a.querySelector("#a-secret").setAttribute("aria-invalid","true"),g&&u&&(u.textContent=m,g.classList.remove("hidden")),k.toast(m,"error")},w=async()=>{try{let m=await ce(r);if(!m)return{ok:!1,reason:"wrong-secret"};let v=await f.deriveReporterProof(m),$;try{$=await I("/api/v1/reporter/cases/"+encodeURIComponent(n),{headers:{"X-Reporter-Proof":v}})}catch(L){if(L.status===403)return{ok:!1,reason:"wrong-secret"};throw L}if(!$.envelope||!$.envelope.wrapped_dek)return{ok:!1,reason:"no-envelope"};let C=await le($,m);return!C.ok||!C.dek?{ok:!1,reason:"wrong-secret"}:(re(n),ie(n,r,v),window.location.hash="#/case",{ok:!0})}catch(m){return m.status===410?{ok:!1,reason:"expired"}:m.status===404?{ok:!1,reason:"not-found"}:{ok:!1,reason:"unreachable"}}};(async()=>{let m=await w();m.ok||(m.reason==="expired"?d("This case has expired."):m.reason==="wrong-secret"?d("That case code doesn't unlock this case."):m.reason==="no-envelope"?d("This case has no reporter envelope."):m.reason==="not-found"?d("No case matches that ID on the vault."):m.reason==="unreachable"?d("The vault is unreachable, so your credentials could not be checked. Try again in a moment."):d("We couldn't unlock that case."))})()}),e.querySelectorAll("#a-caseid, #a-secret").forEach(c=>{c.addEventListener("input",()=>{c.closest(".field").classList.remove("invalid"),c.setAttribute("aria-invalid","false")})})}function We(e,t){let s=Ce(),a=Te(),c=["Conversation","Evidence","Timeline","Details"];if(!a||!s||!s.recovery){try{a&&sessionStorage.removeItem("veildrop-case-id")}catch{}e.innerHTML=_(N(o`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${V("Case workspace","Case locked","Your case code is held only in the page where you unlocked the case. Reloading or opening a new tab clears it. Enter your case ID and case code to open your case again.","lock")}
            <div class="flow-actions-center">
              <a class="btn btn-primary btn-lg" href="#/access">Access my case</a>
              <a class="btn btn-secondary btn-lg" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`,{actionHref:"#/",actionLabel:"Back to home"}));return}e.innerHTML=_(N(o`
      <div class="container workspace-wrap">
        <header class="case-top">
          <div class="case-top-copy">
            <div class="case-meta">
              <span class="badge badge-outline mono" id="case-id">${a}</span>
              <span class="badge badge-success" id="case-status"><span class="dot"></span> Loading</span>
            </div>
            <h1 id="case-title">Loading case…</h1>
            <p class="case-sub" id="case-sub"></p>
          </div>
          <aside class="card card-pad case-side" aria-label="Case facts">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Case created</span><span class="kv-value" id="case-created">—</span></div>
              <div class="kv-row"><span class="kv-label">Retention</span><span class="kv-value" id="case-retention">—</span></div>
              <div class="kv-row"><span class="kv-label">Your role</span><span class="kv-value" id="case-role">Reporter</span></div>
            </div>
            <a class="btn btn-secondary btn-block" href="#/access" id="leave-case">${y("lock")} Leave case securely</a>
          </aside>
        </header>

        <div id="case-demo-banner"></div>

        <div class="tabs" role="tablist" aria-label="Case sections">
          ${c.map((u,d)=>o`<button class="tab" role="tab" id="tab-${d}" aria-selected="${d===0?"true":"false"}" aria-controls="case-tab" tabindex="${d===0?0:-1}" data-tab="${d}">${u}</button>`)}
        </div>
        <div class="tab-panel" id="case-tab" role="tabpanel" aria-labelledby="tab-0"></div>
      </div>`,{actionHref:"#/access",actionLabel:"Switch case"}));let n=e.querySelector("#case-tab"),r=null,i=()=>{let u=r;e.querySelector("#case-id").textContent=u.case_id;let d=e.querySelector("#case-status");d.className="badge "+ze(u.status),d.innerHTML=o`<span class="dot"></span> ${Ie(u.status)}`,e.querySelector("#case-title").textContent=r._report&&r._report.title?r._report.title:"Confidential report",e.querySelector("#case-sub").textContent=r._report&&r._report.summary?r._report.summary:"Report contents are sealed under your case envelope. The vault stores only ciphertext \u2014 it becomes readable here once your case code unwraps it.",e.querySelector("#case-created").textContent=k.formatDate(u.created_at),e.querySelector("#case-retention").textContent=u.expires_at?De(u.created_at,u.expires_at):"\u2014";let w=e.querySelector("#case-demo-banner");r._decrypted?u.envelope?w.innerHTML="":w.innerHTML=o`
          <div class="alert alert-info">
            <span class="icon">${y("lock")}</span>
            <div class="alert-body">
              <span class="alert-title">Sealed case · live vault</span>
              <span>This case is stored as ciphertext. Message contents are only readable with your case code on your device.</span>
            </div>
          </div>`:w.innerHTML=o`
          <div class="alert alert-warning" role="alert">
            <span class="icon">${y("alert")}</span>
            <div class="alert-body">
              <span class="alert-title">This case could not be decrypted</span>
              <span>Your case code didn't unwrap this case's key, so message and report contents stay sealed. Re-enter your credentials to try again.</span>
            </div>
          </div>`},b=u=>{u===0?Xe(n,r,a):u===1?Je(n,r,a):u===2?tt(n,r):st(n,r)},p=async()=>{n.innerHTML=o`<div class="card card-pad">${_(k.skeleton(5))}</div>`;try{r=await I("/api/v1/reporter/cases/"+encodeURIComponent(a))}catch(w){if(!e.isConnected)return;if(w.status===404||w.status===410){n.innerHTML=o`
            <section class="empty" role="alert">
              <div class="empty-icon">${y("alert")}</div>
              <h2>${w.status===410?"This case has expired":"Case not found"}</h2>
              <p>${w.status===410?"Retention has ended. This case has expired and can no longer be opened.":"No case matches that ID on the vault."}</p>
              <a class="btn btn-primary" href="#/access">Try another case</a>
            </section>`;return}n.innerHTML=o`
          <section class="empty" role="alert">
            <div class="empty-icon">${y("alert")}</div>
            <h2>Couldn't load your case</h2>
            <p>${k.errText(w,"The vault didn't respond.")} Nothing about your case has changed — this is a problem reaching the vault, not with your report.</p>
            <button class="btn btn-primary" id="case-retry">Try again</button>
          </section>`,n.querySelector("#case-retry").addEventListener("click",p);return}if(!e.isConnected||!e.querySelector("#case-id"))return;let u=s&&s.recovery||"",d=await Ae(r,u);s&&d.proof&&(s.proof=d.proof),r._dek=d.ok?d.dek:null,r._decrypted=d.ok,r._report=d.report,d.ok&&(r.messages=d.messages),i(),b(0)},g=(u,d=!1)=>{if(!r)return;let w=Number(u.dataset.tab);e.querySelectorAll(".tab").forEach((m,v)=>{m.setAttribute("aria-selected",String(v===w)),m.setAttribute("tabindex",v===w?"0":"-1")}),n.setAttribute("aria-labelledby","tab-"+w),b(w),d&&u.focus()};e.querySelectorAll(".tab").forEach(u=>u.addEventListener("click",()=>g(u))),e.querySelectorAll(".tab").forEach(u=>u.addEventListener("keydown",d=>{let w=[...e.querySelectorAll(".tab")],m=w.indexOf(u);d.key==="ArrowRight"||d.key==="ArrowDown"?(d.preventDefault(),g(w[(m+1)%w.length],!0)):(d.key==="ArrowLeft"||d.key==="ArrowUp")&&(d.preventDefault(),g(w[(m-1+w.length)%w.length],!0))})),e.querySelector("#leave-case").addEventListener("click",u=>{u.preventDefault();let d=k.openDialog(_(o`
        <div class="dialog-header">
          <h2>Leave this case?</h2>
          <button class="btn-icon sm" data-dlg-close aria-label="Close">${y("x")}</button>
        </div>
        <div class="dialog-body">
          <p>Your case ID and case code will be removed from this browser. You need both to return. VeilDrop cannot recover them for you.</p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-secondary" data-dlg-close>Stay</button>
          <button class="btn btn-danger" id="confirm-leave-case">${y("lock")} Leave case</button>
        </div>`));d.overlay.querySelector("#confirm-leave-case").addEventListener("click",()=>{Le(),d.close(),k.toast("Case closed. Your credentials were cleared from this browser.","success"),window.location.hash="#/access"})}),p()}function Ke(e){return e.burn_after_read?e.consumed_at?o`<span class="badge badge-danger"><span class="dot"></span> Consumed</span>`:o`<span class="badge badge-warning"><span class="dot"></span> Burn-on-read</span>`:""}function ve(e){try{let t=JSON.parse(e);if(t&&typeof t=="object"&&(t.category||t.title)){let s=[];if(t.category&&s.push(o`<div class="report-field"><span class="report-label">Category</span><span>${t.category}</span></div>`),t.title&&s.push(o`<div class="report-field"><span class="report-label">Title</span><span>${t.title}</span></div>`),t.summary&&s.push(o`<div class="report-field"><span class="report-label">Summary</span><span>${t.summary}</span></div>`),t.details&&s.push(o`<div class="report-field"><span class="report-label">Details</span><span>${t.details}</span></div>`),s.length)return o`<div class="report-body">${s}</div>`}}catch{}return o`${e}`}function fe(e){return e._plaintext&&!(e.burn_after_read&&e.sender_type==="investigator"&&!e.consumed_at)?o`
        <div class="msg ${e.sender_type==="investigator"?"investigator":"reporter"}">
          <div class="msg-meta">
            <span class="msg-name">${e.sender_type==="investigator"?"Investigator":"You (reporter)"}</span>
            <span>·</span>
            <span>${k.timeAgo(e.created_at)}</span>
            ${e.burn_after_read?o`<span class="badge badge-danger"><span class="dot"></span> Burn-on-read</span>`:""}
          </div>
          <div class="msg-bubble">${ve(e._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally · AES-256-GCM v1</span></div>
        </div>`:e.burn_after_read&&e.sender_type==="investigator"&&!e.consumed_at?o`
        <div class="burn-card sealed-card" data-burn="${e.message_id}">
          <span class="file-icon icon-warning">${y("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${k.timeAgo(e.created_at)} · Sealed under your case envelope</div>
            <div class="file-info">A one-time message is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${e.message_id}">Reveal message</button>
        </div>`:e.burn_after_read&&e.consumed_at?o`
        <div class="sealed-card dim">
          <span class="file-icon">${y("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>Investigator</strong>
              <span class="badge badge-danger"><span class="dot"></span> Consumed</span>
            </div>
            <div class="file-info mt-1">${k.timeAgo(e.created_at)}</div>
            <div class="file-info">This one-time message was opened and is no longer readable.</div>
          </div>
        </div>`:o`
      <div class="sealed-card">
        <span class="file-icon">${y("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${e.sender_type==="investigator"?"Investigator":"You (reporter)"}</strong>
            <span class="badge badge-outline">v${e.crypto_version}</span>
            ${Ke(e)}
          </div>
          <div class="file-info mt-1">${k.timeAgo(e.created_at)}</div>
          <div class="file-info mono">${e.sender_type==="investigator"?"Investigator":"Reporter"} ciphertext · ${e.ciphertext.length/2} bytes</div>
        </div>
      </div>`}function Xe(e,t,s){let a=t.messages||[],c=!t._dek;e.innerHTML=o`
      <div class="conversation-layout">
        <div class="alert alert-info">
          <span class="icon">${y("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">End-to-end encrypted conversation</span>
            <span>The vault stores only ciphertext. ${a.length?"Messages below show their sealed state on the server.":"Send a message below \u2014 it will be sealed before it reaches the vault."}</span>
          </div>
        </div>
        <div class="thread" id="sealed-thread">
          ${a.map(fe)}
          ${a.length?"":o`
            <section class="empty">
              <div class="empty-icon">${y("file")}</div>
              <h2>No messages yet</h2>
              <p>Your report is the first message. Send a note below when you're ready.</p>
            </section>`}
        </div>
        <div class="composer">
          <textarea id="composer-input" placeholder="${c?"Unlock this case to write a message":"Write a message\u2026 (sealed on your device before sending)"}" aria-label="New message" ${c?_("disabled"):""}></textarea>
          <div class="composer-toolbar">
            <div class="composer-note">
              ${y("lock")} <span>${c?"Case locked \u2014 messages can only be sealed with your case code":"Sealed locally \xB7 Burn-on-read available"}</span>
            </div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="composer-burn" title="Send as burn-on-read" ${c?_("disabled"):""}>${y("flame")} Burn</button>
              <button class="btn btn-primary" id="composer-send" ${c?_("disabled"):""}>Send</button>
            </div>
          </div>
        </div>
      </div>`,e.querySelectorAll("[data-reveal]").forEach(i=>i.addEventListener("click",()=>{let b=i.dataset.reveal,p=a.find(u=>u.message_id===b);if(!p)return;(async()=>{if(!t._dek){k.toast("This case isn't unlocked on this device, so the message can't be decrypted.","error");return}let u=i.textContent;i.disabled=!0,i.textContent="Revealing\u2026";try{await I(`/api/v1/reporter/cases/${encodeURIComponent(s)}/messages/${encodeURIComponent(b)}/consume`,{method:"POST"})}catch(v){i.disabled=!1,i.textContent=u,k.toast("Couldn't reveal: "+k.errText(v,"the vault didn't respond")+". The message is still sealed.","error");return}let d=null;try{let v=p.aad?f.parseObjectAad(f.hexToBytes(p.aad)):null;if(v){let $=await f.decryptObject(t._dek,v.purpose,v.objectId,f.hexToBytes(p.ciphertext),f.hexToBytes(p.nonce),f.hexToBytes(p.tag),v.version);d=f.toUtf8($)}}catch{d=null}p.consumed_at=new Date().toISOString(),p._plaintext=d;let w=i.closest("[data-burn]"),m=d===null?o`<div class="msg-bubble"><em>This message was consumed on the vault, but it could not be decrypted here — its envelope doesn't match your case key. The contents are unrecoverable.</em></div>`:o`<div class="msg-bubble">${ve(d)}</div>`;w.outerHTML=o`
          <div class="msg investigator">
            <div class="msg-meta"><span class="msg-name">Investigator</span><span>·</span><span>just now</span><span class="badge badge-danger"><span class="dot"></span> Consumed</span></div>
            ${m}
            <div class="file-info info-tight"><span class="mono">burn-on-read · revealed once</span></div>
          </div>`,k.toast(d===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")})()}));let n=i=>{if(!e.querySelector("#composer-input").value.trim()){k.toast("Write a message first.","error");return}let p=()=>r(i);if(i){let{overlay:g,close:u}=k.openDialog(_(o`
          <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${y("x")}</button></div>
          <div class="dialog-body">
            <p>This message becomes unreadable immediately after the receiving team opens it once. It cannot be retrieved afterwards.</p>
          </div>
          <div class="dialog-footer">
            <button class="btn btn-ghost" data-dlg-close>Cancel</button>
            <button class="btn btn-danger" data-confirm-burn>${y("flame")} Confirm burn-on-read</button>
          </div>`));g.querySelector("[data-confirm-burn]").addEventListener("click",()=>{u(),p()}),g.querySelectorAll("[data-dlg-close]").forEach(d=>d.addEventListener("click",()=>u()))}else p()},r=async i=>{let b=e.querySelector("#composer-input").value.trim(),p=e.querySelector("#composer-send");k.setLoading(p,!0);try{if(!t._dek)throw new Error("this case isn't unlocked on this device");let g="msg-"+f.uuid(),u=await f.encryptObject(t._dek,"message",g,f.toBytes(b)),d=f.bytesToHex(u.ciphertext),w=f.bytesToHex(u.nonce),m=f.bytesToHex(u.tag),v=f.bytesToHex(f.objectAad("message",g)),$=new FormData;$.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:w,tag:m,aad:v,ciphertext:d,crypto_version:1})),$.append("burn_after_read",i?"true":"false");let C=await I("/api/v1/reporter/cases/"+encodeURIComponent(s)+"/messages",{method:"POST",body:$}),L=new Date().toISOString(),E={message_id:C.message_id,sender_type:"reporter",ciphertext:d,nonce:w,tag:m,aad:v,crypto_version:1,burn_after_read:i,consumed_at:null,created_at:L};E._parsed=f.parseObjectAad(f.hexToBytes(v)),E._plaintext=b,Array.isArray(t.messages)||(t.messages=[]),t.messages.push(E),a.push(E);let h=e.querySelector("#sealed-thread");if(h){let x=h.querySelector(".empty");x&&x.remove(),h.insertAdjacentHTML("beforeend",o`${fe(E)}`)}e.querySelector("#composer-input").value="",i&&k.openDialog(_(o`
            <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${y("x")}</button></div>
            <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
            <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`)),k.toast(i?"Sent as burn-on-read.":"Message sent.","success")}catch(g){k.toast("Couldn't send: "+k.errText(g,"the vault didn't respond")+".","error")}finally{k.setLoading(p,!1)}};c||(e.querySelector("#composer-send").addEventListener("click",()=>n(!1)),e.querySelector("#composer-burn").addEventListener("click",()=>n(!0)),e.querySelector("#composer-input").addEventListener("keydown",i=>{i.key==="Enter"&&(i.ctrlKey||i.metaKey)&&(i.preventDefault(),n(!1))}))}function Je(e,t,s){let a=t.evidence||[],c=!!t._dek;e.innerHTML=o`
      <div class="evidence-grid">
        <section class="card" aria-labelledby="evidence-list-title">
          <div class="card-header"><h2 id="evidence-list-title">Sealed evidence (${a.length})</h2></div>
          <div class="card-body">
            ${a.length?o`
              <div class="file-list">
                ${a.map(n=>o`
                  <div class="file-row">
                    <span class="file-icon">${y("file")}</span>
                    <div class="file-meta">
                      <div class="file-name">${pe(n.content_type)} · ${String(n.evidence_id||"").slice(0,8)}</div>
                      <div class="file-info">
                        <span>${O(n.original_size)} original</span>
                        <span>${O(n.encrypted_size)} sealed</span>
                        <span>${k.formatDate(n.created_at)}</span>
                      </div>
                      <div class="file-info mono">object: ${n.object_key}</div>
                    </div>
                    <div class="file-actions">
                      <button class="btn btn-ghost btn-sm" data-download="${n.evidence_id}" ${c?"":_("disabled title='Unlock the case with your case code to download'")}>
                        ${y("download")} Download
                      </button>
                    </div>
                  </div>`)}
              </div>`:o`
              <section class="empty">
                <div class="empty-icon">${y("file")}</div>
                <h2>No evidence yet</h2>
                <p>Files you upload are sealed under this case envelope.</p>
              </section>`}
            ${!c&&a.length?o`
              <p class="muted mt-3">
                ${y("lock")} Decryption happens on this device. Enter your case code to enable downloads.
              </p>`:""}
          </div>
        </section>
        <section class="card" aria-labelledby="evidence-notes-title">
          <div class="card-header"><h2 id="evidence-notes-title">Evidence notes</h2></div>
          <div class="card-body">
            <p class="muted">Evidence is content-addressed and stored as ciphertext. The vault keeps the sealed bytes, sizes, and content type — never the plaintext. Downloads decrypt in your browser before saving.</p>
          </div>
        </section>
      </div>`,e.querySelectorAll("[data-download]").forEach(n=>{n.addEventListener("click",()=>Qe(n,t,s))})}async function Qe(e,t,s){let a=e.dataset.download;if(t._dek){e.disabled=!0,e.classList.add("loading");try{let c=await I(`/api/v1/reporter/cases/${encodeURIComponent(s)}/evidence/${encodeURIComponent(a)}`),n=c.crypto_metadata;if(typeof n=="string")try{n=JSON.parse(n)}catch{n={}}n=n||{};let r=n.file_id||n.object_key||"";if(!r)throw new Error("Evidence object id missing from metadata");let i=await f.decryptFileAny(t._dek,r,f.hexToBytes(c.encrypted_data)),b=Ge(c.content_type);b===".bin"&&(b=Ze(i));let p="veildrop-evidence-"+a.slice(0,8)+b;et(i,p,c.content_type||"application/octet-stream"),e.textContent="Downloaded",e.classList.remove("loading"),e.classList.add("btn-success"),k.toast("Evidence decrypted and downloaded")}catch(c){e.classList.remove("loading"),e.disabled=!1,e.textContent="Retry download",e.classList.add("btn-danger"),k.toast(k.errText(c,"Couldn't download this file. Try again."),"error")}}}function Ge(e){if(!e)return".bin";let t={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(t[e])return t[e];let s=e.split("/");return s.length===2&&s[0]==="image"?"."+s[1]:".bin"}function Ze(e){let t=e||[];if(t.length>=5&&t[0]===37&&t[1]===80&&t[2]===68&&t[3]===70&&t[4]===45)return".pdf";if(t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255)return".jpg";if(t.length>=8&&t[0]===137&&t[1]===80&&t[2]===78&&t[3]===71&&t[4]===13&&t[5]===10&&t[6]===26&&t[7]===10)return".png";if(t.length>=6&&t[0]===71&&t[1]===73&&t[2]===70&&t[3]===56&&(t[4]===55||t[4]===57)&&t[5]===97)return".gif";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80)return".webp";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===87&&t[9]===65&&t[10]===86&&t[11]===69)return".wav";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===65&&t[9]===86&&t[10]===73&&t[11]===32)return".avi";if(t.length>=8&&t[4]===102&&t[5]===116&&t[6]===121&&t[7]===112)return".mp4";if(t.length>=10&&t[0]===73&&t[1]===68&&t[2]===51&&(t[3]===2||t[3]===3||t[3]===4))return".mp3";if(t.length>=4&&t[0]===102&&t[1]===76&&t[2]===97&&t[3]===67)return".flac";if(t.length>=27&&t[0]===79&&t[1]===103&&t[2]===103&&t[3]===83&&t[4]===0)return".ogg";if(t.length>=4&&t[0]===26&&t[1]===69&&t[2]===223&&t[3]===163)return".webm";if(t.length>=4&&t[0]===80&&t[1]===75&&(t[2]===3||t[2]===5||t[2]===7)&&(t[3]===4||t[3]===6||t[3]===8)){let c=new TextDecoder("utf-8",{fatal:!1}).decode(t.subarray(0,Math.min(t.length,65536)));return c.includes("word/")?".docx":c.includes("xl/")?".xlsx":c.includes("ppt/")?".pptx":".zip"}if(t.length>=4&&t[0]===82&&t[1]===97&&t[2]===114&&t[3]===33)return".rar";if(t.length>=6&&t[0]===55&&t[1]===122&&t[2]===188&&t[3]===175&&t[4]===39&&t[5]===28)return".7z";if(t.length>=2&&t[0]===31&&t[1]===139)return".gz";if(t.length>=14&&t[0]===66&&t[1]===77&&t[6]===0&&t[7]===0&&t[8]===0&&t[9]===0)return".bmp";if(t.length>=4&&(t[0]===73&&t[1]===73&&t[2]===42&&t[3]===0||t[0]===77&&t[1]===77&&t[2]===0&&t[3]===42))return".tif";let s=t.subarray(0,Math.min(t.length,4096)),a=s.length>0;for(let c=0;c<s.length;c++){let n=s[c];if(n===0||n<9||n>13&&n<32){a=!1;break}}if(a)try{return new TextDecoder("utf-8",{fatal:!0}).decode(s),".txt"}catch{}return".bin"}function et(e,t,s){let a=new Blob([e],{type:s}),c=URL.createObjectURL(a),n=document.createElement("a");n.href=c,n.download=t,document.body.appendChild(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(c),5e3)}function tt(e,t){let s=[];s.push({at:t.created_at,title:"Report submitted",detail:"Case sealed under the recipient envelope."}),(t.messages||[]).forEach(a=>s.push({at:a.created_at,title:a.burn_after_read?"Burn-on-read message sent":"Message sent",detail:`${a.sender_type==="investigator"?"Investigator":"Reporter"} \xB7 crypto v${a.crypto_version}`})),(t.evidence||[]).forEach(a=>s.push({at:a.created_at,title:"Evidence sealed",detail:`${pe(a.content_type)} \xB7 ${O(a.original_size)}`})),t.expires_at&&s.push({at:t.expires_at,title:"Retention ends",detail:"Case expires and stops being served. Encrypted data stays in storage."}),s.sort((a,c)=>new Date(a.at)-new Date(c.at)),e.innerHTML=o`
      <section class="card card-pad" aria-labelledby="timeline-title">
        <h2 class="mb-6 case-panel-title" id="timeline-title">Case timeline</h2>
        ${s.length?o`
          <div class="timeline">
            ${s.slice().reverse().map((a,c)=>o`
              <div class="timeline-item ${c===0?"current":""}">
                <div class="timeline-title">${a.title}</div>
                <div class="timeline-time">${a.detail}</div>
                <div class="timeline-time">${k.formatDateTime(a.at)}</div>
              </div>`)}
          </div>`:o`
          <section class="empty"><div class="empty-icon">${y("clock")}</div><h2>No events yet</h2></section>`}
      </section>`}function at(e,t){if(!e||!q)return"unavailable";let s=window.VeilTrustAnchor||{},a=s.receiptEd25519PublicKeyHex||"",c=s.receiptMldsa65PublicKeyHex||"";if(!a)return"unavailable";try{let n=f.hexToBytes(e.signature||""),r=f.hexToBytes(a),i=c?f.hexToBytes(c):null,b=e.case_id||t||"",p=e.ciphertext_hash||"",g=e.crypto_version||1,u=e.timestamp||e.created_at||"";return!n.length||!p||!u?"failed":n.length===q.RECEIPT_HYBRID_SIG_SIZE?i?q.verifyHybridReceipt(b,p,g,u,n,r,i)?"verified":"failed":"unavailable":q.verifyEd25519Receipt(b,p,g,u,n,r)?"verified":"failed"}catch{return"failed"}}function st(e,t){let s=t.envelope,a=t.receipt,c=at(a,t.case_id),n=c==="verified"?o`<span class="sec-badge verified">${y("check")} Verified</span>`:c==="failed"?o`<span class="badge badge-danger">${y("alert")} Signature check failed</span>`:o`<span class="badge badge-outline">Unverified</span>`;e.innerHTML=o`
      <div class="grid g2">
        <section class="card" aria-labelledby="env-status-title">
          <div class="card-header">
            <h2 id="env-status-title">Envelope status</h2>
            ${s?o`<span class="sec-badge verified">${y("shield")} Active</span>`:""}
          </div>
          <div class="card-body">
            ${s?o`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Encryption scheme</span><span class="kv-value mono">${s.algorithm}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value">v${s.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value">v${t.crypto_version}</span></div>
                <div class="kv-row"><span class="kv-label">Vault record</span><span class="kv-value mono">reporter-${t.case_id}</span></div>
              </div>
              <p class="field-hint mt-4">Your report is stored as ciphertext. Only you can read it, with your case code.</p>`:o`
              <section class="empty">
                <div class="empty-icon">${y("key")}</div>
                <h2>Envelope unavailable</h2>
                <p>No envelope record was returned for this case.</p>
              </section>`}
          </div>
        </section>
        <section class="card" aria-labelledby="retention-title">
          <div class="card-header"><h2 id="retention-title">Retention</h2></div>
          <div class="card-body">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${k.formatDateTime(t.created_at)}</span></div>
              <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${t.expires_at?k.formatDateTime(t.expires_at):"\u2014"}</span></div>
              <div class="kv-row"><span class="kv-label">Days remaining</span><span class="kv-value">${t.expires_at?Re(t.expires_at)+" days":"\u2014"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(t.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(t.evidence||[]).length}</span></div>
            </div>
          </div>
        </section>
        <section class="card" aria-labelledby="receipt-title">
          <div class="card-header">
            <h2 id="receipt-title">Receipt</h2>
            ${a?n:o`<span class="badge badge-outline">Preview</span>`}
          </div>
          <div class="card-body">
            ${a?o`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Ciphertext hash</span><span class="kv-value mono" data-copy="${a.ciphertext_hash}" title="Copy">${String(a.ciphertext_hash||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy ciphertext hash">${y("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signature</span><span class="kv-value mono" data-copy="${a.signature}" title="Copy">${String(a.signature||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy signature">${y("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Verification key</span><span class="kv-value mono" data-copy="${a.verification_key}" title="Copy">${String(a.verification_key||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy verification key">${y("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signed</span><span class="kv-value">${k.formatDateTime(a.created_at)}</span></div>
              </div>
              ${c==="verified"?o`<p class="field-hint mt-4">Hybrid (Ed25519 + ML-DSA-65) signature checked on this device against the pinned receipt keys. The vault holds exactly this ciphertext.</p>`:c==="failed"?o`<p class="field-hint mt-4"><strong>This receipt's signature did not verify.</strong> The vault may have altered the record, or the receipt keys changed since it was signed. Treat this case as untrusted.</p>`:o`<p class="field-hint mt-4">This receipt could not be checked on this device (no pinned receipt key). Do not treat it as proof.</p>`}`:o`
              <p class="field-hint">This preview case has no signed receipt on the vault. Live cases include one you can verify anytime.</p>`}
          </div>
        </section>
      </div>`,k.copyAttr(e)}return{renderSubmit:He,renderCaseCreated:ue,renderAccess:Ye,renderReporterCase:We}})();
