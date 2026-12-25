import{a as me,b as ct,c as lt}from"./chunk-Q35QKLDK.js";var pt=me(ct());var vt=me(lt());window.VeilReporter=(()=>{let x=window.VeilUI,{html:r,raw:E}=window.VeilHTML,y=e=>E(x.icon(e)),u={stage:1,type:"",title:"",summary:"",details:"",files:[],retention:"30d",burnOnRead:!1,evidenceConfirm:!1},R=null,G=["Details","Evidence","Retention","Review","Protect"],we=[{v:"24h",ttl:1,title:"24 hours",desc:"Open for 24 hours. At expiry, the case can no longer be opened."},{v:"7d",ttl:7,title:"7 days",desc:"Open for 7 days. At expiry, the case can no longer be opened."},{v:"30d",ttl:30,title:"30 days",desc:"Open for 30 days. At expiry, the case can no longer be opened."},{v:"90d",ttl:90,title:"90 days",desc:"Open for 90 days. At expiry, the case can no longer be opened."}],xe=20,ke=100*1024*1024,$e="https://www.wikipedia.org/",Se={stage:1,type:"",title:"",summary:"",details:"",files:[],retention:"30d",burnOnRead:!1,evidenceConfirm:!1};function se(){Object.assign(u,{...Se,files:[]})}function Z(){let e=window.VeilConfig||{};return{quickExitUrl:e.quickExitUrl||$e,maxFiles:Number(e.maxFilesPerCase)>0?Number(e.maxFilesPerCase):xe,maxUploadSize:Number(e.maxUploadSize)>0?Number(e.maxUploadSize):ke}}let ne=!1;function _e(){return!!(u.type||u.title||u.summary||u.details||u.files.length||u.burnOnRead||u.evidenceConfirm||u.retention!=="30d"||u.stage>1)}function Ce(){if(document.getElementById("wizard-body"))return _e();let e=document.getElementById("case-created-root");return e?e.dataset.saved!=="true":!1}window.addEventListener("beforeunload",e=>{ne||!Ce()||(e.preventDefault(),e.returnValue="")});function Ee(){ne=!0,se(),H=null;try{sessionStorage.removeItem("veildrop-case-id")}catch{}window.location.replace(Z().quickExitUrl)}function ee(e){let t=e.querySelector("[data-quick-exit]");t&&t.addEventListener("click",s=>{s.preventDefault(),Ee()})}function P(e,t){e&&(e.textContent="",window.setTimeout(()=>{e.isConnected&&(e.textContent=t)},30))}let Te="";async function z(e,t={}){t=Object.assign({},t);let s=Object.assign({},t.headers||{}),a=/^\/api\/v1\/reporter\/cases\/([^/?#]+)/.exec(e);a&&H&&H.proof&&decodeURIComponent(a[1])===H.case_id&&(s["X-Reporter-Proof"]=H.proof),t.headers=s;let o=await fetch(Te+e,t),n=null;try{n=await o.json()}catch{}if(!o.ok){let i=new Error(n&&n.detail||"HTTP "+o.status);throw i.status=o.status,i.detail=n&&n.detail,i}return n}let H=null;function ie(e,t,s){H={case_id:e,recovery:t,proof:s||null}}function Le(){return H}function re(e){try{sessionStorage.setItem("veildrop-case-id",e)}catch{}}function qe(){H=null;try{sessionStorage.removeItem("veildrop-reporter"),sessionStorage.removeItem("veildrop-case-id")}catch{}}function Ae(){try{return sessionStorage.getItem("veildrop-case-id")||null}catch{return null}}let f=window.VeilCrypto,q=window.VeilPQ,j=null;async function oe(){if(j!==null)return j;try{let e=await z("/api/v1/config");j=e&&e.case_code_salt||""}catch{j=""}return j}async function ce(e){let t=String(e||"").trim();if(!t)return null;let s=q?q.parseCode(t):null;try{return s?(await q.deriveCaseKeys(s,await oe())).kek:await f.deriveKek(f.hexToBytes(t.toLowerCase()))}catch{return null}}async function De(e){try{let t=await z("/api/v1/recipient-keys"),s=t&&Array.isArray(t.keys)?t.keys:[];if(!s.length||!q)return[];let o=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"";if(!o)return[];let n=f.hexToBytes(o);if(t.root_public_key&&String(t.root_public_key).toLowerCase()!==o.toLowerCase())return[];let i=[];for(let l of s)try{let d=f.hexToBytes(l.mlkem_public_key),h=f.hexToBytes(l.mldsa_public_key),g=f.hexToBytes(l.x25519_public_key),_=f.hexToBytes(l.root_signature);if(!q.verifyRecipientKey(n,_,l.investigator_id,d,h,g))continue;let w=q.hybridEncapsulate(d,g),v=await f.wrapDek(w.sharedSecret,e),p=new Uint8Array(w.xCipherText.length+w.kemCipherText.length+v.length);p.set(w.xCipherText,0),p.set(w.kemCipherText,w.xCipherText.length),p.set(v,w.xCipherText.length+w.kemCipherText.length),i.push({investigator_id:l.investigator_id,algorithm:"hybrid-mlkem768-x25519-aes256gcm-v1",wrapped_dek:f.bytesToHex(p)})}catch{}return i}catch{return[]}}async function le(e,t){if(!e||!e.envelope||!t)return{ok:!1,report:null,messages:[]};try{let s=await f.deriveReporterProof(t),a=await f.unwrapDek(t,f.hexToBytes(e.envelope.wrapped_dek)),o=[],n=null;for(let i of e.messages||[]){let l=i.aad?f.parseObjectAad(f.hexToBytes(i.aad)):null,d=null,h=i.burn_after_read&&i.sender_type==="investigator"&&!i.consumed_at;if(l&&!h)try{let g=await f.decryptObject(a,l.purpose,l.objectId,f.hexToBytes(i.ciphertext),f.hexToBytes(i.nonce),f.hexToBytes(i.tag),l.version);if(d=f.toUtf8(g),l.purpose==="report")try{n=JSON.parse(d)}catch{n={title:"",summary:d}}}catch{d=null}o.push({...i,_plaintext:d,_parsed:l})}return{ok:!0,dek:a,messages:o,report:n,proof:s}}catch{return{ok:!1,report:null,messages:[]}}}async function Re(e,t){let s=await ce(t);return s?le(e,s):{ok:!1,report:null,messages:[]}}function Ie(e,t){let s=new Date(t).getTime()-new Date(e).getTime();if(!Number.isFinite(s))return x.formatDate(t);let a=Math.round(s/864e5);return`${a} day${a===1?"":"s"} \xB7 ${x.formatDate(t)}`}function ze(e){return Math.max(0,Math.ceil((new Date(e).getTime()-Date.now())/864e5))}function M(e){return e>=1024*1024?(e/(1024*1024)).toFixed(1)+" MB":e>=1024?Math.round(e/1024)+" KB":e+" B"}function de(e){let t=String(e&&e.type||"").toLowerCase(),s=String(e&&e.name||"").toLowerCase(),a=s.includes(".")?s.split(".").pop():"";return t.startsWith("image/")?"Image":t==="application/pdf"||a==="pdf"?"PDF":t.includes("spreadsheet")||t.includes("excel")||["xls","xlsx","csv","ods"].includes(a)?"Spreadsheet":t.includes("word")||t.includes("document")||["doc","docx","odt","rtf"].includes(a)?"Document":t.includes("zip")||t.includes("archive")||t.includes("compressed")||["zip","rar","7z","tar","gz"].includes(a)?"Archive":t.startsWith("audio/")||["mp3","wav","ogg","m4a"].includes(a)?"Audio":t.startsWith("video/")||["mp4","mov","webm","avi","mkv"].includes(a)?"Video":t.startsWith("text/")||["txt","md","log"].includes(a)?"Text":t.includes("json")||a==="json"?"Data":"File"}function He(e){return{open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"}[e]||e}function Be(e){return e==="open"||e==="under_review"?"badge-success":e==="closed"||e==="expired"?"badge-outline":"badge-info"}function pe(e){return!e||e==="application/octet-stream"?"File":e.includes("pdf")?"PDF":e.includes("spreadsheet")||e.includes("excel")||e.includes("csv")?"Spreadsheet":e.includes("image")?"Image":e.includes("zip")||e.includes("archive")?"Archive":e.includes("json")||e.includes("text")?"Text":e.split("/").pop().toUpperCase()}function F(e,t={}){return r`
      <div class="site reporter-site">
        <header class="site-nav flow-nav${t.quickExit?" quick-flow":""}" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <span class="flow-nav-note">${y("lock")} Sealed in your browser</span>
            <nav class="nav-actions" aria-label="Primary">
              ${t.quickExit?r`<button type="button" class="btn btn-ghost quick-exit-btn" data-quick-exit aria-describedby="quick-exit-note">Quick exit</button>`:""}
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${E(x.themeIcon(window.VeilTheme?window.VeilTheme.current():"light"))}</button>
              <a class="btn btn-ghost flow-nav-back" href="${t.actionHref||"#/"}">${t.actionLabel||"Back to home"}</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">${e}</main>
      </div>`}function V(e,t,s,a){return r`
      <div class="flow-head">
        ${a?r`<span class="flow-head-icon">${y(a)}</span>`:""}
        <span class="kicker">${e}</span>
        <h1>${t}</h1>
        <p>${s}</p>
      </div>`}function Ue(e){R=e,se(),e.innerHTML=E(F(r`
      <section class="flow-section submit-flow">
        <div class="container flow-narrow">
          ${V("Confidential report","Submit a confidential report","Encrypted in your browser before upload. Take your time. Nothing leaves this page until you seal and submit.")}
          <p class="quick-exit-note" id="quick-exit-note">Quick exit opens a neutral page in this tab. It does not erase your browser history. Use a private window if you need more privacy.</p>
          <div class="wizard-progress">
            <ol class="wizard-steps" aria-label="Report progress">
              ${G.map((t,s)=>r`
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
      </section>`,{actionHref:"#/",actionLabel:"Cancel",quickExit:!0})),ee(e),I(e,{focus:!1})}function I(e,{focus:t=!0}={}){let s=e.querySelector("#wizard-body"),a=u.stage;e.querySelectorAll(".wstep").forEach(n=>{let i=Number(n.dataset.step),l=i<a,d=i===a,h=i>a;n.classList.toggle("active",d),n.classList.toggle("done",l),n.dataset.state=l?"done":d?"current":"upcoming";let g=n.querySelector(".ws-dot");g&&(g.textContent=l?"\u2713":String(i));let _=n.querySelector("[data-state-label]");_&&(_.textContent=l?"Completed":d?"Current step":"Upcoming"),d?n.setAttribute("aria-current","step"):n.removeAttribute("aria-current"),h?n.setAttribute("data-upcoming","true"):n.removeAttribute("data-upcoming")});let o=e.querySelector(".wizard-steps-compact");if(o&&(o.textContent=`Step ${a} of 5: ${G[a-1]}`),a===1?Ne(s):a===2?Fe(s):a===3?Pe(s):a===4?Ye(s):a===5&&We(s,e),t){let n=e.querySelector("#wizard-live");P(n,`Step ${a} of 5: ${G[a-1]}`);let i=s.querySelector("#wizard-step-heading");i&&i.focus()}}function X(e,{back:t=!0,nextLabel:s="Continue",nextDisabled:a=!1,nextAction:o,backAction:n}={}){let i=document.createElement("div");i.className="wizard-nav",i.innerHTML=r`
      ${t?r`<button type="button" class="btn btn-ghost" data-wz="back">Back</button>`:r`<span class="wizard-nav-spacer"></span>`}
      <button type="button" class="btn btn-primary" data-wz="next" ${a?E("disabled"):""}>${s}</button>`,i.querySelector("[data-wz='back']")?.addEventListener("click",()=>{if(n){n();return}u.stage--,I(R)}),i.querySelector("[data-wz='next']")?.addEventListener("click",l=>{l.currentTarget.disabled||o&&o()}),e.appendChild(i)}function Me(e,t){let s=e.querySelector("#error-summary");s&&(s.innerHTML=r`
      <h3>There is a problem</h3>
      <ul>${t.map(a=>r`<li><a href="#${a.id}" data-error-link="${a.id}">${a.message}</a></li>`)}</ul>`,s.classList.remove("hidden"),s.querySelectorAll("[data-error-link]").forEach(a=>a.addEventListener("click",o=>{o.preventDefault();let n=e.querySelector(`#${a.dataset.errorLink}`);n&&n.focus()})))}function Oe(e){let t=e.querySelector("#error-summary");t&&(t.classList.add("hidden"),t.innerHTML="")}function Ne(e){let t=[{id:"Ethics & conduct",desc:"Harassment, discrimination, conflicts of interest",icon:"users"},{id:"Fraud & finance",desc:"Misuse of funds, kickbacks, misstatement",icon:"file"},{id:"Security & safety",desc:"Breaches, insider threats, unsafe practices",icon:"shield"},{id:"Privacy concern",desc:"Handling of personal or confidential data",icon:"lock"},{id:"Organizational misconduct",desc:"Abuse of process or authority",icon:"alert"},{id:"Other",desc:"Something else you need to share",icon:"edit"}],s=u.type||t[0].id;e.innerHTML=r`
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
            ${t.map(l=>r`
              <button type="button" class="cat-card ${u.type===l.id?"selected":""}" data-cat="${l.id}" role="radio" aria-checked="${u.type===l.id?"true":"false"}" tabindex="${l.id===s?0:-1}">
                <span class="cat-icon">${y(l.icon)}</span>
                <strong>${l.id}</strong>
                <span>${l.desc}</span>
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
      </div>`;let a=[...e.querySelectorAll(".cat-card")],o=(l,d=!1)=>{a.forEach(h=>{let g=h===l;h.classList.toggle("selected",g),h.setAttribute("aria-checked",String(g)),h.tabIndex=g?0:-1}),u.type=l.dataset.cat||"",d&&l.focus()};a.forEach((l,d)=>{l.addEventListener("click",()=>o(l)),l.addEventListener("keydown",h=>{let g=d;if(h.key==="ArrowRight"||h.key==="ArrowDown")g=(d+1)%a.length;else if(h.key==="ArrowLeft"||h.key==="ArrowUp")g=(d-1+a.length)%a.length;else if(h.key==="Home")g=0;else if(h.key==="End")g=a.length-1;else if(h.key===" "||h.key==="Enter"){h.preventDefault(),o(l,!0);return}else return;h.preventDefault(),o(a[g],!0)})});let n=()=>{u.type=e.querySelector(".cat-card.selected")?.dataset.cat||"",u.title=e.querySelector("#f-title").value.trim(),u.summary=e.querySelector("#f-summary").value.trim(),u.details=e.querySelector("#f-details").value.trim(),u.stage=2,I(R)},i=()=>{u.title=e.querySelector("#f-title").value,u.summary=e.querySelector("#f-summary").value,u.details=e.querySelector("#f-details").value};["#f-title","#f-summary","#f-details"].forEach(l=>e.querySelector(l).addEventListener("input",i)),e.querySelector("#f-details").addEventListener("input",l=>{e.querySelector('[data-count="f-details"]').textContent=l.target.value.length+" characters"}),e.querySelector("#f-summary").addEventListener("input",l=>{let d=e.querySelector('[data-count="f-summary"]');d.textContent=l.target.value.length+"/400",d.classList.toggle("near",l.target.value.length>350)}),X(e,{back:!1,nextLabel:"Continue",nextAction:n})}function Fe(e){let t=Z(),s=t.maxFiles,a=t.maxUploadSize;e.innerHTML=r`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Evidence</h2>
        <p class="wizard-sub">Attach files that support your report. You can continue with no files.</p>
        <div id="error-summary" class="error-summary hidden" role="alert" tabindex="-1"></div>
        <p class="field-hint" id="evidence-limits">Limits: up to ${s} files, ${M(a)} per file.</p>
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
            <input type="checkbox" id="f-ev-confirm" aria-describedby="f-ev-confirm-hint f-ev-confirm-error" ${u.evidenceConfirm?E("checked"):""} />
            <span class="check-text">I understand my files may contain personal details or metadata, and I have removed what I do not want to share.<span class="hint" id="f-ev-confirm-hint">Images are re-encoded on this device. Other files are sent as they are.</span></span>
          </label>
          <p class="field-error" id="f-ev-confirm-error">Confirm this before you continue.</p>
        </div>
      </div>`;let o=e.querySelector("#file-list"),n=e.querySelector("#f-ev-confirm"),i=e.querySelector("#drop-field"),l=e.querySelector("#dropzone"),d=e.querySelector("#dropzone-wrap"),h=e.querySelector("#evidence-file-error"),g=()=>{h.textContent="",i.classList.remove("invalid"),l.setAttribute("aria-invalid","false")},_=c=>{h.textContent=c,i.classList.add("invalid"),l.setAttribute("aria-invalid","true")},w=()=>{o.innerHTML=r`${u.files.map((c,m)=>r`
        <li class="file-row">
          <span class="file-icon">${y("file")}</span>
          <div class="file-meta">
            <div class="file-name">${c.name}</div>
            <div class="file-info"><span class="file-type">${de(c.raw)}</span><span class="file-size">${M(c.raw?c.raw.size:0)}</span></div>
            <div class="file-states">
              <span class="file-status">${y("check")} <span>${c.fp===null?"Fingerprinting on this device\u2026":c.fp?"Fingerprinted on this device":"Fingerprint unavailable"}</span></span>
              <span class="file-next">${y("lock")} <span>Encrypted when you seal</span></span>
            </div>
          </div>
          <button type="button" class="btn-icon sm" data-remove="${m}" aria-label="Remove ${c.name}">${y("trash")}</button>
        </li>`)}`,o.querySelectorAll("[data-remove]").forEach(c=>c.addEventListener("click",()=>{u.files.splice(Number(c.dataset.remove),1),w(),l.focus()}))};w();let v=async c=>{try{let m=await c.raw.arrayBuffer(),C=await crypto.subtle.digest("SHA-256",m);c.fp=f.bytesToHex(new Uint8Array(C)).slice(0,16)}catch{c.fp=""}},p=async c=>{let m=[...c];if(!m.length)return;g();let C=[],A=[];for(let $ of m){if(u.files.length+C.length>=s){A.push(`${$.name} is over the ${s} file limit`);continue}if($.size>a){A.push(`${$.name} is larger than ${M(a)}`);continue}let S=$;if($.type&&$.type.startsWith("image/")&&typeof createImageBitmap=="function")try{let b=await createImageBitmap($),k=document.createElement("canvas");k.width=b.width,k.height=b.height,k.getContext("2d").drawImage(b,0,0);let T=await new Promise(D=>k.toBlob(D,"image/png"));b.close&&b.close(),T&&(S=new File([T],$.name.replace(/\.[^.]+$/,"")+".png",{type:"image/png"}))}catch{S=$}C.push({name:S.name,raw:S,fp:null})}A.length&&_(`Some files were not added. ${A.join("; ")}.`),C.length&&(u.files.push(...C),w(),await Promise.all(C.map(v)),w())};l.addEventListener("click",()=>{let c=document.createElement("input");c.type="file",c.multiple=!0,c.addEventListener("change",()=>p(c.files)),c.click()}),["dragover","dragenter"].forEach(c=>d.addEventListener(c,m=>{m.preventDefault(),l.classList.add("dragover")})),["dragleave","drop"].forEach(c=>d.addEventListener(c,m=>{m.preventDefault(),l.classList.remove("dragover")})),d.addEventListener("drop",c=>{c.dataTransfer&&p(c.dataTransfer.files)}),n.addEventListener("change",()=>{u.evidenceConfirm=n.checked,n.checked&&(n.closest(".field").classList.remove("invalid"),n.setAttribute("aria-invalid","false"),Oe(e))}),X(e,{back:!0,nextLabel:"Continue",nextAction:()=>{if(!n.checked){n.closest(".field").classList.add("invalid"),n.setAttribute("aria-invalid","true"),Me(e,[{id:"f-ev-confirm",message:"Confirm you have removed what you do not want to share."}]),n.focus();return}u.evidenceConfirm=!0,u.stage=3,I(R)}})}function Pe(e){e.innerHTML=r`
      <div class="wizard-body">
        <h2 class="step-heading" id="wizard-step-heading" tabindex="-1">Retention</h2>
        <p class="wizard-sub">Choose how long your report and evidence stay open. Retention is fixed once you seal the report.</p>
        <div class="field">
          <span class="field-label" id="retention-label">How long should this case stay open?</span>
          <p class="field-hint" id="retention-help">When retention ends, the case is marked expired and can no longer be opened. Encrypted data stays in storage; it is not deleted automatically.</p>
          <div class="retention-options" role="radiogroup" aria-labelledby="retention-label" aria-describedby="retention-help">
            ${we.map(s=>r`
              <label class="retention-card ${u.retention===s.v?"selected":""}" data-ret="${s.v}">
                <input type="radio" name="retention" value="${s.v}" ${u.retention===s.v?E("checked"):""} />
                <strong>${s.title}</strong>
                <span class="retention-desc">${s.desc}</span>
                <span class="retention-pick">${y("check")} Selected</span>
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
      </div>`,e.querySelectorAll(".retention-card").forEach(s=>{s.querySelector("input").addEventListener("change",()=>{e.querySelectorAll(".retention-card").forEach(a=>{a.classList.toggle("selected",a===s)}),u.retention=s.dataset.ret||"30d"})});let t=e.querySelector("#f-burn");t.addEventListener("change",()=>{u.burnOnRead=t.checked}),X(e,{back:!0,nextLabel:"Continue",nextAction:()=>{let s=e.querySelector('input[name="retention"]:checked');u.retention=s?s.value:"30d",u.burnOnRead=t.checked,u.stage=4,I(R)}})}function je(e){return{"24h":"24 hours","7d":"7 days","30d":"30 days","90d":"90 days",org:"Organization policy (90 days)"}[e]||e}function Ve(e){return{"24h":1,"7d":7,"30d":30,"90d":90,org:90}[e]||30}function Ye(e){let t=a=>()=>{u.stage=a,I(R)},s=u.files;e.innerHTML=r`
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
              <button type="button" class="btn btn-ghost btn-sm edit-link" data-edit="2" aria-label="Edit evidence files">${y("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              ${s.length?r`
                <ul class="review-file-list">
                  ${s.map(a=>r`
                    <li class="review-file">
                      <span class="review-file-name">${a.name}</span>
                      <span class="review-file-meta">${de(a.raw)} · ${M(a.raw?a.raw.size:0)}</span>
                    </li>`)}
                </ul>`:r`<p class="field-hint">No files attached.</p>`}
            </div>
          </section>
          <section class="card review-card" aria-labelledby="review-handling-title">
            <div class="card-header">
              <h2 id="review-handling-title">Retention &amp; handling</h2>
              <button type="button" class="btn btn-ghost btn-sm edit-link" data-edit="3" aria-label="Edit retention and handling">${y("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Retention</span><span class="kv-value">${je(u.retention)}</span></div>
                <div class="kv-row"><span class="kv-label">First message</span><span class="kv-value">${u.burnOnRead?"Burn-on-read":"Standard"}</span></div>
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
      </div>`,e.querySelectorAll("[data-edit]").forEach(a=>a.addEventListener("click",t(Number(a.dataset.edit)))),X(e,{back:!0,nextLabel:"Seal and submit",nextAction:()=>{u.stage=5,I(R)}})}function We(e,t){e.innerHTML=r`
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
      </div>`;let s=e.querySelector("#protect-live"),a=["prepare","encrypt","upload"],o={};a.forEach(b=>{o[b]=e.querySelector(`[data-phase="${b}"]`)});let n=e.querySelector("#protect-files"),i=e.querySelector("#protect-result"),l=e.querySelector("#protect-cancel-row"),d=e.querySelector("#protect-cancel"),h=!1,g=(b,k)=>{let T=o[b]&&o[b].querySelector("[data-phase-sub]");T&&(T.textContent=k)},_=b=>{let k=a.indexOf(b);a.forEach((D,Y)=>{let O=o[D];O&&(O.classList.toggle("done",Y<k),O.classList.toggle("active",Y===k))}),P(s,{prepare:"Preparing your report.",encrypt:"Encrypting on this device.",upload:"Uploading sealed data."}[b]||"")},w=()=>{e.querySelectorAll(".progress-item").forEach(b=>{b.classList.remove("active"),b.classList.add("done")})},v=()=>u.files.filter(b=>b.raw),p=Z().maxUploadSize,c=()=>{let b=v();if(!b.length){n.classList.add("hidden");return}n.classList.remove("hidden"),n.innerHTML=r`${b.map((k,T)=>r`
        <li class="protect-file" data-pfile="${T}">
          <span class="protect-file-name">${k.name}</span>
          <span class="protect-file-state" data-pfile-state="${T}" data-state="waiting">Waiting</span>
        </li>`)}`},m=(b,k,T)=>{let D=e.querySelector(`[data-pfile-state="${b}"]`);D&&(D.textContent=k,D.dataset.state=T||"")};c(),d.addEventListener("click",()=>{h||(h=!0,d.disabled=!0,d.textContent="Cancelling\u2026",P(s,"Cancelling after the current step."))});let C=()=>{e.querySelectorAll(".progress-item.active").forEach(b=>b.classList.remove("active"))},A=b=>{C(),l.classList.add("hidden"),i.innerHTML=r`
        <div class="alert alert-danger alert-spaced protect-result-alert" role="alert" tabindex="-1">
          <span class="icon">${y("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">Your report was not submitted</span>
            <span>${b} Nothing was sent to the vault, and no case was created. Your report is still here — you can try again.</span>
          </div>
        </div>
        <div class="wizard-nav">
          <button type="button" class="btn btn-ghost" id="protect-back">Back to review</button>
          <button type="button" class="btn btn-primary" id="protect-retry">Try again</button>
        </div>`,i.querySelector("#protect-back").addEventListener("click",()=>{u.stage=4,I(R)}),i.querySelector("#protect-retry").addEventListener("click",()=>{u.stage=5,I(R)});let k=i.querySelector(".protect-result-alert");k&&(k.focus({preventScroll:!0}),k.scrollIntoView({block:"center"}))},$=()=>{C(),l.classList.add("hidden"),i.innerHTML=r`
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
        </div>`,i.querySelector("#protect-back").addEventListener("click",()=>{u.stage=4,I(R)}),i.querySelector("#protect-retry").addEventListener("click",()=>{u.stage=5,I(R)});let b=i.querySelector(".protect-result-alert");b&&(b.focus({preventScroll:!0}),b.scrollIntoView({block:"center"}))},S=b=>{let k=b&&b.status;return k?k===413?"One of your files is larger than the vault accepts.":k===429?"Too many attempts from this connection. Wait a moment.":k===400||k===422?"The vault could not accept this report. Check your details.":k>=500?"The vault had a problem.":"The vault could not accept the report.":"The vault could not be reached. Check your connection."};(async()=>{try{_("prepare"),g("prepare","Collecting your report");let b=Ve(u.retention),k="msg-"+f.uuid(),T=JSON.stringify({category:u.type,title:u.title,summary:u.summary||"",details:u.details||""});if(h){$();return}_("encrypt"),g("prepare","Report collected"),g("encrypt","Deriving your case keys");let D=f.randomBytes(32),Y=q.pickWords(7),O=q.wordsToCode(Y),he=(await q.deriveCaseKeys(Y,await oe())).kek,te=await f.deriveReporterProof(he),be=await De(D),rt=await f.wrapDek(he,D);g("encrypt","Encrypting the report on this device");let ae=await f.encryptObject(D,"report",k,f.toBytes(T));if(g("encrypt","Report encrypted"),h){$();return}_("upload"),g("upload","Creating your case");let N=new FormData;N.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-casecode-argon2id-aes256gcm-v1",wrapped_key:f.bytesToHex(rt),nonce:f.bytesToHex(ae.nonce),tag:f.bytesToHex(ae.tag),aad:f.bytesToHex(f.objectAad("report",k)),ciphertext:f.bytesToHex(ae.ciphertext),crypto_version:1})),N.append("ttl_days",String(b)),N.append("burn_after_read",u.burnOnRead?"true":"false"),u.type&&N.append("category",u.type),N.append("reporter_proof",te),be.length&&N.append("recipient_envelopes",JSON.stringify(be));let W=await z("/api/v1/reporter/cases",{method:"POST",body:N});H={case_id:W.case_id,recovery:O,proof:te},g("upload","Uploading sealed data");let B=v(),J=[];if(h)B.forEach((L,Q)=>{J.push(L.name),m(Q,"Not uploaded","skipped")});else for(let L=0;L<B.length;L++){let Q=B[L];if(h){for(let U=L;U<B.length;U++)J.push(B[U].name),m(U,"Not uploaded","skipped");break}try{m(L,"Encrypting on this device\u2026","encrypting"),g("upload",`Encrypting file ${L+1} of ${B.length}`),P(s,`Encrypting file ${L+1} of ${B.length}.`);let U="file-"+f.uuid(),ye=new Uint8Array(await Q.raw.arrayBuffer()),ge=f.bucketSize(ye.length,p),ot=await f.encryptFileV4(D,U,ye,p);m(L,"Uploading\u2026","uploading"),g("upload",`Uploading file ${L+1} of ${B.length}`),P(s,`Uploading file ${L+1} of ${B.length}.`);let K=new FormData;K.append("encrypted_data",f.bytesToHex(ot)),K.append("crypto_metadata",JSON.stringify({algorithm:"AES-256-GCM",version:4,file_id:U,size_bucket:ge})),K.append("original_size",String(ge)),K.append("content_type","application/octet-stream"),await z(`/api/v1/reporter/cases/${encodeURIComponent(W.case_id)}/evidence`,{method:"POST",body:K}),m(L,"Uploaded","uploaded")}catch{J.push(Q.name),m(L,"Not uploaded","failed")}}w(),ie(W.case_id,O,te),re(W.case_id),ue(t,W,{recovery:O,failedFiles:J,cancelled:h})}catch(b){h?$():A(S(b))}})()}function ue(e,t,s){if(!t||!t.case_id||!s||!s.recovery){e.innerHTML=E(F(r`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${V("Case credentials","No sealed report to show","Credentials are shown once, immediately after a report is sealed. Start a new report to submit one.","alert")}
            <p class="quick-exit-note" id="quick-exit-note">Quick exit opens a neutral page in this tab. It does not erase your browser history. Use a private window if you need more privacy.</p>
            <div class="flow-actions-center">
              <a class="btn btn-primary" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`,{actionHref:"#/",actionLabel:"Back to home",quickExit:!0})),ee(e);let S=e.querySelector(".flow-head h1");S&&(S.setAttribute("tabindex","-1"),S.focus());return}let a=(s.failedFiles||[]).filter(Boolean),o=String(s.recovery||"").trim().split(/[\s\-_]+/).filter(Boolean),n="\u2022\u2022\u2022\u2022\u2022\u2022",i=!1;e.innerHTML=E(F(r`
      <section class="flow-section" id="case-created-root" data-saved="false">
        <div class="container flow-narrow">
          <div class="success-stack">
            ${a.length?r`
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
                  ${o.map(()=>r`<span class="code-chip masked" aria-hidden="true">${n}</span>`)}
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
      </section>`,{actionHref:"#/",actionLabel:"Back to home",quickExit:!0})),ee(e);let l=e.querySelector(".flow-head h1");l&&(l.setAttribute("tabindex","-1"),l.focus());let d=e.querySelector("#case-created-root"),h=[...e.querySelectorAll("#recovery-value .code-chip")],g=e.querySelector("#case-code-state"),_=e.querySelector("#reveal-recovery"),w=()=>{h.forEach((S,b)=>{S.textContent=i?o[b]||"":n,S.classList.toggle("masked",!i),i?S.removeAttribute("aria-hidden"):S.setAttribute("aria-hidden","true")}),e.querySelector("#recovery-value").classList.toggle("revealed",i),g.textContent=i?"Case code revealed. Keep this screen private.":"Hidden. Select Reveal case code to show it.",_.setAttribute("aria-expanded",String(i)),_.innerHTML=r`${y(i?"eyeOff":"eye")}${i?" Hide case code":" Reveal case code"}`};_.addEventListener("click",()=>{i=!i,w()});let v=`VeilDrop \u2014 case credentials

Case ID: ${t.case_id}
Case code (7 parts): ${s.recovery}

Store this somewhere safe. It is the only way to return to your report. VeilDrop cannot recover or reset it.`,p=e.querySelector("#save-feedback"),c=(S,b=!1)=>{p.textContent=S,p.classList.toggle("is-error",b)};e.querySelector("#copy-creds").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(v),c("Copied case ID and case code to the clipboard.")}catch{c("Clipboard is not available. Reveal the case code, then select and copy it manually.",!0)}}),e.querySelector("#download-creds").addEventListener("click",()=>{let S=new Blob([v],{type:"text/plain"}),b=URL.createObjectURL(S),k=document.createElement("a");k.href=b,k.download="veildrop-case.txt",document.body.appendChild(k),k.click(),k.remove(),window.setTimeout(()=>URL.revokeObjectURL(b),0),c("Downloaded veildrop-case.txt.")});let m=e.querySelector("#creds-confirm"),C=e.querySelector("#continue-case"),A=e.querySelector("#continue-reason"),$=()=>{let S=m.checked;C.disabled=!S,d.dataset.saved=S?"true":"false",A.textContent=S?"Saved. Continue opens your case workspace.":"Continue is disabled until you tick the box confirming you saved your case ID and case code."};m.addEventListener("change",$),$(),C.addEventListener("click",()=>{C.disabled||!m.checked||(window.location.hash="#/case")})}function Ke(e,t){let s=t&&t.id||"";e.innerHTML=E(F(r`
      <section class="flow-section">
        <div class="container flow-narrow access-flow">
          ${V("Case access","Access your case","Enter the case ID and case code from your sealed receipt. They decrypt the case on your device.")}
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
                  <button class="btn-icon" type="button" data-secret-toggle="a-secret" aria-label="Show case code">${y("eye")}</button>
                </div>
                <p class="field-hint" id="a-secret-hint">Older cases may call this a recovery secret. It's the same thing.</p>
                <p class="field-error" id="a-secret-error"></p>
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
              <p class="field-hint text-center">Your case ID and a proof derived from your case code are checked against the vault. Your case code never leaves this device.</p>
            </div>
          </div>
          <div class="alert alert-info alert-top">
            <span class="icon">${y("shield")}</span>
            <div class="alert-body">
              <span class="alert-title">Lost your case code?</span>
              <span>By design, VeilDrop cannot restore it for you. If you still have the case ID, contact the receiving team for help with next steps.</span>
            </div>
          </div>
        </div>
      </section>`,{actionHref:"#/",actionLabel:"Back to home"})),x.secretToggles(e);let a=e.querySelector("#access-form"),o=a.querySelector("#a-caseid"),n=a.querySelector("#a-secret"),i=a.querySelector('button[type="submit"]'),l=e.querySelector("#access-error"),d=e.querySelector("#access-error-text"),h=w=>{w.closest(".field").classList.remove("invalid"),w.setAttribute("aria-invalid","false");let v=w.closest(".field").querySelector(".field-error");v&&(v.textContent="")},g=(w,v)=>{w.closest(".field").classList.add("invalid"),w.setAttribute("aria-invalid","true");let p=w.closest(".field").querySelector(".field-error");p&&(p.textContent=v)},_=()=>{l&&l.classList.add("hidden"),d&&(d.textContent="")};a.addEventListener("submit",w=>{w.preventDefault();let v=o.value.trim().toUpperCase(),p=n.value.trim();h(o),h(n),_();let c=!0,m=null;if(v||(g(o,"Enter your case ID."),m=o,c=!1),p||(g(n,"Enter your case code."),m=m||n,c=!1),!c){m&&m.focus();return}x.setLoading(i,!0),i.textContent="Unlocking\u2026";let C=($,S,b)=>{x.setLoading(i,!1),i.textContent="Unlock my case",h(o),h(n),S&&g(S,b||$),l&&d&&(d.textContent=$,l.classList.remove("hidden")),x.toast($,"error")},A=async()=>{try{let $=await ce(p);if(!$)return{ok:!1,reason:"wrong-secret"};let S=await f.deriveReporterProof($),b;try{b=await z("/api/v1/reporter/cases/"+encodeURIComponent(v),{headers:{"X-Reporter-Proof":S}})}catch(T){if(T.status===403)return{ok:!1,reason:"wrong-secret"};throw T}if(!b.envelope||!b.envelope.wrapped_dek)return{ok:!1,reason:"no-envelope"};let k=await le(b,$);return!k.ok||!k.dek?{ok:!1,reason:"wrong-secret"}:(re(v),ie(v,p,S),window.location.hash="#/case",{ok:!0})}catch($){return $.status===410?{ok:!1,reason:"expired"}:$.status===404?{ok:!1,reason:"not-found"}:{ok:!1,reason:"unreachable"}}};(async()=>{let $=await A();$.ok||($.reason==="expired"?C("This case has expired."):$.reason==="wrong-secret"?C("That case code doesn't unlock this case.",n,"Check the case code and try again."):$.reason==="no-envelope"?C("This case has no reporter envelope.",n,"Check the case code and try again."):$.reason==="not-found"?C("No case matches that ID on the vault.",o,"Check the case ID."):$.reason==="unreachable"?C("The vault is unreachable, so your credentials could not be checked. Try again in a moment."):C("We couldn't unlock that case."))})()}),[o,n].forEach(w=>{w.addEventListener("input",()=>h(w))})}function Xe(e,t){let s=Le(),a=Ae(),o=["Conversation","Evidence","Timeline","Details"];if(!a||!s||!s.recovery){try{a&&sessionStorage.removeItem("veildrop-case-id")}catch{}e.innerHTML=E(F(r`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${V("Case workspace","Case locked","Your case code is held only in the page where you unlocked the case. Reloading or opening a new tab clears it. Enter your case ID and case code to open your case again.","lock")}
            <div class="flow-actions-center">
              <a class="btn btn-primary btn-lg" href="#/access">Access my case</a>
              <a class="btn btn-secondary btn-lg" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`,{actionHref:"#/",actionLabel:"Back to home"}));return}e.innerHTML=E(F(r`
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
              <div class="kv-row"><span class="kv-label">Retention</span><span class="kv-value" id="case-retention">—</span></div>
              <div class="kv-row"><span class="kv-label">Your role</span><span class="kv-value" id="case-role">Reporter</span></div>
            </div>
            <a class="btn btn-secondary btn-block" href="#/access" id="leave-case">${y("lock")} Leave case securely</a>
          </aside>
        </header>

        <div id="case-demo-banner"></div>

        <div class="tabs" role="tablist" aria-label="Case sections">
          ${o.map((v,p)=>r`<button class="tab" role="tab" id="tab-${p}" aria-selected="${p===0?"true":"false"}" aria-controls="case-tab" tabindex="${p===0?0:-1}" data-tab="${p}">${v}${p<2?r`<span class="tab-count" data-tab-count="${p}" hidden></span>`:""}</button>`)}
        </div>
        <div class="tab-panel" id="case-tab" role="tabpanel" aria-labelledby="tab-0"></div>
      </div>`,{actionHref:"#/access",actionLabel:"Switch case"}));let n=e.querySelector("#case-tab"),i=null,l=()=>{let v=i;e.querySelector("#case-id").textContent=v.case_id;let p=e.querySelector("#case-status");p.className="badge "+Be(v.status),p.innerHTML=r`<span class="dot"></span> ${He(v.status)}`,e.querySelector("#case-title").textContent=i._report&&i._report.title?i._report.title:"Confidential report",e.querySelector("#case-sub").textContent=i._report&&i._report.summary?i._report.summary:"Report contents are sealed under your case envelope. The vault stores only ciphertext \u2014 it becomes readable here once your case code unwraps it.",e.querySelector("#case-created").textContent=x.formatDate(v.created_at),e.querySelector("#case-retention").textContent=v.expires_at?Ie(v.created_at,v.expires_at):"\u2014";let c=e.querySelector("#case-demo-banner");i._decrypted?v.envelope?c.innerHTML="":c.innerHTML=r`
          <div class="alert alert-info">
            <span class="icon">${y("lock")}</span>
            <div class="alert-body">
              <span class="alert-title">Sealed case · live vault</span>
              <span>This case is stored as ciphertext. Message contents are only readable with your case code on your device.</span>
            </div>
          </div>`:c.innerHTML=r`
          <div class="alert alert-warning" role="alert">
            <span class="icon">${y("alert")}</span>
            <div class="alert-body">
              <span class="alert-title">This case could not be decrypted</span>
              <span>Your case code didn't unwrap this case's key, so message and report contents stay sealed. Re-enter your credentials to try again.</span>
            </div>
          </div>`},d=()=>{if(!i)return;let v=[(i.messages||[]).length,(i.evidence||[]).length];e.querySelectorAll("[data-tab-count]").forEach(p=>{let c=v[Number(p.dataset.tabCount)];Number.isFinite(c)&&(p.textContent=String(c),p.hidden=!1)})},h=v=>{v===0?Qe(n,i,a,d):v===1?Ge(n,i,a):v===2?st(n,i):it(n,i)},g=v=>{let p=e.querySelector("#case-status"),c=e.querySelector("#case-title"),m=e.querySelector("#case-sub"),C=e.querySelector(".tabs");C&&(C.hidden=!0),v===410?(p.className="badge badge-outline",p.innerHTML=r`<span class="dot"></span> Expired`,c.textContent="This case has expired",m.textContent="Retention has ended. This case can no longer be opened."):v===404?(p.className="badge badge-danger",p.innerHTML=r`<span class="dot"></span> Not found`,c.textContent="Case not found",m.textContent="No case matches that ID on the vault."):(p.className="badge badge-danger",p.innerHTML=r`<span class="dot"></span> Unavailable`,c.textContent="Couldn't load your case",m.textContent="The vault didn't respond. Nothing about your case has changed \u2014 this is a problem reaching the vault, not with your report.")},_=async()=>{n.innerHTML=r`<div class="card card-pad">${E(x.skeleton(5))}</div>`;try{i=await z("/api/v1/reporter/cases/"+encodeURIComponent(a))}catch(m){if(!e.isConnected)return;if(g(m.status),m.status===404||m.status===410){n.innerHTML=r`
            <section class="empty" role="alert">
              <div class="empty-icon">${y("alert")}</div>
              <h2>${m.status===410?"This case has expired":"Case not found"}</h2>
              <p>${m.status===410?"Retention has ended. This case has expired and can no longer be opened.":"No case matches that ID on the vault."}</p>
              <a class="btn btn-primary" href="#/access">Try another case</a>
            </section>`;return}n.innerHTML=r`
          <section class="empty" role="alert">
            <div class="empty-icon">${y("alert")}</div>
            <h2>Couldn't load your case</h2>
            <p>${x.errText(m,"The vault didn't respond.")} Nothing about your case has changed — this is a problem reaching the vault, not with your report.</p>
            <button class="btn btn-primary" id="case-retry">Try again</button>
          </section>`,n.querySelector("#case-retry").addEventListener("click",_);return}if(!e.isConnected||!e.querySelector("#case-id"))return;let v=s&&s.recovery||"",p=await Re(i,v);s&&p.proof&&(s.proof=p.proof),i._dek=p.ok?p.dek:null,i._decrypted=p.ok,i._report=p.report,p.ok&&(i.messages=p.messages);let c=e.querySelector(".tabs");c&&(c.hidden=!1),l(),d(),h(0)},w=(v,p=!1)=>{if(!i)return;let c=Number(v.dataset.tab);e.querySelectorAll(".tab").forEach((m,C)=>{m.setAttribute("aria-selected",String(C===c)),m.setAttribute("tabindex",C===c?"0":"-1")}),n.setAttribute("aria-labelledby","tab-"+c),h(c),p&&v.focus()};e.querySelectorAll(".tab").forEach(v=>v.addEventListener("click",()=>w(v))),e.querySelectorAll(".tab").forEach(v=>v.addEventListener("keydown",p=>{let c=[...e.querySelectorAll(".tab")],m=c.indexOf(v);p.key==="ArrowRight"||p.key==="ArrowDown"?(p.preventDefault(),w(c[(m+1)%c.length],!0)):p.key==="ArrowLeft"||p.key==="ArrowUp"?(p.preventDefault(),w(c[(m-1+c.length)%c.length],!0)):p.key==="Home"?(p.preventDefault(),w(c[0],!0)):p.key==="End"&&(p.preventDefault(),w(c[c.length-1],!0))})),e.querySelector("#leave-case").addEventListener("click",v=>{v.preventDefault();let p=x.openDialog(E(r`
        <div class="dialog-header">
          <h2>Leave this case?</h2>
          <button class="btn-icon" data-dlg-close aria-label="Close">${y("x")}</button>
        </div>
        <div class="dialog-body">
          <p>Your case ID and case code will be removed from this browser. You need both to return. VeilDrop cannot recover them for you.</p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-secondary" data-dlg-close>Stay</button>
          <button class="btn btn-danger" id="confirm-leave-case">${y("lock")} Leave case</button>
        </div>`));p.overlay.querySelector("#confirm-leave-case").addEventListener("click",()=>{qe(),p.close(),x.toast("Case closed. Your credentials were cleared from this browser.","success"),window.location.hash="#/access"})}),_()}function Je(e){return e.burn_after_read?e.consumed_at?r`<span class="badge badge-danger"><span class="dot"></span> Consumed</span>`:r`<span class="badge badge-warning"><span class="dot"></span> Burn-on-read</span>`:""}function ve(e){try{let t=JSON.parse(e);if(t&&typeof t=="object"&&(t.category||t.title)){let s=[];if(t.category&&s.push(r`<div class="report-field"><span class="report-label">Category</span><span>${t.category}</span></div>`),t.title&&s.push(r`<div class="report-field"><span class="report-label">Title</span><span>${t.title}</span></div>`),t.summary&&s.push(r`<div class="report-field"><span class="report-label">Summary</span><span>${t.summary}</span></div>`),t.details&&s.push(r`<div class="report-field"><span class="report-label">Details</span><span>${t.details}</span></div>`),s.length)return r`<div class="report-body">${s}</div>`}}catch{}return r`${e}`}function fe(e){return e._plaintext&&!(e.burn_after_read&&e.sender_type==="investigator"&&!e.consumed_at)?r`
        <div class="msg ${e.sender_type==="investigator"?"investigator":"reporter"}">
          <div class="msg-meta">
            <span class="msg-name">${e.sender_type==="investigator"?"Investigator":"You (reporter)"}</span>
            <span>·</span>
            <span>${x.timeAgo(e.created_at)}</span>
            ${e.burn_after_read?r`<span class="badge badge-danger"><span class="dot"></span> Burn-on-read</span>`:""}
          </div>
          <div class="msg-bubble">${ve(e._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally · AES-256-GCM v1</span></div>
        </div>`:e.burn_after_read&&e.sender_type==="investigator"&&!e.consumed_at?r`
        <div class="burn-card sealed-card" data-burn="${e.message_id}">
          <span class="file-icon icon-warning">${y("flame")}</span>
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
          <span class="file-icon">${y("flame")}</span>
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
        <span class="file-icon">${y("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${e.sender_type==="investigator"?"Investigator":"You (reporter)"}</strong>
            <span class="badge badge-outline">v${e.crypto_version}</span>
            ${Je(e)}
          </div>
          <div class="file-info mt-1">${x.timeAgo(e.created_at)}</div>
          <div class="file-info mono">${e.sender_type==="investigator"?"Investigator":"Reporter"} ciphertext · ${e.ciphertext.length/2} bytes</div>
        </div>
      </div>`}function Qe(e,t,s,a){let o=t.messages||[],n=!t._dek;e.innerHTML=r`
      <div class="conversation-layout">
        <div class="alert alert-info">
          <span class="icon">${y("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">End-to-end encrypted conversation</span>
            <span>The vault stores only ciphertext. ${o.length?"Messages below show their sealed state on the server.":"Send a message below \u2014 it will be sealed before it reaches the vault."}</span>
          </div>
        </div>
        <div class="thread" id="sealed-thread" aria-label="Case messages">
          ${o.map(fe)}
          ${o.length?"":r`
            <section class="empty">
              <div class="empty-icon">${y("file")}</div>
              <h2>No messages yet</h2>
              <p>Your report is the first message. Send a note below when you're ready.</p>
            </section>`}
        </div>
        <div class="composer">
          <label class="sr-only" for="composer-input">New message</label>
          <textarea id="composer-input" placeholder="${n?"Unlock this case to write a message":"Write a message\u2026 (sealed on your device before sending)"}" aria-describedby="composer-note" ${n?E("disabled"):""}></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="composer-note">
              ${y("lock")} <span>${n?"Case locked \u2014 messages can only be sealed with your case code":"Sealed locally \xB7 Ctrl+Enter to send"}</span>
            </div>
            <div class="row-tight">
              <button class="btn btn-secondary" type="button" id="composer-burn" title="Send as burn-on-read" ${n?E("disabled"):""}>${y("flame")} Burn-on-read</button>
              <button class="btn btn-primary" type="button" id="composer-send" ${n?E("disabled"):""}>Send</button>
            </div>
          </div>
        </div>
      </div>`,e.querySelectorAll("[data-reveal]").forEach(d=>d.addEventListener("click",()=>{let h=d.dataset.reveal,g=o.find(w=>w.message_id===h);if(!g)return;(async()=>{if(!t._dek){x.toast("This case isn't unlocked on this device, so the message can't be decrypted.","error");return}let w=d.textContent;d.disabled=!0,d.textContent="Revealing\u2026";try{await z(`/api/v1/reporter/cases/${encodeURIComponent(s)}/messages/${encodeURIComponent(h)}/consume`,{method:"POST"})}catch(m){d.disabled=!1,d.textContent=w,x.toast("Couldn't reveal: "+x.errText(m,"the vault didn't respond")+". The message is still sealed.","error");return}let v=null;try{let m=g.aad?f.parseObjectAad(f.hexToBytes(g.aad)):null;if(m){let C=await f.decryptObject(t._dek,m.purpose,m.objectId,f.hexToBytes(g.ciphertext),f.hexToBytes(g.nonce),f.hexToBytes(g.tag),m.version);v=f.toUtf8(C)}}catch{v=null}g.consumed_at=new Date().toISOString(),g._plaintext=v;let p=d.closest("[data-burn]"),c=v===null?r`<div class="msg-bubble"><em>This message was consumed on the vault, but it could not be decrypted here — its envelope doesn't match your case key. The contents are unrecoverable.</em></div>`:r`<div class="msg-bubble">${ve(v)}</div>`;p.outerHTML=r`
          <div class="msg investigator">
            <div class="msg-meta"><span class="msg-name">Investigator</span><span>·</span><span>just now</span><span class="badge badge-danger"><span class="dot"></span> Consumed</span></div>
            ${c}
            <div class="file-info info-tight"><span class="mono">burn-on-read · revealed once</span></div>
          </div>`,x.toast(v===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")})()}));let i=d=>{if(!e.querySelector("#composer-input").value.trim()){x.toast("Write a message first.","error");return}let g=()=>l(d);if(d){let{overlay:_,close:w}=x.openDialog(E(r`
          <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${y("x")}</button></div>
          <div class="dialog-body">
            <p>This message becomes unreadable immediately after the receiving team opens it once. It cannot be retrieved afterwards.</p>
          </div>
          <div class="dialog-footer">
            <button class="btn btn-ghost" data-dlg-close>Cancel</button>
            <button class="btn btn-danger" data-confirm-burn>${y("flame")} Confirm burn-on-read</button>
          </div>`));_.querySelector("[data-confirm-burn]").addEventListener("click",()=>{w(),g()}),_.querySelectorAll("[data-dlg-close]").forEach(v=>v.addEventListener("click",()=>w()))}else g()},l=async d=>{let h=e.querySelector("#composer-input").value.trim();if(!h){x.toast("Write a message first.","error");return}let g=e.querySelector("#composer-send");x.setLoading(g,!0);try{if(!t._dek)throw new Error("this case isn't unlocked on this device");let _="msg-"+f.uuid(),w=await f.encryptObject(t._dek,"message",_,f.toBytes(h)),v=f.bytesToHex(w.ciphertext),p=f.bytesToHex(w.nonce),c=f.bytesToHex(w.tag),m=f.bytesToHex(f.objectAad("message",_)),C=new FormData;C.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:p,tag:c,aad:m,ciphertext:v,crypto_version:1})),C.append("burn_after_read",d?"true":"false");let A=await z("/api/v1/reporter/cases/"+encodeURIComponent(s)+"/messages",{method:"POST",body:C}),$=new Date().toISOString(),S={message_id:A.message_id,sender_type:"reporter",ciphertext:v,nonce:p,tag:c,aad:m,crypto_version:1,burn_after_read:d,consumed_at:null,created_at:$};S._parsed=f.parseObjectAad(f.hexToBytes(m)),S._plaintext=h,Array.isArray(t.messages)||(t.messages=[]),t.messages.push(S);let b=e.querySelector("#sealed-thread");if(b){let k=b.querySelector(".empty");k&&k.remove(),b.insertAdjacentHTML("beforeend",r`${fe(S)}`)}typeof a=="function"&&a(),e.querySelector("#composer-input").value="",d&&x.openDialog(E(r`
            <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${y("x")}</button></div>
            <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
            <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`)),x.toast(d?"Sent as burn-on-read.":"Message sent.","success")}catch(_){x.toast("Couldn't send: "+x.errText(_,"the vault didn't respond")+".","error")}finally{x.setLoading(g,!1)}};n||(e.querySelector("#composer-send").addEventListener("click",()=>i(!1)),e.querySelector("#composer-burn").addEventListener("click",()=>i(!0)),e.querySelector("#composer-input").addEventListener("keydown",d=>{d.key==="Enter"&&(d.ctrlKey||d.metaKey)&&(d.preventDefault(),i(!1))}))}function Ge(e,t,s){let a=t.evidence||[],o=!!t._dek;e.innerHTML=r`
      <div class="evidence-grid">
        <section class="card" aria-labelledby="evidence-list-title">
          <div class="card-header"><h2 id="evidence-list-title">Sealed evidence (${a.length})</h2></div>
          <div class="card-body">
            ${a.length?r`
              <div class="file-list">
                ${a.map((n,i)=>r`
                  <div class="file-row">
                    <span class="file-icon">${y("file")}</span>
                    <div class="file-meta">
                      <div class="file-name" id="ev-name-${i}">${pe(n.content_type)} · ${String(n.evidence_id||"").slice(0,8)}</div>
                      <div class="file-info">
                        ${n.available===!1?r`<span>This file is no longer stored on this server</span>`:r`<span>${M(n.original_size)} original</span>
                        <span>${M(n.encrypted_size)} sealed</span>
                        <span>${x.formatDate(n.created_at)}</span>`}
                      </div>
                    </div>
                    <div class="file-actions">
                      <button class="btn btn-ghost btn-sm" type="button" data-download="${n.evidence_id}" aria-describedby="ev-name-${i}" ${n.available===!1?E("disabled title='This file is no longer stored on this server'"):o?"":E("disabled title='Unlock the case with your case code to download'")}>
                        ${y("download")} Download
                      </button>
                    </div>
                  </div>`)}
              </div>`:r`
              <section class="empty">
                <div class="empty-icon">${y("file")}</div>
                <h2>No evidence yet</h2>
                <p>Files you upload are sealed under this case envelope.</p>
              </section>`}
            ${!o&&a.length?r`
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
      </div>`,e.querySelectorAll("[data-download]").forEach(n=>{n.addEventListener("click",()=>Ze(n,t,s))})}async function Ze(e,t,s){let a=e.dataset.download;if(t._dek){e.disabled=!0,e.classList.add("loading");try{let o=await z(`/api/v1/reporter/cases/${encodeURIComponent(s)}/evidence/${encodeURIComponent(a)}`),n=o.crypto_metadata;if(typeof n=="string")try{n=JSON.parse(n)}catch{n={}}n=n||{};let i=n.file_id||n.object_key||"";if(!i)throw new Error("Evidence object id missing from metadata");let l=await f.decryptFileAny(t._dek,i,f.hexToBytes(o.encrypted_data)),d=et(o.content_type);d===".bin"&&(d=tt(l));let h="veildrop-evidence-"+a.slice(0,8)+d;at(l,h,o.content_type||"application/octet-stream"),e.textContent="Downloaded",e.classList.remove("loading"),e.classList.add("btn-success"),x.toast("Evidence decrypted and downloaded")}catch(o){e.classList.remove("loading"),e.disabled=!1,e.textContent="Retry download",e.classList.add("btn-danger"),x.toast(x.errText(o,"Couldn't download this file. Try again."),"error")}}}function et(e){if(!e)return".bin";let t={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(t[e])return t[e];let s=e.split("/");return s.length===2&&s[0]==="image"?"."+s[1]:".bin"}function tt(e){let t=e||[];if(t.length>=5&&t[0]===37&&t[1]===80&&t[2]===68&&t[3]===70&&t[4]===45)return".pdf";if(t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255)return".jpg";if(t.length>=8&&t[0]===137&&t[1]===80&&t[2]===78&&t[3]===71&&t[4]===13&&t[5]===10&&t[6]===26&&t[7]===10)return".png";if(t.length>=6&&t[0]===71&&t[1]===73&&t[2]===70&&t[3]===56&&(t[4]===55||t[4]===57)&&t[5]===97)return".gif";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80)return".webp";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===87&&t[9]===65&&t[10]===86&&t[11]===69)return".wav";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===65&&t[9]===86&&t[10]===73&&t[11]===32)return".avi";if(t.length>=8&&t[4]===102&&t[5]===116&&t[6]===121&&t[7]===112)return".mp4";if(t.length>=10&&t[0]===73&&t[1]===68&&t[2]===51&&(t[3]===2||t[3]===3||t[3]===4))return".mp3";if(t.length>=4&&t[0]===102&&t[1]===76&&t[2]===97&&t[3]===67)return".flac";if(t.length>=27&&t[0]===79&&t[1]===103&&t[2]===103&&t[3]===83&&t[4]===0)return".ogg";if(t.length>=4&&t[0]===26&&t[1]===69&&t[2]===223&&t[3]===163)return".webm";if(t.length>=4&&t[0]===80&&t[1]===75&&(t[2]===3||t[2]===5||t[2]===7)&&(t[3]===4||t[3]===6||t[3]===8)){let o=new TextDecoder("utf-8",{fatal:!1}).decode(t.subarray(0,Math.min(t.length,65536)));return o.includes("word/")?".docx":o.includes("xl/")?".xlsx":o.includes("ppt/")?".pptx":".zip"}if(t.length>=4&&t[0]===82&&t[1]===97&&t[2]===114&&t[3]===33)return".rar";if(t.length>=6&&t[0]===55&&t[1]===122&&t[2]===188&&t[3]===175&&t[4]===39&&t[5]===28)return".7z";if(t.length>=2&&t[0]===31&&t[1]===139)return".gz";if(t.length>=14&&t[0]===66&&t[1]===77&&t[6]===0&&t[7]===0&&t[8]===0&&t[9]===0)return".bmp";if(t.length>=4&&(t[0]===73&&t[1]===73&&t[2]===42&&t[3]===0||t[0]===77&&t[1]===77&&t[2]===0&&t[3]===42))return".tif";let s=t.subarray(0,Math.min(t.length,4096)),a=s.length>0;for(let o=0;o<s.length;o++){let n=s[o];if(n===0||n<9||n>13&&n<32){a=!1;break}}if(a)try{return new TextDecoder("utf-8",{fatal:!0}).decode(s),".txt"}catch{}return".bin"}function at(e,t,s){let a=new Blob([e],{type:s}),o=URL.createObjectURL(a),n=document.createElement("a");n.href=o,n.download=t,document.body.appendChild(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(o),5e3)}function st(e,t){let s=[];s.push({at:t.created_at,title:"Report submitted",detail:"Case sealed under the recipient envelope."}),(t.messages||[]).forEach(a=>s.push({at:a.created_at,title:a.burn_after_read?"Burn-on-read message sent":"Message sent",detail:`${a.sender_type==="investigator"?"Investigator":"Reporter"} \xB7 crypto v${a.crypto_version}`})),(t.evidence||[]).forEach(a=>s.push({at:a.created_at,title:"Evidence sealed",detail:`${pe(a.content_type)} \xB7 ${M(a.original_size)}`})),t.expires_at&&s.push({at:t.expires_at,title:"Retention ends",detail:"The case is marked expired and stops being served. Encrypted data stays in storage; it is not deleted automatically."}),s.sort((a,o)=>new Date(a.at)-new Date(o.at)),e.innerHTML=r`
      <section class="card card-pad" aria-labelledby="timeline-title">
        <h2 class="mb-6 case-panel-title" id="timeline-title">Case timeline</h2>
        ${s.length?r`
          <div class="timeline">
            ${s.slice().reverse().map((a,o)=>r`
              <div class="timeline-item ${o===0?"current":""}">
                <div class="timeline-title">${a.title}</div>
                <div class="timeline-time">${a.detail}</div>
                <div class="timeline-time">${x.formatDateTime(a.at)}</div>
              </div>`)}
          </div>`:r`
          <section class="empty"><div class="empty-icon">${y("clock")}</div><h2>No events yet</h2></section>`}
      </section>`}function nt(e,t){if(!e||!q)return"unavailable";let s=window.VeilTrustAnchor||{},a=s.receiptEd25519PublicKeyHex||"",o=s.receiptMldsa65PublicKeyHex||"";if(!a)return"unavailable";try{let n=f.hexToBytes(e.signature||""),i=f.hexToBytes(a),l=o?f.hexToBytes(o):null,d=e.case_id||t||"",h=e.ciphertext_hash||"",g=e.crypto_version||1,_=e.timestamp||e.created_at||"";return!n.length||!h||!_?"failed":n.length===q.RECEIPT_HYBRID_SIG_SIZE?l?q.verifyHybridReceipt(d,h,g,_,n,i,l)?"verified":"failed":"unavailable":q.verifyEd25519Receipt(d,h,g,_,n,i)?"verified":"failed"}catch{return"failed"}}function it(e,t){let s=t.envelope,a=t.receipt,o=t.expires_at?ze(t.expires_at):null,n=nt(a,t.case_id),i=n==="verified"?r`<span class="sec-badge verified">${y("check")} Verified</span>`:n==="failed"?r`<span class="badge badge-danger">${y("alert")} Signature check failed</span>`:r`<span class="badge badge-outline">Unverified</span>`;e.innerHTML=r`
      <div class="grid g2">
        <section class="card" aria-labelledby="env-status-title">
          <div class="card-header">
            <h2 id="env-status-title">Envelope status</h2>
            ${s?r`<span class="sec-badge verified">${y("shield")} Active</span>`:""}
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
              <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${x.formatDateTime(t.created_at)}</span></div>
              <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${t.expires_at?x.formatDateTime(t.expires_at):"\u2014"}</span></div>
              <div class="kv-row"><span class="kv-label">Days remaining</span><span class="kv-value">${o===null?"\u2014":o+(o===1?" day":" days")}</span></div>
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
                <div class="kv-row"><span class="kv-label">Ciphertext hash</span><span class="kv-value mono" data-copy="${a.ciphertext_hash}" title="Copy">${String(a.ciphertext_hash||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy ciphertext hash">${y("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signature</span><span class="kv-value mono" data-copy="${a.signature}" title="Copy">${String(a.signature||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy signature">${y("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Verification key</span><span class="kv-value mono" data-copy="${a.verification_key}" title="Copy">${String(a.verification_key||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy verification key">${y("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signed</span><span class="kv-value">${x.formatDateTime(a.created_at)}</span></div>
              </div>
              ${n==="verified"?r`<p class="field-hint mt-4">Hybrid (Ed25519 + ML-DSA-65) signature checked on this device against the pinned receipt keys. The vault holds exactly this ciphertext.</p>`:n==="failed"?r`<p class="field-hint mt-4"><strong>This receipt's signature did not verify.</strong> The vault may have altered the record, or the receipt keys changed since it was signed. Treat this case as untrusted.</p>`:r`<p class="field-hint mt-4">This receipt could not be checked on this device (no pinned receipt key). Do not treat it as proof.</p>`}`:r`
              <p class="field-hint">This preview case has no signed receipt on the vault. Live cases include one you can verify anytime.</p>`}
          </div>
        </section>
      </div>`,x.copyAttr(e)}return{renderSubmit:Ue,renderCaseCreated:ue,renderAccess:Ke,renderReporterCase:Xe}})();
