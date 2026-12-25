import{a as xe,b as ys,c as hs}from"./chunk-Q35QKLDK.js";var ms=xe(ys());var ws=xe(hs());window.VeilInvestigator=(()=>{let a=window.VeilUI,w=window.VeilCrypto,{html:V,raw:j}=window.VeilHTML,_e="",se="veildrop-investigator",x=null;function $e(s){let e={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username,is_demo:!!s.is_demo};try{sessionStorage.setItem(se,JSON.stringify(e))}catch{}}function oe(){try{return JSON.parse(sessionStorage.getItem(se)||"null")}catch{return null}}async function S(s,e={}){let i=Object.assign({},e.headers||{}),n=await fetch(_e+s,Object.assign({},e,{headers:i,credentials:"same-origin"})),r=null;try{r=await n.json()}catch{}if(!n.ok){let o=new Error(r&&r.detail||"HTTP "+n.status);throw o.status=n.status,o.detail=r&&r.detail,o}return r}function H(){x=null;try{sessionStorage.removeItem(se)}catch{}window.location.hash="#/investigator/login"}function Q(s){let e=String(s||"").replace(/-/g,"+").replace(/_/g,"/"),i=e+"=".repeat((4-e.length%4)%4),n=atob(i),r=new Uint8Array(n.length);for(let o=0;o<n.length;o++)r[o]=n.charCodeAt(o);return r}function K(s){let e=new Uint8Array(s),i="";return e.forEach(n=>{i+=String.fromCharCode(n)}),btoa(i).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Z(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function le(s,e){let i=Object.assign({},s,{challenge:Q(s.challenge)});return e?(s.user&&(i.user=Object.assign({},s.user,{id:Q(s.user.id)})),i.excludeCredentials=(s.excludeCredentials||[]).map(n=>Object.assign({},n,{id:Q(n.id)}))):i.allowCredentials=(s.allowCredentials||[]).map(n=>Object.assign({},n,{id:Q(n.id)})),i}function ce(s){if(s&&typeof s.toJSON=="function")try{return s.toJSON()}catch{}let e=null;try{e=s.getTransports?s.getTransports():null}catch{}let i={clientDataJSON:K(s.response.clientDataJSON)};return s.response.attestationObject&&(i.attestationObject=K(s.response.attestationObject)),s.response.authenticatorData&&(i.authenticatorData=K(s.response.authenticatorData)),s.response.signature&&(i.signature=K(s.response.signature)),i.userHandle=s.response.userHandle?K(s.response.userHandle):null,{id:s.id||K(s.rawId),rawId:K(s.rawId),type:s.type,transports:e,response:i}}function de(s){x={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username,is_demo:!!s.is_demo},$e(x),window.location.hash="#/investigator/overview"}async function Se(s){if(!Z()){a.toast("This browser does not support passkeys. Use password sign-in.","error");return}a.setLoading(s,!0);try{let e=await S("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),i=await navigator.credentials.get({publicKey:le(e,!1)});if(!i)throw new Error("Passkey sign-in was cancelled.");let n=await S("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:ce(i)})});de(n)}catch(e){a.setLoading(s,!1),a.toast(a.errText(e,"Passkey sign-in failed. Use password sign-in."),"error")}}async function Te(s){let e=document.querySelector("#passkey-status"),i=n=>{e&&(e.textContent=n)};if(x&&x.is_demo){i("Locked on the shared demo account.");return}if(!Z()){i("This browser does not support passkeys.");return}a.setLoading(s,!0);try{let n=await S("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),r=await navigator.credentials.create({publicKey:le(n,!0)});if(!r)throw new Error("Passkey setup was cancelled.");await S("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:ce(r)})}),i("Passkey added. You can sign in with it next time. Your password still works as recovery."),a.toast("Passkey added.","success"),typeof te=="function"&&await te()}catch(n){i("Passkey setup failed. You can try again."),a.toast(a.errText(n,"Passkey setup failed."),"error")}finally{a.setLoading(s,!1)}}function Ce(s,e){let{overlay:i,close:n}=a.openDialog(`
      <div class="dialog-header"><h2>Replace your PQ keys?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
      <div class="dialog-body stack-sm">
        <p>Your current recipient key is retired. Cases already sealed to it can only be opened with the recovery seed you saved when you registered it.</p>
        <p>A new key pair is generated on this device and signed by the org root.</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-ghost" data-dlg-close>Cancel</button>
        <button class="btn btn-danger" id="rk-replace-confirm">${a.icon("alert")} Replace PQ keys</button>
      </div>`);i.querySelectorAll("[data-dlg-close]").forEach(r=>r.addEventListener("click",()=>n())),i.querySelector("#rk-replace-confirm").addEventListener("click",()=>{n(),pe(s,!0,e)})}async function pe(s,e,i){let n=document.querySelector("#recipient-key-status"),r=b=>{n&&(n.textContent=b)};if(x&&x.is_demo){r("Locked on the shared demo account.");return}let o=window.VeilPQ,u=window.VeilCrypto;if(!o||!u){r("Post-quantum module unavailable.");return}if(!ae){r("Enter your password to wrap your private keys.");return}a.setLoading(s,!0);try{let b=await fetch("/api/v1/config"),h=b.ok?await b.json():{},k=o.generateRecipientKeyMaterial(),f=await o.deriveSecretWrapKey(ae,h.case_code_salt||"",x.investigator_id),g=await u.aesGcmEncrypt(f,o.packPrivateSeeds(k),u.toBytes("veildrop-recipient-seeds|v1")),v=u.bytesToHex(ve(ve(g.nonce,g.ciphertext),g.tag)),t=await S("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:u.bytesToHex(k.kemPublicKey),mldsa_public_key:u.bytesToHex(k.dsaPublicKey),x25519_public_key:u.bytesToHex(k.xPublicKey),wrapped_private_key:v,replace_existing:!!e})});r("Registered. The org root signed your public keys ("+(t.algorithm||"")+")."),a.toast(e?"Recipient PQ keys replaced.":"Recipient PQ keys registered.","success"),typeof i=="function"&&i()}catch(b){if(b.status===401){H();return}if(b.status===409){r(a.errText(b,"A recipient key is already registered.")),a.toast(a.errText(b,"A recipient key is already registered."),"warning"),typeof i=="function"&&i();return}r("Registration failed. "+a.errText(b,"Try again.")),a.toast(a.errText(b,"Recipient key registration failed."),"error")}finally{a.setLoading(s,!1)}}function ve(s,e){let i=new Uint8Array(s.length+e.length);return i.set(s,0),i.set(e,s.length),i}let ae="",te=null;function Y(s){return s>=1024*1024?(s/(1024*1024)).toFixed(1)+" MB":s>=1024?Math.round(s/1024)+" KB":(s||0)+" B"}function ue(s){return!s||s==="application/octet-stream"?"File":s.includes("pdf")?"PDF":s.includes("spreadsheet")||s.includes("excel")||s.includes("csv")?"Spreadsheet":s.includes("image")?"Image":s.includes("zip")||s.includes("archive")?"Archive":s.includes("json")||s.includes("text")?"Text":s.split("/").pop().toUpperCase()}function Le(s){return!s||!s.status?"The vault could not be reached. Check your connection and try again.":s.status===401||s.status===403?"That handle and password don't match.":s.status===429?"Too many attempts. Wait a moment and try again.":s.status===400||s.status===422?"Check your handle and password and try again.":s.status>=500?"The vault had a problem. Try again in a moment.":"Sign-in failed. Try again."}let Ee={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function F(s){return Ee[s]||s||"Unknown"}function X(s){return s==="open"||s==="under_review"?"badge-success":s==="closed"||s==="expired"?"badge-outline":"badge-info"}function z(s){return s.reporter_meta&&s.reporter_meta.category||"Uncategorized"}let Ae=["security_admin"];function be(){return!!x&&Ae.includes(x.role)}function qe(s){return s.envelope_known?s.envelope?"Sealed":s.envelope_any?"Not sealed to you":"None issued":'<span title="Not reported by the case listing">-</span>'}function De(s){let e=Number(s&&s.memory_cost)||0,i=e>=1024?Math.round(e/1024)+" MiB":e+" KiB";return"argon2id \xB7 t="+(s?s.time_cost:"?")+" m="+i+" p="+(s?s.parallelism:"?")}let Oe={1:"hpke-dhkem-x25519-hkdf-sha256-aes256gcm",2:"hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm"};function Ie(s){let e=(s&&s.transports?s.transports:[]).filter(Boolean).join(", ");return"Device passkey"+(e?" ("+e+")":"")}function d(s){return a.esc(s)}function M(s,e,i){let n=/Couldn't/i.test(e)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${s}</div><h2>${e}</h2><p>${i}</p>${n}</section>`}let ge=!1;function Re(){ge||(ge=!0,document.addEventListener("click",s=>{s.target.closest("[data-retry]")&&window.location.reload()}))}function Pe(s){x=oe();let e=window.VeilConfig||{},i=e.demoViewer&&e.demoViewer.username&&e.demoViewer.password?e.demoViewer:null;s.innerHTML=`
      <div class="site inv-login">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <nav class="nav-actions" aria-label="Primary">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${a.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
              <a class="btn btn-ghost" href="#/">Back to home</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">
          <div class="container narrow">
            <div class="auth-card card card-pad">
              <span class="login-icon">${a.icon("shield")}</span>
              <h1>Investigator sign-in</h1>
              <p class="auth-sub">Use your recovery password, or a passkey on this device. Sessions expire automatically per policy.</p>
              <div class="alert alert-info alert-spaced">
                <span class="icon">${a.icon("info")}</span>
                <div class="alert-body">
                  <span class="alert-title">Passkeys are available</span>
                  <span>Sign in with a passkey on this device, or use your password. Your password stays as recovery.</span>
                </div>
              </div>
              <form id="login-form" novalidate>
                <div class="field">
                  <label for="i-username">Handle</label>
                  <input class="input mono" id="i-username" type="text" placeholder="a.meridian" autocomplete="username" aria-describedby="i-username-error" />
                  <p class="field-error" id="i-username-error"></p>
                </div>
                <div class="field">
                  <label for="i-password">Password</label>
                  <div class="secret-input">
                    <input class="input" id="i-password" type="password" placeholder="Recovery password" autocomplete="current-password" aria-describedby="i-password-error" />
                    <button class="btn-icon" type="button" data-secret-toggle="i-password" aria-label="Show password">${a.icon("eye")}</button>
                  </div>
                  <p class="field-error" id="i-password-error"></p>
                </div>
                <div class="alert alert-danger alert-spaced hidden" id="login-error" role="alert">
                  <span class="icon">${a.icon("alert")}</span>
                  <div class="alert-body">
                    <span class="alert-title">Could not sign in</span>
                    <span id="login-error-text"></span>
                  </div>
                </div>
                <button class="btn btn-primary btn-block btn-lg" type="submit">Sign in</button>
              </form>
              <button class="btn btn-ghost btn-block" type="button" id="passkey-login">Sign in with passkey</button>
              <p class="field-hint" id="passkey-hint">No passkey yet? Add one in Settings after password sign-in.</p>
            </div>${i?`
              <section class="card card-pad mt-4" id="viewer-demo-box" aria-labelledby="viewer-demo-title">
                <h2 id="viewer-demo-title">Viewer demo</h2>
                <p class="field-hint">Shared read-only demo account. You can open and decrypt assigned cases; sending messages and burn-on-read are disabled.</p>
                <div class="field">
                  <span class="field-hint">Handle</span>
                  <div class="mono">${d(i.username)}</div>
                </div>
                <div class="field">
                  <span class="field-hint">Password</span>
                  <div class="mono">${d(i.password)}</div>
                </div>
              </section>`:""}
          </div>
        </main>
      </div>`,a.secretToggles(s);let n=s.querySelector("#login-form"),r=n.querySelector("#i-username"),o=n.querySelector("#i-password"),u=n.querySelector('button[type="submit"]'),b=s.querySelector("#login-error"),h=s.querySelector("#login-error-text"),k=c=>{c.closest(".field").classList.remove("invalid"),c.setAttribute("aria-invalid","false");let p=c.closest(".field").querySelector(".field-error");p&&(p.textContent="")},f=(c,p)=>{c.closest(".field").classList.add("invalid"),c.setAttribute("aria-invalid","true");let l=c.closest(".field").querySelector(".field-error");l&&(l.textContent=p)},g=()=>{b&&b.classList.add("hidden"),h&&(h.textContent="")},v=c=>{b&&h&&(h.textContent=c,b.classList.remove("hidden")),a.toast(c,"error")};[r,o].forEach(c=>c.addEventListener("input",()=>{k(c),g()})),n.addEventListener("submit",async c=>{c.preventDefault();let p=r.value.trim().toLowerCase(),l=o.value.trim();k(r),k(o),g();let m=!0,_=null;if(p||(f(r,"Enter your handle."),_=r,m=!1),l||(f(o,"Enter your recovery password."),_=_||o,m=!1),!m){_&&_.focus();return}a.setLoading(u,!0),u.textContent="Signing in\u2026";try{let $=await S("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:p,password:l})});de($)}catch($){a.setLoading(u,!1),u.textContent="Sign in",v(Le($))}});let t=s.querySelector("#passkey-login");if(t&&t.addEventListener("click",()=>Se(t)),!Z()&&t){t.disabled=!0;let c=s.querySelector("#passkey-hint");c&&(c.textContent="This browser has no passkey support. Use password sign-in.")}}let He={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function Me(s,e,i){if(x=oe(),!x){window.location.hash="#/investigator/login";return}let n=(x.username||"").split(/[.\-_\s]+/).filter(Boolean).map(p=>p[0]).join("").toUpperCase().slice(0,2)||"IN";s.innerHTML=`
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(He).map(([p,l])=>`
              <a class="nav-item ${p===e?"active":""}" href="#/investigator/${p}"${p===e?' aria-current="page"':""}>
                ${a.icon(l.icon)} <span>${l.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${d(n)}</span>
            <div>
              <div class="t-sm t-semibold">${d(x.username||"Investigator")}</div>
              <div class="t-xs muted">${d((x.role||"investigator").replace(/_/g," ")+(x.is_demo?" \xB7 demo, read-only":""))}</div>
            </div>
            <button class="btn-icon" data-logout aria-label="Sign out" title="Sign out">${a.icon("logout")}</button>
          </div>
        </aside>

        <div class="main">
          <header class="topbar">
            <button class="btn-icon mobile-menu" data-menu-toggle aria-label="Open navigation menu" aria-controls="investigator-sidebar" aria-expanded="false">${a.icon("menu")}</button>
            <button class="btn-icon search-toggle" type="button" data-search-toggle aria-label="Search cases" aria-controls="investigator-search-panel" aria-expanded="false">${a.icon("search")}</button>
            <div class="search-input topbar-search" id="investigator-search-panel">
              ${a.icon("search")}
              <input class="input" type="search" name="case-search" placeholder="Filter cases by ID, title, or category." aria-label="Filter cases" aria-controls="page-host" data-search autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-form-type="other" />
            </div>
            <span class="search-count" data-search-count id="investigator-search-count" role="status" aria-live="polite"></span>
            <div class="flex-1"></div>
            <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${a.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
          </header>
          <main class="app-main" id="main" tabindex="-1"><div id="page-host"></div></main>
        </div>
      </div>`,s.querySelector("[data-logout]").addEventListener("click",()=>{S("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),H()});let r=s.querySelector(".sidebar"),o=s.querySelector(".sidebar-backdrop"),u=s.querySelector("[data-menu-toggle]"),b=({restoreFocus:p=!1}={})=>{r.classList.remove("open"),o.classList.remove("open"),u.setAttribute("aria-expanded","false"),p&&u.focus()};u.addEventListener("click",()=>{let p=!r.classList.contains("open");if(r.classList.toggle("open",p),o.classList.toggle("open",p),u.setAttribute("aria-expanded",String(p)),p){let l=r.querySelector(".nav-item");l&&l.focus()}}),s.querySelectorAll("[data-sidebar-close], .nav-item").forEach(p=>p.addEventListener("click",()=>b())),r.addEventListener("keydown",p=>{p.key==="Escape"&&r.classList.contains("open")&&(p.preventDefault(),b({restoreFocus:!0}))}),Re();let h=s.querySelector("[data-search]"),k=s.querySelector("[data-search-count]"),f=s.querySelector("[data-search-toggle]"),g=s.querySelector(".topbar"),v=s.querySelector("#page-host"),t=()=>{let p=h.value.trim(),l=p.toLowerCase(),m=Array.from(v.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),_=(T,P)=>T.dataset.caseId||T.dataset.href||T.getAttribute("href")||"row-"+P,$=new Set(m.map((T,P)=>_(T,P))).size,U=new Set;m.forEach((T,P)=>{let A=!l||T.textContent.toLowerCase().includes(l);T.hidden=!A,A&&U.add(_(T,P))});let y=U.size,C=v.querySelector(".search-empty");l&&m.length&&y===0?C||(C=document.createElement("div"),C.className="empty search-empty",C.innerHTML=V`<div class="empty-icon">${j(a.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${p}”. Clear the filter to see all cases.</p>`,v.appendChild(C)):C&&C.remove(),l&&m.length?(k.textContent=y+" of "+$+" cases",k.classList.add("show")):(k.textContent="",k.classList.remove("show"))},c=({restoreFocus:p=!1}={})=>{g.classList.remove("search-open"),f.setAttribute("aria-expanded","false"),h.value="",t(),p&&f.focus()};h.addEventListener("input",t),h.addEventListener("keydown",p=>{p.key==="Escape"&&g.classList.contains("search-open")&&(p.preventDefault(),c({restoreFocus:!0}))}),f&&f.addEventListener("click",()=>{let p=!g.classList.contains("search-open");g.classList.toggle("search-open",p),f.setAttribute("aria-expanded",String(p)),p?h.focus():c()}),new MutationObserver(t).observe(v,{childList:!0,subtree:!0}),S("/api/v1/investigator/session").catch(p=>{p.status===401&&(H(),a.toast("Your session expired. Sign in again.","warning"))}),ye(s,e,i)}function ye(s,e,i){let n=s.querySelector("#page-host");e==="overview"?Ue(n):e==="cases"?Ne(n):e==="critical"?Ve(n):e==="case"?Ke(n,i):e==="security"?Ze(n):e==="audit"?Xe(n):e==="settings"&&ss(n)}function ne(s){s.querySelectorAll("[data-href]").forEach(e=>e.addEventListener("click",i=>{let n=i.target.closest("[data-href]");n&&(i.target.closest("button")||i.target.closest("a")||i.target.closest("input")||n.dataset.href.startsWith("http")||(window.location.hash=n.dataset.href))}))}async function Ue(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await S("/api/v1/investigator/cases")).cases||[]).filter(c=>c.case_id)}catch(t){if(t.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load cases",d(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i=e.filter(t=>t.status!=="closed"&&t.status!=="expired"),n=i.filter(t=>t.status==="waiting"),r=Date.now(),o=i.filter(t=>t.expires_at&&new Date(t.expires_at).getTime()-r<=7*864e5),u=e.filter(t=>t.status==="closed"||t.status==="expired"),b=e.filter(t=>t.status!=="expired").slice().sort((t,c)=>new Date(c.created_at)-new Date(t.created_at)).slice(0,4),h=i.filter(t=>t.expires_at).sort((t,c)=>new Date(t.expires_at)-new Date(c.expires_at)).slice(0,4),k=new Date().getHours(),f=k<12?"Good morning":k<18?"Good afternoon":"Good evening",g=x.username||"Investigator",v=t=>`
      <a class="case-row" href="#/investigator/case/${encodeURIComponent(t.case_id)}" data-case-id="${d(t.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${X(t.status)}"><span class="dot"></span> ${d(F(t.status))}</span>
            <span class="badge badge-outline mono">${d(t.case_id)}</span>
          </div>
          <div class="case-title">${d(z(t))}</div>
          <div class="case-meta-line">${t.expires_at?"Expires "+a.timeAgo(t.expires_at):"No expiry"} \xB7 ${d(t.permission||"read")} access</div>
        </div>
      </a>`;s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${f}, ${d(g)}</h1>
            <p class="page-sub">${a.formatDate(new Date)} \xB7 ${i.length} active case${i.length===1?"":"s"} assigned to you</p>
          </div>
          <div class="row">
            <button class="btn btn-secondary" data-go="/investigator/cases">${a.icon("file")} All cases</button>
          </div>
        </div>

        <div class="grid g4 metric-grid">
          <div class="card metric"><span class="metric-label">Active cases</span><span class="metric-value">${i.length}</span><span class="metric-delta">Assigned to you</span></div>
          <div class="card metric"><span class="metric-label">Awaiting action</span><span class="metric-value">${n.length}</span><span class="metric-delta">Status: waiting</span></div>
          <div class="card metric"><span class="metric-label">Expiring \u2264 7 days</span><span class="metric-value">${o.length}</span><span class="metric-delta">Review before retention</span></div>
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${u.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Recently created</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${b.length?b.map(v).join(""):M(a.icon("file"),"No cases yet","Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Expiring soonest</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${h.length?h.map(v).join(""):M(a.icon("clock"),"Nothing expiring","Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`,ne(s)}let je=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],J=6;async function Ne(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e,i=be();try{if(i)try{e=((await S("/api/v1/admin/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,envelope_known:c.envelope_known===!0}))}catch(t){if(t.status!==403)throw t;i=!1}i||(e=((await S("/api/v1/investigator/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(t){if(t.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load cases",d(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n="active",r="all",o="created",u="desc",b=1,h=[...new Set(e.map(t=>z(t)))].sort(),k=()=>{let t=e.slice();n==="active"&&(t=t.filter(y=>y.status!=="closed"&&y.status!=="expired")),n==="resolved"&&(t=t.filter(y=>y.status==="closed"||y.status==="expired")),n==="unassigned"&&(t=t.filter(y=>!y.is_assigned)),r!=="all"&&(t=t.filter(y=>z(y)===r)),t.sort((y,C)=>{let T=o==="created"?"created_at":"expires_at",P=y[T]?new Date(y[T]).getTime():null,A=C[T]?new Date(C[T]).getTime():null;return P===null&&A===null?0:P===null?1:A===null?-1:u==="asc"?P-A:A-P});let c=Math.max(1,Math.ceil(t.length/J));b=Math.min(b,c);let p=t.slice((b-1)*J,b*J),l=s.querySelector("#cases-tbody"),m=u==="asc"?"\u25B2":"\u25BC";s.querySelectorAll(".th-sort").forEach(y=>{let C=y.dataset.sort===o;y.classList.toggle("sorted",C),y.querySelector(".sort-arrow").textContent=C?m:"";let T=y.closest("th");T&&T.setAttribute("aria-sort",C?u==="asc"?"ascending":"descending":"none")});let _={all:e.length,active:e.filter(y=>y.status!=="closed"&&y.status!=="expired").length,resolved:e.filter(y=>y.status==="closed"||y.status==="expired").length,unassigned:e.filter(y=>!y.is_assigned).length};s.querySelectorAll(".tab").forEach(y=>{let C=y.dataset.tab===n;y.setAttribute("aria-selected",String(C)),y.tabIndex=C?0:-1;let T=y.querySelector(".tab-count");T&&(T.textContent=_[y.dataset.tab])});let $=s.querySelector("#cases-panel");$&&$.setAttribute("aria-labelledby","cases-tab-"+n);let U=s.querySelector(".page-head .page-sub");if(U&&(U.textContent=`${_.active} active \xB7 ${_.resolved} closed or expired`),s.querySelector(".pagination-info").textContent=`${t.length?(b-1)*J+1:0}\u2013${Math.min(b*J,t.length)} of ${t.length}`,s.querySelector("#page-prev").disabled=b<=1,s.querySelector("#page-next").disabled=b>=c,!p.length){l.innerHTML=V`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${j(a.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;return}l.innerHTML=p.map(y=>`
        <tr data-href="/investigator/case/${encodeURIComponent(y.case_id)}" data-case-id="${d(y.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${d(z(y))}</div>
            <div class="mono muted">${d(y.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${X(y.status)}"><span class="dot"></span> ${d(F(y.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${d(y.permission||(y.is_assigned?"read":"unassigned"))}</td>
          <td data-label="Envelope" class="cell-secondary">${qe(y)}</td>
          <td data-label="Created" class="cell-secondary">${a.timeAgo(y.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${y.expires_at?a.formatDate(y.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${y.is_assigned?`<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(y.case_id)}" aria-label="Open case ${d(y.case_id)}">${a.icon("arrow")}</a>`:`<button class="btn btn-primary btn-xs" data-assign="${d(y.case_id)}" aria-label="Assign case ${d(y.case_id)} to me">${a.icon("plus")} Assign</button>`}
          </td>
        </tr>`).join(""),ne(s)},f={all:e.length,active:e.filter(t=>t.status!=="closed"&&t.status!=="expired").length,resolved:e.filter(t=>t.status==="closed"||t.status==="expired").length,unassigned:e.filter(t=>!t.is_assigned).length};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${f.active} active \xB7 ${f.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${a.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${je.map(t=>`<button class="tab" role="tab" id="cases-tab-${t.key}" aria-selected="${t.key===n}" aria-controls="cases-panel" tabindex="${t.key===n?0:-1}" data-tab="${t.key}">${t.label}<span class="tab-count">${f[t.key]}</span></button>`).join("")}
        </div>

        <div class="card" id="cases-panel" role="tabpanel" aria-labelledby="cases-tab-active" tabindex="0">
          <div class="card-toolbar">
            <span class="field-hint">${i?"All cases in the vault. Unassigned cases show an Assign button.":"Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${h.map(t=>`<option value="${d(t)}">${d(t)}</option>`).join("")}
            </select>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Case</th>
                  <th>Status</th>
                  <th>Access</th>
                  <th>Envelope</th>
                  <th><button class="th-sort" data-sort="created">Created <span class="sort-arrow"></span></button></th>
                  <th><button class="th-sort" data-sort="expires">Expires <span class="sort-arrow"></span></button></th>
                  <th class="table-actions">Open</th>
                </tr>
              </thead>
              <tbody id="cases-tbody"></tbody>
            </table>
          </div>
          <div class="pagination">
            <span class="pagination-info"></span>
            <div class="pagination-controls">
              <button class="btn btn-ghost btn-sm" id="page-prev" aria-label="Previous page">Previous</button>
              <button class="btn btn-ghost btn-sm" id="page-next" aria-label="Next page">Next</button>
            </div>
          </div>
        </div>
      </div>`;let g=(t,c)=>{if(n=t,b=1,k(),c){let p=s.querySelector("#cases-tab-"+t);p&&p.focus()}};s.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>g(t.dataset.tab,!1)));let v=s.querySelector('.tabs[role="tablist"]');v&&v.addEventListener("keydown",t=>{let c=Array.from(v.querySelectorAll('[role="tab"]')),p=c.indexOf(document.activeElement);if(p<0)return;let l=null;t.key==="ArrowRight"||t.key==="ArrowDown"?l=c[(p+1)%c.length]:t.key==="ArrowLeft"||t.key==="ArrowUp"?l=c[(p-1+c.length)%c.length]:t.key==="Home"?l=c[0]:t.key==="End"&&(l=c[c.length-1]),l&&(t.preventDefault(),g(l.dataset.tab,!0))}),s.querySelector("#case-category").addEventListener("change",t=>{r=t.target.value,b=1,k()}),s.querySelectorAll(".th-sort").forEach(t=>t.addEventListener("click",()=>{t.dataset.sort===o?u=u==="asc"?"desc":"asc":(o=t.dataset.sort,u="desc"),b=1,k()})),s.querySelector("#page-prev").addEventListener("click",()=>{b>1&&(b--,k())}),s.querySelector("#page-next").addEventListener("click",()=>{b++,k()}),s.addEventListener("click",async t=>{let c=t.target.closest("[data-assign]");if(!c)return;t.stopPropagation();let p=c.dataset.assign;c.disabled=!0,c.textContent="Assigning\u2026";try{await S("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:p,investigator_id:x.investigator_id,permission:"admin"})}),a.toast("Case assigned to you.","success");let l=e.find(m=>m.case_id===p);l&&(l.is_assigned=!0,l.permission="admin"),k()}catch(l){a.toast(a.errText(l,"Assignment failed."),"error"),c.disabled=!1,c.textContent="Assign"}}),k()}let he=7;function Be(s){let e=[];if(s.status==="waiting"&&e.push("Awaiting your action"),s.expires_at){let i=(new Date(s.expires_at).getTime()-Date.now())/864e5;i<0?e.push("Past retention date"):i<=he&&e.push(`Expires in ${Math.max(0,Math.round(i))} day${Math.round(i)===1?"":"s"}`)}return e}async function Ve(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await S("/api/v1/investigator/cases")).cases||[]).filter(o=>o.case_id)}catch(r){if(r.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load the queue",d(a.errText(r,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i=e.filter(r=>r.status!=="closed"&&r.status!=="expired").map(r=>({...r,reasons:Be(r)})).filter(r=>r.reasons.length).sort((r,o)=>{let u=r.expires_at?new Date(r.expires_at).getTime():1/0,b=o.expires_at?new Date(o.expires_at).getTime():1/0;return u-b}),n=i.length?i.map(r=>`
        <tr data-href="/investigator/case/${encodeURIComponent(r.case_id)}" data-case-id="${d(r.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${d(z(r))}</div>
            <div class="mono muted">${d(r.case_id)}</div>
          </td>
          <td data-label="Why">${r.reasons.map(o=>`<span class="badge badge-warning"><span class="dot"></span> ${d(o)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${X(r.status)}"><span class="dot"></span> ${d(F(r.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${d(r.permission||"read")}</td>
          <td data-label="Expires" class="cell-secondary">${r.expires_at?a.formatDate(r.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            <a class="btn-icon" href="#/investigator/case/${encodeURIComponent(r.case_id)}" aria-label="Open case ${d(r.case_id)}">${a.icon("arrow")}</a>
          </td>
        </tr>`).join(""):`<tr><td colspan="6"><section class="empty"><div class="empty-icon">${a.icon("shield")}</div><h2>Nothing needs urgent attention</h2><p>No assigned case is awaiting action or nearing its retention deadline.</p></section></td></tr>`;s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Needs attention</h1><p class="page-sub">${i.length} of your ${e.length} assigned case${e.length===1?"":"s"}</p></div>
        </div>

        <div class="alert alert-info alert-spaced">
          <span class="icon">${a.icon("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Ordered by deadline</span>
            <span>This queue lists cases awaiting your action and cases within ${he} days of their retention deadline. Cases are ordered by deadline.</span>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Case</th>
                  <th>Why it's here</th>
                  <th>Status</th>
                  <th>Access</th>
                  <th>Expires</th>
                  <th class="table-actions">Open</th>
                </tr>
              </thead>
              <tbody id="critical-tbody">${n}</tbody>
            </table>
          </div>
        </div>
      </div>`,ne(s)}async function Ke(s,e){let i=e&&e.id||"";s.innerHTML=V`<div class="card card-pad" aria-busy="true">${j(a.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;let n;try{n=await S("/api/v1/investigator/cases/"+encodeURIComponent(i))}catch(g){if(g.status===401){H();return}if(g.status===410){let c=String(g.detail||"").toLowerCase().indexOf("closed")>=0?"This case was closed.":"This case has expired.";s.innerHTML=V`
          <div class="page">
            <div class="card card-pad">
              ${j(M(a.icon("clock"),"Case is no longer available",d(c+" Closed and expired cases can no longer be opened. Ask for a new assignment or pick another case.")))}
              <div class="row row-tight mt-4">
                <a class="btn btn-secondary" href="#/investigator/cases" data-go="/investigator/cases">Back to cases</a>
              </div>
            </div>
          </div>`;return}let v=g.status===404?"Case not found":"Couldn't load the case";s.innerHTML=V`
        <div class="page">
          <div class="card card-pad">
            ${j(M(a.icon("alert"),v,d(a.errText(g,"The vault is unreachable. Try again."))))}
          </div>
        </div>`;return}let r=["Conversation","Evidence","Security"],o=n.reporter_meta&&n.reporter_meta.category||"Uncategorized";s.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${a.icon("arrow")}</a>
              <span class="badge badge-outline mono">${d(n.case_id)}</span>
              <span class="badge ${X(n.status)}"><span class="dot"></span> ${d(F(n.status))}</span>
              <span class="badge badge-info">${d(o)}</span>
            </div>
            <h1>Case ${d(n.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${r.map((g,v)=>`<button class="tab" role="tab" id="case-tab-${v}" aria-selected="${v===0}" aria-controls="case-ws" tabindex="${v===0?0:-1}" data-tab="${v}">${g}${v<2?`<span class="tab-count" data-case-count="${v}">${v===0?(n.messages||[]).length:(n.evidence||[]).length}</span>`:""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${d(o)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${d(F(n.status))}</span></div>
                  <div class="kv-row"><span class="kv-label">Your access</span><span class="kv-value">${d(n.permission||"read")}</span></div>
                  <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${a.formatDateTime(n.created_at)}</span></div>
                  <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${n.expires_at?a.formatDateTime(n.expires_at):"\u2014"}</span></div>
                  <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${n.crypto_version}</span></div>
                  <div class="kv-row"><span class="kv-label">Envelope</span><span class="kv-value">${n.envelope?d(n.envelope.algorithm)+" \xB7 k"+n.envelope.key_version:"None issued to you"}</span></div>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-header"><h2>Actions</h2></div>
              <div class="card-body stack-2">
                ${be()?`<button class="btn btn-secondary btn-block" id="btn-reassign">${a.icon("users")} Assign investigator</button>`:`<p class="field-hint">${a.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;let u=s.querySelector("#case-ws"),b=()=>{s.querySelectorAll("[data-case-count]").forEach(g=>{let v=Number(g.dataset.caseCount);g.textContent=v===0?(n.messages||[]).length:(n.evidence||[]).length})},h=(g,v)=>{s.querySelectorAll(".tab").forEach((c,p)=>{let l=p===g;c.setAttribute("aria-selected",String(l)),c.tabIndex=l?0:-1});let t=s.querySelector("#case-ws");if(t&&t.setAttribute("aria-labelledby","case-tab-"+g),b(),g===0?Fe(u,n,b):g===1?ze(u,n):Qe(u,n),v){let c=s.querySelector("#case-tab-"+g);c&&c.focus()}};s.querySelectorAll(".tab").forEach((g,v)=>g.addEventListener("click",()=>h(v,!1)));let k=s.querySelector('.tabs[role="tablist"]');k&&k.addEventListener("keydown",g=>{let v=Array.from(k.querySelectorAll('[role="tab"]')),t=v.indexOf(document.activeElement);if(t<0)return;let c=null;g.key==="ArrowRight"||g.key==="ArrowDown"?c=v[(t+1)%v.length]:g.key==="ArrowLeft"||g.key==="ArrowUp"?c=v[(t-1+v.length)%v.length]:g.key==="Home"?c=v[0]:g.key==="End"&&(c=v[v.length-1]),c&&(g.preventDefault(),h(Number(c.dataset.tab),!0))});let f=s.querySelector("#btn-reassign");f&&f.addEventListener("click",()=>es(n)),h(0,!1)}function Ye(s){try{let e=JSON.parse(s);if(e&&typeof e=="object"&&(e.category||e.title)){let i=[];if(e.category&&i.push(`<div class="report-field"><span class="report-label">Category</span><span>${d(e.category)}</span></div>`),e.title&&i.push(`<div class="report-field"><span class="report-label">Title</span><span>${d(e.title)}</span></div>`),e.summary&&i.push(`<div class="report-field"><span class="report-label">Summary</span><span>${d(e.summary)}</span></div>`),e.details&&i.push(`<div class="report-field"><span class="report-label">Details</span><span>${d(e.details)}</span></div>`),i.length)return`<div class="report-body">${i.join("")}</div>`}}catch{}return d(s)}function fe(s,e){let i=s.sender_type==="reporter"?"Reporter":"Investigator";return e&&s._plaintext&&!(s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at)?`
        <div class="msg ${s.sender_type==="reporter"?"reporter":"investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${i}</span>
            <span>\xB7</span>
            <span>${a.timeAgo(s.created_at)}</span>
            ${s.burn_after_read?`<span class="badge ${s.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${s.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
          </div>
          <div class="msg-bubble">${Ye(s._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally \xB7 AES-256-GCM v${s.crypto_version||1}</span></div>
        </div>`:e&&s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at?x&&x.is_demo?`
        <div class="burn-card sealed-card" data-burn="${d(s.message_id)}">
          <span class="file-icon icon-warning">${a.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${a.timeAgo(s.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. The demo account is view-only, so it cannot be revealed here.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${d(s.message_id)}" title="View-only demo: revealing burn-on-read messages is disabled" disabled>Reveal message</button>
        </div>`:`
        <div class="burn-card sealed-card" data-burn="${d(s.message_id)}">
          <span class="file-icon icon-warning">${a.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${a.timeAgo(s.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${d(s.message_id)}">Reveal message</button>
        </div>`:e&&s.burn_after_read&&s.consumed_at&&!s._plaintext?`
        <div class="sealed-card dim">
          <span class="file-icon">${a.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>${i}</strong>
              <span class="badge badge-danger"><span class="dot"></span> Consumed</span>
            </div>
            <div class="file-info mt-1">${a.timeAgo(s.created_at)}</div>
            <div class="file-info">This one-time message was opened and is no longer readable.</div>
          </div>
        </div>`:`
      <div class="sealed-card" data-searchable>
        <span class="file-icon">${a.icon("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${i}</strong>
            ${s.burn_after_read?`<span class="badge ${s.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${s.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
            <span class="field-hint">${a.timeAgo(s.created_at)}</span>
          </div>
          <div class="file-info mt-1">Sealed under the case envelope \xB7 AES-256-GCM v${s.crypto_version||1}</div>
        </div>
      </div>`}function Fe(s,e,i){Array.isArray(e.messages)||(e.messages=[]);let n=e.messages,r=e.envelope&&e.envelope.wrapped_dek,o=!!(x&&x.is_demo),u=e.permission!=="read"&&!o,b=e._dek||null,h=!!b;function k(){let f=s.querySelector("#inv-thread");if(!f)return;let g=!!b;f.innerHTML=n.length?n.map(v=>fe(v,g)).join(""):M(a.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation."),f.querySelectorAll("[data-reveal]").forEach(v=>v.addEventListener("click",async()=>{if(x&&x.is_demo){a.toast("The demo account is view-only.","error");return}let t=v.dataset.reveal,c=n.find(_=>_.message_id===t);if(!c||!b)return;let p=v.textContent;v.disabled=!0,v.textContent="Revealing\u2026";let l=null;try{l=await S(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages/${encodeURIComponent(t)}/consume`,{method:"POST"})}catch(_){v.disabled=!1,v.textContent=p,a.toast("Couldn't reveal: "+a.errText(_,"the vault didn't respond")+". The message is still sealed.","error");return}let m=null;try{let _=l&&l.ciphertext?l.ciphertext:"",$=l&&l.nonce?l.nonce:"",U=l&&l.tag?l.tag:"",y=l&&l.aad?l.aad:"",C=y?w.parseObjectAad(w.hexToBytes(y)):null;if(C&&_&&$&&U){let T=await w.decryptObject(b,C.purpose,C.objectId,w.hexToBytes(_),w.hexToBytes($),w.hexToBytes(U),C.version);m=w.toUtf8(T)}}catch{m=null}c.consumed_at=new Date().toISOString(),c._plaintext=m,k(),a.toast(m===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")}))}if(s.innerHTML=`
      <div class="card card-pad">
        ${r?`
        <form id="inv-unlock-panel" novalidate ${h?"hidden":""}>
          <div class="alert alert-info alert-spaced">
            <span class="icon">${a.icon("lock")}</span>
            <div class="alert-body">
              <span class="alert-title">Unlock conversation</span>
              <span>Enter your password to open your recipient envelope. If this case uses the reporter's case code instead, enter that code. Decryption happens in your browser; the vault never sees plaintext.</span>
            </div>
          </div>
          <div class="field field-spaced">
            <label for="inv-recovery">Your password or the reporter's case code</label>
            <div class="secret-input">
              <input class="input mono" id="inv-recovery" type="password" placeholder="Your password, or the reporter's case code" autocomplete="off" spellcheck="false" aria-describedby="inv-recovery-hint inv-recovery-error" />
              <button class="btn-icon" type="button" data-secret-toggle="inv-recovery" aria-label="Show password or case code">${a.icon("eye")}</button>
            </div>
            <p class="field-hint" id="inv-recovery-hint">Your password opens your recipient envelope. The reporter's case code is the fallback. Both stay on this device.</p>
            <p class="field-error" id="inv-recovery-error" role="alert"></p>
          </div>
          <div class="alert alert-danger alert-spaced hidden" id="inv-unlock-alert" role="alert">
            <span class="icon">${a.icon("alert")}</span>
            <div class="alert-body">
              <span class="alert-title">Could not unlock this case</span>
              <span id="inv-unlock-alert-text"></span>
            </div>
          </div>
          <button class="btn btn-primary" id="inv-unlock" type="submit">${a.icon("lock")} Decrypt conversation</button>
        </form>
        `:`
        <div class="alert alert-warning alert-spaced">
          <span class="icon">${a.icon("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">No envelope</span>
            <span>No envelope has been issued to you for this case. Ask an admin to assign you to this case first.</span>
          </div>
        </div>`}
        <div class="thread" id="inv-thread">
          ${n.length?n.map(f=>fe(f,h)).join(""):M(a.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation.")}
        </div>
        ${r?u?`
        <div class="composer mt-4">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="${h?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message"}" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${a.icon("lock")} <span>${h?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"}</span></div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="inv-burn" type="button" title="Send as burn-on-read" disabled>${a.icon("flame")} Burn-on-read</button>
              <button class="btn btn-primary" id="inv-send" type="button" disabled>${a.icon("edit")} Send</button>
            </div>
          </div>
        </div>`:o?`
        <div class="composer mt-4" data-demo-locked="true">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="View-only demo account" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${a.icon("lock")} <span>View-only demo: sending messages and burn-on-read are disabled.</span></div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="inv-burn" type="button" title="View-only demo: burn-on-read is disabled" disabled>${a.icon("flame")} Burn-on-read</button>
              <button class="btn btn-primary" id="inv-send" type="button" disabled>${a.icon("edit")} Send</button>
            </div>
          </div>
        </div>`:`
        <div class="alert alert-info alert-top">
          <span class="icon">${a.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Read-only access</span>
            <span>You can read this case, but you can't send messages. Ask an admin for write access.</span>
          </div>
        </div>`:""}
      </div>`,a.secretToggles(s),r){let f=s.querySelector("#inv-unlock"),g=s.querySelector("#inv-unlock-panel"),v=s.querySelector("#inv-recovery"),t=s.querySelector("#inv-recovery-error"),c=s.querySelector("#inv-unlock-alert"),p=s.querySelector("#inv-unlock-alert-text"),l=s.querySelector("#inv-msg"),m=s.querySelector("#inv-send"),_=s.querySelector("#inv-composer-note span"),$=f?f.innerHTML:"",U=A=>{if(!l)return;let O=A&&!o;l.disabled=!O,m&&(m.disabled=!O);let I=s.querySelector("#inv-burn");I&&(I.disabled=!O),o?(l.placeholder="View-only demo account",_&&(_.textContent="View-only demo: sending messages and burn-on-read are disabled.")):(l.placeholder=A?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message",_&&(_.textContent=A?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"))};U(h);let y=()=>{v&&(v.closest(".field").classList.remove("invalid"),v.setAttribute("aria-invalid","false")),t&&(t.textContent=""),c&&c.classList.add("hidden"),p&&(p.textContent="")},C=A=>{c&&p&&(p.textContent=A,c.classList.remove("hidden"))},T=()=>{f&&(a.setLoading(f,!1),f.innerHTML=j($))},P=(A,O)=>{T(),C(A),O&&v&&v.focus()};if(v&&v.addEventListener("input",y),g&&g.addEventListener("submit",async A=>{A.preventDefault();let O=v.value.trim();if(y(),!O){v.closest(".field").classList.add("invalid"),v.setAttribute("aria-invalid","true"),t&&(t.textContent="Enter your password or the reporter's case code."),v.focus();return}let N=String(e.envelope&&e.envelope.algorithm||"").startsWith("hybrid-"),B=e.reporter_envelope&&e.reporter_envelope.wrapped_dek?e.reporter_envelope:!N&&e.envelope&&e.envelope.wrapped_dek?e.envelope:null;a.setLoading(f,!0),f.textContent="Decrypting\u2026";try{let L=window.VeilPQ,R=null;if(L&&N)try{let E=await S("/api/v1/config").catch(()=>({})),D=await S("/api/v1/investigator/keys/recipient"),q=D&&D.key;if(q){let ee=w.hexToBytes(q.mlkem_public_key),as=w.hexToBytes(q.mldsa_public_key),ts=w.hexToBytes(q.x25519_public_key),ns=w.hexToBytes(q.root_signature),ie=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",ke=ie?w.hexToBytes(ie):null,is=!D.root_public_key||String(D.root_public_key).toLowerCase()===ie.toLowerCase();if(ke&&is&&L.verifyRecipientKey(ke,ns,q.investigator_id,ee,as,ts)){let rs=await L.deriveSecretWrapKey(O,E&&E.case_code_salt||"",q.investigator_id),G=w.hexToBytes(q.wrapped_private_key),os=G.slice(0,12),ls=G.slice(G.length-16),cs=G.slice(12,G.length-16),ds=await w.aesGcmDecrypt(rs,cs,os,ls,w.toBytes("veildrop-recipient-seeds|v1")),we=L.unpackPrivateSeeds(ds),ps=L.mlKemKeygen(we.kemSeed),re=w.hexToBytes(e.envelope.wrapped_dek),vs=re.slice(0,32),us=re.slice(32,1120),bs=re.slice(1120),gs=L.hybridDecapsulate(us,vs,ps.secretKey,we.xSeed);R=await w.unwrapDek(gs,bs)}}}catch{R=null}if(!R){let E=L?L.parseCode(O):null,D=/^[0-9a-fA-F]{64}$/.test(O);if(B&&(E||D)){let q;if(E){let ee=await S("/api/v1/config").catch(()=>({}));q=(await L.deriveCaseKeys(E,ee&&ee.case_code_salt||"")).kek}else q=await w.deriveKek(w.hexToBytes(O.toLowerCase()));R=await w.unwrapDek(q,w.hexToBytes(B.wrapped_dek))}else{if(N)throw new Error("unlock failed");P("This case opens only with the reporter's 7-word case code. Check the code and try again.",!0);return}}b=R,e._dek=b;for(let E of n)if(!(!E.aad||E._plaintext)&&!(E.burn_after_read&&E.sender_type==="reporter"&&!E.consumed_at))try{let D=w.parseObjectAad(w.hexToBytes(E.aad));if(!D){E._plaintext=null;continue}let q=await w.decryptObject(b,D.purpose,D.objectId,w.hexToBytes(E.ciphertext),w.hexToBytes(E.nonce),w.hexToBytes(E.tag),D.version);E._plaintext=w.toUtf8(q)}catch{E._plaintext=null}k(),g&&(g.hidden=!0),U(!0),T(),a.toast("Conversation decrypted.","success")}catch(L){let R=L&&L.status?a.errText(L,"The case could not be unlocked. Try again."):!N&&B?"This case opens only with the reporter's 7-word case code. Check the code and try again.":"That password or case code didn't unlock this case.";P(R,!0)}}),m){let A=async I=>{if(o){a.toast("The demo account is view-only.","error");return}if(!b){a.toast("Unlock the conversation first.","error");return}let N=(l.value||"").trim();if(!N)return;m.disabled=!0;let B=s.querySelector("#inv-burn");B&&(B.disabled=!0);try{let L="msg-"+w.uuid(),R=await w.encryptObject(b,"message",L,w.toBytes(N)),E=w.bytesToHex(w.objectAad("message",L)),D=new FormData;D.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:w.bytesToHex(R.nonce),tag:w.bytesToHex(R.tag),aad:E,ciphertext:w.bytesToHex(R.ciphertext),crypto_version:1})),D.append("burn_after_read",String(I));let q=await S(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages`,{method:"POST",body:D});n.push({message_id:q.message_id,sender_type:"investigator",ciphertext:w.bytesToHex(R.ciphertext),nonce:w.bytesToHex(R.nonce),tag:w.bytesToHex(R.tag),aad:E,crypto_version:1,burn_after_read:I,consumed_at:null,created_at:q.created_at,_plaintext:N}),k(),typeof i=="function"&&i(),l.value="",I&&a.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),a.toast(I?"Sent as burn-on-read.":"Message sent.","success")}catch(L){L&&(L.status===401||L.detail?.includes("Session")||L.detail?.includes("session"))?a.toast("Session expired. Refresh the page and log in again.","error"):a.toast(a.errText(L,"Failed to send message."),"error")}finally{b&&U(!0)}};m.addEventListener("click",()=>A(!1));let O=s.querySelector("#inv-burn");O&&O.addEventListener("click",()=>{if(o){a.toast("The demo account is view-only.","error");return}if(!b){a.toast("Unlock the conversation first.","error");return}if(!(l.value||"").trim()){a.toast("Write a message first.","error");return}let{overlay:N,close:B}=a.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${a.icon("flame")} Confirm burn-on-read</button>
              </div>`);N.querySelector("[data-confirm-burn]").addEventListener("click",()=>{B(),A(!0)}),N.querySelectorAll("[data-dlg-close]").forEach(L=>L.addEventListener("click",()=>B()))}),l.addEventListener("keydown",I=>{I.key==="Enter"&&(I.ctrlKey||I.metaKey)&&(I.preventDefault(),A(!1))})}}}function ze(s,e){let i=e.evidence||[];s.innerHTML=`
      <div class="card card-pad">
        <div class="alert alert-info alert-spaced">
          <span class="icon">${a.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Encrypted evidence</span>
            <span>Files are encrypted on the reporter's device. Unlock the case on the Conversation tab with your password or the reporter's case code to decrypt a file in your browser. You can also download the sealed ciphertext copy.</span>
          </div>
        </div>
        <div class="evidence-grid">
          ${i.length?i.map(n=>`
            <button type="button" class="card card-clickable ev-item ev-item-btn" data-evidence="${d(n.evidence_id)}" data-searchable>
              <span class="row">
                <span class="file-icon">${a.icon("file")}</span>
                <span class="file-meta">
                  <span class="file-name">${d(ue(n.content_type))} \xB7 ${d(String(n.evidence_id||"").slice(0,8))}</span>
                  <span class="file-info"><span>${Y(n.original_size)} original</span><span>${Y(n.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>${n.available===!1?"This file is no longer stored on this server":`Uploaded ${a.timeAgo(n.created_at)} \xB7 sealed`}</span></span>
            </button>`).join(""):M(a.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,s.querySelectorAll(".ev-item").forEach(n=>n.addEventListener("click",async()=>{let r=n.dataset.evidence,o=i.find(g=>String(g.evidence_id)===r);if(!o)return;let{overlay:u,close:b}=a.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Type</span><span class="kv-value">${d(ue(o.content_type))}</span></div>
            <div class="kv-row"><span class="kv-label">Evidence ID</span><span class="kv-value mono">${d(o.evidence_id)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${Y(o.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Sealed size</span><span class="kv-value">${Y(o.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${d(o.content_type||"application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${a.formatDateTime(o.created_at)}</span></div>
            <div class="kv-row"><span class="kv-label">Vault object</span><span class="kv-value mono">${d(o.object_key||"\u2014")}</span></div>
          </div>
          ${o.available===!1?`<p class="field-hint mt-4">${a.icon("alert")} This file is no longer stored on this server</p>`:e._dek?"":`<p class="field-hint mt-4">${a.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download"${o.available===!1?" disabled":""}>${a.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${a.icon("lock")} Decrypt &amp; view</button>
        </div>`);u.querySelectorAll("[data-dlg-close]").forEach(g=>g.addEventListener("click",()=>b()));let h=u.querySelector("#ev-download"),k=h.innerHTML;h.addEventListener("click",async()=>{if(o.available!==!1){h.disabled=!0,h.textContent="Downloading\u2026";try{let g=await S(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(r)}`),v=g.encrypted_data&&g.encrypted_data.match(/.{1,2}/g)||[],t=new Uint8Array(v.map(_=>parseInt(_,16))),c=new Blob([t],{type:"application/octet-stream"}),p=document.createElement("a"),l=URL.createObjectURL(c);p.href=l;let m=(o.object_key||"evidence").split("/").pop();p.download=m.endsWith(".enc")?m:m+".enc",document.body.appendChild(p),p.click(),p.remove(),setTimeout(()=>URL.revokeObjectURL(l),5e3),a.toast("Sealed ciphertext copy downloaded.","success")}catch(g){a.toast(a.errText(g,"Download failed."),"error")}finally{h.disabled=!1,h.innerHTML=j(k)}}});let f=u.querySelector("#ev-decrypt");if(e._dek&&o.available!==!1){f.disabled=!1;let g=f.innerHTML;f.addEventListener("click",async()=>{f.disabled=!0,f.textContent="Decrypting\u2026";try{let v=await S(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(r)}`),t=v.crypto_metadata;if(typeof t=="string")try{t=JSON.parse(t)}catch{t={}}t=t||{};let c=t.file_id||t.object_key||o.object_key||"";if(!c)throw new Error("Evidence object id missing from metadata");let p=await w.decryptFileAny(e._dek,c,w.hexToBytes(v.encrypted_data)),l=Je(o.content_type);l===".bin"&&(l=We(p));let m="veildrop-evidence-"+r.slice(0,8)+l;Ge(p,m,o.content_type||"application/octet-stream"),a.toast("Evidence decrypted and downloaded.","success")}catch(v){a.toast(a.errText(v,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{f.disabled=!1,f.innerHTML=j(g)}})}}))}function Je(s){if(!s)return".bin";let e={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(e[s])return e[s];let i=s.split("/");return i.length===2&&i[0]==="image"?"."+i[1]:".bin"}function We(s){let e=s||[];if(e.length>=5&&e[0]===37&&e[1]===80&&e[2]===68&&e[3]===70&&e[4]===45)return".pdf";if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return".jpg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return".png";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return".gif";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return".webp";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===65&&e[10]===86&&e[11]===69)return".wav";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===65&&e[9]===86&&e[10]===73&&e[11]===32)return".avi";if(e.length>=8&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112)return".mp4";if(e.length>=10&&e[0]===73&&e[1]===68&&e[2]===51&&(e[3]===2||e[3]===3||e[3]===4))return".mp3";if(e.length>=4&&e[0]===102&&e[1]===76&&e[2]===97&&e[3]===67)return".flac";if(e.length>=27&&e[0]===79&&e[1]===103&&e[2]===103&&e[3]===83&&e[4]===0)return".ogg";if(e.length>=4&&e[0]===26&&e[1]===69&&e[2]===223&&e[3]===163)return".webm";if(e.length>=4&&e[0]===80&&e[1]===75&&(e[2]===3||e[2]===5||e[2]===7)&&(e[3]===4||e[3]===6||e[3]===8)){let r=new TextDecoder("utf-8",{fatal:!1}).decode(e.subarray(0,Math.min(e.length,65536)));return r.includes("word/")?".docx":r.includes("xl/")?".xlsx":r.includes("ppt/")?".pptx":".zip"}if(e.length>=4&&e[0]===82&&e[1]===97&&e[2]===114&&e[3]===33)return".rar";if(e.length>=6&&e[0]===55&&e[1]===122&&e[2]===188&&e[3]===175&&e[4]===39&&e[5]===28)return".7z";if(e.length>=2&&e[0]===31&&e[1]===139)return".gz";if(e.length>=14&&e[0]===66&&e[1]===77&&e[6]===0&&e[7]===0&&e[8]===0&&e[9]===0)return".bmp";if(e.length>=4&&(e[0]===73&&e[1]===73&&e[2]===42&&e[3]===0||e[0]===77&&e[1]===77&&e[2]===0&&e[3]===42))return".tif";let i=e.subarray(0,Math.min(e.length,4096)),n=i.length>0;for(let r=0;r<i.length;r++){let o=i[r];if(o===0||o<9||o>13&&o<32){n=!1;break}}if(n)try{return new TextDecoder("utf-8",{fatal:!0}).decode(i),".txt"}catch{}return".bin"}function Ge(s,e,i){let n=new Blob([s],{type:i}),r=URL.createObjectURL(n),o=document.createElement("a");o.href=r,o.download=e,document.body.appendChild(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(r),5e3)}function Qe(s,e){s.innerHTML=`
      <div class="grid g2">
        <div class="card">
          <div class="card-header"><h2>Envelope</h2><span class="sec-badge ${e.envelope?"verified":""}">${e.envelope?a.icon("check")+" Issued":a.icon("alert")+" Not issued"}</span></div>
          <div class="card-body">
            ${e.envelope?`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Algorithm</span><span class="kv-value mono">${d(e.envelope.algorithm)}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value mono">v${e.envelope.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Wrapped DEK</span><span class="kv-value mono">${d(String(e.envelope.wrapped_dek||"").slice(0,24))}\u2026</span></div>
                <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${e.crypto_version}</span></div>
              </div>
              <p class="field-hint mt-4">${a.icon("lock")} Your envelope lets you unwrap the case data key in your browser using your password or the reporter's case code. Enter it on the Conversation tab to decrypt messages.</p>`:`
              <p class="field-hint">No envelope has been issued to you for this case yet. Ask a security admin to assign you to the case.</p>`}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2>Handling</h2><span class="sec-badge verified">${a.icon("shield")} Sealed</span></div>
          <div class="card-body">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Storage</span><span class="kv-value">Ciphertext only</span></div>
              <div class="kv-row"><span class="kv-label">Reporter meta</span><span class="kv-value">${e.reporter_meta?d(JSON.stringify(e.reporter_meta)):"None"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(e.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(e.evidence||[]).length}</span></div>
            </div>
          </div>
        </div>
      </div>`}async function Ze(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=await S("/api/v1/investigator/policy")}catch(n){if(n.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load policy",d(a.errText(n,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i=e.crypto_active_suite||Oe[e.crypto_active_version]||"crypto suite v"+e.crypto_active_version;s.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Security</h1><p class="page-sub">Operational policy served by the vault.</p></div></div>

        <div class="posture">
          <span class="posture-icon">${a.icon("shield")}</span>
          <div>
            <h2>Vault-managed policy</h2>
            <p>Session, retention, crypto, and upload limits for this workspace.</p>
          </div>
          <div class="posture-meta">
            <div class="posture-stat"><strong>v${e.crypto_active_version}</strong><span>crypto version</span></div>
            <div class="posture-stat"><strong>${e.session_expire_minutes}m</strong><span>session expiry</span></div>
            <div class="posture-stat"><strong>${e.session_idle_minutes}m</strong><span>idle timeout</span></div>
          </div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Envelope policy</h2><span class="sec-badge verified">${a.icon("check")} Active</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Active crypto version</span><span class="kv-value mono">v${e.crypto_active_version}</span></div>
                <div class="kv-row"><span class="kv-label">Active suite</span><span class="kv-value mono">${d(i)}</span></div>
                <div class="kv-row"><span class="kv-label">Default retention</span><span class="kv-value">${e.retention.default_case_ttl_days} days</span></div>
                <div class="kv-row"><span class="kv-label">Max retention</span><span class="kv-value">${e.retention.max_case_ttl_days} days</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Sessions</h2><span class="sec-badge verified">${a.icon("check")} Server-validated</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Expiration</span><span class="kv-value">${e.session_expire_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Idle timeout</span><span class="kv-value">${e.session_idle_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">${d(De(e.argon2))}</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Upload limits</h2><span class="sec-badge verified">${a.icon("check")} Enforced</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Max file size</span><span class="kv-value">${Y(e.limits.max_upload_size)}</span></div>
                <div class="kv-row"><span class="kv-label">Max files per case</span><span class="kv-value">${e.limits.max_files_per_case}</span></div>
                <div class="kv-row"><span class="kv-label">Case creation rate</span><span class="kv-value">${e.rate_limits.case_creation_per_min} / min</span></div>
                <div class="kv-row"><span class="kv-label">Auth attempts</span><span class="kv-value">${e.rate_limits.auth_per_min} / min per IP</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Passkey enrollment</h2><span class="badge badge-success">In Settings</span></div>
            <div class="card-body stack-sm">
              <p class="field-hint">Add your passkey in Settings. Password sign-in stays as recovery.</p>
              <div><a class="btn btn-secondary" href="#/investigator/settings">Open settings</a></div>
            </div>
          </div>
        </div>
      </div>`}let W={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function Xe(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await S("/api/v1/investigator/audit?limit=200")).events||[]).filter(u=>u.event_id)}catch(o){if(o.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load the audit log",d(a.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i="all",n=[...new Set(e.map(o=>o.event_type))].sort(),r=()=>{let o=e.slice();i!=="all"&&(o=o.filter(u=>u.severity===i)),s.querySelectorAll(".filter-chip").forEach(u=>{u.setAttribute("aria-pressed",String(u.dataset.value===i))}),s.querySelector("#audit-count").textContent=`${o.length} events`,s.querySelector("#audit-tbody").innerHTML=o.map(u=>{let b=W[u.severity]||W.info,h=u.event_hash?String(u.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${d(u.event_id)}">
            <td data-label="Time" class="cell-secondary">${a.formatDateTime(u.created_at)}</td>
            <td data-label="Severity"><span class="badge ${b.cls}"><span class="dot"></span> ${b.label}</span></td>
            <td data-label="Event"><span class="mono">${d(u.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${d(u.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${d(u.investigator_id?u.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${d(h)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${d(u.event_id)}" aria-label="Open event ${d(u.event_type)}">${a.icon("arrow")}</button>
            </td>
          </tr>`}).join("")||`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${a.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`,s.querySelectorAll("[data-audit]").forEach(u=>u.addEventListener("click",b=>{if(b.target.closest("button, a"))return;let h=e.find(k=>String(k.event_id)===u.dataset.audit);h&&me(h)})),s.querySelectorAll("[data-audit-open]").forEach(u=>u.addEventListener("click",b=>{b.stopPropagation();let h=e.find(k=>String(k.event_id)===u.dataset.auditOpen);h&&me(h)}))};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${a.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(W).map(([o,u])=>`<button class="filter-chip" data-value="${o}" aria-pressed="false">${u.label}</button>`).join("")}
            </div>
            <div class="row">
              <span class="badge badge-outline" id="audit-count"></span>
            </div>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Time</th><th>Severity</th><th>Event</th><th>Target</th><th>Actor</th><th>Hash</th><th class="table-actions">Details</th></tr></thead>
              <tbody id="audit-tbody"></tbody>
            </table>
          </div>
          <div class="card-foot">
            <span class="row row-tight">${a.icon("lock")} Each event carries a SHA-256 content hash</span>
          </div>
        </div>
      </div>`,s.querySelectorAll(".filter-chip").forEach(o=>o.addEventListener("click",()=>{i=o.dataset.value,r()})),s.querySelector('[data-action="export"]').addEventListener("click",()=>{let o="timestamp,severity,event_type,case_id,investigator_id,event_hash",u=e.map(f=>[f.created_at,f.severity,f.event_type,f.case_id||"",f.investigator_id||"",f.event_hash||""].map(g=>'"'+String(g??"").replace(/"/g,'""')+'"').join(",")),b=new Blob([o+`
`+u.join(`
`)],{type:"text/csv"}),h=document.createElement("a"),k=URL.createObjectURL(b);h.href=k,h.download="veildrop-audit.csv",document.body.appendChild(h),h.click(),h.remove(),setTimeout(()=>URL.revokeObjectURL(k),5e3),a.toast("Audit export downloaded.","success")}),r()}function me(s){let e=W[s.severity]||W.info,{drawer:i,close:n}=a.openDrawer(`
      <div class="drawer-head">
        <div>
          <span class="badge ${e.cls}"><span class="dot"></span> ${e.label}</span>
          <span class="badge badge-outline mono">${d(String(s.event_type))}</span>
        </div>
        <button class="btn-icon" data-drawer-close aria-label="Close">${a.icon("x")}</button>
      </div>
      <div class="drawer-body">
        <h2>${d(s.event_type)}</h2>
        <p class="page-sub mb-6">Tamper-evident security event recorded by the vault.</p>
        <div class="kv">
          <div class="kv-row"><span class="kv-label">Event ID</span><span class="kv-value mono">${d(s.event_id)}</span></div>
          <div class="kv-row"><span class="kv-label">Severity</span><span class="kv-value">${d(s.severity)}</span></div>
          <div class="kv-row"><span class="kv-label">Case</span><span class="kv-value mono">${d(s.case_id||"\u2014")}</span></div>
          <div class="kv-row"><span class="kv-label">Investigator</span><span class="kv-value mono">${d(s.investigator_id||"system")}</span></div>
          <div class="kv-row"><span class="kv-label">Timestamp</span><span class="kv-value">${a.formatDateTime(s.created_at)}</span></div>
          <div class="kv-row"><span class="kv-label">Content hash</span><span class="kv-value mono">${d(s.event_hash||"\u2014")}</span></div>
          ${s.details?`<div class="kv-row"><span class="kv-label">Details</span><span class="kv-value mono">${d(JSON.stringify(s.details))}</span></div>`:""}
        </div>
      </div>
      <div class="drawer-foot">
        <button class="btn btn-ghost" data-drawer-close>Close</button>
      </div>`);i.querySelectorAll("[data-drawer-close]").forEach(r=>r.addEventListener("click",()=>n()))}function es(s){let e=`
      <div class="dialog-header">
        <h2>Assign investigator</h2>
        <button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button>
      </div>
      <div class="dialog-body stack">
        <div class="alert alert-info">
          <span class="icon">${a.icon("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Assign by investigator ID</span>
            <span>Paste the recipient's investigator ID. Assigning shares a copy of the case envelope with them.</span>
          </div>
        </div>
        <div class="field">
          <label class="label" for="assign-id">Investigator ID</label>
          <input type="text" class="input mono" id="assign-id" placeholder="00000000-0000-0000-0000-000000000000" autocomplete="off" spellcheck="false" />
          <span class="field-hint">Your own ID is <span class="mono">${d(x&&x.investigator_id||"unknown")}</span>.</span>
        </div>
        <div class="field">
          <label class="label" for="assign-perm">Permission</label>
          <select class="select" id="assign-perm">
            <option value="read">Read</option>
            <option value="write" selected>Read + Respond</option>
            <option value="admin">Case Admin</option>
          </select>
        </div>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-secondary" data-dlg-close>Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-assign">Assign</button>
      </div>
    `,{overlay:i,close:n}=a.openDialog(e);i.querySelectorAll("[data-dlg-close]").forEach(o=>o.addEventListener("click",()=>n()));let r=i.querySelector("#btn-confirm-assign");r.addEventListener("click",async()=>{let o=i.querySelector("#assign-id").value.trim(),u=i.querySelector("#assign-perm").value;if(!o){a.toast("Enter an investigator ID.","error");return}let b=r.innerHTML;a.setLoading(r,!0),r.textContent="Assigning\u2026";try{await S("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:s.case_id,investigator_id:o,permission:u})}),n(),a.toast("Investigator assigned to this case.","success")}catch(h){a.setLoading(r,!1),r.innerHTML=j(b),h.status===403?a.toast("Your role can't assign cases. A security admin is required.","error"):a.toast(a.errText(h,"Assignment failed."),"error")}})}async function ss(s){let e=Z(),i=!!x.is_demo,n=[],r=!1,o=!1,u=i?`
      <div class="alert alert-info" id="demo-lock-note" role="status">
        <span class="icon">${a.icon("lock")}</span>
        <div class="alert-body">
          <span class="alert-title">Demo account: settings are locked</span>
          <span>This shared demo account is read-only. Passkeys, keys and account settings cannot be changed here.</span>
        </div>
      </div>`:"";s.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Settings</h1><p class="page-sub">Your session and profile.</p></div></div>
        ${u}
        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Profile</h2></div>
            <div class="card-body stack-sm">
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${d(x.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${d((x.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${d(x.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${x.expires_at?d(a.formatDateTime(x.expires_at)):"\u2014"}" disabled /></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Security</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Passkey</strong><div class="field-hint">${a.icon("shield")} Sign in with your device</div></div>
                <span class="badge ${e?"badge-success":"badge-outline"}" id="passkey-support-badge">${e?"Available":"Unavailable"}</span>
              </div>
              <p class="field-hint" id="passkey-hint">${e?"Add a passkey on this device. Your password stays as recovery.":"This browser does not support passkeys. Use your password to sign in."}</p>
              <div class="passkey-list" id="passkey-list"></div>
              <div><button class="btn btn-primary" type="button" id="passkey-enroll" ${e&&!i?"":"disabled"}>Add passkey</button></div>
              ${i?'<p class="field-hint" id="passkey-lock-reason">Locked on the shared demo account.</p>':""}
              <p class="field-hint" id="passkey-status" role="status" aria-live="polite"></p>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Recipient keys</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Post-quantum identity</strong><div class="field-hint">${a.icon("shield")} ML-KEM-768 + ML-DSA-65</div></div>
                <span class="badge badge-outline" id="recipient-key-badge">Checking.</span>
              </div>
              <p class="field-hint">Generate hybrid keys on this device. Private seeds stay wrapped in your browser; the vault stores public keys signed by the org root.</p>
              <form id="s-recipient-key-form" novalidate>
                <input class="sr-only" type="text" id="s-recipient-username" name="username" autocomplete="username" value="${d(x.username||"")}" readonly tabindex="-1" aria-label="Handle" />
                <div class="field">
                  <label for="s-recipient-password">Your password (wraps private seeds)</label>
                  <input class="input" id="s-recipient-password" type="password" autocomplete="current-password" aria-describedby="s-recipient-password-hint" ${i?"disabled":""} />
                  <p class="field-hint" id="s-recipient-password-hint">Used only in this browser to wrap your private seeds. It is not saved.</p>
                </div>
              </form>
              <div><button class="btn btn-primary" type="button" id="recipient-key-register" ${i?"disabled":""}>Register PQ keys</button></div>
              ${i?'<p class="field-hint" id="recipient-key-lock-reason">Locked on the shared demo account.</p>':""}
              <p class="field-hint" id="recipient-key-status" role="status" aria-live="polite"></p>
            </div>
          </div>
        </div>
      </div>`;let b=()=>{let l=s.querySelector("#passkey-support-badge"),m=s.querySelector("#passkey-list"),_=s.querySelector("#passkey-enroll");if(l&&(n.length?(l.textContent="Registered ("+n.length+")",l.className="badge badge-success"):e?r&&(l.textContent="None",l.className="badge badge-outline"):(l.textContent="Unsupported",l.className="badge badge-outline")),_&&(_.textContent=n.length?"Add another passkey":"Add passkey"),!!m){if(!r){m.innerHTML="";return}if(!n.length){m.innerHTML='<p class="field-hint">No passkeys registered for this account yet.</p>';return}m.innerHTML=V`
        ${n.map($=>V`
        <div class="passkey-row" data-passkey-id="${$.id}">
          <div class="passkey-meta">
            <strong>${Ie($)}</strong>
            <span class="field-hint">Added ${$.created_at?a.formatDate($.created_at):"-"} \u00b7 ${$.last_used_at?"last used "+a.timeAgo($.last_used_at):"never used"}</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-remove-passkey="${$.id}" aria-label="Remove this passkey"${j(i?' disabled title="Locked on the shared demo account."':"")}>${j(a.icon("trash"))} Remove</button>
        </div>`)}`,m.querySelectorAll("[data-remove-passkey]").forEach($=>$.addEventListener("click",()=>k($.dataset.removePasskey)))}},h=async()=>{try{let l=await S("/api/v1/investigator/passkeys");n=l&&l.passkeys||[],r=!0,b()}catch(l){if(l.status===401){H();return}}},k=l=>{let{overlay:m,close:_}=a.openDialog(`
        <div class="dialog-header"><h2>Remove this passkey?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body"><p>This passkey will no longer sign in to your account. Your password still works as recovery.</p></div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-danger" id="pk-remove-confirm">${a.icon("trash")} Remove passkey</button>
        </div>`);m.querySelectorAll("[data-dlg-close]").forEach($=>$.addEventListener("click",()=>_())),m.querySelector("#pk-remove-confirm").addEventListener("click",async()=>{_();try{await S("/api/v1/investigator/passkeys/"+encodeURIComponent(l),{method:"DELETE"}),a.toast("Passkey removed.","success"),await h()}catch($){if($.status===401){H();return}a.toast(a.errText($,"Could not remove the passkey."),"error")}})},f=()=>{let l=s.querySelector("#recipient-key-badge"),m=s.querySelector("#recipient-key-register");l&&(o?(l.textContent="Registered",l.className="badge badge-success"):(l.textContent="Not registered",l.className="badge badge-outline")),m&&!i&&(m.textContent=o?"Replace PQ keys":"Register PQ keys",m.className=o?"btn btn-danger":"btn btn-primary")},g=async()=>{try{let l=await S("/api/v1/investigator/keys/recipient");o=!!(l&&l.key),f()}catch(l){if(l.status===401){H();return}let m=s.querySelector("#recipient-key-badge");m&&(m.textContent="Unavailable",m.className="badge badge-outline")}},v=()=>{o=!0,f()};te=h;let t=s.querySelector("#passkey-enroll");t&&t.addEventListener("click",()=>Te(t));let c=s.querySelector("#s-recipient-key-form");c&&c.addEventListener("submit",l=>l.preventDefault());let p=s.querySelector("#recipient-key-register");p&&p.addEventListener("click",()=>{if(i)return;let l=s.querySelector("#s-recipient-password");ae=l?l.value:"",o?Ce(p,v):pe(p,!1,v)}),b(),await Promise.all([h(),g()])}return{renderLogin:Pe,renderShell:Me,renderPage:ye}})();
