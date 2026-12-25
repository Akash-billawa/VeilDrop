import{a as we,b as bs,c as ys}from"./chunk-3N7355UW.js";var fs=we(bs());var ks=we(ys());window.VeilInvestigator=(()=>{let a=window.VeilUI,k=window.VeilCrypto,{html:B,raw:H}=window.VeilHTML,xe="",ee="veildrop-investigator",_=null;function _e(s){let e={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username,is_demo:!!s.is_demo};try{sessionStorage.setItem(ee,JSON.stringify(e))}catch{}}function re(){try{return JSON.parse(sessionStorage.getItem(ee)||"null")}catch{return null}}async function $(s,e={}){let n=Object.assign({},e.headers||{}),i=await fetch(xe+s,Object.assign({},e,{headers:n,credentials:"same-origin"})),o=null;try{o=await i.json()}catch{}if(!i.ok){let l=new Error(o&&o.detail||"HTTP "+i.status);throw l.status=i.status,l.detail=o&&o.detail,l}return o}function R(){_=null;try{sessionStorage.removeItem(ee)}catch{}window.location.hash="#/investigator/login"}function G(s){let e=String(s||"").replace(/-/g,"+").replace(/_/g,"/"),n=e+"=".repeat((4-e.length%4)%4),i=atob(n),o=new Uint8Array(i.length);for(let l=0;l<i.length;l++)o[l]=i.charCodeAt(l);return o}function K(s){let e=new Uint8Array(s),n="";return e.forEach(i=>{n+=String.fromCharCode(i)}),btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Q(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function oe(s,e){let n=Object.assign({},s,{challenge:G(s.challenge)});return e?(s.user&&(n.user=Object.assign({},s.user,{id:G(s.user.id)})),n.excludeCredentials=(s.excludeCredentials||[]).map(i=>Object.assign({},i,{id:G(i.id)}))):n.allowCredentials=(s.allowCredentials||[]).map(i=>Object.assign({},i,{id:G(i.id)})),n}function le(s){if(s&&typeof s.toJSON=="function")try{return s.toJSON()}catch{}let e=null;try{e=s.getTransports?s.getTransports():null}catch{}let n={clientDataJSON:K(s.response.clientDataJSON)};return s.response.attestationObject&&(n.attestationObject=K(s.response.attestationObject)),s.response.authenticatorData&&(n.authenticatorData=K(s.response.authenticatorData)),s.response.signature&&(n.signature=K(s.response.signature)),n.userHandle=s.response.userHandle?K(s.response.userHandle):null,{id:s.id||K(s.rawId),rawId:K(s.rawId),type:s.type,transports:e,response:n}}function ce(s){_={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username,is_demo:!!s.is_demo},_e(_),window.location.hash="#/investigator/overview"}async function $e(s){if(!Q()){a.toast("This browser does not support passkeys. Use password sign-in.","error");return}a.setLoading(s,!0);try{let e=await $("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),n=await navigator.credentials.get({publicKey:oe(e,!1)});if(!n)throw new Error("Passkey sign-in was cancelled.");let i=await $("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:le(n)})});ce(i)}catch(e){a.setLoading(s,!1),a.toast(a.errText(e,"Passkey sign-in failed. Use password sign-in."),"error")}}async function Se(s){let e=document.querySelector("#passkey-status"),n=i=>{e&&(e.textContent=i)};if(_&&_.is_demo){n("Locked on the shared demo account.");return}if(!Q()){n("This browser does not support passkeys.");return}a.setLoading(s,!0);try{let i=await $("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),o=await navigator.credentials.create({publicKey:oe(i,!0)});if(!o)throw new Error("Passkey setup was cancelled.");await $("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:le(o)})}),n("Passkey added. You can sign in with it next time. Your password still works as recovery."),a.toast("Passkey added.","success"),typeof ae=="function"&&await ae()}catch(i){n("Passkey setup failed. You can try again."),a.toast(a.errText(i,"Passkey setup failed."),"error")}finally{a.setLoading(s,!1)}}function Te(s,e){let{overlay:n,close:i}=a.openDialog(`
      <div class="dialog-header"><h2>Replace your PQ keys?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
      <div class="dialog-body stack-sm">
        <p>Your current recipient key is retired. Cases already sealed to it can only be opened with the recovery seed you saved when you registered it.</p>
        <p>A new key pair is generated on this device and signed by the org root.</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-ghost" data-dlg-close>Cancel</button>
        <button class="btn btn-danger" id="rk-replace-confirm">${a.icon("alert")} Replace PQ keys</button>
      </div>`);n.querySelectorAll("[data-dlg-close]").forEach(o=>o.addEventListener("click",()=>i())),n.querySelector("#rk-replace-confirm").addEventListener("click",()=>{i(),de(s,!0,e)})}async function de(s,e,n){let i=document.querySelector("#recipient-key-status"),o=b=>{i&&(i.textContent=b)};if(_&&_.is_demo){o("Locked on the shared demo account.");return}let l=window.VeilPQ,d=window.VeilCrypto;if(!l||!d){o("Post-quantum module unavailable.");return}if(!se){o("Enter your password to wrap your private keys.");return}a.setLoading(s,!0);try{let b=await fetch("/api/v1/config"),f=b.ok?await b.json():{},h=l.generateRecipientKeyMaterial(),m=await l.deriveSecretWrapKey(se,f.case_code_salt||"",_.investigator_id),c=await d.aesGcmEncrypt(m,l.packPrivateSeeds(h),d.toBytes("veildrop-recipient-seeds|v1")),u=d.bytesToHex(pe(pe(c.nonce,c.ciphertext),c.tag)),t=await $("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:d.bytesToHex(h.kemPublicKey),mldsa_public_key:d.bytesToHex(h.dsaPublicKey),x25519_public_key:d.bytesToHex(h.xPublicKey),wrapped_private_key:u,replace_existing:!!e})});o("Registered. The org root signed your public keys ("+(t.algorithm||"")+")."),a.toast(e?"Recipient PQ keys replaced.":"Recipient PQ keys registered.","success"),typeof n=="function"&&n()}catch(b){if(b.status===401){R();return}if(b.status===409){o(a.errText(b,"A recipient key is already registered.")),a.toast(a.errText(b,"A recipient key is already registered."),"warning"),typeof n=="function"&&n();return}o("Registration failed. "+a.errText(b,"Try again.")),a.toast(a.errText(b,"Recipient key registration failed."),"error")}finally{a.setLoading(s,!1)}}function pe(s,e){let n=new Uint8Array(s.length+e.length);return n.set(s,0),n.set(e,s.length),n}let se="",ae=null;function V(s){return s>=1024*1024?(s/(1024*1024)).toFixed(1)+" MB":s>=1024?Math.round(s/1024)+" KB":(s||0)+" B"}function ve(s){return!s||s==="application/octet-stream"?"File":s.includes("pdf")?"PDF":s.includes("spreadsheet")||s.includes("excel")||s.includes("csv")?"Spreadsheet":s.includes("image")?"Image":s.includes("zip")||s.includes("archive")?"Archive":s.includes("json")||s.includes("text")?"Text":s.split("/").pop().toUpperCase()}function Ce(s){return!s||!s.status?"The vault could not be reached. Check your connection and try again.":s.status===401||s.status===403?"That handle and password don't match.":s.status===429?"Too many attempts. Wait a moment and try again.":s.status===400||s.status===422?"Check your handle and password and try again.":s.status>=500?"The vault had a problem. Try again in a moment.":"Sign-in failed. Try again."}let Le={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function Y(s){return Le[s]||s||"Unknown"}function Z(s){return s==="open"||s==="under_review"?"badge-success":s==="closed"||s==="expired"?"badge-outline":"badge-info"}function F(s){return s.reporter_meta&&s.reporter_meta.category||"Uncategorized"}let Ee=["security_admin"];function ue(){return!!_&&Ee.includes(_.role)}function Ae(s){return s.envelope_known?s.envelope?"Sealed":s.envelope_any?"Not sealed to you":"None issued":'<span title="Not reported by the case listing">-</span>'}function qe(s){let e=Number(s&&s.memory_cost)||0,n=e>=1024?Math.round(e/1024)+" MiB":e+" KiB";return"argon2id \xB7 t="+(s?s.time_cost:"?")+" m="+n+" p="+(s?s.parallelism:"?")}let De={1:"hpke-dhkem-x25519-hkdf-sha256-aes256gcm",2:"hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm"};function Ie(s){let e=(s&&s.transports?s.transports:[]).filter(Boolean).join(", ");return"Device passkey"+(e?" ("+e+")":"")}function p(s){return a.esc(s)}function P(s,e,n){let i=/Couldn't/i.test(e)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${s}</div><h2>${e}</h2><p>${n}</p>${i}</section>`}let ge=!1;function Oe(){ge||(ge=!0,document.addEventListener("click",s=>{s.target.closest("[data-retry]")&&window.location.reload()}))}function Re(s){_=re(),s.innerHTML=`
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
      </div>`,a.secretToggles(s);let e=s.querySelector("#login-form"),n=e.querySelector("#i-username"),i=e.querySelector("#i-password"),o=e.querySelector('button[type="submit"]'),l=s.querySelector("#login-error"),d=s.querySelector("#login-error-text"),b=u=>{u.closest(".field").classList.remove("invalid"),u.setAttribute("aria-invalid","false");let t=u.closest(".field").querySelector(".field-error");t&&(t.textContent="")},f=(u,t)=>{u.closest(".field").classList.add("invalid"),u.setAttribute("aria-invalid","true");let v=u.closest(".field").querySelector(".field-error");v&&(v.textContent=t)},h=()=>{l&&l.classList.add("hidden"),d&&(d.textContent="")},m=u=>{l&&d&&(d.textContent=u,l.classList.remove("hidden")),a.toast(u,"error")};[n,i].forEach(u=>u.addEventListener("input",()=>{b(u),h()})),e.addEventListener("submit",async u=>{u.preventDefault();let t=n.value.trim().toLowerCase(),v=i.value.trim();b(n),b(i),h();let r=!0,g=null;if(t||(f(n,"Enter your handle."),g=n,r=!1),v||(f(i,"Enter your recovery password."),g=g||i,r=!1),!r){g&&g.focus();return}a.setLoading(o,!0),o.textContent="Signing in\u2026";try{let w=await $("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:t,password:v})});ce(w)}catch(w){a.setLoading(o,!1),o.textContent="Sign in",m(Ce(w))}});let c=s.querySelector("#passkey-login");if(c&&c.addEventListener("click",()=>$e(c)),!Q()&&c){c.disabled=!0;let u=s.querySelector("#passkey-hint");u&&(u.textContent="This browser has no passkey support. Use password sign-in.")}}let Pe={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function He(s,e,n){if(_=re(),!_){window.location.hash="#/investigator/login";return}let i=(_.username||"").split(/[.\-_\s]+/).filter(Boolean).map(r=>r[0]).join("").toUpperCase().slice(0,2)||"IN";s.innerHTML=`
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(Pe).map(([r,g])=>`
              <a class="nav-item ${r===e?"active":""}" href="#/investigator/${r}"${r===e?' aria-current="page"':""}>
                ${a.icon(g.icon)} <span>${g.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${p(i)}</span>
            <div>
              <div class="t-sm t-semibold">${p(_.username||"Investigator")}</div>
              <div class="t-xs muted">${p((_.role||"investigator").replace(/_/g," ")+(_.is_demo?" \xB7 demo, read-only":""))}</div>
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
      </div>`,s.querySelector("[data-logout]").addEventListener("click",()=>{$("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),R()});let o=s.querySelector(".sidebar"),l=s.querySelector(".sidebar-backdrop"),d=s.querySelector("[data-menu-toggle]"),b=({restoreFocus:r=!1}={})=>{o.classList.remove("open"),l.classList.remove("open"),d.setAttribute("aria-expanded","false"),r&&d.focus()};d.addEventListener("click",()=>{let r=!o.classList.contains("open");if(o.classList.toggle("open",r),l.classList.toggle("open",r),d.setAttribute("aria-expanded",String(r)),r){let g=o.querySelector(".nav-item");g&&g.focus()}}),s.querySelectorAll("[data-sidebar-close], .nav-item").forEach(r=>r.addEventListener("click",()=>b())),o.addEventListener("keydown",r=>{r.key==="Escape"&&o.classList.contains("open")&&(r.preventDefault(),b({restoreFocus:!0}))}),Oe();let f=s.querySelector("[data-search]"),h=s.querySelector("[data-search-count]"),m=s.querySelector("[data-search-toggle]"),c=s.querySelector(".topbar"),u=s.querySelector("#page-host"),t=()=>{let r=f.value.trim(),g=r.toLowerCase(),w=Array.from(u.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),x=0;w.forEach(M=>{let y=!g||M.textContent.toLowerCase().includes(g);M.hidden=!y,y&&x++});let E=u.querySelector(".search-empty");g&&w.length&&x===0?E||(E=document.createElement("div"),E.className="empty search-empty",E.innerHTML=B`<div class="empty-icon">${H(a.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${r}”. Clear the filter to see all cases.</p>`,u.appendChild(E)):E&&E.remove(),g&&w.length?(h.textContent=x+" of "+w.length+" cases",h.classList.add("show")):(h.textContent="",h.classList.remove("show"))},v=({restoreFocus:r=!1}={})=>{c.classList.remove("search-open"),m.setAttribute("aria-expanded","false"),f.value="",t(),r&&m.focus()};f.addEventListener("input",t),f.addEventListener("keydown",r=>{r.key==="Escape"&&c.classList.contains("search-open")&&(r.preventDefault(),v({restoreFocus:!0}))}),m&&m.addEventListener("click",()=>{let r=!c.classList.contains("search-open");c.classList.toggle("search-open",r),m.setAttribute("aria-expanded",String(r)),r?f.focus():v()}),new MutationObserver(t).observe(u,{childList:!0,subtree:!0}),$("/api/v1/investigator/session").catch(r=>{r.status===401&&(R(),a.toast("Your session expired. Sign in again.","warning"))}),be(s,e,n)}function be(s,e,n){let i=s.querySelector("#page-host");e==="overview"?Me(i):e==="cases"?je(i):e==="critical"?Be(i):e==="case"?Ke(i,n):e==="security"?Qe(i):e==="audit"?Ze(i):e==="settings"&&es(i)}function te(s){s.querySelectorAll("[data-href]").forEach(e=>e.addEventListener("click",n=>{let i=n.target.closest("[data-href]");i&&(n.target.closest("button")||n.target.closest("a")||n.target.closest("input")||i.dataset.href.startsWith("http")||(window.location.hash=i.dataset.href))}))}async function Me(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await $("/api/v1/investigator/cases")).cases||[]).filter(v=>v.case_id)}catch(t){if(t.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load cases",p(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=e.filter(t=>t.status!=="closed"&&t.status!=="expired"),i=n.filter(t=>t.status==="waiting"),o=Date.now(),l=n.filter(t=>t.expires_at&&new Date(t.expires_at).getTime()-o<=7*864e5),d=e.filter(t=>t.status==="closed"||t.status==="expired"),b=e.slice().sort((t,v)=>new Date(v.created_at)-new Date(t.created_at)).slice(0,4),f=n.filter(t=>t.expires_at).sort((t,v)=>new Date(t.expires_at)-new Date(v.expires_at)).slice(0,4),h=new Date().getHours(),m=h<12?"Good morning":h<18?"Good afternoon":"Good evening",c=_.username||"Investigator",u=t=>`
      <a class="case-row" href="#/investigator/case/${encodeURIComponent(t.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${Z(t.status)}"><span class="dot"></span> ${p(Y(t.status))}</span>
            <span class="badge badge-outline mono">${p(t.case_id)}</span>
          </div>
          <div class="case-title">${p(F(t))}</div>
          <div class="case-meta-line">${t.expires_at?"Expires "+a.timeAgo(t.expires_at):"No expiry"} \xB7 ${p(t.permission||"read")} access</div>
        </div>
      </a>`;s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${m}, ${p(c)}</h1>
            <p class="page-sub">${a.formatDate(new Date)} \xB7 ${n.length} active case${n.length===1?"":"s"} assigned to you</p>
          </div>
          <div class="row">
            <button class="btn btn-secondary" data-go="/investigator/cases">${a.icon("file")} All cases</button>
          </div>
        </div>

        <div class="grid g4 metric-grid">
          <div class="card metric"><span class="metric-label">Active cases</span><span class="metric-value">${n.length}</span><span class="metric-delta">Assigned to you</span></div>
          <div class="card metric"><span class="metric-label">Awaiting action</span><span class="metric-value">${i.length}</span><span class="metric-delta">Status: waiting</span></div>
          <div class="card metric"><span class="metric-label">Expiring \u2264 7 days</span><span class="metric-value">${l.length}</span><span class="metric-delta">Review before retention</span></div>
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${d.length}</span><span class="metric-delta">Historical</span></div>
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
      </div>`,te(s)}let Ue=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],z=6;async function je(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e,n=ue();try{if(n)try{e=((await $("/api/v1/admin/cases")).cases||[]).filter(v=>v.case_id).map(v=>({...v,envelope_known:v.envelope_known===!0}))}catch(t){if(t.status!==403)throw t;n=!1}n||(e=((await $("/api/v1/investigator/cases")).cases||[]).filter(v=>v.case_id).map(v=>({...v,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(t){if(t.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load cases",p(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i="all",o="all",l="created",d="desc",b=1,f=[...new Set(e.map(t=>F(t)))].sort(),h=()=>{let t=e.slice();i==="active"&&(t=t.filter(y=>y.status!=="closed"&&y.status!=="expired")),i==="resolved"&&(t=t.filter(y=>y.status==="closed"||y.status==="expired")),i==="unassigned"&&(t=t.filter(y=>!y.is_assigned)),o!=="all"&&(t=t.filter(y=>F(y)===o)),t.sort((y,D)=>{let O=l==="created"?"created_at":"expires_at",C=y[O]?new Date(y[O]).getTime():null,L=D[O]?new Date(D[O]).getTime():null;return C===null&&L===null?0:C===null?1:L===null?-1:d==="asc"?C-L:L-C});let v=Math.max(1,Math.ceil(t.length/z));b=Math.min(b,v);let r=t.slice((b-1)*z,b*z),g=s.querySelector("#cases-tbody"),w=d==="asc"?"\u25B2":"\u25BC";s.querySelectorAll(".th-sort").forEach(y=>{let D=y.dataset.sort===l;y.classList.toggle("sorted",D),y.querySelector(".sort-arrow").textContent=D?w:"";let O=y.closest("th");O&&O.setAttribute("aria-sort",D?d==="asc"?"ascending":"descending":"none")});let x={all:e.length,active:e.filter(y=>y.status!=="closed"&&y.status!=="expired").length,resolved:e.filter(y=>y.status==="closed"||y.status==="expired").length,unassigned:e.filter(y=>!y.is_assigned).length};s.querySelectorAll(".tab").forEach(y=>{let D=y.dataset.tab===i;y.setAttribute("aria-selected",String(D)),y.tabIndex=D?0:-1;let O=y.querySelector(".tab-count");O&&(O.textContent=x[y.dataset.tab])});let E=s.querySelector("#cases-panel");E&&E.setAttribute("aria-labelledby","cases-tab-"+i);let M=s.querySelector(".page-head .page-sub");if(M&&(M.textContent=`${x.active} active \xB7 ${x.resolved} closed or expired`),s.querySelector(".pagination-info").textContent=`${t.length?(b-1)*z+1:0}\u2013${Math.min(b*z,t.length)} of ${t.length}`,s.querySelector("#page-prev").disabled=b<=1,s.querySelector("#page-next").disabled=b>=v,!r.length){g.innerHTML=B`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${H(a.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;return}g.innerHTML=r.map(y=>`
        <tr data-href="/investigator/case/${encodeURIComponent(y.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${p(F(y))}</div>
            <div class="mono muted">${p(y.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${Z(y.status)}"><span class="dot"></span> ${p(Y(y.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${p(y.permission||(y.is_assigned?"read":"unassigned"))}</td>
          <td data-label="Envelope" class="cell-secondary">${Ae(y)}</td>
          <td data-label="Created" class="cell-secondary">${a.timeAgo(y.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${y.expires_at?a.formatDate(y.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${y.is_assigned?`<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(y.case_id)}" aria-label="Open case ${p(y.case_id)}">${a.icon("arrow")}</a>`:`<button class="btn btn-primary btn-xs" data-assign="${p(y.case_id)}" aria-label="Assign case ${p(y.case_id)} to me">${a.icon("plus")} Assign</button>`}
          </td>
        </tr>`).join(""),te(s)},m={all:e.length,active:e.filter(t=>t.status!=="closed"&&t.status!=="expired").length,resolved:e.filter(t=>t.status==="closed"||t.status==="expired").length,unassigned:e.filter(t=>!t.is_assigned).length};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${m.active} active \xB7 ${m.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${a.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${Ue.map(t=>`<button class="tab" role="tab" id="cases-tab-${t.key}" aria-selected="${t.key===i}" aria-controls="cases-panel" tabindex="${t.key===i?0:-1}" data-tab="${t.key}">${t.label}<span class="tab-count">${m[t.key]}</span></button>`).join("")}
        </div>

        <div class="card" id="cases-panel" role="tabpanel" aria-labelledby="cases-tab-all" tabindex="0">
          <div class="card-toolbar">
            <span class="field-hint">${n?"All cases in the vault. Unassigned cases show an Assign button.":"Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${f.map(t=>`<option value="${p(t)}">${p(t)}</option>`).join("")}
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
      </div>`;let c=(t,v)=>{if(i=t,b=1,h(),v){let r=s.querySelector("#cases-tab-"+t);r&&r.focus()}};s.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>c(t.dataset.tab,!1)));let u=s.querySelector('.tabs[role="tablist"]');u&&u.addEventListener("keydown",t=>{let v=Array.from(u.querySelectorAll('[role="tab"]')),r=v.indexOf(document.activeElement);if(r<0)return;let g=null;t.key==="ArrowRight"||t.key==="ArrowDown"?g=v[(r+1)%v.length]:t.key==="ArrowLeft"||t.key==="ArrowUp"?g=v[(r-1+v.length)%v.length]:t.key==="Home"?g=v[0]:t.key==="End"&&(g=v[v.length-1]),g&&(t.preventDefault(),c(g.dataset.tab,!0))}),s.querySelector("#case-category").addEventListener("change",t=>{o=t.target.value,b=1,h()}),s.querySelectorAll(".th-sort").forEach(t=>t.addEventListener("click",()=>{t.dataset.sort===l?d=d==="asc"?"desc":"asc":(l=t.dataset.sort,d="desc"),b=1,h()})),s.querySelector("#page-prev").addEventListener("click",()=>{b>1&&(b--,h())}),s.querySelector("#page-next").addEventListener("click",()=>{b++,h()}),s.addEventListener("click",async t=>{let v=t.target.closest("[data-assign]");if(!v)return;t.stopPropagation();let r=v.dataset.assign;v.disabled=!0,v.textContent="Assigning\u2026";try{await $("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:r,investigator_id:_.investigator_id,permission:"admin"})}),a.toast("Case assigned to you.","success");let g=e.find(w=>w.case_id===r);g&&(g.is_assigned=!0,g.permission="admin"),h()}catch(g){a.toast(a.errText(g,"Assignment failed."),"error"),v.disabled=!1,v.textContent="Assign"}}),h()}let ye=7;function Ne(s){let e=[];if(s.status==="waiting"&&e.push("Awaiting your action"),s.expires_at){let n=(new Date(s.expires_at).getTime()-Date.now())/864e5;n<0?e.push("Past retention date"):n<=ye&&e.push(`Expires in ${Math.max(0,Math.round(n))} day${Math.round(n)===1?"":"s"}`)}return e}async function Be(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await $("/api/v1/investigator/cases")).cases||[]).filter(l=>l.case_id)}catch(o){if(o.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load the queue",p(a.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=e.filter(o=>o.status!=="closed"&&o.status!=="expired").map(o=>({...o,reasons:Ne(o)})).filter(o=>o.reasons.length).sort((o,l)=>{let d=o.expires_at?new Date(o.expires_at).getTime():1/0,b=l.expires_at?new Date(l.expires_at).getTime():1/0;return d-b}),i=n.length?n.map(o=>`
        <tr data-href="/investigator/case/${encodeURIComponent(o.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${p(F(o))}</div>
            <div class="mono muted">${p(o.case_id)}</div>
          </td>
          <td data-label="Why">${o.reasons.map(l=>`<span class="badge badge-warning"><span class="dot"></span> ${p(l)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${Z(o.status)}"><span class="dot"></span> ${p(Y(o.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${p(o.permission||"read")}</td>
          <td data-label="Expires" class="cell-secondary">${o.expires_at?a.formatDate(o.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            <a class="btn-icon" href="#/investigator/case/${encodeURIComponent(o.case_id)}" aria-label="Open case ${p(o.case_id)}">${a.icon("arrow")}</a>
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
      </div>`,te(s)}async function Ke(s,e){let n=e&&e.id||"";s.innerHTML=B`<div class="card card-pad" aria-busy="true">${H(a.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;let i;try{i=await $("/api/v1/investigator/cases/"+encodeURIComponent(n))}catch(c){if(c.status===401){R();return}if(c.status===410){let v=String(c.detail||"").toLowerCase().indexOf("closed")>=0?"This case was closed.":"This case has expired.";s.innerHTML=B`
          <div class="page">
            <div class="card card-pad">
              ${H(P(a.icon("clock"),"Case is no longer available",p(v+" Closed and expired cases can no longer be opened. Ask for a new assignment or pick another case.")))}
              <div class="row row-tight mt-4">
                <a class="btn btn-secondary" href="#/investigator/cases" data-go="/investigator/cases">Back to cases</a>
              </div>
            </div>
          </div>`;return}let u=c.status===404?"Case not found":"Couldn't load the case";s.innerHTML=B`
        <div class="page">
          <div class="card card-pad">
            ${H(P(a.icon("alert"),u,p(a.errText(c,"The vault is unreachable. Try again."))))}
          </div>
        </div>`;return}let o=["Conversation","Evidence","Security"],l=i.reporter_meta&&i.reporter_meta.category||"Uncategorized";s.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${a.icon("arrow")}</a>
              <span class="badge badge-outline mono">${p(i.case_id)}</span>
              <span class="badge ${Z(i.status)}"><span class="dot"></span> ${p(Y(i.status))}</span>
              <span class="badge badge-info">${p(l)}</span>
            </div>
            <h1>Case ${p(i.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${o.map((c,u)=>`<button class="tab" role="tab" id="case-tab-${u}" aria-selected="${u===0}" aria-controls="case-ws" tabindex="${u===0?0:-1}" data-tab="${u}">${c}${u<2?`<span class="tab-count" data-case-count="${u}">${u===0?(i.messages||[]).length:(i.evidence||[]).length}</span>`:""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${p(l)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${p(Y(i.status))}</span></div>
                  <div class="kv-row"><span class="kv-label">Your access</span><span class="kv-value">${p(i.permission||"read")}</span></div>
                  <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${a.formatDateTime(i.created_at)}</span></div>
                  <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${i.expires_at?a.formatDateTime(i.expires_at):"\u2014"}</span></div>
                  <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${i.crypto_version}</span></div>
                  <div class="kv-row"><span class="kv-label">Envelope</span><span class="kv-value">${i.envelope?p(i.envelope.algorithm)+" \xB7 k"+i.envelope.key_version:"None issued to you"}</span></div>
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
      </div>`;let d=s.querySelector("#case-ws"),b=()=>{s.querySelectorAll("[data-case-count]").forEach(c=>{let u=Number(c.dataset.caseCount);c.textContent=u===0?(i.messages||[]).length:(i.evidence||[]).length})},f=(c,u)=>{s.querySelectorAll(".tab").forEach((v,r)=>{let g=r===c;v.setAttribute("aria-selected",String(g)),v.tabIndex=g?0:-1});let t=s.querySelector("#case-ws");if(t&&t.setAttribute("aria-labelledby","case-tab-"+c),b(),c===0?Ye(d,i,b):c===1?Fe(d,i):Ge(d,i),u){let v=s.querySelector("#case-tab-"+c);v&&v.focus()}};s.querySelectorAll(".tab").forEach((c,u)=>c.addEventListener("click",()=>f(u,!1)));let h=s.querySelector('.tabs[role="tablist"]');h&&h.addEventListener("keydown",c=>{let u=Array.from(h.querySelectorAll('[role="tab"]')),t=u.indexOf(document.activeElement);if(t<0)return;let v=null;c.key==="ArrowRight"||c.key==="ArrowDown"?v=u[(t+1)%u.length]:c.key==="ArrowLeft"||c.key==="ArrowUp"?v=u[(t-1+u.length)%u.length]:c.key==="Home"?v=u[0]:c.key==="End"&&(v=u[u.length-1]),v&&(c.preventDefault(),f(Number(v.dataset.tab),!0))});let m=s.querySelector("#btn-reassign");m&&m.addEventListener("click",()=>Xe(i)),f(0,!1)}function Ve(s){try{let e=JSON.parse(s);if(e&&typeof e=="object"&&(e.category||e.title)){let n=[];if(e.category&&n.push(`<div class="report-field"><span class="report-label">Category</span><span>${p(e.category)}</span></div>`),e.title&&n.push(`<div class="report-field"><span class="report-label">Title</span><span>${p(e.title)}</span></div>`),e.summary&&n.push(`<div class="report-field"><span class="report-label">Summary</span><span>${p(e.summary)}</span></div>`),e.details&&n.push(`<div class="report-field"><span class="report-label">Details</span><span>${p(e.details)}</span></div>`),n.length)return`<div class="report-body">${n.join("")}</div>`}}catch{}return p(s)}function he(s,e){let n=s.sender_type==="reporter"?"Reporter":"Investigator";return e&&s._plaintext&&!(s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at)?`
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
        <div class="burn-card sealed-card" data-burn="${p(s.message_id)}">
          <span class="file-icon icon-warning">${a.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${a.timeAgo(s.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${p(s.message_id)}">Reveal message</button>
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
      </div>`}function Ye(s,e,n){Array.isArray(e.messages)||(e.messages=[]);let i=e.messages,o=e.envelope&&e.envelope.wrapped_dek,l=e.permission!=="read",d=e._dek||null,b=!!d;function f(){let h=s.querySelector("#inv-thread");if(!h)return;let m=!!d;h.innerHTML=i.length?i.map(c=>he(c,m)).join(""):P(a.icon("edit"),"No messages yet","Send a message below to start the conversation."),h.querySelectorAll("[data-reveal]").forEach(c=>c.addEventListener("click",async()=>{let u=c.dataset.reveal,t=i.find(w=>w.message_id===u);if(!t||!d)return;let v=c.textContent;c.disabled=!0,c.textContent="Revealing\u2026";let r=null;try{r=await $(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages/${encodeURIComponent(u)}/consume`,{method:"POST"})}catch(w){c.disabled=!1,c.textContent=v,a.toast("Couldn't reveal: "+a.errText(w,"the vault didn't respond")+". The message is still sealed.","error");return}let g=null;try{let w=r&&r.ciphertext?r.ciphertext:"",x=r&&r.nonce?r.nonce:"",E=r&&r.tag?r.tag:"",M=r&&r.aad?r.aad:"",y=M?k.parseObjectAad(k.hexToBytes(M)):null;if(y&&w&&x&&E){let D=await k.decryptObject(d,y.purpose,y.objectId,k.hexToBytes(w),k.hexToBytes(x),k.hexToBytes(E),y.version);g=k.toUtf8(D)}}catch{g=null}t.consumed_at=new Date().toISOString(),t._plaintext=g,f(),a.toast(g===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")}))}if(s.innerHTML=`
      <div class="card card-pad">
        ${o?`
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
        ${o?l?`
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
      </div>`,a.secretToggles(s),o){let h=s.querySelector("#inv-unlock"),m=s.querySelector("#inv-unlock-panel"),c=s.querySelector("#inv-recovery"),u=s.querySelector("#inv-recovery-error"),t=s.querySelector("#inv-unlock-alert"),v=s.querySelector("#inv-unlock-alert-text"),r=s.querySelector("#inv-msg"),g=s.querySelector("#inv-send"),w=s.querySelector("#inv-composer-note span"),x=h?h.innerHTML:"",E=C=>{if(!r)return;r.disabled=!C,g&&(g.disabled=!C);let L=s.querySelector("#inv-burn");L&&(L.disabled=!C),r.placeholder=C?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message",w&&(w.textContent=C?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message")};E(b);let M=()=>{c&&(c.closest(".field").classList.remove("invalid"),c.setAttribute("aria-invalid","false")),u&&(u.textContent=""),t&&t.classList.add("hidden"),v&&(v.textContent="")},y=C=>{t&&v&&(v.textContent=C,t.classList.remove("hidden"))},D=()=>{h&&(a.setLoading(h,!1),h.innerHTML=H(x))},O=(C,L)=>{D(),y(C),L&&c&&c.focus()};if(c&&c.addEventListener("input",M),m&&m.addEventListener("submit",async C=>{C.preventDefault();let L=c.value.trim();if(M(),!L){c.closest(".field").classList.add("invalid"),c.setAttribute("aria-invalid","true"),u&&(u.textContent="Enter your password or the reporter's case code."),c.focus();return}let j=String(e.envelope&&e.envelope.algorithm||"").startsWith("hybrid-"),N=e.reporter_envelope&&e.reporter_envelope.wrapped_dek?e.reporter_envelope:!j&&e.envelope&&e.envelope.wrapped_dek?e.envelope:null;a.setLoading(h,!0),h.textContent="Decrypting\u2026";try{let S=window.VeilPQ,I=null;if(S&&j)try{let T=await $("/api/v1/config").catch(()=>({})),q=await $("/api/v1/investigator/keys/recipient"),A=q&&q.key;if(A){let X=k.hexToBytes(A.mlkem_public_key),ss=k.hexToBytes(A.mldsa_public_key),as=k.hexToBytes(A.x25519_public_key),ts=k.hexToBytes(A.root_signature),ne=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",me=ne?k.hexToBytes(ne):null,ns=!q.root_public_key||String(q.root_public_key).toLowerCase()===ne.toLowerCase();if(me&&ns&&S.verifyRecipientKey(me,ts,A.investigator_id,X,ss,as)){let is=await S.deriveSecretWrapKey(L,T&&T.case_code_salt||"",A.investigator_id),W=k.hexToBytes(A.wrapped_private_key),rs=W.slice(0,12),os=W.slice(W.length-16),ls=W.slice(12,W.length-16),cs=await k.aesGcmDecrypt(is,ls,rs,os,k.toBytes("veildrop-recipient-seeds|v1")),ke=S.unpackPrivateSeeds(cs),ds=S.mlKemKeygen(ke.kemSeed),ie=k.hexToBytes(e.envelope.wrapped_dek),ps=ie.slice(0,32),vs=ie.slice(32,1120),us=ie.slice(1120),gs=S.hybridDecapsulate(vs,ps,ds.secretKey,ke.xSeed);I=await k.unwrapDek(gs,us)}}}catch{I=null}if(!I){let T=S?S.parseCode(L):null,q=/^[0-9a-fA-F]{64}$/.test(L);if(N&&(T||q)){let A;if(T){let X=await $("/api/v1/config").catch(()=>({}));A=(await S.deriveCaseKeys(T,X&&X.case_code_salt||"")).kek}else A=await k.deriveKek(k.hexToBytes(L.toLowerCase()));I=await k.unwrapDek(A,k.hexToBytes(N.wrapped_dek))}else{if(j)throw new Error("unlock failed");O("This case opens only with the reporter's 7-word case code. Check the code and try again.",!0);return}}d=I,e._dek=d;for(let T of i)if(!(!T.aad||T._plaintext)&&!(T.burn_after_read&&T.sender_type==="reporter"&&!T.consumed_at))try{let q=k.parseObjectAad(k.hexToBytes(T.aad));if(!q){T._plaintext=null;continue}let A=await k.decryptObject(d,q.purpose,q.objectId,k.hexToBytes(T.ciphertext),k.hexToBytes(T.nonce),k.hexToBytes(T.tag),q.version);T._plaintext=k.toUtf8(A)}catch{T._plaintext=null}f(),m&&(m.hidden=!0),E(!0),D(),a.toast("Conversation decrypted.","success")}catch(S){let I=S&&S.status?a.errText(S,"The case could not be unlocked. Try again."):!j&&N?"This case opens only with the reporter's 7-word case code. Check the code and try again.":"That password or case code didn't unlock this case.";O(I,!0)}}),g){let C=async U=>{if(!d){a.toast("Unlock the conversation first.","error");return}let j=(r.value||"").trim();if(!j)return;g.disabled=!0;let N=s.querySelector("#inv-burn");N&&(N.disabled=!0);try{let S="msg-"+k.uuid(),I=await k.encryptObject(d,"message",S,k.toBytes(j)),T=k.bytesToHex(k.objectAad("message",S)),q=new FormData;q.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:k.bytesToHex(I.nonce),tag:k.bytesToHex(I.tag),aad:T,ciphertext:k.bytesToHex(I.ciphertext),crypto_version:1})),q.append("burn_after_read",String(U));let A=await $(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages`,{method:"POST",body:q});i.push({message_id:A.message_id,sender_type:"investigator",ciphertext:k.bytesToHex(I.ciphertext),nonce:k.bytesToHex(I.nonce),tag:k.bytesToHex(I.tag),aad:T,crypto_version:1,burn_after_read:U,consumed_at:null,created_at:A.created_at,_plaintext:j}),f(),typeof n=="function"&&n(),r.value="",U&&a.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),a.toast(U?"Sent as burn-on-read.":"Message sent.","success")}catch(S){S&&(S.status===401||S.detail?.includes("Session")||S.detail?.includes("session"))?a.toast("Session expired. Refresh the page and log in again.","error"):a.toast(a.errText(S,"Failed to send message."),"error")}finally{d&&E(!0)}};g.addEventListener("click",()=>C(!1));let L=s.querySelector("#inv-burn");L&&L.addEventListener("click",()=>{if(!d){a.toast("Unlock the conversation first.","error");return}if(!(r.value||"").trim()){a.toast("Write a message first.","error");return}let{overlay:j,close:N}=a.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${a.icon("flame")} Confirm burn-on-read</button>
              </div>`);j.querySelector("[data-confirm-burn]").addEventListener("click",()=>{N(),C(!0)}),j.querySelectorAll("[data-dlg-close]").forEach(S=>S.addEventListener("click",()=>N()))}),r.addEventListener("keydown",U=>{U.key==="Enter"&&(U.ctrlKey||U.metaKey)&&(U.preventDefault(),C(!1))})}}}function Fe(s,e){let n=e.evidence||[];s.innerHTML=`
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
            <button type="button" class="card card-clickable ev-item ev-item-btn" data-evidence="${p(i.evidence_id)}" data-searchable>
              <span class="row">
                <span class="file-icon">${a.icon("file")}</span>
                <span class="file-meta">
                  <span class="file-name">${p(ve(i.content_type))} \xB7 ${p(String(i.evidence_id||"").slice(0,8))}</span>
                  <span class="file-info"><span>${V(i.original_size)} original</span><span>${V(i.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>Uploaded ${a.timeAgo(i.created_at)} \xB7 sealed</span></span>
            </button>`).join(""):P(a.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,s.querySelectorAll(".ev-item").forEach(i=>i.addEventListener("click",async()=>{let o=i.dataset.evidence,l=n.find(c=>String(c.evidence_id)===o);if(!l)return;let{overlay:d,close:b}=a.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Type</span><span class="kv-value">${p(ve(l.content_type))}</span></div>
            <div class="kv-row"><span class="kv-label">Evidence ID</span><span class="kv-value mono">${p(l.evidence_id)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${V(l.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Sealed size</span><span class="kv-value">${V(l.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${p(l.content_type||"application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${a.formatDateTime(l.created_at)}</span></div>
            <div class="kv-row"><span class="kv-label">Vault object</span><span class="kv-value mono">${p(l.object_key||"\u2014")}</span></div>
          </div>
          ${e._dek?"":`<p class="field-hint mt-4">${a.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download">${a.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${a.icon("lock")} Decrypt &amp; view</button>
        </div>`);d.querySelectorAll("[data-dlg-close]").forEach(c=>c.addEventListener("click",()=>b()));let f=d.querySelector("#ev-download"),h=f.innerHTML;f.addEventListener("click",async()=>{f.disabled=!0,f.textContent="Downloading\u2026";try{let c=await $(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(o)}`),u=c.encrypted_data&&c.encrypted_data.match(/.{1,2}/g)||[],t=new Uint8Array(u.map(x=>parseInt(x,16))),v=new Blob([t],{type:"application/octet-stream"}),r=document.createElement("a"),g=URL.createObjectURL(v);r.href=g;let w=(l.object_key||"evidence").split("/").pop();r.download=w.endsWith(".enc")?w:w+".enc",document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(g),5e3),a.toast("Sealed ciphertext copy downloaded.","success")}catch(c){a.toast(a.errText(c,"Download failed."),"error")}finally{f.disabled=!1,f.innerHTML=H(h)}});let m=d.querySelector("#ev-decrypt");if(e._dek){m.disabled=!1;let c=m.innerHTML;m.addEventListener("click",async()=>{m.disabled=!0,m.textContent="Decrypting\u2026";try{let u=await $(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(o)}`),t=u.crypto_metadata;if(typeof t=="string")try{t=JSON.parse(t)}catch{t={}}t=t||{};let v=t.file_id||t.object_key||l.object_key||"";if(!v)throw new Error("Evidence object id missing from metadata");let r=await k.decryptFileAny(e._dek,v,k.hexToBytes(u.encrypted_data)),g=ze(l.content_type);g===".bin"&&(g=Je(r));let w="veildrop-evidence-"+o.slice(0,8)+g;We(r,w,l.content_type||"application/octet-stream"),a.toast("Evidence decrypted and downloaded.","success")}catch(u){a.toast(a.errText(u,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{m.disabled=!1,m.innerHTML=H(c)}})}}))}function ze(s){if(!s)return".bin";let e={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(e[s])return e[s];let n=s.split("/");return n.length===2&&n[0]==="image"?"."+n[1]:".bin"}function Je(s){let e=s||[];if(e.length>=5&&e[0]===37&&e[1]===80&&e[2]===68&&e[3]===70&&e[4]===45)return".pdf";if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return".jpg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return".png";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return".gif";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return".webp";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===65&&e[10]===86&&e[11]===69)return".wav";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===65&&e[9]===86&&e[10]===73&&e[11]===32)return".avi";if(e.length>=8&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112)return".mp4";if(e.length>=10&&e[0]===73&&e[1]===68&&e[2]===51&&(e[3]===2||e[3]===3||e[3]===4))return".mp3";if(e.length>=4&&e[0]===102&&e[1]===76&&e[2]===97&&e[3]===67)return".flac";if(e.length>=27&&e[0]===79&&e[1]===103&&e[2]===103&&e[3]===83&&e[4]===0)return".ogg";if(e.length>=4&&e[0]===26&&e[1]===69&&e[2]===223&&e[3]===163)return".webm";if(e.length>=4&&e[0]===80&&e[1]===75&&(e[2]===3||e[2]===5||e[2]===7)&&(e[3]===4||e[3]===6||e[3]===8)){let o=new TextDecoder("utf-8",{fatal:!1}).decode(e.subarray(0,Math.min(e.length,65536)));return o.includes("word/")?".docx":o.includes("xl/")?".xlsx":o.includes("ppt/")?".pptx":".zip"}if(e.length>=4&&e[0]===82&&e[1]===97&&e[2]===114&&e[3]===33)return".rar";if(e.length>=6&&e[0]===55&&e[1]===122&&e[2]===188&&e[3]===175&&e[4]===39&&e[5]===28)return".7z";if(e.length>=2&&e[0]===31&&e[1]===139)return".gz";if(e.length>=14&&e[0]===66&&e[1]===77&&e[6]===0&&e[7]===0&&e[8]===0&&e[9]===0)return".bmp";if(e.length>=4&&(e[0]===73&&e[1]===73&&e[2]===42&&e[3]===0||e[0]===77&&e[1]===77&&e[2]===0&&e[3]===42))return".tif";let n=e.subarray(0,Math.min(e.length,4096)),i=n.length>0;for(let o=0;o<n.length;o++){let l=n[o];if(l===0||l<9||l>13&&l<32){i=!1;break}}if(i)try{return new TextDecoder("utf-8",{fatal:!0}).decode(n),".txt"}catch{}return".bin"}function We(s,e,n){let i=new Blob([s],{type:n}),o=URL.createObjectURL(i),l=document.createElement("a");l.href=o,l.download=e,document.body.appendChild(l),l.click(),l.remove(),setTimeout(()=>URL.revokeObjectURL(o),5e3)}function Ge(s,e){s.innerHTML=`
      <div class="grid g2">
        <div class="card">
          <div class="card-header"><h2>Envelope</h2><span class="sec-badge ${e.envelope?"verified":""}">${e.envelope?a.icon("check")+" Issued":a.icon("alert")+" Not issued"}</span></div>
          <div class="card-body">
            ${e.envelope?`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Algorithm</span><span class="kv-value mono">${p(e.envelope.algorithm)}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value mono">v${e.envelope.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Wrapped DEK</span><span class="kv-value mono">${p(String(e.envelope.wrapped_dek||"").slice(0,24))}\u2026</span></div>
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
              <div class="kv-row"><span class="kv-label">Reporter meta</span><span class="kv-value">${e.reporter_meta?p(JSON.stringify(e.reporter_meta)):"None"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(e.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(e.evidence||[]).length}</span></div>
            </div>
          </div>
        </div>
      </div>`}async function Qe(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=await $("/api/v1/investigator/policy")}catch(i){if(i.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load policy",p(a.errText(i,"The vault is unreachable. Try again.")))}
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
                <div class="kv-row"><span class="kv-label">Active suite</span><span class="kv-value mono">${p(n)}</span></div>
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
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">${p(qe(e.argon2))}</span></div>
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
      </div>`}let J={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function Ze(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await $("/api/v1/investigator/audit?limit=200")).events||[]).filter(d=>d.event_id)}catch(l){if(l.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${P(a.icon("alert"),"Couldn't load the audit log",p(a.errText(l,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n="all",i=[...new Set(e.map(l=>l.event_type))].sort(),o=()=>{let l=e.slice();n!=="all"&&(l=l.filter(d=>d.severity===n)),s.querySelectorAll(".filter-chip").forEach(d=>{d.setAttribute("aria-pressed",String(d.dataset.value===n))}),s.querySelector("#audit-count").textContent=`${l.length} events`,s.querySelector("#audit-tbody").innerHTML=l.map(d=>{let b=J[d.severity]||J.info,f=d.event_hash?String(d.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${p(d.event_id)}">
            <td data-label="Time" class="cell-secondary">${a.formatDateTime(d.created_at)}</td>
            <td data-label="Severity"><span class="badge ${b.cls}"><span class="dot"></span> ${b.label}</span></td>
            <td data-label="Event"><span class="mono">${p(d.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${p(d.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${p(d.investigator_id?d.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${p(f)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${p(d.event_id)}" aria-label="Open event ${p(d.event_type)}">${a.icon("arrow")}</button>
            </td>
          </tr>`}).join("")||`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${a.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`,s.querySelectorAll("[data-audit]").forEach(d=>d.addEventListener("click",b=>{if(b.target.closest("button, a"))return;let f=e.find(h=>String(h.event_id)===d.dataset.audit);f&&fe(f)})),s.querySelectorAll("[data-audit-open]").forEach(d=>d.addEventListener("click",b=>{b.stopPropagation();let f=e.find(h=>String(h.event_id)===d.dataset.auditOpen);f&&fe(f)}))};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${a.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(J).map(([l,d])=>`<button class="filter-chip" data-value="${l}" aria-pressed="false">${d.label}</button>`).join("")}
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
      </div>`,s.querySelectorAll(".filter-chip").forEach(l=>l.addEventListener("click",()=>{n=l.dataset.value,o()})),s.querySelector('[data-action="export"]').addEventListener("click",()=>{let l="timestamp,severity,event_type,case_id,investigator_id,event_hash",d=e.map(m=>[m.created_at,m.severity,m.event_type,m.case_id||"",m.investigator_id||"",m.event_hash||""].map(c=>'"'+String(c??"").replace(/"/g,'""')+'"').join(",")),b=new Blob([l+`
`+d.join(`
`)],{type:"text/csv"}),f=document.createElement("a"),h=URL.createObjectURL(b);f.href=h,f.download="veildrop-audit.csv",document.body.appendChild(f),f.click(),f.remove(),setTimeout(()=>URL.revokeObjectURL(h),5e3),a.toast("Audit export downloaded.","success")}),o()}function fe(s){let e=J[s.severity]||J.info,{drawer:n,close:i}=a.openDrawer(`
      <div class="drawer-head">
        <div>
          <span class="badge ${e.cls}"><span class="dot"></span> ${e.label}</span>
          <span class="badge badge-outline mono">${p(String(s.event_type))}</span>
        </div>
        <button class="btn-icon" data-drawer-close aria-label="Close">${a.icon("x")}</button>
      </div>
      <div class="drawer-body">
        <h2>${p(s.event_type)}</h2>
        <p class="page-sub mb-6">Tamper-evident security event recorded by the vault.</p>
        <div class="kv">
          <div class="kv-row"><span class="kv-label">Event ID</span><span class="kv-value mono">${p(s.event_id)}</span></div>
          <div class="kv-row"><span class="kv-label">Severity</span><span class="kv-value">${p(s.severity)}</span></div>
          <div class="kv-row"><span class="kv-label">Case</span><span class="kv-value mono">${p(s.case_id||"\u2014")}</span></div>
          <div class="kv-row"><span class="kv-label">Investigator</span><span class="kv-value mono">${p(s.investigator_id||"system")}</span></div>
          <div class="kv-row"><span class="kv-label">Timestamp</span><span class="kv-value">${a.formatDateTime(s.created_at)}</span></div>
          <div class="kv-row"><span class="kv-label">Content hash</span><span class="kv-value mono">${p(s.event_hash||"\u2014")}</span></div>
          ${s.details?`<div class="kv-row"><span class="kv-label">Details</span><span class="kv-value mono">${p(JSON.stringify(s.details))}</span></div>`:""}
        </div>
      </div>
      <div class="drawer-foot">
        <button class="btn btn-ghost" data-drawer-close>Close</button>
      </div>`);n.querySelectorAll("[data-drawer-close]").forEach(o=>o.addEventListener("click",()=>i()))}function Xe(s){let e=`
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
          <span class="field-hint">Your own ID is <span class="mono">${p(_&&_.investigator_id||"unknown")}</span>.</span>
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
    `,{overlay:n,close:i}=a.openDialog(e);n.querySelectorAll("[data-dlg-close]").forEach(l=>l.addEventListener("click",()=>i()));let o=n.querySelector("#btn-confirm-assign");o.addEventListener("click",async()=>{let l=n.querySelector("#assign-id").value.trim(),d=n.querySelector("#assign-perm").value;if(!l){a.toast("Enter an investigator ID.","error");return}let b=o.innerHTML;a.setLoading(o,!0),o.textContent="Assigning\u2026";try{await $("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:s.case_id,investigator_id:l,permission:d})}),i(),a.toast("Investigator assigned to this case.","success")}catch(f){a.setLoading(o,!1),o.innerHTML=H(b),f.status===403?a.toast("Your role can't assign cases. A security admin is required.","error"):a.toast(a.errText(f,"Assignment failed."),"error")}})}async function es(s){let e=Q(),n=!!_.is_demo,i=[],o=!1,l=!1,d=n?`
      <div class="alert alert-info" id="demo-lock-note" role="status">
        <span class="icon">${a.icon("lock")}</span>
        <div class="alert-body">
          <span class="alert-title">Demo account: settings are locked</span>
          <span>This shared demo account is read-only. Passkeys, keys and account settings cannot be changed here.</span>
        </div>
      </div>`:"";s.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Settings</h1><p class="page-sub">Your session and profile.</p></div></div>
        ${d}
        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Profile</h2></div>
            <div class="card-body stack-sm">
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${p(_.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${p((_.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${p(_.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${_.expires_at?p(a.formatDateTime(_.expires_at)):"\u2014"}" disabled /></div>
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
              <div class="field">
                <label for="s-recipient-password">Your password (wraps private seeds)</label>
                <input class="input" id="s-recipient-password" type="password" autocomplete="current-password" aria-describedby="s-recipient-password-hint" ${n?"disabled":""} />
                <p class="field-hint" id="s-recipient-password-hint">Used only in this browser to wrap your private seeds. It is not saved.</p>
              </div>
              <div><button class="btn btn-primary" type="button" id="recipient-key-register" ${n?"disabled":""}>Register PQ keys</button></div>
              ${n?'<p class="field-hint" id="recipient-key-lock-reason">Locked on the shared demo account.</p>':""}
              <p class="field-hint" id="recipient-key-status" role="status" aria-live="polite"></p>
            </div>
          </div>
        </div>
      </div>`;let b=()=>{let r=s.querySelector("#passkey-support-badge"),g=s.querySelector("#passkey-list"),w=s.querySelector("#passkey-enroll");if(r&&(i.length?(r.textContent="Registered ("+i.length+")",r.className="badge badge-success"):e?o&&(r.textContent="None",r.className="badge badge-outline"):(r.textContent="Unsupported",r.className="badge badge-outline")),w&&(w.textContent=i.length?"Add another passkey":"Add passkey"),!!g){if(!o){g.innerHTML="";return}if(!i.length){g.innerHTML='<p class="field-hint">No passkeys registered for this account yet.</p>';return}g.innerHTML=B`
        ${i.map(x=>B`
        <div class="passkey-row" data-passkey-id="${x.id}">
          <div class="passkey-meta">
            <strong>${Ie(x)}</strong>
            <span class="field-hint">Added ${x.created_at?a.formatDate(x.created_at):"-"} \u00b7 ${x.last_used_at?"last used "+a.timeAgo(x.last_used_at):"never used"}</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-remove-passkey="${x.id}" aria-label="Remove this passkey"${H(n?' disabled title="Locked on the shared demo account."':"")}>${H(a.icon("trash"))} Remove</button>
        </div>`)}`,g.querySelectorAll("[data-remove-passkey]").forEach(x=>x.addEventListener("click",()=>h(x.dataset.removePasskey)))}},f=async()=>{try{let r=await $("/api/v1/investigator/passkeys");i=r&&r.passkeys||[],o=!0,b()}catch(r){if(r.status===401){R();return}}},h=r=>{let{overlay:g,close:w}=a.openDialog(`
        <div class="dialog-header"><h2>Remove this passkey?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body"><p>This passkey will no longer sign in to your account. Your password still works as recovery.</p></div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-danger" id="pk-remove-confirm">${a.icon("trash")} Remove passkey</button>
        </div>`);g.querySelectorAll("[data-dlg-close]").forEach(x=>x.addEventListener("click",()=>w())),g.querySelector("#pk-remove-confirm").addEventListener("click",async()=>{w();try{await $("/api/v1/investigator/passkeys/"+encodeURIComponent(r),{method:"DELETE"}),a.toast("Passkey removed.","success"),await f()}catch(x){if(x.status===401){R();return}a.toast(a.errText(x,"Could not remove the passkey."),"error")}})},m=()=>{let r=s.querySelector("#recipient-key-badge"),g=s.querySelector("#recipient-key-register");r&&(l?(r.textContent="Registered",r.className="badge badge-success"):(r.textContent="Not registered",r.className="badge badge-outline")),g&&!n&&(g.textContent=l?"Replace PQ keys":"Register PQ keys",g.className=l?"btn btn-danger":"btn btn-primary")},c=async()=>{try{let r=await $("/api/v1/investigator/keys/recipient");l=!!(r&&r.key),m()}catch(r){if(r.status===401){R();return}let g=s.querySelector("#recipient-key-badge");g&&(g.textContent="Unavailable",g.className="badge badge-outline")}},u=()=>{l=!0,m()};ae=f;let t=s.querySelector("#passkey-enroll");t&&t.addEventListener("click",()=>Se(t));let v=s.querySelector("#recipient-key-register");v&&v.addEventListener("click",()=>{if(n)return;let r=s.querySelector("#s-recipient-password");se=r?r.value:"",l?Te(v,u):de(v,!1,u)}),b(),await Promise.all([f(),c()])}return{renderLogin:Re,renderShell:He,renderPage:be}})();
