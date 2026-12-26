import{a as Se,b as ms,c as ks}from"./chunk-4CQ3HYZW.js";var xs=Se(ms());var $s=Se(ks());window.VeilInvestigator=(()=>{let a=window.VeilUI,w=window.VeilCrypto,{html:V,raw:B}=window.VeilHTML,Te="",te="veildrop-investigator",_=null;function Ce(s){let e={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username,is_demo:!!s.is_demo};try{sessionStorage.setItem(te,JSON.stringify(e))}catch{}}function pe(){try{return JSON.parse(sessionStorage.getItem(te)||"null")}catch{return null}}async function T(s,e={}){let i=Object.assign({},e.headers||{}),n=await fetch(Te+s,Object.assign({},e,{headers:i,credentials:"same-origin"})),o=null;try{o=await n.json()}catch{}if(!n.ok){let r=new Error(o&&o.detail||"HTTP "+n.status);throw r.status=n.status,r.detail=o&&o.detail,r}return o}function H(){_=null;try{sessionStorage.removeItem(te)}catch{}window.location.hash="#/investigator/login"}function Q(s){let e=String(s||"").replace(/-/g,"+").replace(/_/g,"/"),i=e+"=".repeat((4-e.length%4)%4),n=atob(i),o=new Uint8Array(n.length);for(let r=0;r<n.length;r++)o[r]=n.charCodeAt(r);return o}function K(s){let e=new Uint8Array(s),i="";return e.forEach(n=>{i+=String.fromCharCode(n)}),btoa(i).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Z(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function ve(s,e){let i=Object.assign({},s,{challenge:Q(s.challenge)});return e?(s.user&&(i.user=Object.assign({},s.user,{id:Q(s.user.id)})),i.excludeCredentials=(s.excludeCredentials||[]).map(n=>Object.assign({},n,{id:Q(n.id)}))):i.allowCredentials=(s.allowCredentials||[]).map(n=>Object.assign({},n,{id:Q(n.id)})),i}function ue(s){if(s&&typeof s.toJSON=="function")try{return s.toJSON()}catch{}let e=null;try{e=s.getTransports?s.getTransports():null}catch{}let i={clientDataJSON:K(s.response.clientDataJSON)};return s.response.attestationObject&&(i.attestationObject=K(s.response.attestationObject)),s.response.authenticatorData&&(i.authenticatorData=K(s.response.authenticatorData)),s.response.signature&&(i.signature=K(s.response.signature)),i.userHandle=s.response.userHandle?K(s.response.userHandle):null,{id:s.id||K(s.rawId),rawId:K(s.rawId),type:s.type,transports:e,response:i}}function ge(s){_={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username,is_demo:!!s.is_demo},Ce(_),window.location.hash="#/investigator/overview"}async function Ee(s){if(!Z()){a.toast("This browser does not support passkeys. Use password sign-in.","error");return}a.setLoading(s,!0);try{let e=await T("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),i=await navigator.credentials.get({publicKey:ve(e,!1)});if(!i)throw new Error("Passkey sign-in was cancelled.");let n=await T("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:ue(i)})});ge(n)}catch(e){a.setLoading(s,!1),a.toast(a.errText(e,"Passkey sign-in failed. Use password sign-in."),"error")}}async function Le(s){let e=document.querySelector("#passkey-status"),i=n=>{e&&(e.textContent=n)};if(_&&_.is_demo){i("Locked on the shared demo account.");return}if(!Z()){i("This browser does not support passkeys.");return}a.setLoading(s,!0);try{let n=await T("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),o=await navigator.credentials.create({publicKey:ve(n,!0)});if(!o)throw new Error("Passkey setup was cancelled.");await T("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:ue(o)})}),i("Passkey added. You can sign in with it next time. Your password still works as recovery."),a.toast("Passkey added.","success"),typeof re=="function"&&await re()}catch(n){i("Passkey setup failed. You can try again."),a.toast(a.errText(n,"Passkey setup failed."),"error")}finally{a.setLoading(s,!1)}}function Ae(s,e){let{overlay:i,close:n}=a.openDialog(`
      <div class="dialog-header"><h2>Replace your PQ keys?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
      <div class="dialog-body stack-sm">
        <p>Your current recipient key is retired. Cases already sealed to it can only be opened with the recovery seed you saved when you registered it.</p>
        <p>A new key pair is generated on this device and signed by the org root.</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-ghost" data-dlg-close>Cancel</button>
        <button class="btn btn-danger" id="rk-replace-confirm">${a.icon("alert")} Replace PQ keys</button>
      </div>`);i.querySelectorAll("[data-dlg-close]").forEach(o=>o.addEventListener("click",()=>n())),i.querySelector("#rk-replace-confirm").addEventListener("click",()=>{n(),be(s,!0,e)})}async function be(s,e,i){let n=document.querySelector("#recipient-key-status"),o=g=>{n&&(n.textContent=g)};if(_&&_.is_demo){o("Locked on the shared demo account.");return}let r=window.VeilPQ,u=window.VeilCrypto;if(!r||!u){o("Post-quantum module unavailable.");return}if(!ie){o("Enter your password to wrap your private keys.");return}a.setLoading(s,!0);try{let g=await fetch("/api/v1/config"),h=g.ok?await g.json():{},k=r.generateRecipientKeyMaterial(r.RECIPIENT_ALGORITHM_V2),f=await r.deriveSecretWrapKey(ie,h.case_code_salt||"",_.investigator_id),b=await u.aesGcmEncrypt(f,r.packPrivateSeeds(k),u.toBytes("veildrop-recipient-seeds|v1")),v=u.bytesToHex(ye(ye(b.nonce,b.ciphertext),b.tag)),t=await T("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:u.bytesToHex(k.kemPublicKey),mldsa_public_key:u.bytesToHex(k.dsaPublicKey),x25519_public_key:u.bytesToHex(k.xPublicKey),wrapped_private_key:v,algorithm:k.algorithm,replace_existing:!!e})});o("Registered. The org root signed your public keys ("+(t.algorithm||"")+")."),a.toast(e?"Recipient PQ keys replaced.":"Recipient PQ keys registered.","success"),typeof i=="function"&&i()}catch(g){if(g.status===401){H();return}if(g.status===409){o(a.errText(g,"A recipient key is already registered.")),a.toast(a.errText(g,"A recipient key is already registered."),"warning"),typeof i=="function"&&i();return}o("Registration failed. "+a.errText(g,"Try again.")),a.toast(a.errText(g,"Recipient key registration failed."),"error")}finally{a.setLoading(s,!1)}}function ye(s,e){let i=new Uint8Array(s.length+e.length);return i.set(s,0),i.set(e,s.length),i}function ne(s){let e=new Error(s);return e.security=!0,e}let ie="",re=null;function Y(s){return s>=1024*1024?(s/(1024*1024)).toFixed(1)+" MB":s>=1024?Math.round(s/1024)+" KB":(s||0)+" B"}function he(s){return!s||s==="application/octet-stream"?"File":s.includes("pdf")?"PDF":s.includes("spreadsheet")||s.includes("excel")||s.includes("csv")?"Spreadsheet":s.includes("image")?"Image":s.includes("zip")||s.includes("archive")?"Archive":s.includes("json")||s.includes("text")?"Text":s.split("/").pop().toUpperCase()}function Ie(s){return!s||!s.status?"The vault could not be reached. Check your connection and try again.":s.status===401||s.status===403?"That handle and password don't match.":s.status===429?"Too many attempts. Wait a moment and try again.":s.status===400||s.status===422?"Check your handle and password and try again.":s.status>=500?"The vault had a problem. Try again in a moment.":"Sign-in failed. Try again."}let qe={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function F(s){return qe[s]||s||"Unknown"}function X(s){return s==="open"||s==="under_review"?"badge-success":s==="closed"||s==="expired"?"badge-outline":"badge-info"}function z(s){return s.reporter_meta&&s.reporter_meta.category||"Uncategorized"}let Oe=["security_admin"];function fe(){return!!_&&Oe.includes(_.role)}function Re(s){return s.envelope_known?s.envelope?"Sealed":s.envelope_any?"Not sealed to you":"None issued":'<span title="Not reported by the case listing">-</span>'}function De(s){let e=Number(s&&s.memory_cost)||0,i=e>=1024?Math.round(e/1024)+" MiB":e+" KiB";return"argon2id \xB7 t="+(s?s.time_cost:"?")+" m="+i+" p="+(s?s.parallelism:"?")}let Pe={1:"hpke-dhkem-x25519-hkdf-sha256-aes256gcm",2:"hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm"};function He(s){let e=(s&&s.transports?s.transports:[]).filter(Boolean).join(", ");return"Device passkey"+(e?" ("+e+")":"")}function d(s){return a.esc(s)}function M(s,e,i){let n=/Couldn't/i.test(e)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${s}</div><h2>${e}</h2><p>${i}</p>${n}</section>`}let me=!1;function Me(){me||(me=!0,document.addEventListener("click",s=>{s.target.closest("[data-retry]")&&window.location.reload()}))}function Ue(s){_=pe();let e=window.VeilConfig||{},i=e.demoViewer&&e.demoViewer.username&&e.demoViewer.password?e.demoViewer:null;s.innerHTML=`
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
      </div>`,a.secretToggles(s);let n=s.querySelector("#login-form"),o=n.querySelector("#i-username"),r=n.querySelector("#i-password"),u=n.querySelector('button[type="submit"]'),g=s.querySelector("#login-error"),h=s.querySelector("#login-error-text"),k=c=>{c.closest(".field").classList.remove("invalid"),c.setAttribute("aria-invalid","false");let p=c.closest(".field").querySelector(".field-error");p&&(p.textContent="")},f=(c,p)=>{c.closest(".field").classList.add("invalid"),c.setAttribute("aria-invalid","true");let l=c.closest(".field").querySelector(".field-error");l&&(l.textContent=p)},b=()=>{g&&g.classList.add("hidden"),h&&(h.textContent="")},v=c=>{g&&h&&(h.textContent=c,g.classList.remove("hidden")),a.toast(c,"error")};[o,r].forEach(c=>c.addEventListener("input",()=>{k(c),b()})),n.addEventListener("submit",async c=>{c.preventDefault();let p=o.value.trim().toLowerCase(),l=r.value.trim();k(o),k(r),b();let m=!0,$=null;if(p||(f(o,"Enter your handle."),$=o,m=!1),l||(f(r,"Enter your recovery password."),$=$||r,m=!1),!m){$&&$.focus();return}a.setLoading(u,!0),u.textContent="Signing in\u2026";try{let S=await T("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:p,password:l})});ge(S)}catch(S){a.setLoading(u,!1),u.textContent="Sign in",v(Ie(S))}});let t=s.querySelector("#passkey-login");if(t&&t.addEventListener("click",()=>Ee(t)),!Z()&&t){t.disabled=!0;let c=s.querySelector("#passkey-hint");c&&(c.textContent="This browser has no passkey support. Use password sign-in.")}}let Ne={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function Be(s,e,i){if(_=pe(),!_){window.location.hash="#/investigator/login";return}let n=(_.username||"").split(/[.\-_\s]+/).filter(Boolean).map(p=>p[0]).join("").toUpperCase().slice(0,2)||"IN";s.innerHTML=`
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(Ne).map(([p,l])=>`
              <a class="nav-item ${p===e?"active":""}" href="#/investigator/${p}"${p===e?' aria-current="page"':""}>
                ${a.icon(l.icon)} <span>${l.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${d(n)}</span>
            <div>
              <div class="t-sm t-semibold">${d(_.username||"Investigator")}</div>
              <div class="t-xs muted">${d((_.role||"investigator").replace(/_/g," ")+(_.is_demo?" \xB7 demo, read-only":""))}</div>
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
      </div>`,s.querySelector("[data-logout]").addEventListener("click",()=>{T("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),H()});let o=s.querySelector(".sidebar"),r=s.querySelector(".sidebar-backdrop"),u=s.querySelector("[data-menu-toggle]"),g=({restoreFocus:p=!1}={})=>{o.classList.remove("open"),r.classList.remove("open"),u.setAttribute("aria-expanded","false"),p&&u.focus()};u.addEventListener("click",()=>{let p=!o.classList.contains("open");if(o.classList.toggle("open",p),r.classList.toggle("open",p),u.setAttribute("aria-expanded",String(p)),p){let l=o.querySelector(".nav-item");l&&l.focus()}}),s.querySelectorAll("[data-sidebar-close], .nav-item").forEach(p=>p.addEventListener("click",()=>g())),o.addEventListener("keydown",p=>{p.key==="Escape"&&o.classList.contains("open")&&(p.preventDefault(),g({restoreFocus:!0}))}),Me();let h=s.querySelector("[data-search]"),k=s.querySelector("[data-search-count]"),f=s.querySelector("[data-search-toggle]"),b=s.querySelector(".topbar"),v=s.querySelector("#page-host"),t=()=>{let p=h.value.trim(),l=p.toLowerCase(),m=Array.from(v.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),$=(E,R)=>E.dataset.caseId||E.dataset.href||E.getAttribute("href")||"row-"+R,S=new Set(m.map((E,R)=>$(E,R))).size,U=new Set;m.forEach((E,R)=>{let A=!l||E.textContent.toLowerCase().includes(l);E.hidden=!A,A&&U.add($(E,R))});let y=U.size,L=v.querySelector(".search-empty");l&&m.length&&y===0?L||(L=document.createElement("div"),L.className="empty search-empty",L.innerHTML=V`<div class="empty-icon">${B(a.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${p}”. Clear the filter to see all cases.</p>`,v.appendChild(L)):L&&L.remove(),l&&m.length?(k.textContent=y+" of "+S+" cases",k.classList.add("show")):(k.textContent="",k.classList.remove("show"))},c=({restoreFocus:p=!1}={})=>{b.classList.remove("search-open"),f.setAttribute("aria-expanded","false"),h.value="",t(),p&&f.focus()};h.addEventListener("input",t),h.addEventListener("keydown",p=>{p.key==="Escape"&&b.classList.contains("search-open")&&(p.preventDefault(),c({restoreFocus:!0}))}),f&&f.addEventListener("click",()=>{let p=!b.classList.contains("search-open");b.classList.toggle("search-open",p),f.setAttribute("aria-expanded",String(p)),p?h.focus():c()}),new MutationObserver(t).observe(v,{childList:!0,subtree:!0}),T("/api/v1/investigator/session").catch(p=>{p.status===401&&(H(),a.toast("Your session expired. Sign in again.","warning"))}),ke(s,e,i)}function ke(s,e,i){let n=s.querySelector("#page-host");e==="overview"?je(n):e==="cases"?Ke(n):e==="critical"?Fe(n):e==="case"?ze(n,i):e==="security"?ss(n):e==="audit"?as(n):e==="settings"&&ns(n)}function oe(s){s.querySelectorAll("[data-href]").forEach(e=>e.addEventListener("click",i=>{let n=i.target.closest("[data-href]");n&&(i.target.closest("button")||i.target.closest("a")||i.target.closest("input")||n.dataset.href.startsWith("http")||(window.location.hash=n.dataset.href))}))}async function je(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await T("/api/v1/investigator/cases")).cases||[]).filter(c=>c.case_id)}catch(t){if(t.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load cases",d(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i=e.filter(t=>t.status!=="closed"&&t.status!=="expired"),n=i.filter(t=>t.status==="waiting"),o=Date.now(),r=i.filter(t=>t.expires_at&&new Date(t.expires_at).getTime()-o<=7*864e5),u=e.filter(t=>t.status==="closed"||t.status==="expired"),g=e.filter(t=>t.status!=="expired").slice().sort((t,c)=>new Date(c.created_at)-new Date(t.created_at)).slice(0,4),h=i.filter(t=>t.expires_at).sort((t,c)=>new Date(t.expires_at)-new Date(c.expires_at)).slice(0,4),k=new Date().getHours(),f=k<12?"Good morning":k<18?"Good afternoon":"Good evening",b=_.username||"Investigator",v=t=>`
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
            <h1>${f}, ${d(b)}</h1>
            <p class="page-sub">${a.formatDate(new Date)} \xB7 ${i.length} active case${i.length===1?"":"s"} assigned to you</p>
          </div>
          <div class="row">
            <button class="btn btn-secondary" data-go="/investigator/cases">${a.icon("file")} All cases</button>
          </div>
        </div>

        <div class="grid g4 metric-grid">
          <div class="card metric"><span class="metric-label">Active cases</span><span class="metric-value">${i.length}</span><span class="metric-delta">Assigned to you</span></div>
          <div class="card metric"><span class="metric-label">Awaiting action</span><span class="metric-value">${n.length}</span><span class="metric-delta">Status: waiting</span></div>
          <div class="card metric"><span class="metric-label">Expiring \u2264 7 days</span><span class="metric-value">${r.length}</span><span class="metric-delta">Review before retention</span></div>
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${u.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Recently created</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${g.length?g.map(v).join(""):M(a.icon("file"),"No cases yet","Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Expiring soonest</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${h.length?h.map(v).join(""):M(a.icon("clock"),"Nothing expiring","Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`,oe(s)}let Ve=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],G=6;async function Ke(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e,i=fe();try{if(i)try{e=((await T("/api/v1/admin/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,envelope_known:c.envelope_known===!0}))}catch(t){if(t.status!==403)throw t;i=!1}i||(e=((await T("/api/v1/investigator/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(t){if(t.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load cases",d(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n="active",o="all",r="created",u="desc",g=1,h=[...new Set(e.map(t=>z(t)))].sort(),k=()=>{let t=e.slice();n==="active"&&(t=t.filter(y=>y.status!=="closed"&&y.status!=="expired")),n==="resolved"&&(t=t.filter(y=>y.status==="closed"||y.status==="expired")),n==="unassigned"&&(t=t.filter(y=>!y.is_assigned)),o!=="all"&&(t=t.filter(y=>z(y)===o)),t.sort((y,L)=>{let E=r==="created"?"created_at":"expires_at",R=y[E]?new Date(y[E]).getTime():null,A=L[E]?new Date(L[E]).getTime():null;return R===null&&A===null?0:R===null?1:A===null?-1:u==="asc"?R-A:A-R});let c=Math.max(1,Math.ceil(t.length/G));g=Math.min(g,c);let p=t.slice((g-1)*G,g*G),l=s.querySelector("#cases-tbody"),m=u==="asc"?"\u25B2":"\u25BC";s.querySelectorAll(".th-sort").forEach(y=>{let L=y.dataset.sort===r;y.classList.toggle("sorted",L),y.querySelector(".sort-arrow").textContent=L?m:"";let E=y.closest("th");E&&E.setAttribute("aria-sort",L?u==="asc"?"ascending":"descending":"none")});let $={all:e.length,active:e.filter(y=>y.status!=="closed"&&y.status!=="expired").length,resolved:e.filter(y=>y.status==="closed"||y.status==="expired").length,unassigned:e.filter(y=>!y.is_assigned).length};s.querySelectorAll(".tab").forEach(y=>{let L=y.dataset.tab===n;y.setAttribute("aria-selected",String(L)),y.tabIndex=L?0:-1;let E=y.querySelector(".tab-count");E&&(E.textContent=$[y.dataset.tab])});let S=s.querySelector("#cases-panel");S&&S.setAttribute("aria-labelledby","cases-tab-"+n);let U=s.querySelector(".page-head .page-sub");if(U&&(U.textContent=`${$.active} active \xB7 ${$.resolved} closed or expired`),s.querySelector(".pagination-info").textContent=`${t.length?(g-1)*G+1:0}\u2013${Math.min(g*G,t.length)} of ${t.length}`,s.querySelector("#page-prev").disabled=g<=1,s.querySelector("#page-next").disabled=g>=c,!p.length){l.innerHTML=V`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${B(a.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;return}l.innerHTML=p.map(y=>`
        <tr data-href="/investigator/case/${encodeURIComponent(y.case_id)}" data-case-id="${d(y.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${d(z(y))}</div>
            <div class="mono muted">${d(y.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${X(y.status)}"><span class="dot"></span> ${d(F(y.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${d(y.permission||(y.is_assigned?"read":"unassigned"))}</td>
          <td data-label="Envelope" class="cell-secondary">${Re(y)}</td>
          <td data-label="Created" class="cell-secondary">${a.timeAgo(y.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${y.expires_at?a.formatDate(y.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${y.is_assigned?`<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(y.case_id)}" aria-label="Open case ${d(y.case_id)}">${a.icon("arrow")}</a>`:`<button class="btn btn-primary btn-xs" data-assign="${d(y.case_id)}" aria-label="Assign case ${d(y.case_id)} to me">${a.icon("plus")} Assign</button>`}
          </td>
        </tr>`).join(""),oe(s)},f={all:e.length,active:e.filter(t=>t.status!=="closed"&&t.status!=="expired").length,resolved:e.filter(t=>t.status==="closed"||t.status==="expired").length,unassigned:e.filter(t=>!t.is_assigned).length};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${f.active} active \xB7 ${f.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${a.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${Ve.map(t=>`<button class="tab" role="tab" id="cases-tab-${t.key}" aria-selected="${t.key===n}" aria-controls="cases-panel" tabindex="${t.key===n?0:-1}" data-tab="${t.key}">${t.label}<span class="tab-count">${f[t.key]}</span></button>`).join("")}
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
      </div>`;let b=(t,c)=>{if(n=t,g=1,k(),c){let p=s.querySelector("#cases-tab-"+t);p&&p.focus()}};s.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>b(t.dataset.tab,!1)));let v=s.querySelector('.tabs[role="tablist"]');v&&v.addEventListener("keydown",t=>{let c=Array.from(v.querySelectorAll('[role="tab"]')),p=c.indexOf(document.activeElement);if(p<0)return;let l=null;t.key==="ArrowRight"||t.key==="ArrowDown"?l=c[(p+1)%c.length]:t.key==="ArrowLeft"||t.key==="ArrowUp"?l=c[(p-1+c.length)%c.length]:t.key==="Home"?l=c[0]:t.key==="End"&&(l=c[c.length-1]),l&&(t.preventDefault(),b(l.dataset.tab,!0))}),s.querySelector("#case-category").addEventListener("change",t=>{o=t.target.value,g=1,k()}),s.querySelectorAll(".th-sort").forEach(t=>t.addEventListener("click",()=>{t.dataset.sort===r?u=u==="asc"?"desc":"asc":(r=t.dataset.sort,u="desc"),g=1,k()})),s.querySelector("#page-prev").addEventListener("click",()=>{g>1&&(g--,k())}),s.querySelector("#page-next").addEventListener("click",()=>{g++,k()}),s.addEventListener("click",async t=>{let c=t.target.closest("[data-assign]");if(!c)return;t.stopPropagation();let p=c.dataset.assign;c.disabled=!0,c.textContent="Assigning\u2026";try{await T("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:p,investigator_id:_.investigator_id,permission:"admin"})}),a.toast("Case assigned to you.","success");let l=e.find(m=>m.case_id===p);l&&(l.is_assigned=!0,l.permission="admin"),k()}catch(l){a.toast(a.errText(l,"Assignment failed."),"error"),c.disabled=!1,c.textContent="Assign"}}),k()}let we=7;function Ye(s){let e=[];if(s.status==="waiting"&&e.push("Awaiting your action"),s.expires_at){let i=(new Date(s.expires_at).getTime()-Date.now())/864e5;i<0?e.push("Past retention date"):i<=we&&e.push(`Expires in ${Math.max(0,Math.round(i))} day${Math.round(i)===1?"":"s"}`)}return e}async function Fe(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await T("/api/v1/investigator/cases")).cases||[]).filter(r=>r.case_id)}catch(o){if(o.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load the queue",d(a.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i=e.filter(o=>o.status!=="closed"&&o.status!=="expired").map(o=>({...o,reasons:Ye(o)})).filter(o=>o.reasons.length).sort((o,r)=>{let u=o.expires_at?new Date(o.expires_at).getTime():1/0,g=r.expires_at?new Date(r.expires_at).getTime():1/0;return u-g}),n=i.length?i.map(o=>`
        <tr data-href="/investigator/case/${encodeURIComponent(o.case_id)}" data-case-id="${d(o.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${d(z(o))}</div>
            <div class="mono muted">${d(o.case_id)}</div>
          </td>
          <td data-label="Why">${o.reasons.map(r=>`<span class="badge badge-warning"><span class="dot"></span> ${d(r)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${X(o.status)}"><span class="dot"></span> ${d(F(o.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${d(o.permission||"read")}</td>
          <td data-label="Expires" class="cell-secondary">${o.expires_at?a.formatDate(o.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            <a class="btn-icon" href="#/investigator/case/${encodeURIComponent(o.case_id)}" aria-label="Open case ${d(o.case_id)}">${a.icon("arrow")}</a>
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
            <span>This queue lists cases awaiting your action and cases within ${we} days of their retention deadline. Cases are ordered by deadline.</span>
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
      </div>`,oe(s)}async function ze(s,e){let i=e&&e.id||"";s.innerHTML=V`<div class="card card-pad" aria-busy="true">${B(a.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;let n;try{n=await T("/api/v1/investigator/cases/"+encodeURIComponent(i))}catch(b){if(b.status===401){H();return}if(b.status===410){let c=String(b.detail||"").toLowerCase().indexOf("closed")>=0?"This case was closed.":"This case has expired.";s.innerHTML=V`
          <div class="page">
            <div class="card card-pad">
              ${B(M(a.icon("clock"),"Case is no longer available",d(c+" Closed and expired cases can no longer be opened. Ask for a new assignment or pick another case.")))}
              <div class="row row-tight mt-4">
                <a class="btn btn-secondary" href="#/investigator/cases" data-go="/investigator/cases">Back to cases</a>
              </div>
            </div>
          </div>`;return}let v=b.status===404?"Case not found":"Couldn't load the case";s.innerHTML=V`
        <div class="page">
          <div class="card card-pad">
            ${B(M(a.icon("alert"),v,d(a.errText(b,"The vault is unreachable. Try again."))))}
          </div>
        </div>`;return}let o=["Conversation","Evidence","Security"],r=n.reporter_meta&&n.reporter_meta.category||"Uncategorized";s.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${a.icon("arrow")}</a>
              <span class="badge badge-outline mono">${d(n.case_id)}</span>
              <span class="badge ${X(n.status)}"><span class="dot"></span> ${d(F(n.status))}</span>
              <span class="badge badge-info">${d(r)}</span>
            </div>
            <h1>Case ${d(n.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${o.map((b,v)=>`<button class="tab" role="tab" id="case-tab-${v}" aria-selected="${v===0}" aria-controls="case-ws" tabindex="${v===0?0:-1}" data-tab="${v}">${b}${v<2?`<span class="tab-count" data-case-count="${v}">${v===0?(n.messages||[]).length:(n.evidence||[]).length}</span>`:""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${d(r)}</span></div>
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
                ${fe()?`<button class="btn btn-secondary btn-block" id="btn-reassign">${a.icon("users")} Assign investigator</button>`:`<p class="field-hint">${a.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;let u=s.querySelector("#case-ws"),g=()=>{s.querySelectorAll("[data-case-count]").forEach(b=>{let v=Number(b.dataset.caseCount);b.textContent=v===0?(n.messages||[]).length:(n.evidence||[]).length})},h=(b,v)=>{s.querySelectorAll(".tab").forEach((c,p)=>{let l=p===b;c.setAttribute("aria-selected",String(l)),c.tabIndex=l?0:-1});let t=s.querySelector("#case-ws");if(t&&t.setAttribute("aria-labelledby","case-tab-"+b),g(),b===0?Je(u,n,g):b===1?We(u,n):es(u,n),v){let c=s.querySelector("#case-tab-"+b);c&&c.focus()}};s.querySelectorAll(".tab").forEach((b,v)=>b.addEventListener("click",()=>h(v,!1)));let k=s.querySelector('.tabs[role="tablist"]');k&&k.addEventListener("keydown",b=>{let v=Array.from(k.querySelectorAll('[role="tab"]')),t=v.indexOf(document.activeElement);if(t<0)return;let c=null;b.key==="ArrowRight"||b.key==="ArrowDown"?c=v[(t+1)%v.length]:b.key==="ArrowLeft"||b.key==="ArrowUp"?c=v[(t-1+v.length)%v.length]:b.key==="Home"?c=v[0]:b.key==="End"&&(c=v[v.length-1]),c&&(b.preventDefault(),h(Number(c.dataset.tab),!0))});let f=s.querySelector("#btn-reassign");f&&f.addEventListener("click",()=>ts(n)),h(0,!1)}function Ge(s){try{let e=JSON.parse(s);if(e&&typeof e=="object"&&(e.category||e.title)){let i=[];if(e.category&&i.push(`<div class="report-field"><span class="report-label">Category</span><span>${d(e.category)}</span></div>`),e.title&&i.push(`<div class="report-field"><span class="report-label">Title</span><span>${d(e.title)}</span></div>`),e.summary&&i.push(`<div class="report-field"><span class="report-label">Summary</span><span>${d(e.summary)}</span></div>`),e.details&&i.push(`<div class="report-field"><span class="report-label">Details</span><span>${d(e.details)}</span></div>`),i.length)return`<div class="report-body">${i.join("")}</div>`}}catch{}return d(s)}function xe(s,e){let i=s.sender_type==="reporter"?"Reporter":"Investigator";return e&&s._plaintext&&!(s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at)?`
        <div class="msg ${s.sender_type==="reporter"?"reporter":"investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${i}</span>
            <span>\xB7</span>
            <span>${a.timeAgo(s.created_at)}</span>
            ${s.burn_after_read?`<span class="badge ${s.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${s.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
          </div>
          <div class="msg-bubble">${Ge(s._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally \xB7 AES-256-GCM v${s.crypto_version||1}</span></div>
        </div>`:e&&s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at?_&&_.is_demo?`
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
      </div>`}function Je(s,e,i){Array.isArray(e.messages)||(e.messages=[]);let n=e.messages,o=e.envelope&&e.envelope.wrapped_dek,r=!!(_&&_.is_demo),u=e.permission!=="read"&&!r,g=e._dek||null,h=!!g;function k(){let f=s.querySelector("#inv-thread");if(!f)return;let b=!!g;f.innerHTML=n.length?n.map(v=>xe(v,b)).join(""):M(a.icon("edit"),"No messages yet",r?"":"Send a message below to start the conversation."),f.querySelectorAll("[data-reveal]").forEach(v=>v.addEventListener("click",async()=>{if(_&&_.is_demo){a.toast("The demo account is view-only.","error");return}let t=v.dataset.reveal,c=n.find($=>$.message_id===t);if(!c||!g)return;let p=v.textContent;v.disabled=!0,v.textContent="Revealing\u2026";let l=null;try{l=await T(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages/${encodeURIComponent(t)}/consume`,{method:"POST"})}catch($){v.disabled=!1,v.textContent=p,a.toast("Couldn't reveal: "+a.errText($,"the vault didn't respond")+". The message is still sealed.","error");return}let m=null;try{let $=l&&l.ciphertext?l.ciphertext:"",S=l&&l.nonce?l.nonce:"",U=l&&l.tag?l.tag:"",y=l&&l.aad?l.aad:"",L=y?w.parseObjectAad(w.hexToBytes(y)):null;if(L&&$&&S&&U){let E=await w.decryptObject(g,L.purpose,L.objectId,w.hexToBytes($),w.hexToBytes(S),w.hexToBytes(U),L.version);m=w.toUtf8(E)}}catch{m=null}c.consumed_at=new Date().toISOString(),c._plaintext=m,k(),a.toast(m===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")}))}if(s.innerHTML=`
      <div class="card card-pad">
        ${o?`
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
          ${n.length?n.map(f=>xe(f,h)).join(""):M(a.icon("edit"),"No messages yet",r?"":"Send a message below to start the conversation.")}
        </div>
        ${o?u?`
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
        </div>`:r?`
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
      </div>`,a.secretToggles(s),o){let f=s.querySelector("#inv-unlock"),b=s.querySelector("#inv-unlock-panel"),v=s.querySelector("#inv-recovery"),t=s.querySelector("#inv-recovery-error"),c=s.querySelector("#inv-unlock-alert"),p=s.querySelector("#inv-unlock-alert-text"),l=s.querySelector("#inv-msg"),m=s.querySelector("#inv-send"),$=s.querySelector("#inv-composer-note span"),S=f?f.innerHTML:"",U=A=>{if(!l)return;let D=A&&!r;l.disabled=!D,m&&(m.disabled=!D);let I=s.querySelector("#inv-burn");I&&(I.disabled=!D),r?(l.placeholder="View-only demo account",$&&($.textContent="View-only demo: sending messages and burn-on-read are disabled.")):(l.placeholder=A?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message",$&&($.textContent=A?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"))};U(h);let y=()=>{v&&(v.closest(".field").classList.remove("invalid"),v.setAttribute("aria-invalid","false")),t&&(t.textContent=""),c&&c.classList.add("hidden"),p&&(p.textContent="")},L=A=>{c&&p&&(p.textContent=A,c.classList.remove("hidden"))},E=()=>{f&&(a.setLoading(f,!1),f.innerHTML=B(S))},R=(A,D)=>{E(),L(A),D&&v&&v.focus()};if(v&&v.addEventListener("input",y),b&&b.addEventListener("submit",async A=>{A.preventDefault();let D=v.value.trim();if(y(),!D){v.closest(".field").classList.add("invalid"),v.setAttribute("aria-invalid","true"),t&&(t.textContent="Enter your password or the reporter's case code."),v.focus();return}let I=String(e.envelope&&e.envelope.algorithm||""),N=I.startsWith("hybrid-");if(N&&window.VeilPQ&&window.VeilPQ.ENVELOPE_ALGORITHMS.indexOf(I)<0){R("This case uses an envelope algorithm this build does not support. Update the page and try again.",!0);return}let j=e.reporter_envelope&&e.reporter_envelope.wrapped_dek?e.reporter_envelope:!N&&e.envelope&&e.envelope.wrapped_dek?e.envelope:null;a.setLoading(f,!0),f.textContent="Decrypting\u2026";try{let x=window.VeilPQ,P=null;if(x&&N)try{let C=await T("/api/v1/config").catch(()=>({})),O=await T("/api/v1/investigator/keys/recipient"),q=O&&O.key;if(q){let ee=w.hexToBytes(q.mlkem_public_key),is=w.hexToBytes(q.mldsa_public_key),rs=w.hexToBytes(q.x25519_public_key),os=w.hexToBytes(q.root_signature),le=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",$e=le?w.hexToBytes(le):null,ls=!O.root_public_key||String(O.root_public_key).toLowerCase()===le.toLowerCase(),se=String(q.algorithm||"");if(se!==x.RECIPIENT_ALGORITHM_V1&&se!==x.RECIPIENT_ALGORITHM_V2)throw ne("This build does not support the algorithm of your recipient key.");let cs=I===x.ENVELOPE_ALGORITHM_V2?x.RECIPIENT_ALGORITHM_V2:x.RECIPIENT_ALGORITHM_V1;if(se!==cs)throw ne("This case was sealed to a different recipient key. Your current key cannot open it.");if($e&&ls&&x.verifyRecipientKey($e,os,q.investigator_id,ee,is,rs,se)){let ds=await x.deriveSecretWrapKey(D,C&&C.case_code_salt||"",q.investigator_id),W=w.hexToBytes(q.wrapped_private_key),ps=W.slice(0,12),vs=W.slice(W.length-16),us=W.slice(12,W.length-16),gs=await w.aesGcmDecrypt(ds,us,ps,vs,w.toBytes("veildrop-recipient-seeds|v1")),ae=x.unpackPrivateSeeds(gs),ce=w.hexToBytes(e.envelope.wrapped_dek),bs=ce.slice(0,x.X25519_PUBLIC_SIZE),ys=ce.slice(x.X25519_PUBLIC_SIZE,x.X25519_PUBLIC_SIZE+x.MLKEM_CIPHERTEXT_SIZE),hs=ce.slice(x.X25519_PUBLIC_SIZE+x.MLKEM_CIPHERTEXT_SIZE),de;ae.version===2?de={xwingSeed:ae.xwingSeed}:de={kemSecretKey:x.mlKemKeygen(ae.kemSeed).secretKey,xSeed:ae.xSeed};let fs=x.hybridDecapsulateFor(I,ys,bs,de);P=await w.unwrapDek(fs,hs)}else throw ne("Your recipient key did not pass org-root verification.")}}catch(C){if(C&&C.security)throw C;P=null}if(!P){let C=x?x.parseCode(D):null,O=/^[0-9a-fA-F]{64}$/.test(D);if(j&&(C||O)){let q;if(C){let ee=await T("/api/v1/config").catch(()=>({}));q=(await x.deriveCaseKeys(C,ee&&ee.case_code_salt||"")).kek}else q=await w.deriveKek(w.hexToBytes(D.toLowerCase()));P=await w.unwrapDek(q,w.hexToBytes(j.wrapped_dek))}else{if(N)throw new Error("unlock failed");R("This case opens only with the reporter's 7-word case code. Check the code and try again.",!0);return}}g=P,e._dek=g;for(let C of n)if(!(!C.aad||C._plaintext)&&!(C.burn_after_read&&C.sender_type==="reporter"&&!C.consumed_at))try{let O=w.parseObjectAad(w.hexToBytes(C.aad));if(!O){C._plaintext=null;continue}let q=await w.decryptObject(g,O.purpose,O.objectId,w.hexToBytes(C.ciphertext),w.hexToBytes(C.nonce),w.hexToBytes(C.tag),O.version);C._plaintext=w.toUtf8(q)}catch{C._plaintext=null}k(),b&&(b.hidden=!0),U(!0),E(),a.toast("Conversation decrypted.","success")}catch(x){let P=x&&x.security?x.message:x&&x.status?a.errText(x,"The case could not be unlocked. Try again."):!N&&j?"This case opens only with the reporter's 7-word case code. Check the code and try again.":"That password or case code didn't unlock this case.";R(P,!0)}}),m){let A=async I=>{if(r){a.toast("The demo account is view-only.","error");return}if(!g){a.toast("Unlock the conversation first.","error");return}let N=(l.value||"").trim();if(!N)return;m.disabled=!0;let j=s.querySelector("#inv-burn");j&&(j.disabled=!0);try{let x="msg-"+w.uuid(),P=await w.encryptObject(g,"message",x,w.toBytes(N)),C=w.bytesToHex(w.objectAad("message",x)),O=new FormData;O.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:w.bytesToHex(P.nonce),tag:w.bytesToHex(P.tag),aad:C,ciphertext:w.bytesToHex(P.ciphertext),crypto_version:1})),O.append("burn_after_read",String(I));let q=await T(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages`,{method:"POST",body:O});n.push({message_id:q.message_id,sender_type:"investigator",ciphertext:w.bytesToHex(P.ciphertext),nonce:w.bytesToHex(P.nonce),tag:w.bytesToHex(P.tag),aad:C,crypto_version:1,burn_after_read:I,consumed_at:null,created_at:q.created_at,_plaintext:N}),k(),typeof i=="function"&&i(),l.value="",I&&a.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),a.toast(I?"Sent as burn-on-read.":"Message sent.","success")}catch(x){x&&(x.status===401||x.detail?.includes("Session")||x.detail?.includes("session"))?a.toast("Session expired. Refresh the page and log in again.","error"):a.toast(a.errText(x,"Failed to send message."),"error")}finally{g&&U(!0)}};m.addEventListener("click",()=>A(!1));let D=s.querySelector("#inv-burn");D&&D.addEventListener("click",()=>{if(r){a.toast("The demo account is view-only.","error");return}if(!g){a.toast("Unlock the conversation first.","error");return}if(!(l.value||"").trim()){a.toast("Write a message first.","error");return}let{overlay:N,close:j}=a.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${a.icon("flame")} Confirm burn-on-read</button>
              </div>`);N.querySelector("[data-confirm-burn]").addEventListener("click",()=>{j(),A(!0)}),N.querySelectorAll("[data-dlg-close]").forEach(x=>x.addEventListener("click",()=>j()))}),l.addEventListener("keydown",I=>{I.key==="Enter"&&(I.ctrlKey||I.metaKey)&&(I.preventDefault(),A(!1))})}}}function We(s,e){let i=e.evidence||[];s.innerHTML=`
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
                  <span class="file-name">${d(he(n.content_type))} \xB7 ${d(String(n.evidence_id||"").slice(0,8))}</span>
                  <span class="file-info"><span>${Y(n.original_size)} original</span><span>${Y(n.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>${n.available===!1?"This file is no longer stored on this server":`Uploaded ${a.timeAgo(n.created_at)} \xB7 sealed`}</span></span>
            </button>`).join(""):M(a.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,s.querySelectorAll(".ev-item").forEach(n=>n.addEventListener("click",async()=>{let o=n.dataset.evidence,r=i.find(b=>String(b.evidence_id)===o);if(!r)return;let{overlay:u,close:g}=a.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Type</span><span class="kv-value">${d(he(r.content_type))}</span></div>
            <div class="kv-row"><span class="kv-label">Evidence ID</span><span class="kv-value mono">${d(r.evidence_id)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${Y(r.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Sealed size</span><span class="kv-value">${Y(r.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${d(r.content_type||"application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${a.formatDateTime(r.created_at)}</span></div>
            <div class="kv-row"><span class="kv-label">Vault object</span><span class="kv-value mono">${d(r.object_key||"\u2014")}</span></div>
          </div>
          ${r.available===!1?`<p class="field-hint mt-4">${a.icon("alert")} This file is no longer stored on this server</p>`:e._dek?"":`<p class="field-hint mt-4">${a.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download"${r.available===!1?" disabled":""}>${a.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${a.icon("lock")} Decrypt &amp; view</button>
        </div>`);u.querySelectorAll("[data-dlg-close]").forEach(b=>b.addEventListener("click",()=>g()));let h=u.querySelector("#ev-download"),k=h.innerHTML;h.addEventListener("click",async()=>{if(r.available!==!1){h.disabled=!0,h.textContent="Downloading\u2026";try{let b=await T(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(o)}`),v=b.encrypted_data&&b.encrypted_data.match(/.{1,2}/g)||[],t=new Uint8Array(v.map($=>parseInt($,16))),c=new Blob([t],{type:"application/octet-stream"}),p=document.createElement("a"),l=URL.createObjectURL(c);p.href=l;let m=(r.object_key||"evidence").split("/").pop();p.download=m.endsWith(".enc")?m:m+".enc",document.body.appendChild(p),p.click(),p.remove(),setTimeout(()=>URL.revokeObjectURL(l),5e3),a.toast("Sealed ciphertext copy downloaded.","success")}catch(b){a.toast(a.errText(b,"Download failed."),"error")}finally{h.disabled=!1,h.innerHTML=B(k)}}});let f=u.querySelector("#ev-decrypt");if(e._dek&&r.available!==!1){f.disabled=!1;let b=f.innerHTML;f.addEventListener("click",async()=>{f.disabled=!0,f.textContent="Decrypting\u2026";try{let v=await T(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(o)}`),t=v.crypto_metadata;if(typeof t=="string")try{t=JSON.parse(t)}catch{t={}}t=t||{};let c=t.file_id||t.object_key||r.object_key||"";if(!c)throw new Error("Evidence object id missing from metadata");let p=await w.decryptFileAny(e._dek,c,w.hexToBytes(v.encrypted_data)),l=Qe(r.content_type);l===".bin"&&(l=Ze(p));let m="veildrop-evidence-"+o.slice(0,8)+l;Xe(p,m,r.content_type||"application/octet-stream"),a.toast("Evidence decrypted and downloaded.","success")}catch(v){a.toast(a.errText(v,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{f.disabled=!1,f.innerHTML=B(b)}})}}))}function Qe(s){if(!s)return".bin";let e={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(e[s])return e[s];let i=s.split("/");return i.length===2&&i[0]==="image"?"."+i[1]:".bin"}function Ze(s){let e=s||[];if(e.length>=5&&e[0]===37&&e[1]===80&&e[2]===68&&e[3]===70&&e[4]===45)return".pdf";if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return".jpg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return".png";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return".gif";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return".webp";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===65&&e[10]===86&&e[11]===69)return".wav";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===65&&e[9]===86&&e[10]===73&&e[11]===32)return".avi";if(e.length>=8&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112)return".mp4";if(e.length>=10&&e[0]===73&&e[1]===68&&e[2]===51&&(e[3]===2||e[3]===3||e[3]===4))return".mp3";if(e.length>=4&&e[0]===102&&e[1]===76&&e[2]===97&&e[3]===67)return".flac";if(e.length>=27&&e[0]===79&&e[1]===103&&e[2]===103&&e[3]===83&&e[4]===0)return".ogg";if(e.length>=4&&e[0]===26&&e[1]===69&&e[2]===223&&e[3]===163)return".webm";if(e.length>=4&&e[0]===80&&e[1]===75&&(e[2]===3||e[2]===5||e[2]===7)&&(e[3]===4||e[3]===6||e[3]===8)){let o=new TextDecoder("utf-8",{fatal:!1}).decode(e.subarray(0,Math.min(e.length,65536)));return o.includes("word/")?".docx":o.includes("xl/")?".xlsx":o.includes("ppt/")?".pptx":".zip"}if(e.length>=4&&e[0]===82&&e[1]===97&&e[2]===114&&e[3]===33)return".rar";if(e.length>=6&&e[0]===55&&e[1]===122&&e[2]===188&&e[3]===175&&e[4]===39&&e[5]===28)return".7z";if(e.length>=2&&e[0]===31&&e[1]===139)return".gz";if(e.length>=14&&e[0]===66&&e[1]===77&&e[6]===0&&e[7]===0&&e[8]===0&&e[9]===0)return".bmp";if(e.length>=4&&(e[0]===73&&e[1]===73&&e[2]===42&&e[3]===0||e[0]===77&&e[1]===77&&e[2]===0&&e[3]===42))return".tif";let i=e.subarray(0,Math.min(e.length,4096)),n=i.length>0;for(let o=0;o<i.length;o++){let r=i[o];if(r===0||r<9||r>13&&r<32){n=!1;break}}if(n)try{return new TextDecoder("utf-8",{fatal:!0}).decode(i),".txt"}catch{}return".bin"}function Xe(s,e,i){let n=new Blob([s],{type:i}),o=URL.createObjectURL(n),r=document.createElement("a");r.href=o,r.download=e,document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(o),5e3)}function es(s,e){s.innerHTML=`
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
      </div>`}async function ss(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=await T("/api/v1/investigator/policy")}catch(n){if(n.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load policy",d(a.errText(n,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i=e.crypto_active_suite||Pe[e.crypto_active_version]||"crypto suite v"+e.crypto_active_version;s.innerHTML=`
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
      </div>`}let J={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function as(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await T("/api/v1/investigator/audit?limit=200")).events||[]).filter(u=>u.event_id)}catch(r){if(r.status===401){H();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${M(a.icon("alert"),"Couldn't load the audit log",d(a.errText(r,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i="all",n=[...new Set(e.map(r=>r.event_type))].sort(),o=()=>{let r=e.slice();i!=="all"&&(r=r.filter(u=>u.severity===i)),s.querySelectorAll(".filter-chip").forEach(u=>{u.setAttribute("aria-pressed",String(u.dataset.value===i))}),s.querySelector("#audit-count").textContent=`${r.length} events`,s.querySelector("#audit-tbody").innerHTML=r.map(u=>{let g=J[u.severity]||J.info,h=u.event_hash?String(u.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${d(u.event_id)}">
            <td data-label="Time" class="cell-secondary">${a.formatDateTime(u.created_at)}</td>
            <td data-label="Severity"><span class="badge ${g.cls}"><span class="dot"></span> ${g.label}</span></td>
            <td data-label="Event"><span class="mono">${d(u.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${d(u.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${d(u.investigator_id?u.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${d(h)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${d(u.event_id)}" aria-label="Open event ${d(u.event_type)}">${a.icon("arrow")}</button>
            </td>
          </tr>`}).join("")||`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${a.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`,s.querySelectorAll("[data-audit]").forEach(u=>u.addEventListener("click",g=>{if(g.target.closest("button, a"))return;let h=e.find(k=>String(k.event_id)===u.dataset.audit);h&&_e(h)})),s.querySelectorAll("[data-audit-open]").forEach(u=>u.addEventListener("click",g=>{g.stopPropagation();let h=e.find(k=>String(k.event_id)===u.dataset.auditOpen);h&&_e(h)}))};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${a.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(J).map(([r,u])=>`<button class="filter-chip" data-value="${r}" aria-pressed="false">${u.label}</button>`).join("")}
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
      </div>`,s.querySelectorAll(".filter-chip").forEach(r=>r.addEventListener("click",()=>{i=r.dataset.value,o()})),s.querySelector('[data-action="export"]').addEventListener("click",()=>{let r="timestamp,severity,event_type,case_id,investigator_id,event_hash",u=e.map(f=>[f.created_at,f.severity,f.event_type,f.case_id||"",f.investigator_id||"",f.event_hash||""].map(b=>'"'+String(b??"").replace(/"/g,'""')+'"').join(",")),g=new Blob([r+`
`+u.join(`
`)],{type:"text/csv"}),h=document.createElement("a"),k=URL.createObjectURL(g);h.href=k,h.download="veildrop-audit.csv",document.body.appendChild(h),h.click(),h.remove(),setTimeout(()=>URL.revokeObjectURL(k),5e3),a.toast("Audit export downloaded.","success")}),o()}function _e(s){let e=J[s.severity]||J.info,{drawer:i,close:n}=a.openDrawer(`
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
      </div>`);i.querySelectorAll("[data-drawer-close]").forEach(o=>o.addEventListener("click",()=>n()))}function ts(s){let e=`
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
          <span class="field-hint">Your own ID is <span class="mono">${d(_&&_.investigator_id||"unknown")}</span>.</span>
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
    `,{overlay:i,close:n}=a.openDialog(e);i.querySelectorAll("[data-dlg-close]").forEach(r=>r.addEventListener("click",()=>n()));let o=i.querySelector("#btn-confirm-assign");o.addEventListener("click",async()=>{let r=i.querySelector("#assign-id").value.trim(),u=i.querySelector("#assign-perm").value;if(!r){a.toast("Enter an investigator ID.","error");return}let g=o.innerHTML;a.setLoading(o,!0),o.textContent="Assigning\u2026";try{await T("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:s.case_id,investigator_id:r,permission:u})}),n(),a.toast("Investigator assigned to this case.","success")}catch(h){a.setLoading(o,!1),o.innerHTML=B(g),h.status===403?a.toast("Your role can't assign cases. A security admin is required.","error"):a.toast(a.errText(h,"Assignment failed."),"error")}})}async function ns(s){let e=Z(),i=!!_.is_demo,n=[],o=!1,r=!1,u=i?`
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
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${d(_.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${d((_.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${d(_.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${_.expires_at?d(a.formatDateTime(_.expires_at)):"\u2014"}" disabled /></div>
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
                <input class="sr-only" type="text" id="s-recipient-username" name="username" autocomplete="username" value="${d(_.username||"")}" readonly tabindex="-1" aria-label="Handle" />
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
      </div>`;let g=()=>{let l=s.querySelector("#passkey-support-badge"),m=s.querySelector("#passkey-list"),$=s.querySelector("#passkey-enroll");if(l&&(n.length?(l.textContent="Registered ("+n.length+")",l.className="badge badge-success"):e?o&&(l.textContent="None",l.className="badge badge-outline"):(l.textContent="Unsupported",l.className="badge badge-outline")),$&&($.textContent=n.length?"Add another passkey":"Add passkey"),!!m){if(!o){m.innerHTML="";return}if(!n.length){m.innerHTML='<p class="field-hint">No passkeys registered for this account yet.</p>';return}m.innerHTML=V`
        ${n.map(S=>V`
        <div class="passkey-row" data-passkey-id="${S.id}">
          <div class="passkey-meta">
            <strong>${He(S)}</strong>
            <span class="field-hint">Added ${S.created_at?a.formatDate(S.created_at):"-"} \u00b7 ${S.last_used_at?"last used "+a.timeAgo(S.last_used_at):"never used"}</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-remove-passkey="${S.id}" aria-label="Remove this passkey"${B(i?' disabled title="Locked on the shared demo account."':"")}>${B(a.icon("trash"))} Remove</button>
        </div>`)}`,m.querySelectorAll("[data-remove-passkey]").forEach(S=>S.addEventListener("click",()=>k(S.dataset.removePasskey)))}},h=async()=>{try{let l=await T("/api/v1/investigator/passkeys");n=l&&l.passkeys||[],o=!0,g()}catch(l){if(l.status===401){H();return}}},k=l=>{let{overlay:m,close:$}=a.openDialog(`
        <div class="dialog-header"><h2>Remove this passkey?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body"><p>This passkey will no longer sign in to your account. Your password still works as recovery.</p></div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-danger" id="pk-remove-confirm">${a.icon("trash")} Remove passkey</button>
        </div>`);m.querySelectorAll("[data-dlg-close]").forEach(S=>S.addEventListener("click",()=>$())),m.querySelector("#pk-remove-confirm").addEventListener("click",async()=>{$();try{await T("/api/v1/investigator/passkeys/"+encodeURIComponent(l),{method:"DELETE"}),a.toast("Passkey removed.","success"),await h()}catch(S){if(S.status===401){H();return}a.toast(a.errText(S,"Could not remove the passkey."),"error")}})},f=()=>{let l=s.querySelector("#recipient-key-badge"),m=s.querySelector("#recipient-key-register");l&&(r?(l.textContent="Registered",l.className="badge badge-success"):(l.textContent="Not registered",l.className="badge badge-outline")),m&&!i&&(m.textContent=r?"Replace PQ keys":"Register PQ keys",m.className=r?"btn btn-danger":"btn btn-primary")},b=async()=>{try{let l=await T("/api/v1/investigator/keys/recipient");r=!!(l&&l.key),f()}catch(l){if(l.status===401){H();return}let m=s.querySelector("#recipient-key-badge");m&&(m.textContent="Unavailable",m.className="badge badge-outline")}},v=()=>{r=!0,f()};re=h;let t=s.querySelector("#passkey-enroll");t&&t.addEventListener("click",()=>Le(t));let c=s.querySelector("#s-recipient-key-form");c&&c.addEventListener("submit",l=>l.preventDefault());let p=s.querySelector("#recipient-key-register");p&&p.addEventListener("click",()=>{if(i)return;let l=s.querySelector("#s-recipient-password");ie=l?l.value:"",r?Ae(p,v):be(p,!1,v)}),g(),await Promise.all([h(),b()])}return{renderLogin:Ue,renderShell:Be,renderPage:ke}})();
