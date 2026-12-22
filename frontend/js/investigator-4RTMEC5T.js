import{a as ie,b as ze,c as We}from"./chunk-3N7355UW.js";var Ge=ie(ze());var Ze=ie(We());window.VeilInvestigator=(()=>{let a=window.VeilUI,b=window.VeilCrypto,ne="",H="veildrop-investigator",$=null;function J(s){let e={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username};try{sessionStorage.setItem(H,JSON.stringify(e))}catch{}}function z(){try{return JSON.parse(sessionStorage.getItem(H)||"null")}catch{return null}}async function _(s,e={}){let t=Object.assign({},e.headers||{}),i=await fetch(ne+s,Object.assign({},e,{headers:t,credentials:"same-origin"})),r=null;try{r=await i.json()}catch{}if(!i.ok){let n=new Error(r&&r.detail||"HTTP "+i.status);throw n.status=i.status,n.detail=r&&r.detail,n}return r}function A(){$=null;try{sessionStorage.removeItem(H)}catch{}window.location.hash="#/investigator/login"}function P(s){let e=String(s||"").replace(/-/g,"+").replace(/_/g,"/"),t=e+"=".repeat((4-e.length%4)%4),i=atob(t),r=new Uint8Array(i.length);for(let n=0;n<i.length;n++)r[n]=i.charCodeAt(n);return r}function L(s){let e=new Uint8Array(s),t="";return e.forEach(i=>{t+=String.fromCharCode(i)}),btoa(t).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function N(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function W(s,e){let t=Object.assign({},s,{challenge:P(s.challenge)});return e?(s.user&&(t.user=Object.assign({},s.user,{id:P(s.user.id)})),t.excludeCredentials=(s.excludeCredentials||[]).map(i=>Object.assign({},i,{id:P(i.id)}))):t.allowCredentials=(s.allowCredentials||[]).map(i=>Object.assign({},i,{id:P(i.id)})),t}function F(s){if(s&&typeof s.toJSON=="function")try{return s.toJSON()}catch{}let e=null;try{e=s.getTransports?s.getTransports():null}catch{}let t={clientDataJSON:L(s.response.clientDataJSON)};return s.response.attestationObject&&(t.attestationObject=L(s.response.attestationObject)),s.response.authenticatorData&&(t.authenticatorData=L(s.response.authenticatorData)),s.response.signature&&(t.signature=L(s.response.signature)),t.userHandle=s.response.userHandle?L(s.response.userHandle):null,{id:s.id||L(s.rawId),rawId:L(s.rawId),type:s.type,transports:e,response:t}}function re(s){$={expires_at:s.expires_at,investigator_id:s.investigator_id,role:s.role,username:s.username},J($),window.location.hash="#/investigator/overview"}async function oe(s){if(!N()){a.toast("This browser does not support passkeys. Use password sign-in.","error");return}a.setLoading(s,!0);try{let e=await _("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),t=await navigator.credentials.get({publicKey:W(e,!1)});if(!t)throw new Error("Passkey sign-in was cancelled.");let i=await _("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:F(t)})});re(i)}catch(e){a.setLoading(s,!1),a.toast(a.errText(e,"Passkey sign-in failed. Use password sign-in."),"error")}}async function le(s){let e=document.querySelector("#passkey-status"),t=i=>{e&&(e.textContent=i)};if(!N()){t("This browser does not support passkeys.");return}a.setLoading(s,!0);try{let i=await _("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),r=await navigator.credentials.create({publicKey:W(i,!0)});if(!r)throw new Error("Passkey setup was cancelled.");await _("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:F(r)})}),t("Passkey added. You can sign in with it next time. Your password still works as recovery."),a.toast("Passkey added.","success")}catch(i){t("Passkey setup failed. You can try again."),a.toast(a.errText(i,"Passkey setup failed."),"error")}finally{a.setLoading(s,!1)}}async function ce(s){let e=document.querySelector("#recipient-key-status"),t=n=>{e&&(e.textContent=n)},i=window.VeilPQ,r=window.VeilCrypto;if(!i||!r){t("Post-quantum module unavailable.");return}if(!U){t("Enter your password to wrap your private keys.");return}a.setLoading(s,!0);try{let n=await fetch("/api/v1/config"),p=n.ok?await n.json():{},g=i.generateRecipientKeyMaterial(),m=await i.deriveSecretWrapKey(U,p.case_code_salt||"",$.investigator_id),v=await r.aesGcmEncrypt(m,i.packPrivateSeeds(g),r.toBytes("veildrop-recipient-seeds|v1")),y=r.bytesToHex(G(G(v.nonce,v.ciphertext),v.tag)),o=await _("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:r.bytesToHex(g.kemPublicKey),mldsa_public_key:r.bytesToHex(g.dsaPublicKey),x25519_public_key:r.bytesToHex(g.xPublicKey),wrapped_private_key:y})});t("Registered. The org root signed your public keys ("+(o.algorithm||"")+").");let u=document.querySelector("#recipient-key-badge");u&&(u.textContent="Registered",u.className="badge badge-success"),a.toast("Recipient PQ keys registered.","success")}catch(n){t("Registration failed. "+a.errText(n,"Try again.")),a.toast(a.errText(n,"Recipient key registration failed."),"error")}finally{a.setLoading(s,!1)}}function G(s,e){let t=new Uint8Array(s.length+e.length);return t.set(s,0),t.set(e,s.length),t}let U="";function B(s){return s>=1024*1024?(s/(1024*1024)).toFixed(1)+" MB":s>=1024?Math.round(s/1024)+" KB":(s||0)+" B"}let de={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function q(s){return de[s]||s||"Unknown"}function M(s){return s==="open"||s==="under_review"?"badge-success":s==="closed"||s==="expired"?"badge-outline":"badge-info"}function D(s){return s.reporter_meta&&s.reporter_meta.category||"Uncategorized"}let pe=["security_admin"];function Q(){return!!$&&pe.includes($.role)}function ve(s){return s.envelope_known?s.envelope?"Sealed":"None issued":'<span title="Not reported by the admin case listing">\u2014</span>'}function c(s){return a.esc(s)}function T(s,e,t){let i=/Couldn't/i.test(e)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${s}</div><h3>${e}</h3><p>${t}</p>${i}</section>`}let Z=!1;function ue(){Z||(Z=!0,document.addEventListener("click",s=>{s.target.closest("[data-retry]")&&window.location.reload()}))}function ge(s){$=z(),s.innerHTML=`
      <div class="site">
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
              <p class="auth-sub">Use your recovery password. Sessions expire automatically per policy.</p>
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
                  <input class="input mono" id="i-username" type="text" placeholder="a.meridian" autocomplete="username" />
                </div>
                <div class="field">
                  <label for="i-password">Password</label>
                  <div class="secret-input">
                    <input class="input" id="i-password" type="password" placeholder="Recovery password" autocomplete="current-password" />
                    <button class="btn-icon" type="button" data-secret-toggle="i-password" aria-label="Show password">${a.icon("eye")}</button>
                  </div>
                </div>
                <button class="btn btn-primary btn-block btn-lg" type="submit">Sign in</button>
              </form>
              <button class="btn btn-ghost btn-block" type="button" id="passkey-login">Sign in with passkey</button>
              <p class="field-hint" id="passkey-hint">No passkey yet? Add one in Settings after password sign-in.</p>
            </div>
          </div>
        </main>
      </div>`,a.secretToggles(s),s.querySelector("#login-form").addEventListener("submit",async t=>{t.preventDefault();let i=s.querySelector("#i-username").value.trim().toLowerCase(),r=s.querySelector("#i-password").value.trim();if(!i||!r){a.toast("Enter your handle and password.","error");return}let n=s.querySelector('#login-form button[type="submit"]');a.setLoading(n,!0);try{let p=await _("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:i,password:r})});$={expires_at:p.expires_at,investigator_id:p.investigator_id,role:p.role,username:p.username},J($),window.location.hash="#/investigator/overview"}catch(p){a.setLoading(n,!1),a.toast(a.errText(p,"Sign-in failed. Check your credentials."),"error")}});let e=s.querySelector("#passkey-login");if(e&&e.addEventListener("click",()=>oe(e)),!N()&&e){e.disabled=!0;let t=s.querySelector("#passkey-hint");t&&(t.textContent="This browser has no passkey support. Use password sign-in.")}}let be={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function ye(s,e,t){if($=z(),!$){window.location.hash="#/investigator/login";return}let i=($.username||"").split(/[.\-_\s]+/).filter(Boolean).map(d=>d[0]).join("").toUpperCase().slice(0,2)||"IN";s.innerHTML=`
      <div class="shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" role="navigation" aria-label="Main">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav">
            ${Object.entries(be).map(([d,f])=>`
              <a class="nav-item ${d===e?"active":""}" href="#/investigator/${d}">
                ${a.icon(f.icon)} <span>${f.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${c(i)}</span>
            <div>
              <div class="t-sm t-semibold">${c($.username||"Investigator")}</div>
              <div class="t-xs muted">${c(($.role||"investigator").replace(/_/g," "))}</div>
            </div>
            <button class="btn-icon sm" data-logout aria-label="Sign out" title="Sign out">${a.icon("logout")}</button>
          </div>
        </aside>

        <div class="main">
          <header class="topbar">
            <button class="btn-icon mobile-menu" data-menu-toggle aria-label="Open navigation menu">${a.icon("menu")}</button>
            <button class="btn-icon search-toggle" type="button" data-search-toggle aria-label="Search cases" aria-expanded="false">${a.icon("search")}</button>
            <div class="search-input topbar-search">
              ${a.icon("search")}
              <input class="input" type="text" placeholder="Filter cases by ID, title, or category\u2026" aria-label="Filter cases" data-search />
            </div>
            <span class="search-count" data-search-count role="status" aria-live="polite"></span>
            <div class="flex-1"></div>
            <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${a.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
          </header>
          <main class="app-main" id="page-host" tabindex="-1"></main>
        </div>
      </div>`,s.querySelector("[data-logout]").addEventListener("click",()=>{_("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),A()});let r=s.querySelector(".sidebar"),n=s.querySelector(".sidebar-backdrop"),p=()=>{r.classList.remove("open"),n.classList.remove("open")};s.querySelector("[data-menu-toggle]").addEventListener("click",()=>{r.classList.toggle("open"),n.classList.toggle("open")}),s.querySelectorAll("[data-sidebar-close], .nav-item").forEach(d=>d.addEventListener("click",p)),ue();let g=s.querySelector("[data-search]"),m=s.querySelector("[data-search-count]"),v=s.querySelector("[data-search-toggle]"),y=s.querySelector(".topbar"),o=s.querySelector("#page-host"),u=()=>{let d=g.value.trim(),f=d.toLowerCase(),k=Array.from(o.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),x=0;k.forEach(l=>{let h=!f||l.textContent.toLowerCase().includes(f);l.style.display=h?"":"none",h&&x++});let S=o.querySelector(".search-empty");f&&k.length&&x===0?S||(S=document.createElement("div"),S.className="empty search-empty",S.innerHTML=`<div class="empty-icon">${a.icon("search")}</div><h3>No matching cases</h3><p>No visible case matches \u201C${c(d)}\u201D. Clear the filter to see all cases.</p>`,o.appendChild(S)):S&&S.remove(),f&&k.length?(m.textContent=x+" of "+k.length+" cases",m.classList.add("show")):(m.textContent="",m.classList.remove("show"))};g.addEventListener("input",u),v&&v.addEventListener("click",()=>{let d=!y.classList.contains("search-open");y.classList.toggle("search-open",d),v.setAttribute("aria-expanded",String(d)),d?g.focus():(g.value="",u())}),new MutationObserver(u).observe(o,{childList:!0,subtree:!0}),_("/api/v1/investigator/session").catch(d=>{d.status===401&&(A(),a.toast("Your session expired. Sign in again.","warning"))}),X(s,e,t)}function X(s,e,t){let i=s.querySelector("#page-host");e==="overview"?he(i):e==="cases"?me(i):e==="critical"?ke(i):e==="case"?xe(i,t):e==="security"?Le(i):e==="audit"?qe(i):e==="settings"&&Ie(i)}function K(s){s.querySelectorAll("[data-href]").forEach(e=>e.addEventListener("click",t=>{let i=t.target.closest("[data-href]");i&&(t.target.closest("button")||t.target.closest("a")||t.target.closest("input")||i.dataset.href.startsWith("http")||(window.location.hash=i.dataset.href))}))}async function he(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await _("/api/v1/investigator/cases")).cases||[]).filter(f=>f.case_id)}catch(d){if(d.status===401){A();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${T(a.icon("alert"),"Couldn't load cases",c(a.errText(d,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let t=e.filter(d=>d.status!=="closed"&&d.status!=="expired"),i=t.filter(d=>d.status==="waiting"),r=Date.now(),n=t.filter(d=>d.expires_at&&new Date(d.expires_at).getTime()-r<=7*864e5),p=e.filter(d=>d.status==="closed"||d.status==="expired"),g=e.slice().sort((d,f)=>new Date(f.created_at)-new Date(d.created_at)).slice(0,4),m=t.filter(d=>d.expires_at).sort((d,f)=>new Date(d.expires_at)-new Date(f.expires_at)).slice(0,4),v=new Date().getHours(),y=v<12?"Good morning":v<18?"Good afternoon":"Good evening",o=$.username||"Investigator",u=d=>`
      <div class="case-row" data-href="/investigator/case/${encodeURIComponent(d.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${M(d.status)}"><span class="dot"></span> ${c(q(d.status))}</span>
            <span class="badge badge-outline mono">${c(d.case_id)}</span>
          </div>
          <div class="case-title">${c(D(d))}</div>
          <div class="case-meta-line">${d.expires_at?"Expires "+a.timeAgo(d.expires_at):"No expiry"} \xB7 ${c(d.permission||"read")} access</div>
        </div>
      </div>`;s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${y}, ${c(o)}</h1>
            <p class="page-sub">${a.formatDate(new Date)} \xB7 ${t.length} active case${t.length===1?"":"s"} assigned to you</p>
          </div>
          <div class="row">
            <button class="btn btn-secondary" data-go="/investigator/cases">${a.icon("file")} All cases</button>
          </div>
        </div>

        <div class="grid g4 metric-grid">
          <div class="card metric"><span class="metric-label">Active cases</span><span class="metric-value">${t.length}</span><span class="metric-delta">Assigned to you</span></div>
          <div class="card metric"><span class="metric-label">Awaiting action</span><span class="metric-value">${i.length}</span><span class="metric-delta">Status: waiting</span></div>
          <div class="card metric"><span class="metric-label">Expiring \u2264 7 days</span><span class="metric-value">${n.length}</span><span class="metric-delta">Review before retention</span></div>
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${p.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h3>Recently created</h3><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${g.length?g.map(u).join(""):T(a.icon("file"),"No cases yet","Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Expiring soonest</h3><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${m.length?m.map(u).join(""):T(a.icon("clock"),"Nothing expiring","Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`,K(s)}let fe=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],O=6;async function me(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e,t=Q();try{if(t)try{e=((await _("/api/v1/admin/cases")).cases||[]).filter(u=>u.case_id).map(u=>({...u,envelope_known:!1}))}catch(o){if(o.status!==403)throw o;t=!1}t||(e=((await _("/api/v1/investigator/cases")).cases||[]).filter(u=>u.case_id).map(u=>({...u,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(o){if(o.status===401){A();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${T(a.icon("alert"),"Couldn't load cases",c(a.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let i="all",r="all",n="created",p="desc",g=1,m=[...new Set(e.map(o=>D(o)))].sort(),v=()=>{let o=e.slice();i==="active"&&(o=o.filter(l=>l.status!=="closed"&&l.status!=="expired")),i==="resolved"&&(o=o.filter(l=>l.status==="closed"||l.status==="expired")),i==="unassigned"&&(o=o.filter(l=>!l.is_assigned)),r!=="all"&&(o=o.filter(l=>D(l)===r)),o.sort((l,h)=>{let w=n==="created"?"created_at":"expires_at",C=l[w]?new Date(l[w]).getTime():null,E=h[w]?new Date(h[w]).getTime():null;return C===null&&E===null?0:C===null?1:E===null?-1:p==="asc"?C-E:E-C});let u=Math.max(1,Math.ceil(o.length/O));g=Math.min(g,u);let d=o.slice((g-1)*O,g*O),f=s.querySelector("#cases-tbody"),k=p==="asc"?"\u25B2":"\u25BC";s.querySelectorAll(".th-sort").forEach(l=>{let h=l.dataset.sort===n;l.classList.toggle("sorted",h),l.querySelector(".sort-arrow").textContent=h?k:"";let w=l.closest("th");w&&w.setAttribute("aria-sort",h?p==="asc"?"ascending":"descending":"none")});let x={all:e.length,active:e.filter(l=>l.status!=="closed"&&l.status!=="expired").length,resolved:e.filter(l=>l.status==="closed"||l.status==="expired").length,unassigned:e.filter(l=>!l.is_assigned).length};s.querySelectorAll(".tab").forEach(l=>{l.setAttribute("aria-selected",String(l.dataset.tab===i));let h=l.querySelector(".tab-count");h&&(h.textContent=x[l.dataset.tab])});let S=s.querySelector(".page-head .page-sub");if(S&&(S.textContent=`${x.active} active \xB7 ${x.resolved} closed or expired`),s.querySelector(".pagination-info").textContent=`${o.length?(g-1)*O+1:0}\u2013${Math.min(g*O,o.length)} of ${o.length}`,s.querySelector("#page-prev").disabled=g<=1,s.querySelector("#page-next").disabled=g>=u,!d.length){f.innerHTML=`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${a.icon("file")}</div><h3>No cases match</h3><p>Try clearing a filter.</p></section></td></tr>`;return}f.innerHTML=d.map(l=>`
        <tr data-href="/investigator/case/${encodeURIComponent(l.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${c(D(l))}</div>
            <div class="mono muted">${c(l.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${M(l.status)}"><span class="dot"></span> ${c(q(l.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${c(l.permission||(l.is_assigned?"read":"unassigned"))}</td>
          <td data-label="Envelope" class="cell-secondary">${ve(l)}</td>
          <td data-label="Created" class="cell-secondary">${a.timeAgo(l.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${l.expires_at?a.formatDate(l.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${l.is_assigned?`<a class="btn-icon sm" href="#/investigator/case/${encodeURIComponent(l.case_id)}" aria-label="Open case ${c(l.case_id)}">${a.icon("arrow")}</a>`:`<button class="btn btn-primary btn-xs" data-assign="${c(l.case_id)}" aria-label="Assign case ${c(l.case_id)} to me">${a.icon("plus")} Assign</button>`}
          </td>
        </tr>`).join(""),K(s)},y={all:e.length,active:e.filter(o=>o.status!=="closed"&&o.status!=="expired").length,resolved:e.filter(o=>o.status==="closed"||o.status==="expired").length,unassigned:e.filter(o=>!o.is_assigned).length};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${y.active} active \xB7 ${y.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${a.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${fe.map(o=>`<button class="tab" role="tab" aria-selected="${o.key===i}" data-tab="${o.key}">${o.label}<span class="tab-count">${y[o.key]}</span></button>`).join("")}
        </div>

        <div class="card">
          <div class="card-toolbar">
            <span class="field-hint">${t?"All cases in the vault. Unassigned cases show an Assign button.":"Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${m.map(o=>`<option value="${c(o)}">${c(o)}</option>`).join("")}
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
                  <th class="table-actions"></th>
                </tr>
              </thead>
              <tbody id="cases-tbody"></tbody>
            </table>
          </div>
          <div class="pagination">
            <span class="pagination-info"></span>
            <div class="pagination-controls">
              <button class="btn btn-ghost btn-sm" id="page-prev" aria-label="Previous page">Prev</button>
              <button class="btn btn-ghost btn-sm" id="page-next" aria-label="Next page">Next</button>
            </div>
          </div>
        </div>
      </div>`,s.querySelectorAll(".tab").forEach(o=>o.addEventListener("click",()=>{i=o.dataset.tab,g=1,v()})),s.querySelector("#case-category").addEventListener("change",o=>{r=o.target.value,g=1,v()}),s.querySelectorAll(".th-sort").forEach(o=>o.addEventListener("click",()=>{o.dataset.sort===n?p=p==="asc"?"desc":"asc":(n=o.dataset.sort,p="desc"),g=1,v()})),s.querySelector("#page-prev").addEventListener("click",()=>{g>1&&(g--,v())}),s.querySelector("#page-next").addEventListener("click",()=>{g++,v()}),s.addEventListener("click",async o=>{let u=o.target.closest("[data-assign]");if(!u)return;o.stopPropagation();let d=u.dataset.assign;u.disabled=!0,u.textContent="Assigning\u2026";try{await _("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:d,investigator_id:$.investigator_id,permission:"admin"})}),a.toast("Case assigned to you.","success");let f=e.find(k=>k.case_id===d);f&&(f.is_assigned=!0,f.permission="admin"),v()}catch(f){a.toast(a.errText(f,"Assignment failed."),"error"),u.disabled=!1,u.textContent="Assign"}}),v()}let ee=7;function we(s){let e=[];if(s.status==="waiting"&&e.push("Awaiting your action"),s.expires_at){let t=(new Date(s.expires_at).getTime()-Date.now())/864e5;t<0?e.push("Past retention date"):t<=ee&&e.push(`Expires in ${Math.max(0,Math.round(t))} day${Math.round(t)===1?"":"s"}`)}return e}async function ke(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await _("/api/v1/investigator/cases")).cases||[]).filter(n=>n.case_id)}catch(r){if(r.status===401){A();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${T(a.icon("alert"),"Couldn't load the queue",c(a.errText(r,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let t=e.filter(r=>r.status!=="closed"&&r.status!=="expired").map(r=>({...r,reasons:we(r)})).filter(r=>r.reasons.length).sort((r,n)=>{let p=r.expires_at?new Date(r.expires_at).getTime():1/0,g=n.expires_at?new Date(n.expires_at).getTime():1/0;return p-g}),i=t.length?t.map(r=>`
        <tr data-href="/investigator/case/${encodeURIComponent(r.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${c(D(r))}</div>
            <div class="mono muted">${c(r.case_id)}</div>
          </td>
          <td data-label="Why">${r.reasons.map(n=>`<span class="badge badge-warning"><span class="dot"></span> ${c(n)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${M(r.status)}"><span class="dot"></span> ${c(q(r.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${c(r.permission||"read")}</td>
          <td data-label="Expires" class="cell-secondary">${r.expires_at?a.formatDate(r.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            <a class="btn-icon sm" href="#/investigator/case/${encodeURIComponent(r.case_id)}" aria-label="Open case ${c(r.case_id)}">${a.icon("arrow")}</a>
          </td>
        </tr>`).join(""):`<tr><td colspan="6"><section class="empty"><div class="empty-icon">${a.icon("shield")}</div><h3>Nothing needs urgent attention</h3><p>No assigned case is awaiting action or nearing its retention deadline.</p></section></td></tr>`;s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Needs attention</h1><p class="page-sub">${t.length} of your ${e.length} assigned case${e.length===1?"":"s"}</p></div>
        </div>

        <div class="alert alert-info alert-spaced">
          <span class="icon">${a.icon("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Ordered by deadline</span>
            <span>This queue lists cases awaiting your action and cases within ${ee} days of their retention deadline. Cases are ordered by deadline.</span>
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
                  <th class="table-actions"></th>
                </tr>
              </thead>
              <tbody id="critical-tbody">${i}</tbody>
            </table>
          </div>
        </div>
      </div>`,K(s)}async function xe(s,e){let t=e&&e.id||"";s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let i;try{i=await _("/api/v1/investigator/cases/"+encodeURIComponent(t))}catch(v){if(v.status===401){A();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${T(a.icon((v.status===404,"alert")),v.status===404?"Case not found":"Couldn't load the case",c(a.errText(v,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let r=["Conversation","Evidence","Security"],n=i.reporter_meta&&i.reporter_meta.category||"Uncategorized";s.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon sm" href="#/investigator/cases" aria-label="Back to cases">${a.icon("arrow")}</a>
              <span class="badge badge-outline mono">${c(i.case_id)}</span>
              <span class="badge ${M(i.status)}"><span class="dot"></span> ${c(q(i.status))}</span>
              <span class="badge badge-info">${c(n)}</span>
            </div>
            <h1>Case ${c(i.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${r.map((v,y)=>`<button class="tab" role="tab" aria-selected="${y===0}" data-tab="${y}">${v}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h3>Case facts</h3></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${c(n)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${c(q(i.status))}</span></div>
                  <div class="kv-row"><span class="kv-label">Your access</span><span class="kv-value">${c(i.permission||"read")}</span></div>
                  <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${a.formatDateTime(i.created_at)}</span></div>
                  <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${i.expires_at?a.formatDateTime(i.expires_at):"\u2014"}</span></div>
                  <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${i.crypto_version}</span></div>
                  <div class="kv-row"><span class="kv-label">Envelope</span><span class="kv-value">${i.envelope?c(i.envelope.algorithm)+" \xB7 k"+i.envelope.key_version:"None issued to you"}</span></div>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-header"><h3>Actions</h3></div>
              <div class="card-body stack-2">
                ${Q()?`<button class="btn btn-secondary btn-block" id="btn-reassign">${a.icon("users")} Assign investigator</button>`:`<p class="field-hint">${a.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;let p=s.querySelector("#case-ws"),g=v=>{v===0?$e(p,i):v===1?Se(p,i):Ae(p,i)};s.querySelectorAll(".tab").forEach(v=>v.addEventListener("click",()=>{s.querySelectorAll(".tab").forEach(y=>y.setAttribute("aria-selected","false")),v.setAttribute("aria-selected","true"),g(Number(v.dataset.tab))}));let m=s.querySelector("#btn-reassign");m&&m.addEventListener("click",()=>Oe(i)),g(0)}function _e(s){try{let e=JSON.parse(s);if(e&&typeof e=="object"&&(e.category||e.title)){let t=[];if(e.category&&t.push(`<div class="report-field"><span class="report-label">Category</span><span>${c(e.category)}</span></div>`),e.title&&t.push(`<div class="report-field"><span class="report-label">Title</span><span>${c(e.title)}</span></div>`),e.summary&&t.push(`<div class="report-field"><span class="report-label">Summary</span><span>${c(e.summary)}</span></div>`),e.details&&t.push(`<div class="report-field"><span class="report-label">Details</span><span>${c(e.details)}</span></div>`),t.length)return`<div class="report-body">${t.join("")}</div>`}}catch{}return c(s)}function se(s,e){let t=s.sender_type==="reporter"?"Reporter":"Investigator";return e&&s._plaintext&&!(s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at)?`
        <div class="msg ${s.sender_type==="reporter"?"reporter":"investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${t}</span>
            <span>\xB7</span>
            <span>${a.timeAgo(s.created_at)}</span>
            ${s.burn_after_read?'<span class="badge badge-warning"><span class="dot"></span> Burn-on-read</span>':""}
          </div>
          <div class="msg-bubble">${_e(s._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally \xB7 AES-256-GCM v${s.crypto_version||1}</span></div>
        </div>`:e&&s.burn_after_read&&s.sender_type==="reporter"&&!s.consumed_at?`
        <div class="burn-card sealed-card" data-burn="${c(s.message_id)}">
          <span class="file-icon icon-warning">${a.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${a.timeAgo(s.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${c(s.message_id)}">Reveal message</button>
        </div>`:e&&s.burn_after_read&&s.consumed_at&&!s._plaintext?`
        <div class="sealed-card dim">
          <span class="file-icon">${a.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>${t}</strong>
              <span class="badge badge-warning"><span class="dot"></span> Consumed</span>
            </div>
            <div class="file-info mt-1">${a.timeAgo(s.created_at)}</div>
            <div class="file-info">This one-time message was opened and is no longer readable.</div>
          </div>
        </div>`:`
      <div class="sealed-card" data-searchable>
        <span class="file-icon">${a.icon("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${t}</strong>
            ${s.burn_after_read?`<span class="badge badge-warning"><span class="dot"></span> Burn-on-read${s.consumed_at?" \xB7 consumed":""}</span>`:""}
            <span class="field-hint">${a.timeAgo(s.created_at)}</span>
          </div>
          <div class="file-info mt-1">Sealed under the case envelope \xB7 AES-256-GCM v${s.crypto_version||1}</div>
        </div>
      </div>`}function $e(s,e){Array.isArray(e.messages)||(e.messages=[]);let t=e.messages,i=e.envelope&&e.envelope.wrapped_dek,r=e.permission!=="read",n=e._dek||null,p=!!n;function g(){let m=s.querySelector("#inv-thread");if(!m)return;let v=!!n;m.innerHTML=t.length?t.map(y=>se(y,v)).join(""):T(a.icon("edit"),"No messages yet","Send a message below to start the conversation."),m.querySelectorAll("[data-reveal]").forEach(y=>y.addEventListener("click",async()=>{let o=y.dataset.reveal,u=t.find(d=>d.message_id===o);if(!(!u||!n))try{let d=b.parseObjectAad(b.hexToBytes(u.aad));if(!d){a.toast("This message has no readable AAD envelope header.","error");return}let f=await b.decryptObject(n,d.purpose,d.objectId,b.hexToBytes(u.ciphertext),b.hexToBytes(u.nonce),b.hexToBytes(u.tag),d.version);u._plaintext=b.toUtf8(f),u.consumed_at=new Date().toISOString(),g(),a.toast("Burn-on-read message decrypted. It is now unreadable.","warning");try{await _(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages/${o}/consume`,{method:"POST"})}catch{}}catch{a.toast("Failed to decrypt burn message.","error")}}))}if(s.innerHTML=`
      <div class="card card-pad">
        ${i?`
        <div id="inv-unlock-panel" ${p?"hidden":""}>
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
              <input class="input mono" id="inv-recovery" type="password" placeholder="Your password, or the reporter's case code" autocomplete="off" spellcheck="false" />
              <button class="btn-icon" type="button" data-secret-toggle="inv-recovery" aria-label="Show case code">${a.icon("eye")}</button>
            </div>
            <button class="btn btn-primary mt-2" id="inv-unlock">${a.icon("lock")} Decrypt conversation</button>
          </div>
        </div>
        `:`
        <div class="alert alert-warning alert-spaced">
          <span class="icon">${a.icon("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">No envelope</span>
            <span>No envelope has been issued to you for this case. Ask an admin to assign you to this case first.</span>
          </div>
        </div>`}
        <div class="thread" id="inv-thread">
          ${t.length?t.map(m=>se(m,p)).join(""):T(a.icon("edit"),"No messages yet","Send a message below to start the conversation.")}
        </div>
        ${i?r?`
        <div class="composer mt-4">
          <div class="field flex-1">
            <label for="inv-msg" class="sr-only">Message</label>
            <textarea class="input" id="inv-msg" rows="2" placeholder="Type a message to the reporter\u2026" disabled></textarea>
          </div>
          <div class="row-tight">
            <button class="btn btn-secondary" id="inv-burn" title="Send as burn-on-read" disabled>${a.icon("flame")} Burn</button>
            <button class="btn btn-primary" id="inv-send" disabled>${a.icon("edit")} Send</button>
          </div>
        </div>`:`
        <div class="alert alert-info alert-top">
          <span class="icon">${a.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Read-only access</span>
            <span>You can read this case, but you can't send messages. Ask an admin for write access.</span>
          </div>
        </div>`:""}
      </div>`,a.secretToggles(s),i){let m=s.querySelector("#inv-unlock"),v=s.querySelector("#inv-unlock-panel"),y=s.querySelector("#inv-recovery"),o=s.querySelector("#inv-msg"),u=s.querySelector("#inv-send"),d=s.querySelector("#inv-burn");if(p&&(o&&(o.disabled=!1),u&&(u.disabled=!1),d&&(d.disabled=!1)),m.addEventListener("click",async()=>{let f=y.value.trim();if(!f){a.toast("Enter your password or the reporter's case code.","error");return}try{let k=window.VeilPQ,x=null;if(k&&String(e.envelope&&e.envelope.algorithm||"").startsWith("hybrid-"))try{let l=await _("/api/v1/config").catch(()=>({})),h=await _("/api/v1/investigator/keys/recipient"),w=h&&h.key;if(w){let C=b.hexToBytes(w.mlkem_public_key),E=b.hexToBytes(w.mldsa_public_key),R=b.hexToBytes(w.x25519_public_key),je=b.hexToBytes(w.root_signature),V=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",ae=V?b.hexToBytes(V):null,Pe=!h.root_public_key||String(h.root_public_key).toLowerCase()===V.toLowerCase();if(ae&&Pe&&k.verifyRecipientKey(ae,je,w.investigator_id,C,E,R)){let Be=await k.deriveSecretWrapKey(f,l&&l.case_code_salt||"",w.investigator_id),j=b.hexToBytes(w.wrapped_private_key),Me=j.slice(0,12),Re=j.slice(j.length-16),He=j.slice(12,j.length-16),Ne=await b.aesGcmDecrypt(Be,He,Me,Re,b.toBytes("veildrop-recipient-seeds|v1")),te=k.unpackPrivateSeeds(Ne),Ue=k.mlKemKeygen(te.kemSeed),Y=b.hexToBytes(e.envelope.wrapped_dek),Ke=Y.slice(0,32),Ve=Y.slice(32,1120),Ye=Y.slice(1120),Je=k.hybridDecapsulate(Ve,Ke,Ue.secretKey,te.xSeed);x=await b.unwrapDek(Je,Ye)}}}catch{x=null}if(!x){let l,h=k?k.parseCode(f):null;if(h){let w=await _("/api/v1/config").catch(()=>({}));l=(await k.deriveCaseKeys(h,w&&w.case_code_salt||"")).kek}else{let w;try{w=b.hexToBytes(f.toLowerCase())}catch{a.toast("That is not your password, a 7-part case code, or a 64-hex secret.","error");return}l=await b.deriveKek(w)}x=await b.unwrapDek(l,b.hexToBytes(e.envelope.wrapped_dek))}n=x,e._dek=n;for(let l of t)if(!(!l.aad||l._plaintext)&&!(l.burn_after_read&&l.sender_type==="reporter"&&!l.consumed_at))try{let h=b.parseObjectAad(b.hexToBytes(l.aad));if(!h){l._plaintext=null;continue}let w=await b.decryptObject(n,h.purpose,h.objectId,b.hexToBytes(l.ciphertext),b.hexToBytes(l.nonce),b.hexToBytes(l.tag),h.version);l._plaintext=b.toUtf8(w)}catch{l._plaintext=null}g(),v&&(v.hidden=!0),o&&u&&(o.disabled=!1,u.disabled=!1);let S=s.querySelector("#inv-burn");S&&(S.disabled=!1),a.toast("Conversation decrypted.","success")}catch{a.toast("Wrong password or case code \u2014 could not unwrap the data key.","error")}}),u){let f=async x=>{if(!n){a.toast("Unlock the conversation first.","error");return}let S=(o.value||"").trim();if(!S)return;u.disabled=!0;let l=s.querySelector("#inv-burn");l&&(l.disabled=!0);try{let h="msg-"+b.uuid(),w=await b.encryptObject(n,"message",h,b.toBytes(S)),C=b.bytesToHex(b.objectAad("message",h)),E=new FormData;E.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:b.bytesToHex(w.nonce),tag:b.bytesToHex(w.tag),aad:C,ciphertext:b.bytesToHex(w.ciphertext),crypto_version:1})),E.append("burn_after_read",String(x));let R=await _(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/messages`,{method:"POST",body:E});t.push({message_id:R.message_id,sender_type:"investigator",ciphertext:b.bytesToHex(w.ciphertext),nonce:b.bytesToHex(w.nonce),tag:b.bytesToHex(w.tag),aad:C,crypto_version:1,burn_after_read:x,consumed_at:null,created_at:R.created_at,_plaintext:S}),g(),o.value="",x&&a.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),a.toast(x?"Sent as burn-on-read.":"Message sent.","success")}catch(h){h&&(h.status===401||h.detail?.includes("Session")||h.detail?.includes("session"))?a.toast("Session expired. Refresh the page and log in again.","error"):a.toast(a.errText(h,"Failed to send message."),"error")}finally{u.disabled=!1;let h=s.querySelector("#inv-burn");h&&(h.disabled=!1)}};u.addEventListener("click",()=>f(!1));let k=s.querySelector("#inv-burn");k&&k.addEventListener("click",()=>{if(!n){a.toast("Unlock the conversation first.","error");return}if(!(o.value||"").trim()){a.toast("Write a message first.","error");return}let{overlay:S,close:l}=a.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${a.icon("flame")} Confirm burn-on-read</button>
              </div>`);S.querySelector("[data-confirm-burn]").addEventListener("click",()=>{l(),f(!0)}),S.querySelectorAll("[data-dlg-close]").forEach(h=>h.addEventListener("click",()=>l()))}),o.addEventListener("keydown",x=>{x.key==="Enter"&&(x.ctrlKey||x.metaKey)&&(x.preventDefault(),f(!1))})}}}function Se(s,e){let t=e.evidence||[];s.innerHTML=`
      <div class="card card-pad">
        <div class="alert alert-info alert-spaced">
          <span class="icon">${a.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Encrypted evidence</span>
            <span>Files are encrypted on the reporter's device. Unlock the case on the Conversation tab with your password or the reporter's case code to decrypt a file in your browser. You can also download the sealed ciphertext copy.</span>
          </div>
        </div>
        <div class="evidence-grid">
          ${t.length?t.map(i=>`
            <div class="card card-clickable ev-item" data-evidence="${c(i.evidence_id)}" data-searchable>
              <div class="row">
                <span class="file-icon">${a.icon("file")}</span>
                <div class="file-meta">
                  <div class="file-name">${c(i.object_key)}</div>
                  <div class="file-info"><span>${B(i.original_size)}</span>\xB7<span>${c(i.content_type&&i.content_type!=="application/octet-stream"?i.content_type:"Sealed file")}</span></div>
                </div>
              </div>
              <div class="file-info mt-3"><span class="mono">${c(i.object_key.slice(0,20))}\u2026</span></div>
              <div class="file-info"><span>Uploaded ${a.timeAgo(i.created_at)} \xB7 sealed</span></div>
            </div>`).join(""):T(a.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,s.querySelectorAll(".ev-item").forEach(i=>i.addEventListener("click",async()=>{let r=i.dataset.evidence,n=t.find(v=>String(v.evidence_id)===r);if(!n)return;let{overlay:p,close:g}=a.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${a.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Object key</span><span class="kv-value mono">${c(n.object_key)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${B(n.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Encrypted size</span><span class="kv-value">${B(n.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${c(n.content_type||"application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${a.formatDateTime(n.created_at)}</span></div>
          </div>
          ${e._dek?"":`<p class="field-hint mt-4">${a.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download">${a.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${a.icon("lock")} Decrypt &amp; view</button>
        </div>`);p.querySelectorAll("[data-dlg-close]").forEach(v=>v.addEventListener("click",()=>g())),p.querySelector("#ev-download").addEventListener("click",async()=>{try{let v=await _(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(r)}`),y=v.encrypted_data&&v.encrypted_data.match(/.{1,2}/g)||[],o=new Uint8Array(y.map(x=>parseInt(x,16))),u=new Blob([o],{type:"application/octet-stream"}),d=document.createElement("a"),f=URL.createObjectURL(u);d.href=f;let k=(n.object_key||"evidence").split("/").pop();d.download=k.endsWith(".enc")?k:k+".enc",document.body.appendChild(d),d.click(),d.remove(),setTimeout(()=>URL.revokeObjectURL(f),5e3),a.toast("Sealed ciphertext copy downloaded.","success")}catch(v){a.toast(a.errText(v,"Download failed."),"error")}});let m=p.querySelector("#ev-decrypt");e._dek&&(m.disabled=!1,m.addEventListener("click",async()=>{m.disabled=!0;try{let v=await _(`/api/v1/investigator/cases/${encodeURIComponent(e.case_id)}/evidence/${encodeURIComponent(r)}`),y=v.crypto_metadata;if(typeof y=="string")try{y=JSON.parse(y)}catch{y={}}y=y||{};let o=y.file_id||y.object_key||n.object_key||"";if(!o)throw new Error("Evidence object id missing from metadata");let u=await b.decryptFileAny(e._dek,o,b.hexToBytes(v.encrypted_data)),d=Te(n.content_type);d===".bin"&&(d=Ce(u));let f="veildrop-evidence-"+r.slice(0,8)+d;Ee(u,f,n.content_type||"application/octet-stream"),a.toast("Evidence decrypted and downloaded.","success")}catch(v){a.toast(a.errText(v,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{m.disabled=!1}}))}))}function Te(s){if(!s)return".bin";let e={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(e[s])return e[s];let t=s.split("/");return t.length===2&&t[0]==="image"?"."+t[1]:".bin"}function Ce(s){let e=s||[];if(e.length>=5&&e[0]===37&&e[1]===80&&e[2]===68&&e[3]===70&&e[4]===45)return".pdf";if(e.length>=3&&e[0]===255&&e[1]===216&&e[2]===255)return".jpg";if(e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10)return".png";if(e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97)return".gif";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===69&&e[10]===66&&e[11]===80)return".webp";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===87&&e[9]===65&&e[10]===86&&e[11]===69)return".wav";if(e.length>=12&&e[0]===82&&e[1]===73&&e[2]===70&&e[3]===70&&e[8]===65&&e[9]===86&&e[10]===73&&e[11]===32)return".avi";if(e.length>=8&&e[4]===102&&e[5]===116&&e[6]===121&&e[7]===112)return".mp4";if(e.length>=10&&e[0]===73&&e[1]===68&&e[2]===51&&(e[3]===2||e[3]===3||e[3]===4))return".mp3";if(e.length>=4&&e[0]===102&&e[1]===76&&e[2]===97&&e[3]===67)return".flac";if(e.length>=27&&e[0]===79&&e[1]===103&&e[2]===103&&e[3]===83&&e[4]===0)return".ogg";if(e.length>=4&&e[0]===26&&e[1]===69&&e[2]===223&&e[3]===163)return".webm";if(e.length>=4&&e[0]===80&&e[1]===75&&(e[2]===3||e[2]===5||e[2]===7)&&(e[3]===4||e[3]===6||e[3]===8)){let r=new TextDecoder("utf-8",{fatal:!1}).decode(e.subarray(0,Math.min(e.length,65536)));return r.includes("word/")?".docx":r.includes("xl/")?".xlsx":r.includes("ppt/")?".pptx":".zip"}if(e.length>=4&&e[0]===82&&e[1]===97&&e[2]===114&&e[3]===33)return".rar";if(e.length>=6&&e[0]===55&&e[1]===122&&e[2]===188&&e[3]===175&&e[4]===39&&e[5]===28)return".7z";if(e.length>=2&&e[0]===31&&e[1]===139)return".gz";if(e.length>=14&&e[0]===66&&e[1]===77&&e[6]===0&&e[7]===0&&e[8]===0&&e[9]===0)return".bmp";if(e.length>=4&&(e[0]===73&&e[1]===73&&e[2]===42&&e[3]===0||e[0]===77&&e[1]===77&&e[2]===0&&e[3]===42))return".tif";let t=e.subarray(0,Math.min(e.length,4096)),i=t.length>0;for(let r=0;r<t.length;r++){let n=t[r];if(n===0||n<9||n>13&&n<32){i=!1;break}}if(i)try{return new TextDecoder("utf-8",{fatal:!0}).decode(t),".txt"}catch{}return".bin"}function Ee(s,e,t){let i=new Blob([s],{type:t}),r=URL.createObjectURL(i),n=document.createElement("a");n.href=r,n.download=e,document.body.appendChild(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(r),5e3)}function Ae(s,e){s.innerHTML=`
      <div class="grid g2">
        <div class="card">
          <div class="card-header"><h3>Envelope</h3><span class="sec-badge ${e.envelope?"verified":""}">${e.envelope?a.icon("check")+" Issued":a.icon("alert")+" Not issued"}</span></div>
          <div class="card-body">
            ${e.envelope?`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Algorithm</span><span class="kv-value mono">${c(e.envelope.algorithm)}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value mono">v${e.envelope.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Wrapped DEK</span><span class="kv-value mono">${c(String(e.envelope.wrapped_dek||"").slice(0,24))}\u2026</span></div>
                <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${e.crypto_version}</span></div>
              </div>
              <p class="field-hint mt-4">${a.icon("lock")} Your envelope lets you unwrap the case data key in your browser using your password or the reporter's case code. Enter it on the Conversation tab to decrypt messages.</p>`:`
              <p class="field-hint">No envelope has been issued to you for this case yet. An admin assigns one via the vault API.</p>`}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3>Handling</h3><span class="sec-badge verified">${a.icon("shield")} Sealed</span></div>
          <div class="card-body">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Storage</span><span class="kv-value">Ciphertext only</span></div>
              <div class="kv-row"><span class="kv-label">Reporter meta</span><span class="kv-value">${e.reporter_meta?c(JSON.stringify(e.reporter_meta)):"None"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(e.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(e.evidence||[]).length}</span></div>
            </div>
          </div>
        </div>
      </div>`}async function Le(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=await _("/api/v1/investigator/policy")}catch(i){if(i.status===401){A();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${T(a.icon("alert"),"Couldn't load policy",c(a.errText(i,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let t=e.crypto_active_version===1?"hpke-dhkem-x25519-hkdf-sha256-aes256gcm":"v"+e.crypto_active_version+" (see vault registry)";s.innerHTML=`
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
            <div class="card-header"><h3>Envelope policy</h3><span class="sec-badge verified">${a.icon("check")} Active</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Active crypto version</span><span class="kv-value mono">v${e.crypto_active_version}</span></div>
                <div class="kv-row"><span class="kv-label">Active suite</span><span class="kv-value mono">${c(t)}</span></div>
                <div class="kv-row"><span class="kv-label">Default retention</span><span class="kv-value">${e.retention.default_case_ttl_days} days</span></div>
                <div class="kv-row"><span class="kv-label">Max retention</span><span class="kv-value">${e.retention.max_case_ttl_days} days</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Sessions</h3><span class="sec-badge verified">${a.icon("check")} Server-validated</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Expiration</span><span class="kv-value">${e.session_expire_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Idle timeout</span><span class="kv-value">${e.session_idle_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">argon2id \xB7 t=${e.argon2.time_cost} m=${Math.round(e.argon2.memory_cost/1024)}KiB p=${e.argon2.parallelism}</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Upload limits</h3><span class="sec-badge verified">${a.icon("check")} Enforced</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Max file size</span><span class="kv-value">${B(e.limits.max_upload_size)}</span></div>
                <div class="kv-row"><span class="kv-label">Max files per case</span><span class="kv-value">${e.limits.max_files_per_case}</span></div>
                <div class="kv-row"><span class="kv-label">Case creation rate</span><span class="kv-value">${e.rate_limits.case_creation_per_min} / min</span></div>
                <div class="kv-row"><span class="kv-label">Auth attempts</span><span class="kv-value">${e.rate_limits.auth_per_min} / min per IP</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Passkey enrollment</h3><span class="badge badge-success">In Settings</span></div>
            <div class="card-body">
              <p class="field-hint">Add your passkey in Settings. Password sign-in stays as recovery.</p>
            </div>
          </div>
        </div>
      </div>`}let I={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function qe(s){s.innerHTML=`<div class="card card-pad">${a.skeleton(5)}</div>`;let e;try{e=((await _("/api/v1/investigator/audit?limit=200")).events||[]).filter(p=>p.event_id)}catch(n){if(n.status===401){A();return}s.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${T(a.icon("alert"),"Couldn't load the audit log",c(a.errText(n,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let t="all",i=[...new Set(e.map(n=>n.event_type))].sort(),r=()=>{let n=e.slice();t!=="all"&&(n=n.filter(p=>p.severity===t)),s.querySelectorAll(".filter-chip").forEach(p=>{p.setAttribute("aria-pressed",String(p.dataset.value===t))}),s.querySelector("#audit-count").textContent=`${n.length} events`,s.querySelector("#audit-tbody").innerHTML=n.map(p=>{let g=I[p.severity]||I.info,m=p.event_hash?String(p.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${c(p.event_id)}">
            <td data-label="Time" class="cell-secondary">${a.formatDateTime(p.created_at)}</td>
            <td data-label="Severity"><span class="badge ${g.cls}"><span class="dot"></span> ${g.label}</span></td>
            <td data-label="Event"><span class="mono">${c(p.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${c(p.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${c(p.investigator_id?p.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${c(m)}</span></td>
          </tr>`}).join("")||`<tr><td colspan="6"><section class="empty"><div class="empty-icon">${a.icon("clock")}</div><h3>No events match</h3><p>Try clearing a filter.</p></section></td></tr>`,s.querySelectorAll("[data-audit]").forEach(p=>p.addEventListener("click",()=>{let g=e.find(m=>String(m.event_id)===p.dataset.audit);g&&De(g)}))};s.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${a.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(I).map(([n,p])=>`<button class="filter-chip" data-value="${n}" aria-pressed="false">${p.label}</button>`).join("")}
            </div>
            <div class="row">
              <span class="badge badge-outline" id="audit-count"></span>
            </div>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Time</th><th>Severity</th><th>Event</th><th>Target</th><th>Actor</th><th>Hash</th></tr></thead>
              <tbody id="audit-tbody"></tbody>
            </table>
          </div>
          <div class="card-foot">
            <span class="row row-tight">${a.icon("lock")} Each event carries a SHA-256 content hash</span>
          </div>
        </div>
      </div>`,s.querySelectorAll(".filter-chip").forEach(n=>n.addEventListener("click",()=>{t=n.dataset.value,r()})),s.querySelector('[data-action="export"]').addEventListener("click",()=>{let n="timestamp,severity,event_type,case_id,investigator_id,event_hash",p=e.map(y=>[y.created_at,y.severity,y.event_type,y.case_id||"",y.investigator_id||"",y.event_hash||""].map(o=>'"'+String(o??"").replace(/"/g,'""')+'"').join(",")),g=new Blob([n+`
`+p.join(`
`)],{type:"text/csv"}),m=document.createElement("a"),v=URL.createObjectURL(g);m.href=v,m.download="veildrop-audit.csv",document.body.appendChild(m),m.click(),m.remove(),setTimeout(()=>URL.revokeObjectURL(v),5e3),a.toast("Audit export downloaded.","success")}),r()}function De(s){let e=I[s.severity]||I.info,{drawer:t,close:i}=a.openDrawer(`
      <div class="drawer-head">
        <div>
          <span class="badge ${e.cls}"><span class="dot"></span> ${e.label}</span>
          <span class="badge badge-outline mono">${c(String(s.event_type))}</span>
        </div>
        <button class="btn-icon" data-drawer-close aria-label="Close">${a.icon("x")}</button>
      </div>
      <div class="drawer-body">
        <h3>${c(s.event_type)}</h3>
        <p class="page-sub mb-6">Tamper-evident security event recorded by the vault.</p>
        <div class="kv">
          <div class="kv-row"><span class="kv-label">Event ID</span><span class="kv-value mono">${c(s.event_id)}</span></div>
          <div class="kv-row"><span class="kv-label">Severity</span><span class="kv-value">${c(s.severity)}</span></div>
          <div class="kv-row"><span class="kv-label">Case</span><span class="kv-value mono">${c(s.case_id||"\u2014")}</span></div>
          <div class="kv-row"><span class="kv-label">Investigator</span><span class="kv-value mono">${c(s.investigator_id||"system")}</span></div>
          <div class="kv-row"><span class="kv-label">Timestamp</span><span class="kv-value">${a.formatDateTime(s.created_at)}</span></div>
          <div class="kv-row"><span class="kv-label">Content hash</span><span class="kv-value mono">${c(s.event_hash||"\u2014")}</span></div>
          ${s.details?`<div class="kv-row"><span class="kv-label">Details</span><span class="kv-value mono">${c(JSON.stringify(s.details))}</span></div>`:""}
        </div>
      </div>
      <div class="drawer-foot">
        <button class="btn btn-ghost" data-drawer-close>Close</button>
      </div>`);t.querySelectorAll("[data-drawer-close]").forEach(r=>r.addEventListener("click",()=>i()))}function Oe(s){let e=`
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
          <span class="field-hint">Your own ID is <span class="mono">${c($&&$.investigator_id||"unknown")}</span>.</span>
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
    `,{overlay:t,close:i}=a.openDialog(e);t.querySelectorAll("[data-dlg-close]").forEach(n=>n.addEventListener("click",()=>i()));let r=t.querySelector("#btn-confirm-assign");r.addEventListener("click",async()=>{let n=t.querySelector("#assign-id").value.trim(),p=t.querySelector("#assign-perm").value;if(!n){a.toast("Enter an investigator ID.","error");return}a.setLoading(r,!0);try{await _("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:s.case_id,investigator_id:n,permission:p})}),i(),a.toast("Investigator assigned to this case.","success")}catch(g){a.setLoading(r,!1),g.status===403?a.toast("Your role can't assign cases. A security admin is required.","error"):a.toast(a.errText(g,"Assignment failed."),"error")}})}function Ie(s){s.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Settings</h1><p class="page-sub">Your session and profile.</p></div></div>
        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h3>Profile</h3></div>
            <div class="card-body stack-sm">
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${c($.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${c(($.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${c($.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${$.expires_at?c(a.formatDateTime($.expires_at)):"\u2014"}" disabled /></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Security</h3></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Passkey</strong><div class="field-hint">${a.icon("shield")} Sign in with your device</div></div>
                <span class="badge badge-success">Available</span>
              </div>
              <p class="field-hint">Add a passkey on this device. Your password stays as recovery.</p>
              <div><button class="btn btn-primary" type="button" id="passkey-enroll">Add passkey</button></div>
              <p class="field-hint" id="passkey-status" role="status" aria-live="polite"></p>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Recipient keys</h3></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Post-quantum identity</strong><div class="field-hint">${a.icon("shield")} ML-KEM-768 + ML-DSA-65</div></div>
                <span class="badge badge-info" id="recipient-key-badge">Not checked</span>
              </div>
              <p class="field-hint">Generate hybrid keys on this device. Private seeds stay wrapped in your browser; the vault stores public keys signed by the org root.</p>
              <div class="field">
                <label for="s-recipient-password">Your password (wraps private seeds)</label>
                <input class="input" id="s-recipient-password" type="password" autocomplete="current-password" />
              </div>
              <div><button class="btn btn-primary" type="button" id="recipient-key-register">Register PQ keys</button></div>
              <p class="field-hint" id="recipient-key-status" role="status" aria-live="polite"></p>
            </div>
          </div>
        </div>
      </div>`;let e=s.querySelector("#passkey-enroll");e&&e.addEventListener("click",()=>le(e));let t=s.querySelector("#recipient-key-register"),i=s.querySelector("#recipient-key-badge");t&&t.addEventListener("click",()=>{let r=s.querySelector("#s-recipient-password");U=r?r.value:"",ce(t)}),_("/api/v1/investigator/keys/recipient").then(r=>{i&&(r&&r.key?(i.textContent="Registered",i.className="badge badge-success"):i.textContent="Not registered")}).catch(()=>{i&&(i.textContent="Not registered")})}return{renderLogin:ge,renderShell:ye,renderPage:X}})();
