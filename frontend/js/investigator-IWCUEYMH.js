import{a as Ge,b as Rt,c as qt}from"./chunk-CRV3KNTO.js";var It=Ge(Rt());var Ot=Ge(qt());window.VeilInvestigator=(()=>{let s=window.VeilUI,E=window.VeilCrypto,{html:O,raw:Z}=window.VeilHTML,Je="",Ce="veildrop-investigator",I=null;function We(e){let t={expires_at:e.expires_at,investigator_id:e.investigator_id,role:e.role,username:e.username,is_demo:!!e.is_demo};try{sessionStorage.setItem(Ce,JSON.stringify(t))}catch{}}function De(){try{return JSON.parse(sessionStorage.getItem(Ce)||"null")}catch{return null}}async function A(e,t={}){let n=Object.assign({},t.headers||{}),a=await fetch(Je+e,Object.assign({},t,{headers:n,credentials:"same-origin"})),r=null;try{r=await a.json()}catch{}if(!a.ok){let o=new Error(r&&r.detail||"HTTP "+a.status);throw o.status=a.status,o.detail=r&&r.detail,o}return r}function J(){I=null;try{sessionStorage.removeItem(Ce)}catch{}window.location.hash="#/investigator/login"}function me(e){let t=String(e||"").replace(/-/g,"+").replace(/_/g,"/"),n=t+"=".repeat((4-t.length%4)%4),a=atob(n),r=new Uint8Array(a.length);for(let o=0;o<a.length;o++)r[o]=a.charCodeAt(o);return r}function le(e){let t=new Uint8Array(e),n="";return t.forEach(a=>{n+=String.fromCharCode(a)}),btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function we(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function Oe(e,t){let n=Object.assign({},e,{challenge:me(e.challenge)});return t?(e.user&&(n.user=Object.assign({},e.user,{id:me(e.user.id)})),n.excludeCredentials=(e.excludeCredentials||[]).map(a=>Object.assign({},a,{id:me(a.id)}))):n.allowCredentials=(e.allowCredentials||[]).map(a=>Object.assign({},a,{id:me(a.id)})),n}function Pe(e){if(e&&typeof e.toJSON=="function")try{return e.toJSON()}catch{}let t=null;try{t=e.getTransports?e.getTransports():null}catch{}let n={clientDataJSON:le(e.response.clientDataJSON)};return e.response.attestationObject&&(n.attestationObject=le(e.response.attestationObject)),e.response.authenticatorData&&(n.authenticatorData=le(e.response.authenticatorData)),e.response.signature&&(n.signature=le(e.response.signature)),n.userHandle=e.response.userHandle?le(e.response.userHandle):null,{id:e.id||le(e.rawId),rawId:le(e.rawId),type:e.type,transports:t,response:n}}function Ee(e){I={expires_at:e.expires_at,investigator_id:e.investigator_id,role:e.role,username:e.username,is_demo:!!e.is_demo},We(I),window.location.hash="#/investigator/overview"}async function ze(e){if(!we()){s.toast("This browser does not support passkeys. Use password sign-in.","error");return}s.setLoading(e,!0);try{let t=await A("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),n=await navigator.credentials.get({publicKey:Oe(t,!1)});if(!n)throw new Error("Passkey sign-in was cancelled.");let a=await A("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:Pe(n)})});Ee(a)}catch(t){s.setLoading(e,!1),s.toast(s.errText(t,"Passkey sign-in failed. Use password sign-in."),"error")}}async function Qe(e){let t=document.querySelector("#passkey-status"),n=a=>{t&&(t.textContent=a)};if(I&&I.is_demo){n("Locked on the shared demo account.");return}if(!we()){n("This browser does not support passkeys.");return}s.setLoading(e,!0);try{let a=await A("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),r=await navigator.credentials.create({publicKey:Oe(a,!0)});if(!r)throw new Error("Passkey setup was cancelled.");await A("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:Pe(r)})}),n("Passkey added. You can sign in with it next time. Your password still works as recovery."),s.toast("Passkey added.","success"),typeof Ae=="function"&&await Ae()}catch(a){n("Passkey setup failed. You can try again."),s.toast(s.errText(a,"Passkey setup failed."),"error")}finally{s.setLoading(e,!1)}}function Xe(e,t){let{overlay:n,close:a}=s.openDialog(`
      <div class="dialog-header"><h2>Replace your PQ keys?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${s.icon("x")}</button></div>
      <div class="dialog-body stack-sm">
        <p>Your current recipient key is retired. Cases already sealed to it can only be opened with the recovery seed you saved when you registered it.</p>
        <p>A new key pair is generated on this device and signed by the org root.</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-ghost" data-dlg-close>Cancel</button>
        <button class="btn btn-danger" id="rk-replace-confirm">${s.icon("alert")} Replace PQ keys</button>
      </div>`);n.querySelectorAll("[data-dlg-close]").forEach(r=>r.addEventListener("click",()=>a())),n.querySelector("#rk-replace-confirm").addEventListener("click",()=>{a(),He(e,!0,t)})}async function He(e,t,n){let a=document.querySelector("#recipient-key-status"),r=u=>{a&&(a.textContent=u)};if(I&&I.is_demo){r("Locked on the shared demo account.");return}let o=window.VeilPQ,f=window.VeilCrypto;if(!o||!f){r("Post-quantum module unavailable.");return}if(!Le){r("Enter your password to wrap your private keys.");return}s.setLoading(e,!0);try{let u=await fetch("/api/v1/config"),k=u.ok?await u.json():{},$=o.generateRecipientKeyMaterial(o.RECIPIENT_ALGORITHM_V2),w=await o.deriveSecretWrapKey(Le,k.case_code_salt||"",I.investigator_id),h=await f.aesGcmEncrypt(w,o.packPrivateSeeds($),f.toBytes("veildrop-recipient-seeds|v1")),b=f.bytesToHex(ke(ke(h.nonce,h.ciphertext),h.tag)),g=await A("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:f.bytesToHex($.kemPublicKey),mldsa_public_key:f.bytesToHex($.dsaPublicKey),x25519_public_key:f.bytesToHex($.xPublicKey),wrapped_private_key:b,algorithm:$.algorithm,replace_existing:!!t})});r("Registered. The org root signed your public keys ("+(g.algorithm||"")+")."),s.toast(t?"Recipient PQ keys replaced.":"Recipient PQ keys registered.","success"),typeof n=="function"&&n()}catch(u){if(u.status===401){J();return}if(u.status===409){r(s.errText(u,"A recipient key is already registered.")),s.toast(s.errText(u,"A recipient key is already registered."),"warning"),typeof n=="function"&&n();return}r("Registration failed. "+s.errText(u,"Try again.")),s.toast(s.errText(u,"Recipient key registration failed."),"error")}finally{s.setLoading(e,!1)}}function ke(e,t){let n=new Uint8Array(e.length+t.length);return n.set(e,0),n.set(t,e.length),n}function de(e){let t=new Error(e);return t.security=!0,t}let Le="",Ae=null;function pe(e){return e>=1024*1024?(e/(1024*1024)).toFixed(1)+" MB":e>=1024?Math.round(e/1024)+" KB":(e||0)+" B"}function Ne(e){return!e||e==="application/octet-stream"?"File":e.includes("pdf")?"PDF":e.includes("spreadsheet")||e.includes("excel")||e.includes("csv")?"Spreadsheet":e.includes("image")?"Image":e.includes("zip")||e.includes("archive")?"Archive":e.includes("json")||e.includes("text")?"Text":e.split("/").pop().toUpperCase()}function Ze(e){return!e||!e.status?"The vault could not be reached. Check your connection and try again.":e.status===401||e.status===403?"That handle and password don't match.":e.status===429?"Too many attempts. Wait a moment and try again.":e.status===400||e.status===422?"Check your handle and password and try again.":e.status>=500?"The vault had a problem. Try again in a moment.":"Sign-in failed. Try again."}let et={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function ve(e){return et[e]||e||"Unknown"}function xe(e){return e==="open"||e==="under_review"?"badge-success":e==="closed"||e==="expired"?"badge-outline":"badge-info"}let tt={investigator:"Investigator",senior_investigator:"Senior investigator",security_admin:"Security admin"};function _e(e){return tt[e]||e||"Investigator"}let st={read:"Read",write:"Read + Respond",admin:"Case Admin"};function ue(e){return st[e]||e||"Read"}function ge(e){return e.reporter_meta&&e.reporter_meta.category||"Uncategorized"}let at=["security_admin"];function Me(){return!!I&&at.includes(I.role)}function nt(e){return e.envelope_known?e.envelope?"Sealed":e.envelope_any?"Not sealed to you":"None issued":'<span title="Not reported by the case listing">-</span>'}function it(e){let t=Number(e&&e.memory_cost)||0,n=t>=1024?Math.round(t/1024)+" MiB":t+" KiB";return"argon2id \xB7 t="+(e?e.time_cost:"?")+" m="+n+" p="+(e?e.parallelism:"?")}let rt={1:"hpke-dhkem-x25519-hkdf-sha256-aes256gcm",2:"hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm"};function ot(e){let t=(e&&e.transports?e.transports:[]).filter(Boolean).join(", ");return"Device passkey"+(t?" ("+t+")":"")}function p(e){return s.esc(e)}function te(e,t,n){let a=/Couldn't/i.test(t)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${e}</div><h2>${t}</h2><p>${n}</p>${a}</section>`}let Ue=!1;function lt(){Ue||(Ue=!0,document.addEventListener("click",e=>{e.target.closest("[data-retry]")&&window.location.reload()}))}function ct(e){I=De();let t=window.VeilConfig||{},n=t.demoViewer&&t.demoViewer.username&&t.demoViewer.password?t.demoViewer:null;e.innerHTML=`
      <div class="site inv-login">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <nav class="nav-actions" aria-label="Primary">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${s.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
              <a class="btn btn-ghost" href="#/">Back to home</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">
          <div class="container narrow">
            <div class="auth-card card card-pad">
              <span class="login-icon">${s.icon("shield")}</span>
              <h1>Investigator sign-in</h1>
              <p class="auth-sub">Use your recovery password, or a passkey on this device. Sessions expire automatically per policy.</p>
              <div class="alert alert-info alert-spaced">
                <span class="icon">${s.icon("info")}</span>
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
                    <button class="btn-icon" type="button" data-secret-toggle="i-password" aria-label="Show password">${s.icon("eye")}</button>
                  </div>
                  <p class="field-error" id="i-password-error"></p>
                </div>
                <div class="alert alert-danger alert-spaced hidden" id="login-error" role="alert">
                  <span class="icon">${s.icon("alert")}</span>
                  <div class="alert-body">
                    <span class="alert-title">Could not sign in</span>
                    <span id="login-error-text"></span>
                  </div>
                </div>
                <button class="btn btn-primary btn-block btn-lg" type="submit">Sign in</button>
              </form>
              <button class="btn btn-ghost btn-block" type="button" id="passkey-login">Sign in with passkey</button>
              <p class="field-hint" id="passkey-hint">No passkey yet? Add one in Settings after password sign-in.</p>
            </div>${n?`
              <section class="card card-pad mt-4" id="viewer-demo-box" aria-labelledby="viewer-demo-title">
                <h2 id="viewer-demo-title">Viewer demo</h2>
                <p class="field-hint">Shared read-only demo account. You can open and decrypt assigned cases; sending messages and burn-on-read are disabled.</p>
                <div class="field">
                  <span class="field-hint">Handle</span>
                  <div class="mono">${p(n.username)}</div>
                </div>
                <div class="field">
                  <span class="field-hint">Password</span>
                  <div class="mono">${p(n.password)}</div>
                </div>
              </section>`:""}
          </div>
        </main>
      </div>`,s.secretToggles(e);let a=e.querySelector("#login-form"),r=a.querySelector("#i-username"),o=a.querySelector("#i-password"),f=a.querySelector('button[type="submit"]'),u=e.querySelector("#login-error"),k=e.querySelector("#login-error-text"),$=m=>{m.closest(".field").classList.remove("invalid"),m.setAttribute("aria-invalid","false");let i=m.closest(".field").querySelector(".field-error");i&&(i.textContent="")},w=(m,i)=>{m.closest(".field").classList.add("invalid"),m.setAttribute("aria-invalid","true");let c=m.closest(".field").querySelector(".field-error");c&&(c.textContent=i)},h=()=>{u&&u.classList.add("hidden"),k&&(k.textContent="")},b=m=>{u&&k&&(k.textContent=m,u.classList.remove("hidden")),s.toast(m,"error")};[r,o].forEach(m=>m.addEventListener("input",()=>{$(m),h()})),a.addEventListener("submit",async m=>{m.preventDefault();let i=r.value.trim().toLowerCase(),c=o.value.trim();$(r),$(o),h();let _=!0,T=null;if(i||(w(r,"Enter your handle."),T=r,_=!1),c||(w(o,"Enter your recovery password."),T=T||o,_=!1),!_){T&&T.focus();return}s.setLoading(f,!0),f.textContent="Signing in\u2026";try{let F=await A("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:i,password:c})});Ee(F)}catch(F){s.setLoading(f,!1),f.textContent="Sign in",b(Ze(F))}});let g=e.querySelector("#passkey-login");if(g&&g.addEventListener("click",()=>ze(g)),!we()&&g){g.disabled=!0;let m=e.querySelector("#passkey-hint");m&&(m.textContent="This browser has no passkey support. Use password sign-in.")}}let ne=12;async function Re(e,t,n){let a=window.VeilCrypto,r=await a.aesGcmEncrypt(e,t,a.toBytes(n));return a.bytesToHex(ke(ke(r.nonce,r.ciphertext),r.tag))}async function dt(e,t,n){let a=window.VeilCrypto,r=a.hexToBytes(e);if(r.length<28)throw new Error("wrapped blob is too short");return a.aesGcmDecrypt(t,r.slice(12,r.length-16),r.slice(0,12),r.slice(r.length-16),a.toBytes(n))}function pt(e,t){let n=new Blob([t+`
`],{type:"text/plain"}),a=URL.createObjectURL(n),r=document.createElement("a");r.href=a,r.download=e,document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(a),1e3)}async function vt(e,t){let n=t&&t.query||{},a=String(n.invite||"");if(a)try{window.history.replaceState(null,"",window.location.pathname+window.location.search+"#/register")}catch{}let r=await A("/api/v1/config").catch(()=>({})),o=String(r&&r.registration_mode||"invite");if(o==="closed"){e.innerHTML=Z(`
        <div class="site inv-login">
          <main class="site-main" id="main" tabindex="-1">
            <div class="container narrow">
              <div class="auth-card card card-pad">
                <span class="login-icon">${s.icon("lock")}</span>
                <h1>Registration is closed</h1>
                <p class="auth-sub">This deployment does not accept new accounts. Ask the security admin for access.</p>
                <a class="btn btn-primary btn-block" href="#/investigator/login">Go to sign-in</a>
              </div>
            </div>
          </main>
        </div>`);return}e.innerHTML=Z(`
      <div class="site inv-login">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <nav class="nav-actions" aria-label="Primary">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${s.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
              <a class="btn btn-ghost" href="#/investigator/login">Sign in</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">
          <div class="container narrow">
            <div class="auth-card card card-pad">
              <span class="login-icon">${s.icon("shield")}</span>
              <h1>Create an account</h1>
              <p class="auth-sub">${o==="invite"?"Registration needs a single-use invite from the security admin.":"This deployment allows open registration. New accounts are plain investigators."}</p>
              <form id="register-form" novalidate>
                ${o==="invite"?`
                <div class="field">
                  <label for="reg-invite">Invite token</label>
                  <input class="input mono" id="reg-invite" type="text" autocomplete="off" spellcheck="false" value="${p(a)}" aria-describedby="reg-invite-hint" />
                  <p class="field-hint" id="reg-invite-hint">From your invite link. It is used once and does not reveal who issued it.</p>
                </div>`:""}
                <div class="field">
                  <label for="reg-username">Handle</label>
                  <input class="input mono" id="reg-username" type="text" autocomplete="username" placeholder="a.meridian" aria-describedby="reg-username-hint" />
                  <p class="field-hint" id="reg-username-hint">3 to 64 characters: letters, digits, dot, dash or underscore.</p>
                </div>
                <div class="field">
                  <label for="reg-password">Sign-in password</label>
                  <div class="secret-input">
                    <input class="input" id="reg-password" type="password" autocomplete="new-password" aria-describedby="reg-password-hint" />
                    <button class="btn-icon" type="button" data-secret-toggle="reg-password" aria-label="Show password">${s.icon("eye")}</button>
                  </div>
                  <input class="input" id="reg-password2" type="password" autocomplete="new-password" placeholder="Repeat password" aria-label="Repeat sign-in password" />
                  <p class="field-hint" id="reg-password-hint">At least ${ne} characters. Used only to sign in.</p>
                </div>
                <div class="field">
                  <label for="reg-passphrase">Vault passphrase</label>
                  <div class="secret-input">
                    <input class="input" id="reg-passphrase" type="password" autocomplete="new-password" aria-describedby="reg-passphrase-hint" />
                    <button class="btn-icon" type="button" data-secret-toggle="reg-passphrase" aria-label="Show vault passphrase">${s.icon("eye")}</button>
                  </div>
                  <input class="input" id="reg-passphrase2" type="password" autocomplete="new-password" placeholder="Repeat vault passphrase" aria-label="Repeat vault passphrase" />
                  <p class="field-hint" id="reg-passphrase-hint">Separate from your password. It unlocks your private keys on this device and never leaves the browser. At least ${ne} characters.</p>
                </div>
                <div class="field">
                  <label for="reg-recovery-value">Offline recovery key</label>
                  <div class="row-tight">
                    <button class="btn btn-secondary" type="button" id="reg-recovery-generate">${s.icon("key")} Generate recovery key</button>
                    <button class="btn btn-ghost" type="button" id="reg-recovery-copy" disabled>Copy</button>
                    <button class="btn btn-ghost" type="button" id="reg-recovery-download" disabled>Download .txt</button>
                  </div>
                  <pre class="mono recovery-value" id="reg-recovery-value" tabindex="0" aria-live="polite">Not generated yet</pre>
                  <p class="field-hint">Keep this key offline. It is the only way to open your vault if you forget the passphrase. It is never sent to the server.</p>
                </div>
                <label class="check-row">
                  <input type="checkbox" id="reg-recovery-confirm" />
                  <span>I have saved my offline recovery key</span>
                </label>
                <div class="alert alert-danger alert-spaced hidden" id="reg-error" role="alert">
                  <span class="icon">${s.icon("alert")}</span>
                  <div class="alert-body">
                    <span class="alert-title">Could not create the account</span>
                    <span id="reg-error-text"></span>
                  </div>
                </div>
                <button class="btn btn-primary btn-block btn-lg" type="submit" id="reg-submit" disabled>Create account</button>
              </form>
              <p class="field-hint" id="reg-status" role="status" aria-live="polite"></p>
            </div>
          </div>
        </main>
      </div>`),s.secretToggles(e);let f=e.querySelector("#register-form"),u=e.querySelector("#reg-invite"),k=e.querySelector("#reg-username"),$=e.querySelector("#reg-password"),w=e.querySelector("#reg-password2"),h=e.querySelector("#reg-passphrase"),b=e.querySelector("#reg-passphrase2"),g=e.querySelector("#reg-recovery-value"),m=e.querySelector("#reg-recovery-copy"),i=e.querySelector("#reg-recovery-download"),c=e.querySelector("#reg-recovery-confirm"),_=e.querySelector("#reg-submit"),T=e.querySelector("#reg-error"),F=e.querySelector("#reg-error-text"),W=e.querySelector("#reg-status"),B="",q=v=>{T&&F&&(F.textContent=v,T.classList.remove("hidden")),s.toast(v,"error")},d=()=>{T&&T.classList.add("hidden")},L=()=>{_&&(_.disabled=!(B&&c&&c.checked))};e.querySelector("#reg-recovery-generate").addEventListener("click",()=>{let v=window.VeilPQ;if(!v){q("The post-quantum module did not load. Reload the page.");return}B=v.generateOfflineRecoveryKey().formatted,g&&(g.textContent=B),m&&(m.disabled=!1),i&&(i.disabled=!1),c&&(c.checked=!1),L(),W&&(W.textContent="Recovery key generated. Save it before you continue.")}),m&&m.addEventListener("click",async()=>{if(B)try{await navigator.clipboard.writeText(B),s.toast("Recovery key copied.","success")}catch{s.toast("Copy failed. Select the key and copy it by hand.","warning")}}),i&&i.addEventListener("click",()=>{B&&pt("veildrop-recovery-key.txt",`VeilDrop offline recovery key

`+B+`

Keep this file offline. It opens your vault if you forget the vault passphrase.
`)}),c&&c.addEventListener("change",L),[k,$,w,h,b,u].forEach(v=>{v&&v.addEventListener("input",d)}),f&&f.addEventListener("submit",v=>v.preventDefault()),_&&_.addEventListener("click",async()=>{d();let v=window.VeilPQ,H=window.VeilCrypto;if(!v||!H){q("The post-quantum module did not load. Reload the page.");return}let D=(k.value||"").trim(),G=$.value||"",z=h.value||"",S=u?(u.value||"").trim():"";if(!D){q("Enter a handle."),k.focus();return}if(G.length<ne){q("The sign-in password must be at least "+ne+" characters."),$.focus();return}if(G!==w.value){q("The two passwords do not match."),w.focus();return}if(z.length<ne){q("The vault passphrase must be at least "+ne+" characters."),h.focus();return}if(z!==b.value){q("The two vault passphrases do not match."),b.focus();return}if(o==="invite"&&!S){q("Enter the invite token from your invite link.");return}if(!B){q("Generate and save an offline recovery key first.");return}if(!c.checked){q("Confirm that you saved the offline recovery key.");return}s.setLoading(_,!0),_.textContent="Creating account\u2026";let U=null,P=null;try{U=v.generateRecipientKeyMaterial(v.RECIPIENT_ALGORITHM_V2),v.selfTestRecipientKey(U),P=v.packPrivateSeeds(U);let N=v.randomVaultSaltHex(),j=await v.deriveVaultWrapKey(z,N),ie=await Re(j,P,v.VAULT_AAD),ce=v.parseOfflineRecoveryKey(B),re=v.deriveRecoveryWrapKey(ce),he=await Re(re,P,v.RECOVERY_AAD);v.wipe(ce);let $e=await A("/api/v1/investigator/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:D,password:G,invite_token:S,mlkem_public_key:H.bytesToHex(U.kemPublicKey),mldsa_public_key:H.bytesToHex(U.dsaPublicKey),x25519_public_key:H.bytesToHex(U.xPublicKey),wrapped_private_key:ie,vault_wrap_meta:{version:1,kdf:v.VAULT_KDF,salt:N,aad:v.VAULT_AAD},recovery_wrapped_key:he,recovery_wrap_meta:{version:1,kdf:v.RECOVERY_KDF,aad:v.RECOVERY_AAD},algorithm:U.algorithm})});B="",Ee($e)}catch(N){s.setLoading(_,!1),_.textContent="Create account",N&&N.status===409?q("That handle is already taken. Pick another one."):N&&N.status===403?q("Registration is closed on this deployment."):N&&(N.status===400||N.status===422)?q(s.errText(N,"Check the form and try again.")):q(s.errText(N,"The account could not be created. Try again."))}finally{P&&v.wipe(P),U&&(v.wipe(U.xwingSeed),v.wipe(U.dsaSeed))}}),L()}let ut={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function gt(e,t,n){if(I=De(),!I){window.location.hash="#/investigator/login";return}let a=(I.username||"").split(/[.\-_\s]+/).filter(Boolean).map(i=>i[0]).join("").toUpperCase().slice(0,2)||"IN";e.innerHTML=`
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(ut).map(([i,c])=>`
              <a class="nav-item ${i===t?"active":""}" href="#/investigator/${i}"${i===t?' aria-current="page"':""}>
                ${s.icon(c.icon)} <span>${c.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${p(a)}</span>
            <div>
              <div class="t-sm t-semibold">${p(I.username||"Investigator")}</div>
              <div class="t-xs muted">${p((I.role||"investigator").replace(/_/g," ")+(I.is_demo?" \xB7 demo, read-only":""))}</div>
            </div>
            <button class="btn-icon" data-logout aria-label="Sign out" title="Sign out">${s.icon("logout")}</button>
          </div>
        </aside>

        <div class="main">
          <header class="topbar">
            <button class="btn-icon mobile-menu" data-menu-toggle aria-label="Open navigation menu" aria-controls="investigator-sidebar" aria-expanded="false">${s.icon("menu")}</button>
            <button class="btn-icon search-toggle" type="button" data-search-toggle aria-label="Search cases" aria-controls="investigator-search-panel" aria-expanded="false">${s.icon("search")}</button>
            <div class="search-input topbar-search" id="investigator-search-panel">
              ${s.icon("search")}
              <input class="input" type="search" name="case-search" placeholder="Filter cases by ID, title, or category." aria-label="Filter cases" aria-controls="page-host" data-search autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-form-type="other" />
            </div>
            <span class="search-count" data-search-count id="investigator-search-count" role="status" aria-live="polite"></span>
            <div class="flex-1"></div>
            <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${s.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
          </header>
          <main class="app-main" id="main" tabindex="-1"><div id="page-host"></div></main>
        </div>
      </div>`,e.querySelector("[data-logout]").addEventListener("click",()=>{A("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),J()});let r=e.querySelector(".sidebar"),o=e.querySelector(".sidebar-backdrop"),f=e.querySelector("[data-menu-toggle]"),u=({restoreFocus:i=!1}={})=>{r.classList.remove("open"),o.classList.remove("open"),f.setAttribute("aria-expanded","false"),i&&f.focus()};f.addEventListener("click",()=>{let i=!r.classList.contains("open");if(r.classList.toggle("open",i),o.classList.toggle("open",i),f.setAttribute("aria-expanded",String(i)),i){let c=r.querySelector(".nav-item");c&&c.focus()}}),e.querySelectorAll("[data-sidebar-close], .nav-item").forEach(i=>i.addEventListener("click",()=>u())),r.addEventListener("keydown",i=>{i.key==="Escape"&&r.classList.contains("open")&&(i.preventDefault(),u({restoreFocus:!0}))}),lt();let k=e.querySelector("[data-search]"),$=e.querySelector("[data-search-count]"),w=e.querySelector("[data-search-toggle]"),h=e.querySelector(".topbar"),b=e.querySelector("#page-host"),g=()=>{let i=k.value.trim(),c=i.toLowerCase(),_=Array.from(b.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),T=(d,L)=>d.dataset.caseId||d.dataset.href||d.getAttribute("href")||"row-"+L,F=new Set(_.map((d,L)=>T(d,L))).size,W=new Set;_.forEach((d,L)=>{let v=!c||d.textContent.toLowerCase().includes(c);d.hidden=!v,v&&W.add(T(d,L))});let B=W.size,q=b.querySelector(".search-empty");c&&_.length&&B===0?q||(q=document.createElement("div"),q.className="empty search-empty",q.innerHTML=O`<div class="empty-icon">${Z(s.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${i}”. Clear the filter to see all cases.</p>`,b.appendChild(q)):q&&q.remove(),c&&_.length?($.textContent=B+" of "+F+" cases",$.classList.add("show")):($.textContent="",$.classList.remove("show"))},m=({restoreFocus:i=!1}={})=>{h.classList.remove("search-open"),w.setAttribute("aria-expanded","false"),k.value="",g(),i&&w.focus()};k.addEventListener("input",g),k.addEventListener("keydown",i=>{i.key==="Escape"&&h.classList.contains("search-open")&&(i.preventDefault(),m({restoreFocus:!0}))}),w&&w.addEventListener("click",()=>{let i=!h.classList.contains("search-open");h.classList.toggle("search-open",i),w.setAttribute("aria-expanded",String(i)),i?k.focus():m()}),new MutationObserver(g).observe(b,{childList:!0,subtree:!0}),A("/api/v1/investigator/session").catch(i=>{i.status===401&&(J(),s.toast("Your session expired. Sign in again.","warning"))}),Be(e,t,n)}function Be(e,t,n){let a=e.querySelector("#page-host");t==="overview"?yt(a):t==="cases"?ht(a):t==="critical"?mt(a):t==="case"?je(a,n):t==="security"?Ct(a):t==="audit"?Et(a):t==="settings"&&Lt(a)}function qe(e){e.querySelectorAll("[data-href]").forEach(t=>t.addEventListener("click",n=>{let a=n.target.closest("[data-href]");a&&(n.target.closest("button")||n.target.closest("a")||n.target.closest("input")||a.dataset.href.startsWith("http")||(window.location.hash=a.dataset.href))}))}async function yt(e){e.innerHTML=`<div class="card card-pad">${s.skeleton(5)}</div>`;let t;try{t=((await A("/api/v1/investigator/cases")).cases||[]).filter(m=>m.case_id)}catch(g){if(g.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${te(s.icon("alert"),"Couldn't load cases",p(s.errText(g,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=t.filter(g=>g.status!=="closed"&&g.status!=="expired"),a=n.filter(g=>g.status==="waiting"),r=Date.now(),o=n.filter(g=>g.expires_at&&new Date(g.expires_at).getTime()-r<=7*864e5),f=t.filter(g=>g.status==="closed"||g.status==="expired"),u=t.filter(g=>g.status!=="expired").slice().sort((g,m)=>new Date(m.created_at)-new Date(g.created_at)).slice(0,4),k=n.filter(g=>g.expires_at).sort((g,m)=>new Date(g.expires_at)-new Date(m.expires_at)).slice(0,4),$=new Date().getHours(),w=$<12?"Good morning":$<18?"Good afternoon":"Good evening",h=I.username||"Investigator",b=g=>`
      <a class="case-row" href="#/investigator/case/${encodeURIComponent(g.case_id)}" data-case-id="${p(g.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${xe(g.status)}"><span class="dot"></span> ${p(ve(g.status))}</span>
            <span class="badge badge-outline mono">${p(g.case_id)}</span>
          </div>
          <div class="case-title">${p(ge(g))}</div>
          <div class="case-meta-line">${g.expires_at?"Expires "+s.timeAgo(g.expires_at):"No expiry"} \xB7 ${p(ue(g.permission))} access</div>
        </div>
      </a>`;e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${w}, ${p(h)}</h1>
            <p class="page-sub">${s.formatDate(new Date)} \xB7 ${n.length} active case${n.length===1?"":"s"} assigned to you</p>
          </div>
          <div class="row">
            <button class="btn btn-secondary" data-go="/investigator/cases">${s.icon("file")} All cases</button>
          </div>
        </div>

        <div class="grid g4 metric-grid">
          <div class="card metric"><span class="metric-label">Active cases</span><span class="metric-value">${n.length}</span><span class="metric-delta">Assigned to you</span></div>
          <div class="card metric"><span class="metric-label">Awaiting action</span><span class="metric-value">${a.length}</span><span class="metric-delta">Status: waiting</span></div>
          <div class="card metric"><span class="metric-label">Expiring \u2264 7 days</span><span class="metric-value">${o.length}</span><span class="metric-delta">Review before retention</span></div>
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${f.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Recently created</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${u.length?u.map(b).join(""):te(s.icon("file"),"No cases yet","Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Expiring soonest</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${k.length?k.map(b).join(""):te(s.icon("clock"),"Nothing expiring","Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`,qe(e)}let bt=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],ye=6;async function ht(e){e.innerHTML=`<div class="card card-pad">${s.skeleton(5)}</div>`;let t,n=Me();try{if(n)try{t=((await A("/api/v1/admin/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,envelope_known:c.envelope_known===!0}))}catch(i){if(i.status!==403)throw i;n=!1}n||(t=((await A("/api/v1/investigator/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(i){if(i.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${te(s.icon("alert"),"Couldn't load cases",p(s.errText(i,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let a="active",r="all",o="created",f="desc",u=1,k=[...new Set(t.map(i=>ge(i)))].sort(),$=i=>!(Number(i.assignment_count)>0||i.is_assigned),w=()=>{let i=t.slice();a==="active"&&(i=i.filter(d=>d.status!=="closed"&&d.status!=="expired")),a==="resolved"&&(i=i.filter(d=>d.status==="closed"||d.status==="expired")),a==="unassigned"&&(i=i.filter($)),r!=="all"&&(i=i.filter(d=>ge(d)===r)),i.sort((d,L)=>{let v=o==="created"?"created_at":"expires_at",H=d[v]?new Date(d[v]).getTime():null,D=L[v]?new Date(L[v]).getTime():null;return H===null&&D===null?0:H===null?1:D===null?-1:f==="asc"?H-D:D-H});let c=Math.max(1,Math.ceil(i.length/ye));u=Math.min(u,c);let _=i.slice((u-1)*ye,u*ye),T=e.querySelector("#cases-tbody"),F=f==="asc"?"\u25B2":"\u25BC";e.querySelectorAll(".th-sort").forEach(d=>{let L=d.dataset.sort===o;d.classList.toggle("sorted",L),d.querySelector(".sort-arrow").textContent=L?F:"";let v=d.closest("th");v&&v.setAttribute("aria-sort",L?f==="asc"?"ascending":"descending":"none")});let W={all:t.length,active:t.filter(d=>d.status!=="closed"&&d.status!=="expired").length,resolved:t.filter(d=>d.status==="closed"||d.status==="expired").length,unassigned:t.filter($).length};e.querySelectorAll(".tab").forEach(d=>{let L=d.dataset.tab===a;d.setAttribute("aria-selected",String(L)),d.tabIndex=L?0:-1;let v=d.querySelector(".tab-count");v&&(v.textContent=W[d.dataset.tab])});let B=e.querySelector("#cases-panel");B&&B.setAttribute("aria-labelledby","cases-tab-"+a);let q=e.querySelector(".page-head .page-sub");if(q&&(q.textContent=`${W.active} active \xB7 ${W.resolved} closed or expired`),e.querySelector(".pagination-info").textContent=`${i.length?(u-1)*ye+1:0}\u2013${Math.min(u*ye,i.length)} of ${i.length}`,e.querySelector("#page-prev").disabled=u<=1,e.querySelector("#page-next").disabled=u>=c,!_.length){T.innerHTML=O`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${Z(s.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;return}T.innerHTML=_.map(d=>`
        <tr data-href="/investigator/case/${encodeURIComponent(d.case_id)}" data-case-id="${p(d.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${p(ge(d))}</div>
            <div class="mono muted">${p(d.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${xe(d.status)}"><span class="dot"></span> ${p(ve(d.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${p(d.permission?ue(d.permission):Number(d.assignment_count)>0?String(d.assignment_count)+" assigned":"unassigned")}</td>
          <td data-label="Envelope" class="cell-secondary">${nt(d)}</td>
          <td data-label="Created" class="cell-secondary">${s.timeAgo(d.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${d.expires_at?s.formatDate(d.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${$(d)?`<button class="btn btn-primary btn-xs" data-assign="${p(d.case_id)}" aria-label="Assign case ${p(d.case_id)}">${s.icon("plus")} Assign</button>`:`<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(d.case_id)}" aria-label="Open case ${p(d.case_id)}">${s.icon("arrow")}</a>`}
          </td>
        </tr>`).join(""),qe(e)},h={all:t.length,active:t.filter(i=>i.status!=="closed"&&i.status!=="expired").length,resolved:t.filter(i=>i.status==="closed"||i.status==="expired").length,unassigned:t.filter($).length};e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${h.active} active \xB7 ${h.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${s.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${bt.map(i=>`<button class="tab" role="tab" id="cases-tab-${i.key}" aria-selected="${i.key===a}" aria-controls="cases-panel" tabindex="${i.key===a?0:-1}" data-tab="${i.key}">${i.label}<span class="tab-count">${h[i.key]}</span></button>`).join("")}
        </div>

        <div class="card" id="cases-panel" role="tabpanel" aria-labelledby="cases-tab-active" tabindex="0">
          <div class="card-toolbar">
            <span class="field-hint">${n?"All cases in the vault. Unassigned cases show an Assign button.":"Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${k.map(i=>`<option value="${p(i)}">${p(i)}</option>`).join("")}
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
      </div>`;let b=(i,c)=>{if(a=i,u=1,w(),c){let _=e.querySelector("#cases-tab-"+i);_&&_.focus()}};e.querySelectorAll(".tab").forEach(i=>i.addEventListener("click",()=>b(i.dataset.tab,!1)));let g=e.querySelector('.tabs[role="tablist"]');g&&g.addEventListener("keydown",i=>{let c=Array.from(g.querySelectorAll('[role="tab"]')),_=c.indexOf(document.activeElement);if(_<0)return;let T=null;i.key==="ArrowRight"||i.key==="ArrowDown"?T=c[(_+1)%c.length]:i.key==="ArrowLeft"||i.key==="ArrowUp"?T=c[(_-1+c.length)%c.length]:i.key==="Home"?T=c[0]:i.key==="End"&&(T=c[c.length-1]),T&&(i.preventDefault(),b(T.dataset.tab,!0))}),e.querySelector("#case-category").addEventListener("change",i=>{r=i.target.value,u=1,w()}),e.querySelectorAll(".th-sort").forEach(i=>i.addEventListener("click",()=>{i.dataset.sort===o?f=f==="asc"?"desc":"asc":(o=i.dataset.sort,f="desc"),u=1,w()})),e.querySelector("#page-prev").addEventListener("click",()=>{u>1&&(u--,w())}),e.querySelector("#page-next").addEventListener("click",()=>{u++,w()});let m=async()=>{try{t=((await A("/api/v1/admin/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,envelope_known:c.envelope_known===!0})),w()}catch(i){if(i.status===401){J();return}s.toast(s.errText(i,"Couldn't refresh the case list."),"error")}};e.addEventListener("click",i=>{let c=i.target.closest("[data-assign]");c&&(i.stopPropagation(),Fe(c.dataset.assign,m))}),w()}let Ve=7;function ft(e){let t=[];if(e.status==="waiting"&&t.push("Awaiting your action"),e.expires_at){let n=(new Date(e.expires_at).getTime()-Date.now())/864e5;n<0?t.push("Past retention date"):n<=Ve&&t.push(`Expires in ${Math.max(0,Math.round(n))} day${Math.round(n)===1?"":"s"}`)}return t}async function mt(e){e.innerHTML=`<div class="card card-pad">${s.skeleton(5)}</div>`;let t;try{t=((await A("/api/v1/investigator/cases")).cases||[]).filter(o=>o.case_id)}catch(r){if(r.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${te(s.icon("alert"),"Couldn't load the queue",p(s.errText(r,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=t.filter(r=>r.status!=="closed"&&r.status!=="expired").map(r=>({...r,reasons:ft(r)})).filter(r=>r.reasons.length).sort((r,o)=>{let f=r.expires_at?new Date(r.expires_at).getTime():1/0,u=o.expires_at?new Date(o.expires_at).getTime():1/0;return f-u}),a=n.length?n.map(r=>`
        <tr data-href="/investigator/case/${encodeURIComponent(r.case_id)}" data-case-id="${p(r.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${p(ge(r))}</div>
            <div class="mono muted">${p(r.case_id)}</div>
          </td>
          <td data-label="Why">${r.reasons.map(o=>`<span class="badge badge-warning"><span class="dot"></span> ${p(o)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${xe(r.status)}"><span class="dot"></span> ${p(ve(r.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${p(ue(r.permission))}</td>
          <td data-label="Expires" class="cell-secondary">${r.expires_at?s.formatDate(r.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            <a class="btn-icon" href="#/investigator/case/${encodeURIComponent(r.case_id)}" aria-label="Open case ${p(r.case_id)}">${s.icon("arrow")}</a>
          </td>
        </tr>`).join(""):`<tr><td colspan="6"><section class="empty"><div class="empty-icon">${s.icon("shield")}</div><h2>Nothing needs urgent attention</h2><p>No assigned case is awaiting action or nearing its retention deadline.</p></section></td></tr>`;e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Needs attention</h1><p class="page-sub">${n.length} of your ${t.length} assigned case${t.length===1?"":"s"}</p></div>
        </div>

        <div class="alert alert-info alert-spaced">
          <span class="icon">${s.icon("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Ordered by deadline</span>
            <span>This queue lists cases awaiting your action and cases within ${Ve} days of their retention deadline. Cases are ordered by deadline.</span>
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
              <tbody id="critical-tbody">${a}</tbody>
            </table>
          </div>
        </div>
      </div>`,qe(e)}async function je(e,t){let n=t&&t.id||"";e.innerHTML=O`<div class="card card-pad" aria-busy="true">${Z(s.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;let a;try{a=await A("/api/v1/investigator/cases/"+encodeURIComponent(n))}catch(h){if(h.status===401){J();return}if(h.status===410){let m=String(h.detail||"").toLowerCase().indexOf("closed")>=0?"This case was closed.":"This case has expired.";e.innerHTML=O`
          <div class="page">
            <div class="card card-pad">
              ${Z(te(s.icon("clock"),"Case is no longer available",p(m+" Closed and expired cases can no longer be opened. Ask for a new assignment or pick another case.")))}
              <div class="row row-tight mt-4">
                <a class="btn btn-secondary" href="#/investigator/cases" data-go="/investigator/cases">Back to cases</a>
              </div>
            </div>
          </div>`;return}let b=h.status===404?"Case not found":"Couldn't load the case";e.innerHTML=O`
        <div class="page">
          <div class="card card-pad">
            ${Z(te(s.icon("alert"),b,p(s.errText(h,"The vault is unreachable. Try again."))))}
          </div>
        </div>`;return}let r=["Conversation","Evidence","Security"],o=a.reporter_meta&&a.reporter_meta.category||"Uncategorized";e.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${s.icon("arrow")}</a>
              <span class="badge badge-outline mono">${p(a.case_id)}</span>
              <span class="badge ${xe(a.status)}"><span class="dot"></span> ${p(ve(a.status))}</span>
              <span class="badge badge-info">${p(o)}</span>
            </div>
            <h1>Case ${p(a.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${r.map((h,b)=>`<button class="tab" role="tab" id="case-tab-${b}" aria-selected="${b===0}" aria-controls="case-ws" tabindex="${b===0?0:-1}" data-tab="${b}">${h}${b<2?`<span class="tab-count" data-case-count="${b}">${b===0?(a.messages||[]).length:(a.evidence||[]).length}</span>`:""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${p(o)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${p(ve(a.status))}</span></div>
                  <div class="kv-row"><span class="kv-label">Your access</span><span class="kv-value">${p(ue(a.permission))}</span></div>
                  <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${s.formatDateTime(a.created_at)}</span></div>
                  <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${a.expires_at?s.formatDateTime(a.expires_at):"\u2014"}</span></div>
                  <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${a.crypto_version}</span></div>
                  <div class="kv-row"><span class="kv-label">Envelope</span><span class="kv-value">${a.envelope?p(a.envelope.algorithm)+" \xB7 k"+a.envelope.key_version:"None issued to you"}</span></div>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-header"><h2>Actions</h2></div>
              <div class="card-body stack-2">
                ${Me()?`<button class="btn btn-secondary btn-block" id="btn-reassign">${s.icon("users")} Assign investigator</button>`:`<p class="field-hint">${s.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;let f=e.querySelector("#case-ws"),u=()=>{e.querySelectorAll("[data-case-count]").forEach(h=>{let b=Number(h.dataset.caseCount);h.textContent=b===0?(a.messages||[]).length:(a.evidence||[]).length})},k=(h,b)=>{e.querySelectorAll(".tab").forEach((m,i)=>{let c=i===h;m.setAttribute("aria-selected",String(c)),m.tabIndex=c?0:-1});let g=e.querySelector("#case-ws");if(g&&g.setAttribute("aria-labelledby","case-tab-"+h),u(),h===0?kt(f,a,u):h===1?xt(f,a):Tt(f,a),b){let m=e.querySelector("#case-tab-"+h);m&&m.focus()}};e.querySelectorAll(".tab").forEach((h,b)=>h.addEventListener("click",()=>k(b,!1)));let $=e.querySelector('.tabs[role="tablist"]');$&&$.addEventListener("keydown",h=>{let b=Array.from($.querySelectorAll('[role="tab"]')),g=b.indexOf(document.activeElement);if(g<0)return;let m=null;h.key==="ArrowRight"||h.key==="ArrowDown"?m=b[(g+1)%b.length]:h.key==="ArrowLeft"||h.key==="ArrowUp"?m=b[(g-1+b.length)%b.length]:h.key==="Home"?m=b[0]:h.key==="End"&&(m=b[b.length-1]),m&&(h.preventDefault(),k(Number(m.dataset.tab),!0))});let w=e.querySelector("#btn-reassign");w&&w.addEventListener("click",()=>Fe(a.case_id,h=>{h&&h.investigatorId===I.investigator_id&&je(e,t)})),k(0,!1)}function wt(e){try{let t=JSON.parse(e);if(t&&typeof t=="object"&&(t.category||t.title)){let n=[];if(t.category&&n.push(`<div class="report-field"><span class="report-label">Category</span><span>${p(t.category)}</span></div>`),t.title&&n.push(`<div class="report-field"><span class="report-label">Title</span><span>${p(t.title)}</span></div>`),t.summary&&n.push(`<div class="report-field"><span class="report-label">Summary</span><span>${p(t.summary)}</span></div>`),t.details&&n.push(`<div class="report-field"><span class="report-label">Details</span><span>${p(t.details)}</span></div>`),n.length)return`<div class="report-body">${n.join("")}</div>`}}catch{}return p(e)}function Ke(e,t){let n=e.sender_type==="reporter"?"Reporter":"Investigator";return t&&e._plaintext&&!(e.burn_after_read&&e.sender_type==="reporter"&&!e.consumed_at)?`
        <div class="msg ${e.sender_type==="reporter"?"reporter":"investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${n}</span>
            <span>\xB7</span>
            <span>${s.timeAgo(e.created_at)}</span>
            ${e.burn_after_read?`<span class="badge ${e.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${e.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
          </div>
          <div class="msg-bubble">${wt(e._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally \xB7 AES-256-GCM v${e.crypto_version||1}</span></div>
        </div>`:t&&e.burn_after_read&&e.sender_type==="reporter"&&!e.consumed_at?I&&I.is_demo?`
        <div class="burn-card sealed-card" data-burn="${p(e.message_id)}">
          <span class="file-icon icon-warning">${s.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${s.timeAgo(e.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. The demo account is view-only, so it cannot be revealed here.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${p(e.message_id)}" title="View-only demo: revealing burn-on-read messages is disabled" disabled>Reveal message</button>
        </div>`:`
        <div class="burn-card sealed-card" data-burn="${p(e.message_id)}">
          <span class="file-icon icon-warning">${s.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${s.timeAgo(e.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${p(e.message_id)}">Reveal message</button>
        </div>`:t&&e.burn_after_read&&e.consumed_at&&!e._plaintext?`
        <div class="sealed-card dim">
          <span class="file-icon">${s.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>${n}</strong>
              <span class="badge badge-danger"><span class="dot"></span> Consumed</span>
            </div>
            <div class="file-info mt-1">${s.timeAgo(e.created_at)}</div>
            <div class="file-info">This one-time message was opened and is no longer readable.</div>
          </div>
        </div>`:`
      <div class="sealed-card" data-searchable>
        <span class="file-icon">${s.icon("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${n}</strong>
            ${e.burn_after_read?`<span class="badge ${e.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${e.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
            <span class="field-hint">${s.timeAgo(e.created_at)}</span>
          </div>
          <div class="file-info mt-1">Sealed under the case envelope \xB7 AES-256-GCM v${e.crypto_version||1}</div>
        </div>
      </div>`}function kt(e,t,n){Array.isArray(t.messages)||(t.messages=[]);let a=t.messages,r=t.envelope&&t.envelope.wrapped_dek,o=!!(I&&I.is_demo),f=t.permission!=="read"&&!o,u=t._dek||null,k=!!u;function $(){let w=e.querySelector("#inv-thread");if(!w)return;let h=!!u;w.innerHTML=a.length?a.map(b=>Ke(b,h)).join(""):te(s.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation."),w.querySelectorAll("[data-reveal]").forEach(b=>b.addEventListener("click",async()=>{if(I&&I.is_demo){s.toast("The demo account is view-only.","error");return}let g=b.dataset.reveal,m=a.find(T=>T.message_id===g);if(!m||!u)return;let i=b.textContent;b.disabled=!0,b.textContent="Revealing\u2026";let c=null;try{c=await A(`/api/v1/investigator/cases/${encodeURIComponent(t.case_id)}/messages/${encodeURIComponent(g)}/consume`,{method:"POST"})}catch(T){b.disabled=!1,b.textContent=i,s.toast("Couldn't reveal: "+s.errText(T,"the vault didn't respond")+". The message is still sealed.","error");return}let _=null;try{let T=c&&c.ciphertext?c.ciphertext:"",F=c&&c.nonce?c.nonce:"",W=c&&c.tag?c.tag:"",B=c&&c.aad?c.aad:"",q=B?E.parseObjectAad(E.hexToBytes(B)):null;if(q&&T&&F&&W){let d=await E.decryptObject(u,q.purpose,q.objectId,E.hexToBytes(T),E.hexToBytes(F),E.hexToBytes(W),q.version);_=E.toUtf8(d)}}catch{_=null}m.consumed_at=new Date().toISOString(),m._plaintext=_,$(),s.toast(_===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")}))}if(e.innerHTML=`
      <div class="card card-pad">
        ${r?`
        <form id="inv-unlock-panel" novalidate ${k?"hidden":""}>
          <div class="alert alert-info alert-spaced">
            <span class="icon">${s.icon("lock")}</span>
            <div class="alert-body">
              <span class="alert-title">Unlock conversation</span>
              <span>Enter your vault passphrase (accounts created before invite sign-up use their sign-in password) to open your recipient envelope. If this case uses the reporter's case code instead, enter that code. Decryption happens in your browser; the vault never sees plaintext.</span>
            </div>
          </div>
          <div class="field field-spaced">
            <label for="inv-recovery">Your vault passphrase, password, or the reporter's case code</label>
            <div class="secret-input">
              <input class="input mono" id="inv-recovery" type="password" placeholder="Your vault passphrase, password, or the reporter's case code" autocomplete="off" spellcheck="false" aria-describedby="inv-recovery-hint inv-recovery-error" />
              <button class="btn-icon" type="button" data-secret-toggle="inv-recovery" aria-label="Show password or case code">${s.icon("eye")}</button>
            </div>
            <p class="field-hint" id="inv-recovery-hint">Your vault passphrase or password opens your recipient envelope. The reporter's case code is the fallback. All stay on this device.</p>
            <p class="field-error" id="inv-recovery-error" role="alert"></p>
          </div>
          <div class="alert alert-danger alert-spaced hidden" id="inv-unlock-alert" role="alert">
            <span class="icon">${s.icon("alert")}</span>
            <div class="alert-body">
              <span class="alert-title">Could not unlock this case</span>
              <span id="inv-unlock-alert-text"></span>
            </div>
          </div>
          <button class="btn btn-primary" id="inv-unlock" type="submit">${s.icon("lock")} Decrypt conversation</button>
        </form>
        `:`
        <div class="alert alert-warning alert-spaced">
          <span class="icon">${s.icon("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">No envelope</span>
            <span>No envelope has been issued to you for this case, so it cannot be decrypted yet. Ask a security admin to seal an envelope to your recipient key.</span>
          </div>
        </div>`}
        <div class="thread" id="inv-thread">
          ${a.length?a.map(w=>Ke(w,k)).join(""):te(s.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation.")}
        </div>
        ${r?f?`
        <div class="composer mt-4">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="${k?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message"}" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${s.icon("lock")} <span>${k?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"}</span></div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="inv-burn" type="button" title="Send as burn-on-read" disabled>${s.icon("flame")} Burn-on-read</button>
              <button class="btn btn-primary" id="inv-send" type="button" disabled>${s.icon("edit")} Send</button>
            </div>
          </div>
        </div>`:o?`
        <div class="composer mt-4" data-demo-locked="true">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="View-only demo account" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${s.icon("lock")} <span>View-only demo: sending messages and burn-on-read are disabled.</span></div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="inv-burn" type="button" title="View-only demo: burn-on-read is disabled" disabled>${s.icon("flame")} Burn-on-read</button>
              <button class="btn btn-primary" id="inv-send" type="button" disabled>${s.icon("edit")} Send</button>
            </div>
          </div>
        </div>`:`
        <div class="alert alert-info alert-top">
          <span class="icon">${s.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Read-only access</span>
            <span>You can read this case, but you can't send messages. Ask an admin for write access.</span>
          </div>
        </div>`:""}
      </div>`,s.secretToggles(e),r){let w=e.querySelector("#inv-unlock"),h=e.querySelector("#inv-unlock-panel"),b=e.querySelector("#inv-recovery"),g=e.querySelector("#inv-recovery-error"),m=e.querySelector("#inv-unlock-alert"),i=e.querySelector("#inv-unlock-alert-text"),c=e.querySelector("#inv-msg"),_=e.querySelector("#inv-send"),T=e.querySelector("#inv-composer-note span"),F=w?w.innerHTML:"",W=v=>{if(!c)return;let H=v&&!o;c.disabled=!H,_&&(_.disabled=!H);let D=e.querySelector("#inv-burn");D&&(D.disabled=!H),o?(c.placeholder="View-only demo account",T&&(T.textContent="View-only demo: sending messages and burn-on-read are disabled.")):(c.placeholder=v?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message",T&&(T.textContent=v?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"))};W(k);let B=()=>{b&&(b.closest(".field").classList.remove("invalid"),b.setAttribute("aria-invalid","false")),g&&(g.textContent=""),m&&m.classList.add("hidden"),i&&(i.textContent="")},q=v=>{m&&i&&(i.textContent=v,m.classList.remove("hidden"))},d=()=>{w&&(s.setLoading(w,!1),w.innerHTML=Z(F))},L=(v,H)=>{d(),q(v),H&&b&&b.focus()};if(b&&b.addEventListener("input",B),h&&h.addEventListener("submit",async v=>{v.preventDefault();let H=b.value.trim();if(B(),!H){b.closest(".field").classList.add("invalid"),b.setAttribute("aria-invalid","true"),g&&(g.textContent="Enter your password or the reporter's case code."),b.focus();return}let D=String(t.envelope&&t.envelope.algorithm||""),G=D.startsWith("hybrid-");if(G&&window.VeilPQ&&window.VeilPQ.ENVELOPE_ALGORITHMS.indexOf(D)<0){L("This case uses an envelope algorithm this build does not support. Update the page and try again.",!0);return}let z=t.reporter_envelope&&t.reporter_envelope.wrapped_dek?t.reporter_envelope:!G&&t.envelope&&t.envelope.wrapped_dek?t.envelope:null;s.setLoading(w,!0),w.textContent="Decrypting\u2026";try{let S=window.VeilPQ,U=null;if(S&&G)try{let P=await A("/api/v1/config").catch(()=>({})),N=await A("/api/v1/investigator/keys/recipient"),j=N&&N.key;if(j){let ie=E.hexToBytes(j.mlkem_public_key),ce=E.hexToBytes(j.mldsa_public_key),re=E.hexToBytes(j.x25519_public_key),he=E.hexToBytes(j.root_signature),l=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",y=l?E.hexToBytes(l):null,R=!N.root_public_key||String(N.root_public_key).toLowerCase()===l.toLowerCase(),x=String(j.algorithm||"");if(x!==S.RECIPIENT_ALGORITHM_V1&&x!==S.RECIPIENT_ALGORITHM_V2)throw de("This build does not support the algorithm of your recipient key.");let V=D===S.ENVELOPE_ALGORITHM_V2?S.RECIPIENT_ALGORITHM_V2:S.RECIPIENT_ALGORITHM_V1;if(x!==V)throw de("This case was sealed to a different recipient key. Your current key cannot open it.");if(y&&R&&S.verifyRecipientKey(y,he,j.investigator_id,ie,ce,re,x)){let X=j&&j.vault_wrap_meta||{},C,M;if(X.kdf===S.VAULT_KDF)C=await S.deriveVaultWrapKey(H,X.salt),M=E.toBytes(S.VAULT_AAD);else{if(X.kdf)throw de("This build does not support how your vault was wrapped.");C=await S.deriveSecretWrapKey(H,P&&P.case_code_salt||"",j.investigator_id),M=E.toBytes("veildrop-recipient-seeds|v1")}let Y=E.hexToBytes(j.wrapped_private_key),oe=Y.slice(0,12),Q=Y.slice(Y.length-16),K=Y.slice(12,Y.length-16),ee=await E.aesGcmDecrypt(C,K,oe,Q,M),se=S.unpackPrivateSeeds(ee),ae=E.hexToBytes(t.envelope.wrapped_dek),Se=ae.slice(0,S.X25519_PUBLIC_SIZE),Te=ae.slice(S.X25519_PUBLIC_SIZE,S.X25519_PUBLIC_SIZE+S.MLKEM_CIPHERTEXT_SIZE),Ie=ae.slice(S.X25519_PUBLIC_SIZE+S.MLKEM_CIPHERTEXT_SIZE),fe;se.version===2?fe={xwingSeed:se.xwingSeed}:fe={kemSecretKey:S.mlKemKeygen(se.kemSeed).secretKey,xSeed:se.xSeed};let At=S.hybridDecapsulateFor(D,Te,Se,fe);U=await E.unwrapDek(At,Ie)}else throw de("Your recipient key did not pass org-root verification.")}}catch(P){if(P&&P.security)throw P;U=null}if(!U){let P=S?S.parseCode(H):null,N=/^[0-9a-fA-F]{64}$/.test(H);if(z&&(P||N)){let j;if(P){let ie=await A("/api/v1/config").catch(()=>({}));j=(await S.deriveCaseKeys(P,ie&&ie.case_code_salt||"")).kek}else j=await E.deriveKek(E.hexToBytes(H.toLowerCase()));U=await E.unwrapDek(j,E.hexToBytes(z.wrapped_dek))}else{if(G)throw new Error("unlock failed");L("This case opens only with the reporter's 7-word case code. Check the code and try again.",!0);return}}u=U,t._dek=u;for(let P of a)if(!(!P.aad||P._plaintext)&&!(P.burn_after_read&&P.sender_type==="reporter"&&!P.consumed_at))try{let N=E.parseObjectAad(E.hexToBytes(P.aad));if(!N){P._plaintext=null;continue}let j=await E.decryptObject(u,N.purpose,N.objectId,E.hexToBytes(P.ciphertext),E.hexToBytes(P.nonce),E.hexToBytes(P.tag),N.version);P._plaintext=E.toUtf8(j)}catch{P._plaintext=null}$(),h&&(h.hidden=!0),W(!0),d(),s.toast("Conversation decrypted.","success")}catch(S){let U=S&&S.security?S.message:S&&S.status?s.errText(S,"The case could not be unlocked. Try again."):!G&&z?"This case opens only with the reporter's 7-word case code. Check the code and try again.":"That password or case code didn't unlock this case.";L(U,!0)}}),_){let v=async D=>{if(o){s.toast("The demo account is view-only.","error");return}if(!u){s.toast("Unlock the conversation first.","error");return}let G=(c.value||"").trim();if(!G)return;_.disabled=!0;let z=e.querySelector("#inv-burn");z&&(z.disabled=!0);try{let S="msg-"+E.uuid(),U=await E.encryptObject(u,"message",S,E.toBytes(G)),P=E.bytesToHex(E.objectAad("message",S)),N=new FormData;N.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:E.bytesToHex(U.nonce),tag:E.bytesToHex(U.tag),aad:P,ciphertext:E.bytesToHex(U.ciphertext),crypto_version:1})),N.append("burn_after_read",String(D));let j=await A(`/api/v1/investigator/cases/${encodeURIComponent(t.case_id)}/messages`,{method:"POST",body:N});a.push({message_id:j.message_id,sender_type:"investigator",ciphertext:E.bytesToHex(U.ciphertext),nonce:E.bytesToHex(U.nonce),tag:E.bytesToHex(U.tag),aad:P,crypto_version:1,burn_after_read:D,consumed_at:null,created_at:j.created_at,_plaintext:G}),$(),typeof n=="function"&&n(),c.value="",D&&s.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${s.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),s.toast(D?"Sent as burn-on-read.":"Message sent.","success")}catch(S){S&&(S.status===401||S.detail?.includes("Session")||S.detail?.includes("session"))?s.toast("Session expired. Refresh the page and log in again.","error"):s.toast(s.errText(S,"Failed to send message."),"error")}finally{u&&W(!0)}};_.addEventListener("click",()=>v(!1));let H=e.querySelector("#inv-burn");H&&H.addEventListener("click",()=>{if(o){s.toast("The demo account is view-only.","error");return}if(!u){s.toast("Unlock the conversation first.","error");return}if(!(c.value||"").trim()){s.toast("Write a message first.","error");return}let{overlay:G,close:z}=s.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${s.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${s.icon("flame")} Confirm burn-on-read</button>
              </div>`);G.querySelector("[data-confirm-burn]").addEventListener("click",()=>{z(),v(!0)}),G.querySelectorAll("[data-dlg-close]").forEach(S=>S.addEventListener("click",()=>z()))}),c.addEventListener("keydown",D=>{D.key==="Enter"&&(D.ctrlKey||D.metaKey)&&(D.preventDefault(),v(!1))})}}}function xt(e,t){let n=t.evidence||[];e.innerHTML=`
      <div class="card card-pad">
        <div class="alert alert-info alert-spaced">
          <span class="icon">${s.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Encrypted evidence</span>
            <span>Files are encrypted on the reporter's device. Unlock the case on the Conversation tab with your password or the reporter's case code to decrypt a file in your browser. You can also download the sealed ciphertext copy.</span>
          </div>
        </div>
        <div class="evidence-grid">
          ${n.length?n.map(a=>`
            <button type="button" class="card card-clickable ev-item ev-item-btn" data-evidence="${p(a.evidence_id)}" data-searchable>
              <span class="row">
                <span class="file-icon">${s.icon("file")}</span>
                <span class="file-meta">
                  <span class="file-name">${p(Ne(a.content_type))} \xB7 ${p(String(a.evidence_id||"").slice(0,8))}</span>
                  <span class="file-info"><span>${pe(a.original_size)} original</span><span>${pe(a.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>${a.available===!1?"This file is no longer stored on this server":`Uploaded ${s.timeAgo(a.created_at)} \xB7 sealed`}</span></span>
            </button>`).join(""):te(s.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,e.querySelectorAll(".ev-item").forEach(a=>a.addEventListener("click",async()=>{let r=a.dataset.evidence,o=n.find(h=>String(h.evidence_id)===r);if(!o)return;let{overlay:f,close:u}=s.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${s.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Type</span><span class="kv-value">${p(Ne(o.content_type))}</span></div>
            <div class="kv-row"><span class="kv-label">Evidence ID</span><span class="kv-value mono">${p(o.evidence_id)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${pe(o.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Sealed size</span><span class="kv-value">${pe(o.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${p(o.content_type||"application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${s.formatDateTime(o.created_at)}</span></div>
            <div class="kv-row"><span class="kv-label">Vault object</span><span class="kv-value mono">${p(o.object_key||"\u2014")}</span></div>
          </div>
          ${o.available===!1?`<p class="field-hint mt-4">${s.icon("alert")} This file is no longer stored on this server</p>`:t._dek?"":`<p class="field-hint mt-4">${s.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download"${o.available===!1?" disabled":""}>${s.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${s.icon("lock")} Decrypt &amp; view</button>
        </div>`);f.querySelectorAll("[data-dlg-close]").forEach(h=>h.addEventListener("click",()=>u()));let k=f.querySelector("#ev-download"),$=k.innerHTML;k.addEventListener("click",async()=>{if(o.available!==!1){k.disabled=!0,k.textContent="Downloading\u2026";try{let h=await A(`/api/v1/investigator/cases/${encodeURIComponent(t.case_id)}/evidence/${encodeURIComponent(r)}`),b=h.encrypted_data&&h.encrypted_data.match(/.{1,2}/g)||[],g=new Uint8Array(b.map(T=>parseInt(T,16))),m=new Blob([g],{type:"application/octet-stream"}),i=document.createElement("a"),c=URL.createObjectURL(m);i.href=c;let _=(o.object_key||"evidence").split("/").pop();i.download=_.endsWith(".enc")?_:_+".enc",document.body.appendChild(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(c),5e3),s.toast("Sealed ciphertext copy downloaded.","success")}catch(h){s.toast(s.errText(h,"Download failed."),"error")}finally{k.disabled=!1,k.innerHTML=Z($)}}});let w=f.querySelector("#ev-decrypt");if(t._dek&&o.available!==!1){w.disabled=!1;let h=w.innerHTML;w.addEventListener("click",async()=>{w.disabled=!0,w.textContent="Decrypting\u2026";try{let b=await A(`/api/v1/investigator/cases/${encodeURIComponent(t.case_id)}/evidence/${encodeURIComponent(r)}`),g=b.crypto_metadata;if(typeof g=="string")try{g=JSON.parse(g)}catch{g={}}g=g||{};let m=g.file_id||g.object_key||o.object_key||"";if(!m)throw new Error("Evidence object id missing from metadata");let i=await E.decryptFileAny(t._dek,m,E.hexToBytes(b.encrypted_data)),c=_t(o.content_type);c===".bin"&&(c=$t(i));let _="veildrop-evidence-"+r.slice(0,8)+c;St(i,_,o.content_type||"application/octet-stream"),s.toast("Evidence decrypted and downloaded.","success")}catch(b){s.toast(s.errText(b,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{w.disabled=!1,w.innerHTML=Z(h)}})}}))}function _t(e){if(!e)return".bin";let t={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(t[e])return t[e];let n=e.split("/");return n.length===2&&n[0]==="image"?"."+n[1]:".bin"}function $t(e){let t=e||[];if(t.length>=5&&t[0]===37&&t[1]===80&&t[2]===68&&t[3]===70&&t[4]===45)return".pdf";if(t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255)return".jpg";if(t.length>=8&&t[0]===137&&t[1]===80&&t[2]===78&&t[3]===71&&t[4]===13&&t[5]===10&&t[6]===26&&t[7]===10)return".png";if(t.length>=6&&t[0]===71&&t[1]===73&&t[2]===70&&t[3]===56&&(t[4]===55||t[4]===57)&&t[5]===97)return".gif";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80)return".webp";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===87&&t[9]===65&&t[10]===86&&t[11]===69)return".wav";if(t.length>=12&&t[0]===82&&t[1]===73&&t[2]===70&&t[3]===70&&t[8]===65&&t[9]===86&&t[10]===73&&t[11]===32)return".avi";if(t.length>=8&&t[4]===102&&t[5]===116&&t[6]===121&&t[7]===112)return".mp4";if(t.length>=10&&t[0]===73&&t[1]===68&&t[2]===51&&(t[3]===2||t[3]===3||t[3]===4))return".mp3";if(t.length>=4&&t[0]===102&&t[1]===76&&t[2]===97&&t[3]===67)return".flac";if(t.length>=27&&t[0]===79&&t[1]===103&&t[2]===103&&t[3]===83&&t[4]===0)return".ogg";if(t.length>=4&&t[0]===26&&t[1]===69&&t[2]===223&&t[3]===163)return".webm";if(t.length>=4&&t[0]===80&&t[1]===75&&(t[2]===3||t[2]===5||t[2]===7)&&(t[3]===4||t[3]===6||t[3]===8)){let r=new TextDecoder("utf-8",{fatal:!1}).decode(t.subarray(0,Math.min(t.length,65536)));return r.includes("word/")?".docx":r.includes("xl/")?".xlsx":r.includes("ppt/")?".pptx":".zip"}if(t.length>=4&&t[0]===82&&t[1]===97&&t[2]===114&&t[3]===33)return".rar";if(t.length>=6&&t[0]===55&&t[1]===122&&t[2]===188&&t[3]===175&&t[4]===39&&t[5]===28)return".7z";if(t.length>=2&&t[0]===31&&t[1]===139)return".gz";if(t.length>=14&&t[0]===66&&t[1]===77&&t[6]===0&&t[7]===0&&t[8]===0&&t[9]===0)return".bmp";if(t.length>=4&&(t[0]===73&&t[1]===73&&t[2]===42&&t[3]===0||t[0]===77&&t[1]===77&&t[2]===0&&t[3]===42))return".tif";let n=t.subarray(0,Math.min(t.length,4096)),a=n.length>0;for(let r=0;r<n.length;r++){let o=n[r];if(o===0||o<9||o>13&&o<32){a=!1;break}}if(a)try{return new TextDecoder("utf-8",{fatal:!0}).decode(n),".txt"}catch{}return".bin"}function St(e,t,n){let a=new Blob([e],{type:n}),r=URL.createObjectURL(a),o=document.createElement("a");o.href=r,o.download=t,document.body.appendChild(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(r),5e3)}function Tt(e,t){e.innerHTML=`
      <div class="grid g2">
        <div class="card">
          <div class="card-header"><h2>Envelope</h2><span class="sec-badge ${t.envelope?"verified":""}">${t.envelope?s.icon("check")+" Issued":s.icon("alert")+" Not issued"}</span></div>
          <div class="card-body">
            ${t.envelope?`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Algorithm</span><span class="kv-value mono">${p(t.envelope.algorithm)}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value mono">v${t.envelope.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Wrapped DEK</span><span class="kv-value mono">${p(String(t.envelope.wrapped_dek||"").slice(0,24))}\u2026</span></div>
                <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${t.crypto_version}</span></div>
              </div>
              <p class="field-hint mt-4">${s.icon("lock")} Your envelope lets you unwrap the case data key in your browser using your password or the reporter's case code. Enter it on the Conversation tab to decrypt messages.</p>`:`
              <p class="field-hint">No envelope has been issued to you for this case yet. Ask a security admin to seal an envelope to your recipient key.</p>`}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2>Handling</h2><span class="sec-badge verified">${s.icon("shield")} Sealed</span></div>
          <div class="card-body">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Storage</span><span class="kv-value">Ciphertext only</span></div>
              <div class="kv-row"><span class="kv-label">Reporter meta</span><span class="kv-value">${t.reporter_meta?p(JSON.stringify(t.reporter_meta)):"None"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(t.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(t.evidence||[]).length}</span></div>
            </div>
          </div>
        </div>
      </div>`}async function Ct(e){e.innerHTML=`<div class="card card-pad">${s.skeleton(5)}</div>`;let t;try{t=await A("/api/v1/investigator/policy")}catch(a){if(a.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${te(s.icon("alert"),"Couldn't load policy",p(s.errText(a,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=t.crypto_active_suite||rt[t.crypto_active_version]||"crypto suite v"+t.crypto_active_version;e.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Security</h1><p class="page-sub">Operational policy served by the vault.</p></div></div>

        <div class="posture">
          <span class="posture-icon">${s.icon("shield")}</span>
          <div>
            <h2>Vault-managed policy</h2>
            <p>Session, retention, crypto, and upload limits for this workspace.</p>
          </div>
          <div class="posture-meta">
            <div class="posture-stat"><strong>v${t.crypto_active_version}</strong><span>crypto version</span></div>
            <div class="posture-stat"><strong>${t.session_expire_minutes}m</strong><span>session expiry</span></div>
            <div class="posture-stat"><strong>${t.session_idle_minutes}m</strong><span>idle timeout</span></div>
          </div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Envelope policy</h2><span class="sec-badge verified">${s.icon("check")} Active</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Active crypto version</span><span class="kv-value mono">v${t.crypto_active_version}</span></div>
                <div class="kv-row"><span class="kv-label">Active suite</span><span class="kv-value mono">${p(n)}</span></div>
                <div class="kv-row"><span class="kv-label">Default retention</span><span class="kv-value">${t.retention.default_case_ttl_days} days</span></div>
                <div class="kv-row"><span class="kv-label">Max retention</span><span class="kv-value">${t.retention.max_case_ttl_days} days</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Sessions</h2><span class="sec-badge verified">${s.icon("check")} Server-validated</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Expiration</span><span class="kv-value">${t.session_expire_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Idle timeout</span><span class="kv-value">${t.session_idle_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">${p(it(t.argon2))}</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Upload limits</h2><span class="sec-badge verified">${s.icon("check")} Enforced</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Max file size</span><span class="kv-value">${pe(t.limits.max_upload_size)}</span></div>
                <div class="kv-row"><span class="kv-label">Max files per case</span><span class="kv-value">${t.limits.max_files_per_case}</span></div>
                <div class="kv-row"><span class="kv-label">Case creation rate</span><span class="kv-value">${t.rate_limits.case_creation_per_min} / min</span></div>
                <div class="kv-row"><span class="kv-label">Auth attempts</span><span class="kv-value">${t.rate_limits.auth_per_min} / min per IP</span></div>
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
      </div>`}let be={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function Et(e){e.innerHTML=`<div class="card card-pad">${s.skeleton(5)}</div>`;let t;try{t=((await A("/api/v1/investigator/audit?limit=200")).events||[]).filter(f=>f.event_id)}catch(o){if(o.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${te(s.icon("alert"),"Couldn't load the audit log",p(s.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n="all",a=[...new Set(t.map(o=>o.event_type))].sort(),r=()=>{let o=t.slice();n!=="all"&&(o=o.filter(f=>f.severity===n)),e.querySelectorAll(".filter-chip").forEach(f=>{f.setAttribute("aria-pressed",String(f.dataset.value===n))}),e.querySelector("#audit-count").textContent=`${o.length} events`,e.querySelector("#audit-tbody").innerHTML=o.map(f=>{let u=be[f.severity]||be.info,k=f.event_hash?String(f.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${p(f.event_id)}">
            <td data-label="Time" class="cell-secondary">${s.formatDateTime(f.created_at)}</td>
            <td data-label="Severity"><span class="badge ${u.cls}"><span class="dot"></span> ${u.label}</span></td>
            <td data-label="Event"><span class="mono">${p(f.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${p(f.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${p(f.investigator_id?f.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${p(k)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${p(f.event_id)}" aria-label="Open event ${p(f.event_type)}">${s.icon("arrow")}</button>
            </td>
          </tr>`}).join("")||`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${s.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`,e.querySelectorAll("[data-audit]").forEach(f=>f.addEventListener("click",u=>{if(u.target.closest("button, a"))return;let k=t.find($=>String($.event_id)===f.dataset.audit);k&&Ye(k)})),e.querySelectorAll("[data-audit-open]").forEach(f=>f.addEventListener("click",u=>{u.stopPropagation();let k=t.find($=>String($.event_id)===f.dataset.auditOpen);k&&Ye(k)}))};e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${s.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(be).map(([o,f])=>`<button class="filter-chip" data-value="${o}" aria-pressed="false">${f.label}</button>`).join("")}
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
            <span class="row row-tight">${s.icon("lock")} Each event carries a SHA-256 content hash</span>
          </div>
        </div>
      </div>`,e.querySelectorAll(".filter-chip").forEach(o=>o.addEventListener("click",()=>{n=o.dataset.value,r()})),e.querySelector('[data-action="export"]').addEventListener("click",()=>{let o="timestamp,severity,event_type,case_id,investigator_id,event_hash",f=t.map(w=>[w.created_at,w.severity,w.event_type,w.case_id||"",w.investigator_id||"",w.event_hash||""].map(h=>'"'+String(h??"").replace(/"/g,'""')+'"').join(",")),u=new Blob([o+`
`+f.join(`
`)],{type:"text/csv"}),k=document.createElement("a"),$=URL.createObjectURL(u);k.href=$,k.download="veildrop-audit.csv",document.body.appendChild(k),k.click(),k.remove(),setTimeout(()=>URL.revokeObjectURL($),5e3),s.toast("Audit export downloaded.","success")}),r()}function Ye(e){let t=be[e.severity]||be.info,{drawer:n,close:a}=s.openDrawer(`
      <div class="drawer-head">
        <div>
          <span class="badge ${t.cls}"><span class="dot"></span> ${t.label}</span>
          <span class="badge badge-outline mono">${p(String(e.event_type))}</span>
        </div>
        <button class="btn-icon" data-drawer-close aria-label="Close">${s.icon("x")}</button>
      </div>
      <div class="drawer-body">
        <h2>${p(e.event_type)}</h2>
        <p class="page-sub mb-6">Tamper-evident security event recorded by the vault.</p>
        <div class="kv">
          <div class="kv-row"><span class="kv-label">Event ID</span><span class="kv-value mono">${p(e.event_id)}</span></div>
          <div class="kv-row"><span class="kv-label">Severity</span><span class="kv-value">${p(e.severity)}</span></div>
          <div class="kv-row"><span class="kv-label">Case</span><span class="kv-value mono">${p(e.case_id||"\u2014")}</span></div>
          <div class="kv-row"><span class="kv-label">Investigator</span><span class="kv-value mono">${p(e.investigator_id||"system")}</span></div>
          <div class="kv-row"><span class="kv-label">Timestamp</span><span class="kv-value">${s.formatDateTime(e.created_at)}</span></div>
          <div class="kv-row"><span class="kv-label">Content hash</span><span class="kv-value mono">${p(e.event_hash||"\u2014")}</span></div>
          ${e.details?`<div class="kv-row"><span class="kv-label">Details</span><span class="kv-value mono">${p(JSON.stringify(e.details))}</span></div>`:""}
        </div>
      </div>
      <div class="drawer-foot">
        <button class="btn btn-ghost" data-drawer-close>Close</button>
      </div>`);n.querySelectorAll("[data-drawer-close]").forEach(r=>r.addEventListener("click",()=>a()))}function Fe(e,t){let n=`
      <div class="dialog-header">
        <h2>Assign investigator</h2>
        <button class="btn-icon" type="button" data-dlg-close aria-label="Close">${s.icon("x")}</button>
      </div>`,a=`
      <div class="dialog-body stack">
        <p class="field-hint">Case <span class="mono">${p(e)}</span>. Pick an active investigator to give access. Each envelope is sealed to the investigator's own key; the vault never sees a private key.</p>
        <div class="field">
          <label class="label" for="assign-permission">Permission for new assignments</label>
          <select class="select" id="assign-permission" aria-describedby="assign-permission-hint">
            <option value="read">Read</option>
            <option value="write" selected>Read + Respond</option>
            <option value="admin">Case Admin</option>
          </select>
          <p class="field-hint" id="assign-permission-hint">Read + Respond: can open the case and also send messages and consume burn-on-read messages.</p>
        </div>
        <div class="stack-sm">
          <h3 class="assign-section-title">Current assignees</h3>
          <div id="assign-current" class="assign-list" role="list">${s.skeleton(2)}</div>
        </div>
        <div class="stack-sm">
          <h3 class="assign-section-title">Team</h3>
          <div id="assign-team" class="assign-list" role="list">${s.skeleton(3)}</div>
        </div>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-secondary" type="button" data-dlg-close>Done</button>
      </div>`,{overlay:r,close:o}=s.openDialog(n+a),f=r.querySelector(".dialog");f&&f.classList.add("dialog-lg");let u=r.querySelector("#assign-permission"),k={read:"Read: can open the case and read its messages and evidence, but cannot send messages.",write:"Read + Respond: can open the case and also send messages and consume burn-on-read messages.",admin:"Case Admin: currently grants the same powers as Read + Respond. Only a security admin can assign or unassign investigators."},$=r.querySelector("#assign-permission-hint"),w=()=>{$&&($.textContent=k[u&&u.value]||k.write)};u&&(u.addEventListener("change",w),w());let h=r.querySelector("#assign-current"),b=r.querySelector("#assign-team"),g=I&&I.investigator_id,m=[],i=[],c=!1,_=d=>g&&d===g?O` <span class="badge badge-accent">(you)</span>`:O``,T=d=>d?O`<span class="badge badge-success">Sealed</span>`:O`<span class="badge badge-outline">No envelope</span>`,F=d=>d?O``:O`<span class="badge badge-warning">No recipient key</span>`,W=()=>{let d=new Set(i.map(L=>L.investigator_id));if(i.length){let L=i.map(v=>O`
          <div class="assign-row" role="listitem" data-assignee-id="${v.investigator_id}">
            <div class="assign-row-main">
              <span class="assign-row-name">${v.username}${_(v.investigator_id)}</span>
              <span class="assign-row-meta">${_e(v.role)} · ${ue(v.permission)} ${T(v.has_case_envelope)}</span>
            </div>
            <button class="btn btn-danger btn-sm" type="button" data-unassign-id="${v.investigator_id}" aria-label="Unassign ${v.username}">${Z(s.icon("userX"))} Unassign</button>
          </div>`);h.innerHTML=Z(L.join(""))}else h.innerHTML=O`<p class="field-hint">No one is assigned to this case yet.</p>`;if(m.length){let L=m.map(v=>O`
          <div class="assign-row" role="listitem" data-candidate-id="${v.investigator_id}">
            <div class="assign-row-main">
              <span class="assign-row-name">${v.username}${_(v.investigator_id)}</span>
              <span class="assign-row-meta">${_e(v.role)} ${T(v.has_case_envelope)}${F(v.has_pq_key)}</span>
            </div>
            ${d.has(v.investigator_id)?O`<span class="badge badge-info">Assigned</span>`:O`<button class="btn btn-primary btn-sm" type="button" data-assign-id="${v.investigator_id}" aria-label="Assign ${v.username}">${Z(s.icon("plus"))} Assign</button>`}
          </div>`);b.innerHTML=Z(L.join(""))}else b.innerHTML=O`<p class="field-hint">No active investigators are available.</p>`},B=async()=>{let[d,L]=await Promise.all([A(`/api/v1/admin/investigators?case_id=${encodeURIComponent(e)}`),A(`/api/v1/admin/cases/${encodeURIComponent(e)}/assignments`)]);m=d&&d.investigators||[],i=L&&L.assignments||[],W()},q=(d,L)=>{typeof t=="function"&&t({caseId:e,investigatorId:d,assigned:L})};r.addEventListener("click",async d=>{let L=d.target.closest("[data-assign-id]"),v=d.target.closest("[data-unassign-id]");if(!L&&!v||c)return;if(c=!0,L){let D=L.dataset.assignId,G=u?u.value:"read";s.setLoading(L,!0);try{await A("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:e,investigator_id:D,permission:G})}),q(D,!0),s.toast("Investigator assigned to this case.","success"),await B()}catch(z){s.setLoading(L,!1),s.toast(s.errText(z,"Assignment failed."),"error")}finally{c=!1}return}let H=v.dataset.unassignId;s.setLoading(v,!0);try{await A(`/api/v1/admin/cases/${encodeURIComponent(e)}/assignments/${encodeURIComponent(H)}`,{method:"DELETE"}),q(H,!1),s.toast("Investigator unassigned.","success"),await B()}catch(D){s.setLoading(v,!1),s.toast(s.errText(D,"Unassign failed."),"error")}finally{c=!1}}),B().catch(d=>{if(d.status===401){o(),J();return}h.innerHTML=O`<p class="field-hint">${s.errText(d,"Couldn't load the current assignees.")}</p>`,b.innerHTML=O`<p class="field-hint">${s.errText(d,"Couldn't load the investigator list.")}</p>`})}async function Lt(e){let t=we(),n=!!I.is_demo,a=I.role==="security_admin"&&!n,r=(window.VeilConfig||{}).registrationMode||"invite",o=[],f=!1,u=!1,k=!1,$=[],w=n?`
      <div class="alert alert-info" id="demo-lock-note" role="status">
        <span class="icon">${s.icon("lock")}</span>
        <div class="alert-body">
          <span class="alert-title">Demo account: settings are locked</span>
          <span>This shared demo account is read-only. Passkeys, keys and account settings cannot be changed here.</span>
        </div>
      </div>`:"";e.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Settings</h1><p class="page-sub">Your session and profile.</p></div></div>
        ${w}
        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Profile</h2></div>
            <div class="card-body stack-sm">
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${p(I.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${p((I.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${p(I.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${I.expires_at?p(s.formatDateTime(I.expires_at)):"\u2014"}" disabled /></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Security</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Passkey</strong><div class="field-hint">${s.icon("shield")} Sign in with your device</div></div>
                <span class="badge ${t?"badge-success":"badge-outline"}" id="passkey-support-badge">${t?"Available":"Unavailable"}</span>
              </div>
              <p class="field-hint" id="passkey-hint">${t?"Add a passkey on this device. Your password stays as recovery.":"This browser does not support passkeys. Use your password to sign in."}</p>
              <div class="passkey-list" id="passkey-list"></div>
              <div><button class="btn btn-primary" type="button" id="passkey-enroll" ${t&&!n?"":"disabled"}>Add passkey</button></div>
              ${n?'<p class="field-hint" id="passkey-lock-reason">Locked on the shared demo account.</p>':""}
              <p class="field-hint" id="passkey-status" role="status" aria-live="polite"></p>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Recipient keys</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Post-quantum identity</strong><div class="field-hint">${s.icon("shield")} ML-KEM-768 + ML-DSA-65</div></div>
                <span class="badge badge-outline" id="recipient-key-badge">Checking.</span>
              </div>
              <p class="field-hint">Generate hybrid keys on this device. Private seeds stay wrapped in your browser; the vault stores public keys signed by the org root.</p>
              <form id="s-recipient-key-form" novalidate>
                <input class="sr-only" type="text" id="s-recipient-username" name="username" autocomplete="username" value="${p(I.username||"")}" readonly tabindex="-1" aria-label="Handle" />
                <div class="field">
                  <label for="s-recipient-password">Your password (wraps private seeds)</label>
                  <input class="input" id="s-recipient-password" type="password" autocomplete="current-password" aria-describedby="s-recipient-password-hint" ${n?"disabled":""} />
                  <p class="field-hint" id="s-recipient-password-hint">Used only in this browser to wrap your private seeds. It is not saved.</p>
                </div>
              </form>
              <div><button class="btn btn-primary" type="button" id="recipient-key-register" ${n?"disabled":""}>Register PQ keys</button></div>
              ${n?'<p class="field-hint" id="recipient-key-lock-reason">Locked on the shared demo account.</p>':""}
              <p class="field-hint" id="recipient-key-status" role="status" aria-live="polite"></p>
              <hr class="divider" />
              <div><button class="btn btn-secondary" type="button" id="recipient-vault-recover" disabled>${s.icon("key")} Recover vault with recovery key</button></div>
              <p class="field-hint" id="recipient-vault-hint">Forgot your vault passphrase? Open the stored recovery vault with your offline recovery key and set a new passphrase. Your keys stay on this device.</p>
            </div>
          </div>
          ${a?`
          <div class="card" id="invite-card">
            <div class="card-header"><h2>Registration invites</h2></div>
            <div class="card-body stack-sm">
              <p class="field-hint">Single-use links. Each link creates one account, then stops working. Registration mode on this deployment: <strong>${p(r)}</strong>.</p>
              <div class="field">
                <label for="inv-role">Role</label>
                <select class="select" id="inv-role">
                  <option value="investigator">Investigator</option>
                  <option value="senior_investigator">Senior investigator</option>
                </select>
              </div>
              <div class="field">
                <label for="inv-hours">Invite link valid for (hours)</label>
                <input class="input" id="inv-hours" type="number" min="1" max="168" value="24" aria-describedby="inv-hours-hint" />
                <p class="field-hint" id="inv-hours-hint">Time allowed to register with this link.</p>
              </div>
              <div class="field">
                <label for="inv-access">Account access</label>
                <select class="select" id="inv-access" aria-describedby="inv-access-hint">
                  <option value="none" selected>No expiry</option>
                  <option value="24h">24 hours</option>
                  <option value="7d">7 days</option>
                  <option value="30d">30 days</option>
                  <option value="custom">Custom date</option>
                </select>
                <p class="field-hint" id="inv-access-hint">When the new account can no longer sign in. 24 hours, 7 days and 30 days are counted from registration.</p>
              </div>
              <div class="field hidden" id="inv-access-until-field">
                <label for="inv-access-until">Account access ends (local time)</label>
                <input class="input" id="inv-access-until" type="datetime-local" />
              </div>
              <div><button class="btn btn-primary" type="button" id="inv-create">Create invite link</button></div>
              <div class="field hidden" id="inv-result">
                <label for="inv-link">Invite link (shown once)</label>
                <input class="input mono" id="inv-link" readonly />
                <div><button class="btn btn-ghost btn-sm" type="button" id="inv-copy">Copy link</button></div>
              </div>
              <div class="stack-sm" id="inv-list"></div>
              <p class="field-hint" id="inv-status" role="status" aria-live="polite"></p>
            </div>
          </div>`:""}
          ${a?`
          <div class="card" id="team-card">
            <div class="card-header"><h2>Team accounts</h2></div>
            <div class="card-body stack-sm">
              <p class="field-hint">Set when an account stops being able to sign in. Expired accounts cannot sign in and are not offered for case assignment.</p>
              <div class="stack-sm" id="team-list"><p class="field-hint">Loading accounts...</p></div>
              <p class="field-hint" id="team-status" role="status" aria-live="polite"></p>
            </div>
          </div>`:""}
        </div>
      </div>`;let h=()=>{let l=e.querySelector("#passkey-support-badge"),y=e.querySelector("#passkey-list"),R=e.querySelector("#passkey-enroll");if(l&&(o.length?(l.textContent="Registered ("+o.length+")",l.className="badge badge-success"):t?f&&(l.textContent="None",l.className="badge badge-outline"):(l.textContent="Unsupported",l.className="badge badge-outline")),R&&(R.textContent=o.length?"Add another passkey":"Add passkey"),!!y){if(!f){y.innerHTML="";return}if(!o.length){y.innerHTML='<p class="field-hint">No passkeys registered for this account yet.</p>';return}y.innerHTML=O`
        ${o.map(x=>O`
        <div class="passkey-row" data-passkey-id="${x.id}">
          <div class="passkey-meta">
            <strong>${ot(x)}</strong>
            <span class="field-hint">Added ${x.created_at?s.formatDate(x.created_at):"-"} \u00b7 ${x.last_used_at?"last used "+s.timeAgo(x.last_used_at):"never used"}</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-remove-passkey="${x.id}" aria-label="Remove this passkey"${Z(n?' disabled title="Locked on the shared demo account."':"")}>${Z(s.icon("trash"))} Remove</button>
        </div>`)}`,y.querySelectorAll("[data-remove-passkey]").forEach(x=>x.addEventListener("click",()=>g(x.dataset.removePasskey)))}},b=async()=>{try{let l=await A("/api/v1/investigator/passkeys");o=l&&l.passkeys||[],f=!0,h()}catch(l){if(l.status===401){J();return}}},g=l=>{let{overlay:y,close:R}=s.openDialog(`
        <div class="dialog-header"><h2>Remove this passkey?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${s.icon("x")}</button></div>
        <div class="dialog-body"><p>This passkey will no longer sign in to your account. Your password still works as recovery.</p></div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-danger" id="pk-remove-confirm">${s.icon("trash")} Remove passkey</button>
        </div>`);y.querySelectorAll("[data-dlg-close]").forEach(x=>x.addEventListener("click",()=>R())),y.querySelector("#pk-remove-confirm").addEventListener("click",async()=>{R();try{await A("/api/v1/investigator/passkeys/"+encodeURIComponent(l),{method:"DELETE"}),s.toast("Passkey removed.","success"),await b()}catch(x){if(x.status===401){J();return}s.toast(s.errText(x,"Could not remove the passkey."),"error")}})},m=()=>{let l=e.querySelector("#recipient-key-badge"),y=e.querySelector("#recipient-key-register"),R=e.querySelector("#recipient-vault-recover");l&&(u?(l.textContent="Registered",l.className="badge badge-success"):(l.textContent="Not registered",l.className="badge badge-outline")),y&&!n&&(y.textContent=u?"Replace PQ keys":"Register PQ keys",y.className=u?"btn btn-danger":"btn btn-primary"),R&&(R.disabled=n||!k,!n&&u&&!k&&(R.title="This key was registered before recovery vaults existed."))},i=async()=>{try{let l=await A("/api/v1/investigator/keys/recipient");u=!!(l&&l.key),k=!!(l&&l.key&&l.key.has_recovery_vault),m()}catch(l){if(l.status===401){J();return}let y=e.querySelector("#recipient-key-badge");y&&(y.textContent="Unavailable",y.className="badge badge-outline")}},c=()=>{u=!0,m()};Ae=b;let _=e.querySelector("#passkey-enroll");_&&_.addEventListener("click",()=>Qe(_));let T=e.querySelector("#s-recipient-key-form");T&&T.addEventListener("submit",l=>l.preventDefault());let F=e.querySelector("#recipient-key-register");F&&F.addEventListener("click",()=>{if(n)return;let l=e.querySelector("#s-recipient-password");Le=l?l.value:"",u?Xe(F,c):He(F,!1,c)});let W=()=>{let{overlay:l,close:y}=s.openDialog(`
        <div class="dialog-header"><h2>Recover vault</h2><button class="btn-icon" data-dlg-close aria-label="Close">${s.icon("x")}</button></div>
        <div class="dialog-body stack-sm">
          <p>Enter your offline recovery key to open the stored recovery vault, then choose a new vault passphrase. Your private keys never leave this device.</p>
          <div class="field">
            <label for="rv-key">Offline recovery key</label>
            <textarea class="input mono" id="rv-key" rows="3" spellcheck="false" autocomplete="off" placeholder="xxxx-xxxx-xxxx-\u2026"></textarea>
          </div>
          <div class="field">
            <label for="rv-pass">New vault passphrase</label>
            <input class="input" id="rv-pass" type="password" autocomplete="new-password" />
          </div>
          <div class="field">
            <label for="rv-pass2">Repeat new vault passphrase</label>
            <input class="input" id="rv-pass2" type="password" autocomplete="new-password" />
          </div>
          <div class="alert alert-danger hidden" id="rv-error" role="alert"></div>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-primary" id="rv-submit">${s.icon("key")} Recover vault</button>
        </div>`);l.querySelectorAll("[data-dlg-close]").forEach(V=>V.addEventListener("click",()=>y()));let R=l.querySelector("#rv-error"),x=V=>{R&&(R.textContent=V,R.classList.toggle("hidden",!V))};l.querySelector("#rv-submit").addEventListener("click",async V=>{let X=V.currentTarget;x("");let C=window.VeilPQ;if(!C){x("The post-quantum module did not load. Reload the page.");return}let M=l.querySelector("#rv-key").value||"",Y=l.querySelector("#rv-pass").value||"",oe=l.querySelector("#rv-pass2").value||"";if(!M.trim()){x("Enter your offline recovery key.");return}if(Y.length<ne){x("The new vault passphrase must be at least "+ne+" characters.");return}if(Y!==oe){x("The two passphrases do not match.");return}s.setLoading(X,!0);let Q=null;try{let K=C.parseOfflineRecoveryKey(M),ee=await A("/api/v1/investigator/keys/recipient/recovery");if((ee&&ee.recovery_wrap_meta||{}).kdf!==C.RECOVERY_KDF)throw de("This build does not support how your recovery vault was wrapped.");let ae=C.deriveRecoveryWrapKey(K);C.wipe(K);let Se=await dt(ee.recovery_wrapped_key,ae,C.RECOVERY_AAD);Q=C.unpackPrivateSeeds(Se),C.wipe(Se);let Te=C.randomVaultSaltHex(),Ie=await C.deriveVaultWrapKey(Y,Te),fe=await Re(Ie,C.packPrivateSeeds({algorithm:C.RECIPIENT_ALGORITHM_V2,xwingSeed:Q.xwingSeed,dsaSeed:Q.dsaSeed}),C.VAULT_AAD);await A("/api/v1/investigator/keys/recipient/recover",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wrapped_private_key:fe,vault_wrap_meta:{version:1,kdf:C.VAULT_KDF,salt:Te,aad:C.VAULT_AAD}})}),y(),s.toast("Vault recovered. Use your new passphrase to open cases.","success")}catch(K){s.setLoading(X,!1),K&&K.security?x(K.message):K&&K.status===401?(y(),J()):K&&K.status===403?x("The shared demo account cannot recover a vault."):K&&K.status?x(s.errText(K,"The vault could not be recovered.")):x("That recovery key did not open the vault. Check it and try again.")}finally{Q&&Q.xwingSeed&&(C.wipe(Q.xwingSeed),C.wipe(Q.dsaSeed))}})},B=e.querySelector("#recipient-vault-recover");B&&B.addEventListener("click",()=>{n||W()});let q=e.querySelector("#inv-status"),d=l=>{q&&(q.textContent=l)},L=l=>{if(l.status==="active")return`Pending \xB7 link valid until ${s.formatDateTime(l.expires_at)}`;if(l.status==="expired")return`Link expired on ${s.formatDate(l.expires_at)}`;if(l.status==="used"){let y=l.used_by_username||"an account";return l.used_at?`Used by ${y} on ${s.formatDate(l.used_at)}`:`Used by ${y}`}return l.status==="revoked"?`Revoked on ${s.formatDate(l.revoked_at)}`:l.status||""},v=()=>{let l=e.querySelector("#inv-list");if(l){if(!$.length){l.innerHTML='<p class="field-hint">No invite links yet.</p>';return}l.innerHTML=O`${$.map(y=>O`
        <div class="row-between" data-invite="${y.invite_id}">
          <div class="passkey-meta">
            <strong>${_e(y.role)}</strong>
            <span class="field-hint">${L(y)}</span>
          </div>
          ${y.status==="active"?O`<button class="btn btn-ghost btn-sm" type="button" data-revoke-invite="${y.invite_id}">Revoke</button>`:""}
        </div>`)}`,l.querySelectorAll("[data-revoke-invite]").forEach(y=>y.addEventListener("click",async()=>{y.disabled=!0;try{await A("/api/v1/admin/invites/"+encodeURIComponent(y.dataset.revokeInvite),{method:"DELETE"}),s.toast("Invite revoked.","success"),await H()}catch(R){y.disabled=!1,s.toast(s.errText(R,"Could not revoke the invite."),"error")}}))}},H=async()=>{if(a)try{let l=await A("/api/v1/admin/invites");$=l&&l.invites||[],v()}catch(l){if(l.status===401){J();return}d(s.errText(l,"Invite list unavailable."))}},D=e.querySelector("#inv-access"),G=e.querySelector("#inv-access-until-field");D&&G&&D.addEventListener("change",()=>{G.classList.toggle("hidden",D.value!=="custom")});let z=e.querySelector("#inv-create");z&&z.addEventListener("click",async()=>{let l=e.querySelector("#inv-role").value,y=Number(e.querySelector("#inv-hours").value)||24,R=D?D.value:"none",x={role:l,expires_hours:y,account_access:R};if(d(""),R==="custom"){let V=e.querySelector("#inv-access-until"),X=V?V.value:"";if(!X){d("Pick the date and time account access ends.");return}let C=new Date(X);if(Number.isNaN(C.getTime())){d("Enter a valid date and time.");return}if(C.getTime()<=Date.now()){d("Pick an access end time in the future.");return}x.account_access_until=C.toISOString()}s.setLoading(z,!0);try{let V=await A("/api/v1/admin/invites",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(x)}),X=window.location.origin+(V.path||"#/register?invite="+V.token),C=e.querySelector("#inv-result"),M=e.querySelector("#inv-link");C&&C.classList.remove("hidden"),M&&(M.value=X,M.select()),d("Invite created. Copy the link now: it is shown once."),await H()}catch(V){d(s.errText(V,"Could not create the invite."))}finally{s.setLoading(z,!1)}});let S=e.querySelector("#inv-copy");S&&S.addEventListener("click",async()=>{let l=e.querySelector("#inv-link");if(!(!l||!l.value))try{await navigator.clipboard.writeText(l.value),s.toast("Invite link copied.","success")}catch{s.toast("Copy failed. Select the link and copy it by hand.","warning")}});let U=[],P=e.querySelector("#team-status"),N=l=>{P&&(P.textContent=l)},j=l=>l.is_demo?O`<span class="badge badge-outline">Demo</span>`:l.active?l.expired?O`<span class="badge badge-danger">Expired</span>`:O`<span class="badge badge-success">Active</span>`:O`<span class="badge badge-outline">Disabled</span>`,ie=l=>{let y=new Date(l);if(Number.isNaN(y.getTime()))return"";let R=x=>String(x).padStart(2,"0");return`${y.getFullYear()}-${R(y.getMonth()+1)}-${R(y.getDate())}T${R(y.getHours())}:${R(y.getMinutes())}`},ce=()=>{let l=e.querySelector("#team-list");if(l){if(!U.length){l.innerHTML='<p class="field-hint">No accounts found.</p>';return}l.innerHTML=O`${U.map(y=>{let R=!!(I&&y.investigator_id===I.investigator_id),x=y.is_owner?"No expiry":y.expired?`Expired on ${s.formatDate(y.expires_at)}`:y.expires_at?`access until ${s.formatDateTime(y.expires_at)}`:"No expiry",V=y.expires_at?"Change expiry":"Set expiry",X=y.is_demo?O`<span class="field-hint">Shared demo account</span>`:y.is_owner?O`<span class="field-hint">Owner · cannot expire</span>`:y.expired?O`<button class="btn btn-secondary btn-sm" type="button" data-restore-access="${y.investigator_id}">Restore access</button>`:R?O`<button class="btn btn-secondary btn-sm" type="button" disabled title="You cannot change your own expiry.">${V}</button>`:O`<button class="btn btn-secondary btn-sm" type="button" data-edit-expiry="${y.investigator_id}">${V}</button>`;return O`
          <div class="row-between" data-account-id="${y.investigator_id}">
            <div class="passkey-meta">
              <strong>${y.username||""}${R?O` <span class="badge badge-accent">(you)</span>`:""}</strong>
              <span class="field-hint">${_e(y.role)} · ${j(y)} · ${x}</span>
            </div>
            ${X}
          </div>`})}`,l.querySelectorAll("[data-edit-expiry]").forEach(y=>y.addEventListener("click",()=>{let R=U.find(x=>x.investigator_id===y.dataset.editExpiry);R&&he(R)})),l.querySelectorAll("[data-restore-access]").forEach(y=>y.addEventListener("click",()=>{let R=U.find(x=>x.investigator_id===y.dataset.restoreAccess);R&&$e(R)}))}},re=async()=>{if(a)try{let l=await A("/api/v1/admin/accounts");U=l&&l.accounts||[],N(""),ce()}catch(l){if(l.status===401){J();return}let y=e.querySelector("#team-list");y&&(y.innerHTML=""),N(s.errText(l,"Account list unavailable."))}},he=l=>{let y=l.expires_at?ie(l.expires_at):"",R=l.expires_at?"Change expiry":"Set expiry",{overlay:x,close:V}=s.openDialog(`
        <div class="dialog-header">
          <h2>${p(R)}</h2>
          <button class="btn-icon" type="button" data-dlg-close aria-label="Close">${s.icon("x")}</button>
        </div>
        <div class="dialog-body stack">
          <p class="field-hint">Set when <strong>${p(l.username||"")}</strong> stops being able to sign in. Times use your local timezone. A time in the past expires the account and signs it out immediately.</p>
          <div class="field">
            <label class="label" for="acct-expiry-input">Expires (local time)</label>
            <input class="input" type="datetime-local" id="acct-expiry-input" value="${p(y)}" />
          </div>
          <p class="field-hint" id="acct-expiry-error" role="alert"></p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" type="button" data-dlg-close>Cancel</button>
          ${l.expires_at?'<button class="btn btn-secondary" type="button" id="acct-expiry-clear">Remove expiry</button>':""}
          <button class="btn btn-primary" type="button" id="acct-expiry-save">${p(R)}</button>
        </div>`);x.querySelectorAll("[data-dlg-close]").forEach(Q=>Q.addEventListener("click",()=>V()));let X=x.querySelector("#acct-expiry-input"),C=x.querySelector("#acct-expiry-error"),M=x.querySelector("#acct-expiry-save"),Y=x.querySelector("#acct-expiry-clear"),oe="/api/v1/admin/accounts/"+encodeURIComponent(l.investigator_id);M&&M.addEventListener("click",async()=>{C&&(C.textContent="");let Q=X?X.value:"";if(!Q){C&&(C.textContent="Pick a date and time, or use Remove expiry.");return}let K=new Date(Q);if(Number.isNaN(K.getTime())){C&&(C.textContent="Enter a valid date and time.");return}s.setLoading(M,!0),Y&&(Y.disabled=!0);try{let ee=await A(oe,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({expires_at:K.toISOString()})});V(),s.toast(ee&&ee.expired?"Account expired. Sign-in is blocked and sessions are revoked.":"Account expiry saved.","success"),await re()}catch(ee){if(ee.status===401){V(),J();return}s.setLoading(M,!1),Y&&(Y.disabled=!1),C&&(C.textContent=s.errText(ee,"Couldn't save the expiry."))}}),Y&&Y.addEventListener("click",async()=>{C&&(C.textContent=""),s.setLoading(Y,!0),M&&(M.disabled=!0);try{await A(oe,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({expires_at:null})}),V(),s.toast("Expiry removed.","success"),await re()}catch(Q){if(Q.status===401){V(),J();return}s.setLoading(Y,!1),M&&(M.disabled=!1),C&&(C.textContent=s.errText(Q,"Couldn't clear the expiry."))}})},$e=l=>{let{overlay:y,close:R}=s.openDialog(`
        <div class="dialog-header">
          <h2>Restore access</h2>
          <button class="btn-icon" type="button" data-dlg-close aria-label="Close">${s.icon("x")}</button>
        </div>
        <div class="dialog-body stack">
          <p class="field-hint">Restore access for <strong>${p(l.username||"")}</strong>? This account is expired and cannot sign in. Choose when access should end, then confirm.</p>
          <div class="field">
            <label class="label" for="acct-restore-choice">Access when restored</label>
            <select class="select" id="acct-restore-choice">
              <option value="none" selected>No expiry</option>
              <option value="24h">24 hours from now</option>
              <option value="7d">7 days from now</option>
              <option value="30d">30 days from now</option>
              <option value="custom">Custom date</option>
            </select>
          </div>
          <div class="field hidden" id="acct-restore-custom-field">
            <label class="label" for="acct-restore-custom">Access ends (local time)</label>
            <input class="input" type="datetime-local" id="acct-restore-custom" />
          </div>
          <label class="check" for="acct-restore-confirm"><input type="checkbox" id="acct-restore-confirm" /><span class="check-text">I understand this account can sign in again.</span></label>
          <p class="field-hint" id="acct-restore-error" role="alert"></p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" type="button" data-dlg-close>Cancel</button>
          <button class="btn btn-primary" type="button" id="acct-restore-save">Restore access</button>
        </div>`);y.querySelectorAll("[data-dlg-close]").forEach(K=>K.addEventListener("click",()=>R()));let x=y.querySelector("#acct-restore-choice"),V=y.querySelector("#acct-restore-custom-field"),X=y.querySelector("#acct-restore-custom"),C=y.querySelector("#acct-restore-confirm"),M=y.querySelector("#acct-restore-error"),Y=y.querySelector("#acct-restore-save");x&&V&&x.addEventListener("change",()=>{V.classList.toggle("hidden",x.value!=="custom")});let oe="/api/v1/admin/accounts/"+encodeURIComponent(l.investigator_id),Q={"24h":24,"7d":168,"30d":720};Y&&Y.addEventListener("click",async()=>{if(M&&(M.textContent=""),!C||!C.checked){M&&(M.textContent="Tick the confirmation box to restore access.");return}let K=x?x.value:"none",ee=null;if(K==="custom"){let se=X?X.value:"";if(!se){M&&(M.textContent="Pick a date and time.");return}let ae=new Date(se);if(Number.isNaN(ae.getTime())){M&&(M.textContent="Pick a date and time.");return}if(ae.getTime()<=Date.now()){M&&(M.textContent="Pick an access end time in the future.");return}ee=ae.toISOString()}else Q[K]&&(ee=new Date(Date.now()+Q[K]*3600*1e3).toISOString());s.setLoading(Y,!0);try{await A(oe,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({expires_at:ee})}),R(),s.toast("Access restored. The account can sign in again.","success"),await re()}catch(se){if(se.status===401){R(),J();return}s.setLoading(Y,!1),M&&(M.textContent=s.errText(se,"Couldn't restore access."))}})};h(),await Promise.all([b(),i(),H(),re()])}return{renderLogin:ct,renderRegister:vt,renderShell:gt,renderPage:Be}})();
