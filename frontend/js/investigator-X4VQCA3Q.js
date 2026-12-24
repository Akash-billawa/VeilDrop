import{a as me,b as ds,c as ps}from"./chunk-3N7355UW.js";var us=me(ds());var bs=me(ps());window.VeilInvestigator=(()=>{let a=window.VeilUI,m=window.VeilCrypto,{html:X,raw:B}=window.VeilHTML,we="",ee="veildrop-investigator",S=null;function ke(s){let e={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username};try{sessionStorage.setItem(ee,JSON.stringify(e))}catch{}}function ie(){try{return JSON.parse(sessionStorage.getItem(ee)||"null")}catch{return null}}async function x(s,e={}){let i=Object.assign({},e.headers||{}),n=await fetch(we+s,Object.assign({},e,{headers:i,credentials:"same-origin"})),r=null;try{r=await n.json()}catch{}if(!n.ok){let o=new Error(r&&r.detail||"HTTP "+n.status);throw o.status=n.status,o.detail=r&&r.detail,o}return r}function R(){S=null;try{sessionStorage.removeItem(ee)}catch{}window.location.hash="#/investigator/login"}function W(s){let e=String(s||"").replace(/-/g,"+").replace(/_/g,"/"),i=e+"=".repeat((4-e.length%4)%4),n=atob(i),r=new Uint8Array(n.length);for(let o=0;o<n.length;o++)r[o]=n.charCodeAt(o);return r}function N(s){let e=new Uint8Array(s),i="";return e.forEach(n=>{i+=String.fromCharCode(n)}),btoa(i).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function G(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function re(s,e){let i=Object.assign({},s,{challenge:W(s.challenge)});return e?(s.user&&(i.user=Object.assign({},s.user,{id:W(s.user.id)})),i.excludeCredentials=(s.excludeCredentials||[]).map(n=>Object.assign({},n,{id:W(n.id)}))):i.allowCredentials=(s.allowCredentials||[]).map(n=>Object.assign({},n,{id:W(n.id)})),i}function oe(s){if(s&&typeof s.toJSON=="function")try{return s.toJSON()}catch{}let e=null;try{e=s.getTransports?s.getTransports():null}catch{}let i={clientDataJSON:N(s.response.clientDataJSON)};return s.response.attestationObject&&(i.attestationObject=N(s.response.attestationObject)),s.response.authenticatorData&&(i.authenticatorData=N(s.response.authenticatorData)),s.response.signature&&(i.signature=N(s.response.signature)),i.userHandle=s.response.userHandle?N(s.response.userHandle):null,{id:s.id||N(s.rawId),rawId:N(s.rawId),type:s.type,transports:e,response:i}}function le(s){S={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username},ke(S),window.location.hash="#/investigator/overview"}async function xe(s){if(!G()){a.toast("This browser does not support passkeys. Use password sign-in.","error");return}a.setLoading(s,!0);try{let e=await x("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),i=await navigator.credentials.get({publicKey:re(e,!1)});if(!i)throw new Error("Passkey sign-in was cancelled.");let n=await x("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:oe(i)})});le(n)}catch(e){a.setLoading(s,!1),a.toast(a.errText(e,"Passkey sign-in failed. Use password sign-in."),"error")}}async function _e(s){let e=document.querySelector("#passkey-status"),i=n=>{e&&(e.textContent=n)};if(!G()){i("This browser does not support passkeys.");return}a.setLoading(s,!0);try{let n=await x("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),r=await navigator.credentials.create({publicKey:re(n,!0)});if(!r)throw new Error("Passkey setup was cancelled.");await x("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:oe(r)})}),i("Passkey added. You can sign in with it next time. Your password still works as recovery."),a.toast("Passkey added.","success")}catch(n){i("Passkey setup failed. You can try again."),a.toast(a.errText(n,"Passkey setup failed."),"error")}finally{a.setLoading(s,!1)}}async function $e(s){let e=document.querySelector("#recipient-key-status"),i=o=>{e&&(e.textContent=o)},n=window.VeilPQ,r=window.VeilCrypto;if(!n||!r){i("Post-quantum module unavailable.");return}if(!se){i("Enter your password to wrap your private keys.");return}a.setLoading(s,!0);try{let o=await fetch("/api/v1/config"),p=o.ok?await o.json():{},b=n.generateRecipientKeyMaterial(),f=await n.deriveSecretWrapKey(se,p.case_code_salt||"",S.investigator_id),h=await r.aesGcmEncrypt(f,n.packPrivateSeeds(b),r.toBytes("veildrop-recipient-seeds|v1")),w=r.bytesToHex(ce(ce(h.nonce,h.ciphertext),h.tag)),c=await x("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:r.bytesToHex(b.kemPublicKey),mldsa_public_key:r.bytesToHex(b.dsaPublicKey),x25519_public_key:r.bytesToHex(b.xPublicKey),wrapped_private_key:w})});i("Registered. The org root signed your public keys ("+(c.algorithm||"")+").");let v=document.querySelector("#recipient-key-badge");v&&(v.textContent="Registered",v.className="badge badge-success"),a.toast("Recipient PQ keys registered.","success")}catch(o){i("Registration failed. "+a.errText(o,"Try again.")),a.toast(a.errText(o,"Recipient key registration failed."),"error")}finally{a.setLoading(s,!1)}}function ce(s,e){let i=new Uint8Array(s.length+e.length);return i.set(s,0),i.set(e,s.length),i}let se="";function K(s){return s>=1024*1024?(s/(1024*1024)).toFixed(1)+" MB":s>=1024?Math.round(s/1024)+" KB":(s||0)+" B"}function de(s){return!s||s==="application/octet-stream"?"File":s.includes("pdf")?"PDF":s.includes("spreadsheet")||s.includes("excel")||s.includes("csv")?"Spreadsheet":s.includes("image")?"Image":s.includes("zip")||s.includes("archive")?"Archive":s.includes("json")||s.includes("text")?"Text":s.split("/").pop().toUpperCase()}function Se(s){return!s||!s.status?"The vault could not be reached. Check your connection and try again.":s.status===401||s.status===403?"That handle and password don't match.":s.status===429?"Too many attempts. Wait a moment and try again.":s.status===400||s.status===422?"Check your handle and password and try again.":s.status>=500?"The vault had a problem. Try again in a moment.":"Sign-in failed. Try again."}let Te={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function V(s){return Te[s]||s||"Unknown"}function Q(s){return s==="open"||s==="under_review"?"badge-success":s==="closed"||s==="expired"?"badge-outline":"badge-info"}function Y(s){return s.reporter_meta&&s.reporter_meta.category||"Uncategorized"}let Ce=["security_admin"];function pe(){return!!S&&Ce.includes(S.role)}function Ee(s){return s.envelope_known?s.envelope?"Sealed":"None issued":'<span title="Not reported by the admin case listing">\u2014</span>'}function d(s){return a.esc(s)}function H(s,e,i){let n=/Couldn't/i.test(e)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${s}</div><h2>${e}</h2><p>${i}</p>${n}</section>`}let ve=!1;function Le(){ve||(ve=!0,document.addEventListener("click",s=>{s.target.closest("[data-retry]")&&window.location.reload()}))}function Ae(s){S=ie(),s.innerHTML=`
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
      </div>`,a.secretToggles(s);let e=s.querySelector("#login-form"),i=e.querySelector("#i-username"),n=e.querySelector("#i-password"),r=e.querySelector('button[type="submit"]'),o=s.querySelector("#login-error"),p=s.querySelector("#login-error-text"),b=v=>{v.closest(".field").classList.remove("invalid"),v.setAttribute("aria-invalid","false");let t=v.closest(".field").querySelector(".field-error");t&&(t.textContent="")},f=(v,t)=>{v.closest(".field").classList.add("invalid"),v.setAttribute("aria-invalid","true");let u=v.closest(".field").querySelector(".field-error");u&&(u.textContent=t)},h=()=>{o&&o.classList.add("hidden"),p&&(p.textContent="")},w=v=>{o&&p&&(p.textContent=v,o.classList.remove("hidden")),a.toast(v,"error")};[i,n].forEach(v=>v.addEventListener("input",()=>{b(v),h()})),e.addEventListener("submit",async v=>{v.preventDefault();let t=i.value.trim().toLowerCase(),u=n.value.trim();b(i),b(n),h();let l=!0,y=null;if(t||(f(i,"Enter your handle."),y=i,l=!1),u||(f(n,"Enter your recovery password."),y=y||n,l=!1),!l){y&&y.focus();return}a.setLoading(r,!0),r.textContent="Signing in\u2026";try{let k=await x("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:t,password:u})});le(k)}catch(k){a.setLoading(r,!1),r.textContent="Sign in",w(Se(k))}});let c=s.querySelector("#passkey-login");if(c&&c.addEventListener("click",()=>xe(c)),!G()&&c){c.disabled=!0;let v=s.querySelector("#passkey-hint");v&&(v.textContent="This browser has no passkey support. Use password sign-in.")}}let qe={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function De(s,e,i){if(S=ie(),!S){window.location.hash="#/investigator/login";return}let n=(S.username||"").split(/[.\-_\s]+/).filter(Boolean).map(l=>l[0]).join("").toUpperCase().slice(0,2)||"IN";s.innerHTML=`
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(qe).map(([l,y])=>`
              <a class="nav-item ${l===e?"active":""}" href="#/investigator/${l}"${l===e?' aria-current="page"':""}>
                ${a.icon(y.icon)} <span>${y.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${d(n)}</span>
            <div>
              <div class="t-sm t-semibold">${d(S.username||"Investigator")}</div>
              <div class="t-xs muted">${d((S.role||"investigator").replace(/_/g," "))}</div>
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
              <input class="input" type="text" placeholder="Filter cases by ID, title, or category\u2026" aria-label="Filter cases" aria-controls="page-host" data-search />
            </div>
            <span class="search-count" data-search-count id="investigator-search-count" role="status" aria-live="polite"></span>
            <div class="flex-1"></div>
            <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${a.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
          </header>
          <main class="app-main" id="main" tabindex="-1"><div id="page-host"></div></main>
        </div>
      </div>`,s.querySelector("[data-logout]").addEventListener("click",()=>{x("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),R()});let r=s.querySelector(".sidebar"),o=s.querySelector(".sidebar-backdrop"),p=s.querySelector("[data-menu-toggle]"),b=({restoreFocus:l=!1}={})=>{r.classList.remove("open"),o.classList.remove("open"),p.setAttribute("aria-expanded","false"),l&&p.focus()};p.addEventListener("click",()=>{let l=!r.classList.contains("open");if(r.classList.toggle("open",l),o.classList.toggle("open",l),p.setAttribute("aria-expanded",String(l)),l){let y=r.querySelector(".nav-item");y&&y.focus()}}),s.querySelectorAll("[data-sidebar-close], .nav-item").forEach(l=>l.addEventListener("click",()=>b())),r.addEventListener("keydown",l=>{l.key==="Escape"&&r.classList.contains("open")&&(l.preventDefault(),b({restoreFocus:!0}))}),Le();let f=s.querySelector("[data-search]"),h=s.querySelector("[data-search-count]"),w=s.querySelector("[data-search-toggle]"),c=s.querySelector(".topbar"),v=s.querySelector("#page-host"),t=()=>{let l=f.value.trim(),y=l.toLowerCase(),k=Array.from(v.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),q=0;k.forEach(M=>{let g=!y||M.textContent.toLowerCase().includes(y);M.hidden=!g,g&&q++});let E=v.querySelector(".search-empty");y&&k.length&&q===0?E||(E=document.createElement("div"),E.className="empty search-empty",E.innerHTML=X`<div class="empty-icon">${B(a.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${l}”. Clear the filter to see all cases.</p>`,v.appendChild(E)):E&&E.remove(),y&&k.length?(h.textContent=q+" of "+k.length+" cases",h.classList.add("show")):(h.textContent="",h.classList.remove("show"))},u=({restoreFocus:l=!1}={})=>{c.classList.remove("search-open"),w.setAttribute("aria-expanded","false"),f.value="",t(),l&&w.focus()};f.addEventListener("input",t),f.addEventListener("keydown",l=>{l.key==="Escape"&&c.classList.contains("search-open")&&(l.preventDefault(),u({restoreFocus:!0}))}),w&&w.addEventListener("click",()=>{let l=!c.classList.contains("search-open");c.classList.toggle("search-open",l),w.setAttribute("aria-expanded",String(l)),l?f.focus():u()}),new MutationObserver(t).observe(v,{childList:!0,subtree:!0}),x("/api/v1/investigator/session").catch(l=>{l.status===401&&(R(),a.toast("Your session expired. Sign in again.","warning"))}),ue(s,e,i)}function ue(s,e,i){let n=s.querySelector("#page-host");e==="overview"?Ie(n):e==="cases"?He(n):e==="critical"?Ue(n):e==="case"?je(n,i):e==="security"?Fe(n):e==="audit"?Je(n):e==="settings"&&We(n)}function ae(s){s.querySelectorAll("[data-href]").forEach(e=>e.addEventListener("click",i=>{let n=i.target.closest("[data-href]");n&&(i.target.closest("button")||i.target.closest("a")||i.target.closest("input")||n.dataset.href.startsWith("http")||(window.location.hash=n.dataset.href))}))}async function Ie(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await x("/api/v1/investigator/cases")).cases||[]).filter(u=>u.case_id)}catch(t){if(t.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${H(a.icon("alert"),"Couldn't load cases",d(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i=e.filter(t=>t.status!=="closed"&&t.status!=="expired"),n=i.filter(t=>t.status==="waiting"),r=Date.now(),o=i.filter(t=>t.expires_at&&new Date(t.expires_at).getTime()-r<=7*864e5),p=e.filter(t=>t.status==="closed"||t.status==="expired"),b=e.slice().sort((t,u)=>new Date(u.created_at)-new Date(t.created_at)).slice(0,4),f=i.filter(t=>t.expires_at).sort((t,u)=>new Date(t.expires_at)-new Date(u.expires_at)).slice(0,4),h=new Date().getHours(),w=h<12?"Good morning":h<18?"Good afternoon":"Good evening",c=S.username||"Investigator",v=t=>`
      <a class="case-row" href="#/investigator/case/${encodeURIComponent(t.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${Q(t.status)}"><span class="dot"></span> ${d(V(t.status))}</span>
            <span class="badge badge-outline mono">${d(t.case_id)}</span>
          </div>
          <div class="case-title">${d(Y(t))}</div>
          <div class="case-meta-line">${t.expires_at?"Expires "+a.timeAgo(t.expires_at):"No expiry"} \xB7 ${d(t.permission||"read")} access</div>
        </div>
      </a>`;s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${w}, ${d(c)}</h1>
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
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${p.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Recently created</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${b.length?b.map(v).join(""):H(a.icon("file"),"No cases yet","Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Expiring soonest</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${f.length?f.map(v).join(""):H(a.icon("clock"),"Nothing expiring","Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`,ae(s)}let Oe=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],F=6;async function He(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e,i=pe();try{if(i)try{e=((await x("/api/v1/admin/cases")).cases||[]).filter(u=>u.case_id).map(u=>({...u,envelope_known:!1}))}catch(t){if(t.status!==403)throw t;i=!1}i||(e=((await x("/api/v1/investigator/cases")).cases||[]).filter(u=>u.case_id).map(u=>({...u,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(t){if(t.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${H(a.icon("alert"),"Couldn't load cases",d(a.errText(t,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n="all",r="all",o="created",p="desc",b=1,f=[...new Set(e.map(t=>Y(t)))].sort(),h=()=>{let t=e.slice();n==="active"&&(t=t.filter(g=>g.status!=="closed"&&g.status!=="expired")),n==="resolved"&&(t=t.filter(g=>g.status==="closed"||g.status==="expired")),n==="unassigned"&&(t=t.filter(g=>!g.is_assigned)),r!=="all"&&(t=t.filter(g=>Y(g)===r)),t.sort((g,D)=>{let O=o==="created"?"created_at":"expires_at",T=g[O]?new Date(g[O]).getTime():null,C=D[O]?new Date(D[O]).getTime():null;return T===null&&C===null?0:T===null?1:C===null?-1:p==="asc"?T-C:C-T});let u=Math.max(1,Math.ceil(t.length/F));b=Math.min(b,u);let l=t.slice((b-1)*F,b*F),y=s.querySelector("#cases-tbody"),k=p==="asc"?"\u25B2":"\u25BC";s.querySelectorAll(".th-sort").forEach(g=>{let D=g.dataset.sort===o;g.classList.toggle("sorted",D),g.querySelector(".sort-arrow").textContent=D?k:"";let O=g.closest("th");O&&O.setAttribute("aria-sort",D?p==="asc"?"ascending":"descending":"none")});let q={all:e.length,active:e.filter(g=>g.status!=="closed"&&g.status!=="expired").length,resolved:e.filter(g=>g.status==="closed"||g.status==="expired").length,unassigned:e.filter(g=>!g.is_assigned).length};s.querySelectorAll(".tab").forEach(g=>{let D=g.dataset.tab===n;g.setAttribute("aria-selected",String(D)),g.tabIndex=D?0:-1;let O=g.querySelector(".tab-count");O&&(O.textContent=q[g.dataset.tab])});let E=s.querySelector("#cases-panel");E&&E.setAttribute("aria-labelledby","cases-tab-"+n);let M=s.querySelector(".page-head .page-sub");if(M&&(M.textContent=`${q.active} active \xB7 ${q.resolved} closed or expired`),s.querySelector(".pagination-info").textContent=`${t.length?(b-1)*F+1:0}\u2013${Math.min(b*F,t.length)} of ${t.length}`,s.querySelector("#page-prev").disabled=b<=1,s.querySelector("#page-next").disabled=b>=u,!l.length){y.innerHTML=X`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${B(a.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;return}y.innerHTML=l.map(g=>`
        <tr data-href="/investigator/case/${encodeURIComponent(g.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${d(Y(g))}</div>
            <div class="mono muted">${d(g.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${Q(g.status)}"><span class="dot"></span> ${d(V(g.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${d(g.permission||(g.is_assigned?"read":"unassigned"))}</td>
          <td data-label="Envelope" class="cell-secondary">${Ee(g)}</td>
          <td data-label="Created" class="cell-secondary">${a.timeAgo(g.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${g.expires_at?a.formatDate(g.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${g.is_assigned?`<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(g.case_id)}" aria-label="Open case ${d(g.case_id)}">${a.icon("arrow")}</a>`:`<button class="btn btn-primary btn-xs" data-assign="${d(g.case_id)}" aria-label="Assign case ${d(g.case_id)} to me">${a.icon("plus")} Assign</button>`}
          </td>
        </tr>`).join(""),ae(s)},w={all:e.length,active:e.filter(t=>t.status!=="closed"&&t.status!=="expired").length,resolved:e.filter(t=>t.status==="closed"||t.status==="expired").length,unassigned:e.filter(t=>!t.is_assigned).length};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${w.active} active \xB7 ${w.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${a.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${Oe.map(t=>`<button class="tab" role="tab" id="cases-tab-${t.key}" aria-selected="${t.key===n}" aria-controls="cases-panel" tabindex="${t.key===n?0:-1}" data-tab="${t.key}">${t.label}<span class="tab-count">${w[t.key]}</span></button>`).join("")}
        </div>

        <div class="card" id="cases-panel" role="tabpanel" aria-labelledby="cases-tab-all" tabindex="0">
          <div class="card-toolbar">
            <span class="field-hint">${i?"All cases in the vault. Unassigned cases show an Assign button.":"Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${f.map(t=>`<option value="${d(t)}">${d(t)}</option>`).join("")}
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
      </div>`;let c=(t,u)=>{if(n=t,b=1,h(),u){let l=s.querySelector("#cases-tab-"+t);l&&l.focus()}};s.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>c(t.dataset.tab,!1)));let v=s.querySelector('.tabs[role="tablist"]');v&&v.addEventListener("keydown",t=>{let u=Array.from(v.querySelectorAll('[role="tab"]')),l=u.indexOf(document.activeElement);if(l<0)return;let y=null;t.key==="ArrowRight"||t.key==="ArrowDown"?y=u[(l+1)%u.length]:t.key==="ArrowLeft"||t.key==="ArrowUp"?y=u[(l-1+u.length)%u.length]:t.key==="Home"?y=u[0]:t.key==="End"&&(y=u[u.length-1]),y&&(t.preventDefault(),c(y.dataset.tab,!0))}),s.querySelector("#case-category").addEventListener("change",t=>{r=t.target.value,b=1,h()}),s.querySelectorAll(".th-sort").forEach(t=>t.addEventListener("click",()=>{t.dataset.sort===o?p=p==="asc"?"desc":"asc":(o=t.dataset.sort,p="desc"),b=1,h()})),s.querySelector("#page-prev").addEventListener("click",()=>{b>1&&(b--,h())}),s.querySelector("#page-next").addEventListener("click",()=>{b++,h()}),s.addEventListener("click",async t=>{let u=t.target.closest("[data-assign]");if(!u)return;t.stopPropagation();let l=u.dataset.assign;u.disabled=!0,u.textContent="Assigning\u2026";try{await x("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:l,investigator_id:S.investigator_id,permission:"admin"})}),a.toast("Case assigned to you.","success");let y=e.find(k=>k.case_id===l);y&&(y.is_assigned=!0,y.permission="admin"),h()}catch(y){a.toast(a.errText(y,"Assignment failed."),"error"),u.disabled=!1,u.textContent="Assign"}}),h()}let ge=7;function Me(s){let e=[];if(s.status==="waiting"&&e.push("Awaiting your action"),s.expires_at){let i=(new Date(s.expires_at).getTime()-Date.now())/864e5;i<0?e.push("Past retention date"):i<=ge&&e.push(`Expires in ${Math.max(0,Math.round(i))} day${Math.round(i)===1?"":"s"}`)}return e}async function Ue(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await x("/api/v1/investigator/cases")).cases||[]).filter(o=>o.case_id)}catch(r){if(r.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${H(a.icon("alert"),"Couldn't load the queue",d(a.errText(r,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i=e.filter(r=>r.status!=="closed"&&r.status!=="expired").map(r=>({...r,reasons:Me(r)})).filter(r=>r.reasons.length).sort((r,o)=>{let p=r.expires_at?new Date(r.expires_at).getTime():1/0,b=o.expires_at?new Date(o.expires_at).getTime():1/0;return p-b}),n=i.length?i.map(r=>`
        <tr data-href="/investigator/case/${encodeURIComponent(r.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${d(Y(r))}</div>
            <div class="mono muted">${d(r.case_id)}</div>
          </td>
          <td data-label="Why">${r.reasons.map(o=>`<span class="badge badge-warning"><span class="dot"></span> ${d(o)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${Q(r.status)}"><span class="dot"></span> ${d(V(r.status))}</span></td>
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
            <span>This queue lists cases awaiting your action and cases within ${ge} days of their retention deadline. Cases are ordered by deadline.</span>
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
      </div>`,ae(s)}async function je(s,e){let i=e&&e.id||"";s.innerHTML=X`<div class="card card-pad" aria-busy="true">${B(a.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;let n;try{n=await x("/api/v1/investigator/cases/"+encodeURIComponent(i))}catch(c){if(c.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${H(a.icon((c.status===404,"alert")),c.status===404?"Case not found":"Couldn't load the case",d(a.errText(c,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let r=["Conversation","Evidence","Security"],o=n.reporter_meta&&n.reporter_meta.category||"Uncategorized";s.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${a.icon("arrow")}</a>
              <span class="badge badge-outline mono">${d(n.case_id)}</span>
              <span class="badge ${Q(n.status)}"><span class="dot"></span> ${d(V(n.status))}</span>
              <span class="badge badge-info">${d(o)}</span>
            </div>
            <h1>Case ${d(n.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${r.map((c,v)=>`<button class="tab" role="tab" id="case-tab-${v}" aria-selected="${v===0}" aria-controls="case-ws" tabindex="${v===0?0:-1}" data-tab="${v}">${c}${v<2?`<span class="tab-count" data-case-count="${v}">${v===0?(n.messages||[]).length:(n.evidence||[]).length}</span>`:""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${d(o)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${d(V(n.status))}</span></div>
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
                ${pe()?`<button class="btn btn-secondary btn-block" id="btn-reassign">${a.icon("users")} Assign investigator</button>`:`<p class="field-hint">${a.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;let p=s.querySelector("#case-ws"),b=()=>{s.querySelectorAll("[data-case-count]").forEach(c=>{let v=Number(c.dataset.caseCount);c.textContent=v===0?(n.messages||[]).length:(n.evidence||[]).length})},f=(c,v)=>{s.querySelectorAll(".tab").forEach((u,l)=>{let y=l===c;u.setAttribute("aria-selected",String(y)),u.tabIndex=y?0:-1});let t=s.querySelector("#case-ws");if(t&&t.setAttribute("aria-labelledby","case-tab-"+c),b(),c===0?Re(p,n,b):c===1?Be(p,n):Ye(p,n),v){let u=s.querySelector("#case-tab-"+c);u&&u.focus()}};s.querySelectorAll(".tab").forEach((c,v)=>c.addEventListener("click",()=>f(v,!1)));let h=s.querySelector('.tabs[role="tablist"]');h&&h.addEventListener("keydown",c=>{let v=Array.from(h.querySelectorAll('[role="tab"]')),t=v.indexOf(document.activeElement);if(t<0)return;let u=null;c.key==="ArrowRight"||c.key==="ArrowDown"?u=v[(t+1)%v.length]:c.key==="ArrowLeft"||c.key==="ArrowUp"?u=v[(t-1+v.length)%v.length]:c.key==="Home"?u=v[0]:c.key==="End"&&(u=v[v.length-1]),u&&(c.preventDefault(),f(Number(u.dataset.tab),!0))});let w=s.querySelector("#btn-reassign");w&&w.addEventListener("click",()=>ze(n)),f(0,!1)}function Pe(s){try{let e=JSON.parse(s);if(e&&typeof e=="object"&&(e.category||e.title)){let i=[];if(e.category&&i.push(`<div class="report-field"><span class="report-label">Category</span><span>${d(e.category)}</span></div>`),e.title&&i.push(`<div class="report-field"><span class="report-label">Title</span><span>${d(e.title)}</span></div>`),e.summary&&i.push(`<div class="report-field"><span class="report-label">Summary</span><span>${d(e.summary)}</span></div>`),e.details&&i.push(`<div class="report-field"><span class="report-label">Details</span><span>${d(e.details)}</span></div>`),i.length)return`<div class="report-body">${i.join("")}</div>`}}catch{}return d(s)}function be(s,e){let i=s.sender_type==="reporter"?"Reporter":"Investigator";return e&&s._plaintext&&!(s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at)?`
        <div class="msg ${s.sender_type==="reporter"?"reporter":"investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${i}</span>
            <span>\xB7</span>
            <span>${a.timeAgo(s.created_at)}</span>
            ${s.burn_after_read?`<span class="badge ${s.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${s.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
          </div>
          <div class="msg-bubble">${Pe(s._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally \xB7 AES-256-GCM v${s.crypto_version||1}</span></div>
        </div>`:e&&s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at?`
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
      </div>`}function Re(s,e,i){Array.isArray(e.messages)||(e.messages=[]);let n=e.messages,r=e.envelope&&e.envelope.wrapped_dek,o=e.permission!=="read",p=e._dek||null,b=!!p;function f(){let h=s.querySelector("#inv-thread");if(!h)return;let w=!!p;h.innerHTML=n.length?n.map(c=>be(c,w)).join(""):H(a.icon("edit"),"No messages yet","Send a message below to start the conversation."),h.querySelectorAll("[data-reveal]").forEach(c=>c.addEventListener("click",async()=>{let v=c.dataset.reveal,t=n.find(k=>k.message_id===v);if(!t||!p)return;let u=c.textContent;c.disabled=!0,c.textContent="Revealing\u2026";let l=null;try{l=await x(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages/${encodeURIComponent(v)}/consume`,{method:"POST"})}catch(k){c.disabled=!1,c.textContent=u,a.toast("Couldn't reveal: "+a.errText(k,"the vault didn't respond")+". The message is still sealed.","error");return}let y=null;try{let k=l&&l.ciphertext?l.ciphertext:"",q=l&&l.nonce?l.nonce:"",E=l&&l.tag?l.tag:"",M=l&&l.aad?l.aad:"",g=M?m.parseObjectAad(m.hexToBytes(M)):null;if(g&&k&&q&&E){let D=await m.decryptObject(p,g.purpose,g.objectId,m.hexToBytes(k),m.hexToBytes(q),m.hexToBytes(E),g.version);y=m.toUtf8(D)}}catch{y=null}t.consumed_at=new Date().toISOString(),t._plaintext=y,f(),a.toast(y===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")}))}if(s.innerHTML=`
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
          ${n.length?n.map(h=>be(h,b)).join(""):H(a.icon("edit"),"No messages yet","Send a message below to start the conversation.")}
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
      </div>`,a.secretToggles(s),r){let h=s.querySelector("#inv-unlock"),w=s.querySelector("#inv-unlock-panel"),c=s.querySelector("#inv-recovery"),v=s.querySelector("#inv-recovery-error"),t=s.querySelector("#inv-unlock-alert"),u=s.querySelector("#inv-unlock-alert-text"),l=s.querySelector("#inv-msg"),y=s.querySelector("#inv-send"),k=s.querySelector("#inv-composer-note span"),q=h?h.innerHTML:"",E=T=>{if(!l)return;l.disabled=!T,y&&(y.disabled=!T);let C=s.querySelector("#inv-burn");C&&(C.disabled=!T),l.placeholder=T?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message",k&&(k.textContent=T?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message")};E(b);let M=()=>{c&&(c.closest(".field").classList.remove("invalid"),c.setAttribute("aria-invalid","false")),v&&(v.textContent=""),t&&t.classList.add("hidden"),u&&(u.textContent="")},g=T=>{t&&u&&(u.textContent=T,t.classList.remove("hidden"))},D=()=>{h&&(a.setLoading(h,!1),h.innerHTML=B(q))},O=(T,C)=>{D(),g(T),C&&c&&c.focus()};if(c&&c.addEventListener("input",M),w&&w.addEventListener("submit",async T=>{T.preventDefault();let C=c.value.trim();if(M(),!C){c.closest(".field").classList.add("invalid"),c.setAttribute("aria-invalid","true"),v&&(v.textContent="Enter your password or the reporter's case code."),c.focus();return}let j=String(e.envelope&&e.envelope.algorithm||"").startsWith("hybrid-"),P=e.reporter_envelope&&e.reporter_envelope.wrapped_dek?e.reporter_envelope:!j&&e.envelope&&e.envelope.wrapped_dek?e.envelope:null;a.setLoading(h,!0),h.textContent="Decrypting\u2026";try{let _=window.VeilPQ,I=null;if(_&&j)try{let $=await x("/api/v1/config").catch(()=>({})),A=await x("/api/v1/investigator/keys/recipient"),L=A&&A.key;if(L){let Z=m.hexToBytes(L.mlkem_public_key),Ge=m.hexToBytes(L.mldsa_public_key),Qe=m.hexToBytes(L.x25519_public_key),Ze=m.hexToBytes(L.root_signature),te=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",he=te?m.hexToBytes(te):null,Xe=!A.root_public_key||String(A.root_public_key).toLowerCase()===te.toLowerCase();if(he&&Xe&&_.verifyRecipientKey(he,Ze,L.investigator_id,Z,Ge,Qe)){let es=await _.deriveSecretWrapKey(C,$&&$.case_code_salt||"",L.investigator_id),z=m.hexToBytes(L.wrapped_private_key),ss=z.slice(0,12),as=z.slice(z.length-16),ts=z.slice(12,z.length-16),ns=await m.aesGcmDecrypt(es,ts,ss,as,m.toBytes("veildrop-recipient-seeds|v1")),fe=_.unpackPrivateSeeds(ns),is=_.mlKemKeygen(fe.kemSeed),ne=m.hexToBytes(e.envelope.wrapped_dek),rs=ne.slice(0,32),os=ne.slice(32,1120),ls=ne.slice(1120),cs=_.hybridDecapsulate(os,rs,is.secretKey,fe.xSeed);I=await m.unwrapDek(cs,ls)}}}catch{I=null}if(!I){let $=_?_.parseCode(C):null,A=/^[0-9a-fA-F]{64}$/.test(C);if(P&&($||A)){let L;if($){let Z=await x("/api/v1/config").catch(()=>({}));L=(await _.deriveCaseKeys($,Z&&Z.case_code_salt||"")).kek}else L=await m.deriveKek(m.hexToBytes(C.toLowerCase()));I=await m.unwrapDek(L,m.hexToBytes(P.wrapped_dek))}else{if(j)throw new Error("unlock failed");O("This case opens only with the reporter's 7-word case code. Check the code and try again.",!0);return}}p=I,e._dek=p;for(let $ of n)if(!(!$.aad||$._plaintext)&&!($.burn_after_read&&$.sender_type==="reporter"&&!$.consumed_at))try{let A=m.parseObjectAad(m.hexToBytes($.aad));if(!A){$._plaintext=null;continue}let L=await m.decryptObject(p,A.purpose,A.objectId,m.hexToBytes($.ciphertext),m.hexToBytes($.nonce),m.hexToBytes($.tag),A.version);$._plaintext=m.toUtf8(L)}catch{$._plaintext=null}f(),w&&(w.hidden=!0),E(!0),D(),a.toast("Conversation decrypted.","success")}catch(_){let I=_&&_.status?a.errText(_,"The case could not be unlocked. Try again."):!j&&P?"This case opens only with the reporter's 7-word case code. Check the code and try again.":"That password or case code didn't unlock this case.";O(I,!0)}}),y){let T=async U=>{if(!p){a.toast("Unlock the conversation first.","error");return}let j=(l.value||"").trim();if(!j)return;y.disabled=!0;let P=s.querySelector("#inv-burn");P&&(P.disabled=!0);try{let _="msg-"+m.uuid(),I=await m.encryptObject(p,"message",_,m.toBytes(j)),$=m.bytesToHex(m.objectAad("message",_)),A=new FormData;A.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:m.bytesToHex(I.nonce),tag:m.bytesToHex(I.tag),aad:$,ciphertext:m.bytesToHex(I.ciphertext),crypto_version:1})),A.append("burn_after_read",String(U));let L=await x(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages`,{method:"POST",body:A});n.push({message_id:L.message_id,sender_type:"investigator",ciphertext:m.bytesToHex(I.ciphertext),nonce:m.bytesToHex(I.nonce),tag:m.bytesToHex(I.tag),aad:$,crypto_version:1,burn_after_read:U,consumed_at:null,created_at:L.created_at,_plaintext:j}),f(),typeof i=="function"&&i(),l.value="",U&&a.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),a.toast(U?"Sent as burn-on-read.":"Message sent.","success")}catch(_){_&&(_.status===401||_.detail?.includes("Session")||_.detail?.includes("session"))?a.toast("Session expired. Refresh the page and log in again.","error"):a.toast(a.errText(_,"Failed to send message."),"error")}finally{p&&E(!0)}};y.addEventListener("click",()=>T(!1));let C=s.querySelector("#inv-burn");C&&C.addEventListener("click",()=>{if(!p){a.toast("Unlock the conversation first.","error");return}if(!(l.value||"").trim()){a.toast("Write a message first.","error");return}let{overlay:j,close:P}=a.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${a.icon("flame")} Confirm burn-on-read</button>
              </div>`);j.querySelector("[data-confirm-burn]").addEventListener("click",()=>{P(),T(!0)}),j.querySelectorAll("[data-dlg-close]").forEach(_=>_.addEventListener("click",()=>P()))}),l.addEventListener("keydown",U=>{U.key==="Enter"&&(U.ctrlKey||U.metaKey)&&(U.preventDefault(),T(!1))})}}}function Be(s,e){let i=e.evidence||[];s.innerHTML=`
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
                  <span class="file-name">${d(de(n.content_type))} \xB7 ${d(String(n.evidence_id||"").slice(0,8))}</span>
                  <span class="file-info"><span>${K(n.original_size)} original</span><span>${K(n.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>Uploaded ${a.timeAgo(n.created_at)} \xB7 sealed</span></span>
            </button>`).join(""):H(a.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,s.querySelectorAll(".ev-item").forEach(n=>n.addEventListener("click",async()=>{let r=n.dataset.evidence,o=i.find(c=>String(c.evidence_id)===r);if(!o)return;let{overlay:p,close:b}=a.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Type</span><span class="kv-value">${d(de(o.content_type))}</span></div>
            <div class="kv-row"><span class="kv-label">Evidence ID</span><span class="kv-value mono">${d(o.evidence_id)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${K(o.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Sealed size</span><span class="kv-value">${K(o.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${d(o.content_type||"application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${a.formatDateTime(o.created_at)}</span></div>
            <div class="kv-row"><span class="kv-label">Vault object</span><span class="kv-value mono">${d(o.object_key||"\u2014")}</span></div>
          </div>
          ${e._dek?"":`<p class="field-hint mt-4">${a.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download">${a.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${a.icon("lock")} Decrypt &amp; view</button>
        </div>`);p.querySelectorAll("[data-dlg-close]").forEach(c=>c.addEventListener("click",()=>b()));let f=p.querySelector("#ev-download"),h=f.innerHTML;f.addEventListener("click",async()=>{f.disabled=!0,f.textContent="Downloading\u2026";try{let c=await x(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(r)}`),v=c.encrypted_data&&c.encrypted_data.match(/.{1,2}/g)||[],t=new Uint8Array(v.map(q=>parseInt(q,16))),u=new Blob([t],{type:"application/octet-stream"}),l=document.createElement("a"),y=URL.createObjectURL(u);l.href=y;let k=(o.object_key||"evidence").split("/").pop();l.download=k.endsWith(".enc")?k:k+".enc",document.body.appendChild(l),l.click(),l.remove(),setTimeout(()=>URL.revokeObjectURL(y),5e3),a.toast("Sealed ciphertext copy downloaded.","success")}catch(c){a.toast(a.errText(c,"Download failed."),"error")}finally{f.disabled=!1,f.innerHTML=B(h)}});let w=p.querySelector("#ev-decrypt");if(e._dek){w.disabled=!1;let c=w.innerHTML;w.addEventListener("click",async()=>{w.disabled=!0,w.textContent="Decrypting\u2026";try{let v=await x(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(r)}`),t=v.crypto_metadata;if(typeof t=="string")try{t=JSON.parse(t)}catch{t={}}t=t||{};let u=t.file_id||t.object_key||o.object_key||"";if(!u)throw new Error("Evidence object id missing from metadata");let l=await m.decryptFileAny(e._dek,u,m.hexToBytes(v.encrypted_data)),y=Ne(o.content_type);y===".bin"&&(y=Ke(l));let k="veildrop-evidence-"+r.slice(0,8)+y;Ve(l,k,o.content_type||"application/octet-stream"),a.toast("Evidence decrypted and downloaded.","success")}catch(v){a.toast(a.errText(v,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{w.disabled=!1,w.innerHTML=B(c)}})}}))}function Ne(s){if(!s)return".bin";let e={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(e[s])return e[s];let i=s.split("/");return i.length===2&&i[0]==="image"?"."+i[1]:".bin"}function Ke(s){let e=s||[];if(e.length>=5&&e[0]===37&&e[1]===80&&e[2]===68&&e[3]===70&&e[4]===45)return".pdf";if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return".jpg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return".png";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return".gif";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return".webp";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===65&&e[10]===86&&e[11]===69)return".wav";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===65&&e[9]===86&&e[10]===73&&e[11]===32)return".avi";if(e.length>=8&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112)return".mp4";if(e.length>=10&&e[0]===73&&e[1]===68&&e[2]===51&&(e[3]===2||e[3]===3||e[3]===4))return".mp3";if(e.length>=4&&e[0]===102&&e[1]===76&&e[2]===97&&e[3]===67)return".flac";if(e.length>=27&&e[0]===79&&e[1]===103&&e[2]===103&&e[3]===83&&e[4]===0)return".ogg";if(e.length>=4&&e[0]===26&&e[1]===69&&e[2]===223&&e[3]===163)return".webm";if(e.length>=4&&e[0]===80&&e[1]===75&&(e[2]===3||e[2]===5||e[2]===7)&&(e[3]===4||e[3]===6||e[3]===8)){let r=new TextDecoder("utf-8",{fatal:!1}).decode(e.subarray(0,Math.min(e.length,65536)));return r.includes("word/")?".docx":r.includes("xl/")?".xlsx":r.includes("ppt/")?".pptx":".zip"}if(e.length>=4&&e[0]===82&&e[1]===97&&e[2]===114&&e[3]===33)return".rar";if(e.length>=6&&e[0]===55&&e[1]===122&&e[2]===188&&e[3]===175&&e[4]===39&&e[5]===28)return".7z";if(e.length>=2&&e[0]===31&&e[1]===139)return".gz";if(e.length>=14&&e[0]===66&&e[1]===77&&e[6]===0&&e[7]===0&&e[8]===0&&e[9]===0)return".bmp";if(e.length>=4&&(e[0]===73&&e[1]===73&&e[2]===42&&e[3]===0||e[0]===77&&e[1]===77&&e[2]===0&&e[3]===42))return".tif";let i=e.subarray(0,Math.min(e.length,4096)),n=i.length>0;for(let r=0;r<i.length;r++){let o=i[r];if(o===0||o<9||o>13&&o<32){n=!1;break}}if(n)try{return new TextDecoder("utf-8",{fatal:!0}).decode(i),".txt"}catch{}return".bin"}function Ve(s,e,i){let n=new Blob([s],{type:i}),r=URL.createObjectURL(n),o=document.createElement("a");o.href=r,o.download=e,document.body.appendChild(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(r),5e3)}function Ye(s,e){s.innerHTML=`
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
      </div>`}async function Fe(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=await x("/api/v1/investigator/policy")}catch(n){if(n.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${H(a.icon("alert"),"Couldn't load policy",d(a.errText(n,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i=e.crypto_active_version===1?"hpke-dhkem-x25519-hkdf-sha256-aes256gcm":"v"+e.crypto_active_version+" (see vault registry)";s.innerHTML=`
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
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">argon2id \xB7 t=${e.argon2.time_cost} m=${Math.round(e.argon2.memory_cost/1024)}KiB p=${e.argon2.parallelism}</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Upload limits</h2><span class="sec-badge verified">${a.icon("check")} Enforced</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Max file size</span><span class="kv-value">${K(e.limits.max_upload_size)}</span></div>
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
      </div>`}let J={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function Je(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await x("/api/v1/investigator/audit?limit=200")).events||[]).filter(p=>p.event_id)}catch(o){if(o.status===401){R();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${H(a.icon("alert"),"Couldn't load the audit log",d(a.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i="all",n=[...new Set(e.map(o=>o.event_type))].sort(),r=()=>{let o=e.slice();i!=="all"&&(o=o.filter(p=>p.severity===i)),s.querySelectorAll(".filter-chip").forEach(p=>{p.setAttribute("aria-pressed",String(p.dataset.value===i))}),s.querySelector("#audit-count").textContent=`${o.length} events`,s.querySelector("#audit-tbody").innerHTML=o.map(p=>{let b=J[p.severity]||J.info,f=p.event_hash?String(p.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${d(p.event_id)}">
            <td data-label="Time" class="cell-secondary">${a.formatDateTime(p.created_at)}</td>
            <td data-label="Severity"><span class="badge ${b.cls}"><span class="dot"></span> ${b.label}</span></td>
            <td data-label="Event"><span class="mono">${d(p.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${d(p.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${d(p.investigator_id?p.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${d(f)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${d(p.event_id)}" aria-label="Open event ${d(p.event_type)}">${a.icon("arrow")}</button>
            </td>
          </tr>`}).join("")||`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${a.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`,s.querySelectorAll("[data-audit]").forEach(p=>p.addEventListener("click",b=>{if(b.target.closest("button, a"))return;let f=e.find(h=>String(h.event_id)===p.dataset.audit);f&&ye(f)})),s.querySelectorAll("[data-audit-open]").forEach(p=>p.addEventListener("click",b=>{b.stopPropagation();let f=e.find(h=>String(h.event_id)===p.dataset.auditOpen);f&&ye(f)}))};s.innerHTML=`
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
      </div>`,s.querySelectorAll(".filter-chip").forEach(o=>o.addEventListener("click",()=>{i=o.dataset.value,r()})),s.querySelector('[data-action="export"]').addEventListener("click",()=>{let o="timestamp,severity,event_type,case_id,investigator_id,event_hash",p=e.map(w=>[w.created_at,w.severity,w.event_type,w.case_id||"",w.investigator_id||"",w.event_hash||""].map(c=>'"'+String(c??"").replace(/"/g,'""')+'"').join(",")),b=new Blob([o+`
`+p.join(`
`)],{type:"text/csv"}),f=document.createElement("a"),h=URL.createObjectURL(b);f.href=h,f.download="veildrop-audit.csv",document.body.appendChild(f),f.click(),f.remove(),setTimeout(()=>URL.revokeObjectURL(h),5e3),a.toast("Audit export downloaded.","success")}),r()}function ye(s){let e=J[s.severity]||J.info,{drawer:i,close:n}=a.openDrawer(`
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
      </div>`);i.querySelectorAll("[data-drawer-close]").forEach(r=>r.addEventListener("click",()=>n()))}function ze(s){let e=`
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
          <span class="field-hint">Your own ID is <span class="mono">${d(S&&S.investigator_id||"unknown")}</span>.</span>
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
    `,{overlay:i,close:n}=a.openDialog(e);i.querySelectorAll("[data-dlg-close]").forEach(o=>o.addEventListener("click",()=>n()));let r=i.querySelector("#btn-confirm-assign");r.addEventListener("click",async()=>{let o=i.querySelector("#assign-id").value.trim(),p=i.querySelector("#assign-perm").value;if(!o){a.toast("Enter an investigator ID.","error");return}let b=r.innerHTML;a.setLoading(r,!0),r.textContent="Assigning\u2026";try{await x("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:s.case_id,investigator_id:o,permission:p})}),n(),a.toast("Investigator assigned to this case.","success")}catch(f){a.setLoading(r,!1),r.innerHTML=B(b),f.status===403?a.toast("Your role can't assign cases. A security admin is required.","error"):a.toast(a.errText(f,"Assignment failed."),"error")}})}function We(s){let e=G();s.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Settings</h1><p class="page-sub">Your session and profile.</p></div></div>
        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Profile</h2></div>
            <div class="card-body stack-sm">
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${d(S.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${d((S.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${d(S.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${S.expires_at?d(a.formatDateTime(S.expires_at)):"\u2014"}" disabled /></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Security</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Passkey</strong><div class="field-hint">${a.icon("shield")} Sign in with your device</div></div>
                <span class="badge ${e?"badge-success":"badge-outline"}" id="passkey-support-badge">${e?"Available":"Unavailable"}</span>
              </div>
              <p class="field-hint">${e?"Add a passkey on this device. Your password stays as recovery.":"This browser does not support passkeys. Use your password to sign in."}</p>
              <div><button class="btn btn-primary" type="button" id="passkey-enroll" ${e?"":"disabled"}>Add passkey</button></div>
              <p class="field-hint" id="passkey-status" role="status" aria-live="polite"></p>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Recipient keys</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Post-quantum identity</strong><div class="field-hint">${a.icon("shield")} ML-KEM-768 + ML-DSA-65</div></div>
                <span class="badge badge-info" id="recipient-key-badge">Checking\u2026</span>
              </div>
              <p class="field-hint">Generate hybrid keys on this device. Private seeds stay wrapped in your browser; the vault stores public keys signed by the org root.</p>
              <div class="field">
                <label for="s-recipient-password">Your password (wraps private seeds)</label>
                <input class="input" id="s-recipient-password" type="password" autocomplete="current-password" aria-describedby="s-recipient-password-hint" />
                <p class="field-hint" id="s-recipient-password-hint">Used only in this browser to wrap your private seeds. It is not saved.</p>
              </div>
              <div><button class="btn btn-primary" type="button" id="recipient-key-register">Register PQ keys</button></div>
              <p class="field-hint" id="recipient-key-status" role="status" aria-live="polite"></p>
            </div>
          </div>
        </div>
      </div>`;let i=s.querySelector("#passkey-enroll");i&&i.addEventListener("click",()=>_e(i));let n=s.querySelector("#recipient-key-register"),r=s.querySelector("#recipient-key-badge");n&&n.addEventListener("click",()=>{let o=s.querySelector("#s-recipient-password");se=o?o.value:"",$e(n)}),x("/api/v1/investigator/keys/recipient").then(o=>{r&&(o&&o.key?(r.textContent="Registered",r.className="badge badge-success"):r.textContent="Not registered")}).catch(()=>{r&&(r.textContent="Not registered")})}return{renderLogin:Ae,renderShell:De,renderPage:ue}})();
