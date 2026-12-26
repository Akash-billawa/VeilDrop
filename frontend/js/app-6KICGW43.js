window.VeilRouteBundles={reporter:()=>import("./reporter-R5ZUK2HU.js"),investigator:()=>import("./investigator-ANDTD3TB.js")};
(()=>{var Se=Object.create;var ce=Object.defineProperty;var Ae=Object.getOwnPropertyDescriptor;var qe=Object.getOwnPropertyNames;var Te=Object.getPrototypeOf,Le=Object.prototype.hasOwnProperty;var Z=(h=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(h,{get:(y,n)=>(typeof require<"u"?require:y)[n]}):h)(function(h){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+h+'" is not supported')});var le=(h,y)=>()=>(y||h((y={exports:{}}).exports,y),y.exports);var De=(h,y,n,m)=>{if(y&&typeof y=="object"||typeof y=="function")for(let c of qe(y))!Le.call(h,c)&&c!==n&&ce(h,c,{get:()=>y[c],enumerable:!(m=Ae(y,c))||m.enumerable});return h};var de=(h,y,n)=>(n=h!=null?Se(Te(h)):{},De(y||!h||!h.__esModule?ce(n,"default",{value:h,enumerable:!0}):n,h));var ue=le((Ve,X)=>{(function(h){let y={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function n(d){return String(d??"").replace(/[&<>"']/g,q=>y[q])}class m{constructor(q){this.value=String(q??"")}toString(){return this.value}}function c(d){return d instanceof m?d:new m(d)}function r(d){return d==null?"":d instanceof m?d.value:Array.isArray(d)?d.map(r).join(""):n(d)}function f(d,...q){let A=d[0];for(let w=0;w<q.length;w++)A+=r(q[w])+d[w+1];return new m(A)}let v={html:f,raw:c,esc:n,Raw:m,isRaw:d=>d instanceof m};h.VeilHTML=v,typeof X<"u"&&X.exports&&(X.exports=v)})(typeof window<"u"?window:globalThis)});var pe=le((Me,U)=>{(function(h){let y=h&&h.VeilUI?h.VeilUI:{icon:()=>"",themeIcon:()=>"",esc:t=>t,toast:()=>{}},{html:n,raw:m}=h.VeilHTML,c=t=>m(y.icon(t)),r=[{href:"#/",label:"Home"},{href:"#/about",label:"About"},{href:"#/security",label:"Security"},{href:"#/features",label:"Features"},{href:"#/faq",label:"FAQ"},{href:"#/contact",label:"Contact"}];function f(){let t=h.VeilConfig;return t&&typeof t.contactEmail=="string"?t.contactEmail.trim():""}function v(){let t=h.VeilConfig,a=t&&typeof t.hostingProviders=="string"?t.hostingProviders.trim():"";return a?`The hosting provider (${a})`:"The hosting provider for this site"}function d(t){let a=f();return a?n`<a class="btn btn-secondary" href="mailto:${a}?subject=${encodeURIComponent(t)}">${c("arrow")} ${a}</a>`:n`<p class="form-note">No contact address is set for this deployment. Use the <a href="#/submit">encrypted report form</a> for anything sensitive.</p>`}function q(t,a=!1){return n`
      <nav class="nav-links" id="site-nav" aria-label="Primary">
        ${(a?[{href:"#how-it-works",label:"How it works"},{href:"#/security",label:"Security"},{href:"#/investigator/login",label:"Investigator login"}]:r).map(s=>n`
          <a href="${s.href}" class="${s.href===t?"nav-active":""}"
             ${s.href===t?m('aria-current="page"'):""}>${s.label}</a>`)}
        <a class="nav-mobile-submit" href="#/submit">Submit report</a>
      </nav>`}function A(t,a={}){let e=a.active||"#/";return n`
      <div class="site">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.713d7622.png" alt="VeilDrop logo" width="32" height="32" />
              <span class="brand-name">VeilDrop</span>
            </a>
            ${q(e,a.landing===!0)}
            <nav class="nav-actions" aria-label="Utility">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${m(y.themeIcon(typeof window<"u"&&window.VeilTheme?window.VeilTheme.current():"light"))}</button>
              <a class="btn btn-secondary" href="#/access">Access case</a>
              <a class="btn btn-primary nav-cta-desktop" href="#/submit">Submit report</a>
              <button class="btn-icon mobile-nav-btn" data-mobile-nav aria-label="Open menu" aria-expanded="false" aria-controls="site-nav">${c("menu")}</button>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">${m(t)}</main>
        ${a.minimalFooter?S():w()}
      </div>`}function w(){let t=new Date().getFullYear();return n`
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
      </footer>`}function S(){let t=new Date().getFullYear();return n`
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
      </footer>`}function T(t){let a=t.querySelector(".nav-links"),e=t.querySelector("[data-mobile-nav]"),s=t.querySelector(".nav-backdrop")||document.querySelector(".nav-backdrop");a&&e&&!s&&(s=document.createElement("div"),s.className="nav-backdrop",s.setAttribute("aria-hidden","true"),(document.body||t).appendChild(s)),t.querySelectorAll("[data-mobile-nav]").forEach(p=>p.addEventListener("click",k=>{k.stopPropagation(),H(a,p,!a.classList.contains("open"))})),t.querySelectorAll(".nav-links a").forEach(p=>p.addEventListener("click",()=>{H(a,e,!1)})),s&&s.addEventListener("click",()=>H(a,e,!1)),t.querySelectorAll("a[href^='#']:not([href^='#/'])").forEach(p=>{p.addEventListener("click",k=>{let E=t.querySelector(p.getAttribute("href"));E&&(k.preventDefault(),E.scrollIntoView({behavior:"smooth",block:"start"}))})}),t.querySelectorAll(".pub-faq-q").forEach(p=>p.addEventListener("click",()=>{let k=p.getAttribute("aria-expanded")==="true",E=document.getElementById(p.getAttribute("aria-controls"));p.setAttribute("aria-expanded",String(!k)),E&&(E.hidden=k)})),M(),O(),z(t),K(t),_(t),Q(t)}let D=!1;function M(){D||(D=!0,document.addEventListener("keydown",t=>{if(t.key!=="Escape")return;let a=document.querySelector(".nav-links.open"),e=document.querySelector("[data-mobile-nav]");a&&e&&(H(a,e,!1),e.focus())}))}function H(t,a,e){if(!t||!a)return;t.classList.toggle("open",e),a.setAttribute("aria-expanded",String(e)),a.setAttribute("aria-label",e?"Close menu":"Open menu");let s=document.querySelector(".nav-backdrop");s&&s.classList.toggle("open",e)}let P=!1;function I(){let t=document.querySelector(".site-nav");if(!t)return;let a=window.scrollY||document.documentElement.scrollTop||0;t.classList.toggle("scrolled",a>8)}function O(){P||(P=!0,window.addEventListener("scroll",I,{passive:!0})),I()}function z(t){let a=t.querySelector(".hero");!a||!window.matchMedia||window.matchMedia("(prefers-reduced-motion: reduce)").matches||window.matchMedia("(pointer: coarse)").matches||a.addEventListener("mousemove",e=>{let s=a.getBoundingClientRect();!s.width||!s.height||(a.style.setProperty("--gx",(e.clientX-s.left)/s.width*100+"%"),a.style.setProperty("--gy",(e.clientY-s.top)/s.height*100+"%"))})}function K(t){let a=t.querySelector("[data-faq-tabs]");if(!a)return;let e=Array.from(a.querySelectorAll('[role="tab"]'));if(!e.length)return;let s=p=>{e.forEach(k=>{let E=k===p;k.setAttribute("aria-selected",E?"true":"false"),k.tabIndex=E?0:-1;let L=document.getElementById(k.getAttribute("aria-controls"));L&&(L.hidden=!E)})};e.forEach(p=>p.addEventListener("click",()=>s(p))),a.addEventListener("keydown",p=>{let k=e.indexOf(document.activeElement);if(k===-1)return;let E=null;p.key==="ArrowRight"?E=e[(k+1)%e.length]:p.key==="ArrowLeft"?E=e[(k-1+e.length)%e.length]:p.key==="Home"?E=e[0]:p.key==="End"&&(E=e[e.length-1]),E&&(p.preventDefault(),E.focus(),s(E))}),s(e.find(p=>p.getAttribute("aria-selected")==="true")||e[0])}function _(t){let a=t.querySelector("#contact-form");if(!a)return;let e=["cf-name","cf-email","cf-subject","cf-message"];a.addEventListener("submit",s=>{s.preventDefault();let p=!0,k=null;if(e.forEach($e=>{let F=document.getElementById($e);if(!F)return;let Ee=F.closest(".field"),Y=F.value.trim().length>0;Y&&F.type==="email"&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(F.value.trim())&&(Y=!1),Ee.classList.toggle("invalid",!Y),F.setAttribute("aria-invalid",Y?"false":"true"),Y||(p=!1,k||(k=F))}),!p){k&&k.focus(),y.toast("Please fix the highlighted fields and try again.","error");return}let E=t.querySelector("#contact-form-note"),L=f();if(!L){E&&(E.textContent="No contact address is set for this deployment, so this form cannot send. Use the encrypted report form instead."),y.toast("No contact address is configured.","error");return}let N=document.getElementById("cf-name").value.trim(),we=document.getElementById("cf-email").value.trim(),ke=document.getElementById("cf-subject").value.trim(),xe=`${document.getElementById("cf-message").value.trim()}

\u2014 ${N} <${we}>`;window.location.href=`mailto:${L}?subject=${encodeURIComponent(ke)}&body=${encodeURIComponent(xe)}`,a.reset(),E&&(E.textContent=`Your email app should open with the message ready to send to ${L}. Nothing was sent from this page.`),y.toast("Opening your email app\u2026","success")})}function Q(t){let a=t.querySelectorAll("[data-reveal]");if(!("IntersectionObserver"in window)){a.forEach(s=>s.classList.add("in"));return}a.forEach(s=>{let p=parseInt(s.getAttribute("data-delay"),10);p>0&&(s.style.transitionDelay=p+"ms")});let e=new IntersectionObserver(s=>{s.forEach(p=>{p.isIntersecting&&(p.target.classList.add("in"),e.unobserve(p.target))})},{threshold:.12,rootMargin:"0px 0px -40px 0px"});a.forEach(s=>e.observe(s))}function C(t,a,e,s){return n`
      <div class="section-head pub-head" data-reveal>
        <span class="kicker">${t}</span>
        <h2 id="${s}">${a}</h2>
        <p>${e}</p>
      </div>`}function W(t,a,e,s){return n`
      <div class="pub-hero-actions" data-reveal>
        <a class="btn btn-primary btn-lg" href="${t}">${a}</a>
        <a class="btn btn-secondary btn-lg" href="${e}">${s}</a>
      </div>`}function i(t,a,e,s){return n`
      <section class="page-hero pub-hero" aria-labelledby="pub-hero-title">
        <div class="container">
          <span class="kicker" data-reveal>${t}</span>
          <h1 id="pub-hero-title" data-reveal>${a}</h1>
          <p data-reveal>${e}</p>
          ${s||""}
        </div>
      </section>`}function l(t,a=3){return n`
      <div class="grid g${a}">
        ${t.map((e,s)=>n`
          <article class="card card-pad feature-card" data-reveal data-delay="${s%a*70}">
            <span class="feature-icon">${c(e.icon)}</span>
            <h3>${e.title}</h3>
            <p>${e.text}</p>
          </article>`)}
      </div>`}function o(t,a,e){return n`
      <div class="pub-note" data-reveal>
        <span class="pub-note-icon">${c(t)}</span>
        <div class="pub-note-body">
          <h3>${a}</h3>
          <p>${e}</p>
        </div>
      </div>`}function u(){return n`
      <aside class="card card-pad audit-card" data-reveal aria-labelledby="pub-audit-title">
        <h3 id="pub-audit-title">Audit status today</h3>
        <span class="badge badge-warning"><span class="dot"></span> Not independently audited yet</span>
        <dl class="audit-list">
          <div><dt>Open source</dt><dd>Code and test vectors live in the repository.</dd></div>
          <div><dt>Automated checks</dt><dd>Unit, end-to-end, and accessibility tests run in CI.</dd></div>
          <div><dt>Independent audit</dt><dd>Not completed yet.</dd></div>
        </dl>
      </aside>`}function g(){return n`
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
      </section>`}function x(t,a,e,s){return n`
      <div class="section-head landing-head" data-reveal>
        <span class="kicker">${t}</span>
        <h2 id="${s}">${a}</h2>
        <p>${e}</p>
      </div>`}function b(){return n`
      <section class="hero landing-hero" aria-labelledby="landing-hero-title">
        <div class="container hero-inner landing-hero-inner">
          <div class="hero-copy">
            <span class="badge badge-accent" data-reveal><span class="dot"></span> No account required · Encrypted in your browser</span>
            <h1 id="landing-hero-title" data-reveal><span class="hero-line">Confidential reporting,</span> <span class="hero-line">encrypted on your device.</span></h1>
            <p class="hero-sub" data-reveal>Submit a report and supporting evidence without creating an account. Your report, messages and files are encrypted in your browser before upload. Report text uses AES-256-GCM; each case key is wrapped for an investigator with X-Wing (ML-KEM-768 + X25519). The server stores that encrypted content, along with basic metadata such as file sizes, types and timestamps.</p>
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
                  </div>
                  <span class="value">VEIL-SAMPLE-0000</span>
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
      </section>`}function B(){return n`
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
      </section>`}function R(){let t=[{n:"01",icon:"edit",title:"Write your report",text:"Add what happened and attach any files. Nothing is uploaded yet."},{n:"02",icon:"lock",title:"Seal it on your device",text:"Your report and files are encrypted in your browser before upload. The server stores encrypted content and basic metadata such as file sizes and timestamps."},{n:"03",icon:"key",title:"Save your case code",text:"You receive a case ID and a 7-part case code. Keep both safe: they are the only way back to your case."},{n:"04",icon:"clock",title:"Return when you choose",text:"Read replies and send messages until the retention period you chose ends."}];return n`
      <section class="section landing-how" id="how-it-works" aria-labelledby="landing-how-title">
        <div class="container">
          ${x("How it works","Four steps, all in your browser.","No install. No account. Your report, messages and files are encrypted in your browser before upload.","landing-how-title")}
          <ol class="flow-grid">
            ${t.map((a,e)=>n`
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
      </section>`}function G(){let t=[{icon:"edit",title:"For reporters",text:"Submit a report without an account. Keep your case ID and case code, then return to read replies and send messages.",href:"#/submit",action:"Submit a report"},{icon:"key",title:"For investigators",text:"Sign in with an account created by an admin. Register your keys once in Settings, then open only cases assigned to you.",href:"#/investigator/login",action:"Investigator login"},{icon:"shield",title:"For organization admins",text:"The security admin sees incoming cases, assigns each case to an investigator and manages staff access.",href:"#/investigator/login",action:"Admin login"}];return n`
      <section class="section section-tinted landing-audience" id="who-is-it-for" aria-labelledby="landing-audience-title">
        <div class="container">
          ${x("Who it is for","Three roles, one clear flow.","Reporters need no account. Investigators see only cases assigned to them.","landing-audience-title")}
          <div class="audience-grid">
            ${t.map((a,e)=>n`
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
      </section>`}function j(){return n`
      <section class="section section-tinted landing-limits" id="privacy-limits" aria-labelledby="landing-limits-title">
        <div class="container">
          ${x("Plain limits","What VeilDrop can and cannot protect","Encryption has clear limits. Here they are.","landing-limits-title")}
          <div class="limits-grid">
            <article class="card card-pad limits-card limits-card-see" data-reveal>
              <div class="limits-head">
                <span class="limits-icon limits-see">${c("eye")}</span>
                <h3>VeilDrop can see</h3>
              </div>
              <ul class="limits-list">
                <li>Encrypted content for your report, messages and files.</li>
                <li>File sizes and types, timestamps, the retention date, the case ID and the category you choose.</li>
                <li>Your IP address and request timing. ${v()} can see them. VeilDrop request logs record the route, status and duration, not your IP.</li>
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
      </section>`}function $(){return n`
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
      </section>`}function V(t){let a=t.querySelector("[data-retention-group]");if(!a)return;let e=Array.from(a.querySelectorAll('[role="radio"]'));if(!e.length)return;let s=t.querySelector("[data-retention-gone]"),p=k=>{e.forEach(E=>{let L=E===k;E.setAttribute("aria-checked",L?"true":"false"),E.tabIndex=L?0:-1,E.classList.toggle("active",L)}),s&&(s.textContent="No longer served after "+k.dataset.retention)};e.forEach((k,E)=>{k.addEventListener("click",()=>p(k)),k.addEventListener("keydown",L=>{let N=null;L.key==="ArrowRight"||L.key==="ArrowDown"?N=e[(E+1)%e.length]:L.key==="ArrowLeft"||L.key==="ArrowUp"?N=e[(E-1+e.length)%e.length]:L.key==="Home"?N=e[0]:L.key==="End"&&(N=e[e.length-1]),N&&(L.preventDefault(),p(N),N.focus())})})}function he(){return n`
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
      </section>`}function fe(){let t=[{icon:"alert",tone:"protect",title:"Certificates and sign-in",items:["Public TLS certificates still carry classical signatures. Public certificate authorities do not issue post-quantum certificates yet.","The TLS 1.3 handshake on this service negotiates the hybrid X25519MLKEM768 key exchange, so recorded traffic stays protected if a quantum computer later breaks classical key exchange.","Sign-in keys that stay on your own device use classical signatures. They never cross the network, so a stored copy of traffic cannot expose them."]},{icon:"eye",tone:"see",title:"Triage metadata",items:["The case category and priority are stored in plain text. The service routes and sorts cases by them.","Report text, messages and evidence files stay encrypted. No one reads them for triage."]},{icon:"key",tone:"cannot",title:"Keys and passphrases",items:["Sign-in password: proves who you are to the server. It is hashed with Argon2id and the plain value is never stored.","Vault passphrase: unlocks your private keys in your browser. It is not sent to the server and cannot be reset by staff.","Offline recovery key: 256 random bits, shown once when you register. It re-opens the vault if you forget the passphrase. Keep it offline."]}];return n`
      <section class="section landing-boundaries" id="boundaries" aria-labelledby="landing-boundaries-title">
        <div class="container">
          ${x("Security boundaries","Where encryption stops","Some limits come from the web itself. Here they are, in plain terms.","landing-boundaries-title")}
          <div class="limits-grid">
            ${t.map((a,e)=>n`
              <article class="card card-pad limits-card" data-reveal data-delay="${e*70}">
                <div class="limits-head">
                  <span class="limits-icon limits-${a.tone}">${c(a.icon)}</span>
                  <h3>${a.title}</h3>
                </div>
                <ul class="limits-list">
                  ${a.items.map(s=>n`<li>${s}</li>`)}
                </ul>
              </article>`)}
          </div>
        </div>
      </section>`}function ve(){let t=h.VeilConfig,a=t&&t.demoViewer&&t.demoViewer.username?t.demoViewer:null;return a?n`
      <section class="section section-tinted landing-demo" id="demo" aria-labelledby="landing-demo-title">
        <div class="container">
          <div class="card card-pad landing-demo-card" data-reveal>
            <div class="landing-demo-copy">
              <span class="kicker">Public demo</span>
              <h2 id="landing-demo-title">Look inside the investigator console</h2>
              <p>This deployment runs one shared viewer account, <span class="mono">${a.username}</span>. Its credentials are on the investigator sign-in page. Sign in to open and decrypt the cases assigned to it.</p>
              <p>The server locks the rest for that account: no password or profile change, no device sign-in keys, no key rotation, no sending messages, and no revealing burn-on-read messages. Every lock is enforced on the server, not only in the console.</p>
            </div>
            <div class="landing-demo-actions">
              <a class="btn btn-secondary" href="#/investigator/login">${c("key")} Open the demo sign-in</a>
            </div>
          </div>
        </div>
      </section>`:""}function ye(){let t=[{icon:"lock",term:"AES-256-GCM",text:"seals reports, messages and files"},{icon:"key",term:"Argon2id + HKDF-SHA-256",text:"stretches your case code, then derives keys"},{icon:"shield",term:"X-Wing (ML-KEM-768 + X25519)",text:"wraps each case key for the investigators"},{icon:"check",term:"ML-DSA-65 + Ed25519",text:"signs receipts and the organisation root"},{icon:"fingerprint",term:"SHA-256",text:"content addressing and integrity checks"},{icon:"flame",term:"Burn-on-read",text:"single-use messages consumed once"}];return n`
      <section class="facts-band" id="facts" aria-labelledby="landing-facts-title">
        <div class="container">
          <div class="facts-band-head" data-reveal>
            <h2 id="landing-facts-title">Built on standard primitives</h2>
            <a class="text-link" href="#/security">Full crypto details ${c("arrow")}</a>
          </div>
          <ul class="facts-row">
            ${t.map(a=>n`
              <li class="facts-item" data-reveal>
                <span class="facts-icon">${c(a.icon)}</span>
                <span class="facts-text"><strong>${a.term}</strong><span>${a.text}</span></span>
              </li>`)}
          </ul>
        </div>
      </section>`}function me(){let t=[{q:"Do I need an account to submit a report?",a:"No. VeilDrop does not create reporter accounts or ask for your name, email address or phone number. You receive a case ID and a 7-part case code when you submit the report."},{q:"What is a case code?",a:"A 7-part case code is created in your browser. Together with your case ID, it is the only way to reopen your case. VeilDrop does not store it and cannot reset it. Save both before you close the page."},{q:"Who can read my report?",a:"Your report, messages and files are encrypted on your device before upload. Only you, with your case ID and case code, or an investigator assigned to the case, can decrypt them. The server stores encrypted content and basic metadata such as file sizes and timestamps."},{q:"How long is my case kept?",a:"You choose 24 hours, 7 days, 30 days or 90 days, within the maximum this service allows. When the period ends, the case is marked expired and can no longer be opened. Encrypted data stays in storage; it is not deleted automatically."},{q:"How does burn-on-read work?",a:"You can mark the first message or a reply as burn-on-read. The other side can open it once. After the first open, the server marks it consumed and clears its encrypted content, so it cannot be read again. The message record stays in the database. It cannot be recalled or restored."},{q:"What can VeilDrop see?",a:"The server stores encrypted content, file sizes and types, timestamps, the retention date, the case ID and the category you choose. Connection metadata is visible to the hosting provider. See Plain limits above for the full list. Use Tor Browser if network-level identity matters to you; a VPN only moves trust to its provider."},{q:"Is VeilDrop independently audited?",a:"No independent third-party security audit has been completed yet. The security claims rest on the open source code, published test vectors and automated tests in the repository. That is useful evidence, but it is not the same as an independent audit."}];return n`
      <section class="section landing-faq" id="landing-faq" aria-labelledby="landing-faq-title">
        <div class="container">
          ${x("Questions","Common questions","Short answers. The full FAQ has more detail.","landing-faq-title")}
          <div class="landing-faq-list" data-landing-faq>
            ${t.map((a,e)=>n`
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
      </section>`}function ge(){return n`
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
      </section>`}function be(t){let a=t.querySelector("[data-landing-faq]");a&&a.querySelectorAll(".landing-faq-q").forEach(e=>{e.addEventListener("click",()=>{let s=e.getAttribute("aria-expanded")==="true",p=document.getElementById(e.getAttribute("aria-controls"));e.setAttribute("aria-expanded",String(!s)),p&&(p.hidden=s)})})}function J(t){t.innerHTML=m(A(n`
      <div class="landing-page">
        <div class="landing-first-screen">
          ${b()}
          ${B()}
        </div>
        ${R()}
        ${G()}
        ${j()}
        ${fe()}
        ${$()}
        ${he()}
        ${ye()}
        ${ve()}
        ${me()}
        ${ge()}
      </div>
    `,{active:"#/",landing:!0,minimalFooter:!0})),T(t),be(t),V(t)}function ee(t){let a=[{n:"01",icon:"edit",title:"Your browser encrypts",text:"Web Crypto derives keys and seals content with standard primitives before anything is uploaded."},{n:"02",icon:"lock",title:"The vault stores sealed bytes",text:"Encrypted reports, files, and envelopes are content-addressed and kept for the period you chose."},{n:"03",icon:"key",title:"Recipients unwrap locally",text:"Reporters and investigators decrypt only on their own devices, with keys that never reached the server."},{n:"04",icon:"check",title:"Everything is auditable",text:"Signed receipts and tamper-evident events let anyone check the trail end to end."}],e=[{icon:"lock",title:"Privacy by design",text:"If a feature can be built without collecting data, it is. Plaintext never touches the server."},{icon:"check",title:"Verifiable security",text:"Standard primitives, signed receipts, and an audit log you can check \u2014 not promises."},{icon:"users",title:"Accessible reporting",text:"No accounts, no onboarding, and no friction when someone needs to speak up."},{icon:"clock",title:"Limits you can read",text:"Retention you choose, burn-on-read replies, and a plain list of what VeilDrop cannot protect."}];t.innerHTML=m(A(n`
      <div class="public-page about-page">
        ${i("About VeilDrop","Confidential reporting, without the trust tax.","VeilDrop lets people speak up without handing over their identity, and lets reviewers prove that the materials they hold match what was submitted.",W("#/submit","Submit a confidential report","#/security","Read the security page"))}
        <section class="section section-tinted" aria-labelledby="about-why-title">
          <div class="container">
            ${C("Mission","Why VeilDrop exists","Most reporting channels ask you to trust the middleman. VeilDrop is built so you do not have to.","about-why-title")}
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
            ${C("By the numbers","Structural facts","Numbers that come from the design, not from marketing.","about-facts-title")}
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
            ${C("How it is built","Browser-first, server-minimal","The heavy work happens where only you can see it.","about-build-title")}
            <ol class="flow-grid">
              ${a.map((s,p)=>n`
                <li class="flow-step" data-reveal data-delay="${p*70}">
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
            ${C("Principles","What VeilDrop optimises for","Four principles guide every design decision.","about-principles-title")}
            ${l(e,4)}
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="about-creator-title">
          <div class="container">
            ${C("Creator","The person behind VeilDrop","This project was created and is maintained by Akash.","about-creator-title")}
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
    `,{active:"#/about"})),T(t)}function te(t){let a=[{icon:"lock",title:"AES-256-GCM",text:"Authenticated encryption for all content objects."},{icon:"key",title:"HKDF-SHA-256",text:"Derives the data key from your case code."},{icon:"shield",title:"HPKE \xB7 X25519 + ML-KEM-768",text:"Hybrid post-quantum HPKE wraps the data key for the case envelope."},{icon:"check",title:"Ed25519 + ML-DSA-65",text:"Dual signatures sign receipts and audit events for verification."},{icon:"fingerprint",title:"SHA-256",text:"Content addressing and integrity checks."},{icon:"flame",title:"Burn-on-read",text:"One-shot messages that expire after a single open."}],e=[{icon:"shield",title:"Server compromise",text:"An attacker who obtains the vault's database and disks gets ciphertext, sizes, and timestamps \u2014 nothing readable."},{icon:"users",title:"Insider access",text:"Operators never hold decryption keys. Recovery secrets exist only on the reporter's device."},{icon:"flame",title:"Retention after the fact",text:"Burn-on-read messages are removed from listings and their encrypted payload is cleared in one atomic operation. Expired cases stop being served; their encrypted data remains in storage."}],s=[{icon:"activity",title:"Tamper-evident audit log",text:"Every security event is hashed and signed. Any change to the log is detectable."},{icon:"check",title:"Signed receipts",text:"Submissions return a hybrid-signed receipt (Ed25519 + ML-DSA-65) binding you to the exact ciphertext stored."},{icon:"file",title:"Content-addressed evidence",text:"Files are stored by SHA-256 hash, so tampering or corruption is detectable."},{icon:"lock",title:"Row-level access control",text:"Case records are scoped to assigned investigators. Unassigned access is denied at the database layer."},{icon:"clock",title:"Auto-expiry sweep",text:"A scheduled job marks expired cases and revokes their envelopes so expired cases cannot be opened."},{icon:"flame",title:"Atomic burn",text:"Burn-on-read consumes under a row lock \u2014 concurrent attempts result in exactly one success."}];t.innerHTML=m(A(n`
      <div class="public-page security-page">
        ${i("Security","Zero-knowledge by construction.","What VeilDrop protects, how it protects it, and where the protection stops.",W("#/submit","Submit a confidential report","#threat-model","Read the threat model"))}
        <section class="section section-tinted" id="threat-model" aria-labelledby="sec-threat-title">
          <div class="container">
            ${C("Threat model","What VeilDrop defends against","The system is designed so that a compromise of the service does not reveal your content.","sec-threat-title")}
            ${l(e,3)}
            ${o("info","What encryption does not do",n`Client-side encryption protects <strong>content</strong>. Network metadata — your IP address, the timing and volume of traffic — stays visible to the hosting provider. Use a VPN or Tor for more anonymity. VeilDrop cannot hide the fact that someone connected.`)}
          </div>
        </section>
        <section class="section" aria-labelledby="sec-stack-title">
          <div class="container">
            ${C("Cryptographic stack","Standard primitives, open code","No custom algorithms. Each building block is a well-studied standard, and the code and test vectors live in the repository.","sec-stack-title")}
            ${l(a,3)}
            ${o("key","Key custody","Your case code derives the key that wraps your case data key. The vault stores only the wrapped key. Without your code, the case cannot be recovered \u2014 including by VeilDrop staff. There is no backdoor and no reset.")}
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="sec-harden-title">
          <div class="container">
            ${C("Operational hardening","Layers around the sealed core","Defense in depth so the ciphertext stays safe and the trail stays honest.","sec-harden-title")}
            ${l(s,3)}
          </div>
        </section>
        <section class="section" aria-labelledby="sec-check-title">
          <div class="container">
            ${C("What you can check","Trust from evidence, not quotes","Anyone can check these sources. Read them before you trust a claim on this site.","sec-check-title")}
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
              ${u()}
            </div>
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="sec-limits-title">
          <div class="container">
            ${C("Plain limits","What VeilDrop can and cannot see","Encryption has clear edges. Here is the honest version.","sec-limits-title")}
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
                  <li>Public TLS certificates still use classical signatures. Public certificate authorities do not issue post-quantum certificates yet.</li>
                  <li>The case category and priority are stored in plain text so cases can be routed and sorted.</li>
                  <li>A compromised device, browser extension, or malware can read what you type or see on screen.</li>
                  <li>Someone watching your screen, or a recipient who shares what you sent, is outside the threat model.</li>
                </ul>
              </article>
            </div>
          </div>
        </section>
        ${g()}
      </div>
    `,{active:"#/security"})),T(t)}function ae(t){let a=[{icon:"lock",title:"End-to-end encryption",text:"Reports, replies, and evidence are sealed with AES-256-GCM keys derived on your device. The server stores ciphertext."},{icon:"fingerprint",title:"No-account anonymity",text:"There is no profile, email, or password to compromise. A case ID and case code are the whole credential."},{icon:"flame",title:"Burn-on-read replies",text:"Mark messages to become unreadable after one open. Useful for sensitive one-time disclosures."},{icon:"file",title:"Sealed evidence vault",text:"Upload multiple files that are encrypted in your browser and decrypted only on download, on your device."},{icon:"check",title:"Verifiable receipts",text:"Each submission returns a signed receipt. Check it anytime to prove the vault holds exactly what you sent."},{icon:"clock",title:"Retention control",text:"Pick how long your case lives. When it expires, sealed materials stop being served."},{icon:"users",title:"Structured case conversations",text:"Return with your case ID to answer investigator questions without revealing who you are."},{icon:"activity",title:"Tamper-evident audit",text:"Investigator actions are logged and signed, giving administrators a trail they can check."},{icon:"shield",title:"Zero-knowledge storage",text:"The vault stores ciphertext, sizes, timestamps, and wrapped keys \u2014 nothing that can read your content."}];t.innerHTML=m(A(n`
      <div class="public-page features-page">
        ${i("Features","Encrypted before it leaves your device.","Reports, evidence, and replies stay sealed in the browser. These are the features that make that work.",W("#/submit","Submit a report","#/security","Read the security page"))}
        <section class="section section-tinted" aria-labelledby="feat-all-title">
          <div class="container">
            ${C("The full toolkit","Nine capabilities, one guarantee","All encryption happens in your browser with the Web Crypto API.","feat-all-title")}
            ${l(a,3)}
          </div>
        </section>
        <section class="section" aria-labelledby="feat-compare-title">
          <div class="container">
            ${C("Compare honestly","What VeilDrop is \u2014 and is not","Clarity beats marketing.","feat-compare-title")}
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
    `,{active:"#/features"})),T(t)}let ne=[{id:"privacy",label:"Privacy & anonymity"},{id:"access",label:"Access & credentials"},{id:"security",label:"Encryption & verification"},{id:"retention",label:"Retention & messages"}];function ie(t){let a=[{cat:"privacy",q:"Is my identity known to VeilDrop?",a:"No. VeilDrop creates no account and stores no name, email, or phone number. Your case ID and case code are generated on your device. VeilDrop cannot tie a report back to you. As with any website, your network metadata (IP address, timing) is visible to the hosting provider, so use a VPN or Tor for stronger anonymity."},{cat:"privacy",q:"Can anyone at VeilDrop read my report?",a:"No. Reports are encrypted in your browser before upload. The vault stores only ciphertext and a wrapped key. Your case code \u2014 which unwraps that key \u2014 exists only on your device. Staff, database administrators, and a fully compromised server still cannot read the content."},{cat:"access",q:"How do I get back into my case?",a:"You return with two things: the case ID and your case code. Enter both on the Access page and your browser re-derives the key to decrypt the case. Save them somewhere safe \u2014 VeilDrop cannot reset or recover either one."},{cat:"access",q:"What if I lose my case code?",a:"The case becomes unrecoverable. There is intentionally no backdoor: the vault cannot unwrap your case key without it. If you lose it, you can submit a new case."},{cat:"security",q:"Can I verify my receipt?",a:"Yes. Every submission returns a receipt with a hybrid Ed25519 + ML-DSA-65 signature. The receipt binds the case ID, the ciphertext hash, and a timestamp. Your browser recomputes the signed message and checks both signatures against the receipt keys pinned into the app, so you can confirm the vault holds exactly what you submitted. If a signature does not verify, the receipt is shown as failed rather than verified."},{cat:"security",q:"Who decrypts my evidence files?",a:"Only the holder of the case data key \u2014 you, and an investigator assigned to the case. Downloads fetch the sealed bytes and decrypt locally in the browser. The server never decrypts anything."},{cat:"security",q:"Is VeilDrop open source?",a:"Yes. The source code, test vectors, and automated tests are public in the repository under the MIT license. Anyone can read the protocol and check the claims. Code review is not the same as an independent security audit."},{cat:"retention",q:"What is burn-on-read?",a:"A message marked burn-on-read is delivered at most once. When it is opened, the server atomically marks it consumed and clears its encrypted payload, and removes it from listings. The message record stays in the database. A second attempt returns an error."},{cat:"retention",q:"What happens when my case expires?",a:"You choose the retention period when you submit. When it passes, a sweep marks the case expired, revokes its envelope, and the sealed materials stop being served. The encrypted rows and files still remain in storage; they are not deleted automatically."}];t.innerHTML=m(A(n`
      <div class="public-page faq-page">
        ${i("FAQ","Questions, answered honestly.","If your question is not here, use the contact page \u2014 or better, start a report and ask inside your case.")}
        <section class="section section-tinted" aria-labelledby="faq-topics-title">
          <div class="container narrow">
            ${C("Questions","Browse by topic","Pick a category, then open a question.","faq-topics-title")}
            <div class="faq-tabs" role="tablist" aria-label="FAQ categories" data-faq-tabs>
              ${ne.map((e,s)=>n`
                <button type="button" class="faq-tab" id="faq-tab-${e.id}" role="tab" aria-selected="${s===0?"true":"false"}" aria-controls="faq-panel-${e.id}" tabindex="${s===0?0:-1}">
                  ${e.label} <span class="count">${a.filter(p=>p.cat===e.id).length}</span>
                </button>`)}
            </div>
            <div class="faq-panels">
              ${ne.map((e,s)=>n`
                <div class="pub-faq-panel" id="faq-panel-${e.id}" role="tabpanel" aria-labelledby="faq-tab-${e.id}" ${s===0?"":m("hidden")}>
                  <div class="pub-faq-list">
                    ${a.filter(p=>p.cat===e.id).map((p,k)=>n`
                      <div class="pub-faq-item">
                        <h3 class="pub-faq-h">
                          <button type="button" class="faq-q pub-faq-q" id="faq-q-${e.id}-${k}" aria-expanded="false" aria-controls="faq-a-${e.id}-${k}">
                            <span class="pub-faq-text">${p.q}</span>
                            <span class="pub-faq-icon" aria-hidden="true">${c("plus")}</span>
                          </button>
                        </h3>
                        <div class="pub-faq-a" id="faq-a-${e.id}-${k}" role="region" aria-labelledby="faq-q-${e.id}-${k}" hidden>
                          <p>${p.a}</p>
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
    `,{active:"#/faq"})),T(t)}function se(t){t.innerHTML=m(A(n`
      <div class="public-page contact-page">
        ${i("Contact","Talk to the team.","Questions about deploying VeilDrop, a security disclosure, or press. For anything sensitive, use the encrypted report form.")}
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
                  ${d("VeilDrop deployment inquiry")}
                </article>
                <article class="card card-pad" data-reveal data-delay="80">
                  <h3>${c("shield")} Security disclosures</h3>
                  <p>Found a vulnerability? Please follow responsible disclosure — describe the issue without exposing live data.</p>
                  ${d("Security disclosure")}
                </article>
                <article class="card card-pad" data-reveal data-delay="160">
                  <h3>${c("activity")} Press and partners</h3>
                  <p>Media and partner inquiries are welcome. We respond to verified requests within a few business days.</p>
                  ${d("Press / partnership")}
                </article>
              </div>
            </div>
          </div>
        </section>
      </div>
    `,{active:"#/contact"})),T(t)}function oe(){let t=[],a=(e,s)=>{try{s(),t.push({name:e,ok:!0})}catch(p){t.push({name:e,ok:!1,err:p.message})}};return a("all six routes resolve to renderers",()=>{Object.values({"/":J,"/about":ee,"/security":te,"/features":ae,"/faq":ie,"/contact":se}).forEach(s=>{if(typeof s!="function")throw new Error("missing renderer")})}),a("PAGES lists all six public pages",()=>{if(r.length!==6)throw new Error("PAGES.length = "+r.length);if(!r.some(e=>e.href==="#/contact"))throw new Error("contact link missing")}),a("SiteShell mounts nav + footer landmarks",()=>{let e=A("<h1>probe</h1>",{active:"#/"});if(!e.includes('role="banner"'))throw new Error("missing banner");if(!e.includes('role="contentinfo"'))throw new Error("missing contentinfo");if(!e.includes("<h1>probe</h1>"))throw new Error("content not mounted")}),a("accordion / reveal / tabs helpers present",()=>{[Q,K,O,z,_].forEach(s=>{if(typeof s!="function")throw new Error("helper missing")})}),t}let re={renderHome:J,renderAbout:ee,renderSecurity:te,renderFeatures:ae,renderFaq:ie,renderContact:se,contactEmail:f,runSelfCheck:oe};if(h&&(h.VeilSite=re),typeof U<"u"&&U.exports&&(U.exports=re),typeof Z=="function"&&Z.main===U){let t=oe();t.forEach(e=>console.log((e.ok?"  ok  ":"  FAIL ")+e.name+(e.ok?"":" -> "+e.err)));let a=t.filter(e=>!e.ok);console.log(a.length?a.length+" site.js self-check failure(s)":"site.js self-check passed ("+t.length+" checks)"),process.exit(a.length?1:0)}})(typeof window<"u"?window:null)});var Be=de(ue());window.VeilTheme=(()=>{let h="veildrop-theme";function y(){return document.documentElement.getAttribute("data-theme")||"light"}function n(f){document.documentElement.setAttribute("data-theme",f);try{localStorage.setItem(h,f)}catch{}document.querySelectorAll("[data-theme-toggle]").forEach(v=>{v.setAttribute("aria-label",f==="dark"?"Switch to light mode":"Switch to dark mode"),window.VeilUI&&window.VeilUI.themeIcon&&(v.innerHTML=window.VeilUI.themeIcon(f))})}function m(){n(y()==="dark"?"light":"dark")}function c(){let f=document.querySelector(".demo-notice"),v=()=>{let w=0;if(f&&!f.hidden){let S=f.getBoundingClientRect();w=Math.max(0,Math.round(Math.min(S.height,S.bottom)))}document.documentElement.style.setProperty("--notice-height",w+"px")};if(!f){v();return}let d="veildrop-demo-notice";try{if(sessionStorage.getItem(d)==="dismissed"){f.hidden=!0,v();return}}catch{}let q=f.querySelector(".container")||f,A=document.createElement("button");A.type="button",A.className="demo-notice-dismiss",A.setAttribute("aria-label","Dismiss demo notice"),A.innerHTML='<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',A.addEventListener("click",()=>{f.hidden=!0,v();try{sessionStorage.setItem(d,"dismissed")}catch{}}),q.appendChild(A),v(),window.addEventListener("resize",v),window.addEventListener("scroll",v,{passive:!0}),document.fonts&&document.fonts.ready&&document.fonts.ready.then(v)}function r(){c();let f=null;try{f=localStorage.getItem(h)}catch{}let v=f||(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");n(v),window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").addEventListener("change",d=>{let q=null;try{q=localStorage.getItem(h)}catch{}q||n(d.matches?"dark":"light")}),document.addEventListener("click",d=>{d.target.closest("[data-theme-toggle]")&&(d.preventDefault(),m())})}return{init:r,current:y,apply:n,toggle:m}})();window.VeilUI=(()=>{let h={check:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',alert:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',copy:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',shield:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',key:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',lock:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',search:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',x:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',arrow:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',eye:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',eyeOff:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',flame:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',file:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',trash:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',clock:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',users:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',activity:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',settings:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',fingerprint:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 11c0 5 0 8 0 10"/><path d="M17.5 8.5A8 8 0 0 1 18 12"/><path d="M7.5 8.5A8 8 0 0 0 7 12"/><path d="M12 2a7.99 7.99 0 0 0-6.76 3.5"/><path d="M20 12a7.9 7.9 0 0 0-1.1-4"/><path d="M4 12a7.9 7.9 0 0 0 .9-3.6"/></svg>',plus:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',edit:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>',menu:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',sun:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',moon:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',info:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',download:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',print:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',folder:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',bell:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',logout:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',userX:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="23" y2="14"/><line x1="23" y1="8" x2="17" y2="14"/></svg>'};function y(i){return h[i]||""}let n=[];document.addEventListener("keydown",i=>{i.key==="Escape"&&(n.length?(i.preventDefault(),n[n.length-1]()):document.querySelectorAll(".toast-root .toast").forEach(d))});function m(){for(;n.length;)n.pop()()}function c(i){return y(i==="dark"?"sun":"moon")}function r(i){return String(i??"").replace(/[&<>"']/g,l=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[l])}let f={success:"check",error:"alert",info:"info",warning:"alert",neutral:"info"};function v(i,l="success",o=""){let u=document.querySelector(".toast-root");u||(u=document.createElement("div"),u.className="toast-root",document.body.appendChild(u));let g=document.createElement("div"),x=f[l]?l:"info";return g.className=`toast toast-${x}`,g.setAttribute("role","status"),g.innerHTML=`
      <span class="toast-icon">${y(f[x]||"check")}</span>
      <span class="toast-message">${o?`<strong>${r(o)}</strong> `:""}${r(i)}</span>
      <button class="btn-icon sm" aria-label="Dismiss">${y("x")}</button>`,g.querySelector(".btn-icon").addEventListener("click",()=>d(g)),u.appendChild(g),requestAnimationFrame(()=>g.classList.add("show")),setTimeout(()=>d(g),4600),g}function d(i){i.classList.remove("show"),setTimeout(()=>i.remove(),240)}function q(i){i.addEventListener("keydown",l=>{if(l.key!=="Tab")return;let o=Array.from(i.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(x=>x.offsetParent!==null);if(!o.length)return;let u=o[0],g=o[o.length-1];l.shiftKey&&(document.activeElement===u||!i.contains(document.activeElement))?(l.preventDefault(),g.focus()):!l.shiftKey&&(document.activeElement===g||!i.contains(document.activeElement))&&(l.preventDefault(),u.focus())})}function A(i){let l=document.activeElement,o=document.createElement("div");o.className="overlay",o.setAttribute("role","dialog"),o.setAttribute("aria-modal","true"),o.innerHTML=`<div class="dialog">${i}</div>`;let g=o.querySelector(".dialog").querySelector("h2, h3");g?(g.id=g.id||"dlg-title-"+Math.random().toString(36).slice(2,8),o.setAttribute("aria-labelledby",g.id)):o.setAttribute("aria-label","Dialog"),document.body.appendChild(o),q(o),requestAnimationFrame(()=>{o.classList.add("open");let b=o.querySelector('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');b&&b.focus()});let x=b=>{let B=n.indexOf(x);B!==-1&&n.splice(B,1),o.classList.remove("open"),setTimeout(()=>{o.remove(),l&&l.focus&&l.focus()},200)};return o.addEventListener("click",b=>{b.target===o&&x(document.activeElement)}),o.addEventListener("click",b=>{b.target.closest("[data-dlg-close]")&&x(document.activeElement)}),o.addEventListener("keydown",b=>{b.key==="Escape"&&(b.preventDefault(),x(document.activeElement))}),n.push(x),{overlay:o,close:x}}function w(i,{onClose:l}={}){let o=document.activeElement,u=document.createElement("div");u.className="drawer",u.setAttribute("role","dialog"),u.setAttribute("aria-modal","true"),u.innerHTML=`<div class="drawer-panel">${i}</div>`;let g=u.querySelector("h2, h3");g?(g.id=g.id||"drawer-title-"+Math.random().toString(36).slice(2,8),u.setAttribute("aria-labelledby",g.id)):u.setAttribute("aria-label","Panel"),document.body.appendChild(u),q(u),requestAnimationFrame(()=>{u.classList.add("open");let b=u.querySelector('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');b&&b.focus()});let x=()=>{let b=n.indexOf(x);b!==-1&&n.splice(b,1),u.classList.remove("open"),setTimeout(()=>{u.remove(),o&&o.focus&&o.focus(),l&&l()},220)};return u.addEventListener("click",b=>{b.target===u&&x()}),u.addEventListener("keydown",b=>{b.key==="Escape"&&(b.preventDefault(),x())}),n.push(x),{drawer:u,close:x}}function S(i,{placeholder:l="Type a command or search\u2026"}={}){let o=document.activeElement,u=document.createElement("div");u.className="palette",u.setAttribute("role","dialog"),u.setAttribute("aria-modal","true"),u.innerHTML=`
      <div class="palette-box">
        <div class="palette-input">
          ${y("search")}
          <input type="text" class="input" placeholder="${r(l)}" aria-label="Command palette" spellcheck="false" />
        </div>
        <div class="palette-list" role="listbox"></div>
        <div class="palette-foot">
          <span class="kbd">\u2191</span><span class="kbd">\u2193</span> navigate \xB7 <span class="kbd">\u21B5</span> open \xB7 <span class="kbd">esc</span> close
        </div>
      </div>`,u.setAttribute("aria-label","Command palette"),document.body.appendChild(u),q(u),requestAnimationFrame(()=>u.classList.add("open"));let g=u.querySelector("input"),x=u.querySelector(".palette-list"),b=0,B=i.slice(),R=()=>{x.innerHTML=B.map(($,V)=>`
        <button class="palette-item ${V===b?"active":""}" role="option" data-i="${V}">
          <span class="palette-item-icon">${y($.icon||"file")}</span>
          <span class="palette-item-label">${r($.label)}</span>
          ${$.hint?`<span class="palette-item-hint">${r($.hint)}</span>`:""}
        </button>`).join("")||'<div class="palette-empty">No matches</div>',x.querySelectorAll(".palette-item").forEach($=>$.addEventListener("mousemove",()=>{b=Number($.dataset.i),R()})),x.querySelectorAll(".palette-item").forEach($=>$.addEventListener("click",()=>G(Number($.dataset.i))))},G=$=>{let V=B[$];V&&(j(),typeof V.run=="function"?V.run():V.href&&(window.location.hash=V.href))},j=()=>{let $=n.indexOf(j);$!==-1&&n.splice($,1),u.classList.remove("open"),setTimeout(()=>{u.remove(),o&&o.focus&&o.focus()},150)};g.addEventListener("input",()=>{let $=g.value.trim().toLowerCase();B=i.filter(V=>V.label.toLowerCase().includes($)||(V.hint||"").toLowerCase().includes($)),b=0,R()}),g.addEventListener("keydown",$=>{$.key==="ArrowDown"?($.preventDefault(),b=Math.min(b+1,B.length-1),R()):$.key==="ArrowUp"?($.preventDefault(),b=Math.max(b-1,0),R()):$.key==="Enter"?($.preventDefault(),G(b)):$.key==="Escape"&&($.preventDefault(),j())}),u.addEventListener("click",$=>{$.target===u&&j()}),R(),requestAnimationFrame(()=>g.focus()),n.push(j)}function T(i){return navigator.clipboard.writeText(i).then(()=>{v("Copied to clipboard.")},()=>{v("Clipboard unavailable \u2014 copy manually.","error")})}function D(i){i.addEventListener("click",l=>{let o=l.target.closest("[data-copy]");o&&(l.preventDefault(),T(o.getAttribute("data-copy")))})}function M(i=3){let l="";for(let o=0;o<i;o++)l+=`<div class="skeleton skeleton-line${o===i-1?" skeleton-line-last":""}"></div>`;return l}function H(i,l){i&&(l?(i.setAttribute("data-loading","true"),i.disabled=!0):(i.removeAttribute("data-loading"),i.disabled=!1))}function P(i=document){i.querySelectorAll("[data-secret-toggle]").forEach(l=>{let o=document.getElementById(l.getAttribute("data-secret-toggle"));o&&l.addEventListener("click",()=>{let u=o.type==="password";o.type=u?"text":"password",l.innerHTML=u?h.eye:h.eyeOff})})}function I(i){return new Date(i).toLocaleDateString(void 0,{year:"numeric",month:"short",day:"numeric"})}function O(i){let l=new Date(i);return`${I(i)} \xB7 ${l.toLocaleTimeString(void 0,{hour:"numeric",minute:"2-digit"})}`}function z(i){let l=Date.now()-new Date(i).getTime(),o=l<0,u=Math.floor(Math.abs(l)/6e4);if(u<1)return o?"in a moment":"just now";let g;if(u<60)g=`${u}m`;else{let x=Math.floor(u/60);if(x<24)g=`${x}h`;else{let b=Math.floor(x/24);if(b>=7)return I(i);g=`${b}d`}}return o?`in ${g}`:`${g} ago`}function K(i){let l=new Date;return l.setDate(l.getDate()+i),l}function _(){P(),D(document),document.querySelectorAll("[data-dialog]").forEach(i=>{i.addEventListener("click",l=>{l.preventDefault();let o=window[i.getAttribute("data-dialog")];typeof o=="function"&&o()})})}function Q(i){return y(i)}function C(i,l){typeof location<"u"&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&typeof console<"u"&&console.debug("[veildrop] error detail:",i);let o=i&&i.status;return o?o===400||o===422?"Some details are not valid. Check the form and try again.":o===401?"Sign in again to continue.":o===403?"You do not have access to do that.":o===404?"That item was not found. It may have expired.":o===409?"This action was already done.":o===429?"Too many attempts. Wait a moment and try again.":o>=500?"The vault had a problem. Try again in a moment.":l||"Something went wrong. Try again.":"The vault is unreachable. Check your connection and try again."}function W(){let i=document.querySelector(".net-banner");i||(i=document.createElement("div"),i.className="net-banner",i.setAttribute("role","status"),i.setAttribute("aria-live","polite"),i.hidden=!0,i.innerHTML=`${y("alert")}<span>You are offline. Changes cannot be saved until the connection returns.</span><button class="btn" type="button" data-net-retry>Retry</button>`,document.body.appendChild(i));let l=()=>{let o=typeof navigator<"u"&&navigator.onLine===!1;return i.hidden=!o,!o};i.querySelector("[data-net-retry]").addEventListener("click",()=>{l()?v("You are back online.","success"):v("Still offline. Check your connection and try again.","warning")}),window.addEventListener("offline",()=>{i.hidden=!1}),window.addEventListener("online",()=>{i.hidden=!0,v("You are back online.","success")}),l()}return typeof document<"u"&&document.body&&W(),{icon:y,themeIcon:c,esc:r,toast:v,dismiss:d,openDialog:A,openDrawer:w,openPalette:S,closeAllModals:m,copy:T,copyAttr:D,skeleton:M,setLoading:H,secretToggles:P,formatDate:I,formatDateTime:O,timeAgo:z,relativeDate:K,initStatic:_,errText:C,icons:h,iconSvg:Q}})();var Re=de(pe());window.VeilRouter=(()=>{let h={};function y(w){let S=(w||"").replace(/^#/,"")||"/";return S!=="/"&&S.endsWith("/")&&(S=S.slice(0,-1)),S}function n(w,S){h[w]=S}function m(w){for(let[T,D]of Object.entries(h))if(T===w)return{handler:D,params:{}};let S=w.split("/").filter(Boolean);for(let[T,D]of Object.entries(h)){if(!T.includes(":"))continue;let M=T.split("/").filter(Boolean);if(M.length!==S.length)continue;let H={},P=!0;for(let I=0;I<M.length;I++)if(M[I].startsWith(":"))H[M[I].slice(1)]=decodeURIComponent(S[I]);else if(M[I]!==S[I]){P=!1;break}if(P)return{handler:D,params:H}}return null}function c(w){window.location.hash=w}function r(){let w=document.getElementById("app"),S=document.getElementById("scroller");S?S.scrollTo({top:0}):w&&w.scrollTo({top:0}),window.scrollTo({top:0})}function f(){return y(window.location.hash)}function v(w){let S=w.indexOf("?");if(S<0)return{path:w,query:{}};let T={};return new URLSearchParams(w.slice(S+1)).forEach((D,M)=>{T[M]=D}),{path:w.slice(0,S),query:T}}function d(){let{path:w,query:S}=v(f()),T=m(w),D=document.getElementById("app");if(D){if(!T){D.innerHTML=`
        <main class="site-main" id="main" tabindex="-1">
          <section class="empty" role="alert">
            <div class="empty-icon">${window.VeilUI.icon("alert")}</div>
            <h3>Page not found</h3>
            <p>That address doesn't match any VeilDrop page.</p>
            <button class="btn btn-primary" data-go="/">Back to home</button>
          </section>
        </main>`;return}r(),window.VeilUI&&window.VeilUI.closeAllModals&&window.VeilUI.closeAllModals(),T.handler(D,Object.assign({},T.params,{query:S}))}}function q(){window.addEventListener("hashchange",d),window.location.hash||(window.location.hash="#/"),d()}function A(w){return h=w||{},{register:n,navigate:c,match:m,resolve:d,start:q,current:f}}return{init:A}})();(function(){window.VeilTheme.init(),document.addEventListener("click",r=>{let f=r.target.closest("a.skip-link");if(f){let d=document.querySelector(f.getAttribute("href"));d&&(r.preventDefault(),d.focus(),d.scrollIntoView({block:"start"}));return}let v=r.target.closest("[data-go]");v&&!v.closest("a")&&(r.preventDefault(),window.location.hash=v.dataset.go)});function h(r){let{html:f,raw:v}=window.VeilHTML;r.innerHTML=f`
      <main class="site-main" id="main" tabindex="-1">
        <section class="empty" role="alert">
          <div class="empty-icon">${v(window.VeilUI.icon("alert"))}</div>
          <h2>This page could not load</h2>
          <p>Check your connection and try again.</p>
          <button class="btn btn-primary" data-go="/">Back to home</button>
        </section>
      </main>`}function y(r,f){let v=window.VeilRouteBundles&&window.VeilRouteBundles[r];return typeof v!="function"?Promise.resolve(h(f.el)):v().then(()=>{let d=r==="reporter"?window.VeilReporter:window.VeilInvestigator;if(!d||typeof d[f.method]!="function")throw new Error("route module missing");return d[f.method](...f.args)}).catch(()=>h(f.el))}let n=(r,...f)=>(v,d)=>y("reporter",{el:v,method:r,args:r==="renderAccess"?[v,d]:[v]}),m=(r,...f)=>(v,d)=>y("investigator",{el:v,method:r,args:r==="renderShell"?f[0]==="case"?[v,"case",d]:[v,f[0]]:[v]}),c=window.VeilRouter.init({"/":r=>window.VeilSite.renderHome(r),"/about":r=>window.VeilSite.renderAbout(r),"/security":r=>window.VeilSite.renderSecurity(r),"/features":r=>window.VeilSite.renderFeatures(r),"/faq":r=>window.VeilSite.renderFaq(r),"/contact":r=>window.VeilSite.renderContact(r),"/submit":n("renderSubmit"),"/case":n("renderReporterCase"),"/access":n("renderAccess"),"/investigator/login":m("renderLogin"),"/register":(r,f)=>y("investigator",{el:r,method:"renderRegister",args:[r,f]}),"/investigator/overview":m("renderShell","overview"),"/investigator/cases":m("renderShell","cases"),"/investigator/critical":m("renderShell","critical"),"/investigator/security":m("renderShell","security"),"/investigator/audit":m("renderShell","audit"),"/investigator/settings":m("renderShell","settings"),"/investigator/case/:id":m("renderShell","case")});document.addEventListener("keydown",r=>{(r.metaKey||r.ctrlKey)&&r.key.toLowerCase()==="k"&&(r.preventDefault(),window.VeilUI.openPalette([{label:"Home",hint:"Reporter landing",href:"/",icon:"shield"},{label:"Submit a report",hint:"Start the wizard",href:"/submit",icon:"plus"},{label:"Access a case",hint:"Enter case ID + secret",href:"/access",icon:"key"},{label:"Investigator overview",hint:"Dashboards",href:"/investigator/overview",icon:"activity"},{label:"All cases",hint:"List, filter, sort",href:"/investigator/cases",icon:"file"},{label:"Needs attention",hint:"Awaiting action or expiring soon",href:"/investigator/critical",icon:"flame"},{label:"Security center",hint:"Posture and policies",href:"/investigator/security",icon:"shield"},{label:"Audit log",hint:"Tamper-evident events",href:"/investigator/audit",icon:"clock"},{label:"Settings",hint:"Profile and preferences",href:"/investigator/settings",icon:"settings"}],{placeholder:"Jump to a page\u2026"}))}),fetch("/api/v1/config",{headers:{Accept:"application/json"}}).then(r=>r.ok?r.json():{}).catch(()=>({})).then(r=>{window.VeilConfig={contactEmail:r.contact_email||"",hostingProviders:r.hosting_providers||"",quickExitUrl:r.quick_exit_url||"",maxFilesPerCase:Number(r.max_files_per_case)||0,maxUploadSize:Number(r.max_upload_size)||0,demoViewer:r.demo_viewer||null,registrationMode:r.registration_mode||"invite"}}).finally(()=>c.start())})();})();
