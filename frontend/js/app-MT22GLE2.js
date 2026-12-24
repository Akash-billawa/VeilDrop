window.VeilRouteBundles={reporter:()=>import("./reporter-AFLDOFYU.js"),investigator:()=>import("./investigator-X4VQCA3Q.js")};
(()=>{var $e=Object.create;var ce=Object.defineProperty;var Ee=Object.getOwnPropertyDescriptor;var Ae=Object.getOwnPropertyNames;var Se=Object.getPrototypeOf,qe=Object.prototype.hasOwnProperty;var Z=(f=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(f,{get:(y,i)=>(typeof require<"u"?require:y)[i]}):f)(function(f){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+f+'" is not supported')});var le=(f,y)=>()=>(y||f((y={exports:{}}).exports,y),y.exports);var Te=(f,y,i,m)=>{if(y&&typeof y=="object"||typeof y=="function")for(let c of Ae(y))!qe.call(f,c)&&c!==i&&ce(f,c,{get:()=>y[c],enumerable:!(m=Ee(y,c))||m.enumerable});return f};var de=(f,y,i)=>(i=f!=null?$e(Se(f)):{},Te(y||!f||!f.__esModule?ce(i,"default",{value:f,enumerable:!0}):i,f));var ue=le((Ce,X)=>{(function(f){let y={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function i(p){return String(p??"").replace(/[&<>"']/g,S=>y[S])}class m{constructor(S){this.value=String(S??"")}toString(){return this.value}}function c(p){return p instanceof m?p:new m(p)}function r(p){return p==null?"":p instanceof m?p.value:Array.isArray(p)?p.map(r).join(""):i(p)}function v(p,...S){let b=p[0];for(let k=0;k<S.length;k++)b+=r(S[k])+p[k+1];return new m(b)}let h={html:v,raw:c,esc:i,Raw:m,isRaw:p=>p instanceof m};f.VeilHTML=h,typeof X<"u"&&X.exports&&(X.exports=h)})(typeof window<"u"?window:globalThis)});var pe=le((Ie,U)=>{(function(f){let y=f&&f.VeilUI?f.VeilUI:{icon:()=>"",themeIcon:()=>"",esc:t=>t,toast:()=>{}},{html:i,raw:m}=f.VeilHTML,c=t=>m(y.icon(t)),r=[{href:"#/",label:"Home"},{href:"#/about",label:"About"},{href:"#/security",label:"Security"},{href:"#/features",label:"Features"},{href:"#/faq",label:"FAQ"},{href:"#/contact",label:"Contact"}];function v(){let t=f.VeilConfig;return t&&typeof t.contactEmail=="string"?t.contactEmail.trim():""}function h(){let t=f.VeilConfig,a=t&&typeof t.hostingProviders=="string"?t.hostingProviders.trim():"";return a?`The hosting provider (${a})`:"The hosting provider for this site"}function p(t){let a=v();return a?i`<a class="btn btn-secondary" href="mailto:${a}?subject=${encodeURIComponent(t)}">${c("arrow")} ${a}</a>`:i`<p class="form-note">No contact address is set for this deployment. Use the <a href="#/submit">encrypted report form</a> for anything sensitive.</p>`}function S(t,a=!1){return i`
      <nav class="nav-links" id="site-nav" aria-label="Primary">
        ${(a?[{href:"#how-it-works",label:"How it works"},{href:"#/security",label:"Security"},{href:"#/investigator/login",label:"Investigator login"}]:r).map(s=>i`
          <a href="${s.href}" class="${s.href===t?"nav-active":""}"
             ${s.href===t?m('aria-current="page"'):""}>${s.label}</a>`)}
        <a class="nav-mobile-submit" href="#/submit">Submit report</a>
      </nav>`}function b(t,a={}){let e=a.active||"#/";return i`
      <div class="site">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
              <span class="brand-name">VeilDrop</span>
            </a>
            ${S(e,a.landing===!0)}
            <nav class="nav-actions" aria-label="Utility">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${m(y.themeIcon(typeof window<"u"&&window.VeilTheme?window.VeilTheme.current():"light"))}</button>
              <a class="btn btn-secondary" href="#/access">Access case</a>
              <a class="btn btn-primary nav-cta-desktop" href="#/submit">Submit report</a>
              <button class="btn-icon mobile-nav-btn" data-mobile-nav aria-label="Open menu" aria-expanded="false" aria-controls="site-nav">${c("menu")}</button>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">${m(t)}</main>
        ${a.minimalFooter?T():k()}
      </div>`}function k(){let t=new Date().getFullYear();return i`
      <footer class="site-footer" role="contentinfo">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-col footer-brand">
              <a class="brand" href="#/" aria-label="VeilDrop home">
                <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
                <span class="brand-name">VeilDrop</span>
              </a>
              <p class="footer-blurb">Client-side encrypted reporting and secure evidence exchange. Your materials are sealed before they ever leave your device.</p>
            </div>
            <nav class="footer-col" aria-label="Product">
              <h3 class="footer-title">Product</h3>
              <a class="footer-link" href="#/features">Features</a>
              <a class="footer-link" href="#/security">Security</a>
              <a class="footer-link" href="#/submit">Submit a report</a>
              <a class="footer-link" href="#/access">Access a case</a>
            </nav>
            <nav class="footer-col" aria-label="Resources">
              <h3 class="footer-title">Resources</h3>
              <a class="footer-link" href="#/faq">FAQ</a>
              <a class="footer-link" href="#/contact">Contact</a>
              <a class="footer-link" href="#/investigator/login">Investigator login</a>
              <a class="footer-link" href="#/">How it works</a>
            </nav>
            <nav class="footer-col" aria-label="Legal">
              <h3 class="footer-title">Legal</h3>
              <a class="footer-link" href="#/security">Privacy</a>
              <a class="footer-link" href="#/faq">Terms</a>
              <a class="footer-link" href="#/security">Security</a>
            </nav>
          </div>
          <div class="footer-bottom">
            <span class="footer-tech">AES-256-GCM · HKDF-SHA-256 · HPKE (X25519 + ML-KEM-768) · Ed25519 + ML-DSA-65</span>
            <span class="footer-copy">© ${t} VeilDrop · No plaintext ever leaves your device</span>
          </div>
        </div>
      </footer>`}function T(){let t=new Date().getFullYear();return i`
      <footer class="site-footer footer-minimal" role="contentinfo">
        <div class="container footer-minimal-inner">
          <nav class="footer-minimal-links" aria-label="Footer">
            <a href="#how-it-works">How it works</a>
            <a href="#/security">Security</a>
            <a href="#/faq">FAQ</a>
            <a href="#/contact">Contact</a>
            <a href="#/investigator/login">Investigator login</a>
          </nav>
          <span class="footer-minimal-copy">© ${t} VeilDrop · No accounts. No trackers. Encrypted on your device.</span>
        </div>
      </footer>`}function L(t){let a=t.querySelector(".nav-links"),e=t.querySelector("[data-mobile-nav]"),s=t.querySelector(".nav-backdrop")||document.querySelector(".nav-backdrop");a&&e&&!s&&(s=document.createElement("div"),s.className="nav-backdrop",s.setAttribute("aria-hidden","true"),(document.body||t).appendChild(s)),t.querySelectorAll("[data-mobile-nav]").forEach(u=>u.addEventListener("click",x=>{x.stopPropagation(),M(a,u,!a.classList.contains("open"))})),t.querySelectorAll(".nav-links a").forEach(u=>u.addEventListener("click",()=>{M(a,e,!1)})),s&&s.addEventListener("click",()=>M(a,e,!1)),t.querySelectorAll("a[href^='#']:not([href^='#/'])").forEach(u=>{u.addEventListener("click",x=>{let A=t.querySelector(u.getAttribute("href"));A&&(x.preventDefault(),A.scrollIntoView({behavior:"smooth",block:"start"}))})}),t.querySelectorAll(".pub-faq-q").forEach(u=>u.addEventListener("click",()=>{let x=u.getAttribute("aria-expanded")==="true",A=document.getElementById(u.getAttribute("aria-controls"));u.setAttribute("aria-expanded",String(!x)),A&&(A.hidden=x)})),j(),O(),z(t),K(t),_(t),Q(t)}let V=!1;function j(){V||(V=!0,document.addEventListener("keydown",t=>{if(t.key!=="Escape")return;let a=document.querySelector(".nav-links.open"),e=document.querySelector("[data-mobile-nav]");a&&e&&(M(a,e,!1),e.focus())}))}function M(t,a,e){if(!t||!a)return;t.classList.toggle("open",e),a.setAttribute("aria-expanded",String(e)),a.setAttribute("aria-label",e?"Close menu":"Open menu");let s=document.querySelector(".nav-backdrop");s&&s.classList.toggle("open",e)}let C=!1;function F(){let t=document.querySelector(".site-nav");if(!t)return;let a=window.scrollY||document.documentElement.scrollTop||0;t.classList.toggle("scrolled",a>8)}function O(){C||(C=!0,window.addEventListener("scroll",F,{passive:!0})),F()}function z(t){let a=t.querySelector(".hero");!a||!window.matchMedia||window.matchMedia("(prefers-reduced-motion: reduce)").matches||window.matchMedia("(pointer: coarse)").matches||a.addEventListener("mousemove",e=>{let s=a.getBoundingClientRect();!s.width||!s.height||(a.style.setProperty("--gx",(e.clientX-s.left)/s.width*100+"%"),a.style.setProperty("--gy",(e.clientY-s.top)/s.height*100+"%"))})}function K(t){let a=t.querySelector("[data-faq-tabs]");if(!a)return;let e=Array.from(a.querySelectorAll('[role="tab"]'));if(!e.length)return;let s=u=>{e.forEach(x=>{let A=x===u;x.setAttribute("aria-selected",A?"true":"false"),x.tabIndex=A?0:-1;let q=document.getElementById(x.getAttribute("aria-controls"));q&&(q.hidden=!A)})};e.forEach(u=>u.addEventListener("click",()=>s(u))),a.addEventListener("keydown",u=>{let x=e.indexOf(document.activeElement);if(x===-1)return;let A=null;u.key==="ArrowRight"?A=e[(x+1)%e.length]:u.key==="ArrowLeft"?A=e[(x-1+e.length)%e.length]:u.key==="Home"?A=e[0]:u.key==="End"&&(A=e[e.length-1]),A&&(u.preventDefault(),A.focus(),s(A))}),s(e.find(u=>u.getAttribute("aria-selected")==="true")||e[0])}function _(t){let a=t.querySelector("#contact-form");if(!a)return;let e=["cf-name","cf-email","cf-subject","cf-message"];a.addEventListener("submit",s=>{s.preventDefault();let u=!0,x=null;if(e.forEach(ke=>{let R=document.getElementById(ke);if(!R)return;let xe=R.closest(".field"),W=R.value.trim().length>0;W&&R.type==="email"&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(R.value.trim())&&(W=!1),xe.classList.toggle("invalid",!W),R.setAttribute("aria-invalid",W?"false":"true"),W||(u=!1,x||(x=R))}),!u){x&&x.focus(),y.toast("Please fix the highlighted fields and try again.","error");return}let A=t.querySelector("#contact-form-note"),q=v();if(!q){A&&(A.textContent="No contact address is set for this deployment, so this form cannot send. Use the encrypted report form instead."),y.toast("No contact address is configured.","error");return}let B=document.getElementById("cf-name").value.trim(),ge=document.getElementById("cf-email").value.trim(),be=document.getElementById("cf-subject").value.trim(),we=`${document.getElementById("cf-message").value.trim()}

\u2014 ${B} <${ge}>`;window.location.href=`mailto:${q}?subject=${encodeURIComponent(be)}&body=${encodeURIComponent(we)}`,a.reset(),A&&(A.textContent=`Your email app should open with the message ready to send to ${q}. Nothing was sent from this page.`),y.toast("Opening your email app\u2026","success")})}function Q(t){let a=t.querySelectorAll("[data-reveal]");if(!("IntersectionObserver"in window)){a.forEach(s=>s.classList.add("in"));return}a.forEach(s=>{let u=parseInt(s.getAttribute("data-delay"),10);u>0&&(s.style.transitionDelay=u+"ms")});let e=new IntersectionObserver(s=>{s.forEach(u=>{u.isIntersecting&&(u.target.classList.add("in"),e.unobserve(u.target))})},{threshold:.12,rootMargin:"0px 0px -40px 0px"});a.forEach(s=>e.observe(s))}function D(t,a,e,s){return i`
      <div class="section-head pub-head" data-reveal>
        <span class="kicker">${t}</span>
        <h2 id="${s}">${a}</h2>
        <p>${e}</p>
      </div>`}function Y(t,a,e,s){return i`
      <div class="pub-hero-actions" data-reveal>
        <a class="btn btn-primary btn-lg" href="${t}">${a}</a>
        <a class="btn btn-secondary btn-lg" href="${e}">${s}</a>
      </div>`}function n(t,a,e,s){return i`
      <section class="page-hero pub-hero" aria-labelledby="pub-hero-title">
        <div class="container">
          <span class="kicker" data-reveal>${t}</span>
          <h1 id="pub-hero-title" data-reveal>${a}</h1>
          <p data-reveal>${e}</p>
          ${s||""}
        </div>
      </section>`}function l(t,a=3){return i`
      <div class="grid g${a}">
        ${t.map((e,s)=>i`
          <article class="card card-pad feature-card" data-reveal data-delay="${s%a*70}">
            <span class="feature-icon">${c(e.icon)}</span>
            <h3>${e.title}</h3>
            <p>${e.text}</p>
          </article>`)}
      </div>`}function o(t,a,e){return i`
      <div class="pub-note" data-reveal>
        <span class="pub-note-icon">${c(t)}</span>
        <div class="pub-note-body">
          <h3>${a}</h3>
          <p>${e}</p>
        </div>
      </div>`}function d(){return i`
      <aside class="card card-pad audit-card" data-reveal aria-labelledby="pub-audit-title">
        <h3 id="pub-audit-title">Audit status today</h3>
        <span class="badge badge-warning"><span class="dot"></span> Not independently audited yet</span>
        <dl class="audit-list">
          <div><dt>Open source</dt><dd>Code and test vectors live in the repository.</dd></div>
          <div><dt>Automated checks</dt><dd>Unit, end-to-end, and accessibility tests run in CI.</dd></div>
          <div><dt>Independent audit</dt><dd>Not completed yet.</dd></div>
        </dl>
      </aside>`}function g(){return i`
      <section class="pub-cta-wrap">
        <div class="container">
          <div class="cta card card-pad" data-reveal>
            <h2>Ready when you are.</h2>
            <p>Everything happens in your browser. No sign-up. No account required.</p>
            <div class="cta-actions">
              <a class="btn btn-primary btn-lg" href="#/submit">Submit a confidential report</a>
              <a class="btn btn-secondary btn-lg" href="#/access">Access existing case</a>
            </div>
          </div>
        </div>
      </section>`}function E(t,a,e,s){return i`
      <div class="section-head landing-head" data-reveal>
        <span class="kicker">${t}</span>
        <h2 id="${s}">${a}</h2>
        <p>${e}</p>
      </div>`}function w(){return i`
      <section class="hero landing-hero" aria-labelledby="landing-hero-title">
        <div class="container hero-inner landing-hero-inner">
          <div class="hero-copy">
            <span class="badge badge-accent" data-reveal><span class="dot"></span> No account required · Encrypted in your browser</span>
            <h1 id="landing-hero-title" data-reveal><span class="hero-line">Confidential reporting,</span> <span class="hero-line">encrypted on your device.</span></h1>
            <p class="hero-sub" data-reveal>Submit a report and supporting evidence without creating an account. Your report, messages and files are encrypted in your browser before upload. The server stores that encrypted content, along with basic metadata such as file sizes, types and timestamps.</p>
            <div class="hero-actions" data-reveal>
              <a class="btn btn-primary btn-lg" href="#/submit">Submit a confidential report</a>
              <a class="btn btn-secondary btn-lg" href="#/access">Open an existing case</a>
            </div>
            <p class="hero-reassure" data-reveal>${c("lock")}<span>No name, email or phone number required. Keep your case ID and case code safe: they are the only way back to your case.</span></p>
          </div>
          <div class="hero-art" data-reveal data-delay="120" aria-hidden="true">
            <div class="envelope-card sample-envelope">
              <div class="envelope-head">
                <span class="envelope-brand">${c("lock")} Sealed envelope</span>
                <span class="envelope-seal">${c("check")} Client-side</span>
              </div>
              <div class="envelope-body">
                <div class="envelope-code sample-code">
                  <div class="sample-code-head">
                    <span class="label">Case ID</span>
                    <span class="sample-tag">Example</span>
                  </div>
                  <span class="value">VEIL-SAMPLE-0000</span>
                  <span class="sample-code-note">Illustrative example, not a real case</span>
                </div>
                <div class="envelope-row">
                  <span class="envelope-row-icon">${c("file")}</span>
                  <span class="envelope-row-text"><strong>Report details</strong><span>Encrypted on this device</span></span>
                  <span class="badge badge-success"><span class="dot"></span> Sealed</span>
                </div>
                <div class="envelope-row">
                  <span class="envelope-row-icon">${c("folder")}</span>
                  <span class="envelope-row-text"><strong>Evidence · 2 files</strong><span>Encrypted on this device</span></span>
                  <span class="badge badge-success"><span class="dot"></span> Sealed</span>
                </div>
                <div class="envelope-row">
                  <span class="envelope-row-icon">${c("flame")}</span>
                  <span class="envelope-row-text"><strong>One reply</strong><span>Burn-on-read · opens once</span></span>
                  <span class="badge badge-warning"><span class="dot"></span> Waiting</span>
                </div>
              </div>
              <div class="envelope-foot">${c("shield")} Your case ID and case code are the only way to reopen your case.</div>
            </div>
          </div>
        </div>
      </section>`}function H(){return i`
      <section class="trust-strip landing-trust" aria-label="Core guarantees">
        <div class="container trust-inner">
          <div class="trust-item" data-reveal>
            <span class="trust-icon">${c("lock")}</span>
            <span class="trust-text"><strong>Encrypted before upload</strong><span>Reports, messages and files are encrypted in your browser. The server receives encrypted content, along with basic metadata such as file sizes and timestamps.</span></span>
          </div>
          <div class="trust-item" data-reveal data-delay="60">
            <span class="trust-icon">${c("userX")}</span>
            <span class="trust-text"><strong>No reporter account</strong><span>No name, email address or password is requested.</span></span>
          </div>
          <div class="trust-item" data-reveal data-delay="120">
            <span class="trust-icon">${c("clock")}</span>
            <span class="trust-text"><strong>Defined retention</strong><span>You choose how long a case stays available. After that, it can no longer be opened.</span></span>
          </div>
        </div>
      </section>`}function N(){let t=[{n:"01",icon:"edit",title:"Write your report",text:"Add what happened and attach any files. Nothing is uploaded yet."},{n:"02",icon:"lock",title:"Seal it on your device",text:"Your report and files are encrypted in your browser before upload. The server stores encrypted content and basic metadata such as file sizes and timestamps."},{n:"03",icon:"key",title:"Save your case code",text:"You receive a case ID and a 7-part case code. Keep both safe: they are the only way back to your case."},{n:"04",icon:"clock",title:"Return when you choose",text:"Read replies and send messages until the retention period you chose ends."}];return i`
      <section class="section landing-how" id="how-it-works" aria-labelledby="landing-how-title">
        <div class="container">
          ${E("How it works","Four steps, all in your browser.","No install. No account. Your report, messages and files are encrypted in your browser before upload.","landing-how-title")}
          <ol class="flow-grid">
            ${t.map((a,e)=>i`
              <li class="flow-step" data-reveal data-delay="${e*70}">
                <div class="flow-top">
                  <span class="flow-num">${a.n}</span>
                  <span class="flow-icon">${c(a.icon)}</span>
                </div>
                <h3>${a.title}</h3>
                <p>${a.text}</p>
              </li>`)}
          </ol>
        </div>
      </section>`}function G(){let t=[{icon:"edit",title:"For reporters",text:"Submit a report without an account. Keep your case ID and case code, then return to read replies and send messages.",href:"#/submit",action:"Submit a report"},{icon:"key",title:"For investigators",text:"Sign in with an account created by an admin. Register your keys once in Settings, then open only cases assigned to you.",href:"#/investigator/login",action:"Investigator login"},{icon:"shield",title:"For organization admins",text:"The security admin sees incoming cases, assigns each case to an investigator and manages staff access.",href:"#/investigator/login",action:"Admin login"}];return i`
      <section class="section section-tinted landing-audience" id="who-is-it-for" aria-labelledby="landing-audience-title">
        <div class="container">
          ${E("Who it is for","Three roles, one clear flow.","Reporters need no account. Investigators see only cases assigned to them.","landing-audience-title")}
          <div class="audience-grid">
            ${t.map((a,e)=>i`
              <article class="card card-pad audience-card" data-reveal data-delay="${e*70}">
                <div class="limits-head">
                  <span class="limits-icon audience-icon">${c(a.icon)}</span>
                  <h3>${a.title}</h3>
                </div>
                <p>${a.text}</p>
                <a class="text-link" href="${a.href}">${a.action} ${c("arrow")}</a>
              </article>`)}
          </div>
        </div>
      </section>`}function P(){return i`
      <section class="section section-tinted landing-limits" id="privacy-limits" aria-labelledby="landing-limits-title">
        <div class="container">
          ${E("Plain limits","What VeilDrop can and cannot protect","Encryption has clear limits. Here they are.","landing-limits-title")}
          <div class="limits-grid">
            <article class="card card-pad limits-card limits-card-see" data-reveal>
              <div class="limits-head">
                <span class="limits-icon limits-see">${c("eye")}</span>
                <h3>VeilDrop can see</h3>
              </div>
              <ul class="limits-list">
                <li>Encrypted content for your report, messages and files.</li>
                <li>File sizes and types, timestamps, the retention date, the case ID and the category you choose.</li>
                <li>Your IP address and request timing. ${h()} can see them. VeilDrop request logs record the route, status and duration, not your IP.</li>
              </ul>
            </article>
            <article class="card card-pad limits-card limits-card-cannot" data-reveal data-delay="70">
              <div class="limits-head">
                <span class="limits-icon limits-cannot">${c("eyeOff")}</span>
                <h3>VeilDrop cannot see</h3>
              </div>
              <ul class="limits-list">
                <li>The content of your report, messages and files.</li>
                <li>Your name or email address. VeilDrop does not ask for either, and there is no reporter account.</li>
                <li>Your case code. It stays in your browser and is never sent to the server.</li>
              </ul>
            </article>
            <article class="card card-pad limits-card limits-card-protect" data-reveal data-delay="140">
              <div class="limits-head">
                <span class="limits-icon limits-protect">${c("alert")}</span>
                <h3>VeilDrop cannot protect</h3>
              </div>
              <ul class="limits-list">
                <li>Network-level identity. Use Tor Browser if you need to hide your connection. A VPN only moves trust to its provider.</li>
                <li>A compromised device, browser extension or malware that can read your screen or keystrokes.</li>
                <li>Someone watching your screen, or a recipient who shares what you sent them.</li>
                <li>Encryption protects the content of your report. It does not hide your network connection, and details written in your report or embedded in files may identify you.</li>
              </ul>
            </article>
          </div>
        </div>
      </section>`}function $(){return i`
      <section class="section landing-retention" id="retention" aria-labelledby="landing-retention-title">
        <div class="container retention-split">
          <div class="retention-copy" data-reveal>
            <span class="kicker">Time limits</span>
            <h2 id="landing-retention-title">Retention and burn-on-read</h2>
            <p>You choose how long your case stays available: 24 hours, 7 days, 30 days or 90 days, within the maximum this service allows. When the period ends, the case is marked expired and can no longer be opened. Encrypted data is not deleted automatically; it stays in storage.</p>
            <p>You can also mark the first message, or any reply, as burn-on-read. The other side can open it once. After the first open, the server marks it consumed and clears its encrypted content, so it cannot be opened again.</p>
            <a class="text-link" href="#/faq">Read the retention FAQ ${c("arrow")}</a>
          </div>
          <div class="card card-pad retention-visual" data-reveal data-delay="80" role="group" aria-label="Example retention choices and burn-on-read steps">
            <div class="retention-visual-head">
              <span class="retention-visual-title">Retention choices</span>
              <span class="badge badge-outline">Example</span>
            </div>
            <div class="retention-chips" role="radiogroup" aria-label="Example retention period" data-retention-group>
              <button type="button" class="retention-chip" role="radio" aria-checked="false" tabindex="-1" data-retention="24 hours">24 hours</button>
              <button type="button" class="retention-chip" role="radio" aria-checked="false" tabindex="-1" data-retention="7 days">7 days</button>
              <button type="button" class="retention-chip active" role="radio" aria-checked="true" tabindex="0" data-retention="30 days">30 days</button>
              <button type="button" class="retention-chip" role="radio" aria-checked="false" tabindex="-1" data-retention="90 days">90 days</button>
            </div>
            <div class="burn-flow">
              <div class="burn-step">
                <span class="burn-node" aria-hidden="true"></span>
                <strong>Sealed</strong>
                <span>Stored as ciphertext</span>
              </div>
              <div class="burn-step">
                <span class="burn-node active" aria-hidden="true"></span>
                <strong>Opened once</strong>
                <span>Consumed on first read</span>
              </div>
              <div class="burn-step">
                <span class="burn-node expired" aria-hidden="true"></span>
                <strong>Expired</strong>
                <span data-retention-gone>No longer served after 30 days</span>
              </div>
            </div>
            <p class="retention-visual-foot">${c("flame")} Burn-on-read message · replies can be burn-on-read too</p>
          </div>
        </div>
      </section>`}function I(t){let a=t.querySelector("[data-retention-group]");if(!a)return;let e=Array.from(a.querySelectorAll('[role="radio"]'));if(!e.length)return;let s=t.querySelector("[data-retention-gone]"),u=x=>{e.forEach(A=>{let q=A===x;A.setAttribute("aria-checked",q?"true":"false"),A.tabIndex=q?0:-1,A.classList.toggle("active",q)}),s&&(s.textContent="No longer served after "+x.dataset.retention)};e.forEach((x,A)=>{x.addEventListener("click",()=>u(x)),x.addEventListener("keydown",q=>{let B=null;q.key==="ArrowRight"||q.key==="ArrowDown"?B=e[(A+1)%e.length]:q.key==="ArrowLeft"||q.key==="ArrowUp"?B=e[(A-1+e.length)%e.length]:q.key==="Home"?B=e[0]:q.key==="End"&&(B=e[e.length-1]),B&&(q.preventDefault(),u(B),B.focus())})})}function he(){return i`
      <section class="section section-tinted landing-trust-verify" id="verifiable-trust" aria-labelledby="landing-trust-title">
        <div class="container">
          <div class="trust-verify-grid">
            <div class="trust-verify-copy" data-reveal>
              <span class="kicker">What you can check</span>
              <h2 id="landing-trust-title">Trust from evidence, not quotes.</h2>
              <p>This page shows no testimonials. They cannot be verified. These sources can.</p>
              <ul class="verify-list">
                <li><strong>Threat model.</strong> Encryption protects your content. If the server's database or disks are exposed, an attacker gets encrypted content, file sizes, types and timestamps, not your words or files. VeilDrop never receives your case code.</li>
                <li><strong>Network limits.</strong> Encryption protects content, not who connected. Use Tor Browser if network-level identity matters to you. A VPN only moves trust to its provider.</li>
                <li><strong>Audit status.</strong> No independent third-party security audit has been completed yet. The claims rest on the open source code, published test vectors and automated tests in the repository. That is useful evidence, but it is not a substitute for an independent audit.</li>
              </ul>
              <a class="btn btn-secondary" href="#/security">${c("shield")} Read the Security page</a>
            </div>
            <aside class="card card-pad audit-card" data-reveal data-delay="80" aria-labelledby="landing-audit-title">
              <h3 id="landing-audit-title">Audit status today</h3>
              <span class="badge badge-warning"><span class="dot"></span> Not independently audited yet</span>
              <dl class="audit-list">
                <div><dt>Open source</dt><dd>Code and test vectors live in the repository.</dd></div>
                <div><dt>Automated checks</dt><dd>Unit, end-to-end and accessibility tests run in CI.</dd></div>
                <div><dt>Independent audit</dt><dd>Not done. No part of VeilDrop has been independently audited yet.</dd></div>
              </dl>
            </aside>
          </div>
        </div>
      </section>`}function fe(){let t=[{icon:"lock",term:"AES-256-GCM",text:"encrypts reports, messages and files"},{icon:"key",term:"Argon2id + HKDF-SHA-256",text:"stretches your case code, then derives keys"},{icon:"shield",term:"Hybrid envelope",text:"X25519 + ML-KEM-768 wraps the case key"},{icon:"check",term:"Hybrid receipts",text:"Ed25519 + ML-DSA-65 signatures"},{icon:"fingerprint",term:"SHA-256",text:"content addressing and integrity checks"},{icon:"flame",term:"Burn-on-read",text:"single-use messages consumed once"}];return i`
      <section class="facts-band" id="facts" aria-labelledby="landing-facts-title">
        <div class="container">
          <div class="facts-band-head" data-reveal>
            <h2 id="landing-facts-title">Built on standard primitives</h2>
            <a class="text-link" href="#/security">Full crypto details ${c("arrow")}</a>
          </div>
          <ul class="facts-row">
            ${t.map(a=>i`
              <li class="facts-item" data-reveal>
                <span class="facts-icon">${c(a.icon)}</span>
                <span class="facts-text"><strong>${a.term}</strong><span>${a.text}</span></span>
              </li>`)}
          </ul>
        </div>
      </section>`}function ve(){let t=[{q:"Do I need an account to submit a report?",a:"No. VeilDrop does not create reporter accounts or ask for your name, email address or phone number. You receive a case ID and a 7-part case code when you submit the report."},{q:"What is a case code?",a:"A 7-part case code is created in your browser. Together with your case ID, it is the only way to reopen your case. VeilDrop does not store it and cannot reset it. Save both before you close the page."},{q:"Who can read my report?",a:"Your report, messages and files are encrypted on your device before upload. Only you, with your case ID and case code, or an investigator assigned to the case, can decrypt them. The server stores encrypted content and basic metadata such as file sizes and timestamps."},{q:"How long is my case kept?",a:"You choose 24 hours, 7 days, 30 days or 90 days, within the maximum this service allows. When the period ends, the case is marked expired and can no longer be opened. Encrypted data stays in storage; it is not deleted automatically."},{q:"How does burn-on-read work?",a:"You can mark the first message or a reply as burn-on-read. The other side can open it once. After the first open, the server marks it consumed and clears its encrypted content, so it cannot be read again. The message record stays in the database. It cannot be recalled or restored."},{q:"What can VeilDrop see?",a:"The server stores encrypted content, file sizes and types, timestamps, the retention date, the case ID and the category you choose. Connection metadata is visible to the hosting provider. See Plain limits above for the full list. Use Tor Browser if network-level identity matters to you; a VPN only moves trust to its provider."},{q:"Is VeilDrop independently audited?",a:"No independent third-party security audit has been completed yet. The security claims rest on the open source code, published test vectors and automated tests in the repository. That is useful evidence, but it is not the same as an independent audit."}];return i`
      <section class="section landing-faq" id="landing-faq" aria-labelledby="landing-faq-title">
        <div class="container">
          ${E("Questions","Common questions","Short answers. The full FAQ has more detail.","landing-faq-title")}
          <div class="landing-faq-list" data-landing-faq>
            ${t.map((a,e)=>i`
              <div class="landing-faq-item">
                <h3 class="landing-faq-h">
                  <button type="button" class="landing-faq-q" id="landing-faq-q-${e}" aria-expanded="false" aria-controls="landing-faq-a-${e}">
                    <span class="landing-faq-text">${a.q}</span>
                    <span class="landing-faq-icon" aria-hidden="true">${c("plus")}</span>
                  </button>
                </h3>
                <div class="landing-faq-a" id="landing-faq-a-${e}" role="region" aria-labelledby="landing-faq-q-${e}" hidden>
                  <p>${a.a}</p>
                </div>
              </div>`)}
          </div>
          <p class="landing-faq-more"><a class="text-link" href="#/faq">Read the full FAQ ${c("arrow")}</a></p>
        </div>
      </section>`}function ye(){return i`
      <section class="landing-cta-wrap">
        <div class="container">
          <div class="cta card card-pad landing-cta" data-reveal>
            <h2>Ready when you are.</h2>
            <p>Everything happens in your browser. There is no account to create.</p>
            <div class="cta-actions">
              <a class="btn btn-primary btn-lg" href="#/submit">Submit a confidential report</a>
              <a class="btn btn-secondary btn-lg" href="#/access">Open an existing case</a>
            </div>
          </div>
        </div>
      </section>`}function me(t){let a=t.querySelector("[data-landing-faq]");a&&a.querySelectorAll(".landing-faq-q").forEach(e=>{e.addEventListener("click",()=>{let s=e.getAttribute("aria-expanded")==="true",u=document.getElementById(e.getAttribute("aria-controls"));e.setAttribute("aria-expanded",String(!s)),u&&(u.hidden=s)})})}function J(t){t.innerHTML=m(b(i`
      <div class="landing-page">
        <div class="landing-first-screen">
          ${w()}
          ${H()}
        </div>
        ${N()}
        ${G()}
        ${P()}
        ${$()}
        ${he()}
        ${fe()}
        ${ve()}
        ${ye()}
      </div>
    `,{active:"#/",landing:!0,minimalFooter:!0})),L(t),me(t),I(t)}function ee(t){let a=[{n:"01",icon:"edit",title:"Your browser encrypts",text:"Web Crypto derives keys and seals content with standard primitives before anything is uploaded."},{n:"02",icon:"lock",title:"The vault stores sealed bytes",text:"Encrypted reports, files, and envelopes are content-addressed and kept for the period you chose."},{n:"03",icon:"key",title:"Recipients unwrap locally",text:"Reporters and investigators decrypt only on their own devices, with keys that never reached the server."},{n:"04",icon:"check",title:"Everything is auditable",text:"Signed receipts and tamper-evident events let anyone check the trail end to end."}],e=[{icon:"lock",title:"Privacy by design",text:"If a feature can be built without collecting data, it is. Plaintext never touches the server."},{icon:"check",title:"Verifiable security",text:"Standard primitives, signed receipts, and an audit log you can check \u2014 not promises."},{icon:"users",title:"Accessible reporting",text:"No accounts, no onboarding, and no friction when someone needs to speak up."},{icon:"clock",title:"Limits you can read",text:"Retention you choose, burn-on-read replies, and a plain list of what VeilDrop cannot protect."}];t.innerHTML=m(b(i`
      <div class="public-page about-page">
        ${n("About VeilDrop","Confidential reporting, without the trust tax.","VeilDrop lets people speak up without handing over their identity, and lets reviewers prove that the materials they hold match what was submitted.",Y("#/submit","Submit a confidential report","#/security","Read the security page"))}
        <section class="section section-tinted" aria-labelledby="about-why-title">
          <div class="container">
            ${D("Mission","Why VeilDrop exists","Most reporting channels ask you to trust the middleman. VeilDrop is built so you do not have to.","about-why-title")}
            <div class="about-split">
              <div class="about-copy" data-reveal>
                <p>Reporting channels often fail because they collect too much: identities, accounts, and unencrypted messages. That creates one point of failure that can leak, be subpoenaed, or be misused.</p>
                <p>VeilDrop turns that around. Encryption happens in your browser before anything is sent. The service stores only ciphertext and never records your identity. A case lasts only as long as you choose.</p>
                <p>The result is a channel where a reporter's safety does not depend on the operator's goodwill, and where reviewers can check that the materials they hold are exactly what was submitted.</p>
              </div>
              <aside class="card card-pad about-aside" data-reveal aria-labelledby="about-core-title">
                <h3 id="about-core-title">The core idea</h3>
                <ul class="limits-list">
                  <li>Encrypt on the device before anything is uploaded.</li>
                  <li>Keep reporter accounts and identity data out of the system.</li>
                  <li>Let reviewers check sealed bytes and signed receipts.</li>
                </ul>
              </aside>
            </div>
          </div>
        </section>
        <section class="section" aria-labelledby="about-facts-title">
          <div class="container">
            ${D("By the numbers","Structural facts","Numbers that come from the design, not from marketing.","about-facts-title")}
            <div class="pub-facts">
              <div class="card card-pad metric" data-reveal><span class="metric-value">100%</span><span class="metric-label">of content encrypted in your browser before upload</span></div>
              <div class="card card-pad metric" data-reveal data-delay="60"><span class="metric-value">0</span><span class="metric-label">reporter accounts or stored identities</span></div>
              <div class="card card-pad metric" data-reveal data-delay="120"><span class="metric-value">1</span><span class="metric-label">case code you must keep safe</span></div>
              <div class="card card-pad metric" data-reveal data-delay="180"><span class="metric-value">6</span><span class="metric-label">standard crypto primitives in the stack</span></div>
            </div>
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="about-build-title">
          <div class="container">
            ${D("How it is built","Browser-first, server-minimal","The heavy work happens where only you can see it.","about-build-title")}
            <ol class="flow-grid">
              ${a.map((s,u)=>i`
                <li class="flow-step" data-reveal data-delay="${u*70}">
                  <div class="flow-top">
                    <span class="flow-num">${s.n}</span>
                    <span class="flow-icon">${c(s.icon)}</span>
                  </div>
                  <h3>${s.title}</h3>
                  <p>${s.text}</p>
                </li>`)}
            </ol>
          </div>
        </section>
        <section class="section" aria-labelledby="about-principles-title">
          <div class="container">
            ${D("Principles","What VeilDrop optimises for","Four principles guide every design decision.","about-principles-title")}
            ${l(e,4)}
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="about-creator-title">
          <div class="container">
            ${D("Creator","The person behind VeilDrop","This project was created and is maintained by Akash.","about-creator-title")}
            <div class="about-creator-wrap">
              <div class="card card-pad about-creator" data-reveal>
                <span class="about-creator-icon">${c("users")}</span>
                <div>
                  <h3>Akash</h3>
                  <p>VeilDrop is designed and maintained by Akash. The threat model, source code, and tests are public, so anyone can check the claims.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
        ${g()}
      </div>
    `,{active:"#/about"})),L(t)}function te(t){let a=[{icon:"lock",title:"AES-256-GCM",text:"Authenticated encryption for all content objects."},{icon:"key",title:"HKDF-SHA-256",text:"Derives the data key from your case code."},{icon:"shield",title:"HPKE \xB7 X25519 + ML-KEM-768",text:"Hybrid post-quantum HPKE wraps the data key for the case envelope."},{icon:"check",title:"Ed25519 + ML-DSA-65",text:"Dual signatures sign receipts and audit events for verification."},{icon:"fingerprint",title:"SHA-256",text:"Content addressing and integrity checks."},{icon:"flame",title:"Burn-on-read",text:"One-shot messages that expire after a single open."}],e=[{icon:"shield",title:"Server compromise",text:"An attacker who obtains the vault's database and disks gets ciphertext, sizes, and timestamps \u2014 nothing readable."},{icon:"users",title:"Insider access",text:"Operators never hold decryption keys. Recovery secrets exist only on the reporter's device."},{icon:"flame",title:"Retention after the fact",text:"Burn-on-read messages are removed from listings and their encrypted payload is cleared in one atomic operation. Expired cases stop being served; their encrypted data remains in storage."}],s=[{icon:"activity",title:"Tamper-evident audit log",text:"Every security event is hashed and signed. Any change to the log is detectable."},{icon:"check",title:"Signed receipts",text:"Submissions return a hybrid-signed receipt (Ed25519 + ML-DSA-65) binding you to the exact ciphertext stored."},{icon:"file",title:"Content-addressed evidence",text:"Files are stored by SHA-256 hash, so tampering or corruption is detectable."},{icon:"lock",title:"Row-level access control",text:"Case records are scoped to assigned investigators. Unassigned access is denied at the database layer."},{icon:"clock",title:"Auto-expiry sweep",text:"A scheduled job marks expired cases and revokes their envelopes so expired cases cannot be opened."},{icon:"flame",title:"Atomic burn",text:"Burn-on-read consumes under a row lock \u2014 concurrent attempts result in exactly one success."}];t.innerHTML=m(b(i`
      <div class="public-page security-page">
        ${n("Security","Zero-knowledge by construction.","What VeilDrop protects, how it protects it, and where the protection stops.",Y("#/submit","Submit a confidential report","#threat-model","Read the threat model"))}
        <section class="section section-tinted" id="threat-model" aria-labelledby="sec-threat-title">
          <div class="container">
            ${D("Threat model","What VeilDrop defends against","The system is designed so that a compromise of the service does not reveal your content.","sec-threat-title")}
            ${l(e,3)}
            ${o("info","What encryption does not do",i`Client-side encryption protects <strong>content</strong>. Network metadata — your IP address, the timing and volume of traffic — stays visible to the hosting provider. Use a VPN or Tor for more anonymity. VeilDrop cannot hide the fact that someone connected.`)}
          </div>
        </section>
        <section class="section" aria-labelledby="sec-stack-title">
          <div class="container">
            ${D("Cryptographic stack","Standard primitives, open code","No custom algorithms. Each building block is a well-studied standard, and the code and test vectors live in the repository.","sec-stack-title")}
            ${l(a,3)}
            ${o("key","Key custody","Your case code derives the key that wraps your case data key. The vault stores only the wrapped key. Without your code, the case cannot be recovered \u2014 including by VeilDrop staff. There is no backdoor and no reset.")}
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="sec-harden-title">
          <div class="container">
            ${D("Operational hardening","Layers around the sealed core","Defense in depth so the ciphertext stays safe and the trail stays honest.","sec-harden-title")}
            ${l(s,3)}
          </div>
        </section>
        <section class="section" aria-labelledby="sec-check-title">
          <div class="container">
            ${D("What you can check","Trust from evidence, not quotes","Anyone can check these sources. Read them before you trust a claim on this site.","sec-check-title")}
            <div class="trust-verify-grid">
              <div class="trust-verify-copy" data-reveal>
                <ul class="verify-list">
                  <li><strong>Threat model.</strong> Encryption protects your content. If the vault's database or disks are exposed, an attacker gets ciphertext, file sizes, and timestamps — not your words or files. Operators never hold your case code.</li>
                  <li><strong>Network limits.</strong> Encryption protects content, not who connected. Use Tor Browser if network-level identity matters to you. A VPN only moves trust to its provider.</li>
                  <li><strong>Test vectors.</strong> The repository publishes cross-language test vectors for the cryptographic protocol, so the implementation can be checked independently.</li>
                  <li><strong>Automated checks.</strong> Unit, end-to-end, and accessibility tests run in CI. Passing tests are useful evidence, but they are not a substitute for an independent audit.</li>
                </ul>
                <a class="btn btn-secondary" href="#/faq">${c("info")} Read the FAQ</a>
              </div>
              ${d()}
            </div>
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="sec-limits-title">
          <div class="container">
            ${D("Plain limits","What VeilDrop can and cannot see","Encryption has clear edges. Here is the honest version.","sec-limits-title")}
            <div class="limits-grid">
              <article class="card card-pad limits-card" data-reveal>
                <div class="limits-head">
                  <span class="limits-icon limits-see">${c("eye")}</span>
                  <h3>What the vault stores</h3>
                </div>
                <ul class="limits-list">
                  <li>Encrypted reports, messages, and evidence.</li>
                  <li>File sizes and types, timestamps, retention dates, and the case ID.</li>
                  <li>A wrapped key that only your case code can unwrap.</li>
                  <li>Signed receipts and audit records.</li>
                </ul>
              </article>
              <article class="card card-pad limits-card" data-reveal data-delay="70">
                <div class="limits-head">
                  <span class="limits-icon limits-cannot">${c("eyeOff")}</span>
                  <h3>What VeilDrop never sees</h3>
                </div>
                <ul class="limits-list">
                  <li>The text of your report, messages, or evidence files.</li>
                  <li>Your name or contact details. There is no reporter account.</li>
                  <li>Your case code. It stays in your browser and is never uploaded.</li>
                  <li>File contents before your browser encrypts them.</li>
                </ul>
              </article>
              <article class="card card-pad limits-card" data-reveal data-delay="140">
                <div class="limits-head">
                  <span class="limits-icon limits-protect">${c("alert")}</span>
                  <h3>Honest limits</h3>
                </div>
                <ul class="limits-list">
                  <li>Network metadata such as your IP address and request timing is visible to the hosting provider.</li>
                  <li>Encryption protects content, not traffic patterns. Use a VPN or Tor when network identity matters.</li>
                  <li>A compromised device, browser extension, or malware can read what you type or see on screen.</li>
                  <li>Someone watching your screen, or a recipient who shares what you sent, is outside the threat model.</li>
                </ul>
              </article>
            </div>
          </div>
        </section>
        ${g()}
      </div>
    `,{active:"#/security"})),L(t)}function ae(t){let a=[{icon:"lock",title:"End-to-end encryption",text:"Reports, replies, and evidence are sealed with AES-256-GCM keys derived on your device. The server stores ciphertext."},{icon:"fingerprint",title:"No-account anonymity",text:"There is no profile, email, or password to compromise. A case ID and case code are the whole credential."},{icon:"flame",title:"Burn-on-read replies",text:"Mark messages to become unreadable after one open. Useful for sensitive one-time disclosures."},{icon:"file",title:"Sealed evidence vault",text:"Upload multiple files that are encrypted in your browser and decrypted only on download, on your device."},{icon:"check",title:"Verifiable receipts",text:"Each submission returns a signed receipt. Check it anytime to prove the vault holds exactly what you sent."},{icon:"clock",title:"Retention control",text:"Pick how long your case lives. When it expires, sealed materials stop being served."},{icon:"users",title:"Structured case conversations",text:"Return with your case ID to answer investigator questions without revealing who you are."},{icon:"activity",title:"Tamper-evident audit",text:"Investigator actions are logged and signed, giving administrators a trail they can check."},{icon:"shield",title:"Zero-knowledge storage",text:"The vault stores ciphertext, sizes, timestamps, and wrapped keys \u2014 nothing that can read your content."}];t.innerHTML=m(b(i`
      <div class="public-page features-page">
        ${n("Features","Encrypted before it leaves your device.","Reports, evidence, and replies stay sealed in the browser. These are the features that make that work.",Y("#/submit","Submit a report","#/security","Read the security page"))}
        <section class="section section-tinted" aria-labelledby="feat-all-title">
          <div class="container">
            ${D("The full toolkit","Nine capabilities, one guarantee","All encryption happens in your browser with the Web Crypto API.","feat-all-title")}
            ${l(a,3)}
          </div>
        </section>
        <section class="section" aria-labelledby="feat-compare-title">
          <div class="container">
            ${D("Compare honestly","What VeilDrop is \u2014 and is not","Clarity beats marketing.","feat-compare-title")}
            <div class="compare-grid">
              <article class="card card-pad" data-reveal>
                <h3>${c("check")} It is</h3>
                <ul class="limits-list">
                  <li>Client-side encrypted reporting and file exchange</li>
                  <li>Anonymous, credential-free reporter access</li>
                  <li>A verifiable, tamper-evident audit trail</li>
                  <li>Retention and burn-on-read controls</li>
                </ul>
              </article>
              <article class="card card-pad" data-reveal data-delay="80">
                <h3>${c("alert")} It is not</h3>
                <ul class="limits-list">
                  <li>An anonymity network — network metadata still exists</li>
                  <li>A data-recovery service — lose your code, lose the case</li>
                  <li>A legal-immunity shield — no tool replaces legal advice</li>
                  <li>Your only measure — pair it with a VPN or Tor and good practice</li>
                </ul>
              </article>
            </div>
          </div>
        </section>
        ${g()}
      </div>
    `,{active:"#/features"})),L(t)}let ne=[{id:"privacy",label:"Privacy & anonymity"},{id:"access",label:"Access & credentials"},{id:"security",label:"Encryption & verification"},{id:"retention",label:"Retention & messages"}];function ie(t){let a=[{cat:"privacy",q:"Is my identity known to VeilDrop?",a:"No. VeilDrop creates no account and stores no name, email, or phone number. Your case ID and case code are generated on your device. VeilDrop cannot tie a report back to you. As with any website, your network metadata (IP address, timing) is visible to the hosting provider, so use a VPN or Tor for stronger anonymity."},{cat:"privacy",q:"Can anyone at VeilDrop read my report?",a:"No. Reports are encrypted in your browser before upload. The vault stores only ciphertext and a wrapped key. Your case code \u2014 which unwraps that key \u2014 exists only on your device. Staff, database administrators, and a fully compromised server still cannot read the content."},{cat:"access",q:"How do I get back into my case?",a:"You return with two things: the case ID and your case code. Enter both on the Access page and your browser re-derives the key to decrypt the case. Save them somewhere safe \u2014 VeilDrop cannot reset or recover either one."},{cat:"access",q:"What if I lose my case code?",a:"The case becomes unrecoverable. There is intentionally no backdoor: the vault cannot unwrap your case key without it. If you lose it, you can submit a new case."},{cat:"security",q:"Can I verify my receipt?",a:"Yes. Every submission returns a receipt with a hybrid Ed25519 + ML-DSA-65 signature. The receipt binds the case ID, the ciphertext hash, and a timestamp. Your browser recomputes the signed message and checks both signatures against the receipt keys pinned into the app, so you can confirm the vault holds exactly what you submitted. If a signature does not verify, the receipt is shown as failed rather than verified."},{cat:"security",q:"Who decrypts my evidence files?",a:"Only the holder of the case data key \u2014 you, and an investigator assigned to the case. Downloads fetch the sealed bytes and decrypt locally in the browser. The server never decrypts anything."},{cat:"security",q:"Is VeilDrop open source?",a:"Yes. The source code, test vectors, and automated tests are public in the repository under the MIT license. Anyone can read the protocol and check the claims. Code review is not the same as an independent security audit."},{cat:"retention",q:"What is burn-on-read?",a:"A message marked burn-on-read is delivered at most once. When it is opened, the server atomically marks it consumed and clears its encrypted payload, and removes it from listings. The message record stays in the database. A second attempt returns an error."},{cat:"retention",q:"What happens when my case expires?",a:"You choose the retention period when you submit. When it passes, a sweep marks the case expired, revokes its envelope, and the sealed materials stop being served. The encrypted rows and files still remain in storage; they are not deleted automatically."}];t.innerHTML=m(b(i`
      <div class="public-page faq-page">
        ${n("FAQ","Questions, answered honestly.","If your question is not here, use the contact page \u2014 or better, start a report and ask inside your case.")}
        <section class="section section-tinted" aria-labelledby="faq-topics-title">
          <div class="container narrow">
            ${D("Questions","Browse by topic","Pick a category, then open a question.","faq-topics-title")}
            <div class="faq-tabs" role="tablist" aria-label="FAQ categories" data-faq-tabs>
              ${ne.map((e,s)=>i`
                <button type="button" class="faq-tab" id="faq-tab-${e.id}" role="tab" aria-selected="${s===0?"true":"false"}" aria-controls="faq-panel-${e.id}" tabindex="${s===0?0:-1}">
                  ${e.label} <span class="count">${a.filter(u=>u.cat===e.id).length}</span>
                </button>`)}
            </div>
            <div class="faq-panels">
              ${ne.map((e,s)=>i`
                <div class="pub-faq-panel" id="faq-panel-${e.id}" role="tabpanel" aria-labelledby="faq-tab-${e.id}" ${s===0?"":m("hidden")}>
                  <div class="pub-faq-list">
                    ${a.filter(u=>u.cat===e.id).map((u,x)=>i`
                      <div class="pub-faq-item">
                        <h3 class="pub-faq-h">
                          <button type="button" class="faq-q pub-faq-q" id="faq-q-${e.id}-${x}" aria-expanded="false" aria-controls="faq-a-${e.id}-${x}">
                            <span class="pub-faq-text">${u.q}</span>
                            <span class="pub-faq-icon" aria-hidden="true">${c("plus")}</span>
                          </button>
                        </h3>
                        <div class="pub-faq-a" id="faq-a-${e.id}-${x}" role="region" aria-labelledby="faq-q-${e.id}-${x}" hidden>
                          <p>${u.a}</p>
                        </div>
                      </div>`)}
                  </div>
                </div>`)}
            </div>
            <div class="card card-pad faq-cta pub-faq-cta" data-reveal>
              <h2>Still curious?</h2>
              <p>Get in touch through the contact page, or start an encrypted case.</p>
              <div class="cta-actions">
                <a class="btn btn-primary" href="#/contact">Contact</a>
                <a class="btn btn-secondary" href="#/submit">Start a report</a>
              </div>
            </div>
          </div>
        </section>
      </div>
    `,{active:"#/faq"})),L(t)}function se(t){t.innerHTML=m(b(i`
      <div class="public-page contact-page">
        ${n("Contact","Talk to the team.","Questions about deploying VeilDrop, a security disclosure, or press. For anything sensitive, use the encrypted report form.")}
        <section class="section section-tinted">
          <div class="container">
            <div class="contact-grid">
              <div class="card card-pad contact-form-card" data-reveal>
                <h2>Send a message</h2>
                <p class="contact-sub">This form opens your email app with the message ready to send. Email is not end-to-end encrypted — for anything sensitive, use a <a href="#/submit">live encrypted report</a> instead.</p>
                <form id="contact-form" class="contact-form" novalidate>
                  <div class="field">
                    <label for="cf-name">Name <span class="req">*</span></label>
                    <input class="input" id="cf-name" name="name" type="text" autocomplete="name" required placeholder="Your name" aria-describedby="cf-name-error" />
                    <span class="field-error" id="cf-name-error">Please enter your name.</span>
                  </div>
                  <div class="field">
                    <label for="cf-email">Email <span class="req">*</span></label>
                    <input class="input" id="cf-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com" aria-describedby="cf-email-error" />
                    <span class="field-error" id="cf-email-error">Please enter a valid email address.</span>
                  </div>
                  <div class="field">
                    <label for="cf-subject">Subject <span class="req">*</span></label>
                    <input class="input" id="cf-subject" name="subject" type="text" required placeholder="What is this about?" aria-describedby="cf-subject-error" />
                    <span class="field-error" id="cf-subject-error">Please add a subject.</span>
                  </div>
                  <div class="field">
                    <label for="cf-message">Message <span class="req">*</span></label>
                    <textarea class="textarea" id="cf-message" name="message" rows="5" required placeholder="Tell us a little more…" aria-describedby="cf-message-error"></textarea>
                    <span class="field-error" id="cf-message-error">Please write a short message.</span>
                  </div>
                  <button class="btn btn-primary" type="submit">${c("arrow")} Send message</button>
                  <p class="form-note" id="contact-form-note" role="status" aria-live="polite"></p>
                </form>
              </div>
              <div class="contact-side">
                <article class="card card-pad" data-reveal>
                  <h3>${c("users")} Deployment</h3>
                  <p>Interested in running VeilDrop for your organisation? We can walk through the architecture, threat model, and rollout.</p>
                  ${p("VeilDrop deployment inquiry")}
                </article>
                <article class="card card-pad" data-reveal data-delay="80">
                  <h3>${c("shield")} Security disclosures</h3>
                  <p>Found a vulnerability? Please follow responsible disclosure — describe the issue without exposing live data.</p>
                  ${p("Security disclosure")}
                </article>
                <article class="card card-pad" data-reveal data-delay="160">
                  <h3>${c("activity")} Press and partners</h3>
                  <p>Media and partner inquiries are welcome. We respond to verified requests within a few business days.</p>
                  ${p("Press / partnership")}
                </article>
              </div>
            </div>
          </div>
        </section>
      </div>
    `,{active:"#/contact"})),L(t)}function oe(){let t=[],a=(e,s)=>{try{s(),t.push({name:e,ok:!0})}catch(u){t.push({name:e,ok:!1,err:u.message})}};return a("all six routes resolve to renderers",()=>{Object.values({"/":J,"/about":ee,"/security":te,"/features":ae,"/faq":ie,"/contact":se}).forEach(s=>{if(typeof s!="function")throw new Error("missing renderer")})}),a("PAGES lists all six public pages",()=>{if(r.length!==6)throw new Error("PAGES.length = "+r.length);if(!r.some(e=>e.href==="#/contact"))throw new Error("contact link missing")}),a("SiteShell mounts nav + footer landmarks",()=>{let e=b("<h1>probe</h1>",{active:"#/"});if(!e.includes('role="banner"'))throw new Error("missing banner");if(!e.includes('role="contentinfo"'))throw new Error("missing contentinfo");if(!e.includes("<h1>probe</h1>"))throw new Error("content not mounted")}),a("accordion / reveal / tabs helpers present",()=>{[Q,K,O,z,_].forEach(s=>{if(typeof s!="function")throw new Error("helper missing")})}),t}let re={renderHome:J,renderAbout:ee,renderSecurity:te,renderFeatures:ae,renderFaq:ie,renderContact:se,contactEmail:v,runSelfCheck:oe};if(f&&(f.VeilSite=re),typeof U<"u"&&U.exports&&(U.exports=re),typeof Z=="function"&&Z.main===U){let t=oe();t.forEach(e=>console.log((e.ok?"  ok  ":"  FAIL ")+e.name+(e.ok?"":" -> "+e.err)));let a=t.filter(e=>!e.ok);console.log(a.length?a.length+" site.js self-check failure(s)":"site.js self-check passed ("+t.length+" checks)"),process.exit(a.length?1:0)}})(typeof window<"u"?window:null)});var Me=de(ue());window.VeilTheme=(()=>{let f="veildrop-theme";function y(){return document.documentElement.getAttribute("data-theme")||"light"}function i(v){document.documentElement.setAttribute("data-theme",v);try{localStorage.setItem(f,v)}catch{}document.querySelectorAll("[data-theme-toggle]").forEach(h=>{h.setAttribute("aria-label",v==="dark"?"Switch to light mode":"Switch to dark mode"),window.VeilUI&&window.VeilUI.themeIcon&&(h.innerHTML=window.VeilUI.themeIcon(v))})}function m(){i(y()==="dark"?"light":"dark")}function c(){let v=document.querySelector(".demo-notice"),h=()=>{let k=0;if(v&&!v.hidden){let T=v.getBoundingClientRect();k=Math.max(0,Math.round(Math.min(T.height,T.bottom)))}document.documentElement.style.setProperty("--notice-height",k+"px")};if(!v){h();return}let p="veildrop-demo-notice";try{if(sessionStorage.getItem(p)==="dismissed"){v.hidden=!0,h();return}}catch{}let S=v.querySelector(".container")||v,b=document.createElement("button");b.type="button",b.className="demo-notice-dismiss",b.setAttribute("aria-label","Dismiss demo notice"),b.innerHTML='<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',b.addEventListener("click",()=>{v.hidden=!0,h();try{sessionStorage.setItem(p,"dismissed")}catch{}}),S.appendChild(b),h(),window.addEventListener("resize",h),window.addEventListener("scroll",h,{passive:!0}),document.fonts&&document.fonts.ready&&document.fonts.ready.then(h)}function r(){c();let v=null;try{v=localStorage.getItem(f)}catch{}let h=v||(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");i(h),window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").addEventListener("change",p=>{let S=null;try{S=localStorage.getItem(f)}catch{}S||i(p.matches?"dark":"light")}),document.addEventListener("click",p=>{p.target.closest("[data-theme-toggle]")&&(p.preventDefault(),m())})}return{init:r,current:y,apply:i,toggle:m}})();window.VeilUI=(()=>{let f={check:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',alert:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',copy:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',shield:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',key:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',lock:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',search:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',x:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',arrow:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',eye:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',eyeOff:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',flame:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',file:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',trash:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',clock:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',users:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',activity:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',settings:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',fingerprint:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 11c0 5 0 8 0 10"/><path d="M17.5 8.5A8 8 0 0 1 18 12"/><path d="M7.5 8.5A8 8 0 0 0 7 12"/><path d="M12 2a7.99 7.99 0 0 0-6.76 3.5"/><path d="M20 12a7.9 7.9 0 0 0-1.1-4"/><path d="M4 12a7.9 7.9 0 0 0 .9-3.6"/></svg>',plus:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',edit:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>',menu:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',sun:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',moon:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',info:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',download:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',print:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',folder:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',bell:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',logout:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',userX:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="23" y2="14"/><line x1="23" y1="8" x2="17" y2="14"/></svg>'};function y(n){return f[n]||""}let i=[];document.addEventListener("keydown",n=>{n.key==="Escape"&&(i.length?(n.preventDefault(),i[i.length-1]()):document.querySelectorAll(".toast-root .toast").forEach(p))});function m(){for(;i.length;)i.pop()()}function c(n){return y(n==="dark"?"sun":"moon")}function r(n){return String(n??"").replace(/[&<>"']/g,l=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[l])}let v={success:"check",error:"alert",info:"info",warning:"alert",neutral:"info"};function h(n,l="success",o=""){let d=document.querySelector(".toast-root");d||(d=document.createElement("div"),d.className="toast-root",document.body.appendChild(d));let g=document.createElement("div"),E=v[l]?l:"info";return g.className=`toast toast-${E}`,g.setAttribute("role","status"),g.innerHTML=`
      <span class="toast-icon">${y(v[E]||"check")}</span>
      <span class="toast-message">${o?`<strong>${r(o)}</strong> `:""}${r(n)}</span>
      <button class="btn-icon sm" aria-label="Dismiss">${y("x")}</button>`,g.querySelector(".btn-icon").addEventListener("click",()=>p(g)),d.appendChild(g),requestAnimationFrame(()=>g.classList.add("show")),setTimeout(()=>p(g),4600),g}function p(n){n.classList.remove("show"),setTimeout(()=>n.remove(),240)}function S(n){n.addEventListener("keydown",l=>{if(l.key!=="Tab")return;let o=Array.from(n.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(E=>E.offsetParent!==null);if(!o.length)return;let d=o[0],g=o[o.length-1];l.shiftKey&&(document.activeElement===d||!n.contains(document.activeElement))?(l.preventDefault(),g.focus()):!l.shiftKey&&(document.activeElement===g||!n.contains(document.activeElement))&&(l.preventDefault(),d.focus())})}function b(n){let l=document.activeElement,o=document.createElement("div");o.className="overlay",o.setAttribute("role","dialog"),o.setAttribute("aria-modal","true"),o.innerHTML=`<div class="dialog">${n}</div>`;let g=o.querySelector(".dialog").querySelector("h2, h3");g?(g.id=g.id||"dlg-title-"+Math.random().toString(36).slice(2,8),o.setAttribute("aria-labelledby",g.id)):o.setAttribute("aria-label","Dialog"),document.body.appendChild(o),S(o),requestAnimationFrame(()=>{o.classList.add("open");let w=o.querySelector('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');w&&w.focus()});let E=w=>{let H=i.indexOf(E);H!==-1&&i.splice(H,1),o.classList.remove("open"),setTimeout(()=>{o.remove(),l&&l.focus&&l.focus()},200)};return o.addEventListener("click",w=>{w.target===o&&E(document.activeElement)}),o.addEventListener("click",w=>{w.target.closest("[data-dlg-close]")&&E(document.activeElement)}),o.addEventListener("keydown",w=>{w.key==="Escape"&&(w.preventDefault(),E(document.activeElement))}),i.push(E),{overlay:o,close:E}}function k(n,{onClose:l}={}){let o=document.activeElement,d=document.createElement("div");d.className="drawer",d.setAttribute("role","dialog"),d.setAttribute("aria-modal","true"),d.innerHTML=`<div class="drawer-panel">${n}</div>`;let g=d.querySelector("h2, h3");g?(g.id=g.id||"drawer-title-"+Math.random().toString(36).slice(2,8),d.setAttribute("aria-labelledby",g.id)):d.setAttribute("aria-label","Panel"),document.body.appendChild(d),S(d),requestAnimationFrame(()=>{d.classList.add("open");let w=d.querySelector('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');w&&w.focus()});let E=()=>{let w=i.indexOf(E);w!==-1&&i.splice(w,1),d.classList.remove("open"),setTimeout(()=>{d.remove(),o&&o.focus&&o.focus(),l&&l()},220)};return d.addEventListener("click",w=>{w.target===d&&E()}),d.addEventListener("keydown",w=>{w.key==="Escape"&&(w.preventDefault(),E())}),i.push(E),{drawer:d,close:E}}function T(n,{placeholder:l="Type a command or search\u2026"}={}){let o=document.activeElement,d=document.createElement("div");d.className="palette",d.setAttribute("role","dialog"),d.setAttribute("aria-modal","true"),d.innerHTML=`
      <div class="palette-box">
        <div class="palette-input">
          ${y("search")}
          <input type="text" class="input" placeholder="${r(l)}" aria-label="Command palette" spellcheck="false" />
        </div>
        <div class="palette-list" role="listbox"></div>
        <div class="palette-foot">
          <span class="kbd">\u2191</span><span class="kbd">\u2193</span> navigate \xB7 <span class="kbd">\u21B5</span> open \xB7 <span class="kbd">esc</span> close
        </div>
      </div>`,d.setAttribute("aria-label","Command palette"),document.body.appendChild(d),S(d),requestAnimationFrame(()=>d.classList.add("open"));let g=d.querySelector("input"),E=d.querySelector(".palette-list"),w=0,H=n.slice(),N=()=>{E.innerHTML=H.map(($,I)=>`
        <button class="palette-item ${I===w?"active":""}" role="option" data-i="${I}">
          <span class="palette-item-icon">${y($.icon||"file")}</span>
          <span class="palette-item-label">${r($.label)}</span>
          ${$.hint?`<span class="palette-item-hint">${r($.hint)}</span>`:""}
        </button>`).join("")||'<div class="palette-empty">No matches</div>',E.querySelectorAll(".palette-item").forEach($=>$.addEventListener("mousemove",()=>{w=Number($.dataset.i),N()})),E.querySelectorAll(".palette-item").forEach($=>$.addEventListener("click",()=>G(Number($.dataset.i))))},G=$=>{let I=H[$];I&&(P(),typeof I.run=="function"?I.run():I.href&&(window.location.hash=I.href))},P=()=>{let $=i.indexOf(P);$!==-1&&i.splice($,1),d.classList.remove("open"),setTimeout(()=>{d.remove(),o&&o.focus&&o.focus()},150)};g.addEventListener("input",()=>{let $=g.value.trim().toLowerCase();H=n.filter(I=>I.label.toLowerCase().includes($)||(I.hint||"").toLowerCase().includes($)),w=0,N()}),g.addEventListener("keydown",$=>{$.key==="ArrowDown"?($.preventDefault(),w=Math.min(w+1,H.length-1),N()):$.key==="ArrowUp"?($.preventDefault(),w=Math.max(w-1,0),N()):$.key==="Enter"?($.preventDefault(),G(w)):$.key==="Escape"&&($.preventDefault(),P())}),d.addEventListener("click",$=>{$.target===d&&P()}),N(),requestAnimationFrame(()=>g.focus()),i.push(P)}function L(n){return navigator.clipboard.writeText(n).then(()=>{h("Copied to clipboard.")},()=>{h("Clipboard unavailable \u2014 copy manually.","error")})}function V(n){n.addEventListener("click",l=>{let o=l.target.closest("[data-copy]");o&&(l.preventDefault(),L(o.getAttribute("data-copy")))})}function j(n=3){let l="";for(let o=0;o<n;o++)l+=`<div class="skeleton skeleton-line${o===n-1?" skeleton-line-last":""}"></div>`;return l}function M(n,l){n&&(l?(n.setAttribute("data-loading","true"),n.disabled=!0):(n.removeAttribute("data-loading"),n.disabled=!1))}function C(n=document){n.querySelectorAll("[data-secret-toggle]").forEach(l=>{let o=document.getElementById(l.getAttribute("data-secret-toggle"));o&&l.addEventListener("click",()=>{let d=o.type==="password";o.type=d?"text":"password",l.innerHTML=d?f.eye:f.eyeOff})})}function F(n){return new Date(n).toLocaleDateString(void 0,{year:"numeric",month:"short",day:"numeric"})}function O(n){let l=new Date(n);return`${F(n)} \xB7 ${l.toLocaleTimeString(void 0,{hour:"numeric",minute:"2-digit"})}`}function z(n){let l=Date.now()-new Date(n).getTime(),o=l<0,d=Math.floor(Math.abs(l)/6e4);if(d<1)return o?"in a moment":"just now";let g;if(d<60)g=`${d}m`;else{let E=Math.floor(d/60);if(E<24)g=`${E}h`;else{let w=Math.floor(E/24);if(w>=7)return F(n);g=`${w}d`}}return o?`in ${g}`:`${g} ago`}function K(n){let l=new Date;return l.setDate(l.getDate()+n),l}function _(){C(),V(document),document.querySelectorAll("[data-dialog]").forEach(n=>{n.addEventListener("click",l=>{l.preventDefault();let o=window[n.getAttribute("data-dialog")];typeof o=="function"&&o()})})}function Q(n){return y(n)}function D(n,l){typeof location<"u"&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&typeof console<"u"&&console.debug("[veildrop] error detail:",n);let o=n&&n.status;return o?o===400||o===422?"Some details are not valid. Check the form and try again.":o===401?"Sign in again to continue.":o===403?"You do not have access to do that.":o===404?"That item was not found. It may have expired.":o===409?"This action was already done.":o===429?"Too many attempts. Wait a moment and try again.":o>=500?"The vault had a problem. Try again in a moment.":l||"Something went wrong. Try again.":"The vault is unreachable. Check your connection and try again."}function Y(){let n=document.querySelector(".net-banner");n||(n=document.createElement("div"),n.className="net-banner",n.setAttribute("role","status"),n.setAttribute("aria-live","polite"),n.hidden=!0,n.innerHTML=`${y("alert")}<span>You are offline. Changes cannot be saved until the connection returns.</span><button class="btn" type="button" data-net-retry>Retry</button>`,document.body.appendChild(n));let l=()=>{let o=typeof navigator<"u"&&navigator.onLine===!1;return n.hidden=!o,!o};n.querySelector("[data-net-retry]").addEventListener("click",()=>{l()?h("You are back online.","success"):h("Still offline. Check your connection and try again.","warning")}),window.addEventListener("offline",()=>{n.hidden=!1}),window.addEventListener("online",()=>{n.hidden=!0,h("You are back online.","success")}),l()}return typeof document<"u"&&document.body&&Y(),{icon:y,themeIcon:c,esc:r,toast:h,dismiss:p,openDialog:b,openDrawer:k,openPalette:T,closeAllModals:m,copy:L,copyAttr:V,skeleton:j,setLoading:M,secretToggles:C,formatDate:F,formatDateTime:O,timeAgo:z,relativeDate:K,initStatic:_,errText:D,icons:f,iconSvg:Q}})();var Ne=de(pe());window.VeilRouter=(()=>{let f={};function y(b){let k=(b||"").replace(/^#/,"")||"/";return k!=="/"&&k.endsWith("/")&&(k=k.slice(0,-1)),k}function i(b,k){f[b]=k}function m(b){for(let[T,L]of Object.entries(f))if(T===b)return{handler:L,params:{}};let k=b.split("/").filter(Boolean);for(let[T,L]of Object.entries(f)){if(!T.includes(":"))continue;let V=T.split("/").filter(Boolean);if(V.length!==k.length)continue;let j={},M=!0;for(let C=0;C<V.length;C++)if(V[C].startsWith(":"))j[V[C].slice(1)]=decodeURIComponent(k[C]);else if(V[C]!==k[C]){M=!1;break}if(M)return{handler:L,params:j}}return null}function c(b){window.location.hash=b}function r(){let b=document.getElementById("app"),k=document.getElementById("scroller");k?k.scrollTo({top:0}):b&&b.scrollTo({top:0}),window.scrollTo({top:0})}function v(){return y(window.location.hash)}function h(){let b=v(),k=m(b),T=document.getElementById("app");if(T){if(!k){T.innerHTML=`
        <main class="site-main" id="main" tabindex="-1">
          <section class="empty" role="alert">
            <div class="empty-icon">${window.VeilUI.icon("alert")}</div>
            <h3>Page not found</h3>
            <p>That address doesn't match any VeilDrop page.</p>
            <button class="btn btn-primary" data-go="/">Back to home</button>
          </section>
        </main>`;return}r(),window.VeilUI&&window.VeilUI.closeAllModals&&window.VeilUI.closeAllModals(),k.handler(T,k.params)}}function p(){window.addEventListener("hashchange",h),window.location.hash||(window.location.hash="#/"),h()}function S(b){return f=b||{},{register:i,navigate:c,match:m,resolve:h,start:p,current:v}}return{init:S}})();(function(){window.VeilTheme.init(),document.addEventListener("click",r=>{let v=r.target.closest("a.skip-link");if(v){let p=document.querySelector(v.getAttribute("href"));p&&(r.preventDefault(),p.focus(),p.scrollIntoView({block:"start"}));return}let h=r.target.closest("[data-go]");h&&!h.closest("a")&&(r.preventDefault(),window.location.hash=h.dataset.go)});function f(r){let{html:v,raw:h}=window.VeilHTML;r.innerHTML=v`
      <main class="site-main" id="main" tabindex="-1">
        <section class="empty" role="alert">
          <div class="empty-icon">${h(window.VeilUI.icon("alert"))}</div>
          <h2>This page could not load</h2>
          <p>Check your connection and try again.</p>
          <button class="btn btn-primary" data-go="/">Back to home</button>
        </section>
      </main>`}function y(r,v){let h=window.VeilRouteBundles&&window.VeilRouteBundles[r];return typeof h!="function"?Promise.resolve(f(v.el)):h().then(()=>{let p=r==="reporter"?window.VeilReporter:window.VeilInvestigator;if(!p||typeof p[v.method]!="function")throw new Error("route module missing");return p[v.method](...v.args)}).catch(()=>f(v.el))}let i=(r,...v)=>(h,p)=>y("reporter",{el:h,method:r,args:r==="renderAccess"?[h,p]:[h]}),m=(r,...v)=>(h,p)=>y("investigator",{el:h,method:r,args:r==="renderShell"?v[0]==="case"?[h,"case",p]:[h,v[0]]:[h]}),c=window.VeilRouter.init({"/":r=>window.VeilSite.renderHome(r),"/about":r=>window.VeilSite.renderAbout(r),"/security":r=>window.VeilSite.renderSecurity(r),"/features":r=>window.VeilSite.renderFeatures(r),"/faq":r=>window.VeilSite.renderFaq(r),"/contact":r=>window.VeilSite.renderContact(r),"/submit":i("renderSubmit"),"/case":i("renderReporterCase"),"/access":i("renderAccess"),"/investigator/login":m("renderLogin"),"/investigator/overview":m("renderShell","overview"),"/investigator/cases":m("renderShell","cases"),"/investigator/critical":m("renderShell","critical"),"/investigator/security":m("renderShell","security"),"/investigator/audit":m("renderShell","audit"),"/investigator/settings":m("renderShell","settings"),"/investigator/case/:id":m("renderShell","case")});document.addEventListener("keydown",r=>{(r.metaKey||r.ctrlKey)&&r.key.toLowerCase()==="k"&&(r.preventDefault(),window.VeilUI.openPalette([{label:"Home",hint:"Reporter landing",href:"/",icon:"shield"},{label:"Submit a report",hint:"Start the wizard",href:"/submit",icon:"plus"},{label:"Access a case",hint:"Enter case ID + secret",href:"/access",icon:"key"},{label:"Investigator overview",hint:"Dashboards",href:"/investigator/overview",icon:"activity"},{label:"All cases",hint:"List, filter, sort",href:"/investigator/cases",icon:"file"},{label:"Needs attention",hint:"Awaiting action or expiring soon",href:"/investigator/critical",icon:"flame"},{label:"Security center",hint:"Posture and policies",href:"/investigator/security",icon:"shield"},{label:"Audit log",hint:"Tamper-evident events",href:"/investigator/audit",icon:"clock"},{label:"Settings",hint:"Profile and preferences",href:"/investigator/settings",icon:"settings"}],{placeholder:"Jump to a page\u2026"}))}),fetch("/api/v1/config",{headers:{Accept:"application/json"}}).then(r=>r.ok?r.json():{}).catch(()=>({})).then(r=>{window.VeilConfig={contactEmail:r.contact_email||"",hostingProviders:r.hosting_providers||"",quickExitUrl:r.quick_exit_url||"",maxFilesPerCase:Number(r.max_files_per_case)||0,maxUploadSize:Number(r.max_upload_size)||0}}).finally(()=>c.start())})();})();
