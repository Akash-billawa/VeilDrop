import{a as we,b as bs,c as ys}from"./chunk-3N7355UW.js";var fs=we(bs());var ks=we(ys());window.VeilInvestigator=(()=>{let a=window.VeilUI,w=window.VeilCrypto,{html:B,raw:H}=window.VeilHTML,xe="",ee="veildrop-investigator",_=null;function _e(s){let e={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username,is_demo:!!s.is_demo};try{sessionStorage.setItem(ee,JSON.stringify(e))}catch{}}function re(){try{return JSON.parse(sessionStorage.getItem(ee)||"null")}catch{return null}}async function $(s,e={}){let n=Object.assign({},e.headers||{}),i=await fetch(xe+s,Object.assign({},e,{headers:n,credentials:"same-origin"})),r=null;try{r=await i.json()}catch{}if(!i.ok){let o=new Error(r&&r.detail||"HTTP "+i.status);throw o.status=i.status,o.detail=r&&r.detail,o}return r}function R(){_=null;try{sessionStorage.removeItem(ee)}catch{}window.location.hash="#/investigator/login"}function G(s){let e=String(s||"").replace(/-/g,"+").replace(/_/g,"/"),n=e+"=".repeat((4-e.length%4)%4),i=atob(n),r=new Uint8Array(i.length);for(let o=0;o<i.length;o++)r[o]=i.charCodeAt(o);return r}function K(s){let e=new Uint8Array(s),n="";return e.forEach(i=>{n+=String.fromCharCode(i)}),btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Q(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function oe(s,e){let n=Object.assign({},s,{challenge:G(s.challenge)});return e?(s.user&&(n.user=Object.assign({},s.user,{id:G(s.user.id)})),n.excludeCredentials=(s.excludeCredentials||[]).map(i=>Object.assign({},i,{id:G(i.id)}))):n.allowCredentials=(s.allowCredentials||[]).map(i=>Object.assign({},i,{id:G(i.id)})),n}function le(s){if(s&&typeof s.toJSON=="function")try{return s.toJSON()}catch{}let e=null;try{e=s.getTransports?s.getTransports():null}catch{}let n={clientDataJSON:K(s.response.clientDataJSON)};return s.response.attestationObject&&(n.attestationObject=K(s.response.attestationObject)),s.response.authenticatorData&&(n.authenticatorData=K(s.response.authenticatorData)),s.response.signature&&(n.signature=K(s.response.signature)),n.userHandle=s.response.userHandle?K(s.response.userHandle):null,{id:s.id||K(s.rawId),rawId:K(s.rawId),type:s.type,transports:e,response:n}}function ce(s){_={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username,is_demo:!!s.is_demo},_e(_),window.location.hash="#/investigator/overview"}async function $e(s){if(!Q()){a.toast("This browser does not support passkeys. Use password sign-in.","error");return}a.setLoading(s,!0);try{let e=await $("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),n=await navigator.credentials.get({publicKey:oe(e,!1)});if(!n)throw new Error("Passkey sign-in was cancelled.");let i=await $("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:le(n)})});ce(i)}catch(e){a.setLoading(s,!1),a.toast(a.errText(e,"Passkey sign-in failed. Use password sign-in."),"error")}}async function Se(s){let e=document.querySelector("#passkey-status"),n=i=>{e&&(e.textContent=i)};if(_&&_.is_demo){n("Locked on the shared demo account.");return}if(!Q()){n("This browser does not support passkeys.");return}a.setLoading(s,!0);try{let i=await $("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),r=await navigator.credentials.create({publicKey:oe(i,!0)});if(!r)throw new Error("Passkey setup was cancelled.");await $("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:le(r)})}),n("Passkey added. You can sign in with it next time. Your password still works as recovery."),a.toast("Passkey added.","success"),typeof ae=="function"&&await ae()}catch(i){n("Passkey setup failed. You can try again."),a.toast(a.errText(i,"Passkey setup failed."),"error")}finally{a.setLoading(s,!1)}}function Te(s,e){let{overlay:n,close:i}=a.openDialog(`
      <div class="dialog-header"><h2>Replace your PQ keys?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
      <div class="dialog-body stack-sm">
        <p>Your current recipient key is retired. Cases already sealed to it can only be opened with the recovery seed you saved when you registered it.</p>
        <p>A new key pair is generated on this device and signed by the org root.</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-ghost" data-dlg-close>Cancel</button>
        <button class="btn btn-danger" id="rk-replace-confirm">${a.icon("alert")} Replace PQ keys</button>
      </div>`);n.querySelectorAll("[data-dlg-close]").forEach(r=>r.addEventListener("click",()=>i())),n.querySelector("#rk-replace-confirm").addEventListener("click",()=>{i(),de(s,!0,e)})}async function de(s,e,n){let i=document.querySelector("#recipient-key-status"),r=b=>{i&&(i.textContent=b)};if(_&&_.is_demo){r("Locked on the shared demo account.");return}let o=window.VeilPQ,p=window.VeilCrypto;if(!o||!p){r("Post-quantum module unavailable.");return}if(!se){r("Enter your password to wrap your private keys.");return}a.setLoading(s,!0);try{let b=await fetch("/api/v1/config"),f=b.ok?await b.json():{},h=o.generateRecipientKeyMaterial(),k=await o.deriveSecretWrapKey(se,f.case_code_salt||"",_.investigator_id),c=await p.aesGcmEncrypt(k,o.packPrivateSeeds(h),p.toBytes("veildrop-recipient-seeds|v1")),u=p.bytesToHex(pe(pe(c.nonce,c.ciphertext),c.tag)),t=await $("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:p.bytesToHex(h.kemPublicKey),mldsa_public_key:p.bytesToHex(h.dsaPublicKey),x25519_public_key:p.bytesToHex(h.xPublicKey),wrapped_private_key:u,replace_existing:!!e})});r("Registered. The org root signed your public keys ("+(t.algorithm||"")+")."),a.toast(e?"Recipient PQ keys replaced.":"Recipient PQ keys registered.","success"),typeof n=="function"&&n()}catch(b){if(b.status===401){R();return}if(b.status===409){r(a.errText(b,"A recipient key is already registered.")),a.toast(a.errText(b,"A recipient key is already registered."),"warning"),typeof n=="function"&&n();return}r("Registration failed. "+a.errText(b,"Try again.")),a.toast(a.errText(b,"Recipient key registration failed."),"error")}finally{a.setLoading(s,!1)}}function pe(s,e){let n=new Uint8Array(s.length+e.length);return n.set(s,0),n.set(e,s.length),n}let se="",ae=null;function V(s){return s>=1024*1024?(s/(1024*1024)).toFixed(1)+" MB":s>=1024?Math.round(s/1024)+" KB":(s||0)+" B"}function ve(s){return!s||s==="application/octet-stream"?"File":s.includes("pdf")?"PDF":s.includes("spreadsheet")||s.includes("excel")||s.includes("csv")?"Spreadsheet":s.includes("image")?"Image":s.includes("zip")||s.includes("archive")?"Archive":s.includes("json")||s.includes("text")?"Text":s.split("/").pop().toUpperCase()}function Ce(s){return!s||!s.status?"The vault could not be reached. Check your connection and try again.":s.status===401||s.status===403?"That handle and password don't match.":s.status===429?"Too many attempts. Wait a moment and try again.":s.status===400||s.status===422?"Check your handle and password and try again.":s.status>=500?"The vault had a problem. Try again in a moment.":"Sign-in failed. Try again."}let Le={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function Y(s){return Le[s]||s||"Unknown"}function Z(s){return s==="open"||s==="under_review"?"badge-success":s==="closed"||s==="expired"?"badge-outline":"badge-info"}function F(s){return s.reporter_meta&&s.reporter_meta.category||"Uncategorized"}let Ee=["security_admin"];function ue(){return!!_&&Ee.includes(_.role)}function Ae(s){return s.envelope_known?s.envelope?"Sealed":s.envelope_any?"Not sealed to you":"None issued":'<span title="Not reported by the case listing">-</span>'}function qe(s){let e=Number(s&&s.memory_cost)||0,n=e>=1024?Math.round(e/1024)+" MiB":e+" KiB";return"argon2id \xB7 t="+(s?s.time_cost:"?")+" m="+n+" p="+(s?s.parallelism:"?")}let De={1:"hpke-dhkem-x25519-hkdf-sha256-aes256gcm",2:"hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm"};function Ie(s){let e=(s&&s.transports?s.transports:[]).filter(Boolean).join(", ");return"Device passkey"+(e?" ("+e+")":"")}function v(s){return a.esc(s)}function P(s,e,n){let i=/Couldn't/i.test(e)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${s}</div><h2>${e}</h2><p>${n}</p>${i}</section>`}let ge=!1;function Oe(){ge||(ge=!0,document.addEventListener("click",s=>{s.target.closest("[data-retry]")&&window.location.reload()}))}function Re(s){_=re(),s.innerHTML=`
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
            </div>
          </div>
        </main>
      </div>`,a.secretToggles(s);let e=s.querySelector("#login-form"),n=e.querySelector("#i-username"),i=e.querySelector("#i-password"),r=e.querySelector('button[type="submit"]'),o=s.querySelector("#login-error"),p=s.querySelector("#login-error-text"),b=u=>{u.closest(".field").classList.remove("invalid"),u.setAttribute("aria-invalid","false");let t=u.closest(".field").querySelector(".field-error");t&&(t.textContent="")},f=(u,t)=>{u.closest(".field").classList.add("invalid"),u.setAttribute("aria-invalid","true");let g=u.closest(".field").querySelector(".field-error");g&&(g.textContent=t)},h=()=>{o&&o.classList.add("hidden"),p&&(p.textContent="")},k=u=>{o&&p&&(p.textContent=u,o.classList.remove("hidden")),a.toast(u,"error")};[n,i].forEach(u=>u.addEventListener("input",()=>{b(u),h()})),e.addEventListener("submit",async u=>{u.preventDefault();let t=n.value.trim().toLowerCase(),g=i.value.trim();b(n),b(i),h();let l=!0,d=null;if(t||(f(n,"Enter your handle."),d=n,l=!1),g||(f(i,"Enter your recovery password."),d=d||i,l=!1),!l){d&&d.focus();return}a.setLoading(r,!0),r.textContent="Signing in\u2026";try{let m=await $("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:t,password:g})});ce(m)}catch(m){a.setLoading(r,!1),r.textContent="Sign in",k(Ce(m))}});let c=s.querySelector("#passkey-login");if(c&&c.addEventListener("click",()=>$e(c)),!Q()&&c){c.disabled=!0;let u=s.querySelector("#passkey-hint");u&&(u.textContent="This browser has no passkey support. Use password sign-in.")}}let Pe={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function He(s,e,n){if(_=re(),!_){window.location.hash="#/investigator/login";return}let i=(_.username||"").split(/[.\-_\s]+/).filter(Boolean).map(l=>l[0]).join("").toUpperCase().slice(0,2)||"IN";s.innerHTML=`
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(Pe).map(([l,d])=>`
              <a class="nav-item ${l===e?"active":""}" href="#/investigator/${l}"${l===e?' aria-current="page"':""}>
                ${a.icon(d.icon)} <span>${d.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${v(i)}</span>
            <div>
              <div class="t-sm t-semibold">${v(_.username||"Investigator")}</div>
              <div class="t-xs muted">${v((_.role||"investigator").replace(/_/g," ")+(_.is_demo?" \xB7 demo, read-only":""))}</div>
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
      </div>`,s.querySelector("[data-logout]").addEventListener("click",()=>{$("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),R()});let r=s.querySelector(".sidebar"),o=s.querySelector(".sidebar-backdrop"),p=s.querySelector("[data-menu-toggle]"),b=({restoreFocus:l=!1}={})=>{r.classList.remove("open"),o.classList.remove("open"),p.setAttribute("aria-expanded","false"),l&&p.focus()};p.addEventListener("click",()=>{let l=!r.classList.contains("open");if(r.classList.toggle("open",l),o.classList.toggle("open",l),p.setAttribute("aria-expanded",String(l)),l){let d=r.querySelector(".nav-item");d&&d.focus()}}),s.querySelectorAll("[data-sidebar-close], .nav-item").forEach(l=>l.addEventListener("click",()=>b())),r.addEventListener("keydown",l=>{l.key==="Escape"&&r.classList.contains("open")&&(l.preventDefault(),b({restoreFocus:!0}))}),Oe();let f=s.querySelector("[data-search]"),h=s.querySelector("[data-search-count]"),k=s.querySelector("[data-search-toggle]"),c=s.querySelector(".topbar"),u=s.querySelector("#page-host"),t=()=>{let l=f.value.trim(),d=l.toLowerCase(),m=Array.from(u.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),C=0;m.forEach(M=>{let y=!d||M.textContent.toLowerCase().includes(d);M.hidden=!y,y&&C++});let x=u.querySelector(".search-empty");d&&m.length&&C===0?x||(x=document.createElement("div"),x.className="empty search-empty",x.innerHTML=B`<div class="empty-icon">${H(a.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${l}”. Clear the filter to see all cases.</p>`,u.appendChild(x)):x&&x.remove(),d&&m.length?(h.textContent=C+" of "+m.length+" cases",h.classList.add("show")):(h.textContent="",h.classList.remove("show"))},g=({restoreFocus:l=!1}={})=>{c.classList.remove("search-open"),k.setAttribute("aria-expanded","false"),f.value="",t(),l&&k.focus()};f.addEventListener("input",t),f.addEventListener("keydown",l=>{l.key==="Escape"&&c.classList.contains("search-open")&&(l.preventDefault(),g({restoreFocus:!0}))}),k&&k.addEventListener("click",()=>{let l=!c.classList.contains("search-open");c.classList.toggle("search-open",l),k.setAttribute("aria-expanded",String(l)),l?f.focus():g()}),new MutationObserver(t).observe(u,{childList:!0,subtree:!0}),$("/api/v1/investigator/session").catch(l=>{l.status===401&&(R(),a.toast("Your session expired. Sign in again.","warning"))}),be(s,e,n)}function be(s,e,n){let i=s.querySelector("#page-host");e==="overview"?Me(i):e==="cases"?je(i):e==="critical"?Be(i):e==="case"?Ke(i,n):e==="security"?Qe(i):e==="audit"?Ze(i):e==="settings"&&es(i)}function te(s){s.querySelectorAll("[data-href]").forEach(e=>e.addEventListener("click",n=>{let i=n.target.closest("[data-href]");i&&(n.target.closest("button")||n.target.closest("a")||n.target.closest("input")||i.dataset.href.startsWith("http")||(window.location.hash=i.dataset.href))}))}async function Me(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await $("/api/v1/investigator/cases")).cases||[]).filter(g=>g.case_id)}catch(t){if(t.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load cases",v(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=e.filter(t=>t.status!=="closed"&&t.status!=="expired"),i=n.filter(t=>t.status==="waiting"),r=Date.now(),o=n.filter(t=>t.expires_at&&new Date(t.expires_at).getTime()-r<=7*864e5),p=e.filter(t=>t.status==="closed"||t.status==="expired"),b=e.slice().sort((t,g)=>new Date(g.created_at)-new Date(t.created_at)).slice(0,4),f=n.filter(t=>t.expires_at).sort((t,g)=>new Date(t.expires_at)-new Date(g.expires_at)).slice(0,4),h=new Date().getHours(),k=h<12?"Good morning":h<18?"Good afternoon":"Good evening",c=_.username||"Investigator",u=t=>`
      <a class="case-row" href="#/investigator/case/${encodeURIComponent(t.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${Z(t.status)}"><span class="dot"></span> ${v(Y(t.status))}</span>
            <span class="badge badge-outline mono">${v(t.case_id)}</span>
          </div>
          <div class="case-title">${v(F(t))}</div>
          <div class="case-meta-line">${t.expires_at?"Expires "+a.timeAgo(t.expires_at):"No expiry"} \xB7 ${v(t.permission||"read")} access</div>
        </div>
      </a>`;s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${k}, ${v(c)}</h1>
            <p class="page-sub">${a.formatDate(new Date)} \xB7 ${n.length} active case${n.length===1?"":"s"} assigned to you</p>
          </div>
          <div class="row">
            <button class="btn btn-secondary" data-go="/investigator/cases">${a.icon("file")} All cases</button>
          </div>
        </div>

        <div class="grid g4 metric-grid">
          <div class="card metric"><span class="metric-label">Active cases</span><span class="metric-value">${n.length}</span><span class="metric-delta">Assigned to you</span></div>
          <div class="card metric"><span class="metric-label">Awaiting action</span><span class="metric-value">${i.length}</span><span class="metric-delta">Status: waiting</span></div>
          <div class="card metric"><span class="metric-label">Expiring \u2264 7 days</span><span class="metric-value">${o.length}</span><span class="metric-delta">Review before retention</span></div>
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${p.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Recently created</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${b.length?b.map(u).join(""):P(a.icon("file"),"No cases yet","Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Expiring soonest</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${f.length?f.map(u).join(""):P(a.icon("clock"),"Nothing expiring","Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`,te(s)}let Ue=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],z=6;async function je(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e,n=ue();try{if(n)try{e=((await $("/api/v1/admin/cases")).cases||[]).filter(g=>g.case_id).map(g=>({...g,envelope_known:g.envelope_known===!0}))}catch(t){if(t.status!==403)throw t;n=!1}n||(e=((await $("/api/v1/investigator/cases")).cases||[]).filter(g=>g.case_id).map(g=>({...g,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(t){if(t.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load cases",v(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i="all",r="all",o="created",p="desc",b=1,f=[...new Set(e.map(t=>F(t)))].sort(),h=()=>{let t=e.slice();i==="active"&&(t=t.filter(y=>y.status!=="closed"&&y.status!=="expired")),i==="resolved"&&(t=t.filter(y=>y.status==="closed"||y.status==="expired")),i==="unassigned"&&(t=t.filter(y=>!y.is_assigned)),r!=="all"&&(t=t.filter(y=>F(y)===r)),t.sort((y,D)=>{let O=o==="created"?"created_at":"expires_at",L=y[O]?new Date(y[O]).getTime():null,E=D[O]?new Date(D[O]).getTime():null;return L===null&&E===null?0:L===null?1:E===null?-1:p==="asc"?L-E:E-L});let g=Math.max(1,Math.ceil(t.length/z));b=Math.min(b,g);let l=t.slice((b-1)*z,b*z),d=s.querySelector("#cases-tbody"),m=p==="asc"?"\u25B2":"\u25BC";s.querySelectorAll(".th-sort").forEach(y=>{let D=y.dataset.sort===o;y.classList.toggle("sorted",D),y.querySelector(".sort-arrow").textContent=D?m:"";let O=y.closest("th");O&&O.setAttribute("aria-sort",D?p==="asc"?"ascending":"descending":"none")});let C={all:e.length,active:e.filter(y=>y.status!=="closed"&&y.status!=="expired").length,resolved:e.filter(y=>y.status==="closed"||y.status==="expired").length,unassigned:e.filter(y=>!y.is_assigned).length};s.querySelectorAll(".tab").forEach(y=>{let D=y.dataset.tab===i;y.setAttribute("aria-selected",String(D)),y.tabIndex=D?0:-1;let O=y.querySelector(".tab-count");O&&(O.textContent=C[y.dataset.tab])});let x=s.querySelector("#cases-panel");x&&x.setAttribute("aria-labelledby","cases-tab-"+i);let M=s.querySelector(".page-head .page-sub");if(M&&(M.textContent=`${C.active} active \xB7 ${C.resolved} closed or expired`),s.querySelector(".pagination-info").textContent=`${t.length?(b-1)*z+1:0}\u2013${Math.min(b*z,t.length)} of ${t.length}`,s.querySelector("#page-prev").disabled=b<=1,s.querySelector("#page-next").disabled=b>=g,!l.length){d.innerHTML=B`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${H(a.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;return}d.innerHTML=l.map(y=>`
        <tr data-href="/investigator/case/${encodeURIComponent(y.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${v(F(y))}</div>
            <div class="mono muted">${v(y.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${Z(y.status)}"><span class="dot"></span> ${v(Y(y.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${v(y.permission||(y.is_assigned?"read":"unassigned"))}</td>
          <td data-label="Envelope" class="cell-secondary">${Ae(y)}</td>
          <td data-label="Created" class="cell-secondary">${a.timeAgo(y.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${y.expires_at?a.formatDate(y.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${y.is_assigned?`<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(y.case_id)}" aria-label="Open case ${v(y.case_id)}">${a.icon("arrow")}</a>`:`<button class="btn btn-primary btn-xs" data-assign="${v(y.case_id)}" aria-label="Assign case ${v(y.case_id)} to me">${a.icon("plus")} Assign</button>`}
          </td>
        </tr>`).join(""),te(s)},k={all:e.length,active:e.filter(t=>t.status!=="closed"&&t.status!=="expired").length,resolved:e.filter(t=>t.status==="closed"||t.status==="expired").length,unassigned:e.filter(t=>!t.is_assigned).length};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${k.active} active \xB7 ${k.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${a.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${Ue.map(t=>`<button class="tab" role="tab" id="cases-tab-${t.key}" aria-selected="${t.key===i}" aria-controls="cases-panel" tabindex="${t.key===i?0:-1}" data-tab="${t.key}">${t.label}<span class="tab-count">${k[t.key]}</span></button>`).join("")}
        </div>

        <div class="card" id="cases-panel" role="tabpanel" aria-labelledby="cases-tab-all" tabindex="0">
          <div class="card-toolbar">
            <span class="field-hint">${n?"All cases in the vault. Unassigned cases show an Assign button.":"Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${f.map(t=>`<option value="${v(t)}">${v(t)}</option>`).join("")}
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
      </div>`;let c=(t,g)=>{if(i=t,b=1,h(),g){let l=s.querySelector("#cases-tab-"+t);l&&l.focus()}};s.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>c(t.dataset.tab,!1)));let u=s.querySelector('.tabs[role="tablist"]');u&&u.addEventListener("keydown",t=>{let g=Array.from(u.querySelectorAll('[role="tab"]')),l=g.indexOf(document.activeElement);if(l<0)return;let d=null;t.key==="ArrowRight"||t.key==="ArrowDown"?d=g[(l+1)%g.length]:t.key==="ArrowLeft"||t.key==="ArrowUp"?d=g[(l-1+g.length)%g.length]:t.key==="Home"?d=g[0]:t.key==="End"&&(d=g[g.length-1]),d&&(t.preventDefault(),c(d.dataset.tab,!0))}),s.querySelector("#case-category").addEventListener("change",t=>{r=t.target.value,b=1,h()}),s.querySelectorAll(".th-sort").forEach(t=>t.addEventListener("click",()=>{t.dataset.sort===o?p=p==="asc"?"desc":"asc":(o=t.dataset.sort,p="desc"),b=1,h()})),s.querySelector("#page-prev").addEventListener("click",()=>{b>1&&(b--,h())}),s.querySelector("#page-next").addEventListener("click",()=>{b++,h()}),s.addEventListener("click",async t=>{let g=t.target.closest("[data-assign]");if(!g)return;t.stopPropagation();let l=g.dataset.assign;g.disabled=!0,g.textContent="Assigning\u2026";try{await $("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:l,investigator_id:_.investigator_id,permission:"admin"})}),a.toast("Case assigned to you.","success");let d=e.find(m=>m.case_id===l);d&&(d.is_assigned=!0,d.permission="admin"),h()}catch(d){a.toast(a.errText(d,"Assignment failed."),"error"),g.disabled=!1,g.textContent="Assign"}}),h()}let ye=7;function Ne(s){let e=[];if(s.status==="waiting"&&e.push("Awaiting your action"),s.expires_at){let n=(new Date(s.expires_at).getTime()-Date.now())/864e5;n<0?e.push("Past retention date"):n<=ye&&e.push(`Expires in ${Math.max(0,Math.round(n))} day${Math.round(n)===1?"":"s"}`)}return e}async function Be(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await $("/api/v1/investigator/cases")).cases||[]).filter(o=>o.case_id)}catch(r){if(r.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load the queue",v(a.errText(r,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=e.filter(r=>r.status!=="closed"&&r.status!=="expired").map(r=>({...r,reasons:Ne(r)})).filter(r=>r.reasons.length).sort((r,o)=>{let p=r.expires_at?new Date(r.expires_at).getTime():1/0,b=o.expires_at?new Date(o.expires_at).getTime():1/0;return p-b}),i=n.length?n.map(r=>`
        <tr data-href="/investigator/case/${encodeURIComponent(r.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${v(F(r))}</div>
            <div class="mono muted">${v(r.case_id)}</div>
          </td>
          <td data-label="Why">${r.reasons.map(o=>`<span class="badge badge-warning"><span class="dot"></span> ${v(o)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${Z(r.status)}"><span class="dot"></span> ${v(Y(r.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${v(r.permission||"read")}</td>
          <td data-label="Expires" class="cell-secondary">${r.expires_at?a.formatDate(r.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            <a class="btn-icon" href="#/investigator/case/${encodeURIComponent(r.case_id)}" aria-label="Open case ${v(r.case_id)}">${a.icon("arrow")}</a>
          </td>
        </tr>`).join(""):`<tr><td colspan="6"><section class="empty"><div class="empty-icon">${a.icon("shield")}</div><h2>Nothing needs urgent attention</h2><p>No assigned case is awaiting action or nearing its retention deadline.</p></section></td></tr>`;s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Needs attention</h1><p class="page-sub">${n.length} of your ${e.length} assigned case${e.length===1?"":"s"}</p></div>
        </div>

        <div class="alert alert-info alert-spaced">
          <span class="icon">${a.icon("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Ordered by deadline</span>
            <span>This queue lists cases awaiting your action and cases within ${ye} days of their retention deadline. Cases are ordered by deadline.</span>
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
              <tbody id="critical-tbody">${i}</tbody>
            </table>
          </div>
        </div>
      </div>`,te(s)}async function Ke(s,e){let n=e&&e.id||"";s.innerHTML=B`<div class="card card-pad" aria-busy="true">${H(a.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;let i;try{i=await $("/api/v1/investigator/cases/"+encodeURIComponent(n))}catch(c){if(c.status===401){R();return}if(c.status===410){let g=String(c.detail||"").toLowerCase().indexOf("closed")>=0?"This case was closed.":"This case has expired.";s.innerHTML=B`
          <div class="page">
            <div class="card card-pad">
              ${H(P(a.icon("clock"),"Case is no longer available",v(g+" Closed and expired cases can no longer be opened. Ask for a new assignment or pick another case.")))}
              <div class="row row-tight mt-4">
                <a class="btn btn-secondary" href="#/investigator/cases" data-go="/investigator/cases">Back to cases</a>
              </div>
            </div>
          </div>`;return}let u=c.status===404?"Case not found":"Couldn't load the case";s.innerHTML=B`
        <div class="page">
          <div class="card card-pad">
            ${H(P(a.icon("alert"),u,v(a.errText(c,"The vault is unreachable. Try again."))))}
          </div>
        </div>`;return}let r=["Conversation","Evidence","Security"],o=i.reporter_meta&&i.reporter_meta.category||"Uncategorized";s.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${a.icon("arrow")}</a>
              <span class="badge badge-outline mono">${v(i.case_id)}</span>
              <span class="badge ${Z(i.status)}"><span class="dot"></span> ${v(Y(i.status))}</span>
              <span class="badge badge-info">${v(o)}</span>
            </div>
            <h1>Case ${v(i.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${r.map((c,u)=>`<button class="tab" role="tab" id="case-tab-${u}" aria-selected="${u===0}" aria-controls="case-ws" tabindex="${u===0?0:-1}" data-tab="${u}">${c}${u<2?`<span class="tab-count" data-case-count="${u}">${u===0?(i.messages||[]).length:(i.evidence||[]).length}</span>`:""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${v(o)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${v(Y(i.status))}</span></div>
                  <div class="kv-row"><span class="kv-label">Your access</span><span class="kv-value">${v(i.permission||"read")}</span></div>
                  <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${a.formatDateTime(i.created_at)}</span></div>
                  <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${i.expires_at?a.formatDateTime(i.expires_at):"\u2014"}</span></div>
                  <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${i.crypto_version}</span></div>
                  <div class="kv-row"><span class="kv-label">Envelope</span><span class="kv-value">${i.envelope?v(i.envelope.algorithm)+" \xB7 k"+i.envelope.key_version:"None issued to you"}</span></div>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-header"><h2>Actions</h2></div>
              <div class="card-body stack-2">
                ${ue()?`<button class="btn btn-secondary btn-block" id="btn-reassign">${a.icon("users")} Assign investigator</button>`:`<p class="field-hint">${a.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;let p=s.querySelector("#case-ws"),b=()=>{s.querySelectorAll("[data-case-count]").forEach(c=>{let u=Number(c.dataset.caseCount);c.textContent=u===0?(i.messages||[]).length:(i.evidence||[]).length})},f=(c,u)=>{s.querySelectorAll(".tab").forEach((g,l)=>{let d=l===c;g.setAttribute("aria-selected",String(d)),g.tabIndex=d?0:-1});let t=s.querySelector("#case-ws");if(t&&t.setAttribute("aria-labelledby","case-tab-"+c),b(),c===0?Ye(p,i,b):c===1?Fe(p,i):Ge(p,i),u){let g=s.querySelector("#case-tab-"+c);g&&g.focus()}};s.querySelectorAll(".tab").forEach((c,u)=>c.addEventListener("click",()=>f(u,!1)));let h=s.querySelector('.tabs[role="tablist"]');h&&h.addEventListener("keydown",c=>{let u=Array.from(h.querySelectorAll('[role="tab"]')),t=u.indexOf(document.activeElement);if(t<0)return;let g=null;c.key==="ArrowRight"||c.key==="ArrowDown"?g=u[(t+1)%u.length]:c.key==="ArrowLeft"||c.key==="ArrowUp"?g=u[(t-1+u.length)%u.length]:c.key==="Home"?g=u[0]:c.key==="End"&&(g=u[u.length-1]),g&&(c.preventDefault(),f(Number(g.dataset.tab),!0))});let k=s.querySelector("#btn-reassign");k&&k.addEventListener("click",()=>Xe(i)),f(0,!1)}function Ve(s){try{let e=JSON.parse(s);if(e&&typeof e=="object"&&(e.category||e.title)){let n=[];if(e.category&&n.push(`<div class="report-field"><span class="report-label">Category</span><span>${v(e.category)}</span></div>`),e.title&&n.push(`<div class="report-field"><span class="report-label">Title</span><span>${v(e.title)}</span></div>`),e.summary&&n.push(`<div class="report-field"><span class="report-label">Summary</span><span>${v(e.summary)}</span></div>`),e.details&&n.push(`<div class="report-field"><span class="report-label">Details</span><span>${v(e.details)}</span></div>`),n.length)return`<div class="report-body">${n.join("")}</div>`}}catch{}return v(s)}function he(s,e){let n=s.sender_type==="reporter"?"Reporter":"Investigator";return e&&s._plaintext&&!(s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at)?`
        <div class="msg ${s.sender_type==="reporter"?"reporter":"investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${n}</span>
            <span>\xB7</span>
            <span>${a.timeAgo(s.created_at)}</span>
            ${s.burn_after_read?`<span class="badge ${s.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${s.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
          </div>
          <div class="msg-bubble">${Ve(s._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally \xB7 AES-256-GCM v${s.crypto_version||1}</span></div>
        </div>`:e&&s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at?`
        <div class="burn-card sealed-card" data-burn="${v(s.message_id)}">
          <span class="file-icon icon-warning">${a.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${a.timeAgo(s.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${v(s.message_id)}">Reveal message</button>
        </div>`:e&&s.burn_after_read&&s.consumed_at&&!s._plaintext?`
        <div class="sealed-card dim">
          <span class="file-icon">${a.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>${n}</strong>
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
            <strong>${n}</strong>
            ${s.burn_after_read?`<span class="badge ${s.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${s.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
            <span class="field-hint">${a.timeAgo(s.created_at)}</span>
          </div>
          <div class="file-info mt-1">Sealed under the case envelope \xB7 AES-256-GCM v${s.crypto_version||1}</div>
        </div>
      </div>`}function Ye(s,e,n){Array.isArray(e.messages)||(e.messages=[]);let i=e.messages,r=e.envelope&&e.envelope.wrapped_dek,o=e.permission!=="read",p=e._dek||null,b=!!p;function f(){let h=s.querySelector("#inv-thread");if(!h)return;let k=!!p;h.innerHTML=i.length?i.map(c=>he(c,k)).join(""):P(a.icon("edit"),"No messages yet","Send a message below to start the conversation."),h.querySelectorAll("[data-reveal]").forEach(c=>c.addEventListener("click",async()=>{let u=c.dataset.reveal,t=i.find(m=>m.message_id===u);if(!t||!p)return;let g=c.textContent;c.disabled=!0,c.textContent="Revealing\u2026";let l=null;try{l=await $(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages/${encodeURIComponent(u)}/consume`,{method:"POST"})}catch(m){c.disabled=!1,c.textContent=g,a.toast("Couldn't reveal: "+a.errText(m,"the vault didn't respond")+". The message is still sealed.","error");return}let d=null;try{let m=l&&l.ciphertext?l.ciphertext:"",C=l&&l.nonce?l.nonce:"",x=l&&l.tag?l.tag:"",M=l&&l.aad?l.aad:"",y=M?w.parseObjectAad(w.hexToBytes(M)):null;if(y&&m&&C&&x){let D=await w.decryptObject(p,y.purpose,y.objectId,w.hexToBytes(m),w.hexToBytes(C),w.hexToBytes(x),y.version);d=w.toUtf8(D)}}catch{d=null}t.consumed_at=new Date().toISOString(),t._plaintext=d,f(),a.toast(d===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")}))}if(s.innerHTML=`
      <div class="card card-pad">
        ${r?`
        <form id="inv-unlock-panel" novalidate ${b?"hidden":""}>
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
          ${i.length?i.map(h=>he(h,b)).join(""):P(a.icon("edit"),"No messages yet","Send a message below to start the conversation.")}
        </div>
        ${r?o?`
        <div class="composer mt-4">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="${b?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message"}" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${a.icon("lock")} <span>${b?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"}</span></div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="inv-burn" type="button" title="Send as burn-on-read" disabled>${a.icon("flame")} Burn-on-read</button>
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
      </div>`,a.secretToggles(s),r){let h=s.querySelector("#inv-unlock"),k=s.querySelector("#inv-unlock-panel"),c=s.querySelector("#inv-recovery"),u=s.querySelector("#inv-recovery-error"),t=s.querySelector("#inv-unlock-alert"),g=s.querySelector("#inv-unlock-alert-text"),l=s.querySelector("#inv-msg"),d=s.querySelector("#inv-send"),m=s.querySelector("#inv-composer-note span"),C=h?h.innerHTML:"",x=L=>{if(!l)return;l.disabled=!L,d&&(d.disabled=!L);let E=s.querySelector("#inv-burn");E&&(E.disabled=!L),l.placeholder=L?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message",m&&(m.textContent=L?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message")};x(b);let M=()=>{c&&(c.closest(".field").classList.remove("invalid"),c.setAttribute("aria-invalid","false")),u&&(u.textContent=""),t&&t.classList.add("hidden"),g&&(g.textContent="")},y=L=>{t&&g&&(g.textContent=L,t.classList.remove("hidden"))},D=()=>{h&&(a.setLoading(h,!1),h.innerHTML=H(C))},O=(L,E)=>{D(),y(L),E&&c&&c.focus()};if(c&&c.addEventListener("input",M),k&&k.addEventListener("submit",async L=>{L.preventDefault();let E=c.value.trim();if(M(),!E){c.closest(".field").classList.add("invalid"),c.setAttribute("aria-invalid","true"),u&&(u.textContent="Enter your password or the reporter's case code."),c.focus();return}let j=String(e.envelope&&e.envelope.algorithm||"").startsWith("hybrid-"),N=e.reporter_envelope&&e.reporter_envelope.wrapped_dek?e.reporter_envelope:!j&&e.envelope&&e.envelope.wrapped_dek?e.envelope:null;a.setLoading(h,!0),h.textContent="Decrypting\u2026";try{let S=window.VeilPQ,I=null;if(S&&j)try{let T=await $("/api/v1/config").catch(()=>({})),q=await $("/api/v1/investigator/keys/recipient"),A=q&&q.key;if(A){let X=w.hexToBytes(A.mlkem_public_key),ss=w.hexToBytes(A.mldsa_public_key),as=w.hexToBytes(A.x25519_public_key),ts=w.hexToBytes(A.root_signature),ne=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",me=ne?w.hexToBytes(ne):null,ns=!q.root_public_key||String(q.root_public_key).toLowerCase()===ne.toLowerCase();if(me&&ns&&S.verifyRecipientKey(me,ts,A.investigator_id,X,ss,as)){let is=await S.deriveSecretWrapKey(E,T&&T.case_code_salt||"",A.investigator_id),W=w.hexToBytes(A.wrapped_private_key),rs=W.slice(0,12),os=W.slice(W.length-16),ls=W.slice(12,W.length-16),cs=await w.aesGcmDecrypt(is,ls,rs,os,w.toBytes("veildrop-recipient-seeds|v1")),ke=S.unpackPrivateSeeds(cs),ds=S.mlKemKeygen(ke.kemSeed),ie=w.hexToBytes(e.envelope.wrapped_dek),ps=ie.slice(0,32),vs=ie.slice(32,1120),us=ie.slice(1120),gs=S.hybridDecapsulate(vs,ps,ds.secretKey,ke.xSeed);I=await w.unwrapDek(gs,us)}}}catch{I=null}if(!I){let T=S?S.parseCode(E):null,q=/^[0-9a-fA-F]{64}$/.test(E);if(N&&(T||q)){let A;if(T){let X=await $("/api/v1/config").catch(()=>({}));A=(await S.deriveCaseKeys(T,X&&X.case_code_salt||"")).kek}else A=await w.deriveKek(w.hexToBytes(E.toLowerCase()));I=await w.unwrapDek(A,w.hexToBytes(N.wrapped_dek))}else{if(j)throw new Error("unlock failed");O("This case opens only with the reporter's 7-word case code. Check the code and try again.",!0);return}}p=I,e._dek=p;for(let T of i)if(!(!T.aad||T._plaintext)&&!(T.burn_after_read&&T.sender_type==="reporter"&&!T.consumed_at))try{let q=w.parseObjectAad(w.hexToBytes(T.aad));if(!q){T._plaintext=null;continue}let A=await w.decryptObject(p,q.purpose,q.objectId,w.hexToBytes(T.ciphertext),w.hexToBytes(T.nonce),w.hexToBytes(T.tag),q.version);T._plaintext=w.toUtf8(A)}catch{T._plaintext=null}f(),k&&(k.hidden=!0),x(!0),D(),a.toast("Conversation decrypted.","success")}catch(S){let I=S&&S.status?a.errText(S,"The case could not be unlocked. Try again."):!j&&N?"This case opens only with the reporter's 7-word case code. Check the code and try again.":"That password or case code didn't unlock this case.";O(I,!0)}}),d){let L=async U=>{if(!p){a.toast("Unlock the conversation first.","error");return}let j=(l.value||"").trim();if(!j)return;d.disabled=!0;let N=s.querySelector("#inv-burn");N&&(N.disabled=!0);try{let S="msg-"+w.uuid(),I=await w.encryptObject(p,"message",S,w.toBytes(j)),T=w.bytesToHex(w.objectAad("message",S)),q=new FormData;q.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:w.bytesToHex(I.nonce),tag:w.bytesToHex(I.tag),aad:T,ciphertext:w.bytesToHex(I.ciphertext),crypto_version:1})),q.append("burn_after_read",String(U));let A=await $(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages`,{method:"POST",body:q});i.push({message_id:A.message_id,sender_type:"investigator",ciphertext:w.bytesToHex(I.ciphertext),nonce:w.bytesToHex(I.nonce),tag:w.bytesToHex(I.tag),aad:T,crypto_version:1,burn_after_read:U,consumed_at:null,created_at:A.created_at,_plaintext:j}),f(),typeof n=="function"&&n(),l.value="",U&&a.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),a.toast(U?"Sent as burn-on-read.":"Message sent.","success")}catch(S){S&&(S.status===401||S.detail?.includes("Session")||S.detail?.includes("session"))?a.toast("Session expired. Refresh the page and log in again.","error"):a.toast(a.errText(S,"Failed to send message."),"error")}finally{p&&x(!0)}};d.addEventListener("click",()=>L(!1));let E=s.querySelector("#inv-burn");E&&E.addEventListener("click",()=>{if(!p){a.toast("Unlock the conversation first.","error");return}if(!(l.value||"").trim()){a.toast("Write a message first.","error");return}let{overlay:j,close:N}=a.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${a.icon("flame")} Confirm burn-on-read</button>
              </div>`);j.querySelector("[data-confirm-burn]").addEventListener("click",()=>{N(),L(!0)}),j.querySelectorAll("[data-dlg-close]").forEach(S=>S.addEventListener("click",()=>N()))}),l.addEventListener("keydown",U=>{U.key==="Enter"&&(U.ctrlKey||U.metaKey)&&(U.preventDefault(),L(!1))})}}}function Fe(s,e){let n=e.evidence||[];s.innerHTML=`
      <div class="card card-pad">
        <div class="alert alert-info alert-spaced">
          <span class="icon">${a.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Encrypted evidence</span>
            <span>Files are encrypted on the reporter's device. Unlock the case on the Conversation tab with your password or the reporter's case code to decrypt a file in your browser. You can also download the sealed ciphertext copy.</span>
          </div>
        </div>
        <div class="evidence-grid">
          ${n.length?n.map(i=>`
            <button type="button" class="card card-clickable ev-item ev-item-btn" data-evidence="${v(i.evidence_id)}" data-searchable>
              <span class="row">
                <span class="file-icon">${a.icon("file")}</span>
                <span class="file-meta">
                  <span class="file-name">${v(ve(i.content_type))} \xB7 ${v(String(i.evidence_id||"").slice(0,8))}</span>
                  <span class="file-info"><span>${V(i.original_size)} original</span><span>${V(i.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>Uploaded ${a.timeAgo(i.created_at)} \xB7 sealed</span></span>
            </button>`).join(""):P(a.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,s.querySelectorAll(".ev-item").forEach(i=>i.addEventListener("click",async()=>{let r=i.dataset.evidence,o=n.find(c=>String(c.evidence_id)===r);if(!o)return;let{overlay:p,close:b}=a.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Type</span><span class="kv-value">${v(ve(o.content_type))}</span></div>
            <div class="kv-row"><span class="kv-label">Evidence ID</span><span class="kv-value mono">${v(o.evidence_id)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${V(o.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Sealed size</span><span class="kv-value">${V(o.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${v(o.content_type||"application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${a.formatDateTime(o.created_at)}</span></div>
            <div class="kv-row"><span class="kv-label">Vault object</span><span class="kv-value mono">${v(o.object_key||"\u2014")}</span></div>
          </div>
          ${e._dek?"":`<p class="field-hint mt-4">${a.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download">${a.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${a.icon("lock")} Decrypt &amp; view</button>
        </div>`);p.querySelectorAll("[data-dlg-close]").forEach(c=>c.addEventListener("click",()=>b()));let f=p.querySelector("#ev-download"),h=f.innerHTML;f.addEventListener("click",async()=>{f.disabled=!0,f.textContent="Downloading\u2026";try{let c=await $(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(r)}`),u=c.encrypted_data&&c.encrypted_data.match(/.{1,2}/g)||[],t=new Uint8Array(u.map(C=>parseInt(C,16))),g=new Blob([t],{type:"application/octet-stream"}),l=document.createElement("a"),d=URL.createObjectURL(g);l.href=d;let m=(o.object_key||"evidence").split("/").pop();l.download=m.endsWith(".enc")?m:m+".enc",document.body.appendChild(l),l.click(),l.remove(),setTimeout(()=>URL.revokeObjectURL(d),5e3),a.toast("Sealed ciphertext copy downloaded.","success")}catch(c){a.toast(a.errText(c,"Download failed."),"error")}finally{f.disabled=!1,f.innerHTML=H(h)}});let k=p.querySelector("#ev-decrypt");if(e._dek){k.disabled=!1;let c=k.innerHTML;k.addEventListener("click",async()=>{k.disabled=!0,k.textContent="Decrypting\u2026";try{let u=await $(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(r)}`),t=u.crypto_metadata;if(typeof t=="string")try{t=JSON.parse(t)}catch{t={}}t=t||{};let g=t.file_id||t.object_key||o.object_key||"";if(!g)throw new Error("Evidence object id missing from metadata");let l=await w.decryptFileAny(e._dek,g,w.hexToBytes(u.encrypted_data)),d=ze(o.content_type);d===".bin"&&(d=Je(l));let m="veildrop-evidence-"+r.slice(0,8)+d;We(l,m,o.content_type||"application/octet-stream"),a.toast("Evidence decrypted and downloaded.","success")}catch(u){a.toast(a.errText(u,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{k.disabled=!1,k.innerHTML=H(c)}})}}))}function ze(s){if(!s)return".bin";let e={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(e[s])return e[s];let n=s.split("/");return n.length===2&&n[0]==="image"?"."+n[1]:".bin"}function Je(s){let e=s||[];if(e.length>=5&&e[0]===37&&e[1]===80&&e[2]===68&&e[3]===70&&e[4]===45)return".pdf";if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return".jpg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return".png";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return".gif";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return".webp";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===65&&e[10]===86&&e[11]===69)return".wav";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===65&&e[9]===86&&e[10]===73&&e[11]===32)return".avi";if(e.length>=8&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112)return".mp4";if(e.length>=10&&e[0]===73&&e[1]===68&&e[2]===51&&(e[3]===2||e[3]===3||e[3]===4))return".mp3";if(e.length>=4&&e[0]===102&&e[1]===76&&e[2]===97&&e[3]===67)return".flac";if(e.length>=27&&e[0]===79&&e[1]===103&&e[2]===103&&e[3]===83&&e[4]===0)return".ogg";if(e.length>=4&&e[0]===26&&e[1]===69&&e[2]===223&&e[3]===163)return".webm";if(e.length>=4&&e[0]===80&&e[1]===75&&(e[2]===3||e[2]===5||e[2]===7)&&(e[3]===4||e[3]===6||e[3]===8)){let r=new TextDecoder("utf-8",{fatal:!1}).decode(e.subarray(0,Math.min(e.length,65536)));return r.includes("word/")?".docx":r.includes("xl/")?".xlsx":r.includes("ppt/")?".pptx":".zip"}if(e.length>=4&&e[0]===82&&e[1]===97&&e[2]===114&&e[3]===33)return".rar";if(e.length>=6&&e[0]===55&&e[1]===122&&e[2]===188&&e[3]===175&&e[4]===39&&e[5]===28)return".7z";if(e.length>=2&&e[0]===31&&e[1]===139)return".gz";if(e.length>=14&&e[0]===66&&e[1]===77&&e[6]===0&&e[7]===0&&e[8]===0&&e[9]===0)return".bmp";if(e.length>=4&&(e[0]===73&&e[1]===73&&e[2]===42&&e[3]===0||e[0]===77&&e[1]===77&&e[2]===0&&e[3]===42))return".tif";let n=e.subarray(0,Math.min(e.length,4096)),i=n.length>0;for(let r=0;r<n.length;r++){let o=n[r];if(o===0||o<9||o>13&&o<32){i=!1;break}}if(i)try{return new TextDecoder("utf-8",{fatal:!0}).decode(n),".txt"}catch{}return".bin"}function We(s,e,n){let i=new Blob([s],{type:n}),r=URL.createObjectURL(i),o=document.createElement("a");o.href=r,o.download=e,document.body.appendChild(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(r),5e3)}function Ge(s,e){s.innerHTML=`
      <div class="grid g2">
        <div class="card">
          <div class="card-header"><h2>Envelope</h2><span class="sec-badge ${e.envelope?"verified":""}">${e.envelope?a.icon("check")+" Issued":a.icon("alert")+" Not issued"}</span></div>
          <div class="card-body">
            ${e.envelope?`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Algorithm</span><span class="kv-value mono">${v(e.envelope.algorithm)}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value mono">v${e.envelope.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Wrapped DEK</span><span class="kv-value mono">${v(String(e.envelope.wrapped_dek||"").slice(0,24))}\u2026</span></div>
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
              <div class="kv-row"><span class="kv-label">Reporter meta</span><span class="kv-value">${e.reporter_meta?v(JSON.stringify(e.reporter_meta)):"None"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(e.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(e.evidence||[]).length}</span></div>
            </div>
          </div>
        </div>
      </div>`}async function Qe(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=await $("/api/v1/investigator/policy")}catch(i){if(i.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load policy",v(a.errText(i,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=e.crypto_active_suite||De[e.crypto_active_version]||"crypto suite v"+e.crypto_active_version;s.innerHTML=`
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
                <div class="kv-row"><span class="kv-label">Active suite</span><span class="kv-value mono">${v(n)}</span></div>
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
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">${v(qe(e.argon2))}</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Upload limits</h2><span class="sec-badge verified">${a.icon("check")} Enforced</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Max file size</span><span class="kv-value">${V(e.limits.max_upload_size)}</span></div>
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
      </div>`}let J={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function Ze(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await $("/api/v1/investigator/audit?limit=200")).events||[]).filter(p=>p.event_id)}catch(o){if(o.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load the audit log",v(a.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n="all",i=[...new Set(e.map(o=>o.event_type))].sort(),r=()=>{let o=e.slice();n!=="all"&&(o=o.filter(p=>p.severity===n)),s.querySelectorAll(".filter-chip").forEach(p=>{p.setAttribute("aria-pressed",String(p.dataset.value===n))}),s.querySelector("#audit-count").textContent=`${o.length} events`,s.querySelector("#audit-tbody").innerHTML=o.map(p=>{let b=J[p.severity]||J.info,f=p.event_hash?String(p.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${v(p.event_id)}">
            <td data-label="Time" class="cell-secondary">${a.formatDateTime(p.created_at)}</td>
            <td data-label="Severity"><span class="badge ${b.cls}"><span class="dot"></span> ${b.label}</span></td>
            <td data-label="Event"><span class="mono">${v(p.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${v(p.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${v(p.investigator_id?p.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${v(f)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${v(p.event_id)}" aria-label="Open event ${v(p.event_type)}">${a.icon("arrow")}</button>
            </td>
          </tr>`}).join("")||`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${a.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`,s.querySelectorAll("[data-audit]").forEach(p=>p.addEventListener("click",b=>{if(b.target.closest("button, a"))return;let f=e.find(h=>String(h.event_id)===p.dataset.audit);f&&fe(f)})),s.querySelectorAll("[data-audit-open]").forEach(p=>p.addEventListener("click",b=>{b.stopPropagation();let f=e.find(h=>String(h.event_id)===p.dataset.auditOpen);f&&fe(f)}))};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${a.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(J).map(([o,p])=>`<button class="filter-chip" data-value="${o}" aria-pressed="false">${p.label}</button>`).join("")}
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
      </div>`,s.querySelectorAll(".filter-chip").forEach(o=>o.addEventListener("click",()=>{n=o.dataset.value,r()})),s.querySelector('[data-action="export"]').addEventListener("click",()=>{let o="timestamp,severity,event_type,case_id,investigator_id,event_hash",p=e.map(k=>[k.created_at,k.severity,k.event_type,k.case_id||"",k.investigator_id||"",k.event_hash||""].map(c=>'"'+String(c??"").replace(/"/g,'""')+'"').join(",")),b=new Blob([o+`
`+p.join(`
`)],{type:"text/csv"}),f=document.createElement("a"),h=URL.createObjectURL(b);f.href=h,f.download="veildrop-audit.csv",document.body.appendChild(f),f.click(),f.remove(),setTimeout(()=>URL.revokeObjectURL(h),5e3),a.toast("Audit export downloaded.","success")}),r()}function fe(s){let e=J[s.severity]||J.info,{drawer:n,close:i}=a.openDrawer(`
      <div class="drawer-head">
        <div>
          <span class="badge ${e.cls}"><span class="dot"></span> ${e.label}</span>
          <span class="badge badge-outline mono">${v(String(s.event_type))}</span>
        </div>
        <button class="btn-icon" data-drawer-close aria-label="Close">${a.icon("x")}</button>
      </div>
      <div class="drawer-body">
        <h2>${v(s.event_type)}</h2>
        <p class="page-sub mb-6">Tamper-evident security event recorded by the vault.</p>
        <div class="kv">
          <div class="kv-row"><span class="kv-label">Event ID</span><span class="kv-value mono">${v(s.event_id)}</span></div>
          <div class="kv-row"><span class="kv-label">Severity</span><span class="kv-value">${v(s.severity)}</span></div>
          <div class="kv-row"><span class="kv-label">Case</span><span class="kv-value mono">${v(s.case_id||"\u2014")}</span></div>
          <div class="kv-row"><span class="kv-label">Investigator</span><span class="kv-value mono">${v(s.investigator_id||"system")}</span></div>
          <div class="kv-row"><span class="kv-label">Timestamp</span><span class="kv-value">${a.formatDateTime(s.created_at)}</span></div>
          <div class="kv-row"><span class="kv-label">Content hash</span><span class="kv-value mono">${v(s.event_hash||"\u2014")}</span></div>
          ${s.details?`<div class="kv-row"><span class="kv-label">Details</span><span class="kv-value mono">${v(JSON.stringify(s.details))}</span></div>`:""}
        </div>
      </div>
      <div class="drawer-foot">
        <button class="btn btn-ghost" data-drawer-close>Close</button>
      </div>`);n.querySelectorAll("[data-drawer-close]").forEach(r=>r.addEventListener("click",()=>i()))}function Xe(s){let e=`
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
          <span class="field-hint">Your own ID is <span class="mono">${v(_&&_.investigator_id||"unknown")}</span>.</span>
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
    `,{overlay:n,close:i}=a.openDialog(e);n.querySelectorAll("[data-dlg-close]").forEach(o=>o.addEventListener("click",()=>i()));let r=n.querySelector("#btn-confirm-assign");r.addEventListener("click",async()=>{let o=n.querySelector("#assign-id").value.trim(),p=n.querySelector("#assign-perm").value;if(!o){a.toast("Enter an investigator ID.","error");return}let b=r.innerHTML;a.setLoading(r,!0),r.textContent="Assigning\u2026";try{await $("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:s.case_id,investigator_id:o,permission:p})}),i(),a.toast("Investigator assigned to this case.","success")}catch(f){a.setLoading(r,!1),r.innerHTML=H(b),f.status===403?a.toast("Your role can't assign cases. A security admin is required.","error"):a.toast(a.errText(f,"Assignment failed."),"error")}})}async function es(s){let e=Q(),n=!!_.is_demo,i=[],r=!1,o=!1,p=n?`
      <div class="alert alert-info" id="demo-lock-note" role="status">
        <span class="icon">${a.icon("lock")}</span>
        <div class="alert-body">
          <span class="alert-title">Demo account: settings are locked</span>
          <span>This shared demo account is read-only. Passkeys, keys and account settings cannot be changed here.</span>
        </div>
      </div>`:"";s.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Settings</h1><p class="page-sub">Your session and profile.</p></div></div>
        ${p}
        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Profile</h2></div>
            <div class="card-body stack-sm">
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${v(_.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${v((_.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${v(_.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${_.expires_at?v(a.formatDateTime(_.expires_at)):"\u2014"}" disabled /></div>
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
              <div><button class="btn btn-primary" type="button" id="passkey-enroll" ${e&&!n?"":"disabled"}>Add passkey</button></div>
              ${n?'<p class="field-hint" id="passkey-lock-reason">Locked on the shared demo account.</p>':""}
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
                <input class="sr-only" type="text" id="s-recipient-username" name="username" autocomplete="username" value="${v(_.username||"")}" readonly tabindex="-1" aria-label="Handle" />
                <div class="field">
                  <label for="s-recipient-password">Your password (wraps private seeds)</label>
                  <input class="input" id="s-recipient-password" type="password" autocomplete="current-password" aria-describedby="s-recipient-password-hint" ${n?"disabled":""} />
                  <p class="field-hint" id="s-recipient-password-hint">Used only in this browser to wrap your private seeds. It is not saved.</p>
                </div>
              </form>
              <div><button class="btn btn-primary" type="button" id="recipient-key-register" ${n?"disabled":""}>Register PQ keys</button></div>
              ${n?'<p class="field-hint" id="recipient-key-lock-reason">Locked on the shared demo account.</p>':""}
              <p class="field-hint" id="recipient-key-status" role="status" aria-live="polite"></p>
            </div>
          </div>
        </div>
      </div>`;let b=()=>{let d=s.querySelector("#passkey-support-badge"),m=s.querySelector("#passkey-list"),C=s.querySelector("#passkey-enroll");if(d&&(i.length?(d.textContent="Registered ("+i.length+")",d.className="badge badge-success"):e?r&&(d.textContent="None",d.className="badge badge-outline"):(d.textContent="Unsupported",d.className="badge badge-outline")),C&&(C.textContent=i.length?"Add another passkey":"Add passkey"),!!m){if(!r){m.innerHTML="";return}if(!i.length){m.innerHTML='<p class="field-hint">No passkeys registered for this account yet.</p>';return}m.innerHTML=B`
        ${i.map(x=>B`
        <div class="passkey-row" data-passkey-id="${x.id}">
          <div class="passkey-meta">
            <strong>${Ie(x)}</strong>
            <span class="field-hint">Added ${x.created_at?a.formatDate(x.created_at):"-"} \u00b7 ${x.last_used_at?"last used "+a.timeAgo(x.last_used_at):"never used"}</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-remove-passkey="${x.id}" aria-label="Remove this passkey"${H(n?' disabled title="Locked on the shared demo account."':"")}>${H(a.icon("trash"))} Remove</button>
        </div>`)}`,m.querySelectorAll("[data-remove-passkey]").forEach(x=>x.addEventListener("click",()=>h(x.dataset.removePasskey)))}},f=async()=>{try{let d=await $("/api/v1/investigator/passkeys");i=d&&d.passkeys||[],r=!0,b()}catch(d){if(d.status===401){R();return}}},h=d=>{let{overlay:m,close:C}=a.openDialog(`
        <div class="dialog-header"><h2>Remove this passkey?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body"><p>This passkey will no longer sign in to your account. Your password still works as recovery.</p></div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-danger" id="pk-remove-confirm">${a.icon("trash")} Remove passkey</button>
        </div>`);m.querySelectorAll("[data-dlg-close]").forEach(x=>x.addEventListener("click",()=>C())),m.querySelector("#pk-remove-confirm").addEventListener("click",async()=>{C();try{await $("/api/v1/investigator/passkeys/"+encodeURIComponent(d),{method:"DELETE"}),a.toast("Passkey removed.","success"),await f()}catch(x){if(x.status===401){R();return}a.toast(a.errText(x,"Could not remove the passkey."),"error")}})},k=()=>{let d=s.querySelector("#recipient-key-badge"),m=s.querySelector("#recipient-key-register");d&&(o?(d.textContent="Registered",d.className="badge badge-success"):(d.textContent="Not registered",d.className="badge badge-outline")),m&&!n&&(m.textContent=o?"Replace PQ keys":"Register PQ keys",m.className=o?"btn btn-danger":"btn btn-primary")},c=async()=>{try{let d=await $("/api/v1/investigator/keys/recipient");o=!!(d&&d.key),k()}catch(d){if(d.status===401){R();return}let m=s.querySelector("#recipient-key-badge");m&&(m.textContent="Unavailable",m.className="badge badge-outline")}},u=()=>{o=!0,k()};ae=f;let t=s.querySelector("#passkey-enroll");t&&t.addEventListener("click",()=>Se(t));let g=s.querySelector("#s-recipient-key-form");g&&g.addEventListener("submit",d=>d.preventDefault());let l=s.querySelector("#recipient-key-register");l&&l.addEventListener("click",()=>{if(n)return;let d=s.querySelector("#s-recipient-password");se=d?d.value:"",o?Te(l,u):de(l,!1,u)}),b(),await Promise.all([f(),c()])}return{renderLogin:Re,renderShell:He,renderPage:be}})();
