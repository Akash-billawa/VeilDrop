import{a as Ue,b as Ls,c as As}from"./chunk-CRV3KNTO.js";var Rs=Ue(Ls());var Is=Ue(As());window.VeilInvestigator=(()=>{let t=window.VeilUI,E=window.VeilCrypto,{html:N,raw:V}=window.VeilHTML,Ne="",be="veildrop-investigator",I=null;function Be(e){let s={expires_at:e.expires_at,investigator_id:e.investigator_id,role:e.role,username:e.username,is_demo:!!e.is_demo};try{sessionStorage.setItem(be,JSON.stringify(s))}catch{}}function $e(){try{return JSON.parse(sessionStorage.getItem(be)||"null")}catch{return null}}async function q(e,s={}){let n=Object.assign({},s.headers||{}),a=await fetch(Ne+e,Object.assign({},s,{headers:n,credentials:"same-origin"})),r=null;try{r=await a.json()}catch{}if(!a.ok){let o=new Error(r&&r.detail||"HTTP "+a.status);throw o.status=a.status,o.detail=r&&r.detail,o}return r}function K(){I=null;try{sessionStorage.removeItem(be)}catch{}window.location.hash="#/investigator/login"}function de(e){let s=String(e||"").replace(/-/g,"+").replace(/_/g,"/"),n=s+"=".repeat((4-s.length%4)%4),a=atob(n),r=new Uint8Array(a.length);for(let o=0;o<a.length;o++)r[o]=a.charCodeAt(o);return r}function W(e){let s=new Uint8Array(e),n="";return s.forEach(a=>{n+=String.fromCharCode(a)}),btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function pe(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function Se(e,s){let n=Object.assign({},e,{challenge:de(e.challenge)});return s?(e.user&&(n.user=Object.assign({},e.user,{id:de(e.user.id)})),n.excludeCredentials=(e.excludeCredentials||[]).map(a=>Object.assign({},a,{id:de(a.id)}))):n.allowCredentials=(e.allowCredentials||[]).map(a=>Object.assign({},a,{id:de(a.id)})),n}function Te(e){if(e&&typeof e.toJSON=="function")try{return e.toJSON()}catch{}let s=null;try{s=e.getTransports?e.getTransports():null}catch{}let n={clientDataJSON:W(e.response.clientDataJSON)};return e.response.attestationObject&&(n.attestationObject=W(e.response.attestationObject)),e.response.authenticatorData&&(n.authenticatorData=W(e.response.authenticatorData)),e.response.signature&&(n.signature=W(e.response.signature)),n.userHandle=e.response.userHandle?W(e.response.userHandle):null,{id:e.id||W(e.rawId),rawId:W(e.rawId),type:e.type,transports:s,response:n}}function he(e){I={expires_at:e.expires_at,investigator_id:e.investigator_id,role:e.role,username:e.username,is_demo:!!e.is_demo},Be(I),window.location.hash="#/investigator/overview"}async function Ve(e){if(!pe()){t.toast("This browser does not support passkeys. Use password sign-in.","error");return}t.setLoading(e,!0);try{let s=await q("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),n=await navigator.credentials.get({publicKey:Se(s,!1)});if(!n)throw new Error("Passkey sign-in was cancelled.");let a=await q("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:Te(n)})});he(a)}catch(s){t.setLoading(e,!1),t.toast(t.errText(s,"Passkey sign-in failed. Use password sign-in."),"error")}}async function je(e){let s=document.querySelector("#passkey-status"),n=a=>{s&&(s.textContent=a)};if(I&&I.is_demo){n("Locked on the shared demo account.");return}if(!pe()){n("This browser does not support passkeys.");return}t.setLoading(e,!0);try{let a=await q("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),r=await navigator.credentials.create({publicKey:Se(a,!0)});if(!r)throw new Error("Passkey setup was cancelled.");await q("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:Te(r)})}),n("Passkey added. You can sign in with it next time. Your password still works as recovery."),t.toast("Passkey added.","success"),typeof me=="function"&&await me()}catch(a){n("Passkey setup failed. You can try again."),t.toast(t.errText(a,"Passkey setup failed."),"error")}finally{t.setLoading(e,!1)}}function Ke(e,s){let{overlay:n,close:a}=t.openDialog(`
      <div class="dialog-header"><h2>Replace your PQ keys?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
      <div class="dialog-body stack-sm">
        <p>Your current recipient key is retired. Cases already sealed to it can only be opened with the recovery seed you saved when you registered it.</p>
        <p>A new key pair is generated on this device and signed by the org root.</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-ghost" data-dlg-close>Cancel</button>
        <button class="btn btn-danger" id="rk-replace-confirm">${t.icon("alert")} Replace PQ keys</button>
      </div>`);n.querySelectorAll("[data-dlg-close]").forEach(r=>r.addEventListener("click",()=>a())),n.querySelector("#rk-replace-confirm").addEventListener("click",()=>{a(),Ce(e,!0,s)})}async function Ce(e,s,n){let a=document.querySelector("#recipient-key-status"),r=u=>{a&&(a.textContent=u)};if(I&&I.is_demo){r("Locked on the shared demo account.");return}let o=window.VeilPQ,y=window.VeilCrypto;if(!o||!y){r("Post-quantum module unavailable.");return}if(!fe){r("Enter your password to wrap your private keys.");return}t.setLoading(e,!0);try{let u=await fetch("/api/v1/config"),k=u.ok?await u.json():{},$=o.generateRecipientKeyMaterial(o.RECIPIENT_ALGORITHM_V2),w=await o.deriveSecretWrapKey(fe,k.case_code_salt||"",I.investigator_id),g=await y.aesGcmEncrypt(w,o.packPrivateSeeds($),y.toBytes("veildrop-recipient-seeds|v1")),p=y.bytesToHex(ve(ve(g.nonce,g.ciphertext),g.tag)),d=await q("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:y.bytesToHex($.kemPublicKey),mldsa_public_key:y.bytesToHex($.dsaPublicKey),x25519_public_key:y.bytesToHex($.xPublicKey),wrapped_private_key:p,algorithm:$.algorithm,replace_existing:!!s})});r("Registered. The org root signed your public keys ("+(d.algorithm||"")+")."),t.toast(s?"Recipient PQ keys replaced.":"Recipient PQ keys registered.","success"),typeof n=="function"&&n()}catch(u){if(u.status===401){K();return}if(u.status===409){r(t.errText(u,"A recipient key is already registered.")),t.toast(t.errText(u,"A recipient key is already registered."),"warning"),typeof n=="function"&&n();return}r("Registration failed. "+t.errText(u,"Try again.")),t.toast(t.errText(u,"Recipient key registration failed."),"error")}finally{t.setLoading(e,!1)}}function ve(e,s){let n=new Uint8Array(e.length+s.length);return n.set(e,0),n.set(s,e.length),n}function ee(e){let s=new Error(e);return s.security=!0,s}let fe="",me=null;function se(e){return e>=1024*1024?(e/(1024*1024)).toFixed(1)+" MB":e>=1024?Math.round(e/1024)+" KB":(e||0)+" B"}function Ee(e){return!e||e==="application/octet-stream"?"File":e.includes("pdf")?"PDF":e.includes("spreadsheet")||e.includes("excel")||e.includes("csv")?"Spreadsheet":e.includes("image")?"Image":e.includes("zip")||e.includes("archive")?"Archive":e.includes("json")||e.includes("text")?"Text":e.split("/").pop().toUpperCase()}function Ye(e){return!e||!e.status?"The vault could not be reached. Check your connection and try again.":e.status===401||e.status===403?"That handle and password don't match.":e.status===429?"Too many attempts. Wait a moment and try again.":e.status===400||e.status===422?"Check your handle and password and try again.":e.status>=500?"The vault had a problem. Try again in a moment.":"Sign-in failed. Try again."}let Fe={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function te(e){return Fe[e]||e||"Unknown"}function ue(e){return e==="open"||e==="under_review"?"badge-success":e==="closed"||e==="expired"?"badge-outline":"badge-info"}let Ge={investigator:"Investigator",senior_investigator:"Senior investigator",security_admin:"Security admin"};function Le(e){return Ge[e]||e||"Investigator"}function ae(e){return e.reporter_meta&&e.reporter_meta.category||"Uncategorized"}let We=["security_admin"];function Ae(){return!!I&&We.includes(I.role)}function ze(e){return e.envelope_known?e.envelope?"Sealed":e.envelope_any?"Not sealed to you":"None issued":'<span title="Not reported by the case listing">-</span>'}function Je(e){let s=Number(e&&e.memory_cost)||0,n=s>=1024?Math.round(s/1024)+" MiB":s+" KiB";return"argon2id \xB7 t="+(e?e.time_cost:"?")+" m="+n+" p="+(e?e.parallelism:"?")}let Qe={1:"hpke-dhkem-x25519-hkdf-sha256-aes256gcm",2:"hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm"};function Xe(e){let s=(e&&e.transports?e.transports:[]).filter(Boolean).join(", ");return"Device passkey"+(s?" ("+s+")":"")}function c(e){return t.esc(e)}function Y(e,s,n){let a=/Couldn't/i.test(s)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${e}</div><h2>${s}</h2><p>${n}</p>${a}</section>`}let Re=!1;function Ze(){Re||(Re=!0,document.addEventListener("click",e=>{e.target.closest("[data-retry]")&&window.location.reload()}))}function es(e){I=$e();let s=window.VeilConfig||{},n=s.demoViewer&&s.demoViewer.username&&s.demoViewer.password?s.demoViewer:null;e.innerHTML=`
      <div class="site inv-login">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <nav class="nav-actions" aria-label="Primary">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${t.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
              <a class="btn btn-ghost" href="#/">Back to home</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">
          <div class="container narrow">
            <div class="auth-card card card-pad">
              <span class="login-icon">${t.icon("shield")}</span>
              <h1>Investigator sign-in</h1>
              <p class="auth-sub">Use your recovery password, or a passkey on this device. Sessions expire automatically per policy.</p>
              <div class="alert alert-info alert-spaced">
                <span class="icon">${t.icon("info")}</span>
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
                    <button class="btn-icon" type="button" data-secret-toggle="i-password" aria-label="Show password">${t.icon("eye")}</button>
                  </div>
                  <p class="field-error" id="i-password-error"></p>
                </div>
                <div class="alert alert-danger alert-spaced hidden" id="login-error" role="alert">
                  <span class="icon">${t.icon("alert")}</span>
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
                  <div class="mono">${c(n.username)}</div>
                </div>
                <div class="field">
                  <span class="field-hint">Password</span>
                  <div class="mono">${c(n.password)}</div>
                </div>
              </section>`:""}
          </div>
        </main>
      </div>`,t.secretToggles(e);let a=e.querySelector("#login-form"),r=a.querySelector("#i-username"),o=a.querySelector("#i-password"),y=a.querySelector('button[type="submit"]'),u=e.querySelector("#login-error"),k=e.querySelector("#login-error-text"),$=f=>{f.closest(".field").classList.remove("invalid"),f.setAttribute("aria-invalid","false");let i=f.closest(".field").querySelector(".field-error");i&&(i.textContent="")},w=(f,i)=>{f.closest(".field").classList.add("invalid"),f.setAttribute("aria-invalid","true");let l=f.closest(".field").querySelector(".field-error");l&&(l.textContent=i)},g=()=>{u&&u.classList.add("hidden"),k&&(k.textContent="")},p=f=>{u&&k&&(k.textContent=f,u.classList.remove("hidden")),t.toast(f,"error")};[r,o].forEach(f=>f.addEventListener("input",()=>{$(f),g()})),a.addEventListener("submit",async f=>{f.preventDefault();let i=r.value.trim().toLowerCase(),l=o.value.trim();$(r),$(o),g();let S=!0,T=null;if(i||(w(r,"Enter your handle."),T=r,S=!1),l||(w(o,"Enter your recovery password."),T=T||o,S=!1),!S){T&&T.focus();return}t.setLoading(y,!0),y.textContent="Signing in\u2026";try{let U=await q("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:i,password:l})});he(U)}catch(U){t.setLoading(y,!1),y.textContent="Sign in",p(Ye(U))}});let d=e.querySelector("#passkey-login");if(d&&d.addEventListener("click",()=>Ve(d)),!pe()&&d){d.disabled=!0;let f=e.querySelector("#passkey-hint");f&&(f.textContent="This browser has no passkey support. Use password sign-in.")}}let G=12;async function we(e,s,n){let a=window.VeilCrypto,r=await a.aesGcmEncrypt(e,s,a.toBytes(n));return a.bytesToHex(ve(ve(r.nonce,r.ciphertext),r.tag))}async function ss(e,s,n){let a=window.VeilCrypto,r=a.hexToBytes(e);if(r.length<28)throw new Error("wrapped blob is too short");return a.aesGcmDecrypt(s,r.slice(12,r.length-16),r.slice(0,12),r.slice(r.length-16),a.toBytes(n))}function ts(e,s){let n=new Blob([s+`
`],{type:"text/plain"}),a=URL.createObjectURL(n),r=document.createElement("a");r.href=a,r.download=e,document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(a),1e3)}async function as(e,s){let n=s&&s.query||{},a=String(n.invite||"");if(a)try{window.history.replaceState(null,"",window.location.pathname+window.location.search+"#/register")}catch{}let r=await q("/api/v1/config").catch(()=>({})),o=String(r&&r.registration_mode||"invite");if(o==="closed"){e.innerHTML=V(`
        <div class="site inv-login">
          <main class="site-main" id="main" tabindex="-1">
            <div class="container narrow">
              <div class="auth-card card card-pad">
                <span class="login-icon">${t.icon("lock")}</span>
                <h1>Registration is closed</h1>
                <p class="auth-sub">This deployment does not accept new accounts. Ask the security admin for access.</p>
                <a class="btn btn-primary btn-block" href="#/investigator/login">Go to sign-in</a>
              </div>
            </div>
          </main>
        </div>`);return}e.innerHTML=V(`
      <div class="site inv-login">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <nav class="nav-actions" aria-label="Primary">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${t.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
              <a class="btn btn-ghost" href="#/investigator/login">Sign in</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">
          <div class="container narrow">
            <div class="auth-card card card-pad">
              <span class="login-icon">${t.icon("shield")}</span>
              <h1>Create an account</h1>
              <p class="auth-sub">${o==="invite"?"Registration needs a single-use invite from the security admin.":"This deployment allows open registration. New accounts are plain investigators."}</p>
              <form id="register-form" novalidate>
                ${o==="invite"?`
                <div class="field">
                  <label for="reg-invite">Invite token</label>
                  <input class="input mono" id="reg-invite" type="text" autocomplete="off" spellcheck="false" value="${c(a)}" aria-describedby="reg-invite-hint" />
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
                    <button class="btn-icon" type="button" data-secret-toggle="reg-password" aria-label="Show password">${t.icon("eye")}</button>
                  </div>
                  <input class="input" id="reg-password2" type="password" autocomplete="new-password" placeholder="Repeat password" aria-label="Repeat sign-in password" />
                  <p class="field-hint" id="reg-password-hint">At least ${G} characters. Used only to sign in.</p>
                </div>
                <div class="field">
                  <label for="reg-passphrase">Vault passphrase</label>
                  <div class="secret-input">
                    <input class="input" id="reg-passphrase" type="password" autocomplete="new-password" aria-describedby="reg-passphrase-hint" />
                    <button class="btn-icon" type="button" data-secret-toggle="reg-passphrase" aria-label="Show vault passphrase">${t.icon("eye")}</button>
                  </div>
                  <input class="input" id="reg-passphrase2" type="password" autocomplete="new-password" placeholder="Repeat vault passphrase" aria-label="Repeat vault passphrase" />
                  <p class="field-hint" id="reg-passphrase-hint">Separate from your password. It unlocks your private keys on this device and never leaves the browser. At least ${G} characters.</p>
                </div>
                <div class="field">
                  <label for="reg-recovery-value">Offline recovery key</label>
                  <div class="row-tight">
                    <button class="btn btn-secondary" type="button" id="reg-recovery-generate">${t.icon("key")} Generate recovery key</button>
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
                  <span class="icon">${t.icon("alert")}</span>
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
      </div>`),t.secretToggles(e);let y=e.querySelector("#register-form"),u=e.querySelector("#reg-invite"),k=e.querySelector("#reg-username"),$=e.querySelector("#reg-password"),w=e.querySelector("#reg-password2"),g=e.querySelector("#reg-passphrase"),p=e.querySelector("#reg-passphrase2"),d=e.querySelector("#reg-recovery-value"),f=e.querySelector("#reg-recovery-copy"),i=e.querySelector("#reg-recovery-download"),l=e.querySelector("#reg-recovery-confirm"),S=e.querySelector("#reg-submit"),T=e.querySelector("#reg-error"),U=e.querySelector("#reg-error-text"),R=e.querySelector("#reg-status"),L="",_=m=>{T&&U&&(U.textContent=m,T.classList.remove("hidden")),t.toast(m,"error")},h=()=>{T&&T.classList.add("hidden")},P=()=>{S&&(S.disabled=!(L&&l&&l.checked))};e.querySelector("#reg-recovery-generate").addEventListener("click",()=>{let m=window.VeilPQ;if(!m){_("The post-quantum module did not load. Reload the page.");return}L=m.generateOfflineRecoveryKey().formatted,d&&(d.textContent=L),f&&(f.disabled=!1),i&&(i.disabled=!1),l&&(l.checked=!1),P(),R&&(R.textContent="Recovery key generated. Save it before you continue.")}),f&&f.addEventListener("click",async()=>{if(L)try{await navigator.clipboard.writeText(L),t.toast("Recovery key copied.","success")}catch{t.toast("Copy failed. Select the key and copy it by hand.","warning")}}),i&&i.addEventListener("click",()=>{L&&ts("veildrop-recovery-key.txt",`VeilDrop offline recovery key

`+L+`

Keep this file offline. It opens your vault if you forget the vault passphrase.
`)}),l&&l.addEventListener("change",P),[k,$,w,g,p,u].forEach(m=>{m&&m.addEventListener("input",h)}),y&&y.addEventListener("submit",m=>m.preventDefault()),S&&S.addEventListener("click",async()=>{h();let m=window.VeilPQ,O=window.VeilCrypto;if(!m||!O){_("The post-quantum module did not load. Reload the page.");return}let D=(k.value||"").trim(),B=$.value||"",b=g.value||"",v=u?(u.value||"").trim():"";if(!D){_("Enter a handle."),k.focus();return}if(B.length<G){_("The sign-in password must be at least "+G+" characters."),$.focus();return}if(B!==w.value){_("The two passwords do not match."),w.focus();return}if(b.length<G){_("The vault passphrase must be at least "+G+" characters."),g.focus();return}if(b!==p.value){_("The two vault passphrases do not match."),p.focus();return}if(o==="invite"&&!v){_("Enter the invite token from your invite link.");return}if(!L){_("Generate and save an offline recovery key first.");return}if(!l.checked){_("Confirm that you saved the offline recovery key.");return}t.setLoading(S,!0),S.textContent="Creating account\u2026";let C=null,x=null;try{C=m.generateRecipientKeyMaterial(m.RECIPIENT_ALGORITHM_V2),m.selfTestRecipientKey(C),x=m.packPrivateSeeds(C);let A=m.randomVaultSaltHex(),H=await m.deriveVaultWrapKey(b,A),M=await we(H,x,m.VAULT_AAD),z=m.parseOfflineRecoveryKey(L),J=m.deriveRecoveryWrapKey(z),re=await we(J,x,m.RECOVERY_AAD);m.wipe(z);let F=await q("/api/v1/investigator/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:D,password:B,invite_token:v,mlkem_public_key:O.bytesToHex(C.kemPublicKey),mldsa_public_key:O.bytesToHex(C.dsaPublicKey),x25519_public_key:O.bytesToHex(C.xPublicKey),wrapped_private_key:M,vault_wrap_meta:{version:1,kdf:m.VAULT_KDF,salt:A,aad:m.VAULT_AAD},recovery_wrapped_key:re,recovery_wrap_meta:{version:1,kdf:m.RECOVERY_KDF,aad:m.RECOVERY_AAD},algorithm:C.algorithm})});L="",he(F)}catch(A){t.setLoading(S,!1),S.textContent="Create account",A&&A.status===409?_("That handle is already taken. Pick another one."):A&&A.status===403?_("Registration is closed on this deployment."):A&&(A.status===400||A.status===422)?_(t.errText(A,"Check the form and try again.")):_(t.errText(A,"The account could not be created. Try again."))}finally{x&&m.wipe(x),C&&(m.wipe(C.xwingSeed),m.wipe(C.dsaSeed))}}),P()}let ns={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function is(e,s,n){if(I=$e(),!I){window.location.hash="#/investigator/login";return}let a=(I.username||"").split(/[.\-_\s]+/).filter(Boolean).map(i=>i[0]).join("").toUpperCase().slice(0,2)||"IN";e.innerHTML=`
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(ns).map(([i,l])=>`
              <a class="nav-item ${i===s?"active":""}" href="#/investigator/${i}"${i===s?' aria-current="page"':""}>
                ${t.icon(l.icon)} <span>${l.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${c(a)}</span>
            <div>
              <div class="t-sm t-semibold">${c(I.username||"Investigator")}</div>
              <div class="t-xs muted">${c((I.role||"investigator").replace(/_/g," ")+(I.is_demo?" \xB7 demo, read-only":""))}</div>
            </div>
            <button class="btn-icon" data-logout aria-label="Sign out" title="Sign out">${t.icon("logout")}</button>
          </div>
        </aside>

        <div class="main">
          <header class="topbar">
            <button class="btn-icon mobile-menu" data-menu-toggle aria-label="Open navigation menu" aria-controls="investigator-sidebar" aria-expanded="false">${t.icon("menu")}</button>
            <button class="btn-icon search-toggle" type="button" data-search-toggle aria-label="Search cases" aria-controls="investigator-search-panel" aria-expanded="false">${t.icon("search")}</button>
            <div class="search-input topbar-search" id="investigator-search-panel">
              ${t.icon("search")}
              <input class="input" type="search" name="case-search" placeholder="Filter cases by ID, title, or category." aria-label="Filter cases" aria-controls="page-host" data-search autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-form-type="other" />
            </div>
            <span class="search-count" data-search-count id="investigator-search-count" role="status" aria-live="polite"></span>
            <div class="flex-1"></div>
            <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${t.themeIcon(window.VeilTheme?window.VeilTheme.current():"light")}</button>
          </header>
          <main class="app-main" id="main" tabindex="-1"><div id="page-host"></div></main>
        </div>
      </div>`,e.querySelector("[data-logout]").addEventListener("click",()=>{q("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),K()});let r=e.querySelector(".sidebar"),o=e.querySelector(".sidebar-backdrop"),y=e.querySelector("[data-menu-toggle]"),u=({restoreFocus:i=!1}={})=>{r.classList.remove("open"),o.classList.remove("open"),y.setAttribute("aria-expanded","false"),i&&y.focus()};y.addEventListener("click",()=>{let i=!r.classList.contains("open");if(r.classList.toggle("open",i),o.classList.toggle("open",i),y.setAttribute("aria-expanded",String(i)),i){let l=r.querySelector(".nav-item");l&&l.focus()}}),e.querySelectorAll("[data-sidebar-close], .nav-item").forEach(i=>i.addEventListener("click",()=>u())),r.addEventListener("keydown",i=>{i.key==="Escape"&&r.classList.contains("open")&&(i.preventDefault(),u({restoreFocus:!0}))}),Ze();let k=e.querySelector("[data-search]"),$=e.querySelector("[data-search-count]"),w=e.querySelector("[data-search-toggle]"),g=e.querySelector(".topbar"),p=e.querySelector("#page-host"),d=()=>{let i=k.value.trim(),l=i.toLowerCase(),S=Array.from(p.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),T=(h,P)=>h.dataset.caseId||h.dataset.href||h.getAttribute("href")||"row-"+P,U=new Set(S.map((h,P)=>T(h,P))).size,R=new Set;S.forEach((h,P)=>{let m=!l||h.textContent.toLowerCase().includes(l);h.hidden=!m,m&&R.add(T(h,P))});let L=R.size,_=p.querySelector(".search-empty");l&&S.length&&L===0?_||(_=document.createElement("div"),_.className="empty search-empty",_.innerHTML=N`<div class="empty-icon">${V(t.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${i}”. Clear the filter to see all cases.</p>`,p.appendChild(_)):_&&_.remove(),l&&S.length?($.textContent=L+" of "+U+" cases",$.classList.add("show")):($.textContent="",$.classList.remove("show"))},f=({restoreFocus:i=!1}={})=>{g.classList.remove("search-open"),w.setAttribute("aria-expanded","false"),k.value="",d(),i&&w.focus()};k.addEventListener("input",d),k.addEventListener("keydown",i=>{i.key==="Escape"&&g.classList.contains("search-open")&&(i.preventDefault(),f({restoreFocus:!0}))}),w&&w.addEventListener("click",()=>{let i=!g.classList.contains("search-open");g.classList.toggle("search-open",i),w.setAttribute("aria-expanded",String(i)),i?k.focus():f()}),new MutationObserver(d).observe(p,{childList:!0,subtree:!0}),q("/api/v1/investigator/session").catch(i=>{i.status===401&&(K(),t.toast("Your session expired. Sign in again.","warning"))}),qe(e,s,n)}function qe(e,s,n){let a=e.querySelector("#page-host");s==="overview"?rs(a):s==="cases"?ls(a):s==="critical"?ds(a):s==="case"?Oe(a,n):s==="security"?fs(a):s==="audit"?ms(a):s==="settings"&&ws(a)}function ke(e){e.querySelectorAll("[data-href]").forEach(s=>s.addEventListener("click",n=>{let a=n.target.closest("[data-href]");a&&(n.target.closest("button")||n.target.closest("a")||n.target.closest("input")||a.dataset.href.startsWith("http")||(window.location.hash=a.dataset.href))}))}async function rs(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=((await q("/api/v1/investigator/cases")).cases||[]).filter(f=>f.case_id)}catch(d){if(d.status===401){K();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${Y(t.icon("alert"),"Couldn't load cases",c(t.errText(d,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=s.filter(d=>d.status!=="closed"&&d.status!=="expired"),a=n.filter(d=>d.status==="waiting"),r=Date.now(),o=n.filter(d=>d.expires_at&&new Date(d.expires_at).getTime()-r<=7*864e5),y=s.filter(d=>d.status==="closed"||d.status==="expired"),u=s.filter(d=>d.status!=="expired").slice().sort((d,f)=>new Date(f.created_at)-new Date(d.created_at)).slice(0,4),k=n.filter(d=>d.expires_at).sort((d,f)=>new Date(d.expires_at)-new Date(f.expires_at)).slice(0,4),$=new Date().getHours(),w=$<12?"Good morning":$<18?"Good afternoon":"Good evening",g=I.username||"Investigator",p=d=>`
      <a class="case-row" href="#/investigator/case/${encodeURIComponent(d.case_id)}" data-case-id="${c(d.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${ue(d.status)}"><span class="dot"></span> ${c(te(d.status))}</span>
            <span class="badge badge-outline mono">${c(d.case_id)}</span>
          </div>
          <div class="case-title">${c(ae(d))}</div>
          <div class="case-meta-line">${d.expires_at?"Expires "+t.timeAgo(d.expires_at):"No expiry"} \xB7 ${c(d.permission||"read")} access</div>
        </div>
      </a>`;e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${w}, ${c(g)}</h1>
            <p class="page-sub">${t.formatDate(new Date)} \xB7 ${n.length} active case${n.length===1?"":"s"} assigned to you</p>
          </div>
          <div class="row">
            <button class="btn btn-secondary" data-go="/investigator/cases">${t.icon("file")} All cases</button>
          </div>
        </div>

        <div class="grid g4 metric-grid">
          <div class="card metric"><span class="metric-label">Active cases</span><span class="metric-value">${n.length}</span><span class="metric-delta">Assigned to you</span></div>
          <div class="card metric"><span class="metric-label">Awaiting action</span><span class="metric-value">${a.length}</span><span class="metric-delta">Status: waiting</span></div>
          <div class="card metric"><span class="metric-label">Expiring \u2264 7 days</span><span class="metric-value">${o.length}</span><span class="metric-delta">Review before retention</span></div>
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${y.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Recently created</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${u.length?u.map(p).join(""):Y(t.icon("file"),"No cases yet","Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Expiring soonest</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${k.length?k.map(p).join(""):Y(t.icon("clock"),"Nothing expiring","Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`,ke(e)}let os=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],ne=6;async function ls(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s,n=Ae();try{if(n)try{s=((await q("/api/v1/admin/cases")).cases||[]).filter(l=>l.case_id).map(l=>({...l,envelope_known:l.envelope_known===!0}))}catch(i){if(i.status!==403)throw i;n=!1}n||(s=((await q("/api/v1/investigator/cases")).cases||[]).filter(l=>l.case_id).map(l=>({...l,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(i){if(i.status===401){K();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${Y(t.icon("alert"),"Couldn't load cases",c(t.errText(i,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let a="active",r="all",o="created",y="desc",u=1,k=[...new Set(s.map(i=>ae(i)))].sort(),$=i=>!(Number(i.assignment_count)>0||i.is_assigned),w=()=>{let i=s.slice();a==="active"&&(i=i.filter(h=>h.status!=="closed"&&h.status!=="expired")),a==="resolved"&&(i=i.filter(h=>h.status==="closed"||h.status==="expired")),a==="unassigned"&&(i=i.filter($)),r!=="all"&&(i=i.filter(h=>ae(h)===r)),i.sort((h,P)=>{let m=o==="created"?"created_at":"expires_at",O=h[m]?new Date(h[m]).getTime():null,D=P[m]?new Date(P[m]).getTime():null;return O===null&&D===null?0:O===null?1:D===null?-1:y==="asc"?O-D:D-O});let l=Math.max(1,Math.ceil(i.length/ne));u=Math.min(u,l);let S=i.slice((u-1)*ne,u*ne),T=e.querySelector("#cases-tbody"),U=y==="asc"?"\u25B2":"\u25BC";e.querySelectorAll(".th-sort").forEach(h=>{let P=h.dataset.sort===o;h.classList.toggle("sorted",P),h.querySelector(".sort-arrow").textContent=P?U:"";let m=h.closest("th");m&&m.setAttribute("aria-sort",P?y==="asc"?"ascending":"descending":"none")});let R={all:s.length,active:s.filter(h=>h.status!=="closed"&&h.status!=="expired").length,resolved:s.filter(h=>h.status==="closed"||h.status==="expired").length,unassigned:s.filter($).length};e.querySelectorAll(".tab").forEach(h=>{let P=h.dataset.tab===a;h.setAttribute("aria-selected",String(P)),h.tabIndex=P?0:-1;let m=h.querySelector(".tab-count");m&&(m.textContent=R[h.dataset.tab])});let L=e.querySelector("#cases-panel");L&&L.setAttribute("aria-labelledby","cases-tab-"+a);let _=e.querySelector(".page-head .page-sub");if(_&&(_.textContent=`${R.active} active \xB7 ${R.resolved} closed or expired`),e.querySelector(".pagination-info").textContent=`${i.length?(u-1)*ne+1:0}\u2013${Math.min(u*ne,i.length)} of ${i.length}`,e.querySelector("#page-prev").disabled=u<=1,e.querySelector("#page-next").disabled=u>=l,!S.length){T.innerHTML=N`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${V(t.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;return}T.innerHTML=S.map(h=>`
        <tr data-href="/investigator/case/${encodeURIComponent(h.case_id)}" data-case-id="${c(h.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${c(ae(h))}</div>
            <div class="mono muted">${c(h.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${ue(h.status)}"><span class="dot"></span> ${c(te(h.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${c(h.permission||(Number(h.assignment_count)>0?String(h.assignment_count)+" assigned":"unassigned"))}</td>
          <td data-label="Envelope" class="cell-secondary">${ze(h)}</td>
          <td data-label="Created" class="cell-secondary">${t.timeAgo(h.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${h.expires_at?t.formatDate(h.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${$(h)?`<button class="btn btn-primary btn-xs" data-assign="${c(h.case_id)}" aria-label="Assign case ${c(h.case_id)}">${t.icon("plus")} Assign</button>`:`<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(h.case_id)}" aria-label="Open case ${c(h.case_id)}">${t.icon("arrow")}</a>`}
          </td>
        </tr>`).join(""),ke(e)},g={all:s.length,active:s.filter(i=>i.status!=="closed"&&i.status!=="expired").length,resolved:s.filter(i=>i.status==="closed"||i.status==="expired").length,unassigned:s.filter($).length};e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${g.active} active \xB7 ${g.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${t.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${os.map(i=>`<button class="tab" role="tab" id="cases-tab-${i.key}" aria-selected="${i.key===a}" aria-controls="cases-panel" tabindex="${i.key===a?0:-1}" data-tab="${i.key}">${i.label}<span class="tab-count">${g[i.key]}</span></button>`).join("")}
        </div>

        <div class="card" id="cases-panel" role="tabpanel" aria-labelledby="cases-tab-active" tabindex="0">
          <div class="card-toolbar">
            <span class="field-hint">${n?"All cases in the vault. Unassigned cases show an Assign button.":"Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${k.map(i=>`<option value="${c(i)}">${c(i)}</option>`).join("")}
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
      </div>`;let p=(i,l)=>{if(a=i,u=1,w(),l){let S=e.querySelector("#cases-tab-"+i);S&&S.focus()}};e.querySelectorAll(".tab").forEach(i=>i.addEventListener("click",()=>p(i.dataset.tab,!1)));let d=e.querySelector('.tabs[role="tablist"]');d&&d.addEventListener("keydown",i=>{let l=Array.from(d.querySelectorAll('[role="tab"]')),S=l.indexOf(document.activeElement);if(S<0)return;let T=null;i.key==="ArrowRight"||i.key==="ArrowDown"?T=l[(S+1)%l.length]:i.key==="ArrowLeft"||i.key==="ArrowUp"?T=l[(S-1+l.length)%l.length]:i.key==="Home"?T=l[0]:i.key==="End"&&(T=l[l.length-1]),T&&(i.preventDefault(),p(T.dataset.tab,!0))}),e.querySelector("#case-category").addEventListener("change",i=>{r=i.target.value,u=1,w()}),e.querySelectorAll(".th-sort").forEach(i=>i.addEventListener("click",()=>{i.dataset.sort===o?y=y==="asc"?"desc":"asc":(o=i.dataset.sort,y="desc"),u=1,w()})),e.querySelector("#page-prev").addEventListener("click",()=>{u>1&&(u--,w())}),e.querySelector("#page-next").addEventListener("click",()=>{u++,w()});let f=async()=>{try{s=((await q("/api/v1/admin/cases")).cases||[]).filter(l=>l.case_id).map(l=>({...l,envelope_known:l.envelope_known===!0})),w()}catch(i){if(i.status===401){K();return}t.toast(t.errText(i,"Couldn't refresh the case list."),"error")}};e.addEventListener("click",i=>{let l=i.target.closest("[data-assign]");l&&(i.stopPropagation(),He(l.dataset.assign,f))}),w()}let Ie=7;function cs(e){let s=[];if(e.status==="waiting"&&s.push("Awaiting your action"),e.expires_at){let n=(new Date(e.expires_at).getTime()-Date.now())/864e5;n<0?s.push("Past retention date"):n<=Ie&&s.push(`Expires in ${Math.max(0,Math.round(n))} day${Math.round(n)===1?"":"s"}`)}return s}async function ds(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=((await q("/api/v1/investigator/cases")).cases||[]).filter(o=>o.case_id)}catch(r){if(r.status===401){K();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${Y(t.icon("alert"),"Couldn't load the queue",c(t.errText(r,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=s.filter(r=>r.status!=="closed"&&r.status!=="expired").map(r=>({...r,reasons:cs(r)})).filter(r=>r.reasons.length).sort((r,o)=>{let y=r.expires_at?new Date(r.expires_at).getTime():1/0,u=o.expires_at?new Date(o.expires_at).getTime():1/0;return y-u}),a=n.length?n.map(r=>`
        <tr data-href="/investigator/case/${encodeURIComponent(r.case_id)}" data-case-id="${c(r.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${c(ae(r))}</div>
            <div class="mono muted">${c(r.case_id)}</div>
          </td>
          <td data-label="Why">${r.reasons.map(o=>`<span class="badge badge-warning"><span class="dot"></span> ${c(o)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${ue(r.status)}"><span class="dot"></span> ${c(te(r.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${c(r.permission||"read")}</td>
          <td data-label="Expires" class="cell-secondary">${r.expires_at?t.formatDate(r.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            <a class="btn-icon" href="#/investigator/case/${encodeURIComponent(r.case_id)}" aria-label="Open case ${c(r.case_id)}">${t.icon("arrow")}</a>
          </td>
        </tr>`).join(""):`<tr><td colspan="6"><section class="empty"><div class="empty-icon">${t.icon("shield")}</div><h2>Nothing needs urgent attention</h2><p>No assigned case is awaiting action or nearing its retention deadline.</p></section></td></tr>`;e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Needs attention</h1><p class="page-sub">${n.length} of your ${s.length} assigned case${s.length===1?"":"s"}</p></div>
        </div>

        <div class="alert alert-info alert-spaced">
          <span class="icon">${t.icon("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Ordered by deadline</span>
            <span>This queue lists cases awaiting your action and cases within ${Ie} days of their retention deadline. Cases are ordered by deadline.</span>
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
      </div>`,ke(e)}async function Oe(e,s){let n=s&&s.id||"";e.innerHTML=N`<div class="card card-pad" aria-busy="true">${V(t.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;let a;try{a=await q("/api/v1/investigator/cases/"+encodeURIComponent(n))}catch(g){if(g.status===401){K();return}if(g.status===410){let f=String(g.detail||"").toLowerCase().indexOf("closed")>=0?"This case was closed.":"This case has expired.";e.innerHTML=N`
          <div class="page">
            <div class="card card-pad">
              ${V(Y(t.icon("clock"),"Case is no longer available",c(f+" Closed and expired cases can no longer be opened. Ask for a new assignment or pick another case.")))}
              <div class="row row-tight mt-4">
                <a class="btn btn-secondary" href="#/investigator/cases" data-go="/investigator/cases">Back to cases</a>
              </div>
            </div>
          </div>`;return}let p=g.status===404?"Case not found":"Couldn't load the case";e.innerHTML=N`
        <div class="page">
          <div class="card card-pad">
            ${V(Y(t.icon("alert"),p,c(t.errText(g,"The vault is unreachable. Try again."))))}
          </div>
        </div>`;return}let r=["Conversation","Evidence","Security"],o=a.reporter_meta&&a.reporter_meta.category||"Uncategorized";e.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${t.icon("arrow")}</a>
              <span class="badge badge-outline mono">${c(a.case_id)}</span>
              <span class="badge ${ue(a.status)}"><span class="dot"></span> ${c(te(a.status))}</span>
              <span class="badge badge-info">${c(o)}</span>
            </div>
            <h1>Case ${c(a.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${r.map((g,p)=>`<button class="tab" role="tab" id="case-tab-${p}" aria-selected="${p===0}" aria-controls="case-ws" tabindex="${p===0?0:-1}" data-tab="${p}">${g}${p<2?`<span class="tab-count" data-case-count="${p}">${p===0?(a.messages||[]).length:(a.evidence||[]).length}</span>`:""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${c(o)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${c(te(a.status))}</span></div>
                  <div class="kv-row"><span class="kv-label">Your access</span><span class="kv-value">${c(a.permission||"read")}</span></div>
                  <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${t.formatDateTime(a.created_at)}</span></div>
                  <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${a.expires_at?t.formatDateTime(a.expires_at):"\u2014"}</span></div>
                  <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${a.crypto_version}</span></div>
                  <div class="kv-row"><span class="kv-label">Envelope</span><span class="kv-value">${a.envelope?c(a.envelope.algorithm)+" \xB7 k"+a.envelope.key_version:"None issued to you"}</span></div>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-header"><h2>Actions</h2></div>
              <div class="card-body stack-2">
                ${Ae()?`<button class="btn btn-secondary btn-block" id="btn-reassign">${t.icon("users")} Assign investigator</button>`:`<p class="field-hint">${t.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;let y=e.querySelector("#case-ws"),u=()=>{e.querySelectorAll("[data-case-count]").forEach(g=>{let p=Number(g.dataset.caseCount);g.textContent=p===0?(a.messages||[]).length:(a.evidence||[]).length})},k=(g,p)=>{e.querySelectorAll(".tab").forEach((f,i)=>{let l=i===g;f.setAttribute("aria-selected",String(l)),f.tabIndex=l?0:-1});let d=e.querySelector("#case-ws");if(d&&d.setAttribute("aria-labelledby","case-tab-"+g),u(),g===0?vs(y,a,u):g===1?us(y,a):hs(y,a),p){let f=e.querySelector("#case-tab-"+g);f&&f.focus()}};e.querySelectorAll(".tab").forEach((g,p)=>g.addEventListener("click",()=>k(p,!1)));let $=e.querySelector('.tabs[role="tablist"]');$&&$.addEventListener("keydown",g=>{let p=Array.from($.querySelectorAll('[role="tab"]')),d=p.indexOf(document.activeElement);if(d<0)return;let f=null;g.key==="ArrowRight"||g.key==="ArrowDown"?f=p[(d+1)%p.length]:g.key==="ArrowLeft"||g.key==="ArrowUp"?f=p[(d-1+p.length)%p.length]:g.key==="Home"?f=p[0]:g.key==="End"&&(f=p[p.length-1]),f&&(g.preventDefault(),k(Number(f.dataset.tab),!0))});let w=e.querySelector("#btn-reassign");w&&w.addEventListener("click",()=>He(a.case_id,g=>{g&&g.investigatorId===I.investigator_id&&Oe(e,s)})),k(0,!1)}function ps(e){try{let s=JSON.parse(e);if(s&&typeof s=="object"&&(s.category||s.title)){let n=[];if(s.category&&n.push(`<div class="report-field"><span class="report-label">Category</span><span>${c(s.category)}</span></div>`),s.title&&n.push(`<div class="report-field"><span class="report-label">Title</span><span>${c(s.title)}</span></div>`),s.summary&&n.push(`<div class="report-field"><span class="report-label">Summary</span><span>${c(s.summary)}</span></div>`),s.details&&n.push(`<div class="report-field"><span class="report-label">Details</span><span>${c(s.details)}</span></div>`),n.length)return`<div class="report-body">${n.join("")}</div>`}}catch{}return c(e)}function De(e,s){let n=e.sender_type==="reporter"?"Reporter":"Investigator";return s&&e._plaintext&&!(e.burn_after_read&&e.sender_type==="reporter"&&!e.consumed_at)?`
        <div class="msg ${e.sender_type==="reporter"?"reporter":"investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${n}</span>
            <span>\xB7</span>
            <span>${t.timeAgo(e.created_at)}</span>
            ${e.burn_after_read?`<span class="badge ${e.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${e.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
          </div>
          <div class="msg-bubble">${ps(e._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally \xB7 AES-256-GCM v${e.crypto_version||1}</span></div>
        </div>`:s&&e.burn_after_read&&e.sender_type==="reporter"&&!e.consumed_at?I&&I.is_demo?`
        <div class="burn-card sealed-card" data-burn="${c(e.message_id)}">
          <span class="file-icon icon-warning">${t.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${t.timeAgo(e.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. The demo account is view-only, so it cannot be revealed here.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${c(e.message_id)}" title="View-only demo: revealing burn-on-read messages is disabled" disabled>Reveal message</button>
        </div>`:`
        <div class="burn-card sealed-card" data-burn="${c(e.message_id)}">
          <span class="file-icon icon-warning">${t.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${t.timeAgo(e.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${c(e.message_id)}">Reveal message</button>
        </div>`:s&&e.burn_after_read&&e.consumed_at&&!e._plaintext?`
        <div class="sealed-card dim">
          <span class="file-icon">${t.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>${n}</strong>
              <span class="badge badge-danger"><span class="dot"></span> Consumed</span>
            </div>
            <div class="file-info mt-1">${t.timeAgo(e.created_at)}</div>
            <div class="file-info">This one-time message was opened and is no longer readable.</div>
          </div>
        </div>`:`
      <div class="sealed-card" data-searchable>
        <span class="file-icon">${t.icon("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${n}</strong>
            ${e.burn_after_read?`<span class="badge ${e.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${e.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
            <span class="field-hint">${t.timeAgo(e.created_at)}</span>
          </div>
          <div class="file-info mt-1">Sealed under the case envelope \xB7 AES-256-GCM v${e.crypto_version||1}</div>
        </div>
      </div>`}function vs(e,s,n){Array.isArray(s.messages)||(s.messages=[]);let a=s.messages,r=s.envelope&&s.envelope.wrapped_dek,o=!!(I&&I.is_demo),y=s.permission!=="read"&&!o,u=s._dek||null,k=!!u;function $(){let w=e.querySelector("#inv-thread");if(!w)return;let g=!!u;w.innerHTML=a.length?a.map(p=>De(p,g)).join(""):Y(t.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation."),w.querySelectorAll("[data-reveal]").forEach(p=>p.addEventListener("click",async()=>{if(I&&I.is_demo){t.toast("The demo account is view-only.","error");return}let d=p.dataset.reveal,f=a.find(T=>T.message_id===d);if(!f||!u)return;let i=p.textContent;p.disabled=!0,p.textContent="Revealing\u2026";let l=null;try{l=await q(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/messages/${encodeURIComponent(d)}/consume`,{method:"POST"})}catch(T){p.disabled=!1,p.textContent=i,t.toast("Couldn't reveal: "+t.errText(T,"the vault didn't respond")+". The message is still sealed.","error");return}let S=null;try{let T=l&&l.ciphertext?l.ciphertext:"",U=l&&l.nonce?l.nonce:"",R=l&&l.tag?l.tag:"",L=l&&l.aad?l.aad:"",_=L?E.parseObjectAad(E.hexToBytes(L)):null;if(_&&T&&U&&R){let h=await E.decryptObject(u,_.purpose,_.objectId,E.hexToBytes(T),E.hexToBytes(U),E.hexToBytes(R),_.version);S=E.toUtf8(h)}}catch{S=null}f.consumed_at=new Date().toISOString(),f._plaintext=S,$(),t.toast(S===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")}))}if(e.innerHTML=`
      <div class="card card-pad">
        ${r?`
        <form id="inv-unlock-panel" novalidate ${k?"hidden":""}>
          <div class="alert alert-info alert-spaced">
            <span class="icon">${t.icon("lock")}</span>
            <div class="alert-body">
              <span class="alert-title">Unlock conversation</span>
              <span>Enter your vault passphrase (accounts created before invite sign-up use their sign-in password) to open your recipient envelope. If this case uses the reporter's case code instead, enter that code. Decryption happens in your browser; the vault never sees plaintext.</span>
            </div>
          </div>
          <div class="field field-spaced">
            <label for="inv-recovery">Your vault passphrase, password, or the reporter's case code</label>
            <div class="secret-input">
              <input class="input mono" id="inv-recovery" type="password" placeholder="Your vault passphrase, password, or the reporter's case code" autocomplete="off" spellcheck="false" aria-describedby="inv-recovery-hint inv-recovery-error" />
              <button class="btn-icon" type="button" data-secret-toggle="inv-recovery" aria-label="Show password or case code">${t.icon("eye")}</button>
            </div>
            <p class="field-hint" id="inv-recovery-hint">Your vault passphrase or password opens your recipient envelope. The reporter's case code is the fallback. All stay on this device.</p>
            <p class="field-error" id="inv-recovery-error" role="alert"></p>
          </div>
          <div class="alert alert-danger alert-spaced hidden" id="inv-unlock-alert" role="alert">
            <span class="icon">${t.icon("alert")}</span>
            <div class="alert-body">
              <span class="alert-title">Could not unlock this case</span>
              <span id="inv-unlock-alert-text"></span>
            </div>
          </div>
          <button class="btn btn-primary" id="inv-unlock" type="submit">${t.icon("lock")} Decrypt conversation</button>
        </form>
        `:`
        <div class="alert alert-warning alert-spaced">
          <span class="icon">${t.icon("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">No envelope</span>
            <span>No envelope has been issued to you for this case, so it cannot be decrypted yet. Ask a security admin to seal an envelope to your recipient key.</span>
          </div>
        </div>`}
        <div class="thread" id="inv-thread">
          ${a.length?a.map(w=>De(w,k)).join(""):Y(t.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation.")}
        </div>
        ${r?y?`
        <div class="composer mt-4">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="${k?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message"}" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${t.icon("lock")} <span>${k?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"}</span></div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="inv-burn" type="button" title="Send as burn-on-read" disabled>${t.icon("flame")} Burn-on-read</button>
              <button class="btn btn-primary" id="inv-send" type="button" disabled>${t.icon("edit")} Send</button>
            </div>
          </div>
        </div>`:o?`
        <div class="composer mt-4" data-demo-locked="true">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="View-only demo account" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${t.icon("lock")} <span>View-only demo: sending messages and burn-on-read are disabled.</span></div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="inv-burn" type="button" title="View-only demo: burn-on-read is disabled" disabled>${t.icon("flame")} Burn-on-read</button>
              <button class="btn btn-primary" id="inv-send" type="button" disabled>${t.icon("edit")} Send</button>
            </div>
          </div>
        </div>`:`
        <div class="alert alert-info alert-top">
          <span class="icon">${t.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Read-only access</span>
            <span>You can read this case, but you can't send messages. Ask an admin for write access.</span>
          </div>
        </div>`:""}
      </div>`,t.secretToggles(e),r){let w=e.querySelector("#inv-unlock"),g=e.querySelector("#inv-unlock-panel"),p=e.querySelector("#inv-recovery"),d=e.querySelector("#inv-recovery-error"),f=e.querySelector("#inv-unlock-alert"),i=e.querySelector("#inv-unlock-alert-text"),l=e.querySelector("#inv-msg"),S=e.querySelector("#inv-send"),T=e.querySelector("#inv-composer-note span"),U=w?w.innerHTML:"",R=m=>{if(!l)return;let O=m&&!o;l.disabled=!O,S&&(S.disabled=!O);let D=e.querySelector("#inv-burn");D&&(D.disabled=!O),o?(l.placeholder="View-only demo account",T&&(T.textContent="View-only demo: sending messages and burn-on-read are disabled.")):(l.placeholder=m?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message",T&&(T.textContent=m?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"))};R(k);let L=()=>{p&&(p.closest(".field").classList.remove("invalid"),p.setAttribute("aria-invalid","false")),d&&(d.textContent=""),f&&f.classList.add("hidden"),i&&(i.textContent="")},_=m=>{f&&i&&(i.textContent=m,f.classList.remove("hidden"))},h=()=>{w&&(t.setLoading(w,!1),w.innerHTML=V(U))},P=(m,O)=>{h(),_(m),O&&p&&p.focus()};if(p&&p.addEventListener("input",L),g&&g.addEventListener("submit",async m=>{m.preventDefault();let O=p.value.trim();if(L(),!O){p.closest(".field").classList.add("invalid"),p.setAttribute("aria-invalid","true"),d&&(d.textContent="Enter your password or the reporter's case code."),p.focus();return}let D=String(s.envelope&&s.envelope.algorithm||""),B=D.startsWith("hybrid-");if(B&&window.VeilPQ&&window.VeilPQ.ENVELOPE_ALGORITHMS.indexOf(D)<0){P("This case uses an envelope algorithm this build does not support. Update the page and try again.",!0);return}let b=s.reporter_envelope&&s.reporter_envelope.wrapped_dek?s.reporter_envelope:!B&&s.envelope&&s.envelope.wrapped_dek?s.envelope:null;t.setLoading(w,!0),w.textContent="Decrypting\u2026";try{let v=window.VeilPQ,C=null;if(v&&B)try{let x=await q("/api/v1/config").catch(()=>({})),A=await q("/api/v1/investigator/keys/recipient"),H=A&&A.key;if(H){let M=E.hexToBytes(H.mlkem_public_key),z=E.hexToBytes(H.mldsa_public_key),J=E.hexToBytes(H.x25519_public_key),re=E.hexToBytes(H.root_signature),j=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",Q=j?E.hexToBytes(j):null,Me=!A.root_public_key||String(A.root_public_key).toLowerCase()===j.toLowerCase(),X=String(H.algorithm||"");if(X!==v.RECIPIENT_ALGORITHM_V1&&X!==v.RECIPIENT_ALGORITHM_V2)throw ee("This build does not support the algorithm of your recipient key.");let ge=D===v.ENVELOPE_ALGORITHM_V2?v.RECIPIENT_ALGORITHM_V2:v.RECIPIENT_ALGORITHM_V1;if(X!==ge)throw ee("This case was sealed to a different recipient key. Your current key cannot open it.");if(Q&&Me&&v.verifyRecipientKey(Q,re,H.investigator_id,M,z,J,X)){let Z=H&&H.vault_wrap_meta||{},oe,le;if(Z.kdf===v.VAULT_KDF)oe=await v.deriveVaultWrapKey(O,Z.salt),le=E.toBytes(v.VAULT_AAD);else{if(Z.kdf)throw ee("This build does not support how your vault was wrapped.");oe=await v.deriveSecretWrapKey(O,x&&x.case_code_salt||"",H.investigator_id),le=E.toBytes("veildrop-recipient-seeds|v1")}let ce=E.hexToBytes(H.wrapped_private_key),ks=ce.slice(0,12),xs=ce.slice(ce.length-16),_s=ce.slice(12,ce.length-16),$s=await E.aesGcmDecrypt(oe,_s,ks,xs,le),ye=v.unpackPrivateSeeds($s),xe=E.hexToBytes(s.envelope.wrapped_dek),Ss=xe.slice(0,v.X25519_PUBLIC_SIZE),Ts=xe.slice(v.X25519_PUBLIC_SIZE,v.X25519_PUBLIC_SIZE+v.MLKEM_CIPHERTEXT_SIZE),Cs=xe.slice(v.X25519_PUBLIC_SIZE+v.MLKEM_CIPHERTEXT_SIZE),_e;ye.version===2?_e={xwingSeed:ye.xwingSeed}:_e={kemSecretKey:v.mlKemKeygen(ye.kemSeed).secretKey,xSeed:ye.xSeed};let Es=v.hybridDecapsulateFor(D,Ts,Ss,_e);C=await E.unwrapDek(Es,Cs)}else throw ee("Your recipient key did not pass org-root verification.")}}catch(x){if(x&&x.security)throw x;C=null}if(!C){let x=v?v.parseCode(O):null,A=/^[0-9a-fA-F]{64}$/.test(O);if(b&&(x||A)){let H;if(x){let M=await q("/api/v1/config").catch(()=>({}));H=(await v.deriveCaseKeys(x,M&&M.case_code_salt||"")).kek}else H=await E.deriveKek(E.hexToBytes(O.toLowerCase()));C=await E.unwrapDek(H,E.hexToBytes(b.wrapped_dek))}else{if(B)throw new Error("unlock failed");P("This case opens only with the reporter's 7-word case code. Check the code and try again.",!0);return}}u=C,s._dek=u;for(let x of a)if(!(!x.aad||x._plaintext)&&!(x.burn_after_read&&x.sender_type==="reporter"&&!x.consumed_at))try{let A=E.parseObjectAad(E.hexToBytes(x.aad));if(!A){x._plaintext=null;continue}let H=await E.decryptObject(u,A.purpose,A.objectId,E.hexToBytes(x.ciphertext),E.hexToBytes(x.nonce),E.hexToBytes(x.tag),A.version);x._plaintext=E.toUtf8(H)}catch{x._plaintext=null}$(),g&&(g.hidden=!0),R(!0),h(),t.toast("Conversation decrypted.","success")}catch(v){let C=v&&v.security?v.message:v&&v.status?t.errText(v,"The case could not be unlocked. Try again."):!B&&b?"This case opens only with the reporter's 7-word case code. Check the code and try again.":"That password or case code didn't unlock this case.";P(C,!0)}}),S){let m=async D=>{if(o){t.toast("The demo account is view-only.","error");return}if(!u){t.toast("Unlock the conversation first.","error");return}let B=(l.value||"").trim();if(!B)return;S.disabled=!0;let b=e.querySelector("#inv-burn");b&&(b.disabled=!0);try{let v="msg-"+E.uuid(),C=await E.encryptObject(u,"message",v,E.toBytes(B)),x=E.bytesToHex(E.objectAad("message",v)),A=new FormData;A.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:E.bytesToHex(C.nonce),tag:E.bytesToHex(C.tag),aad:x,ciphertext:E.bytesToHex(C.ciphertext),crypto_version:1})),A.append("burn_after_read",String(D));let H=await q(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/messages`,{method:"POST",body:A});a.push({message_id:H.message_id,sender_type:"investigator",ciphertext:E.bytesToHex(C.ciphertext),nonce:E.bytesToHex(C.nonce),tag:E.bytesToHex(C.tag),aad:x,crypto_version:1,burn_after_read:D,consumed_at:null,created_at:H.created_at,_plaintext:B}),$(),typeof n=="function"&&n(),l.value="",D&&t.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),t.toast(D?"Sent as burn-on-read.":"Message sent.","success")}catch(v){v&&(v.status===401||v.detail?.includes("Session")||v.detail?.includes("session"))?t.toast("Session expired. Refresh the page and log in again.","error"):t.toast(t.errText(v,"Failed to send message."),"error")}finally{u&&R(!0)}};S.addEventListener("click",()=>m(!1));let O=e.querySelector("#inv-burn");O&&O.addEventListener("click",()=>{if(o){t.toast("The demo account is view-only.","error");return}if(!u){t.toast("Unlock the conversation first.","error");return}if(!(l.value||"").trim()){t.toast("Write a message first.","error");return}let{overlay:B,close:b}=t.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${t.icon("flame")} Confirm burn-on-read</button>
              </div>`);B.querySelector("[data-confirm-burn]").addEventListener("click",()=>{b(),m(!0)}),B.querySelectorAll("[data-dlg-close]").forEach(v=>v.addEventListener("click",()=>b()))}),l.addEventListener("keydown",D=>{D.key==="Enter"&&(D.ctrlKey||D.metaKey)&&(D.preventDefault(),m(!1))})}}}function us(e,s){let n=s.evidence||[];e.innerHTML=`
      <div class="card card-pad">
        <div class="alert alert-info alert-spaced">
          <span class="icon">${t.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Encrypted evidence</span>
            <span>Files are encrypted on the reporter's device. Unlock the case on the Conversation tab with your password or the reporter's case code to decrypt a file in your browser. You can also download the sealed ciphertext copy.</span>
          </div>
        </div>
        <div class="evidence-grid">
          ${n.length?n.map(a=>`
            <button type="button" class="card card-clickable ev-item ev-item-btn" data-evidence="${c(a.evidence_id)}" data-searchable>
              <span class="row">
                <span class="file-icon">${t.icon("file")}</span>
                <span class="file-meta">
                  <span class="file-name">${c(Ee(a.content_type))} \xB7 ${c(String(a.evidence_id||"").slice(0,8))}</span>
                  <span class="file-info"><span>${se(a.original_size)} original</span><span>${se(a.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>${a.available===!1?"This file is no longer stored on this server":`Uploaded ${t.timeAgo(a.created_at)} \xB7 sealed`}</span></span>
            </button>`).join(""):Y(t.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,e.querySelectorAll(".ev-item").forEach(a=>a.addEventListener("click",async()=>{let r=a.dataset.evidence,o=n.find(g=>String(g.evidence_id)===r);if(!o)return;let{overlay:y,close:u}=t.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Type</span><span class="kv-value">${c(Ee(o.content_type))}</span></div>
            <div class="kv-row"><span class="kv-label">Evidence ID</span><span class="kv-value mono">${c(o.evidence_id)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${se(o.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Sealed size</span><span class="kv-value">${se(o.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${c(o.content_type||"application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${t.formatDateTime(o.created_at)}</span></div>
            <div class="kv-row"><span class="kv-label">Vault object</span><span class="kv-value mono">${c(o.object_key||"\u2014")}</span></div>
          </div>
          ${o.available===!1?`<p class="field-hint mt-4">${t.icon("alert")} This file is no longer stored on this server</p>`:s._dek?"":`<p class="field-hint mt-4">${t.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download"${o.available===!1?" disabled":""}>${t.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${t.icon("lock")} Decrypt &amp; view</button>
        </div>`);y.querySelectorAll("[data-dlg-close]").forEach(g=>g.addEventListener("click",()=>u()));let k=y.querySelector("#ev-download"),$=k.innerHTML;k.addEventListener("click",async()=>{if(o.available!==!1){k.disabled=!0,k.textContent="Downloading\u2026";try{let g=await q(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/evidence/${encodeURIComponent(r)}`),p=g.encrypted_data&&g.encrypted_data.match(/.{1,2}/g)||[],d=new Uint8Array(p.map(T=>parseInt(T,16))),f=new Blob([d],{type:"application/octet-stream"}),i=document.createElement("a"),l=URL.createObjectURL(f);i.href=l;let S=(o.object_key||"evidence").split("/").pop();i.download=S.endsWith(".enc")?S:S+".enc",document.body.appendChild(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(l),5e3),t.toast("Sealed ciphertext copy downloaded.","success")}catch(g){t.toast(t.errText(g,"Download failed."),"error")}finally{k.disabled=!1,k.innerHTML=V($)}}});let w=y.querySelector("#ev-decrypt");if(s._dek&&o.available!==!1){w.disabled=!1;let g=w.innerHTML;w.addEventListener("click",async()=>{w.disabled=!0,w.textContent="Decrypting\u2026";try{let p=await q(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/evidence/${encodeURIComponent(r)}`),d=p.crypto_metadata;if(typeof d=="string")try{d=JSON.parse(d)}catch{d={}}d=d||{};let f=d.file_id||d.object_key||o.object_key||"";if(!f)throw new Error("Evidence object id missing from metadata");let i=await E.decryptFileAny(s._dek,f,E.hexToBytes(p.encrypted_data)),l=gs(o.content_type);l===".bin"&&(l=ys(i));let S="veildrop-evidence-"+r.slice(0,8)+l;bs(i,S,o.content_type||"application/octet-stream"),t.toast("Evidence decrypted and downloaded.","success")}catch(p){t.toast(t.errText(p,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{w.disabled=!1,w.innerHTML=V(g)}})}}))}function gs(e){if(!e)return".bin";let s={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(s[e])return s[e];let n=e.split("/");return n.length===2&&n[0]==="image"?"."+n[1]:".bin"}function ys(e){let s=e||[];if(s.length>=5&&s[0]===37&&s[1]===80&&s[2]===68&&s[3]===70&&s[4]===45)return".pdf";if(s.length>=3&&s[0]===255&&s[1]===216&&s[2]===255)return".jpg";if(s.length>=8&&s[0]===137&&s[1]===80&&s[2]===78&&s[3]===71&&s[4]===13&&s[5]===10&&s[6]===26&&s[7]===10)return".png";if(s.length>=6&&s[0]===71&&s[1]===73&&s[2]===70&&s[3]===56&&(s[4]===55||s[4]===57)&&s[5]===97)return".gif";if(s.length>=12&&s[0]===82&&s[1]===73&&s[2]===70&&s[3]===70&&s[8]===87&&s[9]===69&&s[10]===66&&s[11]===80)return".webp";if(s.length>=12&&s[0]===82&&s[1]===73&&s[2]===70&&s[3]===70&&s[8]===87&&s[9]===65&&s[10]===86&&s[11]===69)return".wav";if(s.length>=12&&s[0]===82&&s[1]===73&&s[2]===70&&s[3]===70&&s[8]===65&&s[9]===86&&s[10]===73&&s[11]===32)return".avi";if(s.length>=8&&s[4]===102&&s[5]===116&&s[6]===121&&s[7]===112)return".mp4";if(s.length>=10&&s[0]===73&&s[1]===68&&s[2]===51&&(s[3]===2||s[3]===3||s[3]===4))return".mp3";if(s.length>=4&&s[0]===102&&s[1]===76&&s[2]===97&&s[3]===67)return".flac";if(s.length>=27&&s[0]===79&&s[1]===103&&s[2]===103&&s[3]===83&&s[4]===0)return".ogg";if(s.length>=4&&s[0]===26&&s[1]===69&&s[2]===223&&s[3]===163)return".webm";if(s.length>=4&&s[0]===80&&s[1]===75&&(s[2]===3||s[2]===5||s[2]===7)&&(s[3]===4||s[3]===6||s[3]===8)){let r=new TextDecoder("utf-8",{fatal:!1}).decode(s.subarray(0,Math.min(s.length,65536)));return r.includes("word/")?".docx":r.includes("xl/")?".xlsx":r.includes("ppt/")?".pptx":".zip"}if(s.length>=4&&s[0]===82&&s[1]===97&&s[2]===114&&s[3]===33)return".rar";if(s.length>=6&&s[0]===55&&s[1]===122&&s[2]===188&&s[3]===175&&s[4]===39&&s[5]===28)return".7z";if(s.length>=2&&s[0]===31&&s[1]===139)return".gz";if(s.length>=14&&s[0]===66&&s[1]===77&&s[6]===0&&s[7]===0&&s[8]===0&&s[9]===0)return".bmp";if(s.length>=4&&(s[0]===73&&s[1]===73&&s[2]===42&&s[3]===0||s[0]===77&&s[1]===77&&s[2]===0&&s[3]===42))return".tif";let n=s.subarray(0,Math.min(s.length,4096)),a=n.length>0;for(let r=0;r<n.length;r++){let o=n[r];if(o===0||o<9||o>13&&o<32){a=!1;break}}if(a)try{return new TextDecoder("utf-8",{fatal:!0}).decode(n),".txt"}catch{}return".bin"}function bs(e,s,n){let a=new Blob([e],{type:n}),r=URL.createObjectURL(a),o=document.createElement("a");o.href=r,o.download=s,document.body.appendChild(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(r),5e3)}function hs(e,s){e.innerHTML=`
      <div class="grid g2">
        <div class="card">
          <div class="card-header"><h2>Envelope</h2><span class="sec-badge ${s.envelope?"verified":""}">${s.envelope?t.icon("check")+" Issued":t.icon("alert")+" Not issued"}</span></div>
          <div class="card-body">
            ${s.envelope?`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Algorithm</span><span class="kv-value mono">${c(s.envelope.algorithm)}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value mono">v${s.envelope.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Wrapped DEK</span><span class="kv-value mono">${c(String(s.envelope.wrapped_dek||"").slice(0,24))}\u2026</span></div>
                <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${s.crypto_version}</span></div>
              </div>
              <p class="field-hint mt-4">${t.icon("lock")} Your envelope lets you unwrap the case data key in your browser using your password or the reporter's case code. Enter it on the Conversation tab to decrypt messages.</p>`:`
              <p class="field-hint">No envelope has been issued to you for this case yet. Ask a security admin to seal an envelope to your recipient key.</p>`}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2>Handling</h2><span class="sec-badge verified">${t.icon("shield")} Sealed</span></div>
          <div class="card-body">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Storage</span><span class="kv-value">Ciphertext only</span></div>
              <div class="kv-row"><span class="kv-label">Reporter meta</span><span class="kv-value">${s.reporter_meta?c(JSON.stringify(s.reporter_meta)):"None"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(s.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(s.evidence||[]).length}</span></div>
            </div>
          </div>
        </div>
      </div>`}async function fs(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=await q("/api/v1/investigator/policy")}catch(a){if(a.status===401){K();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${Y(t.icon("alert"),"Couldn't load policy",c(t.errText(a,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=s.crypto_active_suite||Qe[s.crypto_active_version]||"crypto suite v"+s.crypto_active_version;e.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Security</h1><p class="page-sub">Operational policy served by the vault.</p></div></div>

        <div class="posture">
          <span class="posture-icon">${t.icon("shield")}</span>
          <div>
            <h2>Vault-managed policy</h2>
            <p>Session, retention, crypto, and upload limits for this workspace.</p>
          </div>
          <div class="posture-meta">
            <div class="posture-stat"><strong>v${s.crypto_active_version}</strong><span>crypto version</span></div>
            <div class="posture-stat"><strong>${s.session_expire_minutes}m</strong><span>session expiry</span></div>
            <div class="posture-stat"><strong>${s.session_idle_minutes}m</strong><span>idle timeout</span></div>
          </div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Envelope policy</h2><span class="sec-badge verified">${t.icon("check")} Active</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Active crypto version</span><span class="kv-value mono">v${s.crypto_active_version}</span></div>
                <div class="kv-row"><span class="kv-label">Active suite</span><span class="kv-value mono">${c(n)}</span></div>
                <div class="kv-row"><span class="kv-label">Default retention</span><span class="kv-value">${s.retention.default_case_ttl_days} days</span></div>
                <div class="kv-row"><span class="kv-label">Max retention</span><span class="kv-value">${s.retention.max_case_ttl_days} days</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Sessions</h2><span class="sec-badge verified">${t.icon("check")} Server-validated</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Expiration</span><span class="kv-value">${s.session_expire_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Idle timeout</span><span class="kv-value">${s.session_idle_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">${c(Je(s.argon2))}</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Upload limits</h2><span class="sec-badge verified">${t.icon("check")} Enforced</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Max file size</span><span class="kv-value">${se(s.limits.max_upload_size)}</span></div>
                <div class="kv-row"><span class="kv-label">Max files per case</span><span class="kv-value">${s.limits.max_files_per_case}</span></div>
                <div class="kv-row"><span class="kv-label">Case creation rate</span><span class="kv-value">${s.rate_limits.case_creation_per_min} / min</span></div>
                <div class="kv-row"><span class="kv-label">Auth attempts</span><span class="kv-value">${s.rate_limits.auth_per_min} / min per IP</span></div>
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
      </div>`}let ie={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function ms(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=((await q("/api/v1/investigator/audit?limit=200")).events||[]).filter(y=>y.event_id)}catch(o){if(o.status===401){K();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${Y(t.icon("alert"),"Couldn't load the audit log",c(t.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n="all",a=[...new Set(s.map(o=>o.event_type))].sort(),r=()=>{let o=s.slice();n!=="all"&&(o=o.filter(y=>y.severity===n)),e.querySelectorAll(".filter-chip").forEach(y=>{y.setAttribute("aria-pressed",String(y.dataset.value===n))}),e.querySelector("#audit-count").textContent=`${o.length} events`,e.querySelector("#audit-tbody").innerHTML=o.map(y=>{let u=ie[y.severity]||ie.info,k=y.event_hash?String(y.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${c(y.event_id)}">
            <td data-label="Time" class="cell-secondary">${t.formatDateTime(y.created_at)}</td>
            <td data-label="Severity"><span class="badge ${u.cls}"><span class="dot"></span> ${u.label}</span></td>
            <td data-label="Event"><span class="mono">${c(y.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${c(y.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${c(y.investigator_id?y.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${c(k)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${c(y.event_id)}" aria-label="Open event ${c(y.event_type)}">${t.icon("arrow")}</button>
            </td>
          </tr>`}).join("")||`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${t.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`,e.querySelectorAll("[data-audit]").forEach(y=>y.addEventListener("click",u=>{if(u.target.closest("button, a"))return;let k=s.find($=>String($.event_id)===y.dataset.audit);k&&Pe(k)})),e.querySelectorAll("[data-audit-open]").forEach(y=>y.addEventListener("click",u=>{u.stopPropagation();let k=s.find($=>String($.event_id)===y.dataset.auditOpen);k&&Pe(k)}))};e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${t.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(ie).map(([o,y])=>`<button class="filter-chip" data-value="${o}" aria-pressed="false">${y.label}</button>`).join("")}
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
            <span class="row row-tight">${t.icon("lock")} Each event carries a SHA-256 content hash</span>
          </div>
        </div>
      </div>`,e.querySelectorAll(".filter-chip").forEach(o=>o.addEventListener("click",()=>{n=o.dataset.value,r()})),e.querySelector('[data-action="export"]').addEventListener("click",()=>{let o="timestamp,severity,event_type,case_id,investigator_id,event_hash",y=s.map(w=>[w.created_at,w.severity,w.event_type,w.case_id||"",w.investigator_id||"",w.event_hash||""].map(g=>'"'+String(g??"").replace(/"/g,'""')+'"').join(",")),u=new Blob([o+`
`+y.join(`
`)],{type:"text/csv"}),k=document.createElement("a"),$=URL.createObjectURL(u);k.href=$,k.download="veildrop-audit.csv",document.body.appendChild(k),k.click(),k.remove(),setTimeout(()=>URL.revokeObjectURL($),5e3),t.toast("Audit export downloaded.","success")}),r()}function Pe(e){let s=ie[e.severity]||ie.info,{drawer:n,close:a}=t.openDrawer(`
      <div class="drawer-head">
        <div>
          <span class="badge ${s.cls}"><span class="dot"></span> ${s.label}</span>
          <span class="badge badge-outline mono">${c(String(e.event_type))}</span>
        </div>
        <button class="btn-icon" data-drawer-close aria-label="Close">${t.icon("x")}</button>
      </div>
      <div class="drawer-body">
        <h2>${c(e.event_type)}</h2>
        <p class="page-sub mb-6">Tamper-evident security event recorded by the vault.</p>
        <div class="kv">
          <div class="kv-row"><span class="kv-label">Event ID</span><span class="kv-value mono">${c(e.event_id)}</span></div>
          <div class="kv-row"><span class="kv-label">Severity</span><span class="kv-value">${c(e.severity)}</span></div>
          <div class="kv-row"><span class="kv-label">Case</span><span class="kv-value mono">${c(e.case_id||"\u2014")}</span></div>
          <div class="kv-row"><span class="kv-label">Investigator</span><span class="kv-value mono">${c(e.investigator_id||"system")}</span></div>
          <div class="kv-row"><span class="kv-label">Timestamp</span><span class="kv-value">${t.formatDateTime(e.created_at)}</span></div>
          <div class="kv-row"><span class="kv-label">Content hash</span><span class="kv-value mono">${c(e.event_hash||"\u2014")}</span></div>
          ${e.details?`<div class="kv-row"><span class="kv-label">Details</span><span class="kv-value mono">${c(JSON.stringify(e.details))}</span></div>`:""}
        </div>
      </div>
      <div class="drawer-foot">
        <button class="btn btn-ghost" data-drawer-close>Close</button>
      </div>`);n.querySelectorAll("[data-drawer-close]").forEach(r=>r.addEventListener("click",()=>a()))}function He(e,s){let n=`
      <div class="dialog-header">
        <h2>Assign investigator</h2>
        <button class="btn-icon" type="button" data-dlg-close aria-label="Close">${t.icon("x")}</button>
      </div>`,a=`
      <div class="dialog-body stack">
        <p class="field-hint">Case <span class="mono">${c(e)}</span>. Pick an active investigator to give access. Each envelope is sealed to the investigator's own key; the vault never sees a private key.</p>
        <div class="field">
          <label class="label" for="assign-permission">Permission for new assignments</label>
          <select class="select" id="assign-permission">
            <option value="read">Read</option>
            <option value="write" selected>Read + Respond</option>
            <option value="admin">Case Admin</option>
          </select>
        </div>
        <div class="stack-sm">
          <h3 class="assign-section-title">Current assignees</h3>
          <div id="assign-current" class="assign-list" role="list">${t.skeleton(2)}</div>
        </div>
        <div class="stack-sm">
          <h3 class="assign-section-title">Team</h3>
          <div id="assign-team" class="assign-list" role="list">${t.skeleton(3)}</div>
        </div>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-secondary" type="button" data-dlg-close>Done</button>
      </div>`,{overlay:r,close:o}=t.openDialog(n+a),y=r.querySelector(".dialog");y&&y.classList.add("dialog-lg");let u=r.querySelector("#assign-permission"),k=r.querySelector("#assign-current"),$=r.querySelector("#assign-team"),w=I&&I.investigator_id,g=[],p=[],d=!1,f=R=>w&&R===w?N` <span class="badge badge-accent">(you)</span>`:N``,i=R=>R?N`<span class="badge badge-success">Sealed</span>`:N`<span class="badge badge-outline">No envelope</span>`,l=R=>R?N``:N`<span class="badge badge-warning">No recipient key</span>`,S=()=>{let R=new Set(p.map(L=>L.investigator_id));if(p.length){let L=p.map(_=>N`
          <div class="assign-row" role="listitem" data-assignee-id="${_.investigator_id}">
            <div class="assign-row-main">
              <span class="assign-row-name">${_.username}${f(_.investigator_id)}</span>
              <span class="assign-row-meta">${Le(_.role)} · ${_.permission||"read"} ${i(_.has_case_envelope)}</span>
            </div>
            <button class="btn btn-danger btn-sm" type="button" data-unassign-id="${_.investigator_id}" aria-label="Unassign ${_.username}">${V(t.icon("userX"))} Unassign</button>
          </div>`);k.innerHTML=V(L.join(""))}else k.innerHTML=N`<p class="field-hint">No one is assigned to this case yet.</p>`;if(g.length){let L=g.map(_=>N`
          <div class="assign-row" role="listitem" data-candidate-id="${_.investigator_id}">
            <div class="assign-row-main">
              <span class="assign-row-name">${_.username}${f(_.investigator_id)}</span>
              <span class="assign-row-meta">${Le(_.role)} ${i(_.has_case_envelope)}${l(_.has_pq_key)}</span>
            </div>
            ${R.has(_.investigator_id)?N`<span class="badge badge-info">Assigned</span>`:N`<button class="btn btn-primary btn-sm" type="button" data-assign-id="${_.investigator_id}" aria-label="Assign ${_.username}">${V(t.icon("plus"))} Assign</button>`}
          </div>`);$.innerHTML=V(L.join(""))}else $.innerHTML=N`<p class="field-hint">No active investigators are available.</p>`},T=async()=>{let[R,L]=await Promise.all([q(`/api/v1/admin/investigators?case_id=${encodeURIComponent(e)}`),q(`/api/v1/admin/cases/${encodeURIComponent(e)}/assignments`)]);g=R&&R.investigators||[],p=L&&L.assignments||[],S()},U=(R,L)=>{typeof s=="function"&&s({caseId:e,investigatorId:R,assigned:L})};r.addEventListener("click",async R=>{let L=R.target.closest("[data-assign-id]"),_=R.target.closest("[data-unassign-id]");if(!L&&!_||d)return;if(d=!0,L){let P=L.dataset.assignId,m=u?u.value:"read";t.setLoading(L,!0);try{await q("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:e,investigator_id:P,permission:m})}),U(P,!0),t.toast("Investigator assigned to this case.","success"),await T()}catch(O){t.setLoading(L,!1),t.toast(t.errText(O,"Assignment failed."),"error")}finally{d=!1}return}let h=_.dataset.unassignId;t.setLoading(_,!0);try{await q(`/api/v1/admin/cases/${encodeURIComponent(e)}/assignments/${encodeURIComponent(h)}`,{method:"DELETE"}),U(h,!1),t.toast("Investigator unassigned.","success"),await T()}catch(P){t.setLoading(_,!1),t.toast(t.errText(P,"Unassign failed."),"error")}finally{d=!1}}),T().catch(R=>{if(R.status===401){o(),K();return}k.innerHTML=N`<p class="field-hint">${t.errText(R,"Couldn't load the current assignees.")}</p>`,$.innerHTML=N`<p class="field-hint">${t.errText(R,"Couldn't load the investigator list.")}</p>`})}async function ws(e){let s=pe(),n=!!I.is_demo,a=I.role==="security_admin"&&!n,r=(window.VeilConfig||{}).registrationMode||"invite",o=[],y=!1,u=!1,k=!1,$=[],w=n?`
      <div class="alert alert-info" id="demo-lock-note" role="status">
        <span class="icon">${t.icon("lock")}</span>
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
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${c(I.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${c((I.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${c(I.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${I.expires_at?c(t.formatDateTime(I.expires_at)):"\u2014"}" disabled /></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Security</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Passkey</strong><div class="field-hint">${t.icon("shield")} Sign in with your device</div></div>
                <span class="badge ${s?"badge-success":"badge-outline"}" id="passkey-support-badge">${s?"Available":"Unavailable"}</span>
              </div>
              <p class="field-hint" id="passkey-hint">${s?"Add a passkey on this device. Your password stays as recovery.":"This browser does not support passkeys. Use your password to sign in."}</p>
              <div class="passkey-list" id="passkey-list"></div>
              <div><button class="btn btn-primary" type="button" id="passkey-enroll" ${s&&!n?"":"disabled"}>Add passkey</button></div>
              ${n?'<p class="field-hint" id="passkey-lock-reason">Locked on the shared demo account.</p>':""}
              <p class="field-hint" id="passkey-status" role="status" aria-live="polite"></p>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Recipient keys</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Post-quantum identity</strong><div class="field-hint">${t.icon("shield")} ML-KEM-768 + ML-DSA-65</div></div>
                <span class="badge badge-outline" id="recipient-key-badge">Checking.</span>
              </div>
              <p class="field-hint">Generate hybrid keys on this device. Private seeds stay wrapped in your browser; the vault stores public keys signed by the org root.</p>
              <form id="s-recipient-key-form" novalidate>
                <input class="sr-only" type="text" id="s-recipient-username" name="username" autocomplete="username" value="${c(I.username||"")}" readonly tabindex="-1" aria-label="Handle" />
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
              <div><button class="btn btn-secondary" type="button" id="recipient-vault-recover" disabled>${t.icon("key")} Recover vault with recovery key</button></div>
              <p class="field-hint" id="recipient-vault-hint">Forgot your vault passphrase? Open the stored recovery vault with your offline recovery key and set a new passphrase. Your keys stay on this device.</p>
            </div>
          </div>
          ${a?`
          <div class="card" id="invite-card">
            <div class="card-header"><h2>Registration invites</h2></div>
            <div class="card-body stack-sm">
              <p class="field-hint">Single-use links. Each link creates one account, then stops working. Registration mode on this deployment: <strong>${c(r)}</strong>.</p>
              <div class="field">
                <label for="inv-role">Role</label>
                <select class="select" id="inv-role">
                  <option value="investigator">Investigator</option>
                  <option value="senior_investigator">Senior investigator</option>
                </select>
              </div>
              <div class="field">
                <label for="inv-hours">Expires in hours</label>
                <input class="input" id="inv-hours" type="number" min="1" max="168" value="24" />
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
        </div>
      </div>`;let g=()=>{let b=e.querySelector("#passkey-support-badge"),v=e.querySelector("#passkey-list"),C=e.querySelector("#passkey-enroll");if(b&&(o.length?(b.textContent="Registered ("+o.length+")",b.className="badge badge-success"):s?y&&(b.textContent="None",b.className="badge badge-outline"):(b.textContent="Unsupported",b.className="badge badge-outline")),C&&(C.textContent=o.length?"Add another passkey":"Add passkey"),!!v){if(!y){v.innerHTML="";return}if(!o.length){v.innerHTML='<p class="field-hint">No passkeys registered for this account yet.</p>';return}v.innerHTML=N`
        ${o.map(x=>N`
        <div class="passkey-row" data-passkey-id="${x.id}">
          <div class="passkey-meta">
            <strong>${Xe(x)}</strong>
            <span class="field-hint">Added ${x.created_at?t.formatDate(x.created_at):"-"} \u00b7 ${x.last_used_at?"last used "+t.timeAgo(x.last_used_at):"never used"}</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-remove-passkey="${x.id}" aria-label="Remove this passkey"${V(n?' disabled title="Locked on the shared demo account."':"")}>${V(t.icon("trash"))} Remove</button>
        </div>`)}`,v.querySelectorAll("[data-remove-passkey]").forEach(x=>x.addEventListener("click",()=>d(x.dataset.removePasskey)))}},p=async()=>{try{let b=await q("/api/v1/investigator/passkeys");o=b&&b.passkeys||[],y=!0,g()}catch(b){if(b.status===401){K();return}}},d=b=>{let{overlay:v,close:C}=t.openDialog(`
        <div class="dialog-header"><h2>Remove this passkey?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
        <div class="dialog-body"><p>This passkey will no longer sign in to your account. Your password still works as recovery.</p></div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-danger" id="pk-remove-confirm">${t.icon("trash")} Remove passkey</button>
        </div>`);v.querySelectorAll("[data-dlg-close]").forEach(x=>x.addEventListener("click",()=>C())),v.querySelector("#pk-remove-confirm").addEventListener("click",async()=>{C();try{await q("/api/v1/investigator/passkeys/"+encodeURIComponent(b),{method:"DELETE"}),t.toast("Passkey removed.","success"),await p()}catch(x){if(x.status===401){K();return}t.toast(t.errText(x,"Could not remove the passkey."),"error")}})},f=()=>{let b=e.querySelector("#recipient-key-badge"),v=e.querySelector("#recipient-key-register"),C=e.querySelector("#recipient-vault-recover");b&&(u?(b.textContent="Registered",b.className="badge badge-success"):(b.textContent="Not registered",b.className="badge badge-outline")),v&&!n&&(v.textContent=u?"Replace PQ keys":"Register PQ keys",v.className=u?"btn btn-danger":"btn btn-primary"),C&&(C.disabled=n||!k,!n&&u&&!k&&(C.title="This key was registered before recovery vaults existed."))},i=async()=>{try{let b=await q("/api/v1/investigator/keys/recipient");u=!!(b&&b.key),k=!!(b&&b.key&&b.key.has_recovery_vault),f()}catch(b){if(b.status===401){K();return}let v=e.querySelector("#recipient-key-badge");v&&(v.textContent="Unavailable",v.className="badge badge-outline")}},l=()=>{u=!0,f()};me=p;let S=e.querySelector("#passkey-enroll");S&&S.addEventListener("click",()=>je(S));let T=e.querySelector("#s-recipient-key-form");T&&T.addEventListener("submit",b=>b.preventDefault());let U=e.querySelector("#recipient-key-register");U&&U.addEventListener("click",()=>{if(n)return;let b=e.querySelector("#s-recipient-password");fe=b?b.value:"",u?Ke(U,l):Ce(U,!1,l)});let R=()=>{let{overlay:b,close:v}=t.openDialog(`
        <div class="dialog-header"><h2>Recover vault</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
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
          <button class="btn btn-primary" id="rv-submit">${t.icon("key")} Recover vault</button>
        </div>`);b.querySelectorAll("[data-dlg-close]").forEach(A=>A.addEventListener("click",()=>v()));let C=b.querySelector("#rv-error"),x=A=>{C&&(C.textContent=A,C.classList.toggle("hidden",!A))};b.querySelector("#rv-submit").addEventListener("click",async A=>{let H=A.currentTarget;x("");let M=window.VeilPQ;if(!M){x("The post-quantum module did not load. Reload the page.");return}let z=b.querySelector("#rv-key").value||"",J=b.querySelector("#rv-pass").value||"",re=b.querySelector("#rv-pass2").value||"";if(!z.trim()){x("Enter your offline recovery key.");return}if(J.length<G){x("The new vault passphrase must be at least "+G+" characters.");return}if(J!==re){x("The two passphrases do not match.");return}t.setLoading(H,!0);let F=null;try{let j=M.parseOfflineRecoveryKey(z),Q=await q("/api/v1/investigator/keys/recipient/recovery");if((Q&&Q.recovery_wrap_meta||{}).kdf!==M.RECOVERY_KDF)throw ee("This build does not support how your recovery vault was wrapped.");let X=M.deriveRecoveryWrapKey(j);M.wipe(j);let ge=await ss(Q.recovery_wrapped_key,X,M.RECOVERY_AAD);F=M.unpackPrivateSeeds(ge),M.wipe(ge);let Z=M.randomVaultSaltHex(),oe=await M.deriveVaultWrapKey(J,Z),le=await we(oe,M.packPrivateSeeds({algorithm:M.RECIPIENT_ALGORITHM_V2,xwingSeed:F.xwingSeed,dsaSeed:F.dsaSeed}),M.VAULT_AAD);await q("/api/v1/investigator/keys/recipient/recover",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wrapped_private_key:le,vault_wrap_meta:{version:1,kdf:M.VAULT_KDF,salt:Z,aad:M.VAULT_AAD}})}),v(),t.toast("Vault recovered. Use your new passphrase to open cases.","success")}catch(j){t.setLoading(H,!1),j&&j.security?x(j.message):j&&j.status===401?(v(),K()):j&&j.status===403?x("The shared demo account cannot recover a vault."):j&&j.status?x(t.errText(j,"The vault could not be recovered.")):x("That recovery key did not open the vault. Check it and try again.")}finally{F&&F.xwingSeed&&(M.wipe(F.xwingSeed),M.wipe(F.dsaSeed))}})},L=e.querySelector("#recipient-vault-recover");L&&L.addEventListener("click",()=>{n||R()});let _=e.querySelector("#inv-status"),h=b=>{_&&(_.textContent=b)},P=b=>`<span class="badge ${b==="active"?"badge-success":b==="used"?"badge-info":"badge-outline"}">${c(b)}</span>`,m=()=>{let b=e.querySelector("#inv-list");if(b){if(!$.length){b.innerHTML='<p class="field-hint">No invites yet.</p>';return}b.innerHTML=V($.map(v=>`
        <div class="row-between" data-invite="${c(v.invite_id)}">
          <div class="passkey-meta">
            <strong>${c((v.role||"").replace(/_/g," "))} ${P(v.status)}</strong>
            <span class="field-hint">Expires ${c(t.formatDateTime(v.expires_at))}</span>
          </div>
          ${v.status==="active"?`<button class="btn btn-ghost btn-sm" type="button" data-revoke-invite="${c(v.invite_id)}">Revoke</button>`:""}
        </div>`).join("")),b.querySelectorAll("[data-revoke-invite]").forEach(v=>v.addEventListener("click",async()=>{v.disabled=!0;try{await q("/api/v1/admin/invites/"+encodeURIComponent(v.dataset.revokeInvite),{method:"DELETE"}),t.toast("Invite revoked.","success"),await O()}catch(C){v.disabled=!1,t.toast(t.errText(C,"Could not revoke the invite."),"error")}}))}},O=async()=>{if(a)try{let b=await q("/api/v1/admin/invites");$=b&&b.invites||[],m()}catch(b){if(b.status===401){K();return}h(t.errText(b,"Invite list unavailable."))}},D=e.querySelector("#inv-create");D&&D.addEventListener("click",async()=>{let b=e.querySelector("#inv-role").value,v=Number(e.querySelector("#inv-hours").value)||24;t.setLoading(D,!0),h("");try{let C=await q("/api/v1/admin/invites",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role:b,expires_hours:v})}),x=window.location.origin+(C.path||"#/register?invite="+C.token),A=e.querySelector("#inv-result"),H=e.querySelector("#inv-link");A&&A.classList.remove("hidden"),H&&(H.value=x,H.select()),h("Invite created. Copy the link now: it is shown once."),await O()}catch(C){h(t.errText(C,"Could not create the invite."))}finally{t.setLoading(D,!1)}});let B=e.querySelector("#inv-copy");B&&B.addEventListener("click",async()=>{let b=e.querySelector("#inv-link");if(!(!b||!b.value))try{await navigator.clipboard.writeText(b.value),t.toast("Invite link copied.","success")}catch{t.toast("Copy failed. Select the link and copy it by hand.","warning")}}),g(),await Promise.all([p(),i(),O()])}return{renderLogin:es,renderRegister:as,renderShell:is,renderPage:qe}})();
