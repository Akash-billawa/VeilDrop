import{a as Ye,b as Rs,c as qs}from"./chunk-CRV3KNTO.js";var Is=Ye(Rs());var Os=Ye(qs());window.VeilInvestigator=(()=>{let t=window.VeilUI,C=window.VeilCrypto,{html:j,raw:W}=window.VeilHTML,Fe="",ke="veildrop-investigator",q=null;function Ge(e){let s={expires_at:e.expires_at,investigator_id:e.investigator_id,role:e.role,username:e.username,is_demo:!!e.is_demo};try{sessionStorage.setItem(ke,JSON.stringify(s))}catch{}}function Re(){try{return JSON.parse(sessionStorage.getItem(ke)||"null")}catch{return null}}async function L(e,s={}){let n=Object.assign({},s.headers||{}),a=await fetch(Fe+e,Object.assign({},s,{headers:n,credentials:"same-origin"})),r=null;try{r=await a.json()}catch{}if(!a.ok){let o=new Error(r&&r.detail||"HTTP "+a.status);throw o.status=a.status,o.detail=r&&r.detail,o}return r}function J(){q=null;try{sessionStorage.removeItem(ke)}catch{}window.location.hash="#/investigator/login"}function be(e){let s=String(e||"").replace(/-/g,"+").replace(/_/g,"/"),n=s+"=".repeat((4-s.length%4)%4),a=atob(n),r=new Uint8Array(a.length);for(let o=0;o<a.length;o++)r[o]=a.charCodeAt(o);return r}function ne(e){let s=new Uint8Array(e),n="";return s.forEach(a=>{n+=String.fromCharCode(a)}),btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function he(){return typeof window.PublicKeyCredential<"u"&&!!navigator.credentials}function qe(e,s){let n=Object.assign({},e,{challenge:be(e.challenge)});return s?(e.user&&(n.user=Object.assign({},e.user,{id:be(e.user.id)})),n.excludeCredentials=(e.excludeCredentials||[]).map(a=>Object.assign({},a,{id:be(a.id)}))):n.allowCredentials=(e.allowCredentials||[]).map(a=>Object.assign({},a,{id:be(a.id)})),n}function Ie(e){if(e&&typeof e.toJSON=="function")try{return e.toJSON()}catch{}let s=null;try{s=e.getTransports?e.getTransports():null}catch{}let n={clientDataJSON:ne(e.response.clientDataJSON)};return e.response.attestationObject&&(n.attestationObject=ne(e.response.attestationObject)),e.response.authenticatorData&&(n.authenticatorData=ne(e.response.authenticatorData)),e.response.signature&&(n.signature=ne(e.response.signature)),n.userHandle=e.response.userHandle?ne(e.response.userHandle):null,{id:e.id||ne(e.rawId),rawId:ne(e.rawId),type:e.type,transports:s,response:n}}function xe(e){q={expires_at:e.expires_at,investigator_id:e.investigator_id,role:e.role,username:e.username,is_demo:!!e.is_demo},Ge(q),window.location.hash="#/investigator/overview"}async function Je(e){if(!he()){t.toast("This browser does not support passkeys. Use password sign-in.","error");return}t.setLoading(e,!0);try{let s=await L("/api/v1/investigator/auth/passkey/login/options",{method:"POST"}),n=await navigator.credentials.get({publicKey:qe(s,!1)});if(!n)throw new Error("Passkey sign-in was cancelled.");let a=await L("/api/v1/investigator/auth/passkey/login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:Ie(n)})});xe(a)}catch(s){t.setLoading(e,!1),t.toast(t.errText(s,"Passkey sign-in failed. Use password sign-in."),"error")}}async function We(e){let s=document.querySelector("#passkey-status"),n=a=>{s&&(s.textContent=a)};if(q&&q.is_demo){n("Locked on the shared demo account.");return}if(!he()){n("This browser does not support passkeys.");return}t.setLoading(e,!0);try{let a=await L("/api/v1/investigator/auth/passkey/register/options",{method:"POST"}),r=await navigator.credentials.create({publicKey:qe(a,!0)});if(!r)throw new Error("Passkey setup was cancelled.");await L("/api/v1/investigator/auth/passkey/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:Ie(r)})}),n("Passkey added. You can sign in with it next time. Your password still works as recovery."),t.toast("Passkey added.","success"),typeof $e=="function"&&await $e()}catch(a){n("Passkey setup failed. You can try again."),t.toast(t.errText(a,"Passkey setup failed."),"error")}finally{t.setLoading(e,!1)}}function ze(e,s){let{overlay:n,close:a}=t.openDialog(`
      <div class="dialog-header"><h2>Replace your PQ keys?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
      <div class="dialog-body stack-sm">
        <p>Your current recipient key is retired. Cases already sealed to it can only be opened with the recovery seed you saved when you registered it.</p>
        <p>A new key pair is generated on this device and signed by the org root.</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-ghost" data-dlg-close>Cancel</button>
        <button class="btn btn-danger" id="rk-replace-confirm">${t.icon("alert")} Replace PQ keys</button>
      </div>`);n.querySelectorAll("[data-dlg-close]").forEach(r=>r.addEventListener("click",()=>a())),n.querySelector("#rk-replace-confirm").addEventListener("click",()=>{a(),De(e,!0,s)})}async function De(e,s,n){let a=document.querySelector("#recipient-key-status"),r=u=>{a&&(a.textContent=u)};if(q&&q.is_demo){r("Locked on the shared demo account.");return}let o=window.VeilPQ,h=window.VeilCrypto;if(!o||!h){r("Post-quantum module unavailable.");return}if(!_e){r("Enter your password to wrap your private keys.");return}t.setLoading(e,!0);try{let u=await fetch("/api/v1/config"),k=u.ok?await u.json():{},_=o.generateRecipientKeyMaterial(o.RECIPIENT_ALGORITHM_V2),w=await o.deriveSecretWrapKey(_e,k.case_code_salt||"",q.investigator_id),b=await h.aesGcmEncrypt(w,o.packPrivateSeeds(_),h.toBytes("veildrop-recipient-seeds|v1")),y=h.bytesToHex(fe(fe(b.nonce,b.ciphertext),b.tag)),g=await L("/api/v1/investigator/keys/recipient",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mlkem_public_key:h.bytesToHex(_.kemPublicKey),mldsa_public_key:h.bytesToHex(_.dsaPublicKey),x25519_public_key:h.bytesToHex(_.xPublicKey),wrapped_private_key:y,algorithm:_.algorithm,replace_existing:!!s})});r("Registered. The org root signed your public keys ("+(g.algorithm||"")+")."),t.toast(s?"Recipient PQ keys replaced.":"Recipient PQ keys registered.","success"),typeof n=="function"&&n()}catch(u){if(u.status===401){J();return}if(u.status===409){r(t.errText(u,"A recipient key is already registered.")),t.toast(t.errText(u,"A recipient key is already registered."),"warning"),typeof n=="function"&&n();return}r("Registration failed. "+t.errText(u,"Try again.")),t.toast(t.errText(u,"Recipient key registration failed."),"error")}finally{t.setLoading(e,!1)}}function fe(e,s){let n=new Uint8Array(e.length+s.length);return n.set(e,0),n.set(s,e.length),n}function oe(e){let s=new Error(e);return s.security=!0,s}let _e="",$e=null;function le(e){return e>=1024*1024?(e/(1024*1024)).toFixed(1)+" MB":e>=1024?Math.round(e/1024)+" KB":(e||0)+" B"}function Oe(e){return!e||e==="application/octet-stream"?"File":e.includes("pdf")?"PDF":e.includes("spreadsheet")||e.includes("excel")||e.includes("csv")?"Spreadsheet":e.includes("image")?"Image":e.includes("zip")||e.includes("archive")?"Archive":e.includes("json")||e.includes("text")?"Text":e.split("/").pop().toUpperCase()}function Qe(e){return!e||!e.status?"The vault could not be reached. Check your connection and try again.":e.status===401||e.status===403?"That handle and password don't match.":e.status===429?"Too many attempts. Wait a moment and try again.":e.status===400||e.status===422?"Check your handle and password and try again.":e.status>=500?"The vault had a problem. Try again in a moment.":"Sign-in failed. Try again."}let Xe={open:"Open",under_review:"Under review",waiting:"Awaiting action",closed:"Closed",expired:"Expired"};function ce(e){return Xe[e]||e||"Unknown"}function me(e){return e==="open"||e==="under_review"?"badge-success":e==="closed"||e==="expired"?"badge-outline":"badge-info"}let Ze={investigator:"Investigator",senior_investigator:"Senior investigator",security_admin:"Security admin"};function Se(e){return Ze[e]||e||"Investigator"}let es={read:"Read",write:"Read + Respond",admin:"Case Admin"};function de(e){return es[e]||e||"Read"}function pe(e){return e.reporter_meta&&e.reporter_meta.category||"Uncategorized"}let ss=["security_admin"];function Pe(){return!!q&&ss.includes(q.role)}function ts(e){return e.envelope_known?e.envelope?"Sealed":e.envelope_any?"Not sealed to you":"None issued":'<span title="Not reported by the case listing">-</span>'}function as(e){let s=Number(e&&e.memory_cost)||0,n=s>=1024?Math.round(s/1024)+" MiB":s+" KiB";return"argon2id \xB7 t="+(e?e.time_cost:"?")+" m="+n+" p="+(e?e.parallelism:"?")}let ns={1:"hpke-dhkem-x25519-hkdf-sha256-aes256gcm",2:"hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm"};function is(e){let s=(e&&e.transports?e.transports:[]).filter(Boolean).join(", ");return"Device passkey"+(s?" ("+s+")":"")}function l(e){return t.esc(e)}function ee(e,s,n){let a=/Couldn't/i.test(s)?'<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>':"";return`<section class="empty"><div class="empty-icon">${e}</div><h2>${s}</h2><p>${n}</p>${a}</section>`}let He=!1;function rs(){He||(He=!0,document.addEventListener("click",e=>{e.target.closest("[data-retry]")&&window.location.reload()}))}function os(e){q=Re();let s=window.VeilConfig||{},n=s.demoViewer&&s.demoViewer.username&&s.demoViewer.password?s.demoViewer:null;e.innerHTML=`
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
                  <div class="mono">${l(n.username)}</div>
                </div>
                <div class="field">
                  <span class="field-hint">Password</span>
                  <div class="mono">${l(n.password)}</div>
                </div>
              </section>`:""}
          </div>
        </main>
      </div>`,t.secretToggles(e);let a=e.querySelector("#login-form"),r=a.querySelector("#i-username"),o=a.querySelector("#i-password"),h=a.querySelector('button[type="submit"]'),u=e.querySelector("#login-error"),k=e.querySelector("#login-error-text"),_=f=>{f.closest(".field").classList.remove("invalid"),f.setAttribute("aria-invalid","false");let i=f.closest(".field").querySelector(".field-error");i&&(i.textContent="")},w=(f,i)=>{f.closest(".field").classList.add("invalid"),f.setAttribute("aria-invalid","true");let c=f.closest(".field").querySelector(".field-error");c&&(c.textContent=i)},b=()=>{u&&u.classList.add("hidden"),k&&(k.textContent="")},y=f=>{u&&k&&(k.textContent=f,u.classList.remove("hidden")),t.toast(f,"error")};[r,o].forEach(f=>f.addEventListener("input",()=>{_(f),b()})),a.addEventListener("submit",async f=>{f.preventDefault();let i=r.value.trim().toLowerCase(),c=o.value.trim();_(r),_(o),b();let x=!0,S=null;if(i||(w(r,"Enter your handle."),S=r,x=!1),c||(w(o,"Enter your recovery password."),S=S||o,x=!1),!x){S&&S.focus();return}t.setLoading(h,!0),h.textContent="Signing in\u2026";try{let V=await L("/api/v1/investigator/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:i,password:c})});xe(V)}catch(V){t.setLoading(h,!1),h.textContent="Sign in",y(Qe(V))}});let g=e.querySelector("#passkey-login");if(g&&g.addEventListener("click",()=>Je(g)),!he()&&g){g.disabled=!0;let f=e.querySelector("#passkey-hint");f&&(f.textContent="This browser has no passkey support. Use password sign-in.")}}let ae=12;async function Te(e,s,n){let a=window.VeilCrypto,r=await a.aesGcmEncrypt(e,s,a.toBytes(n));return a.bytesToHex(fe(fe(r.nonce,r.ciphertext),r.tag))}async function ls(e,s,n){let a=window.VeilCrypto,r=a.hexToBytes(e);if(r.length<28)throw new Error("wrapped blob is too short");return a.aesGcmDecrypt(s,r.slice(12,r.length-16),r.slice(0,12),r.slice(r.length-16),a.toBytes(n))}function cs(e,s){let n=new Blob([s+`
`],{type:"text/plain"}),a=URL.createObjectURL(n),r=document.createElement("a");r.href=a,r.download=e,document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(a),1e3)}async function ds(e,s){let n=s&&s.query||{},a=String(n.invite||"");if(a)try{window.history.replaceState(null,"",window.location.pathname+window.location.search+"#/register")}catch{}let r=await L("/api/v1/config").catch(()=>({})),o=String(r&&r.registration_mode||"invite");if(o==="closed"){e.innerHTML=W(`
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
        </div>`);return}e.innerHTML=W(`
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
                  <input class="input mono" id="reg-invite" type="text" autocomplete="off" spellcheck="false" value="${l(a)}" aria-describedby="reg-invite-hint" />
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
                  <p class="field-hint" id="reg-password-hint">At least ${ae} characters. Used only to sign in.</p>
                </div>
                <div class="field">
                  <label for="reg-passphrase">Vault passphrase</label>
                  <div class="secret-input">
                    <input class="input" id="reg-passphrase" type="password" autocomplete="new-password" aria-describedby="reg-passphrase-hint" />
                    <button class="btn-icon" type="button" data-secret-toggle="reg-passphrase" aria-label="Show vault passphrase">${t.icon("eye")}</button>
                  </div>
                  <input class="input" id="reg-passphrase2" type="password" autocomplete="new-password" placeholder="Repeat vault passphrase" aria-label="Repeat vault passphrase" />
                  <p class="field-hint" id="reg-passphrase-hint">Separate from your password. It unlocks your private keys on this device and never leaves the browser. At least ${ae} characters.</p>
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
      </div>`),t.secretToggles(e);let h=e.querySelector("#register-form"),u=e.querySelector("#reg-invite"),k=e.querySelector("#reg-username"),_=e.querySelector("#reg-password"),w=e.querySelector("#reg-password2"),b=e.querySelector("#reg-passphrase"),y=e.querySelector("#reg-passphrase2"),g=e.querySelector("#reg-recovery-value"),f=e.querySelector("#reg-recovery-copy"),i=e.querySelector("#reg-recovery-download"),c=e.querySelector("#reg-recovery-confirm"),x=e.querySelector("#reg-submit"),S=e.querySelector("#reg-error"),V=e.querySelector("#reg-error-text"),F=e.querySelector("#reg-status"),M="",R=v=>{S&&V&&(V.textContent=v,S.classList.remove("hidden")),t.toast(v,"error")},p=()=>{S&&S.classList.add("hidden")},E=()=>{x&&(x.disabled=!(M&&c&&c.checked))};e.querySelector("#reg-recovery-generate").addEventListener("click",()=>{let v=window.VeilPQ;if(!v){R("The post-quantum module did not load. Reload the page.");return}M=v.generateOfflineRecoveryKey().formatted,g&&(g.textContent=M),f&&(f.disabled=!1),i&&(i.disabled=!1),c&&(c.checked=!1),E(),F&&(F.textContent="Recovery key generated. Save it before you continue.")}),f&&f.addEventListener("click",async()=>{if(M)try{await navigator.clipboard.writeText(M),t.toast("Recovery key copied.","success")}catch{t.toast("Copy failed. Select the key and copy it by hand.","warning")}}),i&&i.addEventListener("click",()=>{M&&cs("veildrop-recovery-key.txt",`VeilDrop offline recovery key

`+M+`

Keep this file offline. It opens your vault if you forget the vault passphrase.
`)}),c&&c.addEventListener("change",E),[k,_,w,b,y,u].forEach(v=>{v&&v.addEventListener("input",p)}),h&&h.addEventListener("submit",v=>v.preventDefault()),x&&x.addEventListener("click",async()=>{p();let v=window.VeilPQ,O=window.VeilCrypto;if(!v||!O){R("The post-quantum module did not load. Reload the page.");return}let I=(k.value||"").trim(),K=_.value||"",G=b.value||"",$=u?(u.value||"").trim():"";if(!I){R("Enter a handle."),k.focus();return}if(K.length<ae){R("The sign-in password must be at least "+ae+" characters."),_.focus();return}if(K!==w.value){R("The two passwords do not match."),w.focus();return}if(G.length<ae){R("The vault passphrase must be at least "+ae+" characters."),b.focus();return}if(G!==y.value){R("The two vault passphrases do not match."),y.focus();return}if(o==="invite"&&!$){R("Enter the invite token from your invite link.");return}if(!M){R("Generate and save an offline recovery key first.");return}if(!c.checked){R("Confirm that you saved the offline recovery key.");return}t.setLoading(x,!0),x.textContent="Creating account\u2026";let N=null,D=null;try{N=v.generateRecipientKeyMaterial(v.RECIPIENT_ALGORITHM_V2),v.selfTestRecipientKey(N),D=v.packPrivateSeeds(N);let P=v.randomVaultSaltHex(),B=await v.deriveVaultWrapKey(G,P),se=await Te(B,D,v.VAULT_AAD),re=v.parseOfflineRecoveryKey(M),d=v.deriveRecoveryWrapKey(re),m=await Te(d,D,v.RECOVERY_AAD);v.wipe(re);let A=await L("/api/v1/investigator/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:I,password:K,invite_token:$,mlkem_public_key:O.bytesToHex(N.kemPublicKey),mldsa_public_key:O.bytesToHex(N.dsaPublicKey),x25519_public_key:O.bytesToHex(N.xPublicKey),wrapped_private_key:se,vault_wrap_meta:{version:1,kdf:v.VAULT_KDF,salt:P,aad:v.VAULT_AAD},recovery_wrapped_key:m,recovery_wrap_meta:{version:1,kdf:v.RECOVERY_KDF,aad:v.RECOVERY_AAD},algorithm:N.algorithm})});M="",xe(A)}catch(P){t.setLoading(x,!1),x.textContent="Create account",P&&P.status===409?R("That handle is already taken. Pick another one."):P&&P.status===403?R("Registration is closed on this deployment."):P&&(P.status===400||P.status===422)?R(t.errText(P,"Check the form and try again.")):R(t.errText(P,"The account could not be created. Try again."))}finally{D&&v.wipe(D),N&&(v.wipe(N.xwingSeed),v.wipe(N.dsaSeed))}}),E()}let ps={overview:{label:"Overview",icon:"activity"},cases:{label:"Cases",icon:"file"},critical:{label:"Needs attention",icon:"flame"},security:{label:"Security",icon:"shield"},audit:{label:"Audit log",icon:"clock"},settings:{label:"Settings",icon:"settings"}};function vs(e,s,n){if(q=Re(),!q){window.location.hash="#/investigator/login";return}let a=(q.username||"").split(/[.\-_\s]+/).filter(Boolean).map(i=>i[0]).join("").toUpperCase().slice(0,2)||"IN";e.innerHTML=`
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(ps).map(([i,c])=>`
              <a class="nav-item ${i===s?"active":""}" href="#/investigator/${i}"${i===s?' aria-current="page"':""}>
                ${t.icon(c.icon)} <span>${c.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${l(a)}</span>
            <div>
              <div class="t-sm t-semibold">${l(q.username||"Investigator")}</div>
              <div class="t-xs muted">${l((q.role||"investigator").replace(/_/g," ")+(q.is_demo?" \xB7 demo, read-only":""))}</div>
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
      </div>`,e.querySelector("[data-logout]").addEventListener("click",()=>{L("/api/v1/investigator/auth/logout",{method:"POST"}).catch(()=>{}),J()});let r=e.querySelector(".sidebar"),o=e.querySelector(".sidebar-backdrop"),h=e.querySelector("[data-menu-toggle]"),u=({restoreFocus:i=!1}={})=>{r.classList.remove("open"),o.classList.remove("open"),h.setAttribute("aria-expanded","false"),i&&h.focus()};h.addEventListener("click",()=>{let i=!r.classList.contains("open");if(r.classList.toggle("open",i),o.classList.toggle("open",i),h.setAttribute("aria-expanded",String(i)),i){let c=r.querySelector(".nav-item");c&&c.focus()}}),e.querySelectorAll("[data-sidebar-close], .nav-item").forEach(i=>i.addEventListener("click",()=>u())),r.addEventListener("keydown",i=>{i.key==="Escape"&&r.classList.contains("open")&&(i.preventDefault(),u({restoreFocus:!0}))}),rs();let k=e.querySelector("[data-search]"),_=e.querySelector("[data-search-count]"),w=e.querySelector("[data-search-toggle]"),b=e.querySelector(".topbar"),y=e.querySelector("#page-host"),g=()=>{let i=k.value.trim(),c=i.toLowerCase(),x=Array.from(y.querySelectorAll(".case-row[data-searchable], tr[data-searchable]")),S=(p,E)=>p.dataset.caseId||p.dataset.href||p.getAttribute("href")||"row-"+E,V=new Set(x.map((p,E)=>S(p,E))).size,F=new Set;x.forEach((p,E)=>{let v=!c||p.textContent.toLowerCase().includes(c);p.hidden=!v,v&&F.add(S(p,E))});let M=F.size,R=y.querySelector(".search-empty");c&&x.length&&M===0?R||(R=document.createElement("div"),R.className="empty search-empty",R.innerHTML=j`<div class="empty-icon">${W(t.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${i}”. Clear the filter to see all cases.</p>`,y.appendChild(R)):R&&R.remove(),c&&x.length?(_.textContent=M+" of "+V+" cases",_.classList.add("show")):(_.textContent="",_.classList.remove("show"))},f=({restoreFocus:i=!1}={})=>{b.classList.remove("search-open"),w.setAttribute("aria-expanded","false"),k.value="",g(),i&&w.focus()};k.addEventListener("input",g),k.addEventListener("keydown",i=>{i.key==="Escape"&&b.classList.contains("search-open")&&(i.preventDefault(),f({restoreFocus:!0}))}),w&&w.addEventListener("click",()=>{let i=!b.classList.contains("search-open");b.classList.toggle("search-open",i),w.setAttribute("aria-expanded",String(i)),i?k.focus():f()}),new MutationObserver(g).observe(y,{childList:!0,subtree:!0}),L("/api/v1/investigator/session").catch(i=>{i.status===401&&(J(),t.toast("Your session expired. Sign in again.","warning"))}),Me(e,s,n)}function Me(e,s,n){let a=e.querySelector("#page-host");s==="overview"?us(a):s==="cases"?ys(a):s==="critical"?hs(a):s==="case"?Ue(a,n):s==="security"?Ss(a):s==="audit"?Ts(a):s==="settings"&&Cs(a)}function Ce(e){e.querySelectorAll("[data-href]").forEach(s=>s.addEventListener("click",n=>{let a=n.target.closest("[data-href]");a&&(n.target.closest("button")||n.target.closest("a")||n.target.closest("input")||a.dataset.href.startsWith("http")||(window.location.hash=a.dataset.href))}))}async function us(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=((await L("/api/v1/investigator/cases")).cases||[]).filter(f=>f.case_id)}catch(g){if(g.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${ee(t.icon("alert"),"Couldn't load cases",l(t.errText(g,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=s.filter(g=>g.status!=="closed"&&g.status!=="expired"),a=n.filter(g=>g.status==="waiting"),r=Date.now(),o=n.filter(g=>g.expires_at&&new Date(g.expires_at).getTime()-r<=7*864e5),h=s.filter(g=>g.status==="closed"||g.status==="expired"),u=s.filter(g=>g.status!=="expired").slice().sort((g,f)=>new Date(f.created_at)-new Date(g.created_at)).slice(0,4),k=n.filter(g=>g.expires_at).sort((g,f)=>new Date(g.expires_at)-new Date(f.expires_at)).slice(0,4),_=new Date().getHours(),w=_<12?"Good morning":_<18?"Good afternoon":"Good evening",b=q.username||"Investigator",y=g=>`
      <a class="case-row" href="#/investigator/case/${encodeURIComponent(g.case_id)}" data-case-id="${l(g.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${me(g.status)}"><span class="dot"></span> ${l(ce(g.status))}</span>
            <span class="badge badge-outline mono">${l(g.case_id)}</span>
          </div>
          <div class="case-title">${l(pe(g))}</div>
          <div class="case-meta-line">${g.expires_at?"Expires "+t.timeAgo(g.expires_at):"No expiry"} \xB7 ${l(de(g.permission))} access</div>
        </div>
      </a>`;e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${w}, ${l(b)}</h1>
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
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${h.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Recently created</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${u.length?u.map(y).join(""):ee(t.icon("file"),"No cases yet","Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Expiring soonest</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${k.length?k.map(y).join(""):ee(t.icon("clock"),"Nothing expiring","Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`,Ce(e)}let gs=[{key:"all",label:"All cases"},{key:"active",label:"Active"},{key:"resolved",label:"Closed / expired"},{key:"unassigned",label:"Unassigned"}],ve=6;async function ys(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s,n=Pe();try{if(n)try{s=((await L("/api/v1/admin/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,envelope_known:c.envelope_known===!0}))}catch(i){if(i.status!==403)throw i;n=!1}n||(s=((await L("/api/v1/investigator/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,is_assigned:!0,assignment_count:1,envelope_known:!0})))}catch(i){if(i.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${ee(t.icon("alert"),"Couldn't load cases",l(t.errText(i,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let a="active",r="all",o="created",h="desc",u=1,k=[...new Set(s.map(i=>pe(i)))].sort(),_=i=>!(Number(i.assignment_count)>0||i.is_assigned),w=()=>{let i=s.slice();a==="active"&&(i=i.filter(p=>p.status!=="closed"&&p.status!=="expired")),a==="resolved"&&(i=i.filter(p=>p.status==="closed"||p.status==="expired")),a==="unassigned"&&(i=i.filter(_)),r!=="all"&&(i=i.filter(p=>pe(p)===r)),i.sort((p,E)=>{let v=o==="created"?"created_at":"expires_at",O=p[v]?new Date(p[v]).getTime():null,I=E[v]?new Date(E[v]).getTime():null;return O===null&&I===null?0:O===null?1:I===null?-1:h==="asc"?O-I:I-O});let c=Math.max(1,Math.ceil(i.length/ve));u=Math.min(u,c);let x=i.slice((u-1)*ve,u*ve),S=e.querySelector("#cases-tbody"),V=h==="asc"?"\u25B2":"\u25BC";e.querySelectorAll(".th-sort").forEach(p=>{let E=p.dataset.sort===o;p.classList.toggle("sorted",E),p.querySelector(".sort-arrow").textContent=E?V:"";let v=p.closest("th");v&&v.setAttribute("aria-sort",E?h==="asc"?"ascending":"descending":"none")});let F={all:s.length,active:s.filter(p=>p.status!=="closed"&&p.status!=="expired").length,resolved:s.filter(p=>p.status==="closed"||p.status==="expired").length,unassigned:s.filter(_).length};e.querySelectorAll(".tab").forEach(p=>{let E=p.dataset.tab===a;p.setAttribute("aria-selected",String(E)),p.tabIndex=E?0:-1;let v=p.querySelector(".tab-count");v&&(v.textContent=F[p.dataset.tab])});let M=e.querySelector("#cases-panel");M&&M.setAttribute("aria-labelledby","cases-tab-"+a);let R=e.querySelector(".page-head .page-sub");if(R&&(R.textContent=`${F.active} active \xB7 ${F.resolved} closed or expired`),e.querySelector(".pagination-info").textContent=`${i.length?(u-1)*ve+1:0}\u2013${Math.min(u*ve,i.length)} of ${i.length}`,e.querySelector("#page-prev").disabled=u<=1,e.querySelector("#page-next").disabled=u>=c,!x.length){S.innerHTML=j`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${W(t.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;return}S.innerHTML=x.map(p=>`
        <tr data-href="/investigator/case/${encodeURIComponent(p.case_id)}" data-case-id="${l(p.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${l(pe(p))}</div>
            <div class="mono muted">${l(p.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${me(p.status)}"><span class="dot"></span> ${l(ce(p.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${l(p.permission?de(p.permission):Number(p.assignment_count)>0?String(p.assignment_count)+" assigned":"unassigned")}</td>
          <td data-label="Envelope" class="cell-secondary">${ts(p)}</td>
          <td data-label="Created" class="cell-secondary">${t.timeAgo(p.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${p.expires_at?t.formatDate(p.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            ${_(p)?`<button class="btn btn-primary btn-xs" data-assign="${l(p.case_id)}" aria-label="Assign case ${l(p.case_id)}">${t.icon("plus")} Assign</button>`:`<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(p.case_id)}" aria-label="Open case ${l(p.case_id)}">${t.icon("arrow")}</a>`}
          </td>
        </tr>`).join(""),Ce(e)},b={all:s.length,active:s.filter(i=>i.status!=="closed"&&i.status!=="expired").length,resolved:s.filter(i=>i.status==="closed"||i.status==="expired").length,unassigned:s.filter(_).length};e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${b.active} active \xB7 ${b.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${t.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${gs.map(i=>`<button class="tab" role="tab" id="cases-tab-${i.key}" aria-selected="${i.key===a}" aria-controls="cases-panel" tabindex="${i.key===a?0:-1}" data-tab="${i.key}">${i.label}<span class="tab-count">${b[i.key]}</span></button>`).join("")}
        </div>

        <div class="card" id="cases-panel" role="tabpanel" aria-labelledby="cases-tab-active" tabindex="0">
          <div class="card-toolbar">
            <span class="field-hint">${n?"All cases in the vault. Unassigned cases show an Assign button.":"Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${k.map(i=>`<option value="${l(i)}">${l(i)}</option>`).join("")}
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
      </div>`;let y=(i,c)=>{if(a=i,u=1,w(),c){let x=e.querySelector("#cases-tab-"+i);x&&x.focus()}};e.querySelectorAll(".tab").forEach(i=>i.addEventListener("click",()=>y(i.dataset.tab,!1)));let g=e.querySelector('.tabs[role="tablist"]');g&&g.addEventListener("keydown",i=>{let c=Array.from(g.querySelectorAll('[role="tab"]')),x=c.indexOf(document.activeElement);if(x<0)return;let S=null;i.key==="ArrowRight"||i.key==="ArrowDown"?S=c[(x+1)%c.length]:i.key==="ArrowLeft"||i.key==="ArrowUp"?S=c[(x-1+c.length)%c.length]:i.key==="Home"?S=c[0]:i.key==="End"&&(S=c[c.length-1]),S&&(i.preventDefault(),y(S.dataset.tab,!0))}),e.querySelector("#case-category").addEventListener("change",i=>{r=i.target.value,u=1,w()}),e.querySelectorAll(".th-sort").forEach(i=>i.addEventListener("click",()=>{i.dataset.sort===o?h=h==="asc"?"desc":"asc":(o=i.dataset.sort,h="desc"),u=1,w()})),e.querySelector("#page-prev").addEventListener("click",()=>{u>1&&(u--,w())}),e.querySelector("#page-next").addEventListener("click",()=>{u++,w()});let f=async()=>{try{s=((await L("/api/v1/admin/cases")).cases||[]).filter(c=>c.case_id).map(c=>({...c,envelope_known:c.envelope_known===!0})),w()}catch(i){if(i.status===401){J();return}t.toast(t.errText(i,"Couldn't refresh the case list."),"error")}};e.addEventListener("click",i=>{let c=i.target.closest("[data-assign]");c&&(i.stopPropagation(),je(c.dataset.assign,f))}),w()}let Ne=7;function bs(e){let s=[];if(e.status==="waiting"&&s.push("Awaiting your action"),e.expires_at){let n=(new Date(e.expires_at).getTime()-Date.now())/864e5;n<0?s.push("Past retention date"):n<=Ne&&s.push(`Expires in ${Math.max(0,Math.round(n))} day${Math.round(n)===1?"":"s"}`)}return s}async function hs(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=((await L("/api/v1/investigator/cases")).cases||[]).filter(o=>o.case_id)}catch(r){if(r.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${ee(t.icon("alert"),"Couldn't load the queue",l(t.errText(r,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=s.filter(r=>r.status!=="closed"&&r.status!=="expired").map(r=>({...r,reasons:bs(r)})).filter(r=>r.reasons.length).sort((r,o)=>{let h=r.expires_at?new Date(r.expires_at).getTime():1/0,u=o.expires_at?new Date(o.expires_at).getTime():1/0;return h-u}),a=n.length?n.map(r=>`
        <tr data-href="/investigator/case/${encodeURIComponent(r.case_id)}" data-case-id="${l(r.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${l(pe(r))}</div>
            <div class="mono muted">${l(r.case_id)}</div>
          </td>
          <td data-label="Why">${r.reasons.map(o=>`<span class="badge badge-warning"><span class="dot"></span> ${l(o)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${me(r.status)}"><span class="dot"></span> ${l(ce(r.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${l(de(r.permission))}</td>
          <td data-label="Expires" class="cell-secondary">${r.expires_at?t.formatDate(r.expires_at):"\u2014"}</td>
          <td data-label="Open" class="table-actions">
            <a class="btn-icon" href="#/investigator/case/${encodeURIComponent(r.case_id)}" aria-label="Open case ${l(r.case_id)}">${t.icon("arrow")}</a>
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
            <span>This queue lists cases awaiting your action and cases within ${Ne} days of their retention deadline. Cases are ordered by deadline.</span>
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
      </div>`,Ce(e)}async function Ue(e,s){let n=s&&s.id||"";e.innerHTML=j`<div class="card card-pad" aria-busy="true">${W(t.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;let a;try{a=await L("/api/v1/investigator/cases/"+encodeURIComponent(n))}catch(b){if(b.status===401){J();return}if(b.status===410){let f=String(b.detail||"").toLowerCase().indexOf("closed")>=0?"This case was closed.":"This case has expired.";e.innerHTML=j`
          <div class="page">
            <div class="card card-pad">
              ${W(ee(t.icon("clock"),"Case is no longer available",l(f+" Closed and expired cases can no longer be opened. Ask for a new assignment or pick another case.")))}
              <div class="row row-tight mt-4">
                <a class="btn btn-secondary" href="#/investigator/cases" data-go="/investigator/cases">Back to cases</a>
              </div>
            </div>
          </div>`;return}let y=b.status===404?"Case not found":"Couldn't load the case";e.innerHTML=j`
        <div class="page">
          <div class="card card-pad">
            ${W(ee(t.icon("alert"),y,l(t.errText(b,"The vault is unreachable. Try again."))))}
          </div>
        </div>`;return}let r=["Conversation","Evidence","Security"],o=a.reporter_meta&&a.reporter_meta.category||"Uncategorized";e.innerHTML=`
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${t.icon("arrow")}</a>
              <span class="badge badge-outline mono">${l(a.case_id)}</span>
              <span class="badge ${me(a.status)}"><span class="dot"></span> ${l(ce(a.status))}</span>
              <span class="badge badge-info">${l(o)}</span>
            </div>
            <h1>Case ${l(a.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${r.map((b,y)=>`<button class="tab" role="tab" id="case-tab-${y}" aria-selected="${y===0}" aria-controls="case-ws" tabindex="${y===0?0:-1}" data-tab="${y}">${b}${y<2?`<span class="tab-count" data-case-count="${y}">${y===0?(a.messages||[]).length:(a.evidence||[]).length}</span>`:""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${l(o)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${l(ce(a.status))}</span></div>
                  <div class="kv-row"><span class="kv-label">Your access</span><span class="kv-value">${l(de(a.permission))}</span></div>
                  <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${t.formatDateTime(a.created_at)}</span></div>
                  <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${a.expires_at?t.formatDateTime(a.expires_at):"\u2014"}</span></div>
                  <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${a.crypto_version}</span></div>
                  <div class="kv-row"><span class="kv-label">Envelope</span><span class="kv-value">${a.envelope?l(a.envelope.algorithm)+" \xB7 k"+a.envelope.key_version:"None issued to you"}</span></div>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-header"><h2>Actions</h2></div>
              <div class="card-body stack-2">
                ${Pe()?`<button class="btn btn-secondary btn-block" id="btn-reassign">${t.icon("users")} Assign investigator</button>`:`<p class="field-hint">${t.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;let h=e.querySelector("#case-ws"),u=()=>{e.querySelectorAll("[data-case-count]").forEach(b=>{let y=Number(b.dataset.caseCount);b.textContent=y===0?(a.messages||[]).length:(a.evidence||[]).length})},k=(b,y)=>{e.querySelectorAll(".tab").forEach((f,i)=>{let c=i===b;f.setAttribute("aria-selected",String(c)),f.tabIndex=c?0:-1});let g=e.querySelector("#case-ws");if(g&&g.setAttribute("aria-labelledby","case-tab-"+b),u(),b===0?ms(h,a,u):b===1?ws(h,a):$s(h,a),y){let f=e.querySelector("#case-tab-"+b);f&&f.focus()}};e.querySelectorAll(".tab").forEach((b,y)=>b.addEventListener("click",()=>k(y,!1)));let _=e.querySelector('.tabs[role="tablist"]');_&&_.addEventListener("keydown",b=>{let y=Array.from(_.querySelectorAll('[role="tab"]')),g=y.indexOf(document.activeElement);if(g<0)return;let f=null;b.key==="ArrowRight"||b.key==="ArrowDown"?f=y[(g+1)%y.length]:b.key==="ArrowLeft"||b.key==="ArrowUp"?f=y[(g-1+y.length)%y.length]:b.key==="Home"?f=y[0]:b.key==="End"&&(f=y[y.length-1]),f&&(b.preventDefault(),k(Number(f.dataset.tab),!0))});let w=e.querySelector("#btn-reassign");w&&w.addEventListener("click",()=>je(a.case_id,b=>{b&&b.investigatorId===q.investigator_id&&Ue(e,s)})),k(0,!1)}function fs(e){try{let s=JSON.parse(e);if(s&&typeof s=="object"&&(s.category||s.title)){let n=[];if(s.category&&n.push(`<div class="report-field"><span class="report-label">Category</span><span>${l(s.category)}</span></div>`),s.title&&n.push(`<div class="report-field"><span class="report-label">Title</span><span>${l(s.title)}</span></div>`),s.summary&&n.push(`<div class="report-field"><span class="report-label">Summary</span><span>${l(s.summary)}</span></div>`),s.details&&n.push(`<div class="report-field"><span class="report-label">Details</span><span>${l(s.details)}</span></div>`),n.length)return`<div class="report-body">${n.join("")}</div>`}}catch{}return l(e)}function Be(e,s){let n=e.sender_type==="reporter"?"Reporter":"Investigator";return s&&e._plaintext&&!(e.burn_after_read&&e.sender_type==="reporter"&&!e.consumed_at)?`
        <div class="msg ${e.sender_type==="reporter"?"reporter":"investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${n}</span>
            <span>\xB7</span>
            <span>${t.timeAgo(e.created_at)}</span>
            ${e.burn_after_read?`<span class="badge ${e.consumed_at?"badge-danger":"badge-warning"}"><span class="dot"></span> ${e.consumed_at?"Consumed":"Burn-on-read"}</span>`:""}
          </div>
          <div class="msg-bubble">${fs(e._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally \xB7 AES-256-GCM v${e.crypto_version||1}</span></div>
        </div>`:s&&e.burn_after_read&&e.sender_type==="reporter"&&!e.consumed_at?q&&q.is_demo?`
        <div class="burn-card sealed-card" data-burn="${l(e.message_id)}">
          <span class="file-icon icon-warning">${t.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${t.timeAgo(e.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. The demo account is view-only, so it cannot be revealed here.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${l(e.message_id)}" title="View-only demo: revealing burn-on-read messages is disabled" disabled>Reveal message</button>
        </div>`:`
        <div class="burn-card sealed-card" data-burn="${l(e.message_id)}">
          <span class="file-icon icon-warning">${t.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${t.timeAgo(e.created_at)} \xB7 Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${l(e.message_id)}">Reveal message</button>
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
      </div>`}function ms(e,s,n){Array.isArray(s.messages)||(s.messages=[]);let a=s.messages,r=s.envelope&&s.envelope.wrapped_dek,o=!!(q&&q.is_demo),h=s.permission!=="read"&&!o,u=s._dek||null,k=!!u;function _(){let w=e.querySelector("#inv-thread");if(!w)return;let b=!!u;w.innerHTML=a.length?a.map(y=>Be(y,b)).join(""):ee(t.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation."),w.querySelectorAll("[data-reveal]").forEach(y=>y.addEventListener("click",async()=>{if(q&&q.is_demo){t.toast("The demo account is view-only.","error");return}let g=y.dataset.reveal,f=a.find(S=>S.message_id===g);if(!f||!u)return;let i=y.textContent;y.disabled=!0,y.textContent="Revealing\u2026";let c=null;try{c=await L(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/messages/${encodeURIComponent(g)}/consume`,{method:"POST"})}catch(S){y.disabled=!1,y.textContent=i,t.toast("Couldn't reveal: "+t.errText(S,"the vault didn't respond")+". The message is still sealed.","error");return}let x=null;try{let S=c&&c.ciphertext?c.ciphertext:"",V=c&&c.nonce?c.nonce:"",F=c&&c.tag?c.tag:"",M=c&&c.aad?c.aad:"",R=M?C.parseObjectAad(C.hexToBytes(M)):null;if(R&&S&&V&&F){let p=await C.decryptObject(u,R.purpose,R.objectId,C.hexToBytes(S),C.hexToBytes(V),C.hexToBytes(F),R.version);x=C.toUtf8(p)}}catch{x=null}f.consumed_at=new Date().toISOString(),f._plaintext=x,_(),t.toast(x===null?"Message consumed, but it could not be decrypted.":"Message revealed. It is now unreadable to everyone.","warning")}))}if(e.innerHTML=`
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
          ${a.length?a.map(w=>Be(w,k)).join(""):ee(t.icon("edit"),"No messages yet",o?"":"Send a message below to start the conversation.")}
        </div>
        ${r?h?`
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
      </div>`,t.secretToggles(e),r){let w=e.querySelector("#inv-unlock"),b=e.querySelector("#inv-unlock-panel"),y=e.querySelector("#inv-recovery"),g=e.querySelector("#inv-recovery-error"),f=e.querySelector("#inv-unlock-alert"),i=e.querySelector("#inv-unlock-alert-text"),c=e.querySelector("#inv-msg"),x=e.querySelector("#inv-send"),S=e.querySelector("#inv-composer-note span"),V=w?w.innerHTML:"",F=v=>{if(!c)return;let O=v&&!o;c.disabled=!O,x&&(x.disabled=!O);let I=e.querySelector("#inv-burn");I&&(I.disabled=!O),o?(c.placeholder="View-only demo account",S&&(S.textContent="View-only demo: sending messages and burn-on-read are disabled.")):(c.placeholder=v?"Write a message\u2026 (sealed on your device before sending)":"Unlock the conversation to write a message",S&&(S.textContent=v?"Sealed locally \xB7 Ctrl+Enter to send":"Unlock the conversation to write a message"))};F(k);let M=()=>{y&&(y.closest(".field").classList.remove("invalid"),y.setAttribute("aria-invalid","false")),g&&(g.textContent=""),f&&f.classList.add("hidden"),i&&(i.textContent="")},R=v=>{f&&i&&(i.textContent=v,f.classList.remove("hidden"))},p=()=>{w&&(t.setLoading(w,!1),w.innerHTML=W(V))},E=(v,O)=>{p(),R(v),O&&y&&y.focus()};if(y&&y.addEventListener("input",M),b&&b.addEventListener("submit",async v=>{v.preventDefault();let O=y.value.trim();if(M(),!O){y.closest(".field").classList.add("invalid"),y.setAttribute("aria-invalid","true"),g&&(g.textContent="Enter your password or the reporter's case code."),y.focus();return}let I=String(s.envelope&&s.envelope.algorithm||""),K=I.startsWith("hybrid-");if(K&&window.VeilPQ&&window.VeilPQ.ENVELOPE_ALGORITHMS.indexOf(I)<0){E("This case uses an envelope algorithm this build does not support. Update the page and try again.",!0);return}let G=s.reporter_envelope&&s.reporter_envelope.wrapped_dek?s.reporter_envelope:!K&&s.envelope&&s.envelope.wrapped_dek?s.envelope:null;t.setLoading(w,!0),w.textContent="Decrypting\u2026";try{let $=window.VeilPQ,N=null;if($&&K)try{let D=await L("/api/v1/config").catch(()=>({})),P=await L("/api/v1/investigator/keys/recipient"),B=P&&P.key;if(B){let se=C.hexToBytes(B.mlkem_public_key),re=C.hexToBytes(B.mldsa_public_key),d=C.hexToBytes(B.x25519_public_key),m=C.hexToBytes(B.root_signature),T=(window.VeilTrustAnchor||{}).orgRootPublicKeyHex||"",z=T?C.hexToBytes(T):null,Y=!P.root_public_key||String(P.root_public_key).toLowerCase()===T.toLowerCase(),H=String(B.algorithm||"");if(H!==$.RECIPIENT_ALGORITHM_V1&&H!==$.RECIPIENT_ALGORITHM_V2)throw oe("This build does not support the algorithm of your recipient key.");let X=I===$.ENVELOPE_ALGORITHM_V2?$.RECIPIENT_ALGORITHM_V2:$.RECIPIENT_ALGORITHM_V1;if(H!==X)throw oe("This case was sealed to a different recipient key. Your current key cannot open it.");if(z&&Y&&$.verifyRecipientKey(z,m,B.investigator_id,se,re,d,H)){let te=B&&B.vault_wrap_meta||{},Z,Q;if(te.kdf===$.VAULT_KDF)Z=await $.deriveVaultWrapKey(O,te.salt),Q=C.toBytes($.VAULT_AAD);else{if(te.kdf)throw oe("This build does not support how your vault was wrapped.");Z=await $.deriveSecretWrapKey(O,D&&D.case_code_salt||"",B.investigator_id),Q=C.toBytes("veildrop-recipient-seeds|v1")}let U=C.hexToBytes(B.wrapped_private_key),ge=U.slice(0,12),Ke=U.slice(U.length-16),Ee=U.slice(12,U.length-16),we=await C.aesGcmDecrypt(Z,Ee,ge,Ke,Q),ie=$.unpackPrivateSeeds(we),ye=C.hexToBytes(s.envelope.wrapped_dek),Le=ye.slice(0,$.X25519_PUBLIC_SIZE),Es=ye.slice($.X25519_PUBLIC_SIZE,$.X25519_PUBLIC_SIZE+$.MLKEM_CIPHERTEXT_SIZE),Ls=ye.slice($.X25519_PUBLIC_SIZE+$.MLKEM_CIPHERTEXT_SIZE),Ae;ie.version===2?Ae={xwingSeed:ie.xwingSeed}:Ae={kemSecretKey:$.mlKemKeygen(ie.kemSeed).secretKey,xSeed:ie.xSeed};let As=$.hybridDecapsulateFor(I,Es,Le,Ae);N=await C.unwrapDek(As,Ls)}else throw oe("Your recipient key did not pass org-root verification.")}}catch(D){if(D&&D.security)throw D;N=null}if(!N){let D=$?$.parseCode(O):null,P=/^[0-9a-fA-F]{64}$/.test(O);if(G&&(D||P)){let B;if(D){let se=await L("/api/v1/config").catch(()=>({}));B=(await $.deriveCaseKeys(D,se&&se.case_code_salt||"")).kek}else B=await C.deriveKek(C.hexToBytes(O.toLowerCase()));N=await C.unwrapDek(B,C.hexToBytes(G.wrapped_dek))}else{if(K)throw new Error("unlock failed");E("This case opens only with the reporter's 7-word case code. Check the code and try again.",!0);return}}u=N,s._dek=u;for(let D of a)if(!(!D.aad||D._plaintext)&&!(D.burn_after_read&&D.sender_type==="reporter"&&!D.consumed_at))try{let P=C.parseObjectAad(C.hexToBytes(D.aad));if(!P){D._plaintext=null;continue}let B=await C.decryptObject(u,P.purpose,P.objectId,C.hexToBytes(D.ciphertext),C.hexToBytes(D.nonce),C.hexToBytes(D.tag),P.version);D._plaintext=C.toUtf8(B)}catch{D._plaintext=null}_(),b&&(b.hidden=!0),F(!0),p(),t.toast("Conversation decrypted.","success")}catch($){let N=$&&$.security?$.message:$&&$.status?t.errText($,"The case could not be unlocked. Try again."):!K&&G?"This case opens only with the reporter's 7-word case code. Check the code and try again.":"That password or case code didn't unlock this case.";E(N,!0)}}),x){let v=async I=>{if(o){t.toast("The demo account is view-only.","error");return}if(!u){t.toast("Unlock the conversation first.","error");return}let K=(c.value||"").trim();if(!K)return;x.disabled=!0;let G=e.querySelector("#inv-burn");G&&(G.disabled=!0);try{let $="msg-"+C.uuid(),N=await C.encryptObject(u,"message",$,C.toBytes(K)),D=C.bytesToHex(C.objectAad("message",$)),P=new FormData;P.append("envelope",JSON.stringify({version:1,suite_id:"veildrop-message-aes256gcm-v1",nonce:C.bytesToHex(N.nonce),tag:C.bytesToHex(N.tag),aad:D,ciphertext:C.bytesToHex(N.ciphertext),crypto_version:1})),P.append("burn_after_read",String(I));let B=await L(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/messages`,{method:"POST",body:P});a.push({message_id:B.message_id,sender_type:"investigator",ciphertext:C.bytesToHex(N.ciphertext),nonce:C.bytesToHex(N.nonce),tag:C.bytesToHex(N.tag),aad:D,crypto_version:1,burn_after_read:I,consumed_at:null,created_at:B.created_at,_plaintext:K}),_(),typeof n=="function"&&n(),c.value="",I&&t.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`),t.toast(I?"Sent as burn-on-read.":"Message sent.","success")}catch($){$&&($.status===401||$.detail?.includes("Session")||$.detail?.includes("session"))?t.toast("Session expired. Refresh the page and log in again.","error"):t.toast(t.errText($,"Failed to send message."),"error")}finally{u&&F(!0)}};x.addEventListener("click",()=>v(!1));let O=e.querySelector("#inv-burn");O&&O.addEventListener("click",()=>{if(o){t.toast("The demo account is view-only.","error");return}if(!u){t.toast("Unlock the conversation first.","error");return}if(!(c.value||"").trim()){t.toast("Write a message first.","error");return}let{overlay:K,close:G}=t.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${t.icon("flame")} Confirm burn-on-read</button>
              </div>`);K.querySelector("[data-confirm-burn]").addEventListener("click",()=>{G(),v(!0)}),K.querySelectorAll("[data-dlg-close]").forEach($=>$.addEventListener("click",()=>G()))}),c.addEventListener("keydown",I=>{I.key==="Enter"&&(I.ctrlKey||I.metaKey)&&(I.preventDefault(),v(!1))})}}}function ws(e,s){let n=s.evidence||[];e.innerHTML=`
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
            <button type="button" class="card card-clickable ev-item ev-item-btn" data-evidence="${l(a.evidence_id)}" data-searchable>
              <span class="row">
                <span class="file-icon">${t.icon("file")}</span>
                <span class="file-meta">
                  <span class="file-name">${l(Oe(a.content_type))} \xB7 ${l(String(a.evidence_id||"").slice(0,8))}</span>
                  <span class="file-info"><span>${le(a.original_size)} original</span><span>${le(a.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>${a.available===!1?"This file is no longer stored on this server":`Uploaded ${t.timeAgo(a.created_at)} \xB7 sealed`}</span></span>
            </button>`).join(""):ee(t.icon("file"),"No evidence","Encrypted files for this case appear here.")}
        </div>
      </div>`,e.querySelectorAll(".ev-item").forEach(a=>a.addEventListener("click",async()=>{let r=a.dataset.evidence,o=n.find(b=>String(b.evidence_id)===r);if(!o)return;let{overlay:h,close:u}=t.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Type</span><span class="kv-value">${l(Oe(o.content_type))}</span></div>
            <div class="kv-row"><span class="kv-label">Evidence ID</span><span class="kv-value mono">${l(o.evidence_id)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${le(o.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Sealed size</span><span class="kv-value">${le(o.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${l(o.content_type||"application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${t.formatDateTime(o.created_at)}</span></div>
            <div class="kv-row"><span class="kv-label">Vault object</span><span class="kv-value mono">${l(o.object_key||"\u2014")}</span></div>
          </div>
          ${o.available===!1?`<p class="field-hint mt-4">${t.icon("alert")} This file is no longer stored on this server</p>`:s._dek?"":`<p class="field-hint mt-4">${t.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download"${o.available===!1?" disabled":""}>${t.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${t.icon("lock")} Decrypt &amp; view</button>
        </div>`);h.querySelectorAll("[data-dlg-close]").forEach(b=>b.addEventListener("click",()=>u()));let k=h.querySelector("#ev-download"),_=k.innerHTML;k.addEventListener("click",async()=>{if(o.available!==!1){k.disabled=!0,k.textContent="Downloading\u2026";try{let b=await L(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/evidence/${encodeURIComponent(r)}`),y=b.encrypted_data&&b.encrypted_data.match(/.{1,2}/g)||[],g=new Uint8Array(y.map(S=>parseInt(S,16))),f=new Blob([g],{type:"application/octet-stream"}),i=document.createElement("a"),c=URL.createObjectURL(f);i.href=c;let x=(o.object_key||"evidence").split("/").pop();i.download=x.endsWith(".enc")?x:x+".enc",document.body.appendChild(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(c),5e3),t.toast("Sealed ciphertext copy downloaded.","success")}catch(b){t.toast(t.errText(b,"Download failed."),"error")}finally{k.disabled=!1,k.innerHTML=W(_)}}});let w=h.querySelector("#ev-decrypt");if(s._dek&&o.available!==!1){w.disabled=!1;let b=w.innerHTML;w.addEventListener("click",async()=>{w.disabled=!0,w.textContent="Decrypting\u2026";try{let y=await L(`/api/v1/investigator/cases/${encodeURIComponent(s.case_id)}/evidence/${encodeURIComponent(r)}`),g=y.crypto_metadata;if(typeof g=="string")try{g=JSON.parse(g)}catch{g={}}g=g||{};let f=g.file_id||g.object_key||o.object_key||"";if(!f)throw new Error("Evidence object id missing from metadata");let i=await C.decryptFileAny(s._dek,f,C.hexToBytes(y.encrypted_data)),c=ks(o.content_type);c===".bin"&&(c=xs(i));let x="veildrop-evidence-"+r.slice(0,8)+c;_s(i,x,o.content_type||"application/octet-stream"),t.toast("Evidence decrypted and downloaded.","success")}catch(y){t.toast(t.errText(y,"Could not decrypt the evidence. Check the case code and try again."),"error")}finally{w.disabled=!1,w.innerHTML=W(b)}})}}))}function ks(e){if(!e)return".bin";let s={"application/pdf":".pdf","application/zip":".zip","application/json":".json","text/plain":".txt","text/csv":".csv","image/png":".png","image/jpeg":".jpg","image/gif":".gif","image/webp":".webp"};if(s[e])return s[e];let n=e.split("/");return n.length===2&&n[0]==="image"?"."+n[1]:".bin"}function xs(e){let s=e||[];if(s.length>=5&&s[0]===37&&s[1]===80&&s[2]===68&&s[3]===70&&s[4]===45)return".pdf";if(s.length>=3&&s[0]===255&&s[1]===216&&s[2]===255)return".jpg";if(s.length>=8&&s[0]===137&&s[1]===80&&s[2]===78&&s[3]===71&&s[4]===13&&s[5]===10&&s[6]===26&&s[7]===10)return".png";if(s.length>=6&&s[0]===71&&s[1]===73&&s[2]===70&&s[3]===56&&(s[4]===55||s[4]===57)&&s[5]===97)return".gif";if(s.length>=12&&s[0]===82&&s[1]===73&&s[2]===70&&s[3]===70&&s[8]===87&&s[9]===69&&s[10]===66&&s[11]===80)return".webp";if(s.length>=12&&s[0]===82&&s[1]===73&&s[2]===70&&s[3]===70&&s[8]===87&&s[9]===65&&s[10]===86&&s[11]===69)return".wav";if(s.length>=12&&s[0]===82&&s[1]===73&&s[2]===70&&s[3]===70&&s[8]===65&&s[9]===86&&s[10]===73&&s[11]===32)return".avi";if(s.length>=8&&s[4]===102&&s[5]===116&&s[6]===121&&s[7]===112)return".mp4";if(s.length>=10&&s[0]===73&&s[1]===68&&s[2]===51&&(s[3]===2||s[3]===3||s[3]===4))return".mp3";if(s.length>=4&&s[0]===102&&s[1]===76&&s[2]===97&&s[3]===67)return".flac";if(s.length>=27&&s[0]===79&&s[1]===103&&s[2]===103&&s[3]===83&&s[4]===0)return".ogg";if(s.length>=4&&s[0]===26&&s[1]===69&&s[2]===223&&s[3]===163)return".webm";if(s.length>=4&&s[0]===80&&s[1]===75&&(s[2]===3||s[2]===5||s[2]===7)&&(s[3]===4||s[3]===6||s[3]===8)){let r=new TextDecoder("utf-8",{fatal:!1}).decode(s.subarray(0,Math.min(s.length,65536)));return r.includes("word/")?".docx":r.includes("xl/")?".xlsx":r.includes("ppt/")?".pptx":".zip"}if(s.length>=4&&s[0]===82&&s[1]===97&&s[2]===114&&s[3]===33)return".rar";if(s.length>=6&&s[0]===55&&s[1]===122&&s[2]===188&&s[3]===175&&s[4]===39&&s[5]===28)return".7z";if(s.length>=2&&s[0]===31&&s[1]===139)return".gz";if(s.length>=14&&s[0]===66&&s[1]===77&&s[6]===0&&s[7]===0&&s[8]===0&&s[9]===0)return".bmp";if(s.length>=4&&(s[0]===73&&s[1]===73&&s[2]===42&&s[3]===0||s[0]===77&&s[1]===77&&s[2]===0&&s[3]===42))return".tif";let n=s.subarray(0,Math.min(s.length,4096)),a=n.length>0;for(let r=0;r<n.length;r++){let o=n[r];if(o===0||o<9||o>13&&o<32){a=!1;break}}if(a)try{return new TextDecoder("utf-8",{fatal:!0}).decode(n),".txt"}catch{}return".bin"}function _s(e,s,n){let a=new Blob([e],{type:n}),r=URL.createObjectURL(a),o=document.createElement("a");o.href=r,o.download=s,document.body.appendChild(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(r),5e3)}function $s(e,s){e.innerHTML=`
      <div class="grid g2">
        <div class="card">
          <div class="card-header"><h2>Envelope</h2><span class="sec-badge ${s.envelope?"verified":""}">${s.envelope?t.icon("check")+" Issued":t.icon("alert")+" Not issued"}</span></div>
          <div class="card-body">
            ${s.envelope?`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Algorithm</span><span class="kv-value mono">${l(s.envelope.algorithm)}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value mono">v${s.envelope.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Wrapped DEK</span><span class="kv-value mono">${l(String(s.envelope.wrapped_dek||"").slice(0,24))}\u2026</span></div>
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
              <div class="kv-row"><span class="kv-label">Reporter meta</span><span class="kv-value">${s.reporter_meta?l(JSON.stringify(s.reporter_meta)):"None"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(s.messages||[]).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(s.evidence||[]).length}</span></div>
            </div>
          </div>
        </div>
      </div>`}async function Ss(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=await L("/api/v1/investigator/policy")}catch(a){if(a.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${ee(t.icon("alert"),"Couldn't load policy",l(t.errText(a,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n=s.crypto_active_suite||ns[s.crypto_active_version]||"crypto suite v"+s.crypto_active_version;e.innerHTML=`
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
                <div class="kv-row"><span class="kv-label">Active suite</span><span class="kv-value mono">${l(n)}</span></div>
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
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">${l(as(s.argon2))}</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Upload limits</h2><span class="sec-badge verified">${t.icon("check")} Enforced</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Max file size</span><span class="kv-value">${le(s.limits.max_upload_size)}</span></div>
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
      </div>`}let ue={critical:{label:"Critical",cls:"badge-danger"},warning:{label:"Warning",cls:"badge-warning"},info:{label:"Info",cls:"badge-outline"}};async function Ts(e){e.innerHTML=`<div class="card card-pad">${t.skeleton(5)}</div>`;let s;try{s=((await L("/api/v1/investigator/audit?limit=200")).events||[]).filter(h=>h.event_id)}catch(o){if(o.status===401){J();return}e.innerHTML=`
        <div class="page">
          <div class="card card-pad">
            ${ee(t.icon("alert"),"Couldn't load the audit log",l(t.errText(o,"The vault is unreachable. Try again.")))}
          </div>
        </div>`;return}let n="all",a=[...new Set(s.map(o=>o.event_type))].sort(),r=()=>{let o=s.slice();n!=="all"&&(o=o.filter(h=>h.severity===n)),e.querySelectorAll(".filter-chip").forEach(h=>{h.setAttribute("aria-pressed",String(h.dataset.value===n))}),e.querySelector("#audit-count").textContent=`${o.length} events`,e.querySelector("#audit-tbody").innerHTML=o.map(h=>{let u=ue[h.severity]||ue.info,k=h.event_hash?String(h.event_hash).slice(0,10)+"\u2026":"\u2014";return`
          <tr data-audit="${l(h.event_id)}">
            <td data-label="Time" class="cell-secondary">${t.formatDateTime(h.created_at)}</td>
            <td data-label="Severity"><span class="badge ${u.cls}"><span class="dot"></span> ${u.label}</span></td>
            <td data-label="Event"><span class="mono">${l(h.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${l(h.case_id||"\u2014")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${l(h.investigator_id?h.investigator_id.slice(0,8)+"\u2026":"system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${l(k)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${l(h.event_id)}" aria-label="Open event ${l(h.event_type)}">${t.icon("arrow")}</button>
            </td>
          </tr>`}).join("")||`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${t.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`,e.querySelectorAll("[data-audit]").forEach(h=>h.addEventListener("click",u=>{if(u.target.closest("button, a"))return;let k=s.find(_=>String(_.event_id)===h.dataset.audit);k&&Ve(k)})),e.querySelectorAll("[data-audit-open]").forEach(h=>h.addEventListener("click",u=>{u.stopPropagation();let k=s.find(_=>String(_.event_id)===h.dataset.auditOpen);k&&Ve(k)}))};e.innerHTML=`
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${t.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(ue).map(([o,h])=>`<button class="filter-chip" data-value="${o}" aria-pressed="false">${h.label}</button>`).join("")}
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
      </div>`,e.querySelectorAll(".filter-chip").forEach(o=>o.addEventListener("click",()=>{n=o.dataset.value,r()})),e.querySelector('[data-action="export"]').addEventListener("click",()=>{let o="timestamp,severity,event_type,case_id,investigator_id,event_hash",h=s.map(w=>[w.created_at,w.severity,w.event_type,w.case_id||"",w.investigator_id||"",w.event_hash||""].map(b=>'"'+String(b??"").replace(/"/g,'""')+'"').join(",")),u=new Blob([o+`
`+h.join(`
`)],{type:"text/csv"}),k=document.createElement("a"),_=URL.createObjectURL(u);k.href=_,k.download="veildrop-audit.csv",document.body.appendChild(k),k.click(),k.remove(),setTimeout(()=>URL.revokeObjectURL(_),5e3),t.toast("Audit export downloaded.","success")}),r()}function Ve(e){let s=ue[e.severity]||ue.info,{drawer:n,close:a}=t.openDrawer(`
      <div class="drawer-head">
        <div>
          <span class="badge ${s.cls}"><span class="dot"></span> ${s.label}</span>
          <span class="badge badge-outline mono">${l(String(e.event_type))}</span>
        </div>
        <button class="btn-icon" data-drawer-close aria-label="Close">${t.icon("x")}</button>
      </div>
      <div class="drawer-body">
        <h2>${l(e.event_type)}</h2>
        <p class="page-sub mb-6">Tamper-evident security event recorded by the vault.</p>
        <div class="kv">
          <div class="kv-row"><span class="kv-label">Event ID</span><span class="kv-value mono">${l(e.event_id)}</span></div>
          <div class="kv-row"><span class="kv-label">Severity</span><span class="kv-value">${l(e.severity)}</span></div>
          <div class="kv-row"><span class="kv-label">Case</span><span class="kv-value mono">${l(e.case_id||"\u2014")}</span></div>
          <div class="kv-row"><span class="kv-label">Investigator</span><span class="kv-value mono">${l(e.investigator_id||"system")}</span></div>
          <div class="kv-row"><span class="kv-label">Timestamp</span><span class="kv-value">${t.formatDateTime(e.created_at)}</span></div>
          <div class="kv-row"><span class="kv-label">Content hash</span><span class="kv-value mono">${l(e.event_hash||"\u2014")}</span></div>
          ${e.details?`<div class="kv-row"><span class="kv-label">Details</span><span class="kv-value mono">${l(JSON.stringify(e.details))}</span></div>`:""}
        </div>
      </div>
      <div class="drawer-foot">
        <button class="btn btn-ghost" data-drawer-close>Close</button>
      </div>`);n.querySelectorAll("[data-drawer-close]").forEach(r=>r.addEventListener("click",()=>a()))}function je(e,s){let n=`
      <div class="dialog-header">
        <h2>Assign investigator</h2>
        <button class="btn-icon" type="button" data-dlg-close aria-label="Close">${t.icon("x")}</button>
      </div>`,a=`
      <div class="dialog-body stack">
        <p class="field-hint">Case <span class="mono">${l(e)}</span>. Pick an active investigator to give access. Each envelope is sealed to the investigator's own key; the vault never sees a private key.</p>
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
          <div id="assign-current" class="assign-list" role="list">${t.skeleton(2)}</div>
        </div>
        <div class="stack-sm">
          <h3 class="assign-section-title">Team</h3>
          <div id="assign-team" class="assign-list" role="list">${t.skeleton(3)}</div>
        </div>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-secondary" type="button" data-dlg-close>Done</button>
      </div>`,{overlay:r,close:o}=t.openDialog(n+a),h=r.querySelector(".dialog");h&&h.classList.add("dialog-lg");let u=r.querySelector("#assign-permission"),k={read:"Read: can open the case and read its messages and evidence, but cannot send messages.",write:"Read + Respond: can open the case and also send messages and consume burn-on-read messages.",admin:"Case Admin: currently grants the same powers as Read + Respond. Only a security admin can assign or unassign investigators."},_=r.querySelector("#assign-permission-hint"),w=()=>{_&&(_.textContent=k[u&&u.value]||k.write)};u&&(u.addEventListener("change",w),w());let b=r.querySelector("#assign-current"),y=r.querySelector("#assign-team"),g=q&&q.investigator_id,f=[],i=[],c=!1,x=p=>g&&p===g?j` <span class="badge badge-accent">(you)</span>`:j``,S=p=>p?j`<span class="badge badge-success">Sealed</span>`:j`<span class="badge badge-outline">No envelope</span>`,V=p=>p?j``:j`<span class="badge badge-warning">No recipient key</span>`,F=()=>{let p=new Set(i.map(E=>E.investigator_id));if(i.length){let E=i.map(v=>j`
          <div class="assign-row" role="listitem" data-assignee-id="${v.investigator_id}">
            <div class="assign-row-main">
              <span class="assign-row-name">${v.username}${x(v.investigator_id)}</span>
              <span class="assign-row-meta">${Se(v.role)} · ${de(v.permission)} ${S(v.has_case_envelope)}</span>
            </div>
            <button class="btn btn-danger btn-sm" type="button" data-unassign-id="${v.investigator_id}" aria-label="Unassign ${v.username}">${W(t.icon("userX"))} Unassign</button>
          </div>`);b.innerHTML=W(E.join(""))}else b.innerHTML=j`<p class="field-hint">No one is assigned to this case yet.</p>`;if(f.length){let E=f.map(v=>j`
          <div class="assign-row" role="listitem" data-candidate-id="${v.investigator_id}">
            <div class="assign-row-main">
              <span class="assign-row-name">${v.username}${x(v.investigator_id)}</span>
              <span class="assign-row-meta">${Se(v.role)} ${S(v.has_case_envelope)}${V(v.has_pq_key)}</span>
            </div>
            ${p.has(v.investigator_id)?j`<span class="badge badge-info">Assigned</span>`:j`<button class="btn btn-primary btn-sm" type="button" data-assign-id="${v.investigator_id}" aria-label="Assign ${v.username}">${W(t.icon("plus"))} Assign</button>`}
          </div>`);y.innerHTML=W(E.join(""))}else y.innerHTML=j`<p class="field-hint">No active investigators are available.</p>`},M=async()=>{let[p,E]=await Promise.all([L(`/api/v1/admin/investigators?case_id=${encodeURIComponent(e)}`),L(`/api/v1/admin/cases/${encodeURIComponent(e)}/assignments`)]);f=p&&p.investigators||[],i=E&&E.assignments||[],F()},R=(p,E)=>{typeof s=="function"&&s({caseId:e,investigatorId:p,assigned:E})};r.addEventListener("click",async p=>{let E=p.target.closest("[data-assign-id]"),v=p.target.closest("[data-unassign-id]");if(!E&&!v||c)return;if(c=!0,E){let I=E.dataset.assignId,K=u?u.value:"read";t.setLoading(E,!0);try{await L("/api/v1/admin/assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:e,investigator_id:I,permission:K})}),R(I,!0),t.toast("Investigator assigned to this case.","success"),await M()}catch(G){t.setLoading(E,!1),t.toast(t.errText(G,"Assignment failed."),"error")}finally{c=!1}return}let O=v.dataset.unassignId;t.setLoading(v,!0);try{await L(`/api/v1/admin/cases/${encodeURIComponent(e)}/assignments/${encodeURIComponent(O)}`,{method:"DELETE"}),R(O,!1),t.toast("Investigator unassigned.","success"),await M()}catch(I){t.setLoading(v,!1),t.toast(t.errText(I,"Unassign failed."),"error")}finally{c=!1}}),M().catch(p=>{if(p.status===401){o(),J();return}b.innerHTML=j`<p class="field-hint">${t.errText(p,"Couldn't load the current assignees.")}</p>`,y.innerHTML=j`<p class="field-hint">${t.errText(p,"Couldn't load the investigator list.")}</p>`})}async function Cs(e){let s=he(),n=!!q.is_demo,a=q.role==="security_admin"&&!n,r=(window.VeilConfig||{}).registrationMode||"invite",o=[],h=!1,u=!1,k=!1,_=[],w=n?`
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
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${l(q.username||"")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${l((q.role||"").replace(/_/g," "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${l(q.investigator_id||"")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${q.expires_at?l(t.formatDateTime(q.expires_at)):"\u2014"}" disabled /></div>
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
                <input class="sr-only" type="text" id="s-recipient-username" name="username" autocomplete="username" value="${l(q.username||"")}" readonly tabindex="-1" aria-label="Handle" />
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
              <p class="field-hint">Single-use links. Each link creates one account, then stops working. Registration mode on this deployment: <strong>${l(r)}</strong>.</p>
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
      </div>`;let b=()=>{let d=e.querySelector("#passkey-support-badge"),m=e.querySelector("#passkey-list"),A=e.querySelector("#passkey-enroll");if(d&&(o.length?(d.textContent="Registered ("+o.length+")",d.className="badge badge-success"):s?h&&(d.textContent="None",d.className="badge badge-outline"):(d.textContent="Unsupported",d.className="badge badge-outline")),A&&(A.textContent=o.length?"Add another passkey":"Add passkey"),!!m){if(!h){m.innerHTML="";return}if(!o.length){m.innerHTML='<p class="field-hint">No passkeys registered for this account yet.</p>';return}m.innerHTML=j`
        ${o.map(T=>j`
        <div class="passkey-row" data-passkey-id="${T.id}">
          <div class="passkey-meta">
            <strong>${is(T)}</strong>
            <span class="field-hint">Added ${T.created_at?t.formatDate(T.created_at):"-"} \u00b7 ${T.last_used_at?"last used "+t.timeAgo(T.last_used_at):"never used"}</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-remove-passkey="${T.id}" aria-label="Remove this passkey"${W(n?' disabled title="Locked on the shared demo account."':"")}>${W(t.icon("trash"))} Remove</button>
        </div>`)}`,m.querySelectorAll("[data-remove-passkey]").forEach(T=>T.addEventListener("click",()=>g(T.dataset.removePasskey)))}},y=async()=>{try{let d=await L("/api/v1/investigator/passkeys");o=d&&d.passkeys||[],h=!0,b()}catch(d){if(d.status===401){J();return}}},g=d=>{let{overlay:m,close:A}=t.openDialog(`
        <div class="dialog-header"><h2>Remove this passkey?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${t.icon("x")}</button></div>
        <div class="dialog-body"><p>This passkey will no longer sign in to your account. Your password still works as recovery.</p></div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-danger" id="pk-remove-confirm">${t.icon("trash")} Remove passkey</button>
        </div>`);m.querySelectorAll("[data-dlg-close]").forEach(T=>T.addEventListener("click",()=>A())),m.querySelector("#pk-remove-confirm").addEventListener("click",async()=>{A();try{await L("/api/v1/investigator/passkeys/"+encodeURIComponent(d),{method:"DELETE"}),t.toast("Passkey removed.","success"),await y()}catch(T){if(T.status===401){J();return}t.toast(t.errText(T,"Could not remove the passkey."),"error")}})},f=()=>{let d=e.querySelector("#recipient-key-badge"),m=e.querySelector("#recipient-key-register"),A=e.querySelector("#recipient-vault-recover");d&&(u?(d.textContent="Registered",d.className="badge badge-success"):(d.textContent="Not registered",d.className="badge badge-outline")),m&&!n&&(m.textContent=u?"Replace PQ keys":"Register PQ keys",m.className=u?"btn btn-danger":"btn btn-primary"),A&&(A.disabled=n||!k,!n&&u&&!k&&(A.title="This key was registered before recovery vaults existed."))},i=async()=>{try{let d=await L("/api/v1/investigator/keys/recipient");u=!!(d&&d.key),k=!!(d&&d.key&&d.key.has_recovery_vault),f()}catch(d){if(d.status===401){J();return}let m=e.querySelector("#recipient-key-badge");m&&(m.textContent="Unavailable",m.className="badge badge-outline")}},c=()=>{u=!0,f()};$e=y;let x=e.querySelector("#passkey-enroll");x&&x.addEventListener("click",()=>We(x));let S=e.querySelector("#s-recipient-key-form");S&&S.addEventListener("submit",d=>d.preventDefault());let V=e.querySelector("#recipient-key-register");V&&V.addEventListener("click",()=>{if(n)return;let d=e.querySelector("#s-recipient-password");_e=d?d.value:"",u?ze(V,c):De(V,!1,c)});let F=()=>{let{overlay:d,close:m}=t.openDialog(`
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
        </div>`);d.querySelectorAll("[data-dlg-close]").forEach(z=>z.addEventListener("click",()=>m()));let A=d.querySelector("#rv-error"),T=z=>{A&&(A.textContent=z,A.classList.toggle("hidden",!z))};d.querySelector("#rv-submit").addEventListener("click",async z=>{let Y=z.currentTarget;T("");let H=window.VeilPQ;if(!H){T("The post-quantum module did not load. Reload the page.");return}let X=d.querySelector("#rv-key").value||"",te=d.querySelector("#rv-pass").value||"",Z=d.querySelector("#rv-pass2").value||"";if(!X.trim()){T("Enter your offline recovery key.");return}if(te.length<ae){T("The new vault passphrase must be at least "+ae+" characters.");return}if(te!==Z){T("The two passphrases do not match.");return}t.setLoading(Y,!0);let Q=null;try{let U=H.parseOfflineRecoveryKey(X),ge=await L("/api/v1/investigator/keys/recipient/recovery");if((ge&&ge.recovery_wrap_meta||{}).kdf!==H.RECOVERY_KDF)throw oe("This build does not support how your recovery vault was wrapped.");let Ee=H.deriveRecoveryWrapKey(U);H.wipe(U);let we=await ls(ge.recovery_wrapped_key,Ee,H.RECOVERY_AAD);Q=H.unpackPrivateSeeds(we),H.wipe(we);let ie=H.randomVaultSaltHex(),ye=await H.deriveVaultWrapKey(te,ie),Le=await Te(ye,H.packPrivateSeeds({algorithm:H.RECIPIENT_ALGORITHM_V2,xwingSeed:Q.xwingSeed,dsaSeed:Q.dsaSeed}),H.VAULT_AAD);await L("/api/v1/investigator/keys/recipient/recover",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wrapped_private_key:Le,vault_wrap_meta:{version:1,kdf:H.VAULT_KDF,salt:ie,aad:H.VAULT_AAD}})}),m(),t.toast("Vault recovered. Use your new passphrase to open cases.","success")}catch(U){t.setLoading(Y,!1),U&&U.security?T(U.message):U&&U.status===401?(m(),J()):U&&U.status===403?T("The shared demo account cannot recover a vault."):U&&U.status?T(t.errText(U,"The vault could not be recovered.")):T("That recovery key did not open the vault. Check it and try again.")}finally{Q&&Q.xwingSeed&&(H.wipe(Q.xwingSeed),H.wipe(Q.dsaSeed))}})},M=e.querySelector("#recipient-vault-recover");M&&M.addEventListener("click",()=>{n||F()});let R=e.querySelector("#inv-status"),p=d=>{R&&(R.textContent=d)},E=d=>`<span class="badge ${d==="active"?"badge-success":d==="used"?"badge-info":"badge-outline"}">${l(d)}</span>`,v=()=>{let d=e.querySelector("#inv-list");if(d){if(!_.length){d.innerHTML='<p class="field-hint">No invites yet.</p>';return}d.innerHTML=W(_.map(m=>`
        <div class="row-between" data-invite="${l(m.invite_id)}">
          <div class="passkey-meta">
            <strong>${l((m.role||"").replace(/_/g," "))} ${E(m.status)}</strong>
            <span class="field-hint">Expires ${l(t.formatDateTime(m.expires_at))}</span>
          </div>
          ${m.status==="active"?`<button class="btn btn-ghost btn-sm" type="button" data-revoke-invite="${l(m.invite_id)}">Revoke</button>`:""}
        </div>`).join("")),d.querySelectorAll("[data-revoke-invite]").forEach(m=>m.addEventListener("click",async()=>{m.disabled=!0;try{await L("/api/v1/admin/invites/"+encodeURIComponent(m.dataset.revokeInvite),{method:"DELETE"}),t.toast("Invite revoked.","success"),await O()}catch(A){m.disabled=!1,t.toast(t.errText(A,"Could not revoke the invite."),"error")}}))}},O=async()=>{if(a)try{let d=await L("/api/v1/admin/invites");_=d&&d.invites||[],v()}catch(d){if(d.status===401){J();return}p(t.errText(d,"Invite list unavailable."))}},I=e.querySelector("#inv-create");I&&I.addEventListener("click",async()=>{let d=e.querySelector("#inv-role").value,m=Number(e.querySelector("#inv-hours").value)||24;t.setLoading(I,!0),p("");try{let A=await L("/api/v1/admin/invites",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role:d,expires_hours:m})}),T=window.location.origin+(A.path||"#/register?invite="+A.token),z=e.querySelector("#inv-result"),Y=e.querySelector("#inv-link");z&&z.classList.remove("hidden"),Y&&(Y.value=T,Y.select()),p("Invite created. Copy the link now: it is shown once."),await O()}catch(A){p(t.errText(A,"Could not create the invite."))}finally{t.setLoading(I,!1)}});let K=e.querySelector("#inv-copy");K&&K.addEventListener("click",async()=>{let d=e.querySelector("#inv-link");if(!(!d||!d.value))try{await navigator.clipboard.writeText(d.value),t.toast("Invite link copied.","success")}catch{t.toast("Copy failed. Select the link and copy it by hand.","warning")}});let G=[],$=e.querySelector("#team-status"),N=d=>{$&&($.textContent=d)},D=d=>d.is_demo?'<span class="badge badge-outline">Demo</span>':d.active?d.expired?'<span class="badge badge-danger">Expired</span>':'<span class="badge badge-success">Active</span>':'<span class="badge badge-outline">Disabled</span>',P=d=>{let m=new Date(d);if(Number.isNaN(m.getTime()))return"";let A=T=>String(T).padStart(2,"0");return`${m.getFullYear()}-${A(m.getMonth()+1)}-${A(m.getDate())}T${A(m.getHours())}:${A(m.getMinutes())}`},B=()=>{let d=e.querySelector("#team-list");if(d){if(!G.length){d.innerHTML='<p class="field-hint">No accounts found.</p>';return}d.innerHTML=G.map(m=>{let A=!!(q&&m.investigator_id===q.investigator_id),T=m.is_demo?'<span class="field-hint">Shared demo account</span>':A?'<button class="btn btn-secondary btn-sm" type="button" disabled title="You cannot change your own expiry.">Expiry...</button>':`<button class="btn btn-secondary btn-sm" type="button" data-edit-expiry="${l(m.investigator_id)}">Expiry...</button>`;return`
          <div class="row-between" data-account-id="${l(m.investigator_id)}">
            <div class="passkey-meta">
              <strong>${l(m.username||"")}${A?' <span class="badge badge-accent">(you)</span>':""}</strong>
              <span class="field-hint">${l(Se(m.role))} \xB7 ${D(m)} \xB7 ${m.expires_at?"Expires "+l(t.formatDateTime(m.expires_at)):"No expiry"}</span>
            </div>
            ${T}
          </div>`}).join(""),d.querySelectorAll("[data-edit-expiry]").forEach(m=>m.addEventListener("click",()=>{let A=G.find(T=>T.investigator_id===m.dataset.editExpiry);A&&re(A)}))}},se=async()=>{if(a)try{let d=await L("/api/v1/admin/accounts");G=d&&d.accounts||[],N(""),B()}catch(d){if(d.status===401){J();return}let m=e.querySelector("#team-list");m&&(m.innerHTML=""),N(t.errText(d,"Account list unavailable."))}},re=d=>{let m=d.expires_at?P(d.expires_at):"",{overlay:A,close:T}=t.openDialog(`
        <div class="dialog-header">
          <h2>Account expiry</h2>
          <button class="btn-icon" type="button" data-dlg-close aria-label="Close">${t.icon("x")}</button>
        </div>
        <div class="dialog-body stack">
          <p class="field-hint">Set when <strong>${l(d.username||"")}</strong> stops being able to sign in. Times use your local timezone. A time in the past expires the account and signs it out immediately.</p>
          <div class="field">
            <label class="label" for="acct-expiry-input">Expires (local time)</label>
            <input class="input" type="datetime-local" id="acct-expiry-input" value="${l(m)}" />
          </div>
          <p class="field-hint" id="acct-expiry-error" role="alert"></p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" type="button" data-dlg-close>Cancel</button>
          ${d.expires_at?'<button class="btn btn-secondary" type="button" id="acct-expiry-clear">Clear expiry</button>':""}
          <button class="btn btn-primary" type="button" id="acct-expiry-save">Set expiry</button>
        </div>`);A.querySelectorAll("[data-dlg-close]").forEach(Z=>Z.addEventListener("click",()=>T()));let z=A.querySelector("#acct-expiry-input"),Y=A.querySelector("#acct-expiry-error"),H=A.querySelector("#acct-expiry-save"),X=A.querySelector("#acct-expiry-clear"),te="/api/v1/admin/accounts/"+encodeURIComponent(d.investigator_id);H&&H.addEventListener("click",async()=>{Y&&(Y.textContent="");let Z=z?z.value:"";if(!Z){Y&&(Y.textContent="Pick a date and time, or use Clear expiry.");return}let Q=new Date(Z);if(Number.isNaN(Q.getTime())){Y&&(Y.textContent="Enter a valid date and time.");return}t.setLoading(H,!0),X&&(X.disabled=!0);try{let U=await L(te,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({expires_at:Q.toISOString()})});T(),t.toast(U&&U.expired?"Account expired. Sign-in is blocked and sessions are revoked.":"Account expiry saved.","success"),await se()}catch(U){if(U.status===401){T(),J();return}t.setLoading(H,!1),X&&(X.disabled=!1),Y&&(Y.textContent=t.errText(U,"Couldn't save the expiry."))}}),X&&X.addEventListener("click",async()=>{Y&&(Y.textContent=""),t.setLoading(X,!0),H&&(H.disabled=!0);try{await L(te,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({expires_at:null})}),T(),t.toast("Expiry cleared.","success"),await se()}catch(Z){if(Z.status===401){T(),J();return}t.setLoading(X,!1),H&&(H.disabled=!1),Y&&(Y.textContent=t.errText(Z,"Couldn't clear the expiry."))}})};b(),await Promise.all([y(),i(),O(),se()])}return{renderLogin:os,renderRegister:ds,renderShell:vs,renderPage:Me}})();
