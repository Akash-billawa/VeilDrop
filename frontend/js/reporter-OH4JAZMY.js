import{a as _e,b as Le}from"./chunk-P24AFRI3.js";var Te=_e(Le());window.VeilReporter=(()=>{let h=window.VeilUI,{html:l,raw:k}=window.VeilHTML,y=t=>k(h.icon(t)),b={stage:1,type:"",title:"",summary:"",details:"",files:[],retention:"org",burnOnRead:!1},_=null,W="";async function L(t,e={}){e=Object.assign({},e);let s=Object.assign({},e.headers||{}),a=/^\/api\/v1\/reporter\/cases\/([^/?#]+)/.exec(t);a&&E&&E.proof&&decodeURIComponent(a[1])===E.case_id&&(s["X-Reporter-Proof"]=E.proof),e.headers=s;let c=await fetch(W+t,e),n=null;try{n=await c.json()}catch{}if(!c.ok){let o=new Error(n&&n.detail||"HTTP "+c.status);throw o.status=c.status,o.detail=n&&n.detail,o}return n}let E=null;function j(t,e,s){E={case_id:t,recovery:e,proof:s||null}}function J(){return E}function U(t){try{sessionStorage.setItem("veildrop-case-id",t)}catch{}}function G(){E=null;try{sessionStorage.removeItem("veildrop-reporter"),sessionStorage.removeItem("veildrop-case-id")}catch{}}function Q(){try{return sessionStorage.getItem("veildrop-case-id")||null}catch{return null}}let u=window.VeilCrypto,T=window.VeilPQ,I=null;async function P(){if(I!==null)return I;try{let t=await L("/api/v1/config");I=t&&t.case_code_salt||""}catch{I=""}return I}async function N(t){let e=String(t||"").trim();if(!e)return null;let s=T?T.parseCode(e):null;try{return s?(await T.deriveCaseKeys(s,await P())).kek:await u.deriveKek(u.hexToBytes(e.toLowerCase()))}catch{return null}}async function Z(t){try{let e=await L("/api/v1/recipient-keys"),s=e&&Array.isArray(e.keys)?e.keys:[];if(!s.length||!T)return[];let a=e.root_public_key?u.hexToBytes(e.root_public_key):null;if(!a)return[];let c=[];for(let n of s)try{let o=u.hexToBytes(n.mlkem_public_key),i=u.hexToBytes(n.mldsa_public_key),r=u.hexToBytes(n.x25519_public_key),f=u.hexToBytes(n.root_signature);if(!T.verifyRecipientKey(a,f,n.investigator_id,o,i,r))continue;let v=T.hybridEncapsulate(o,r),p=await u.wrapDek(v.sharedSecret,t),d=new Uint8Array(v.xCipherText.length+v.kemCipherText.length+p.length);d.set(v.xCipherText,0),d.set(v.kemCipherText,v.xCipherText.length),d.set(p,v.xCipherText.length+v.kemCipherText.length),c.push({investigator_id:n.investigator_id,algorithm:"hybrid-mlkem768-x25519-aes256gcm-v1",wrapped_dek:u.bytesToHex(d)})}catch{}return c}catch{return[]}}async function F(t,e){if(!t||!t.envelope||!e)return{ok:!1,report:null,messages:[]};try{let s=await u.deriveReporterProof(e),a=await u.unwrapDek(e,u.hexToBytes(t.envelope.wrapped_dek)),c=[],n=null;for(let o of t.messages||[]){let i=o.aad?u.parseObjectAad(u.hexToBytes(o.aad)):null,r=null,f=o.burn_after_read&&o.sender_type==="investigator"&&!o.consumed_at;if(i&&!f)try{let v=await u.decryptObject(a,i.purpose,i.objectId,u.hexToBytes(o.ciphertext),u.hexToBytes(o.nonce),u.hexToBytes(o.tag),i.version);if(r=u.toUtf8(v),i.purpose==="report")try{n=JSON.parse(r)}catch{n={title:"",summary:r}}}catch{r=null}c.push({...o,_plaintext:r,_parsed:i})}return{ok:!0,dek:a,messages:c,report:n,proof:s}}catch{return{ok:!1,report:null,messages:[]}}}async function ee(t,e){let s=await N(e);return s?F(t,s):{ok:!1,report:null,messages:[]}}function te(t,e){let s=new Date(e).getTime()-new Date(t).getTime();if(!Number.isFinite(s))return h.formatDate(e);let a=Math.round(s/864e5);return`${a} day${a===1?"":"s"} \xB7 ${h.formatDate(e)}`}function ae(t){return Math.max(0,Math.ceil((new Date(t).getTime()-Date.now())/864e5))}function M(t){return t>=1024*1024?(t/(1024*1024)).toFixed(1)+" MB":t>=1024?Math.round(t/1024)+" KB":t+" B"}function se(t){return{open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"}[t]||t}function ne(t){return t==="open"||t==="under_review"?"badge-success":t==="closed"||t==="expired"?"badge-outline":"badge-info"}function Y(t){return!t||t==="application/octet-stream"?"File":t.includes("pdf")?"PDF":t.includes("spreadsheet")||t.includes("excel")||t.includes("csv")?"Spreadsheet":t.includes("image")?"Image":t.includes("zip")||t.includes("archive")?"Archive":t.includes("json")||t.includes("text")?"Text":t.split("/").pop().toUpperCase()}function D(t,e={}){return l`
      <div class="site reporter-site">
        <header class="site-nav flow-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <span class="flow-nav-note">${y("lock")} Sealed in your browser</span>
            <nav class="nav-actions" aria-label="Primary">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${k(h.themeIcon(window.VeilTheme?window.VeilTheme.current():"light"))}</button>
              <a class="btn btn-ghost" href="${e.actionHref||"#/"}">${e.actionLabel||"Back to home"}</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">${t}</main>
      </div>`}function H(t,e,s,a){return l`
      <div class="flow-head">
        ${a?l`<span class="flow-head-icon">${y(a)}</span>`:""}
        <span class="kicker">${t}</span>
        <h1>${e}</h1>
        <p>${s}</p>
      </div>`}function ie(t){_=t,b.stage=1,t.innerHTML=k(D(l`
      <section class="flow-section">
        <div class="container flow-narrow">
          ${H("Confidential report","Submit a confidential report","Encrypted in your browser before upload. You can leave at any time without a trace.")}
          <ol class="wizard-steps" aria-label="Report progress">
            <li class="wstep active" data-step="1" aria-current="step"><span class="ws-dot">1</span><span>Details</span></li>
            <li class="wstep" data-step="2"><span class="ws-dot">2</span><span>Evidence</span></li>
            <li class="wstep" data-step="3"><span class="ws-dot">3</span><span>Retention</span></li>
            <li class="wstep" data-step="4"><span class="ws-dot">4</span><span>Review</span></li>
            <li class="wstep" data-step="5"><span class="ws-dot">5</span><span>Seal</span></li>
          </ol>
          <div id="wizard-body"></div>
        </div>
      </section>`,{actionHref:"#/",actionLabel:"Cancel"})),C(t)}function C(t){let e=t.querySelector("#wizard-body");t.querySelectorAll(".wstep").forEach(a=>{let c=Number(a.dataset.step),n=c<b.stage,o=c===b.stage;a.classList.toggle("active",o),a.classList.toggle("done",n),o?a.setAttribute("aria-current","step"):a.removeAttribute("aria-current")});let s=b.stage;s===1?re(e):s===2?oe(e):s===3?ce(e):s===4?pe(e):s===5&&ve(e,t)}function O(t,{back:e=!0,nextLabel:s="Continue",nextDisabled:a=!1,nextAction:c,backAction:n}={}){let o=document.createElement("div");o.className="wizard-nav",o.innerHTML=l`
      ${e?l`<button class="btn btn-ghost" data-wz="back">Back</button>`:l`<span></span>`}
      <button class="btn btn-primary" data-wz="next" ${a?k("disabled"):""}>${s}</button>`,o.querySelector("[data-wz='back']")?.addEventListener("click",()=>{b.stage--,C(_)}),o.querySelector("[data-wz='next']")?.addEventListener("click",i=>{i.currentTarget.disabled||c&&c()}),t.appendChild(o)}function re(t){let e=[{id:"Ethics & conduct",desc:"Harassment, discrimination, conflicts of interest",icon:"users"},{id:"Fraud & finance",desc:"Misuse of funds, kickbacks, misstatement",icon:"file"},{id:"Security & safety",desc:"Breaches, insider threats, unsafe practices",icon:"shield"},{id:"Privacy concern",desc:"Handling of personal or confidential data",icon:"lock"},{id:"Organizational misconduct",desc:"Abuse of process or authority",icon:"alert"},{id:"Other",desc:"Something else you need to share",icon:"edit"}],s=b.type||e[0].id;t.innerHTML=l`
      <div class="wizard-body">
        <div class="alert alert-info">
          <span class="icon">${y("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Protected on this device first</span>
            <span>Nothing you type or attach leaves this browser until you choose to seal and submit.</span>
          </div>
        </div>
        <div class="field cat-field">
          <span class="field-label" id="cat-label">What are you reporting?</span>
          <div class="cat-grid" role="radiogroup" aria-labelledby="cat-label" aria-describedby="cat-error">
            ${e.map(r=>l`
              <button type="button" class="cat-card ${b.type===r.id?"selected":""}" data-cat="${r.id}" role="radio" aria-checked="${b.type===r.id?"true":"false"}" tabindex="${r.id===s?0:-1}">
                <span class="cat-icon">${y(r.icon)}</span>
                <strong>${r.id}</strong>
                <span>${r.desc}</span>
              </button>`)}
          </div>
          <p class="field-error" id="cat-error">Choose a category to continue.</p>
        </div>
        <div class="field">
          <label for="f-title">Title <span class="field-hint">— keep it factual</span></label>
          <input class="input" id="f-title" type="text" maxlength="120" value="${b.title}" placeholder="e.g. Undisclosed vendor payments in procurement" autocomplete="off" aria-describedby="f-title-error" />
          <p class="field-error" id="f-title-error">Please give the report a short title.</p>
        </div>
        <div class="field">
          <label for="f-summary">Summary <span class="field-hint">— one or two lines for the receiving team</span></label>
          <textarea class="textarea" id="f-summary" rows="3" maxlength="400" placeholder="A short overview for the receiving team.">${b.summary}</textarea>
          <div class="char-count" data-count="f-summary">${b.summary.length}/400</div>
        </div>
        <div class="field">
          <label for="f-details">What happened? <span class="field-hint">— optional, add as much as you're comfortable sharing</span></label>
          <textarea class="textarea" id="f-details" rows="6" placeholder="Who, what, when, where — and anything you think matters. Avoid identifying yourself.">${b.details}</textarea>
          <div class="char-count" data-count="f-details">${b.details.length} characters</div>
        </div>
      </div>`;let a=[...t.querySelectorAll(".cat-card")],c=t.querySelector(".cat-field"),n=t.querySelector(".cat-grid"),o=(r,f=!1)=>{a.forEach(v=>{let p=v===r;v.classList.toggle("selected",p),v.setAttribute("aria-checked",String(p)),v.tabIndex=p?0:-1}),c.classList.remove("invalid"),n.setAttribute("aria-invalid","false"),f&&r.focus()};a.forEach((r,f)=>{r.addEventListener("click",()=>o(r)),r.addEventListener("keydown",v=>{let p=f;if(v.key==="ArrowRight"||v.key==="ArrowDown")p=(f+1)%a.length;else if(v.key==="ArrowLeft"||v.key==="ArrowUp")p=(f-1+a.length)%a.length;else if(v.key==="Home")p=0;else if(v.key==="End")p=a.length-1;else if(v.key===" "||v.key==="Enter"){v.preventDefault(),o(r,!0);return}else return;v.preventDefault(),o(a[p],!0)})});let i=()=>{b.type=t.querySelector(".cat-card.selected")?.dataset.cat||"",b.title=t.querySelector("#f-title").value.trim(),b.summary=t.querySelector("#f-summary").value.trim(),b.details=t.querySelector("#f-details").value.trim();let r=t.querySelector("#f-title"),f=r.closest(".field");if(!b.type){c.classList.add("invalid"),n.setAttribute("aria-invalid","true"),h.toast("Choose a category to continue.","error"),(t.querySelector(".cat-card.selected")||a[0]).focus();return}if(!b.title){f.classList.add("invalid"),r.setAttribute("aria-invalid","true"),r.focus();return}b.stage=2,C(_)};t.querySelector("#f-details").addEventListener("input",r=>{t.querySelector('[data-count="f-details"]').textContent=r.target.value.length+" characters"}),t.querySelector("#f-summary").addEventListener("input",r=>{let f=t.querySelector('[data-count="f-summary"]');f.textContent=r.target.value.length+"/400",f.classList.toggle("near",r.target.value.length>350)}),t.querySelector("#f-title").addEventListener("input",r=>{r.target.value.trim()&&(r.target.closest(".field").classList.remove("invalid"),r.target.setAttribute("aria-invalid","false"))}),O(t,{back:!1,nextLabel:"Continue",nextAction:i})}function oe(t){t.innerHTML=l`
      <div class="wizard-body">
        <div class="dropzone" id="dropzone" tabindex="0" role="button">
          <span class="dropzone-icon">${y("file")}</span>
          <span class="dropzone-title">Drop files here or click to browse</span>
          <span class="dropzone-hint">PDF, spreadsheets, images, archives. Files are encrypted locally before upload.</span>
        </div>
        <div class="file-list" id="file-list"></div>
        <div class="field">
          <label class="check">
            <input type="checkbox" id="f-ev-confirm" aria-describedby="f-ev-confirm-error" />
            <span class="check-text">I confirm these files don't contain my personal identity details<span class="hint">Images are re-encoded on this device to strip metadata. File sizes are padded to buckets before upload.</span></span>
          </label>
          <p class="field-error" id="f-ev-confirm-error">Confirm this before you continue.</p>
        </div>
      </div>`;let e=t.querySelector("#file-list"),s=t.querySelector("#f-ev-confirm"),a=()=>{e.innerHTML=l`${b.files.map((i,r)=>l`
        <div class="file-row">
          <span class="file-icon">${y("file")}</span>
          <div class="file-meta">
            <div class="file-name">${i.name}</div>
            <div class="file-info"><span>${M(i.raw?i.raw.size:0)}</span>·<span>Fingerprinted on this device</span>·<span>Encrypted when you seal</span>·<span>${i.fp===null?"hashing\u2026":i.fp?"sha256:"+i.fp:"hash unavailable"}</span></div>
          </div>
          <button class="btn-icon sm" data-remove="${r}" aria-label="Remove ${i.name}">${y("trash")}</button>
        </div>`)}`,e.querySelectorAll("[data-remove]").forEach(i=>i.addEventListener("click",()=>{b.files.splice(Number(i.dataset.remove),1),a()}))};a();let c=t.querySelector("#dropzone"),n=async i=>{try{let r=await i.raw.arrayBuffer(),f=await crypto.subtle.digest("SHA-256",r);i.fp=u.bytesToHex(new Uint8Array(f)).slice(0,16)}catch{i.fp=""}},o=async i=>{let r=[];for(let f of i){let v=f;if(f.type&&f.type.startsWith("image/")&&typeof createImageBitmap=="function")try{let p=await createImageBitmap(f),d=document.createElement("canvas");d.width=p.width,d.height=p.height,d.getContext("2d").drawImage(p,0,0);let g=await new Promise(m=>d.toBlob(m,"image/png"));p.close&&p.close(),g&&(v=new File([g],f.name.replace(/\.[^.]+$/,"")+".png",{type:"image/png"}))}catch{v=f}r.push({name:v.name,raw:v,fp:null})}r.length&&(b.files.push(...r),a(),await Promise.all(r.map(n)),a())};c.addEventListener("click",()=>{let i=document.createElement("input");i.type="file",i.multiple=!0,i.addEventListener("change",()=>o(i.files)),i.click()}),c.addEventListener("keydown",i=>{(i.key==="Enter"||i.key===" ")&&(i.preventDefault(),c.click())}),["dragover","dragenter"].forEach(i=>c.addEventListener(i,r=>{r.preventDefault(),c.classList.add("dragover")})),["dragleave","drop"].forEach(i=>c.addEventListener(i,r=>{r.preventDefault(),c.classList.remove("dragover")})),c.addEventListener("drop",i=>{i.dataTransfer&&o(i.dataTransfer.files)}),s.addEventListener("change",()=>{s.checked&&(s.closest(".field").classList.remove("invalid"),s.setAttribute("aria-invalid","false"))}),O(t,{back:!0,nextLabel:"Continue",nextAction:()=>{if(!s.checked){s.closest(".field").classList.add("invalid"),s.setAttribute("aria-invalid","true"),s.focus();return}b.stage=3,C(_)}})}function ce(t){let e=[{v:"24h",title:"24 hours",desc:"Quick triage only."},{v:"7d",title:"7 days",desc:"Short investigations."},{v:"30d",title:"30 days",desc:"Typical investigations."},{v:"org",title:"Organization policy",desc:"90 days, standard default."}];t.innerHTML=l`
      <div class="wizard-body">
        <p class="wizard-sub">Choose how long your report and evidence remain available. Retention is fixed once you seal the report.</p>
        <div class="retention-options" role="radiogroup" aria-label="Retention policy">
          ${e.map(s=>l`
            <label class="retention-card ${b.retention===s.v?"selected":""}" data-ret="${s.v}">
              <input type="radio" name="retention" value="${s.v}" ${b.retention===s.v?k("checked"):""} />
              <strong>${s.title}</strong>
              <span class="retention-desc">${s.desc}</span>
              <span class="retention-pick">${y("check")} Selected</span>
            </label>`)}
        </div>
        <div class="field">
          <label class="check">
            <input type="checkbox" id="f-burn" ${b.burnOnRead?k("checked"):""} />
            <span class="check-text">Mark my first message as burn-on-read<span class="hint">It becomes unreadable after the receiving team opens it once.</span></span>
          </label>
        </div>
      </div>`,t.querySelectorAll(".retention-card").forEach(s=>{s.querySelector("input").addEventListener("change",()=>{t.querySelectorAll(".retention-card").forEach(a=>{a.classList.toggle("selected",a===s)})})}),O(t,{back:!0,nextLabel:"Continue",nextAction:()=>{let s=t.querySelector('input[name="retention"]:checked');b.retention=s?s.value:"org",b.burnOnRead=t.querySelector("#f-burn").checked,b.stage=4,C(_)}})}function le(t){return{"24h":"24 hours","7d":"7 days","30d":"30 days",org:"Organization policy (90 days)"}[t]||t}function de(t){return{"24h":1,"7d":7,"30d":30,org:90}[t]||90}function pe(t){let e=b.files.length?b.files.map(a=>a.name).join(", "):"No files attached",s=a=>()=>{b.stage=a,C(_)};t.innerHTML=l`
      <div class="wizard-body">
        <div class="review-grid">
          <section class="card review-card" aria-labelledby="review-details-title">
            <div class="card-header">
              <h2 id="review-details-title">Report details</h2>
              <button type="button" class="btn btn-ghost btn-sm" data-edit="1">${y("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${b.type}</span></div>
                <div class="kv-row"><span class="kv-label">Title</span><span class="kv-value">${b.title}</span></div>
                <div class="kv-row"><span class="kv-label">Summary</span><span class="kv-value">${b.summary||"\u2014"}</span></div>
              </div>
              ${b.details?l`<p>${b.details}</p>`:""}
            </div>
          </section>
          <section class="card review-card" aria-labelledby="review-handling-title">
            <div class="card-header">
              <h2 id="review-handling-title">Evidence &amp; handling</h2>
              <button type="button" class="btn btn-ghost btn-sm" data-edit="2">${y("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Files</span><span class="kv-value">${e}</span></div>
                <div class="kv-row"><span class="kv-label">Retention</span><span class="kv-value">${le(b.retention)}</span></div>
                <div class="kv-row"><span class="kv-label">First message</span><span class="kv-value">${b.burnOnRead?"Burn-on-read":"Standard"}</span></div>
              </div>
            </div>
          </section>
        </div>
        <div class="alert alert-info">
          <span class="icon">${y("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Ready to seal</span>
            <span>Submitting will encrypt your report and evidence in this browser before anything is sent. You'll receive a case ID and a 7-part case code to return.</span>
          </div>
        </div>
      </div>`,t.querySelectorAll("[data-edit]").forEach(a=>a.addEventListener("click",s(Number(a.dataset.edit)))),O(t,{back:!0,nextLabel:"Encrypt & submit",nextAction:()=>{b.stage=5,C(_)}})}function ve(t,e){t.innerHTML=l`
      <div class="wizard-body protect">
        <div class="progress-list" role="status" aria-live="polite" aria-label="Securing your report">
          <div class="progress-item" data-p="1"><span class="progress-marker">1</span><span><span class="progress-label">Preparing report</span><div class="progress-sub">Collecting your details</div></span></div>
          <div class="progress-item" data-p="2"><span class="progress-marker">2</span><span><span class="progress-label">Protecting content</span><div class="progress-sub">Encrypting on this device</div></span></div>
          <div class="progress-item" data-p="3"><span class="progress-marker">3</span><span><span class="progress-label">Uploading sealed data</span><div class="progress-sub">Ciphertext only</div></span></div>
          <div class="progress-item" data-p="4"><span class="progress-marker">4</span><span><span class="progress-label">Creating your case</span><div class="progress-sub">Signing receipt</div></span></div>
        </div>
        <div id="protect-error"></div>
      </div>`;let s=n=>{for(let o=1;o<=4;o++){let i=t.querySelector(`[data-p="${o}"]`);i&&(i.classList.toggle("done",o<n),i.classList.toggle("active",o===n))}},a=()=>{t.querySelectorAll(".progress-item").forEach(n=>{n.classList.remove("active"),n.classList.add("done")})},c=n=>{t.querySelectorAll(".progress-item.active").forEach(i=>i.classList.remove("active"));let o=t.querySelector("#protect-error");o.innerHTML=l`
        <div class="alert alert-danger alert-spaced" role="alert">
          <span class="icon">${y("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">Your report was not submitted</span>
            <span>${n} Nothing was sent to the vault, and no case was created. Your report is still here — you can try again.</span>
          </div>
        </div>
        <div class="wizard-nav">
          <button class="btn btn-ghost" id="protect-back">Back to review</button>
          <button class="btn btn-primary" id="protect-retry">Try again</button>
        </div>`,o.querySelector("#protect-back").addEventListener("click",()=>{b.stage=4,C(_)}),o.querySelector("#protect-retry").addEventListener("click",()=>{b.stage=5,C(_)})};(async()=>{try{s(1);let n=de(b.retention),o="msg-"+u.uuid(),i=JSON.stringify({category:b.type,title:b.title,summary:b.summary||"",details:b.details||""});s(2);let r=u.randomBytes(32),f=T.pickWords(7),v=T.wordsToCode(f),d=(await T.deriveCaseKeys(f,await P())).kek,g=await u.deriveReporterProof(d),m=await Z(r),w=await u.wrapDek(d,r),x=await u.encryptObject(r,"report",o,u.toBytes(i));s(3);let $=new FormData;$.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-casecode-argon2id-aes256gcm-v1",wrapped_key:u.bytesToHex(w),nonce:u.bytesToHex(x.nonce),tag:u.bytesToHex(x.tag),aad:u.bytesToHex(u.objectAad("report",o)),ciphertext:u.bytesToHex(x.ciphertext),crypto_version:1})),$.append("ttl_days",String(n)),$.append("burn_after_read",b.burnOnRead?"true":"false"),b.type&&$.append("category",b.type),$.append("reporter_proof",g),m.length&&$.append("recipient_envelopes",JSON.stringify(m));let S=await L("/api/v1/reporter/cases",{method:"POST",body:$});E={case_id:S.case_id,recovery:v,proof:g},s(4);let q=[];for(let A of b.files)if(A.raw)try{let R="file-"+u.uuid(),z=new Uint8Array(await A.raw.arrayBuffer()),Se=await u.encryptFileV3(r,R,z),B=new FormData;B.append("encrypted_data",u.bytesToHex(Se)),B.append("crypto_metadata",JSON.stringify({algorithm:"AES-256-GCM",version:3,file_id:R,size_bucket:u.bucketSize(z.length)})),B.append("original_size",String(u.bucketSize(z.length))),B.append("content_type","application/octet-stream"),await L(`/api/v1/reporter/cases/${encodeURIComponent(S.case_id)}/evidence`,{method:"POST",body:B})}catch{q.push(A.name)}a(),j(S.case_id,v,g),U(S.case_id),V(e,S,{recovery:v,failedFiles:q})}catch(n){c(h.errText(n,"The vault could not be reached."))}})()}function V(t,e,s){if(!e||!e.case_id||!s||!s.recovery){t.innerHTML=k(D(l`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${H("Case credentials","No sealed report to show","Credentials are shown once, immediately after a report is sealed. Start a new report to submit one.","alert")}
            <div class="flow-actions-center">
              <a class="btn btn-primary" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`,{actionHref:"#/",actionLabel:"Back to home"}));return}let a=(s.failedFiles||[]).filter(Boolean),c="\u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022",n=!1;t.innerHTML=k(D(l`
      <section class="flow-section">
        <div class="container flow-narrow">
          <div class="success-stack">
            ${a.length?l`
              <div class="alert alert-warning" role="alert">
                <span class="icon">${y("alert")}</span>
                <div class="alert-body">
                  <span class="alert-title">${a.length} attachment${a.length===1?"":"s"} did not upload</span>
                  <span>Your report itself is sealed on the vault. These files were not attached: ${a.join(", ")}. Submit a new report if you need to send them.</span>
                </div>
              </div>`:""}
            ${H("Report sealed","Your report is sealed.","Sealed on the vault and your receipt was signed. Your credentials are held only for this browser tab \u2014 close it and the only way back is the case code below. Write it down now.","shield")}

            <div class="credential-card">
              <div class="credential-head">
                <span class="badge badge-warning"><span class="dot"></span> Shown once · Save now</span>
                <span class="field-hint">Keep this screen private</span>
              </div>
              <div class="credential-row">
                <div>
                  <div class="credential-label">Case ID</div>
                  <div class="credential-value">${e.case_id}</div>
                </div>
                <button class="btn-icon" data-copy="${e.case_id}" aria-label="Copy case ID">${y("copy")}</button>
              </div>
              <div class="code-field case-code-box">
                <span class="code-field-label">Case code (7 parts)</span>
                <div class="code-field-value secret-value" id="recovery-value">${c}</div>
                <div class="code-field-actions">
                  <button class="btn btn-secondary btn-sm" id="reveal-recovery" aria-label="Reveal case code">${y("eye")} Reveal case code</button>
                  <button class="btn btn-secondary btn-sm" data-copy="${s.recovery}" aria-label="Copy case code">${y("copy")} Copy case code</button>
                </div>
              </div>
              <p class="credential-warn">${y("alert")} If you lose this case code, the case is unreachable. No one can reset or recover it for you.</p>
            </div>

            <div class="rec-card">
              <div class="rec-actions">
                <button class="btn btn-secondary" id="save-creds">${y("download")} Download a text copy</button>
                <button class="btn btn-ghost" id="print-creds">${y("print")} Print</button>
              </div>
              <div class="rec-confirm">
                <label class="check">
                  <input type="checkbox" id="creds-confirm" />
                  <span class="check-text">I have saved this case code and my case ID<span class="hint">You need both to return. VeilDrop cannot recover them for you.</span></span>
                </label>
              </div>
            </div>

            <div class="success-actions">
              <a class="btn btn-primary btn-lg" id="continue-case" href="#/case" aria-disabled="true">Continue to my case</a>
            </div>
            <div class="alert alert-info">
              <span class="icon">${y("shield")}</span>
              <div class="alert-body">
                <span class="alert-title">Need to verify your receipt?</span>
                <span>You can verify the signed receipt and envelope fingerprint from your case workspace.</span>
              </div>
            </div>
          </div>
        </div>
      </section>`,{actionHref:"#/",actionLabel:"Back to home"})),h.copyAttr(t);let o=`VeilDrop \u2014 report credentials

Case ID: ${e.case_id}
Case code (7 parts): ${s.recovery}

Store this somewhere safe. It is the only way to return to your report.`,i=()=>{let d=new Blob([o],{type:"text/plain"}),g=document.createElement("a");g.href=URL.createObjectURL(d),g.download="veildrop-credentials.txt",g.click(),h.toast("Credentials downloaded.","success")},r=t.querySelector("#reveal-recovery");r.addEventListener("click",()=>{n=!n,t.querySelector("#recovery-value").textContent=n?s.recovery:c,t.querySelector("#recovery-value").classList.toggle("revealed",n),r.setAttribute("aria-label",n?"Hide case code":"Reveal case code"),r.innerHTML=l`${y(n?"eyeOff":"eye")}${n?" Hide case code":" Reveal case code"}`,n&&h.toast("Make sure no one is watching your screen.","warning")}),t.querySelector("#save-creds").addEventListener("click",i),t.querySelector("#print-creds").addEventListener("click",()=>window.print());let f=t.querySelector("#creds-confirm"),v=t.querySelector("#continue-case"),p=d=>{v.setAttribute("aria-disabled",String(!d)),v.setAttribute("tabindex",d?"0":"-1")};f.addEventListener("change",()=>p(f.checked)),v.addEventListener("click",d=>{f.checked||(d.preventDefault(),h.toast("Confirm you've saved your credentials first.","warning"))})}function ue(t,e){let s=e&&e.id||"";t.innerHTML=k(D(l`
      <section class="flow-section">
        <div class="container flow-narrow access-flow">
          ${H("Case access","Access your case","Enter the case ID and case code from your sealed receipt. They decrypt the case on your device.")}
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
      </section>`,{actionHref:"#/",actionLabel:"Back to home"})),h.secretToggles(t);let a=t.querySelector("#access-form");a.addEventListener("submit",c=>{c.preventDefault();let n=a.querySelector("#a-caseid").value.trim().toUpperCase(),o=a.querySelector("#a-secret").value.trim(),i=!0,r=null;if(a.querySelectorAll(".field.invalid").forEach(m=>m.classList.remove("invalid")),a.querySelectorAll("#a-caseid, #a-secret").forEach(m=>m.setAttribute("aria-invalid","false")),n||(a.querySelector("#a-caseid").closest(".field").classList.add("invalid"),a.querySelector("#a-caseid").setAttribute("aria-invalid","true"),r=a.querySelector("#a-caseid"),i=!1),o||(a.querySelector("#a-secret").closest(".field").classList.add("invalid"),a.querySelector("#a-secret").setAttribute("aria-invalid","true"),r=r||a.querySelector("#a-secret"),i=!1),!i){r&&r.focus();return}let f=a.querySelector('button[type="submit"]'),v=t.querySelector("#access-error"),p=t.querySelector("#access-error-text");v&&v.classList.add("hidden"),h.setLoading(f,!0),f.textContent="Unlocking\u2026";let d=m=>{h.setLoading(f,!1),f.textContent="Unlock my case",a.querySelectorAll(".field.invalid").forEach(w=>w.classList.remove("invalid")),a.querySelector("#a-caseid").closest(".field").classList.add("invalid"),a.querySelector("#a-secret").closest(".field").classList.add("invalid"),a.querySelector("#a-caseid").setAttribute("aria-invalid","true"),a.querySelector("#a-secret").setAttribute("aria-invalid","true"),v&&p&&(p.textContent=m,v.classList.remove("hidden")),h.toast(m,"error")},g=async()=>{try{let m=await N(o);if(!m)return{ok:!1,reason:"wrong-secret"};let w=await u.deriveReporterProof(m),x;try{x=await L("/api/v1/reporter/cases/"+encodeURIComponent(n),{headers:{"X-Reporter-Proof":w}})}catch(S){if(S.status===403)return{ok:!1,reason:"wrong-secret"};throw S}if(!x.envelope||!x.envelope.wrapped_dek)return{ok:!1,reason:"no-envelope"};let $=await F(x,m);return!$.ok||!$.dek?{ok:!1,reason:"wrong-secret"}:(U(n),j(n,o,w),window.location.hash="#/case",{ok:!0})}catch(m){return m.status===410?{ok:!1,reason:"expired"}:m.status===404?{ok:!1,reason:"not-found"}:{ok:!1,reason:"unreachable"}}};(async()=>{let m=await g();m.ok||(m.reason==="expired"?d("This case has expired."):m.reason==="wrong-secret"?d("That case code doesn't unlock this case."):m.reason==="no-envelope"?d("This case has no reporter envelope."):m.reason==="not-found"?d("No case matches that ID on the vault."):m.reason==="unreachable"?d("The vault is unreachable, so your credentials could not be checked. Try again in a moment."):d("We couldn't unlock that case."))})()}),t.querySelectorAll("#a-caseid, #a-secret").forEach(c=>{c.addEventListener("input",()=>{c.closest(".field").classList.remove("invalid"),c.setAttribute("aria-invalid","false")})})}function fe(t,e){let s=J(),a=Q(),c=["Conversation","Evidence","Timeline","Details"];if(!a||!s||!s.recovery){try{a&&sessionStorage.removeItem("veildrop-case-id")}catch{}t.innerHTML=k(D(l`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${H("Case workspace","Case locked","Your case code is held only in the page where you unlocked the case. Reloading or opening a new tab clears it. Enter your case ID and case code to open your case again.","lock")}
            <div class="flow-actions-center">
              <a class="btn btn-primary btn-lg" href="#/access">Access my case</a>
              <a class="btn btn-secondary btn-lg" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`,{actionHref:"#/",actionLabel:"Back to home"}));return}t.innerHTML=k(D(l`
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
          ${c.map((p,d)=>l`<button class="tab" role="tab" id="tab-${d}" aria-selected="${d===0?"true":"false"}" aria-controls="case-tab" tabindex="${d===0?0:-1}" data-tab="${d}">${p}</button>`)}
        </div>
        <div class="tab-panel" id="case-tab" role="tabpanel" aria-labelledby="tab-0"></div>
      </div>`,{actionHref:"#/access",actionLabel:"Switch case"}));let n=t.querySelector("#case-tab"),o=null,i=()=>{let p=o;t.querySelector("#case-id").textContent=p.case_id;let d=t.querySelector("#case-status");d.className="badge "+ne(p.status),d.innerHTML=l`<span class="dot"></span> ${se(p.status)}`,t.querySelector("#case-title").textContent=o._report&&o._report.title?o._report.title:"Confidential report",t.querySelector("#case-sub").textContent=o._report&&o._report.summary?o._report.summary:"Report contents are sealed under your case envelope. The vault stores only ciphertext \u2014 it becomes readable here once your case code unwraps it.",t.querySelector("#case-created").textContent=h.formatDate(p.created_at),t.querySelector("#case-retention").textContent=p.expires_at?te(p.created_at,p.expires_at):"\u2014";let g=t.querySelector("#case-demo-banner");o._decrypted?p.envelope?g.innerHTML="":g.innerHTML=l`
          <div class="alert alert-info">
            <span class="icon">${y("lock")}</span>
            <div class="alert-body">
              <span class="alert-title">Sealed case · live vault</span>
              <span>This case is stored as ciphertext. Message contents are only readable with your case code on your device.</span>
            </div>
          </div>`:g.innerHTML=l`
          <div class="alert alert-warning" role="alert">
            <span class="icon">${y("alert")}</span>
            <div class="alert-body">
              <span class="alert-title">This case could not be decrypted</span>
              <span>Your case code didn't unwrap this case's key, so message and report contents stay sealed. Re-enter your credentials to try again.</span>
            </div>
          </div>`},r=p=>{p===0?be(n,o,a):p===1?he(n,o,a):p===2?xe(n,o):$e(n,o)},f=async()=>{n.innerHTML=l`<div class="card card-pad">${k(h.skeleton(5))}</div>`;try{o=await L("/api/v1/reporter/cases/"+encodeURIComponent(a))}catch(g){if(!t.isConnected)return;if(g.status===404||g.status===410){n.innerHTML=l`
            <section class="empty" role="alert">
              <div class="empty-icon">${y("alert")}</div>
              <h2>${g.status===410?"This case has expired":"Case not found"}</h2>
              <p>${g.status===410?"Retention has ended. This case has expired and can no longer be opened.":"No case matches that ID on the vault."}</p>
              <a class="btn btn-primary" href="#/access">Try another case</a>
            </section>`;return}n.innerHTML=l`
          <section class="empty" role="alert">
            <div class="empty-icon">${y("alert")}</div>
            <h2>Couldn't load your case</h2>
            <p>${h.errText(g,"The vault didn't respond.")} Nothing about your case has changed — this is a problem reaching the vault, not with your report.</p>
            <button class="btn btn-primary" id="case-retry">Try again</button>
          </section>`,n.querySelector("#case-retry").addEventListener("click",f);return}if(!t.isConnected||!t.querySelector("#case-id"))return;let p=s&&s.recovery||"",d=await ee(o,p);s&&d.proof&&(s.proof=d.proof),o._dek=d.ok?d.dek:null,o._decrypted=d.ok,o._report=d.report,d.ok&&(o.messages=d.messages),i(),r(0)},v=(p,d=!1)=>{if(!o)return;let g=Number(p.dataset.tab);t.querySelectorAll(".tab").forEach((m,w)=>{m.setAttribute("aria-selected",String(w===g)),m.setAttribute("tabindex",w===g?"0":"-1")}),n.setAttribute("aria-labelledby","tab-"+g),r(g),d&&p.focus()};t.querySelectorAll(".tab").forEach(p=>p.addEventListener("click",()=>v(p))),t.querySelectorAll(".tab").forEach(p=>p.addEventListener("keydown",d=>{let g=[...t.querySelectorAll(".tab")],m=g.indexOf(p);d.key==="ArrowRight"||d.key==="ArrowDown"?(d.preventDefault(),v(g[(m+1)%g.length],!0)):(d.key==="ArrowLeft"||d.key==="ArrowUp")&&(d.preventDefault(),v(g[(m-1+g.length)%g.length],!0))})),t.querySelector("#leave-case").addEventListener("click",p=>{p.preventDefault();let d=h.openDialog(k(l`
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
        </div>`));d.overlay.querySelector("#confirm-leave-case").addEventListener("click",()=>{G(),d.close(),h.toast("Case closed. Your credentials were cleared from this browser.","success"),window.location.hash="#/access"})}),f()}function ye(t){return t.burn_after_read?t.consumed_at?l`<span class="badge badge-danger"><span class="dot"></span> Consumed</span>`:l`<span class="badge badge-warning"><span class="dot"></span> Burn-on-read</span>`:""}function X(t){try{let e=JSON.parse(t);if(e&&typeof e=="object"&&(e.category||e.title)){let s=[];if(e.category&&s.push(l`<div class="report-field"><span class="report-label">Category</span><span>${e.category}</span></div>`),e.title&&s.push(l`<div class="report-field"><span class="report-label">Title</span><span>${e.title}</span></div>`),e.summary&&s.push(l`<div class="report-field"><span class="report-label">Summary</span><span>${e.summary}</span></div>`),e.details&&s.push(l`<div class="report-field"><span class="report-label">Details</span><span>${e.details}</span></div>`),s.length)return l`<div class="report-body">${s}</div>`}}catch{}return l`${t}`}function K(t){return t._plaintext&&!(t.burn_after_read&&t.sender_type==="investigator"&&!t.consumed_at)?l`
        <div class="msg ${t.sender_type==="investigator"?"investigator":"reporter"}">
          <div class="msg-meta">
            <span class="msg-name">${t.sender_type==="investigator"?"Investigator":"You (reporter)"}</span>
            <span>·</span>
            <span>${h.timeAgo(t.created_at)}</span>
            ${t.burn_after_read?l`<span class="badge badge-danger"><span class="dot"></span> Burn-on-read</span>`:""}
          </div>
          <div class="msg-bubble">${X(t._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally · AES-256-GCM v1</span></div>
        </div>`:t.burn_after_read&&t.sender_type==="investigator"&&!t.consumed_at?l`
        <div class="burn-card sealed-card" data-burn="${t.message_id}">
          <span class="file-icon icon-warning">${y("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${h.timeAgo(t.created_at)} · Sealed under your case envelope</div>
            <div class="file-info">A one-time message is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${t.message_id}">Reveal message</button>
        </div>`:t.burn_after_read&&t.consumed_at?l`
        <div class="sealed-card dim">
          <span class="file-icon">${y("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>Investigator</strong>
              <span class="badge badge-danger"><span class="dot"></span> Consumed</span>
            </div>
            <div class="file-info mt-1">${h.timeAgo(t.created_at)}</div>
            <div class="file-info">This one-time message was opened and is no longer readable.</div>
          </div>
        </div>`:l`
      <div class="sealed-card">
        <span class="file-icon">${y("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${t.sender_type==="investigator"?"Investigator":"You (reporter)"}</strong>
            <span class="badge badge-outline">v${t.crypto_version}</span>
            ${ye(t)}
          </div>
          <div class="file-info mt-1">${h.timeAgo(t.created_at)}</div>
          <div class="file-info mono">${t.sender_type==="investigator"?"Investigator":"Reporter"} ciphertext · ${t.ciphertext.length/2} bytes</div>
        </div>
      </div>`}function be(t,e,s){let a=e.messages||[],c=!e._dek;t.innerHTML=l`
      <div class="conversation-layout">
        <div class="alert alert-info">
          <span class="icon">${y("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">End-to-end encrypted conversation</span>
            <span>The vault stores only ciphertext. ${a.length?"Messages below show their sealed state on the server.":"Send a message below \u2014 it will be sealed before it reaches the vault."}</span>
          </div>
        </div>
        <div class="thread" id="sealed-thread">
          ${a.map(K)}
          ${a.length?"":l`
            <section class="empty">
              <div class="empty-icon">${y("file")}</div>
              <h2>No messages yet</h2>
              <p>Your report is the first message. Send a note below when you're ready.</p>
            </section>`}
        </div>
        <div class="composer">
          <textarea id="composer-input" placeholder="${c?"Unlock this case to write a message":"Write a message\u2026 (sealed on your device before sending)"}" aria-label="New message" ${c?k("disabled"):""}></textarea>
          <div class="composer-toolbar">
            <div class="composer-note">
              ${y("lock")} <span>${c?"Case locked \u2014 messages can only be sealed with your case code":"Sealed locally \xB7 Burn-on-read available"}</span>
            </div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="composer-burn" title="Send as burn-on-read" ${c?k("disabled"):""}>${y("flame")} Burn</button>
              <button class="btn btn-primary" id="composer-send" ${c?k("disabled"):""}>Send</button>
            </div>
          </div>
        </div>
      </div>`,t.querySelectorAll("[data-reveal]").forEach(i=>i.addEventListener("click",()=>{let r=i.dataset.reveal,f=a.find(p=>p.message_id===r);if(!f)return;(async()=>{if(!e._dek){h.toast("This case isn't unlocked on this device, so the message can't be decrypted.","error");return}let p=i.textContent;i.disabled=!0,i.textContent="Revealing\u2026";try{await L(`/api/v1/reporter/cases/${encodeURIComponent(s)}/messages/${encodeURIComponent(r)}/consume`,{method:"POST"})}catch(w){i.disabled=!1,i.textContent=p,h.toast("Couldn't reveal: "+h.errText(w,"the vault didn't respond")+". The message is still sealed.","error");return}let d=null;try{let w=f.aad?u.parseObjectAad(u.hexToBytes(f.aad)):null;if(w){let x=await u.decryptObject(e._dek,w.purpose,w.objectId,u.hexToBytes(f.ciphertext),u.hexToBytes(f.nonce),u.hexToBytes(f.tag),w.version);d=u.toUtf8(x)}}catch{d=null}f.consumed_at=new Date().toISOString(),f._plaintext=d;let g=i.closest("[data-burn]"),m=d===null?l`<div class="msg-bubble"><em>This message was consumed on the vault, but it could not be decrypted here — its envelope doesn't match your case key. The contents are unrecoverable.</em></div>`:l`<div class="msg-bubble">${X(d)}</div>`;g.outerHTML=l`
          <div class="msg investigator">
            <div class="msg-meta"><span class="msg-name">Investigator</span><span>·</span><span>just now</span><span class="badge badge-danger"><span class="dot"></span> Consumed</span></div>
            ${m}
            <div class="file-info info-tight"><span class="mono">burn-on-read · revealed once</span></div>
          </div>`,h.toast(d===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")})()}));let n=i=>{if(!t.querySelector("#composer-input").value.trim()){h.toast("Write a message first.","error");return}let f=()=>o(i);if(i){let{overlay:v,close:p}=h.openDialog(k(l`
          <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${y("x")}</button></div>
          <div class="dialog-body">
            <p>This message becomes unreadable immediately after the receiving team opens it once. It cannot be retrieved afterwards.</p>
          </div>
          <div class="dialog-footer">
            <button class="btn btn-ghost" data-dlg-close>Cancel</button>
            <button class="btn btn-danger" data-confirm-burn>${y("flame")} Confirm burn-on-read</button>
          </div>`));v.querySelector("[data-confirm-burn]").addEventListener("click",()=>{p(),f()}),v.querySelectorAll("[data-dlg-close]").forEach(d=>d.addEventListener("click",()=>p()))}else f()},o=async i=>{let r=t.querySelector("#composer-input").value.trim(),f=t.querySelector("#composer-send");h.setLoading(f,!0);try{if(!e._dek)throw new Error("this case isn't unlocked on this device");let v="msg-"+u.uuid(),p=await u.encryptObject(e._dek,"message",v,u.toBytes(r)),d=u.bytesToHex(p.ciphertext),g=u.bytesToHex(p.nonce),m=u.bytesToHex(p.tag),w=u.bytesToHex(u.objectAad("message",v)),x=new FormData;x.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:g,tag:m,aad:w,ciphertext:d,crypto_version:1})),x.append("burn_after_read",i?"true":"false");let $=await L("/api/v1/reporter/cases/"+encodeURIComponent(s)+"/messages",{method:"POST",body:x}),S=new Date().toISOString(),q={message_id:$.message_id,sender_type:"reporter",ciphertext:d,nonce:g,tag:m,aad:w,crypto_version:1,burn_after_read:i,consumed_at:null,created_at:S};q._parsed=u.parseObjectAad(u.hexToBytes(w)),q._plaintext=r,Array.isArray(e.messages)||(e.messages=[]),e.messages.push(q),a.push(q);let A=t.querySelector("#sealed-thread");if(A){let R=A.querySelector(".empty");R&&R.remove(),A.insertAdjacentHTML("beforeend",l`${K(q)}`)}t.querySelector("#composer-input").value="",i&&h.openDialog(k(l`
            <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${y("x")}</button></div>
            <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
            <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`)),h.toast(i?"Sent as burn-on-read.":"Message sent.","success")}catch(v){h.toast("Couldn't send: "+h.errText(v,"the vault didn't respond")+".","error")}finally{h.setLoading(f,!1)}};c||(t.querySelector("#composer-send").addEventListener("click",()=>n(!1)),t.querySelector("#composer-burn").addEventListener("click",()=>n(!0)),t.querySelector("#composer-input").addEventListener("keydown",i=>{i.key==="Enter"&&(i.ctrlKey||i.metaKey)&&(i.preventDefault(),n(!1))}))}function he(t,e,s){let a=e.evidence||[],c=!!e._dek;t.innerHTML=l`
      <div class="evidence-grid">
        <section class="card" aria-labelledby="evidence-list-title">
          <div class="card-header"><h2 id="evidence-list-title">Sealed evidence (${a.length})</h2></div>
          <div class="card-body">
            ${a.length?l`
              <div class="file-list">
                ${a.map(n=>l`
                  <div class="file-row">
                    <span class="file-icon">${y("file")}</span>
                    <div class="file-meta">
                      <div class="file-name">${Y(n.content_type)} · ${String(n.evidence_id||"").slice(0,8)}</div>
                      <div class="file-info">
                        <span>${M(n.original_size)} original</span>
                        <span>${M(n.encrypted_size)} sealed</span>
                        <span>${h.formatDate(n.created_at)}</span>
                      </div>
                      <div class="file-info mono">object: ${n.object_key}</div>
                    </div>
                    <div class="file-actions">
                      <button class="btn btn-ghost btn-sm" data-download="${n.evidence_id}" ${c?"":k("disabled title='Unlock the case with your case code to download'")}>
                        ${y("download")} Download
                      </button>
                    </div>
                  </div>`)}
              </div>`:l`
              <section class="empty">
                <div class="empty-icon">${y("file")}</div>
                <h2>No evidence yet</h2>
                <p>Files you upload are sealed under this case envelope.</p>
              </section>`}
            ${!c&&a.length?l`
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
      </div>`,t.querySelectorAll("[data-download]").forEach(n=>{n.addEventListener("click",()=>ge(n,e,s))})}async function ge(t,e,s){let a=t.dataset.download;if(e._dek){t.disabled=!0,t.classList.add("loading");try{let c=await L(`/api/v1/reporter/cases/${encodeURIComponent(s)}/evidence/${encodeURIComponent(a)}`),n=c.crypto_metadata;if(typeof n=="string")try{n=JSON.parse(n)}catch{n={}}n=n||{};let o=n.file_id||n.object_key||"";if(!o)throw new Error("Evidence object id missing from metadata");let i=await u.decryptFileAny(e._dek,o,u.hexToBytes(c.encrypted_data)),r=me(c.content_type);r===".bin"&&(r=we(i));let f="veildrop-evidence-"+a.slice(0,8)+r;ke(i,f,c.content_type||"application/octet-stream"),t.textContent="Downloaded",t.classList.remove("loading"),t.classList.add("btn-success"),h.toast("Evidence decrypted and downloaded")}catch(c){t.classList.remove("loading"),t.disabled=!1,t.textContent="Retry download",t.classList.add("btn-danger"),h.toast(h.errText(c,"Couldn't download this file. Try again."),"error")}}}function me(t){if(!t)return".bin";let e={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(e[t])return e[t];let s=t.split("/");return s.length===2&&s[0]==="image"?"."+s[1]:".bin"}function we(t){let e=t||[];if(e.length>=5&&e[0]===37&&e[1]===80&&e[2]===68&&e[3]===70&&e[4]===45)return".pdf";if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return".jpg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return".png";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return".gif";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return".webp";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===65&&e[10]===86&&e[11]===69)return".wav";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===65&&e[9]===86&&e[10]===73&&e[11]===32)return".avi";if(e.length>=8&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112)return".mp4";if(e.length>=10&&e[0]===73&&e[1]===68&&e[2]===51&&(e[3]===2||e[3]===3||e[3]===4))return".mp3";if(e.length>=4&&e[0]===102&&e[1]===76&&e[2]===97&&e[3]===67)return".flac";if(e.length>=27&&e[0]===79&&e[1]===103&&e[2]===103&&e[3]===83&&e[4]===0)return".ogg";if(e.length>=4&&e[0]===26&&e[1]===69&&e[2]===223&&e[3]===163)return".webm";if(e.length>=4&&e[0]===80&&e[1]===75&&(e[2]===3||e[2]===5||e[2]===7)&&(e[3]===4||e[3]===6||e[3]===8)){let c=new TextDecoder("utf-8",{fatal:!1}).decode(e.subarray(0,Math.min(e.length,65536)));return c.includes("word/")?".docx":c.includes("xl/")?".xlsx":c.includes("ppt/")?".pptx":".zip"}if(e.length>=4&&e[0]===82&&e[1]===97&&e[2]===114&&e[3]===33)return".rar";if(e.length>=6&&e[0]===55&&e[1]===122&&e[2]===188&&e[3]===175&&e[4]===39&&e[5]===28)return".7z";if(e.length>=2&&e[0]===31&&e[1]===139)return".gz";if(e.length>=14&&e[0]===66&&e[1]===77&&e[6]===0&&e[7]===0&&e[8]===0&&e[9]===0)return".bmp";if(e.length>=4&&(e[0]===73&&e[1]===73&&e[2]===42&&e[3]===0||e[0]===77&&e[1]===77&&e[2]===0&&e[3]===42))return".tif";let s=e.subarray(0,Math.min(e.length,4096)),a=s.length>0;for(let c=0;c<s.length;c++){let n=s[c];if(n===0||n<9||n>13&&n<32){a=!1;break}}if(a)try{return new TextDecoder("utf-8",{fatal:!0}).decode(s),".txt"}catch{}return".bin"}function ke(t,e,s){let a=new Blob([t],{type:s}),c=URL.createObjectURL(a),n=document.createElement("a");n.href=c,n.download=e,document.body.appendChild(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(c),5e3)}function xe(t,e){let s=[];s.push({at:e.created_at,title:"Report submitted",detail:"Case sealed under the recipient envelope."}),(e.messages||[]).forEach(a=>s.push({at:a.created_at,title:a.burn_after_read?"Burn-on-read message sent":"Message sent",detail:`${a.sender_type==="investigator"?"Investigator":"Reporter"} \xB7 crypto v${a.crypto_version}`})),(e.evidence||[]).forEach(a=>s.push({at:a.created_at,title:"Evidence sealed",detail:`${Y(a.content_type)} \xB7 ${M(a.original_size)}`})),e.expires_at&&s.push({at:e.expires_at,title:"Retention ends",detail:"Case expires and stops being served. Encrypted data stays in storage."}),s.sort((a,c)=>new Date(a.at)-new Date(c.at)),t.innerHTML=l`
      <section class="card card-pad" aria-labelledby="timeline-title">
        <h2 class="mb-6 case-panel-title" id="timeline-title">Case timeline</h2>
        ${s.length?l`
          <div class="timeline">
            ${s.slice().reverse().map((a,c)=>l`
              <div class="timeline-item ${c===0?"current":""}">
                <div class="timeline-title">${a.title}</div>
                <div class="timeline-time">${a.detail}</div>
                <div class="timeline-time">${h.formatDateTime(a.at)}</div>
              </div>`)}
          </div>`:l`
          <section class="empty"><div class="empty-icon">${y("clock")}</div><h2>No events yet</h2></section>`}
      </section>`}function $e(t,e){let s=e.envelope,a=e.receipt;t.innerHTML=l`
      <div class="grid g2">
        <section class="card" aria-labelledby="env-status-title">
          <div class="card-header">
            <h2 id="env-status-title">Envelope status</h2>
            ${s?l`<span class="sec-badge verified">${y("shield")} Active</span>`:""}
          </div>
          <div class="card-body">
            ${s?l`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Encryption scheme</span><span class="kv-value mono">${s.algorithm}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value">v${s.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value">v${e.crypto_version}</span></div>
                <div class="kv-row"><span class="kv-label">Vault record</span><span class="kv-value mono">reporter-${e.case_id}</span></div>
              </div>
              <p class="field-hint mt-4">Your report is stored as ciphertext. Only you can read it, with your case code.</p>`:l`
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
              <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${h.formatDateTime(e.created_at)}</span></div>
              <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${e.expires_at?h.formatDateTime(e.expires_at):"\u2014"}</span></div>
              <div class="kv-row"><span class="kv-label">Days remaining</span><span class="kv-value">${e.expires_at?ae(e.expires_at)+" days":"\u2014"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(e.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(e.evidence||[]).length}</span></div>
            </div>
          </div>
        </section>
        <section class="card" aria-labelledby="receipt-title">
          <div class="card-header">
            <h2 id="receipt-title">Receipt</h2>
            ${a?l`<span class="sec-badge verified">${y("check")} Verified</span>`:l`<span class="badge badge-outline">Preview</span>`}
          </div>
          <div class="card-body">
            ${a?l`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Ciphertext hash</span><span class="kv-value mono" data-copy="${a.ciphertext_hash}" title="Copy">${String(a.ciphertext_hash||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy ciphertext hash">${y("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signature</span><span class="kv-value mono" data-copy="${a.signature}" title="Copy">${String(a.signature||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy signature">${y("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Verification key</span><span class="kv-value mono" data-copy="${a.verification_key}" title="Copy">${String(a.verification_key||"").slice(0,30)}… <button class="btn-icon sm" aria-label="Copy verification key">${y("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signed</span><span class="kv-value">${h.formatDateTime(a.created_at)}</span></div>
              </div>
              <p class="field-hint mt-4">Hybrid (Ed25519 + ML-DSA-65) receipt proving the vault received exactly this report.</p>`:l`
              <p class="field-hint">This preview case has no signed receipt on the vault. Live cases include one you can verify anytime.</p>`}
          </div>
        </section>
      </div>`,h.copyAttr(t)}return{renderSubmit:ie,renderCaseCreated:V,renderAccess:ue,renderReporterCase:fe}})();
