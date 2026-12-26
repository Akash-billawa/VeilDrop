import{a as Pe,b as Cs,c as Es}from"./chunk-CRV3KNTO.js";var Ls=Pe(Cs());var qs=Pe(Es());window.VeilInvestigator=(()=>{let t=window.VeilUI,$=window.VeilCrypto,{html:G,raw:B}=window.VeilHTML,He="",ge="veildrop-investigator",A=null;function Me(e){let s={expires_at:e.expires_at,investigator_id:e.investigator_id,role:e.role,username:e.username,is_demo:!!e.is_demo};try{sessionStorage.setItem(ge,JSON.stringify(s))}catch{}}function Se(){try{return JSON.parse(sessionStorage.getItem(ge)||"null")}catch{return null}}async function q(e,s={}){let a=Object.assign({},s.headers||{}),n=await fetch(He+e,Object.assign({},s,{headers:a,credentials:"same-origin"})),r=null;try{r=await n.json()}catch{}if(!n.ok){let o=new Error(r&&r.detail||"HTTP "+n.status);throw o.status=n.status,o.detail=r&&r.detail,o}return r}function j(){A=null;try{sessionStorage.removeItem(ge)}catch{}window.location.hash="#/investigator/login"}function de(e){let s=String(e||"").replace(/-/g,"+").replace(/_/g,"/"),a=s+"=".repeat((4-s.length%4)%4),n=atob(a),r=new Uint8Array(n.length);for(let o=0;o<n.length;o++)r[o]=n.charCodeAt(o);return r}function W(e){let s=new Uint8Array(e),a="";return s.forEach(n=>{a+=String.fromCharCode(n)}),btoa(a).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function pe(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function $e(e,s){let a=Object.assign({},e,{challenge:de(e.challenge)});return s?(e.user&&(a.user=Object.assign({},e.user,{id:de(e.user.id)})),a.excludeCredentials=(e.excludeCredentials||[]).map(n=>Object.assign({},n,{id:de(n.id)}))):a.allowCredentials=(e.allowCredentials||[]).map(n=>Object.assign({},n,{id:de(n.id)})),a}function Te(e){if(e&&typeof e.toJSON=="function")try{return e.toJSON()}catch{}let s=null;try{s=e.getTransports?e.getTransports():null}catch{}let a={clientDataJSON:W(e.response.clientDataJSON)};return e.response.attestationObject&&(a.attestationObject=W(e.response.attestationObject)),e.response.authenticatorData&&(a.authenticatorData=W(e.response.authenticatorData)),e.response.signature&&(a.signature=W(e.response.signature)),a.userHandle=e.response.userHandle?W(e.response.userHandle):null,{id:e.id||W(e.rawId),rawId:W(e.rawId),type:e.type,transports:s,response:a}}function he(e){A={expires_at:e.expires_at,investigator_id:e.investigator_id,role:e.role,username:e.username,is_demo:!!e.is_demo},Me(A),window.location.hash="#/investigator/overview"}async function Ue(e){if(!pe()){t.toast("This browser does not support passkeys. Use password sign-in.","error");return}t.setLoading(e,!0);try{let s=await q("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),a=await navigator.credentials.get({publicKey:$e(s,!1)});if(!a)throw new Error("Passkey sign-in was cancelled.");let n=await q("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:Te(a)})});he(n)}catch(s){t.setLoading(e,!1),t.toast(t.errText(s,"Passkey sign-in failed. Use password sign-in."),"error")}}async function Ne(e){let s=document.querySelector("#passkey-status"),a=n=>{s&&(s.textContent=n)};if(A&&A.is_demo){a("Locked on the shared demo account.");return}if(!pe()){a("This browser does not support passkeys.");return}t.setLoading(e,!0);try{let n=await q("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),r=await navigator.credentials.create({publicKey:$e(n,!0)});if(!r)throw new Error("Passkey setup was cancelled.");await q("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:Te(r)})}),a("Passkey added. You can sign in with it next time. Your password still works as recovery."),t.toast("Passkey added.","success"),typeof me=="function"&&await me()}catch(n){a("Passkey setup failed. You can try again."),t.toast(t.errText(n,"Passkey setup failed."),"error")}finally{t.setLoading(e,!1)}}function Ve(e,s){let{overlay:a,close:n}=t.openDialog(`
      <div class="dialog-header"><h2>Replace your PQ keys?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
      <div class="dialog-body stack-sm">
        <p>Your current recipient key is retired. Cases already sealed to it can only be opened with the recovery seed you saved when you registered it.</p>
        <p>A new key pair is generated on this device and signed by the org root.</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-ghost" data-dlg-close>Cancel</button>
        <button class="btn btn-danger" id="rk-replace-confirm">${t.icon("alert")} Replace PQ keys</button>
      </div>`);a.querySelectorAll("[data-dlg-close]").forEach(r=>r.addEventListener("click",()=>n())),a.querySelector("#rk-replace-confirm").addEventListener("click",()=>{n(),Ce(e,!0,s)})}async function Ce(e,s,a){let n=document.querySelector("#recipient-key-status"),r=p=>{n&&(n.textContent=p)};if(A&&A.is_demo){r("Locked on the shared demo account.");return}let o=window.VeilPQ,b=window.VeilCrypto;if(!o||!b){r("Post-quantum module unavailable.");return}if(!fe){r("Enter your password to wrap your private keys.");return}t.setLoading(e,!0);try{let p=await fetch("/api/v1/config"),w=p.ok?await p.json():{},_=o.generateRecipientKeyMaterial(o.RECIPIENT_ALGORITHM_V2),x=await o.deriveSecretWrapKey(fe,w.case_code_salt||"",A.investigator_id),f=await b.aesGcmEncrypt(x,o.packPrivateSeeds(_),b.toBytes("veildrop-recipient-seeds|v1")),v=b.bytesToHex(ve(ve(f.nonce,f.ciphertext),f.tag)),i=await q("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:b.bytesToHex(_.kemPublicKey),mldsa_public_key:b.bytesToHex(_.dsaPublicKey),x25519_public_key:b.bytesToHex(_.xPublicKey),wrapped_private_key:v,algorithm:_.algorithm,replace_existing:!!s})});r("Registered. The org root signed your public keys ("+(i.algorithm||"")+")."),t.toast(s?"Recipient PQ keys replaced.":"Recipient PQ keys registered.","success"),typeof a=="function"&&a()}catch(p){if(p.status===401){j();return}if(p.status===409){r(t.errText(p,"A recipient key is already registered.")),t.toast(t.errText(p,"A recipient key is already registered."),"warning"),typeof a=="function"&&a();return}r("Registration failed. "+t.errText(p,"Try again.")),t.toast(t.errText(p,"Recipient key registration failed."),"error")}finally{t.setLoading(e,!1)}}function ve(e,s){let a=new Uint8Array(e.length+s.length);return a.set(e,0),a.set(s,e.length),a}function ee(e){let s=new Error(e);return s.security=!0,s}let fe="",me=null;function se(e){return e>=1024*1024?(e/(1024*1024)).toFixed(1)+" MB":e>=1024?Math.round(e/1024)+" KB":(e||0)+" B"}function Ee(e){return!e||e==="application/octet-stream"?"File":e.includes("pdf")?"PDF":e.includes("spreadsheet")||e.includes("excel")||e.includes("csv")?"Spreadsheet":e.includes("image")?"Image":e.includes("zip")||e.includes("archive")?"Archive":e.includes("json")||e.includes("text")?"Text":e.split("/").pop().toUpperCase()}function Be(e){return!e||!e.status?"The vault could not be reached. Check your connection and try again.":e.status===401||e.status===403?"That handle and password don't match.":e.status===429?"Too many attempts. Wait a moment and try again.":e.status===400||e.status===422?"Check your handle and password and try again.":e.status>=500?"The vault had a problem. Try again in a moment.":"Sign-in failed. Try again."}let je={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function te(e){return je[e]||e||"Unknown"}function ue(e){return e==="open"||e==="under_review"?"badge-success":e==="closed"||e==="expired"?"badge-outline":"badge-info"}function ae(e){return e.reporter_meta&&e.reporter_meta.category||"Uncategorized"}let Ke=["security_admin"];function Le(){return!!A&&Ke.includes(A.role)}function Ye(e){return e.envelope_known?e.envelope?"Sealed":e.envelope_any?"Not sealed to you":"None issued":'<span title="Not reported by the case listing">-</span>'}function Fe(e){let s=Number(e&&e.memory_cost)||0,a=s>=1024?Math.round(s/1024)+" MiB":s+" KiB";return"argon2id \xB7 t="+(e?e.time_cost:"?")+" m="+a+" p="+(e?e.parallelism:"?")}let Ge={1:"hpke-dhkem-x25519-hkdf-sha256-aes256gcm",2:"hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm"};function We(e){let s=(e&&e.transports?e.transports:[]).filter(Boolean).join(", ");return"Device passkey"+(s?" ("+s+")":"")}function c(e){return t.esc(e)}function K(e,s,a){let n=/Couldn't/i.test(s)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${e}</div><h2>${s}</h2><p>${a}</p>${n}</section>`}let Ae=!1;function Je(){Ae||(Ae=!0,document.addEventListener("click",e=>{e.target.closest("[data-retry]")&&window.location.reload()}))}function ze(e){A=Se();let s=window.VeilConfig||{},a=s.demoViewer&&s.demoViewer.username&&s.demoViewer.password?s.demoViewer:null;e.innerHTML=`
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
            </div>${a?`
              <section class="card card-pad mt-4" id="viewer-demo-box" aria-labelledby="viewer-demo-title">
                <h2 id="viewer-demo-title">Viewer demo</h2>
                <p class="field-hint">Shared read-only demo account. You can open and decrypt assigned cases; sending messages and burn-on-read are disabled.</p>
                <div class="field">
                  <span class="field-hint">Handle</span>
                  <div class="mono">${c(a.username)}</div>
                </div>
                <div class="field">
                  <span class="field-hint">Password</span>
                  <div class="mono">${c(a.password)}</div>
                </div>
              </section>`:""}
          </div>
        </main>
      </div>`,t.secretToggles(e);let n=e.querySelector("#login-form"),r=n.querySelector("#i-username"),o=n.querySelector("#i-password"),b=n.querySelector('button[type="submit"]'),p=e.querySelector("#login-error"),w=e.querySelector("#login-error-text"),_=l=>{l.closest(".field").classList.remove("invalid"),l.setAttribute("aria-invalid","false");let u=l.closest(".field").querySelector(".field-error");u&&(u.textContent="")},x=(l,u)=>{l.closest(".field").classList.add("invalid"),l.setAttribute("aria-invalid","true");let g=l.closest(".field").querySelector(".field-error");g&&(g.textContent=u)},f=()=>{p&&p.classList.add("hidden"),w&&(w.textContent="")},v=l=>{p&&w&&(w.textContent=l,p.classList.remove("hidden")),t.toast(l,"error")};[r,o].forEach(l=>l.addEventListener("input",()=>{_(l),f()})),n.addEventListener("submit",async l=>{l.preventDefault();let u=r.value.trim().toLowerCase(),g=o.value.trim();_(r),_(o),f();let T=!0,L=null;if(u||(x(r,"Enter your handle."),L=r,T=!1),g||(x(o,"Enter your recovery password."),L=L||o,T=!1),!T){L&&L.focus();return}t.setLoading(b,!0),b.textContent="Signing in\u2026";try{let H=await q("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:u,password:g})});he(H)}catch(H){t.setLoading(b,!1),b.textContent="Sign in",v(Be(H))}});let i=e.querySelector("#passkey-login");if(i&&i.addEventListener("click",()=>Ue(i)),!pe()&&i){i.disabled=!0;let l=e.querySelector("#passkey-hint");l&&(l.textContent="This browser has no passkey support. Use password sign-in.")}}let F=12;async function we(e,s,a){let n=window.VeilCrypto,r=await n.aesGcmEncrypt(e,s,n.toBytes(a));return n.bytesToHex(ve(ve(r.nonce,r.ciphertext),r.tag))}async function Qe(e,s,a){let n=window.VeilCrypto,r=n.hexToBytes(e);if(r.length<28)throw new Error("wrapped blob is too short");return n.aesGcmDecrypt(s,r.slice(12,r.length-16),r.slice(0,12),r.slice(r.length-16),n.toBytes(a))}function Ze(e,s){let a=new Blob([s+`
`],{type:"text/plain"}),n=URL.createObjectURL(a),r=document.createElement("a");r.href=n,r.download=e,document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e3)}async function Xe(e,s){let a=s&&s.query||{},n=String(a.invite||"");if(n)try{window.history.replaceState(null,"",window.location.pathname+window.location.search+"#/register")}catch{}let r=await q("/api/v1/config").catch(()=>({})),o=String(r&&r.registration_mode||"invite");if(o==="closed"){e.innerHTML=B(`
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
        </div>`);return}e.innerHTML=B(`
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
                  <input class="input mono" id="reg-invite" type="text" autocomplete="off" spellcheck="false" value="${c(n)}" aria-describedby="reg-invite-hint" />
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
                  <p class="field-hint" id="reg-password-hint">At least ${F} characters. Used only to sign in.</p>
                </div>
                <div class="field">
                  <label for="reg-passphrase">Vault passphrase</label>
                  <div class="secret-input">
                    <input class="input" id="reg-passphrase" type="password" autocomplete="new-password" aria-describedby="reg-passphrase-hint" />
                    <button class="btn-icon" type="button" data-secret-toggle="reg-passphrase" aria-label="Show vault passphrase">${t.icon("eye")}</button>
                  </div>
                  <input class="input" id="reg-passphrase2" type="password" autocomplete="new-password" placeholder="Repeat vault passphrase" aria-label="Repeat vault passphrase" />
                  <p class="field-hint" id="reg-passphrase-hint">Separate from your password. It unlocks your private keys on this device and never leaves the browser. At least ${F} characters.</p>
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
      </div>`),t.secretToggles(e);let b=e.querySelector("#register-form"),p=e.querySelector("#reg-invite"),w=e.querySelector("#reg-username"),_=e.querySelector("#reg-password"),x=e.querySelector("#reg-password2"),f=e.querySelector("#reg-passphrase"),v=e.querySelector("#reg-passphrase2"),i=e.querySelector("#reg-recovery-value"),l=e.querySelector("#reg-recovery-copy"),u=e.querySelector("#reg-recovery-download"),g=e.querySelector("#reg-recovery-confirm"),T=e.querySelector("#reg-submit"),L=e.querySelector("#reg-error"),H=e.querySelector("#reg-error-text"),N=e.querySelector("#reg-status"),h="",C=k=>{L&&H&&(H.textContent=k,L.classList.remove("hidden")),t.toast(k,"error")},I=()=>{L&&L.classList.add("hidden")},M=()=>{T&&(T.disabled=!(h&&g&&g.checked))};e.querySelector("#reg-recovery-generate").addEventListener("click",()=>{let k=window.VeilPQ;if(!k){C("The post-quantum module did not load. Reload the page.");return}h=k.generateOfflineRecoveryKey().formatted,i&&(i.textContent=h),l&&(l.disabled=!1),u&&(u.disabled=!1),g&&(g.checked=!1),M(),N&&(N.textContent="Recovery key generated. Save it before you continue.")}),l&&l.addEventListener("click",async()=>{if(h)try{await navigator.clipboard.writeText(h),t.toast("Recovery key copied.","success")}catch{t.toast("Copy failed. Select the key and copy it by hand.","warning")}}),u&&u.addEventListener("click",()=>{h&&Ze("veildrop-recovery-key.txt",`VeilDrop offline recovery key

`+h+`

Keep this file offline. It opens your vault if you forget the vault passphrase.
`)}),g&&g.addEventListener("change",M),[w,_,x,f,v,p].forEach(k=>{k&&k.addEventListener("input",I)}),b&&b.addEventListener("submit",k=>k.preventDefault()),T&&T.addEventListener("click",async()=>{I();let k=window.VeilPQ,O=window.VeilCrypto;if(!k||!O){C("The post-quantum module did not load. Reload the page.");return}let D=(w.value||"").trim(),U=_.value||"",y=f.value||"",d=p?(p.value||"").trim():"";if(!D){C("Enter a handle."),w.focus();return}if(U.length<F){C("The sign-in password must be at least "+F+" characters."),_.focus();return}if(U!==x.value){C("The two passwords do not match."),x.focus();return}if(y.length<F){C("The vault passphrase must be at least "+F+" characters."),f.focus();return}if(y!==v.value){C("The two vault passphrases do not match."),v.focus();return}if(o==="invite"&&!d){C("Enter the invite token from your invite link.");return}if(!h){C("Generate and save an offline recovery key first.");return}if(!g.checked){C("Confirm that you saved the offline recovery key.");return}t.setLoading(T,!0),T.textContent="Creating account\u2026";let S=null,m=null;try{S=k.generateRecipientKeyMaterial(k.RECIPIENT_ALGORITHM_V2),k.selfTestRecipientKey(S),m=k.packPrivateSeeds(S);let E=k.randomVaultSaltHex(),R=await k.deriveVaultWrapKey(y,E),P=await we(R,m,k.VAULT_AAD),J=k.parseOfflineRecoveryKey(h),z=k.deriveRecoveryWrapKey(J),re=await we(z,m,k.RECOVERY_AAD);k.wipe(J);let Y=await q("/api/v1/investigator/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:D,password:U,invite_token:d,mlkem_public_key:O.bytesToHex(S.kemPublicKey),mldsa_public_key:O.bytesToHex(S.dsaPublicKey),x25519_public_key:O.bytesToHex(S.xPublicKey),wrapped_private_key:P,vault_wrap_meta:{version:1,kdf:k.VAULT_KDF,salt:E,aad:k.VAULT_AAD},recovery_wrapped_key:re,recovery_wrap_meta:{version:1,kdf:k.RECOVERY_KDF,aad:k.RECOVERY_AAD},algorithm:S.algorithm})});h="",he(Y)}catch(E){t.setLoading(T,!1),T.textContent="Create account",E&&E.status===409?C("That handle is already taken. Pick another one."):E&&E.status===403?C("Registration is closed on this deployment."):E&&(E.status===400||E.status===422)?C(t.errText(E,"Check the form and try again.")):C(t.errText(E,"The account could not be created. Try again."))}finally{m&&k.wipe(m),S&&(k.wipe(S.xwingSeed),k.wipe(S.dsaSeed))}}),M()}let es={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function ss(e,s,a){if(A=Se(),!A){window.location.hash="#/investigator/login";return}let n=(A.username||"").split(/[.\-_\s]+/).filter(Boolean).map(u=>u[0]).join("").toUpperCase().slice(0,2)||"IN";e.innerHTML=`
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(es).map(([u,g])=>`
              <a class="nav-item ${u===s?"active":""}" href="#/investigator/${u}"${u===s?' aria-current="page"':""}>
                ${t.icon(g.icon)} <span>${g.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${c(n)}</span>
            <div>
              <div class="t-sm t-semibold">${c(A.username||"Investigator")}</div>
              <div class="t-xs muted">${c((A.role||"investigator").replace(/_/g," ")+(A.is_demo?" \xB7 demo, read-only":""))}</div>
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
      </div>`,e.querySelector("[data-logout]").addEventListener("click",()=>{q("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),j()});let r=e.querySelector(".sidebar"),o=e.querySelector(".sidebar-backdrop"),b=e.querySelector("[data-menu-toggle]"),p=({restoreFocus:u=!1}={})=>{r.classList.remove("open"),o.classList.remove("open"),b.setAttribute("aria-expanded","false"),u&&b.focus()};b.addEventListener("click",()=>{let u=!r.classList.contains("open");if(r.classList.toggle("open",u),o.classList.toggle("open",u),b.setAttribute("aria-expanded",String(u)),u){let g=r.querySelector(".nav-item");g&&g.focus()}}),e.querySelectorAll("[data-sidebar-close], .nav-item").forEach(u=>u.addEventListener("click",()=>p())),r.addEventListener("keydown",u=>{u.key==="Escape"&&r.classList.contains("open")&&(u.preventDefault(),p({restoreFocus:!0}))}),Je();let w=e.querySelector("[data-search]"),_=e.querySelector("[data-search-count]"),x=e.querySelector("[data-search-toggle]"),f=e.querySelector(".topbar"),v=e.querySelector("#page-host"),i=()=>{let u=w.value.trim(),g=u.toLowerCase(),T=Array.from(v.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),L=(I,M)=>I.dataset.caseId||I.dataset.href||I.getAttribute("href")||"row-"+M,H=new Set(T.map((I,M)=>L(I,M))).size,N=new Set;T.forEach((I,M)=>{let k=!g||I.textContent.toLowerCase().includes(g);I.hidden=!k,k&&N.add(L(I,M))});let h=N.size,C=v.querySelector(".search-empty");g&&T.length&&h===0?C||(C=document.createElement("div"),C.className="empty search-empty",C.innerHTML=G`<div class="empty-icon">${B(t.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${u}”. Clear the filter to see all cases.</p>`,v.appendChild(C)):C&&C.remove(),g&&T.length?(_.textContent=h+" of "+H+" cases",_.classList.add("show")):(_.textContent="",_.classList.remove("show"))},l=({restoreFocus:u=!1}={})=>{f.classList.remove("search-open"),x.setAttribute("aria-expanded","false"),w.value="",i(),u&&x.focus()};w.addEventListener("input",i),w.addEventListener("keydown",u=>{u.key==="Escape"&&f.classList.contains("search-open")&&(u.preventDefault(),l({restoreFocus:!0}))}),x&&x.addEventListener("click",()=>{let u=!f.classList.contains("search-open");f.classList.toggle("search-open",u),x.setAttribute("aria-expanded",String(u)),u?w.focus():l()}),new MutationObserver(i).observe(v,{childList:!0,subtree:!0}),q("/api/v1/investigator/session").catch(u=>{u.status===401&&(j(),t.toast("Your session expired. Sign in again.","warning"))}),qe(e,s,a)}function qe(e,s,a){let n=e.querySelector("#page-host");s==="overview"?ts(n):s==="cases"?ns(n):s==="critical"?rs(n):s==="case"?os(n,a):s==="security"?bs(n):s==="audit"?gs(n):s==="settings"&&fs(n)}function ke(e){e.querySelectorAll("[data-href]").forEach(s=>s.addEventListener("click",a=>{let n=a.target.closest("[data-href]");n&&(a.target.closest("button")||a.target.closest("a")||a.target.closest("input")||n.dataset.href.startsWith("http")||(window.location.hash=n.dataset.href))}))}async function ts(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=((await q("/api/v1/investigator/cases")).cases||[]).filter(l=>l.case_id)}catch(i){if(i.status===401){j();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${K(t.icon("alert"),"Couldn't load cases",c(t.errText(i,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let a=s.filter(i=>i.status!=="closed"&&i.status!=="expired"),n=a.filter(i=>i.status==="waiting"),r=Date.now(),o=a.filter(i=>i.expires_at&&new Date(i.expires_at).getTime()-r<=7*864e5),b=s.filter(i=>i.status==="closed"||i.status==="expired"),p=s.filter(i=>i.status!=="expired").slice().sort((i,l)=>new Date(l.created_at)-new Date(i.created_at)).slice(0,4),w=a.filter(i=>i.expires_at).sort((i,l)=>new Date(i.expires_at)-new Date(l.expires_at)).slice(0,4),_=new Date().getHours(),x=_<12?"Good morning":_<18?"Good afternoon":"Good evening",f=A.username||"Investigator",v=i=>`
      <a class="case-row" href="#/investigator/case/${encodeURIComponent(i.case_id)}" data-case-id="${c(i.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${ue(i.status)}"><span class="dot"></span> ${c(te(i.status))}</span>
            <span class="badge badge-outline mono">${c(i.case_id)}</span>
          </div>
          <div class="case-title">${c(ae(i))}</div>
          <div class="case-meta-line">${i.expires_at?"Expires "+t.timeAgo(i.expires_at):"No expiry"} \xB7 ${c(i.permission||"read")} access</div>
        </div>
      </a>`;e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${x}, ${c(f)}</h1>
            <p class="page-sub">${t.formatDate(new Date)} \xB7 ${a.length} active case${a.length===1?"":"s"} assigned to you</p>
          </div>
          <div class="row">
            <button class="btn btn-secondary" data-go="/investigator/cases">${t.icon("file")} All cases</button>
          </div>
        </div>

        <div class="grid g4 metric-grid">
          <div class="card metric"><span class="metric-label">Active cases</span><span class="metric-value">${a.length}</span><span class="metric-delta">Assigned to you</span></div>
          <div class="card metric"><span class="metric-label">Awaiting action</span><span class="metric-value">${n.length}</span><span class="metric-delta">Status: waiting</span></div>
          <div class="card metric"><span class="metric-label">Expiring \u2264 7 days</span><span class="metric-value">${o.length}</span><span class="metric-delta">Review before retention</span></div>
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${b.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Recently created</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${p.length?p.map(v).join(""):K(t.icon("file"),"No cases yet","Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Expiring soonest</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${w.length?w.map(v).join(""):K(t.icon("clock"),"Nothing expiring","Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`,ke(e)}let as=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],ne=6;async function ns(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s,a=Le();try{if(a)try{s=((await q("/api/v1/admin/cases")).cases||[]).filter(l=>l.case_id).map(l=>({...l,envelope_known:l.envelope_known===!0}))}catch(i){if(i.status!==403)throw i;a=!1}a||(s=((await q("/api/v1/investigator/cases")).cases||[]).filter(l=>l.case_id).map(l=>({...l,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(i){if(i.status===401){j();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${K(t.icon("alert"),"Couldn't load cases",c(t.errText(i,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n="active",r="all",o="created",b="desc",p=1,w=[...new Set(s.map(i=>ae(i)))].sort(),_=()=>{let i=s.slice();n==="active"&&(i=i.filter(h=>h.status!=="closed"&&h.status!=="expired")),n==="resolved"&&(i=i.filter(h=>h.status==="closed"||h.status==="expired")),n==="unassigned"&&(i=i.filter(h=>!h.is_assigned)),r!=="all"&&(i=i.filter(h=>ae(h)===r)),i.sort((h,C)=>{let I=o==="created"?"created_at":"expires_at",M=h[I]?new Date(h[I]).getTime():null,k=C[I]?new Date(C[I]).getTime():null;return M===null&&k===null?0:M===null?1:k===null?-1:b==="asc"?M-k:k-M});let l=Math.max(1,Math.ceil(i.length/ne));p=Math.min(p,l);let u=i.slice((p-1)*ne,p*ne),g=e.querySelector("#cases-tbody"),T=b==="asc"?"\u25B2":"\u25BC";e.querySelectorAll(".th-sort").forEach(h=>{let C=h.dataset.sort===o;h.classList.toggle("sorted",C),h.querySelector(".sort-arrow").textContent=C?T:"";let I=h.closest("th");I&&I.setAttribute("aria-sort",C?b==="asc"?"ascending":"descending":"none")});let L={all:s.length,active:s.filter(h=>h.status!=="closed"&&h.status!=="expired").length,resolved:s.filter(h=>h.status==="closed"||h.status==="expired").length,unassigned:s.filter(h=>!h.is_assigned).length};e.querySelectorAll(".tab").forEach(h=>{let C=h.dataset.tab===n;h.setAttribute("aria-selected",String(C)),h.tabIndex=C?0:-1;let I=h.querySelector(".tab-count");I&&(I.textContent=L[h.dataset.tab])});let H=e.querySelector("#cases-panel");H&&H.setAttribute("aria-labelledby","cases-tab-"+n);let N=e.querySelector(".page-head .page-sub");if(N&&(N.textContent=`${L.active} active \xB7 ${L.resolved} closed or expired`),e.querySelector(".pagination-info").textContent=`${i.length?(p-1)*ne+1:0}\u2013${Math.min(p*ne,i.length)} of ${i.length}`,e.querySelector("#page-prev").disabled=p<=1,e.querySelector("#page-next").disabled=p>=l,!u.length){g.innerHTML=G`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${B(t.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;return}g.innerHTML=u.map(h=>`
        <tr data-href="/investigator/case/${encodeURIComponent(h.case_id)}" data-case-id="${c(h.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${c(ae(h))}</div>
            <div class="mono muted">${c(h.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${ue(h.status)}"><span class="dot"></span> ${c(te(h.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${c(h.permission||(h.is_assigned?"read":"unassigned"))}</td>
          <td data-label="Envelope" class="cell-secondary">${Ye(h)}</td>
          <td data-label="Created" class="cell-secondary">${t.timeAgo(h.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${h.expires_at?t.formatDate(h.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${h.is_assigned?`<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(h.case_id)}" aria-label="Open case ${c(h.case_id)}">${t.icon("arrow")}</a>`:`<button class="btn btn-primary btn-xs" data-assign="${c(h.case_id)}" aria-label="Assign case ${c(h.case_id)} to me">${t.icon("plus")} Assign</button>`}
          </td>
        </tr>`).join(""),ke(e)},x={all:s.length,active:s.filter(i=>i.status!=="closed"&&i.status!=="expired").length,resolved:s.filter(i=>i.status==="closed"||i.status==="expired").length,unassigned:s.filter(i=>!i.is_assigned).length};e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${x.active} active \xB7 ${x.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${t.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${as.map(i=>`<button class="tab" role="tab" id="cases-tab-${i.key}" aria-selected="${i.key===n}" aria-controls="cases-panel" tabindex="${i.key===n?0:-1}" data-tab="${i.key}">${i.label}<span class="tab-count">${x[i.key]}</span></button>`).join("")}
        </div>

        <div class="card" id="cases-panel" role="tabpanel" aria-labelledby="cases-tab-active" tabindex="0">
          <div class="card-toolbar">
            <span class="field-hint">${a?"All cases in the vault. Unassigned cases show an Assign button.":"Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${w.map(i=>`<option value="${c(i)}">${c(i)}</option>`).join("")}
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
      </div>`;let f=(i,l)=>{if(n=i,p=1,_(),l){let u=e.querySelector("#cases-tab-"+i);u&&u.focus()}};e.querySelectorAll(".tab").forEach(i=>i.addEventListener("click",()=>f(i.dataset.tab,!1)));let v=e.querySelector('.tabs[role="tablist"]');v&&v.addEventListener("keydown",i=>{let l=Array.from(v.querySelectorAll('[role="tab"]')),u=l.indexOf(document.activeElement);if(u<0)return;let g=null;i.key==="ArrowRight"||i.key==="ArrowDown"?g=l[(u+1)%l.length]:i.key==="ArrowLeft"||i.key==="ArrowUp"?g=l[(u-1+l.length)%l.length]:i.key==="Home"?g=l[0]:i.key==="End"&&(g=l[l.length-1]),g&&(i.preventDefault(),f(g.dataset.tab,!0))}),e.querySelector("#case-category").addEventListener("change",i=>{r=i.target.value,p=1,_()}),e.querySelectorAll(".th-sort").forEach(i=>i.addEventListener("click",()=>{i.dataset.sort===o?b=b==="asc"?"desc":"asc":(o=i.dataset.sort,b="desc"),p=1,_()})),e.querySelector("#page-prev").addEventListener("click",()=>{p>1&&(p--,_())}),e.querySelector("#page-next").addEventListener("click",()=>{p++,_()}),e.addEventListener("click",async i=>{let l=i.target.closest("[data-assign]");if(!l)return;i.stopPropagation();let u=l.dataset.assign;l.disabled=!0,l.textContent="Assigning\u2026";try{await q("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:u,investigator_id:A.investigator_id,permission:"admin"})}),t.toast("Case assigned to you.","success");let g=s.find(T=>T.case_id===u);g&&(g.is_assigned=!0,g.permission="admin"),_()}catch(g){t.toast(t.errText(g,"Assignment failed."),"error"),l.disabled=!1,l.textContent="Assign"}}),_()}let Ie=7;function is(e){let s=[];if(e.status==="waiting"&&s.push("Awaiting your action"),e.expires_at){let a=(new Date(e.expires_at).getTime()-Date.now())/864e5;a<0?s.push("Past retention date"):a<=Ie&&s.push(`Expires in ${Math.max(0,Math.round(a))} day${Math.round(a)===1?"":"s"}`)}return s}async function rs(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=((await q("/api/v1/investigator/cases")).cases||[]).filter(o=>o.case_id)}catch(r){if(r.status===401){j();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${K(t.icon("alert"),"Couldn't load the queue",c(t.errText(r,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let a=s.filter(r=>r.status!=="closed"&&r.status!=="expired").map(r=>({...r,reasons:is(r)})).filter(r=>r.reasons.length).sort((r,o)=>{let b=r.expires_at?new Date(r.expires_at).getTime():1/0,p=o.expires_at?new Date(o.expires_at).getTime():1/0;return b-p}),n=a.length?a.map(r=>`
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
          <div><h1>Needs attention</h1><p class="page-sub">${a.length} of your ${s.length} assigned case${s.length===1?"":"s"}</p></div>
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
              <tbody id="critical-tbody">${n}</tbody>
            </table>
          </div>
        </div>
      </div>`,ke(e)}async function os(e,s){let a=s&&s.id||"";e.innerHTML=G`<div class="card card-pad" aria-busy="true">${B(t.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;let n;try{n=await q("/api/v1/investigator/cases/"+encodeURIComponent(a))}catch(f){if(f.status===401){j();return}if(f.status===410){let l=String(f.detail||"").toLowerCase().indexOf("closed")>=0?"This case was closed.":"This case has expired.";e.innerHTML=G`
          <div class="page">
            <div class="card card-pad">
              ${B(K(t.icon("clock"),"Case is no longer available",c(l+" Closed and expired cases can no longer be opened. Ask for a new assignment or pick another case.")))}
              <div class="row row-tight mt-4">
                <a class="btn btn-secondary" href="#/investigator/cases" data-go="/investigator/cases">Back to cases</a>
              </div>
            </div>
          </div>`;return}let v=f.status===404?"Case not found":"Couldn't load the case";e.innerHTML=G`
        <div class="page">
          <div class="card card-pad">
            ${B(K(t.icon("alert"),v,c(t.errText(f,"The vault is unreachable. Try again."))))}
          </div>
        </div>`;return}let r=["Conversation","Evidence","Security"],o=n.reporter_meta&&n.reporter_meta.category||"Uncategorized";e.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${t.icon("arrow")}</a>
              <span class="badge badge-outline mono">${c(n.case_id)}</span>
              <span class="badge ${ue(n.status)}"><span class="dot"></span> ${c(te(n.status))}</span>
              <span class="badge badge-info">${c(o)}</span>
            </div>
            <h1>Case ${c(n.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${r.map((f,v)=>`<button class="tab" role="tab" id="case-tab-${v}" aria-selected="${v===0}" aria-controls="case-ws" tabindex="${v===0?0:-1}" data-tab="${v}">${f}${v<2?`<span class="tab-count" data-case-count="${v}">${v===0?(n.messages||[]).length:(n.evidence||[]).length}</span>`:""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${c(o)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${c(te(n.status))}</span></div>
                  <div class="kv-row"><span class="kv-label">Your access</span><span class="kv-value">${c(n.permission||"read")}</span></div>
                  <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${t.formatDateTime(n.created_at)}</span></div>
                  <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${n.expires_at?t.formatDateTime(n.expires_at):"\u2014"}</span></div>
                  <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${n.crypto_version}</span></div>
                  <div class="kv-row"><span class="kv-label">Envelope</span><span class="kv-value">${n.envelope?c(n.envelope.algorithm)+" \xB7 k"+n.envelope.key_version:"None issued to you"}</span></div>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-header"><h2>Actions</h2></div>
              <div class="card-body stack-2">
                ${Le()?`<button class="btn btn-secondary btn-block" id="btn-reassign">${t.icon("users")} Assign investigator</button>`:`<p class="field-hint">${t.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;let b=e.querySelector("#case-ws"),p=()=>{e.querySelectorAll("[data-case-count]").forEach(f=>{let v=Number(f.dataset.caseCount);f.textContent=v===0?(n.messages||[]).length:(n.evidence||[]).length})},w=(f,v)=>{e.querySelectorAll(".tab").forEach((l,u)=>{let g=u===f;l.setAttribute("aria-selected",String(g)),l.tabIndex=g?0:-1});let i=e.querySelector("#case-ws");if(i&&i.setAttribute("aria-labelledby","case-tab-"+f),p(),f===0?cs(b,n,p):f===1?ds(b,n):ys(b,n),v){let l=e.querySelector("#case-tab-"+f);l&&l.focus()}};e.querySelectorAll(".tab").forEach((f,v)=>f.addEventListener("click",()=>w(v,!1)));let _=e.querySelector('.tabs[role="tablist"]');_&&_.addEventListener("keydown",f=>{let v=Array.from(_.querySelectorAll('[role="tab"]')),i=v.indexOf(document.activeElement);if(i<0)return;let l=null;f.key==="ArrowRight"||f.key==="ArrowDown"?l=v[(i+1)%v.length]:f.key==="ArrowLeft"||f.key==="ArrowUp"?l=v[(i-1+v.length)%v.length]:f.key==="Home"?l=v[0]:f.key==="End"&&(l=v[v.length-1]),l&&(f.preventDefault(),w(Number(l.dataset.tab),!0))});let x=e.querySelector("#btn-reassign");x&&x.addEventListener("click",()=>hs(n)),w(0,!1)}function ls(e){try{let s=JSON.parse(e);if(s&&typeof s=="object"&&(s.category||s.title)){let a=[];if(s.category&&a.push(`<div class="report-field"><span class="report-label">Category</span><span>${c(s.category)}</span></div>`),s.title&&a.push(`<div class="report-field"><span class="report-label">Title</span><span>${c(s.title)}</span></div>`),s.summary&&a.push(`<div class="report-field"><span class="report-label">Summary</span><span>${c(s.summary)}</span></div>`),s.details&&a.push(`<div class="report-field"><span class="report-label">Details</span><span>${c(s.details)}</span></div>`),a.length)return`<div class="report-body">${a.join("")}</div>`}}catch{}return c(e)}function Re(e,s){let a=e.sender_type==="reporter"?"Reporter":"Investigator";return s&&e._plaintext&&!(e.burn_after_read&&e.sender_type==="reporter"&&!e.consumed_at)?`
        <div class="msg ${e.sender_type==="reporter"?"reporter":"investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${a}</span>
            <span>\xB7</span>
            <span>${t.timeAgo(e.created_at)}</span>
            ${e.burn_after_read?`<span class="badge ${e.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${e.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
          </div>
          <div class="msg-bubble">${ls(e._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally \xB7 AES-256-GCM v${e.crypto_version||1}</span></div>
        </div>`:s&&e.burn_after_read&&e.sender_type==="reporter"&&!e.consumed_at?A&&A.is_demo?`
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
              <strong>${a}</strong>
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
            <strong>${a}</strong>
            ${e.burn_after_read?`<span class="badge ${e.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${e.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
            <span class="field-hint">${t.timeAgo(e.created_at)}</span>
          </div>
          <div class="file-info mt-1">Sealed under the case envelope \xB7 AES-256-GCM v${e.crypto_version||1}</div>
        </div>
      </div>`}function cs(e,s,a){Array.isArray(s.messages)||(s.messages=[]);let n=s.messages,r=s.envelope&&s.envelope.wrapped_dek,o=!!(A&&A.is_demo),b=s.permission!=="read"&&!o,p=s._dek||null,w=!!p;function _(){let x=e.querySelector("#inv-thread");if(!x)return;let f=!!p;x.innerHTML=n.length?n.map(v=>Re(v,f)).join(""):K(t.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation."),x.querySelectorAll("[data-reveal]").forEach(v=>v.addEventListener("click",async()=>{if(A&&A.is_demo){t.toast("The demo account is view-only.","error");return}let i=v.dataset.reveal,l=n.find(L=>L.message_id===i);if(!l||!p)return;let u=v.textContent;v.disabled=!0,v.textContent="Revealing\u2026";let g=null;try{g=await q(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/messages/${encodeURIComponent(i)}/consume`,{method:"POST"})}catch(L){v.disabled=!1,v.textContent=u,t.toast("Couldn't reveal: "+t.errText(L,"the vault didn't respond")+". The message is still sealed.","error");return}let T=null;try{let L=g&&g.ciphertext?g.ciphertext:"",H=g&&g.nonce?g.nonce:"",N=g&&g.tag?g.tag:"",h=g&&g.aad?g.aad:"",C=h?$.parseObjectAad($.hexToBytes(h)):null;if(C&&L&&H&&N){let I=await $.decryptObject(p,C.purpose,C.objectId,$.hexToBytes(L),$.hexToBytes(H),$.hexToBytes(N),C.version);T=$.toUtf8(I)}}catch{T=null}l.consumed_at=new Date().toISOString(),l._plaintext=T,_(),t.toast(T===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")}))}if(e.innerHTML=`
      <div class="card card-pad">
        ${r?`
        <form id="inv-unlock-panel" novalidate ${w?"hidden":""}>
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
            <span>No envelope has been issued to you for this case. Ask an admin to assign you to this case first.</span>
          </div>
        </div>`}
        <div class="thread" id="inv-thread">
          ${n.length?n.map(x=>Re(x,w)).join(""):K(t.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation.")}
        </div>
        ${r?b?`
        <div class="composer mt-4">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="${w?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message"}" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${t.icon("lock")} <span>${w?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"}</span></div>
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
      </div>`,t.secretToggles(e),r){let x=e.querySelector("#inv-unlock"),f=e.querySelector("#inv-unlock-panel"),v=e.querySelector("#inv-recovery"),i=e.querySelector("#inv-recovery-error"),l=e.querySelector("#inv-unlock-alert"),u=e.querySelector("#inv-unlock-alert-text"),g=e.querySelector("#inv-msg"),T=e.querySelector("#inv-send"),L=e.querySelector("#inv-composer-note span"),H=x?x.innerHTML:"",N=k=>{if(!g)return;let O=k&&!o;g.disabled=!O,T&&(T.disabled=!O);let D=e.querySelector("#inv-burn");D&&(D.disabled=!O),o?(g.placeholder="View-only demo account",L&&(L.textContent="View-only demo: sending messages and burn-on-read are disabled.")):(g.placeholder=k?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message",L&&(L.textContent=k?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"))};N(w);let h=()=>{v&&(v.closest(".field").classList.remove("invalid"),v.setAttribute("aria-invalid","false")),i&&(i.textContent=""),l&&l.classList.add("hidden"),u&&(u.textContent="")},C=k=>{l&&u&&(u.textContent=k,l.classList.remove("hidden"))},I=()=>{x&&(t.setLoading(x,!1),x.innerHTML=B(H))},M=(k,O)=>{I(),C(k),O&&v&&v.focus()};if(v&&v.addEventListener("input",h),f&&f.addEventListener("submit",async k=>{k.preventDefault();let O=v.value.trim();if(h(),!O){v.closest(".field").classList.add("invalid"),v.setAttribute("aria-invalid","true"),i&&(i.textContent="Enter your password or the reporter's case code."),v.focus();return}let D=String(s.envelope&&s.envelope.algorithm||""),U=D.startsWith("hybrid-");if(U&&window.VeilPQ&&window.VeilPQ.ENVELOPE_ALGORITHMS.indexOf(D)<0){M("This case uses an envelope algorithm this build does not support. Update the page and try again.",!0);return}let y=s.reporter_envelope&&s.reporter_envelope.wrapped_dek?s.reporter_envelope:!U&&s.envelope&&s.envelope.wrapped_dek?s.envelope:null;t.setLoading(x,!0),x.textContent="Decrypting\u2026";try{let d=window.VeilPQ,S=null;if(d&&U)try{let m=await q("/api/v1/config").catch(()=>({})),E=await q("/api/v1/investigator/keys/recipient"),R=E&&E.key;if(R){let P=$.hexToBytes(R.mlkem_public_key),J=$.hexToBytes(R.mldsa_public_key),z=$.hexToBytes(R.x25519_public_key),re=$.hexToBytes(R.root_signature),V=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",Q=V?$.hexToBytes(V):null,Oe=!E.root_public_key||String(E.root_public_key).toLowerCase()===V.toLowerCase(),Z=String(R.algorithm||"");if(Z!==d.RECIPIENT_ALGORITHM_V1&&Z!==d.RECIPIENT_ALGORITHM_V2)throw ee("This build does not support the algorithm of your recipient key.");let ye=D===d.ENVELOPE_ALGORITHM_V2?d.RECIPIENT_ALGORITHM_V2:d.RECIPIENT_ALGORITHM_V1;if(Z!==ye)throw ee("This case was sealed to a different recipient key. Your current key cannot open it.");if(Q&&Oe&&d.verifyRecipientKey(Q,re,R.investigator_id,P,J,z,Z)){let X=R&&R.vault_wrap_meta||{},oe,le;if(X.kdf===d.VAULT_KDF)oe=await d.deriveVaultWrapKey(O,X.salt),le=$.toBytes(d.VAULT_AAD);else{if(X.kdf)throw ee("This build does not support how your vault was wrapped.");oe=await d.deriveSecretWrapKey(O,m&&m.case_code_salt||"",R.investigator_id),le=$.toBytes("veildrop-recipient-seeds|v1")}let ce=$.hexToBytes(R.wrapped_private_key),ms=ce.slice(0,12),ws=ce.slice(ce.length-16),ks=ce.slice(12,ce.length-16),xs=await $.aesGcmDecrypt(oe,ks,ms,ws,le),be=d.unpackPrivateSeeds(xs),xe=$.hexToBytes(s.envelope.wrapped_dek),_s=xe.slice(0,d.X25519_PUBLIC_SIZE),Ss=xe.slice(d.X25519_PUBLIC_SIZE,d.X25519_PUBLIC_SIZE+d.MLKEM_CIPHERTEXT_SIZE),$s=xe.slice(d.X25519_PUBLIC_SIZE+d.MLKEM_CIPHERTEXT_SIZE),_e;be.version===2?_e={xwingSeed:be.xwingSeed}:_e={kemSecretKey:d.mlKemKeygen(be.kemSeed).secretKey,xSeed:be.xSeed};let Ts=d.hybridDecapsulateFor(D,Ss,_s,_e);S=await $.unwrapDek(Ts,$s)}else throw ee("Your recipient key did not pass org-root verification.")}}catch(m){if(m&&m.security)throw m;S=null}if(!S){let m=d?d.parseCode(O):null,E=/^[0-9a-fA-F]{64}$/.test(O);if(y&&(m||E)){let R;if(m){let P=await q("/api/v1/config").catch(()=>({}));R=(await d.deriveCaseKeys(m,P&&P.case_code_salt||"")).kek}else R=await $.deriveKek($.hexToBytes(O.toLowerCase()));S=await $.unwrapDek(R,$.hexToBytes(y.wrapped_dek))}else{if(U)throw new Error("unlock failed");M("This case opens only with the reporter's 7-word case code. Check the code and try again.",!0);return}}p=S,s._dek=p;for(let m of n)if(!(!m.aad||m._plaintext)&&!(m.burn_after_read&&m.sender_type==="reporter"&&!m.consumed_at))try{let E=$.parseObjectAad($.hexToBytes(m.aad));if(!E){m._plaintext=null;continue}let R=await $.decryptObject(p,E.purpose,E.objectId,$.hexToBytes(m.ciphertext),$.hexToBytes(m.nonce),$.hexToBytes(m.tag),E.version);m._plaintext=$.toUtf8(R)}catch{m._plaintext=null}_(),f&&(f.hidden=!0),N(!0),I(),t.toast("Conversation decrypted.","success")}catch(d){let S=d&&d.security?d.message:d&&d.status?t.errText(d,"The case could not be unlocked. Try again."):!U&&y?"This case opens only with the reporter's 7-word case code. Check the code and try again.":"That password or case code didn't unlock this case.";M(S,!0)}}),T){let k=async D=>{if(o){t.toast("The demo account is view-only.","error");return}if(!p){t.toast("Unlock the conversation first.","error");return}let U=(g.value||"").trim();if(!U)return;T.disabled=!0;let y=e.querySelector("#inv-burn");y&&(y.disabled=!0);try{let d="msg-"+$.uuid(),S=await $.encryptObject(p,"message",d,$.toBytes(U)),m=$.bytesToHex($.objectAad("message",d)),E=new FormData;E.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:$.bytesToHex(S.nonce),tag:$.bytesToHex(S.tag),aad:m,ciphertext:$.bytesToHex(S.ciphertext),crypto_version:1})),E.append("burn_after_read",String(D));let R=await q(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/messages`,{method:"POST",body:E});n.push({message_id:R.message_id,sender_type:"investigator",ciphertext:$.bytesToHex(S.ciphertext),nonce:$.bytesToHex(S.nonce),tag:$.bytesToHex(S.tag),aad:m,crypto_version:1,burn_after_read:D,consumed_at:null,created_at:R.created_at,_plaintext:U}),_(),typeof a=="function"&&a(),g.value="",D&&t.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),t.toast(D?"Sent as burn-on-read.":"Message sent.","success")}catch(d){d&&(d.status===401||d.detail?.includes("Session")||d.detail?.includes("session"))?t.toast("Session expired. Refresh the page and log in again.","error"):t.toast(t.errText(d,"Failed to send message."),"error")}finally{p&&N(!0)}};T.addEventListener("click",()=>k(!1));let O=e.querySelector("#inv-burn");O&&O.addEventListener("click",()=>{if(o){t.toast("The demo account is view-only.","error");return}if(!p){t.toast("Unlock the conversation first.","error");return}if(!(g.value||"").trim()){t.toast("Write a message first.","error");return}let{overlay:U,close:y}=t.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${t.icon("flame")} Confirm burn-on-read</button>
              </div>`);U.querySelector("[data-confirm-burn]").addEventListener("click",()=>{y(),k(!0)}),U.querySelectorAll("[data-dlg-close]").forEach(d=>d.addEventListener("click",()=>y()))}),g.addEventListener("keydown",D=>{D.key==="Enter"&&(D.ctrlKey||D.metaKey)&&(D.preventDefault(),k(!1))})}}}function ds(e,s){let a=s.evidence||[];e.innerHTML=`
      <div class="card card-pad">
        <div class="alert alert-info alert-spaced">
          <span class="icon">${t.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Encrypted evidence</span>
            <span>Files are encrypted on the reporter's device. Unlock the case on the Conversation tab with your password or the reporter's case code to decrypt a file in your browser. You can also download the sealed ciphertext copy.</span>
          </div>
        </div>
        <div class="evidence-grid">
          ${a.length?a.map(n=>`
            <button type="button" class="card card-clickable ev-item ev-item-btn" data-evidence="${c(n.evidence_id)}" data-searchable>
              <span class="row">
                <span class="file-icon">${t.icon("file")}</span>
                <span class="file-meta">
                  <span class="file-name">${c(Ee(n.content_type))} \xB7 ${c(String(n.evidence_id||"").slice(0,8))}</span>
                  <span class="file-info"><span>${se(n.original_size)} original</span><span>${se(n.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>${n.available===!1?"This file is no longer stored on this server":`Uploaded ${t.timeAgo(n.created_at)} \xB7 sealed`}</span></span>
            </button>`).join(""):K(t.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,e.querySelectorAll(".ev-item").forEach(n=>n.addEventListener("click",async()=>{let r=n.dataset.evidence,o=a.find(f=>String(f.evidence_id)===r);if(!o)return;let{overlay:b,close:p}=t.openDialog(`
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
        </div>`);b.querySelectorAll("[data-dlg-close]").forEach(f=>f.addEventListener("click",()=>p()));let w=b.querySelector("#ev-download"),_=w.innerHTML;w.addEventListener("click",async()=>{if(o.available!==!1){w.disabled=!0,w.textContent="Downloading\u2026";try{let f=await q(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/evidence/${encodeURIComponent(r)}`),v=f.encrypted_data&&f.encrypted_data.match(/.{1,2}/g)||[],i=new Uint8Array(v.map(L=>parseInt(L,16))),l=new Blob([i],{type:"application/octet-stream"}),u=document.createElement("a"),g=URL.createObjectURL(l);u.href=g;let T=(o.object_key||"evidence").split("/").pop();u.download=T.endsWith(".enc")?T:T+".enc",document.body.appendChild(u),u.click(),u.remove(),setTimeout(()=>URL.revokeObjectURL(g),5e3),t.toast("Sealed ciphertext copy downloaded.","success")}catch(f){t.toast(t.errText(f,"Download failed."),"error")}finally{w.disabled=!1,w.innerHTML=B(_)}}});let x=b.querySelector("#ev-decrypt");if(s._dek&&o.available!==!1){x.disabled=!1;let f=x.innerHTML;x.addEventListener("click",async()=>{x.disabled=!0,x.textContent="Decrypting\u2026";try{let v=await q(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/evidence/${encodeURIComponent(r)}`),i=v.crypto_metadata;if(typeof i=="string")try{i=JSON.parse(i)}catch{i={}}i=i||{};let l=i.file_id||i.object_key||o.object_key||"";if(!l)throw new Error("Evidence object id missing from metadata");let u=await $.decryptFileAny(s._dek,l,$.hexToBytes(v.encrypted_data)),g=ps(o.content_type);g===".bin"&&(g=vs(u));let T="veildrop-evidence-"+r.slice(0,8)+g;us(u,T,o.content_type||"application/octet-stream"),t.toast("Evidence decrypted and downloaded.","success")}catch(v){t.toast(t.errText(v,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{x.disabled=!1,x.innerHTML=B(f)}})}}))}function ps(e){if(!e)return".bin";let s={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(s[e])return s[e];let a=e.split("/");return a.length===2&&a[0]==="image"?"."+a[1]:".bin"}function vs(e){let s=e||[];if(s.length>=5&&s[0]===37&&s[1]===80&&s[2]===68&&s[3]===70&&s[4]===45)return".pdf";if(s.length>=3&&s[0]===255&&s[1]===216&&s[2]===255)return".jpg";if(s.length>=8&&s[0]===137&&s[1]===80&&s[2]===78&&s[3]===71&&s[4]===13&&s[5]===10&&s[6]===26&&s[7]===10)return".png";if(s.length>=6&&s[0]===71&&s[1]===73&&s[2]===70&&s[3]===56&&(s[4]===55||s[4]===57)&&s[5]===97)return".gif";if(s.length>=12&&s[0]===82&&s[1]===73&&s[2]===70&&s[3]===70&&s[8]===87&&s[9]===69&&s[10]===66&&s[11]===80)return".webp";if(s.length>=12&&s[0]===82&&s[1]===73&&s[2]===70&&s[3]===70&&s[8]===87&&s[9]===65&&s[10]===86&&s[11]===69)return".wav";if(s.length>=12&&s[0]===82&&s[1]===73&&s[2]===70&&s[3]===70&&s[8]===65&&s[9]===86&&s[10]===73&&s[11]===32)return".avi";if(s.length>=8&&s[4]===102&&s[5]===116&&s[6]===121&&s[7]===112)return".mp4";if(s.length>=10&&s[0]===73&&s[1]===68&&s[2]===51&&(s[3]===2||s[3]===3||s[3]===4))return".mp3";if(s.length>=4&&s[0]===102&&s[1]===76&&s[2]===97&&s[3]===67)return".flac";if(s.length>=27&&s[0]===79&&s[1]===103&&s[2]===103&&s[3]===83&&s[4]===0)return".ogg";if(s.length>=4&&s[0]===26&&s[1]===69&&s[2]===223&&s[3]===163)return".webm";if(s.length>=4&&s[0]===80&&s[1]===75&&(s[2]===3||s[2]===5||s[2]===7)&&(s[3]===4||s[3]===6||s[3]===8)){let r=new TextDecoder("utf-8",{fatal:!1}).decode(s.subarray(0,Math.min(s.length,65536)));return r.includes("word/")?".docx":r.includes("xl/")?".xlsx":r.includes("ppt/")?".pptx":".zip"}if(s.length>=4&&s[0]===82&&s[1]===97&&s[2]===114&&s[3]===33)return".rar";if(s.length>=6&&s[0]===55&&s[1]===122&&s[2]===188&&s[3]===175&&s[4]===39&&s[5]===28)return".7z";if(s.length>=2&&s[0]===31&&s[1]===139)return".gz";if(s.length>=14&&s[0]===66&&s[1]===77&&s[6]===0&&s[7]===0&&s[8]===0&&s[9]===0)return".bmp";if(s.length>=4&&(s[0]===73&&s[1]===73&&s[2]===42&&s[3]===0||s[0]===77&&s[1]===77&&s[2]===0&&s[3]===42))return".tif";let a=s.subarray(0,Math.min(s.length,4096)),n=a.length>0;for(let r=0;r<a.length;r++){let o=a[r];if(o===0||o<9||o>13&&o<32){n=!1;break}}if(n)try{return new TextDecoder("utf-8",{fatal:!0}).decode(a),".txt"}catch{}return".bin"}function us(e,s,a){let n=new Blob([e],{type:a}),r=URL.createObjectURL(n),o=document.createElement("a");o.href=r,o.download=s,document.body.appendChild(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(r),5e3)}function ys(e,s){e.innerHTML=`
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
              <p class="field-hint">No envelope has been issued to you for this case yet. Ask a security admin to assign you to the case.</p>`}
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
      </div>`}async function bs(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=await q("/api/v1/investigator/policy")}catch(n){if(n.status===401){j();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${K(t.icon("alert"),"Couldn't load policy",c(t.errText(n,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let a=s.crypto_active_suite||Ge[s.crypto_active_version]||"crypto suite v"+s.crypto_active_version;e.innerHTML=`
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
                <div class="kv-row"><span class="kv-label">Active suite</span><span class="kv-value mono">${c(a)}</span></div>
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
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">${c(Fe(s.argon2))}</span></div>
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
      </div>`}let ie={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function gs(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=((await q("/api/v1/investigator/audit?limit=200")).events||[]).filter(b=>b.event_id)}catch(o){if(o.status===401){j();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${K(t.icon("alert"),"Couldn't load the audit log",c(t.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let a="all",n=[...new Set(s.map(o=>o.event_type))].sort(),r=()=>{let o=s.slice();a!=="all"&&(o=o.filter(b=>b.severity===a)),e.querySelectorAll(".filter-chip").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.value===a))}),e.querySelector("#audit-count").textContent=`${o.length} events`,e.querySelector("#audit-tbody").innerHTML=o.map(b=>{let p=ie[b.severity]||ie.info,w=b.event_hash?String(b.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${c(b.event_id)}">
            <td data-label="Time" class="cell-secondary">${t.formatDateTime(b.created_at)}</td>
            <td data-label="Severity"><span class="badge ${p.cls}"><span class="dot"></span> ${p.label}</span></td>
            <td data-label="Event"><span class="mono">${c(b.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${c(b.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${c(b.investigator_id?b.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${c(w)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${c(b.event_id)}" aria-label="Open event ${c(b.event_type)}">${t.icon("arrow")}</button>
            </td>
          </tr>`}).join("")||`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${t.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`,e.querySelectorAll("[data-audit]").forEach(b=>b.addEventListener("click",p=>{if(p.target.closest("button, a"))return;let w=s.find(_=>String(_.event_id)===b.dataset.audit);w&&De(w)})),e.querySelectorAll("[data-audit-open]").forEach(b=>b.addEventListener("click",p=>{p.stopPropagation();let w=s.find(_=>String(_.event_id)===b.dataset.auditOpen);w&&De(w)}))};e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${t.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(ie).map(([o,b])=>`<button class="filter-chip" data-value="${o}" aria-pressed="false">${b.label}</button>`).join("")}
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
      </div>`,e.querySelectorAll(".filter-chip").forEach(o=>o.addEventListener("click",()=>{a=o.dataset.value,r()})),e.querySelector('[data-action="export"]').addEventListener("click",()=>{let o="timestamp,severity,event_type,case_id,investigator_id,event_hash",b=s.map(x=>[x.created_at,x.severity,x.event_type,x.case_id||"",x.investigator_id||"",x.event_hash||""].map(f=>'"'+String(f??"").replace(/"/g,'""')+'"').join(",")),p=new Blob([o+`
`+b.join(`
`)],{type:"text/csv"}),w=document.createElement("a"),_=URL.createObjectURL(p);w.href=_,w.download="veildrop-audit.csv",document.body.appendChild(w),w.click(),w.remove(),setTimeout(()=>URL.revokeObjectURL(_),5e3),t.toast("Audit export downloaded.","success")}),r()}function De(e){let s=ie[e.severity]||ie.info,{drawer:a,close:n}=t.openDrawer(`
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
      </div>`);a.querySelectorAll("[data-drawer-close]").forEach(r=>r.addEventListener("click",()=>n()))}function hs(e){let s=`
      <div class="dialog-header">
        <h2>Assign investigator</h2>
        <button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button>
      </div>
      <div class="dialog-body stack">
        <div class="alert alert-info">
          <span class="icon">${t.icon("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Assign by investigator ID</span>
            <span>Paste the recipient's investigator ID. Assigning shares a copy of the case envelope with them.</span>
          </div>
        </div>
        <div class="field">
          <label class="label" for="assign-id">Investigator ID</label>
          <input type="text" class="input mono" id="assign-id" placeholder="00000000-0000-0000-0000-000000000000" autocomplete="off" spellcheck="false" />
          <span class="field-hint">Your own ID is <span class="mono">${c(A&&A.investigator_id||"unknown")}</span>.</span>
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
    `,{overlay:a,close:n}=t.openDialog(s);a.querySelectorAll("[data-dlg-close]").forEach(o=>o.addEventListener("click",()=>n()));let r=a.querySelector("#btn-confirm-assign");r.addEventListener("click",async()=>{let o=a.querySelector("#assign-id").value.trim(),b=a.querySelector("#assign-perm").value;if(!o){t.toast("Enter an investigator ID.","error");return}let p=r.innerHTML;t.setLoading(r,!0),r.textContent="Assigning\u2026";try{await q("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:e.case_id,investigator_id:o,permission:b})}),n(),t.toast("Investigator assigned to this case.","success")}catch(w){t.setLoading(r,!1),r.innerHTML=B(p),w.status===403?t.toast("Your role can't assign cases. A security admin is required.","error"):t.toast(t.errText(w,"Assignment failed."),"error")}})}async function fs(e){let s=pe(),a=!!A.is_demo,n=A.role==="security_admin"&&!a,r=(window.VeilConfig||{}).registrationMode||"invite",o=[],b=!1,p=!1,w=!1,_=[],x=a?`
      <div class="alert alert-info" id="demo-lock-note" role="status">
        <span class="icon">${t.icon("lock")}</span>
        <div class="alert-body">
          <span class="alert-title">Demo account: settings are locked</span>
          <span>This shared demo account is read-only. Passkeys, keys and account settings cannot be changed here.</span>
        </div>
      </div>`:"";e.innerHTML=`
      <div class="page">
        <div class="page-head"><div><h1>Settings</h1><p class="page-sub">Your session and profile.</p></div></div>
        ${x}
        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Profile</h2></div>
            <div class="card-body stack-sm">
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${c(A.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${c((A.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${c(A.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${A.expires_at?c(t.formatDateTime(A.expires_at)):"\u2014"}" disabled /></div>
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
              <div><button class="btn btn-primary" type="button" id="passkey-enroll" ${s&&!a?"":"disabled"}>Add passkey</button></div>
              ${a?'<p class="field-hint" id="passkey-lock-reason">Locked on the shared demo account.</p>':""}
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
                <input class="sr-only" type="text" id="s-recipient-username" name="username" autocomplete="username" value="${c(A.username||"")}" readonly tabindex="-1" aria-label="Handle" />
                <div class="field">
                  <label for="s-recipient-password">Your password (wraps private seeds)</label>
                  <input class="input" id="s-recipient-password" type="password" autocomplete="current-password" aria-describedby="s-recipient-password-hint" ${a?"disabled":""} />
                  <p class="field-hint" id="s-recipient-password-hint">Used only in this browser to wrap your private seeds. It is not saved.</p>
                </div>
              </form>
              <div><button class="btn btn-primary" type="button" id="recipient-key-register" ${a?"disabled":""}>Register PQ keys</button></div>
              ${a?'<p class="field-hint" id="recipient-key-lock-reason">Locked on the shared demo account.</p>':""}
              <p class="field-hint" id="recipient-key-status" role="status" aria-live="polite"></p>
              <hr class="divider" />
              <div><button class="btn btn-secondary" type="button" id="recipient-vault-recover" disabled>${t.icon("key")} Recover vault with recovery key</button></div>
              <p class="field-hint" id="recipient-vault-hint">Forgot your vault passphrase? Open the stored recovery vault with your offline recovery key and set a new passphrase. Your keys stay on this device.</p>
            </div>
          </div>
          ${n?`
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
      </div>`;let f=()=>{let y=e.querySelector("#passkey-support-badge"),d=e.querySelector("#passkey-list"),S=e.querySelector("#passkey-enroll");if(y&&(o.length?(y.textContent="Registered ("+o.length+")",y.className="badge badge-success"):s?b&&(y.textContent="None",y.className="badge badge-outline"):(y.textContent="Unsupported",y.className="badge badge-outline")),S&&(S.textContent=o.length?"Add another passkey":"Add passkey"),!!d){if(!b){d.innerHTML="";return}if(!o.length){d.innerHTML='<p class="field-hint">No passkeys registered for this account yet.</p>';return}d.innerHTML=G`
        ${o.map(m=>G`
        <div class="passkey-row" data-passkey-id="${m.id}">
          <div class="passkey-meta">
            <strong>${We(m)}</strong>
            <span class="field-hint">Added ${m.created_at?t.formatDate(m.created_at):"-"} \u00b7 ${m.last_used_at?"last used "+t.timeAgo(m.last_used_at):"never used"}</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-remove-passkey="${m.id}" aria-label="Remove this passkey"${B(a?' disabled title="Locked on the shared demo account."':"")}>${B(t.icon("trash"))} Remove</button>
        </div>`)}`,d.querySelectorAll("[data-remove-passkey]").forEach(m=>m.addEventListener("click",()=>i(m.dataset.removePasskey)))}},v=async()=>{try{let y=await q("/api/v1/investigator/passkeys");o=y&&y.passkeys||[],b=!0,f()}catch(y){if(y.status===401){j();return}}},i=y=>{let{overlay:d,close:S}=t.openDialog(`
        <div class="dialog-header"><h2>Remove this passkey?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
        <div class="dialog-body"><p>This passkey will no longer sign in to your account. Your password still works as recovery.</p></div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-danger" id="pk-remove-confirm">${t.icon("trash")} Remove passkey</button>
        </div>`);d.querySelectorAll("[data-dlg-close]").forEach(m=>m.addEventListener("click",()=>S())),d.querySelector("#pk-remove-confirm").addEventListener("click",async()=>{S();try{await q("/api/v1/investigator/passkeys/"+encodeURIComponent(y),{method:"DELETE"}),t.toast("Passkey removed.","success"),await v()}catch(m){if(m.status===401){j();return}t.toast(t.errText(m,"Could not remove the passkey."),"error")}})},l=()=>{let y=e.querySelector("#recipient-key-badge"),d=e.querySelector("#recipient-key-register"),S=e.querySelector("#recipient-vault-recover");y&&(p?(y.textContent="Registered",y.className="badge badge-success"):(y.textContent="Not registered",y.className="badge badge-outline")),d&&!a&&(d.textContent=p?"Replace PQ keys":"Register PQ keys",d.className=p?"btn btn-danger":"btn btn-primary"),S&&(S.disabled=a||!w,!a&&p&&!w&&(S.title="This key was registered before recovery vaults existed."))},u=async()=>{try{let y=await q("/api/v1/investigator/keys/recipient");p=!!(y&&y.key),w=!!(y&&y.key&&y.key.has_recovery_vault),l()}catch(y){if(y.status===401){j();return}let d=e.querySelector("#recipient-key-badge");d&&(d.textContent="Unavailable",d.className="badge badge-outline")}},g=()=>{p=!0,l()};me=v;let T=e.querySelector("#passkey-enroll");T&&T.addEventListener("click",()=>Ne(T));let L=e.querySelector("#s-recipient-key-form");L&&L.addEventListener("submit",y=>y.preventDefault());let H=e.querySelector("#recipient-key-register");H&&H.addEventListener("click",()=>{if(a)return;let y=e.querySelector("#s-recipient-password");fe=y?y.value:"",p?Ve(H,g):Ce(H,!1,g)});let N=()=>{let{overlay:y,close:d}=t.openDialog(`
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
        </div>`);y.querySelectorAll("[data-dlg-close]").forEach(E=>E.addEventListener("click",()=>d()));let S=y.querySelector("#rv-error"),m=E=>{S&&(S.textContent=E,S.classList.toggle("hidden",!E))};y.querySelector("#rv-submit").addEventListener("click",async E=>{let R=E.currentTarget;m("");let P=window.VeilPQ;if(!P){m("The post-quantum module did not load. Reload the page.");return}let J=y.querySelector("#rv-key").value||"",z=y.querySelector("#rv-pass").value||"",re=y.querySelector("#rv-pass2").value||"";if(!J.trim()){m("Enter your offline recovery key.");return}if(z.length<F){m("The new vault passphrase must be at least "+F+" characters.");return}if(z!==re){m("The two passphrases do not match.");return}t.setLoading(R,!0);let Y=null;try{let V=P.parseOfflineRecoveryKey(J),Q=await q("/api/v1/investigator/keys/recipient/recovery");if((Q&&Q.recovery_wrap_meta||{}).kdf!==P.RECOVERY_KDF)throw ee("This build does not support how your recovery vault was wrapped.");let Z=P.deriveRecoveryWrapKey(V);P.wipe(V);let ye=await Qe(Q.recovery_wrapped_key,Z,P.RECOVERY_AAD);Y=P.unpackPrivateSeeds(ye),P.wipe(ye);let X=P.randomVaultSaltHex(),oe=await P.deriveVaultWrapKey(z,X),le=await we(oe,P.packPrivateSeeds({algorithm:P.RECIPIENT_ALGORITHM_V2,xwingSeed:Y.xwingSeed,dsaSeed:Y.dsaSeed}),P.VAULT_AAD);await q("/api/v1/investigator/keys/recipient/recover",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wrapped_private_key:le,vault_wrap_meta:{version:1,kdf:P.VAULT_KDF,salt:X,aad:P.VAULT_AAD}})}),d(),t.toast("Vault recovered. Use your new passphrase to open cases.","success")}catch(V){t.setLoading(R,!1),V&&V.security?m(V.message):V&&V.status===401?(d(),j()):V&&V.status===403?m("The shared demo account cannot recover a vault."):V&&V.status?m(t.errText(V,"The vault could not be recovered.")):m("That recovery key did not open the vault. Check it and try again.")}finally{Y&&Y.xwingSeed&&(P.wipe(Y.xwingSeed),P.wipe(Y.dsaSeed))}})},h=e.querySelector("#recipient-vault-recover");h&&h.addEventListener("click",()=>{a||N()});let C=e.querySelector("#inv-status"),I=y=>{C&&(C.textContent=y)},M=y=>`<span class="badge ${y==="active"?"badge-success":y==="used"?"badge-info":"badge-outline"}">${c(y)}</span>`,k=()=>{let y=e.querySelector("#inv-list");if(y){if(!_.length){y.innerHTML='<p class="field-hint">No invites yet.</p>';return}y.innerHTML=B(_.map(d=>`
        <div class="row-between" data-invite="${c(d.invite_id)}">
          <div class="passkey-meta">
            <strong>${c((d.role||"").replace(/_/g," "))} ${M(d.status)}</strong>
            <span class="field-hint">Expires ${c(t.formatDateTime(d.expires_at))}</span>
          </div>
          ${d.status==="active"?`<button class="btn btn-ghost btn-sm" type="button" data-revoke-invite="${c(d.invite_id)}">Revoke</button>`:""}
        </div>`).join("")),y.querySelectorAll("[data-revoke-invite]").forEach(d=>d.addEventListener("click",async()=>{d.disabled=!0;try{await q("/api/v1/admin/invites/"+encodeURIComponent(d.dataset.revokeInvite),{method:"DELETE"}),t.toast("Invite revoked.","success"),await O()}catch(S){d.disabled=!1,t.toast(t.errText(S,"Could not revoke the invite."),"error")}}))}},O=async()=>{if(n)try{let y=await q("/api/v1/admin/invites");_=y&&y.invites||[],k()}catch(y){if(y.status===401){j();return}I(t.errText(y,"Invite list unavailable."))}},D=e.querySelector("#inv-create");D&&D.addEventListener("click",async()=>{let y=e.querySelector("#inv-role").value,d=Number(e.querySelector("#inv-hours").value)||24;t.setLoading(D,!0),I("");try{let S=await q("/api/v1/admin/invites",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role:y,expires_hours:d})}),m=window.location.origin+(S.path||"#/register?invite="+S.token),E=e.querySelector("#inv-result"),R=e.querySelector("#inv-link");E&&E.classList.remove("hidden"),R&&(R.value=m,R.select()),I("Invite created. Copy the link now: it is shown once."),await O()}catch(S){I(t.errText(S,"Could not create the invite."))}finally{t.setLoading(D,!1)}});let U=e.querySelector("#inv-copy");U&&U.addEventListener("click",async()=>{let y=e.querySelector("#inv-link");if(!(!y||!y.value))try{await navigator.clipboard.writeText(y.value),t.toast("Invite link copied.","success")}catch{t.toast("Copy failed. Select the link and copy it by hand.","warning")}}),f(),await Promise.all([v(),u(),O()])}return{renderLogin:ze,renderRegister:Xe,renderShell:ss,renderPage:qe}})();
