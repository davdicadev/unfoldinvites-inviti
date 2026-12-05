var Tt=Object.defineProperty;var N=(e,t)=>{for(var a in t)Tt(e,a,{get:t[a],enumerable:!0})};function je(e,t,a,n){return new Intl.DateTimeFormat(t,{timeZone:n,...a}).formatToParts(e)}function ne(e,t){return e.find(a=>a.type===t)?.value??""}function He(e,t){return e&&e.charAt(0).toLocaleUpperCase(t)+e.slice(1)}function Qe(e,t){return{dateLong(a){let n=new Date(a),r=new Intl.DateTimeFormat(e,{timeZone:t,weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(n);return He(r,e)},dayMonth(a){let n=new Date(a),r=new Intl.DateTimeFormat(e,{timeZone:t,weekday:"long",day:"numeric",month:"long"}).format(n);return He(r,e)},weekdayDay(a){return this.dayMonth(a)},dayMonthYear(a){let n=new Date(a);return new Intl.DateTimeFormat(e,{timeZone:t,day:"numeric",month:"long",year:"numeric"}).format(n)},dateNumeric(a,n=" \xB7 "){let r=je(new Date(a),e,{day:"2-digit",month:"2-digit",year:"numeric"},t);return[ne(r,"day"),ne(r,"month"),ne(r,"year")].join(n)},time(a){let n=je(new Date(a),e,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"},t);return`${ne(n,"hour")}:${ne(n,"minute")}`}}}function $e(e,t=Date.now()){let a=Math.max(0,Math.floor((new Date(e).getTime()-t)/1e3)),n=Math.floor(a/86400);a-=n*86400;let r=Math.floor(a/3600);a-=r*3600;let o=Math.floor(a/60),i=a-o*60;return{days:n,hours:r,minutes:o,seconds:i,done:new Date(e).getTime()<=t}}var Ue=e=>String(e).padStart(2,"0");function We(e,t){let a=e.meta?.lang||"it",n=Qe(a,e.meta?.timeZone||"Europe/Rome");function r(i,l={}){let d=t[i];if(d==null&&"count"in l){let y=new Intl.PluralRules(a).select(l.count);d=t[`${i}.${y}`]??t[`${i}.other`]}return d==null?(console.warn(`[i18n] chiave mancante: ${i}`),i):d.replace(/\{(\w+)\}/g,(y,h)=>l[h]??`{${h}}`)}let o=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;return{content:e,strings:t,locale:a,fmt:n,t:r,reducedMotion:o}}var Ye=Symbol("raw");function O(e){return{[Ye]:!0,value:String(e??"")}}function Ge(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function we(e){return e==null||e===!1||e===!0?"":Array.isArray(e)?e.map(we).join(""):typeof e=="object"&&e[Ye]?e.value:Ge(e)}function s(e,...t){let a=e[0];for(let n=0;n<t.length;n+=1)a+=we(t[n])+e[n+1];return O(a)}function V(e){return we(e)}function U(e){return O(String(e??"").split(`
`).map(Ge).join("<br>"))}var Dt="M48.2,0.0 Q48.6,6.9 45.3,13.3 Q45.1,20.8 41.5,26.6 Q37.8,32.6 31.2,36.0 Q26.3,40.9 19.5,42.7 Q13.8,47.6 7.0,48.8 Q-0.3,52.6 -7.5,52.4 Q-15.2,51.9 -21.6,47.4 Q-28.9,45.0 -34.0,39.2 Q-38.7,33.9 -40.4,26.0 Q-46.1,20.9 -48.2,14.2 Q-50.3,7.4 -48.4,0.0 Q-49.0,-7.0 -45.8,-13.4 Q-44.5,-20.3 -39.7,-25.5 Q-37.0,-32.1 -31.4,-36.3 Q-27.8,-43.9 -22.0,-48.2 Q-15.3,-52.0 -7.4,-51.8 Q-0.0,-53.8 7.4,-51.6 Q15.1,-51.5 21.6,-47.4 Q27.6,-43.5 31.3,-36.2 Q37.6,-32.5 40.9,-26.3 Q46.7,-21.1 48.8,-14.3 Q50.4,-7.5 48.2,0.0 Z",an=`
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="g-seal" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#E3D3BA"/><stop offset="0.55" stop-color="#C2A988"/><stop offset="1" stop-color="#9C8263"/>
    </radialGradient>
    <radialGradient id="g-seal-pearl" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#FBF7F1"/><stop offset="0.5" stop-color="#EFE6DA"/><stop offset="1" stop-color="#CDBFAD"/>
    </radialGradient>
    <path id="p-seal-edge" d="${Dt}"/>
    <!-- Ceralacca: rilievo lucido dai bordi e grana della cera -->
    <filter id="f-wax" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="dome"/>
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.7 -0.7 -0.7 0 1.65" result="ink"/>
      <feGaussianBlur in="ink" stdDeviation="0.7" result="inkSoft"/>
      <feComposite in="dome" in2="inkSoft" operator="arithmetic" k1="0" k2="1" k3="-0.55" k4="0" result="bump"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" result="noise"/>
      <feComposite in="noise" in2="bump" operator="arithmetic" k1="0" k2="0.045" k3="1" k4="0" result="bumpy"/>
      <feSpecularLighting in="bumpy" surfaceScale="2.4" specularConstant="0.75" specularExponent="22" lighting-color="#FFF6E8" result="spec">
        <feDistantLight azimuth="235" elevation="48"/>
      </feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="shine"/>
      <feDiffuseLighting in="bumpy" surfaceScale="2" diffuseConstant="1.08" lighting-color="#FFF1DC" result="shade">
        <feDistantLight azimuth="235" elevation="55"/>
      </feDiffuseLighting>
      <feComposite in="SourceGraphic" in2="shade" operator="arithmetic" k1="1.05" k2="0" k3="0" k4="0" result="lit"/>
      <feComposite in="lit" in2="shine" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" result="waxy"/>
      <feComposite in="waxy" in2="SourceAlpha" operator="in"/>
    </filter>
    <path id="p-heart" d="M0,16 C-22,2 -20,-16 -9,-16 C-4,-16 -1,-12 0,-9 C1,-12 4,-16 9,-16 C20,-16 22,2 0,16 Z"/>
  </defs>



  <symbol id="o-leaves" viewBox="0 0 140 18">
    <path d="M4 9h48M88 9h48" stroke="#C5B399" stroke-width="0.9" fill="none"/>
    <g fill="none" stroke="#B9A688" stroke-width="1">
      <path d="M70 3c4 3 4 9 0 12c-4-3-4-9 0-12z"/>
      <path d="M58 9c4-3 8-3 12 0c-4 3-8 3-12 0z"/>
      <path d="M82 9c-4-3-8-3-12 0c4 3 8 3 12 0z"/>
    </g>
  </symbol>

  <symbol id="o-flower5" viewBox="-10 -10 20 20">
    <ellipse cx="0" cy="-5" rx="3.5" ry="5"/>
    <ellipse cx="0" cy="-5" rx="3.5" ry="5" transform="rotate(72)"/>
    <ellipse cx="0" cy="-5" rx="3.5" ry="5" transform="rotate(144)"/>
    <ellipse cx="0" cy="-5" rx="3.5" ry="5" transform="rotate(216)"/>
    <ellipse cx="0" cy="-5" rx="3.5" ry="5" transform="rotate(288)"/>
  </symbol>

  <symbol id="o-blossom" viewBox="-32 -22 64 40">
    <path d="M-6,4 C-18,0 -28,4 -30,12 C-20,14 -10,12 -6,4 Z"/>
    <path d="M6,4 C18,0 28,4 30,12 C20,14 10,12 6,4 Z"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(60)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(120)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(180)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(240)"/>
    <ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(300)"/>
    <circle r="4" fill="#D8CAB5"/>
  </symbol>

  <symbol id="o-sparkle" viewBox="-12 -12 24 24">
    <path d="M0,-9 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 l9,-3 z" transform="translate(0,-3)"/>
  </symbol>

  <symbol id="o-petal" viewBox="0 0 28 16">
    <path d="M2,8 c8,-10 22,-8 24,4 c-6,10 -20,10 -24,-4z"/>
  </symbol>

  <!-- Icone a tratto (24\xD724, stroke = currentColor) -->
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></symbol>
  <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14" rx="1.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></symbol>
  <symbol id="i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></symbol>
  <symbol id="i-external" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></symbol>
  <symbol id="i-hand" viewBox="0 0 24 24"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14.6a1.5 1.5 0 0 1 2.4-1.8L9 15"/></symbol>
  <symbol id="i-bed" viewBox="0 0 24 24"><path d="M3 19V7M3 13h18v6M21 19v-4a3 3 0 0 0-3-3h-7v1"/><circle cx="7" cy="10.5" r="1.8"/></symbol>
  <symbol id="i-car" viewBox="0 0 24 24"><path d="M5 16V8a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v8z"/><path d="M5 12h14M8 20l1.5-4M16 20l-1.5-4"/><circle cx="8.5" cy="14" r=".6"/><circle cx="15.5" cy="14" r=".6"/></symbol>
  <symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.5"/></symbol>
  <symbol id="i-arrow-down" viewBox="0 0 16 26"><path d="M8 2v20"/><path d="M3 17l5 5 5-5"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-prev" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
  <symbol id="i-next" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
  <symbol id="i-mail" viewBox="0 0 18 14"><path d="M1 1h16v12H1z"/><path d="M1 1l8 6 8-6"/></symbol>
  <symbol id="i-speaker-off" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></symbol>
</svg>`;function re(e,t=16,{strokeWidth:a=1.5,cls:n=""}={}){let[r,o]=Array.isArray(t)?t:[t,t];return O(`<svg class="icon ${n}" width="${r}" height="${o}" fill="none" stroke="currentColor" stroke-width="${a}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-${e}"/></svg>`)}var Ze="unfold:music",It=.6;function Ft(){try{return sessionStorage.getItem(Ze)}catch{return null}}function Xe(e){try{sessionStorage.setItem(Ze,e)}catch{}}function Je(e,{buttonInner:t}={}){let a=e.content.music?.src;if(!a)return null;let n=null,r=null,o=null,i=!1,l=!1,d=null,y=()=>{if(n)return;n=new Audio,n.src=a,n.loop=!0,n.preload="auto",n.setAttribute("playsinline","");let p=window.AudioContext||window.webkitAudioContext;if(p)try{r=new p,o=r.createGain(),o.gain.value=0,r.createMediaElementSource(n).connect(o).connect(r.destination)}catch{r=null,o=null}o||(n.volume=0)},h=(p,E,_=0)=>{if(o&&r){let C=r.currentTime+_/1e3;o.gain.cancelScheduledValues(r.currentTime),o.gain.setValueAtTime(o.gain.value,r.currentTime),o.gain.setValueAtTime(o.gain.value,C),o.gain.linearRampToValueAtTime(p,C+E/1e3)}else if(n){let C=performance.now()+_,u=n.volume,f=A=>{let T=Math.min(1,Math.max(0,(A-C)/E));try{n.volume=u+(p-u)*T}catch{}T<1&&requestAnimationFrame(f)};requestAnimationFrame(f)}},x=()=>{d&&(d.dataset.playing=String(i),d.setAttribute("aria-pressed",String(i)),d.setAttribute("aria-label",e.t(i?"music.pause":"music.play")))},c=({delay:p=0,fade:E=2e3}={})=>{y(),r?.resume?.();let _=n.play();i=!0,x(),h(It,E,p),_?.catch?.(()=>{i=!1,x()})},v=(p=300)=>{!n||!i||(i=!1,x(),h(0,p),setTimeout(()=>{i||n.pause()},p+20))},S=p=>{p.insertAdjacentHTML("beforeend",V(s`<button type="button" class="music" data-playing="false" aria-pressed="false" aria-label="${e.t("music.play")}">
      ${t?O(t):s`<span class="music__bars" aria-hidden="true"><span></span><span></span><span></span></span>
      ${re("speaker-off",18,{cls:"music__off"})}`}
    </button>`)),d=p.querySelector(".music"),d.addEventListener("click",()=>{i?(v(),Xe("off")):(c({fade:600}),Xe("on"))}),Rt(d),x()};return document.addEventListener("visibilitychange",()=>{document.hidden?(l=i,i&&(i=!1,n?.pause(),x())):l&&(l=!1,r?.resume?.(),n?.play().then(()=>{i=!0,x()}).catch(()=>{}))}),{onEnvelopeTap(){Ft()!=="off"&&c({delay:500,fade:2e3})},mountButton:S,get playing(){return i}}}function Rt(e){let t=[],a=0,n=()=>{t=[...document.querySelectorAll(".tone-dark")].map(l=>{let d=l.getBoundingClientRect();return[d.top+scrollY,d.bottom+scrollY]})},r=()=>{a=0;let l=e.getBoundingClientRect(),d=l.top+l.height/2+scrollY;e.classList.toggle("music--on-dark",t.some(([y,h])=>d>=y&&d<=h))},o=()=>{a||(a=requestAnimationFrame(r))};addEventListener("scroll",o,{passive:!0});let i=document.getElementById("invito");i&&"ResizeObserver"in window?new ResizeObserver(()=>{n(),o()}).observe(i):addEventListener("resize",()=>{n(),o()}),n(),o()}var Nt=`
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></symbol>
  <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14" rx="1.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></symbol>
  <symbol id="i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></symbol>
  <symbol id="i-external" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></symbol>
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-hand" viewBox="0 0 24 24"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14.6a1.5 1.5 0 0 1 2.4-1.8L9 15"/></symbol>
  <symbol id="i-bed" viewBox="0 0 24 24"><path d="M3 19V7M3 13h18v6M21 19v-4a3 3 0 0 0-3-3h-7v1"/><circle cx="7" cy="10.5" r="1.8"/></symbol>
  <symbol id="i-car" viewBox="0 0 24 24"><path d="M3 17h18M5 17l1.6-5.2A2 2 0 0 1 8.5 10.4h7a2 2 0 0 1 1.9 1.4L19 17"/><path d="M4 17c1.5 2.2 4 2.2 5.5 0c1.5 2.2 4 2.2 5.5 0c1.5 2.2 4 2.2 5.5 0" stroke-width="1.2"/><path d="M12 10.4V5l4 3"/></symbol>
  <symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></symbol>
  <symbol id="i-arrow-down" viewBox="0 0 16 26"><path d="M8 2v20"/><path d="M3 17l5 5 5-5"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-prev" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
  <symbol id="i-next" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-minus" viewBox="0 0 24 24"><path d="M5 12h14"/></symbol>
  <symbol id="i-send" viewBox="0 0 24 24"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z"/></symbol>
  <symbol id="i-edit" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></symbol>
  <symbol id="i-replay" viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></symbol>
  <symbol id="i-speaker-on" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></symbol>
  <symbol id="i-speaker-off" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></symbol>
  <symbol id="s-limone" viewBox="0 0 120 16"><path d="M4 8h40M76 8h40" stroke="#C9B48E" stroke-width="1"/><ellipse cx="60" cy="8" rx="7" ry="5" fill="#F0C23B" stroke="#B8901E" stroke-width="0.8"/><path d="M52 8c-4-4-9-4-12 0c3 3 8 3 12 0z" fill="#3E6A3A"/></symbol>
</svg>`;function Ke(e=document){if(e.getElementById("unfold-sprite"))return;let t=e.createElement("div");t.id="unfold-sprite",t.innerHTML=Nt,e.body.prepend(t)}function w(e,t=16,{strokeWidth:a=1.5,cls:n=""}={}){return O(`<svg class="icon ${n}" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="${a}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-${e}"/></svg>`)}var W=(e="")=>O(`<svg class="limone ${e}" width="120" height="16" aria-hidden="true" focusable="false"><use href="#s-limone"/></svg>`),ee=(e="")=>O(`<div class="band ${e}" aria-hidden="true"></div>`),et='<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 1c3 3 4 7 0 18C6 8 7 4 10 1z" fill="#FFFDF6" stroke="#E6D9BF" stroke-width=".6"/><path d="M10 4v12" stroke="#EADFC6" stroke-width=".5"/></svg>';function de(e,t=10){if(!e||typeof e.animate!="function")return;let a=e.clientWidth||320,n=Math.max(e.clientHeight,260);for(let r=0;r<t;r+=1){let o=document.createElement("span");o.className="petal",o.innerHTML=et;let i=Math.random()*a,l=12+Math.random()*10;o.style.left=`${i}px`,o.style.width=`${l}px`,o.style.height=`${l}px`,e.append(o);let d=(Math.random()-.5)*120,y=(Math.random()-.5)*540,h=o.animate([{transform:"translate(0,-30px) rotate(0deg)",opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.75},{transform:`translate(${d}px, ${n}px) rotate(${y}deg)`,opacity:0}],{duration:2600+Math.random()*1800,delay:Math.random()*600,easing:"cubic-bezier(.3,.2,.6,1)",fill:"both"});h.onfinish=()=>o.remove(),h.oncancel=()=>o.remove()}}function tt(e,{reduced:t}){if(t||!("IntersectionObserver"in window))return;document.documentElement.classList.add("js-reveal");let a=new IntersectionObserver(n=>{n.forEach(r=>{r.isIntersecting&&(a.unobserve(r.target),r.target.classList.add("is-in"))})},{threshold:.15});e.querySelectorAll(".sec:not(.sec--cover), .day-marker").forEach(n=>{n.getBoundingClientRect().height>innerHeight*5?n.classList.add("is-in"):a.observe(n)})}function se(e,t,a){if(!e)return null;if(typeof e.animate!="function"){let n=t[t.length-1];return Object.assign(e.style,n),null}return e.animate(t,{fill:"both",...a})}function at(e){return e?.finished?.catch(()=>{})??Promise.resolve()}var xe=null;function pe(e){if(!xe){let t=document.querySelector('link[rel="stylesheet"][href*="styles/tokens.css"]');xe=t?new URL("../",t.href).href:new URL("./",location.href).href}return xe+e}function ke(){let e=document.createElement("video");return!!(e.canPlayType?.('video/webm; codecs="vp9"')||e.canPlayType?.('video/mp4; codecs="avc1.42E01E"')||e.canPlayType?.("video/mp4"))}function Se(e,{loop:t=!1,poster:a=null,cls:n=""}={}){let r=document.createElement("video");r.className=n,r.muted=!0,r.defaultMuted=!0,r.playsInline=!0,r.setAttribute("playsinline",""),r.setAttribute("muted",""),r.setAttribute("aria-hidden","true"),r.setAttribute("tabindex","-1"),r.disablePictureInPicture=!0,r.preload="auto",r.loop=t,a&&(r.poster=pe(a));for(let[o,i]of[["webm","video/webm"],["mp4","video/mp4"]]){let l=document.createElement("source");l.src=pe(`assets/video/${e}.${o}`),l.type=i,r.append(l)}return r}function ue(e,t){if(t.reducedMotion||!ke())return;let a=()=>{let n=Se("baia-loop",{loop:!0,cls:"arch__video"});n.addEventListener("playing",()=>e.classList.add("is-playing"),{once:!0}),e.append(n),"IntersectionObserver"in window?new IntersectionObserver(([r])=>{r.isIntersecting?n.play().catch(()=>{}):n.pause()}).observe(e):n.play().catch(()=>{})};document.documentElement.classList.contains("is-sealed")?document.addEventListener("unfold:opened",a,{once:!0}):a()}var nt=26,Pt=.55;function zt(){return new Promise(e=>{let t=new Image;t.onload=()=>e(t),t.onerror=()=>e(null),t.src=pe("assets/art/gratta.webp")})}function Ot(e,t,a){e.save(),e.beginPath(),e.arc(t/2,t/2,t/2,0,Math.PI*2),e.clip(),a?e.drawImage(a,0,0,t,t):(e.fillStyle="#E9C65A",e.fillRect(0,0,t,t)),e.restore()}function rt(e,t,a,n){let r=e.querySelector(".scr"),o=e.querySelector(".scr__hint"),i=e.querySelector("[data-scratch-reveal]"),l=[...e.querySelectorAll("[data-disc]")],d=(y=!1)=>{if(r.dataset.state!=="covered")return;r.dataset.state="revealing";let x=[...e.querySelectorAll(".disc canvas, .disc__cover")].map(v=>se(v,[{opacity:1},{opacity:0}],{duration:400,easing:"ease-out"})),c=()=>{let v=n();y&&v?.focus({preventScroll:!0}),a.reducedMotion||de(e.querySelector(".petals"),16)};x[0]?x[0].onfinish=c:c()};i.addEventListener("click",()=>d(!0)),!a.reducedMotion&&zt().then(y=>{let h=l.length,x=!1;l.forEach(c=>{let v=c.querySelector(".disc__cover"),S=c.querySelector(".disc__face").clientWidth||100,p=document.createElement("canvas");p.setAttribute("aria-hidden","true"),p.className="disc__canvas";let E=Math.min(window.devicePixelRatio||1,3);p.width=Math.round(S*E),p.height=Math.round(S*E);let _=p.getContext("2d");if(!_)return;_.scale(E,E),Ot(_,S,y),v.after(p),v.hidden=!0;let C=6,u=S/2,f=[];for(let b=C/2;b<S;b+=C)for(let g=C/2;g<S;g+=C)(g-u)**2+(b-u)**2<=u*u&&f.push({x:g,y:b,done:!1});let A=0,T=!1,j=(nt/2+1)**2,H=(b,g)=>{let R=g.x-b.x,z=g.y-b.y,ce=R*R+z*z||1;for(let G of f){if(G.done)continue;let Z=Math.max(0,Math.min(1,((G.x-b.x)*R+(G.y-b.y)*z)/ce)),J=b.x+Z*R-G.x,ae=b.y+Z*z-G.y;J*J+ae*ae<=j&&(G.done=!0,A+=1)}},m=b=>{let g=p.getBoundingClientRect();return{x:(b.clientX-g.left)/g.width*S,y:(b.clientY-g.top)/g.height*S}},k=(b,g)=>{H(b,g),_.save(),_.globalCompositeOperation="destination-out",_.lineCap="round",_.lineJoin="round",_.lineWidth=nt,_.beginPath(),_.moveTo(b.x,b.y),_.lineTo(g.x,g.y),_.stroke(),_.restore()},M=()=>{if(T||r.dataset.state!=="covered")return;let b=A/f.length;if(!x&&b>.15&&t.hintHalf&&(x=!0,o.textContent=t.hintHalf),b<Pt)return;T=!0,c.classList.add("is-open");let g=se(p,[{opacity:1},{opacity:0}],{duration:400,easing:"ease-out"}),R=()=>{p.remove()};g?g.onfinish=R:R(),h-=1,h===0&&setTimeout(()=>d(!1),420)},q=null,I=!1;p.addEventListener("pointerdown",b=>{T||r.dataset.state!=="covered"||(I=!0,p.setPointerCapture?.(b.pointerId),q=m(b),k(q,{x:q.x+.1,y:q.y+.1}),b.preventDefault())}),p.addEventListener("pointermove",b=>{I&&((b.getCoalescedEvents?.()??[b]).forEach(g=>{let R=m(g);k(q,R),q=R}),M())});let F=()=>{I&&(I=!1,M())};p.addEventListener("pointerup",F),p.addEventListener("pointercancel",F),p.addEventListener("lostpointercapture",F)})})}function Vt(){return JSON.parse(document.getElementById("unfold-data").textContent)}function st(e){try{jt(e)}catch(t){console.error(t)}}function jt({renderSections:e,mountOpening:t,sealed:a=!0}){let{content:n,strings:r,options:o}=Vt(),i=We(n,r);i.effects={scratch:rt};let l=document.documentElement;Ke(),!o.open&&a&&l.classList.add("is-sealed");let d=document.getElementById("invito");e(i,{sectionTiers:o.sectionTiers}).forEach(({id:x,section:c,mod:v})=>{if(!v?.enhance)return;let S=document.getElementById(x);if(S)try{v.enhance(S,c,i)}catch(p){console.error(`[sezione ${c.type}]`,p)}}),tt(d,{reduced:i.reducedMotion}),Ht(d,i);let h=Je(i,{buttonInner:V(s`${w("speaker-on",22,{strokeWidth:1.6,cls:"music__on"})}${w("speaker-off",22,{strokeWidth:1.6,cls:"music__off"})}`)});h?.mountButton(document.body),o.open?l.classList.remove("is-sealed"):t(document.body,i,{onOpen:()=>h?.onEnvelopeTap()}),document.querySelectorAll("[data-replay]").forEach(x=>{o.open||(x.hidden=!1,x.addEventListener("click",()=>{if(document.querySelector(".pop")){document.dispatchEvent(new CustomEvent("unfold:replay"));return}t(document.body,i,{onOpen:()=>{}})}))}),l.classList.add("is-ready")}function Ht(e,t){let a=e.querySelector(".sec--closing");if(!a||t.reducedMotion||!("IntersectionObserver"in window))return;let n=document.createElement("div");n.className="petals",n.setAttribute("aria-hidden","true"),a.append(n);let r=new IntersectionObserver(([o])=>{o.isIntersecting&&(r.disconnect(),de(n,12))},{threshold:.6});r.observe(a)}var Ee={};N(Ee,{enhance:()=>Xt,meta:()=>Yt,render:()=>Gt});function fe(e){return`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e)}`}function me(e){return e.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"")}function Me(e){return String(e??"").replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/([,;])/g,"\\$1")}function Qt(e){let t=new Date(e.start),a=new Date(t.getTime()+(e.durationMinutes??120)*6e4);return["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Unfold//Invito//IT","CALSCALE:GREGORIAN","BEGIN:VEVENT",`UID:${e.uid??`${me(t)}@unfoldinvites.com`}`,`DTSTAMP:${me(new Date)}`,`DTSTART:${me(t)}`,`DTEND:${me(a)}`,`SUMMARY:${Me(e.title)}`,e.location?`LOCATION:${Me(e.location)}`:"",e.description?`DESCRIPTION:${Me(e.description)}`:"","END:VEVENT","END:VCALENDAR"].filter(Boolean).join(`\r
`)}function Ut(e,t="evento.ics"){let a=new Blob([Qt(e)],{type:"text/calendar;charset=utf-8"}),n=URL.createObjectURL(a),r=document.createElement("a");r.href=n,r.download=t,document.body.append(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e3)}function P(e){e.querySelectorAll("[data-ics]").forEach(t=>{t.addEventListener("click",()=>{let a=JSON.parse(t.dataset.ics);Ut(a,a.filename||"evento.ics")})})}function L(e,t,a="",{cls:n=""}={}){return s`<header class="sec-head ${n}">
      ${e?s`<p class="lbl">${e}</p>`:""}
      <h2 class="title">${t}</h2>
      ${W("sec-head__lemon")}
      ${a}
    </header>`}function Q(e,t="photo",{eager:a=!1}={}){return e?.src?s`<img class="${t}" src="${e.src}" alt="${e.alt||""}" loading="${a?"eager":"lazy"}" decoding="async"${e.width?s` width="${e.width}" height="${e.height}"`:""}>`:""}function B(e,t=""){return s`<div class="art art--${e} ${t}" aria-hidden="true"></div>`}function Y({title:e,start:t,durationMinutes:a=120,location:n="",filename:r="evento.ics"}){return JSON.stringify({title:e,start:t,durationMinutes:a,location:n,filename:r})}function he(e,t,a,{light:n=!1}={}){let r=Y({title:a,start:e.start,durationMinutes:e.durationMinutes??120,location:[e.venue,e.address].filter(Boolean).join(", ")});return!e.mapsQuery&&!e.start?"":s`<div class="btn-row${n?" btn-row--light":""}">
    ${e.mapsQuery?s`<a class="btn btn--solid" href="${fe(e.mapsQuery)}" target="_blank" rel="noopener">${w("pin")}${t.t("actions.maps")}<span class="visually-hidden"> ${t.t("actions.newTab")}</span></a>`:""}
    ${e.start?s`<button type="button" class="btn btn--line" data-ics="${r}">${w("calendar")}${t.t("actions.calendar")}</button>`:""}
  </div>`}function Wt(e){return[e.partner1,e.partner2].some(t=>String(t??"").length>10)}function ve(e,{tag:t="h1",cls:a=""}={}){let n=Wt(e)?" names--long":"",r=s`<span class="names__one">${e.partner1}</span> <span class="names__and">&amp;</span> <span class="names__two">${e.partner2}</span>`;return t==="h1"?s`<h1 class="names${n} ${a}">${r}</h1>`:s`<p class="names${n} ${a}">${r}</p>`}var Yt={band:!1,fullscreen:!0};function Gt(e,t){let{couple:a,event:n}=t.content,r=!!e.photo?.src;return s`${ee("band--tall")}
    <div class="branch branch--l" aria-hidden="true"></div>
    <div class="branch branch--r" aria-hidden="true"></div>
    <div class="cover">
      <p class="lbl cover__intro">${e.intro}</p>
      ${ve(a)}
      ${e.outro?s`<p class="cover__outro">${e.outro}</p>`:""}
      ${W("cover__lemon")}
      <p class="cover__date">${t.fmt.dateLong(n.start)}</p>
      <p class="lbl cover__place">${n.place}</p>
      <div class="arch cover__arch${r?" arch--photo":""}"><div class="arch__in">
        ${r?Q(e.photo,"arch__img",{eager:!0}):s`<div class="arch__bay" data-bay role="img" aria-label="${t.t("cover.bayAlt")}"></div>`}
      </div></div>
      <a class="cover__scroll" href="#after-cover" aria-label="${t.t("cover.scrollHint")}">${w("arrow-down",26,{strokeWidth:1.3})}</a>
    </div>
    <span id="after-cover" class="visually-hidden"></span>`}function Xt(e,t,a){let n=e.querySelector("[data-bay]");n&&ue(n,a)}var Le={};N(Le,{dateParts:()=>ot,enhance:()=>Kt,meta:()=>Zt,render:()=>Jt,revealScratch:()=>it});var Zt={};function ot(e,t){let a=t.content.meta?.timeZone||"Europe/Rome",n=new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"2-digit",year:"numeric",timeZone:a}).formatToParts(new Date(e)),r=o=>n.find(i=>i.type===o)?.value??"";return[r("day"),r("month"),r("year")]}function Jt(e,t){let{couple:a,event:n}=t.content,[r,o,i]=ot(n.start,t),l=[[r,"scratch.day"],[o,"scratch.month"],[i,"scratch.year"]],d=Y({title:n.calendarTitle||`${a.partner1} & ${a.partner2}`,start:n.start,durationMinutes:480,location:n.place,filename:"matrimonio.ics"});return s`${L(e.eyebrow,e.title)}
    ${e.lead?s`<p class="phrase scr__lead">${e.lead}</p>`:""}
    <div class="scr" data-state="covered">
      <div class="scr__discs" role="img" aria-label="${t.t("scratch.areaCovered")}"
        data-label-done="${t.t("scratch.areaRevealed",{date:t.fmt.dateLong(n.start),place:n.place})}">
        ${l.map(([y,h])=>s`<div class="disc" data-disc>
          <div class="disc__face" aria-hidden="true"><span class="disc__num${y.length>2?" disc__num--year":""}">${y}</span></div>
          <div class="disc__cover" aria-hidden="true"></div>
          <span class="disc__unit" aria-hidden="true">${t.t(h)}</span>
        </div>`)}
      </div>
      <div class="petals" aria-hidden="true"></div>
    </div>
    <p class="scr__hint" aria-live="polite">${e.hint}</p>
    <div class="scr__actions">
      <button type="button" class="link-btn scr__reveal" data-scratch-reveal>${t.t("scratch.reveal")}</button>
      <div class="scr__after" hidden>
        <p class="scr__message title">${e.message}</p>
        ${e.hintDone?s`<p class="body scr__done">${e.hintDone}</p>`:""}
        <button type="button" class="btn btn--solid scr__cta" data-ics="${d}">${w("calendar")}${e.cta||t.t("actions.addCalendar")}</button>
      </div>
    </div>`}function it(e){let t=e.querySelector(".scr");if(!t||t.dataset.state==="revealed")return null;t.dataset.state="revealed";let a=e.querySelector(".scr__discs");return a.setAttribute("aria-label",a.dataset.labelDone),e.querySelectorAll(".disc__cover, .disc canvas").forEach(n=>n.remove()),e.querySelector(".scr__hint").hidden=!0,e.querySelector("[data-scratch-reveal]").hidden=!0,e.querySelector(".scr__after").hidden=!1,e.querySelector(".scr__cta")}function Kt(e,t,a){P(e);let n=()=>it(e);if(a.effects?.scratch){a.effects.scratch(e,t,a,n);return}e.querySelector("[data-scratch-reveal]").addEventListener("click",()=>{n()?.focus({preventScroll:!0})})}var Ce={};N(Ce,{enhance:()=>ra,meta:()=>ta,render:()=>na});var ea=["days","hours","minutes","seconds"];function oe(e,t){return e==="days"?String(t[e]):Ue(t[e])}function ie(e){return O(String(e).split("").map(t=>`<span class="digit"><span class="digit__face">${t}</span></span>`).join(""))}function _e(e){return $e(e)}var be=new Set,lt=null;function ct(){be.forEach(e=>e())}function ye(e,t,{onDone:a,onDigitChange:n,onMinute:r}={}){let o=ea.map(d=>[d,e.querySelector(`[data-cd-unit="${d}"]`)]).filter(([,d])=>d),i=-1,l=()=>{let d=$e(t);if(d.done){be.delete(l),a?.();return}o.forEach(([y,h])=>{let x=oe(y,d),c=h.querySelectorAll(".digit__face");if(c.length!==x.length){h.innerHTML=ie(x).value;return}c.forEach((v,S)=>{if(v.textContent!==x[S]){let p=v.textContent;v.textContent=x[S],n?.(v,p,x[S])}})}),d.minutes!==i&&(i=d.minutes,r?.(d))};return l(),be.add(l),lt||setTimeout(()=>{lt=setInterval(ct,1e3),ct()},1e3-Date.now()%1e3),()=>be.delete(l)}var ta={band:!1},aa=[["days","countdown.days"],["hours","countdown.hours"],["minutes","countdown.minutes"],["seconds","countdown.seconds"]];function na(e,t){let{event:a,couple:n}=t.content,r=_e(a.start),o=Y({title:a.calendarTitle||`${n.partner1} & ${n.partner2}`,start:a.start,durationMinutes:480,location:a.place,filename:"matrimonio.ics"});return s`<div class="cd tone-dark">
      ${e.eyebrow?s`<p class="lbl cd__lbl">${e.eyebrow}</p>`:""}
      <h2 class="title cd__title">${r.done?e.doneMessage:e.title}</h2>
      ${r.done?"":s`<div class="cd__grid" role="timer" aria-label="${t.t("countdown.label",r)}">
        ${aa.map(([i,l])=>s`<div class="cd__cell">
          <div class="cd__ring"><span class="cd__num" data-cd-unit="${i}" aria-hidden="true">${ie(oe(i,r))}</span></div>
          <span class="cd__unit" aria-hidden="true">${t.t(l)}</span>
        </div>`)}
      </div>
      ${e.after?s`<p class="cd__after">${e.after}</p>`:""}`}
      <p class="cd__when">${t.t("countdown.timeLine",{date:t.fmt.dateLong(a.start),time:t.fmt.time(a.start)})}</p>
      ${r.done?"":s`<button type="button" class="btn btn--cream cd__cal" data-ics="${o}">${w("calendar")}${t.t("actions.addCalendar")}</button>`}
    </div>`}function ra(e,t,a){P(e);let n=e.querySelector(".cd__grid");n&&ye(n,a.content.event.start,{onMinute:r=>n.setAttribute("aria-label",a.t("countdown.label",r)),onDone:()=>{n.remove(),e.querySelector(".cd__after")?.remove(),e.querySelector(".cd__cal")?.remove(),e.querySelector(".cd__title").textContent=t.doneMessage}})}var Ae={};N(Ae,{enhance:()=>la,meta:()=>sa,render:()=>ia});var sa={},oa=0;function ia(e,t){let{couple:a}=t.content,n=(e.events||[]).filter(Boolean);if(!n.length)return"";let r=`cer-${oa+=1}`,o=n.length>1;return s`${L(e.eyebrow,e.title)}
    ${o?s`<div class="seg" role="group" aria-label="${t.t("ceremony.choose")}" hidden>
      ${n.map((i,l)=>s`<button type="button" class="seg__btn" aria-pressed="${l===0?"true":"false"}" aria-controls="${r}-${l}">${i.label}</button>`)}
    </div>`:""}
    <div class="places">
      ${n.map((i,l)=>s`<article class="place" id="${r}-${l}" data-place="${l}">
        ${B(l===0?"chiesa":"terrazza","place__art")}
        <div class="card place__card">
          <h3 class="lbl place__label">${i.label}</h3>
          <p class="place__time">${t.fmt.time(i.start)}</p>
          <p class="place__venue">${i.venue}</p>
          ${i.address?s`<p class="place__address">${U(i.address)}</p>`:""}
          ${he(i,t,`${i.label} \xB7 ${a.partner1} & ${a.partner2}`)}
        </div>
      </article>`)}
    </div>`}function la(e){P(e);let t=e.querySelector(".seg");if(!t)return;let a=[...t.querySelectorAll(".seg__btn")],n=[...e.querySelectorAll(".place")],r=l=>{a.forEach((d,y)=>d.setAttribute("aria-pressed",String(l===y))),n.forEach((d,y)=>{d.hidden=l!==y})};t.hidden=!1,e.classList.add("has-tabs"),a.forEach((l,d)=>l.addEventListener("click",()=>r(d)));let o=matchMedia("(min-width: 900px)"),i=()=>{o.matches?(n.forEach(l=>{l.hidden=!1}),t.hidden=!0):(t.hidden=!1,r(Math.max(0,a.findIndex(l=>l.getAttribute("aria-pressed")==="true"))))};o.addEventListener?.("change",i),i()}var Be={};N(Be,{meta:()=>ca,render:()=>da,vignette:()=>dt});var ca={},qe=[["anelli",/cerimon|ceremon|rito|chiesa|church|sì|vows|matrimon|wedding|زفاف|مراسم/i],["calici",/aperitiv|cocktail|drink|brindisi|toast|welcome|benvenut|مشروب/i],["torta",/torta|cake|dolc|dessert|كعك/i],["ballo",/ball|danc|festa|party|music|dj|رقص/i],["fuochi",/fuoch|firework|saluti|goodbye|fine|end|notte|night|ألعاب/i],["tavola",/cena|pranzo|dinner|lunch|banchett|ricevim|reception|menù|menu|عشاء|غداء/i]];function dt(e,t){let a=String(e??""),n=qe.find(([,r])=>r.test(a));return n?n[0]:qe[t%qe.length][0]}function da(e){let t=(e.items||[]).filter(Boolean);return t.length?s`${L(e.subtitle,e.title)}
    <ol class="sched">
      ${t.map((a,n)=>s`<li class="sched__item">
        <span class="sched__vig vig vig--${dt(a.title,n)}" aria-hidden="true"></span>
        <span class="sched__line" aria-hidden="true"><i></i></span>
        <span class="sched__text">
          <span class="sched__time">${a.time}</span>
          <span class="sched__title">${a.title}</span>
          ${a.place?s`<span class="sched__place">${a.place}</span>`:""}
        </span>
      </li>`)}
    </ol>`:""}var Te={};N(Te,{enhance:()=>ma,meta:()=>pa,render:()=>ua});var pa={tone:"dark"};function ua(e,t){let{couple:a}=t.content;return s`${L(e.eyebrow,e.title)}
    ${B("terrazza-sera","welcome__art")}
    ${e.start?s`<p class="welcome__date">${t.t("welcome.timeLine",{day:t.fmt.dayMonth(e.start),time:t.fmt.time(e.start)})}</p>`:""}
    ${e.venue?s`<p class="welcome__venue">${e.venue}</p>`:""}
    ${e.address?s`<p class="welcome__address">${U(e.address)}</p>`:""}
    ${e.lead?s`<p class="body welcome__lead">${e.lead}</p>`:""}
    ${he(e,t,`${e.title} \xB7 ${a.partner1} & ${a.partner2}`,{light:!0})}`}function ma(e){P(e)}var De={};N(De,{meta:()=>fa,render:()=>va});var fa={};function ha(e){return/^#[0-9a-f]{3,8}$/i.test(e)?e:"#DCCBAE"}function va(e,t){return s`${L(e.eyebrow,e.title,e.style?s`<p class="dress__style">${e.style}</p>`:"")}
    ${B("dresscode","dress__art")}
    ${e.text?s`<p class="body dress__text">${e.text}</p>`:""}
    ${e.palette?.length?s`<p class="lbl dress__pal">${t.t("dresscode.palette")}</p>
      <ul class="swatches">
        ${e.palette.map(a=>s`<li class="swatch"><span class="swatch__chip" style="background:${ha(a.color)}"></span><span class="swatch__name">${a.name}</span></li>`)}
      </ul>`:""}
    ${e.avoid?s`<p class="dress__avoid">${e.avoid}</p>`:""}`}var Ie={};N(Ie,{meta:()=>ba,render:()=>_a});var ba={};function _a(e,t){let a=(e.photos||[]).find(r=>r?.src),{couple:n}=t.content;return s`${L(e.eyebrow,e.title)}
    ${a?s`<div class="arch story__arch"><div class="arch__in">${Q(a,"arch__img")}</div></div>`:B("ramo","story__ramo")}
    ${e.text?s`<p class="body story__text">${U(e.text)}</p>`:""}
    <p class="story__sign">${n.partner1} &amp; ${n.partner2}</p>`}var Fe={};N(Fe,{enhance:()=>wa,meta:()=>ga,render:()=>$a});function pt(e,t,a){let n=t.photos||[],r=e.querySelector(".lightbox");if(!r||typeof r.showModal!="function"||!n.length)return;let o=r.querySelector(".lightbox__viewport"),i=r.querySelector(".lightbox__track"),l=[...r.querySelectorAll(".lightbox__slide")],d=r.querySelector(".lightbox__caption"),y=r.querySelector(".lightbox__count"),h=()=>document.dir==="rtl",x=()=>h()?1:-1,c=0,v=null,S=u=>{let f=l[u]?.querySelector("img");f&&!f.src&&(f.src=f.dataset.src)},p=(u=0,f=!1)=>{let A=x()*c*100;i.style.transition=f&&!a.reducedMotion?"transform 320ms cubic-bezier(.22,1,.36,1)":"none",i.style.transform=`translate3d(calc(${A}% + ${u}px), 0, 0)`},E=(u,f=!0)=>{let A=n.length;c=Math.max(0,Math.min(A-1,u)),[c-1,c,c+1].forEach(S),p(0,f),l.forEach((T,j)=>T.setAttribute("aria-hidden",String(j!==c))),d.textContent=n[c].alt||"",y.textContent=a.t("gallery.counter",{n:c+1,total:A}),r.querySelector('[data-lb="prev"]').disabled=c===0,r.querySelector('[data-lb="next"]').disabled=c===A-1};e.querySelectorAll(".gal__btn").forEach(u=>{u.addEventListener("click",()=>{v=u,E(Number(u.dataset.index),!1),r.showModal(),r.querySelector(".lightbox__close").focus()})}),r.addEventListener("click",u=>{let f=u.target.closest("[data-lb]")?.dataset.lb;f==="prev"?E(c-1):f==="next"?E(c+1):f==="close"&&r.close()}),r.addEventListener("keydown",u=>{u.key==="ArrowLeft"&&E(c+(h()?1:-1)),u.key==="ArrowRight"&&E(c+(h()?-1:1))}),r.addEventListener("close",()=>v?.focus());let _=null;o.addEventListener("pointerdown",u=>{u.button&&u.button!==0||(_={x:u.clientX,y:u.clientY,t:performance.now(),id:u.pointerId,dragging:!1})}),o.addEventListener("pointermove",u=>{if(!_||u.pointerId!==_.id)return;let f=u.clientX-_.x,A=u.clientY-_.y;if(!_.dragging){if(Math.abs(f)<6||Math.abs(f)<Math.abs(A))return;_.dragging=!0,o.setPointerCapture?.(u.pointerId)}let T=f>0&&c===0&&!h()||f<0&&c===n.length-1&&!h();p(T?f*.35:f)});let C=u=>{if(!_||u.pointerId!==_.id)return;let f=u.clientX-_.x,A=Math.abs(f)/Math.max(1,performance.now()-_.t)>.5,T=Math.abs(f)>o.clientWidth*.18;if(_.dragging&&(T||A&&Math.abs(f)>20)){let j=f<0?!h():h();E(c+(j?1:-1))}else p(0,!0);_=null};o.addEventListener("pointerup",C),o.addEventListener("pointercancel",C)}var ga={},ut=6;function $a(e,t){let a=(e.photos||[]).filter(o=>o?.src),n=a.length;if(!n)return"";let r=a.slice(0,ut).map((o,i)=>s`<li class="gal__tile">
      <button type="button" class="gal__btn" data-index="${i}" aria-label="${t.t("gallery.open",{n:i+1,total:n})}">${Q({...o,alt:""})}</button>
    </li>`);return s`${L(e.eyebrow,e.title,s`<p class="phrase gal__hint">${t.t("gallery.hint")}</p>`)}
    <ul class="gal">${r}</ul>
    ${n>ut?s`<button type="button" class="btn btn--line gal__all gal__btn" data-index="0">${t.t("gallery.moreLabel",{total:n})}</button>`:""}
    <dialog class="lightbox" aria-label="${e.title}" aria-roledescription="carosello">
      <button type="button" class="lightbox__btn lightbox__close" data-lb="close" aria-label="${t.t("gallery.close")}">${w("close",22)}</button>
      <span class="lightbox__count"></span>
      <div class="lightbox__viewport">
        <div class="lightbox__track">
          ${a.map((o,i)=>s`<figure class="lightbox__slide" aria-roledescription="foto" aria-label="${t.t("gallery.counter",{n:i+1,total:n})}">
            <img class="lightbox__img" data-src="${o.src}" alt="${o.alt||""}"${o.width?s` width="${o.width}" height="${o.height}"`:""} decoding="async" draggable="false">
          </figure>`)}
        </div>
      </div>
      <p class="lightbox__caption" aria-live="polite"></p>
      <div class="lightbox__bar">
        <button type="button" class="lightbox__btn lightbox__nav" data-lb="prev" aria-label="${t.t("gallery.prev")}">${w("prev",22)}</button>
        <span class="lightbox__swipe" aria-hidden="true">${t.t("gallery.swipe")}</span>
        <button type="button" class="lightbox__btn lightbox__nav" data-lb="next" aria-label="${t.t("gallery.next")}">${w("next",22)}</button>
      </div>
    </dialog>`}var wa=pt;var Re={};N(Re,{meta:()=>xa,render:()=>Sa});var xa={},ka=new Set(["bed","car","star","pin","calendar"]);function Sa(e,t){let a=(e.items||[]).filter(Boolean);return a.length?s`${L(e.eyebrow,e.title)}
    ${B("traghetto","travel__art")}
    <ul class="travel">
      ${a.map(n=>{let r=ka.has(n.icon)?n.icon:"star";return s`<li class="travel__item">
          <span class="travel__ic" aria-hidden="true">${w(r,20)}</span>
          <div class="travel__body">
            <p class="lbl travel__lbl">${t.t(`travel.${r}`)}</p>
            <h3 class="travel__title">${n.title}</h3>
            ${n.text?s`<p class="travel__text">${n.text}</p>`:""}
            ${n.mapsQuery?s`<a class="link-arrow" href="${fe(n.mapsQuery)}" target="_blank" rel="noopener">${t.t("actions.maps")}${w("arrow",16)}<span class="visually-hidden"> ${t.t("actions.newTab")}</span></a>`:""}
          </div>
        </li>`})}
    </ul>`:""}var Ne={};N(Ne,{enhance:()=>La,meta:()=>Ma,render:()=>Ea});function mt(e,t,a){let n=e.querySelector("[data-copy]");if(!n)return;let r=n.querySelector(".iban__copy-txt"),o=e.querySelector("[data-copy-status]"),i;n.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(n.dataset.copy)}catch{let l=document.createElement("textarea");l.value=n.dataset.copy,l.setAttribute("readonly",""),l.style.position="fixed",l.style.opacity="0",document.body.append(l),l.select(),document.execCommand("copy"),l.remove()}r.textContent=a.t("actions.copied"),n.classList.add("is-copied"),o.textContent=a.t("actions.ibanCopied"),clearTimeout(i),i=setTimeout(()=>{r.textContent=a.t("actions.copy"),n.classList.remove("is-copied"),o.textContent=""},2e3)})}var Ma={};function Ea(e,t){return s`${L(e.eyebrow,e.title,e.lead?s`<p class="phrase gifts__lead">${e.lead}</p>`:"")}
    ${B("vespa","gifts__art")}
    ${e.text?s`<p class="body gifts__text">${e.text}</p>`:""}
    ${e.iban?s`<div class="card iban">
        ${e.ibanHolder?s`<p class="lbl iban__k">${t.t("gifts.holder")}</p><p class="iban__holder">${e.ibanHolder}</p>`:""}
        <p class="lbl iban__k" id="iban-label">${t.t("gifts.iban")}</p>
        <p class="iban__value" aria-labelledby="iban-label">${e.iban}</p>
        <button type="button" class="btn btn--solid btn--block iban__copy" data-copy="${e.iban.replace(/\s+/g,"")}">${w("copy",16,{cls:"iban__ic-copy"})}${w("check",16,{strokeWidth:2,cls:"iban__ic-done"})}<span class="iban__copy-txt">${t.t("actions.copy")}</span></button>
        <span class="visually-hidden" aria-live="polite" data-copy-status></span>
      </div>`:""}
    ${e.iban&&e.listUrl?s`<p class="gifts__or"><span></span>${t.t("gifts.or")}<span></span></p>`:""}
    ${e.listUrl?s`<a class="btn btn--line gifts__list" href="${e.listUrl}" target="_blank" rel="noopener">${e.listLabel}${w("external")}<span class="visually-hidden"> ${t.t("actions.newTab")}</span></a>`:""}
    <p class="phrase gifts__thanks">${t.t("gifts.thanks")}</p>`}var La=mt;var Pe={};N(Pe,{enhance:()=>Ba,meta:()=>Ca,render:()=>qa});function ft(e){e.querySelectorAll(".faq__q").forEach(t=>{t.addEventListener("click",()=>{let a=t.closest(".faq__item"),n=a.querySelector(".faq__a"),r=t.getAttribute("aria-expanded")!=="true";t.setAttribute("aria-expanded",String(r)),n.hidden=!r,a.classList.toggle("is-open",r)})})}var Ca={},Aa=0;function qa(e){let t=(e.items||[]).filter(Boolean);if(!t.length)return"";let a=`faq-${Aa+=1}`;return s`${L(e.eyebrow,e.title)}
    <div class="faq">
      ${t.map((n,r)=>s`<div class="faq__item">
        <h3 class="faq__h">
          <button type="button" class="faq__q" aria-expanded="false" aria-controls="${a}-${r}" id="${a}-${r}-q">
            <span>${n.q}</span><span class="faq__pm" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="faq__a" id="${a}-${r}" role="region" aria-labelledby="${a}-${r}-q" hidden><p>${n.a}</p></div>
      </div>`)}
    </div>`}var Ba=ft;var Oe={};N(Oe,{enhance:()=>Pa,meta:()=>Fa,render:()=>Na});var Ta=[],te=class extends Error{constructor(t){super(t),this.code=t}};async function ht(e,{endpoint:t=null,edit:a=null}={}){if(!t)return await new Promise(o=>setTimeout(o,650)),Ta.push({...e,at:new Date().toISOString()}),{ok:!0,simulated:!0,id:a?.id??null,token:a?.token??null};let n;try{n=await fetch(t,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(a?{...e,editId:a.id,editToken:a.token}:e)})}catch{throw new te("network")}let r=await n.json().catch(()=>({}));if(!n.ok)throw new te(r.error||"network");return{ok:!0,id:r.id,token:r.token??a?.token??null}}function vt(e,t){let a={};return(!e.name||e.name.trim().length<2)&&(a.name="rsvp.errorName"),t.some(n=>typeof e.days[n]!="boolean")&&(a.attending="rsvp.errorAttending"),e.allergies&&!e.allergiesConsent&&(a.consent="rsvp.errorConsent"),a}var bt=e=>`unfold-rsvp:${e}`;function _t(e){if(!e)return null;try{return JSON.parse(localStorage.getItem(bt(e))||"null")}catch{return null}}function yt(e,t){if(e)try{localStorage.setItem(bt(e),JSON.stringify(t))}catch{}}function ze(e){let t=Array.isArray(e.content.days)&&e.content.days.length?e.content.days:[{id:"d1"}],a=n=>new Intl.DateTimeFormat(e.locale,{weekday:"short",day:"numeric",timeZone:"UTC"}).format(new Date(`${n}T12:00:00Z`));return t.map(n=>({id:n.id,label:[n.date?e.fmt.dayMonth(`${n.date}T12:00:00`):null,n.title||null].filter(Boolean).join(" \xB7 "),short:n.date?a(n.date):""}))}function Da(e){return e.trim().split(/\s+/)[0]||e.trim()}var Ia={rate:"rsvp.errorRate",pin:"rsvp.errorPin",captcha:"rsvp.errorCaptcha",name:"rsvp.errorName",days:"rsvp.errorAttendingDays",consent:"rsvp.errorConsent"};function gt(e,t,a){let n=e.querySelector(".rsvp"),r=n.querySelector(".rsvp__form"),o=n.querySelector(".rsvp__summary"),i=n.querySelector(".rsvp__done"),l=r.querySelector(".stepper__val"),d=r.querySelector(".rsvp__consent"),y=a.content.rsvp?.maxCompanions??4,h=a.content.rsvp?.endpoint??null,x=ze(a),c=x.map(m=>m.id),v={companions:0,edit:null},S=m=>{v.companions=Math.max(0,Math.min(y,m)),l.value=String(v.companions),l.textContent=String(v.companions),r.querySelector('[data-step="-1"]').disabled=v.companions===0,r.querySelector('[data-step="1"]').disabled=v.companions===y};S(0),r.querySelectorAll("[data-step]").forEach(m=>m.addEventListener("click",()=>S(v.companions+Number(m.dataset.step))));let p=m=>{let k=r.elements[`day-${m}`].value;return k==="yes"?!0:k==="no"?!1:null},E=()=>c.some(m=>p(m)===!0),_=()=>c.every(m=>p(m)===!1),C=()=>{n.dataset.attending=E()?"yes":_()?"no":"",r.querySelectorAll(".rsvp__if-yes").forEach(m=>{m.hidden=_()})},u=()=>{d.hidden=!r.elements.allergies.value.trim()};r.addEventListener("change",m=>{m.target.name?.startsWith("day-")&&(C(),c.every(k=>p(k)!==null)&&f("attending",null)),m.target.name==="allergiesConsent"&&m.target.checked&&f("allergies",null)}),r.elements.allergies.addEventListener("input",u),r.elements.name.addEventListener("input",()=>{r.elements.name.value.trim().length>=2&&f("name",null)});function f(m,k){let M=r.querySelector(`[data-field="${m}"]`),q=M.querySelector(":scope > .field__err");M.classList.toggle("has-error",!!k),q&&(q.hidden=!k),m==="name"&&r.elements.name.setAttribute("aria-invalid",k?"true":"false"),r.querySelector(".has-error")||(o.hidden=!0)}let A=()=>{let m=E(),k=m?r.elements.allergies.value.trim():"";return{name:r.elements.name.value.trim(),days:Object.fromEntries(c.map(M=>[M,p(M)])),companions:m?v.companions:0,allergies:k,allergiesConsent:!!k&&r.elements.allergiesConsent.checked,notes:r.elements.notes.value.trim(),lang:a.locale}},T=m=>{r.elements.name.value=m.name??"";for(let k of c){let M=m.days?.[k];for(let q of r.querySelectorAll(`input[name="day-${k}"]`))q.checked=M===!0&&q.value==="yes"||M===!1&&q.value==="no"}S(m.companions??0),r.elements.allergies.value=m.allergies??"",r.elements.allergiesConsent.checked=!!m.allergiesConsent,r.elements.notes.value=m.notes??"",C(),u()};if(r.querySelector(".cf-turnstile")&&!document.querySelector("script[data-turnstile]")){let m=document.createElement("script");m.src="https://challenges.cloudflare.com/turnstile/v0/api.js",m.async=!0,m.dataset.turnstile="1",document.head.append(m)}r.addEventListener("submit",async m=>{m.preventDefault();let k=A(),M=vt(k,c);f("name",M.name),f("attending",M.attending),f("allergies",M.consent);let q=Object.keys(M).length;if(q){o.querySelector("span").textContent=a.t("rsvp.errorSummary",{count:q}),o.hidden=!1,(M.name?r.elements.name:M.attending?r.querySelector('input[name^="day-"]'):r.elements.allergiesConsent).focus();return}o.hidden=!0;let I=r.querySelector(".rsvp__neterr");I.hidden=!0,n.classList.add("is-sending");let F=r.querySelector(".rsvp__submit");F.disabled=!0,F.setAttribute("aria-label",a.t("rsvp.sending"));try{let b=r.querySelector('[name="cf-turnstile-response"]')?.value||null,g=await ht(b?{...k,turnstile:b}:k,{endpoint:h,edit:v.edit});g.id&&g.token&&(v.edit={id:g.id,token:g.token}),yt(h,{edit:v.edit,data:k}),j(k,!0)}catch(b){let g=b instanceof te?b.code:"network";I.querySelector("span").textContent=a.t(Ia[g]??"rsvp.errorNetwork"),I.hidden=!1;try{window.turnstile?.reset()}catch{}}finally{n.classList.remove("is-sending"),F.disabled=!1,F.removeAttribute("aria-label")}});function j(m,k){let M=Object.values(m.days).some(Boolean),q=Da(m.name);i.querySelector(".rsvp__thanks").textContent=a.t(M?"rsvp.thanksYes":"rsvp.thanksNo",{name:q}),i.querySelector(".rsvp__thanks-text").textContent=a.t(M?"rsvp.thanksYesText":"rsvp.thanksNoText");let I=x.filter(g=>m.days[g.id]).map(g=>g.short||g.label),F=x.length>1?[[a.t("rsvp.summaryDays"),I.length?I.join(", "):a.t("rsvp.none")]]:[[a.t("rsvp.summaryAttending"),a.t(M?"rsvp.yes":"rsvp.no")]];M&&F.push([a.t("rsvp.summaryCompanions"),String(m.companions)]),i.querySelector(".rsvp__recap").innerHTML=F.map(([g,R])=>V(s`<div class="rsvp__recap-row"><dt>${g}</dt><dd>${R}</dd></div>`)).join(""),i.querySelector(".rsvp__saved").hidden=!h;let b=()=>{n.dataset.view="done",n.querySelector(".sec-head").hidden=!0,r.hidden=!0,i.hidden=!1,k&&(i.focus({preventScroll:!0}),i.scrollIntoView({block:"center",behavior:a.reducedMotion?"auto":"smooth"}))};k&&a.effects?.rsvpConfirm?a.effects.rsvpConfirm(n,{form:r,done:i},b,m):b()}i.querySelector(".rsvp__edit").addEventListener("click",()=>{n.dataset.view="form",i.hidden=!0,r.hidden=!1,r.style.opacity="",r.style.transform="",n.querySelector(".sec-head").hidden=!1,r.elements.name.focus()});let H=_t(h);H?.data&&H.data.days&&c.every(m=>typeof H.data.days[m]=="boolean")&&(v.edit=H.edit??null,T(H.data),j(H.data,!1))}var Fa={},le=()=>w("alert",16,{strokeWidth:1.7});function Ra(e,t,a){return s`<fieldset class="field" data-field="${t}" aria-describedby="rsvp-att-err">
    ${a}
    <div class="opts">
      <label class="opt"><input type="radio" name="${t}" value="yes"><span class="opt__face">${e.t("rsvp.yes")}</span></label>
      <label class="opt"><input type="radio" name="${t}" value="no"><span class="opt__face">${e.t("rsvp.no")}</span></label>
    </div>
  </fieldset>`}function Na(e,t){let{couple:a,event:n}=t.content,r=t.content.rsvp||{},o=r.maxCompanions??4,i=ze(t),l=i.length>1,d=r.deadline?t.fmt.dayMonth(`${r.deadline}T12:00:00`):null,y=r.deadline?t.fmt.dayMonth(`${r.deadline}T12:00:00`):null,h=Y({title:n.calendarTitle||`${a.partner1} & ${a.partner2}`,start:n.start,durationMinutes:480,location:n.place,filename:"matrimonio.ics"});return s`<div class="rsvp" data-view="form">
      <header class="sec-head">
        <p class="lbl">${d?t.t("rsvp.deadline",{date:d}):e.eyebrow}</p>
        <h2 class="title rsvp__title">${e.title}</h2>
        ${W("sec-head__lemon")}
        ${d&&e.eyebrow?s`<p class="phrase rsvp__eyebrow">${e.eyebrow}</p>`:""}
      </header>

      <div class="rsvp__summary" role="alert" hidden>${le()}<span></span></div>

      <form class="card rsvp__form" novalidate>
        <div class="field" data-field="name">
          <label class="field__label" for="rsvp-name">${t.t("rsvp.name")}</label>
          <input class="field__input" id="rsvp-name" name="name" type="text" autocomplete="name" maxlength="80" aria-describedby="rsvp-name-err">
          <p class="field__err" id="rsvp-name-err" hidden>${le()}<span>${t.t("rsvp.errorName")}</span></p>
        </div>

        <div class="rsvp__days" data-field="attending">
          ${l?s`<p class="field__label rsvp__days-legend">${t.t("rsvp.daysLegend")}</p>`:""}
          ${i.map(x=>Ra(t,`day-${x.id}`,s`<legend class="field__label${l?" rsvp__day-label":""}">${l?x.label:t.t("rsvp.attending")}</legend>`))}
          <p class="field__err" id="rsvp-att-err" hidden>${le()}<span>${t.t(l?"rsvp.errorAttendingDays":"rsvp.errorAttending")}</span></p>
        </div>

        <div class="field rsvp__if-yes" data-field="companions">
          <span class="field__label" id="rsvp-comp-label">${t.t("rsvp.companions")}</span>
          <div class="stepper-row">
            <div class="stepper" role="group" aria-labelledby="rsvp-comp-label">
              <button type="button" class="stepper__btn" data-step="-1" aria-label="${t.t("rsvp.companionsLess")}">${w("minus",18)}</button>
              <output class="stepper__val" name="companions" aria-live="polite" aria-labelledby="rsvp-comp-label">0</output>
              <button type="button" class="stepper__btn" data-step="1" aria-label="${t.t("rsvp.companionsMore")}" data-max="${o}">${w("plus",18)}</button>
            </div>
            <span class="stepper__max">${t.t("rsvp.companionsMax",{max:o})}</span>
          </div>
        </div>

        <div class="field rsvp__if-yes" data-field="allergies">
          <label class="field__label" for="rsvp-allergies">${t.t("rsvp.allergies")}</label>
          <input class="field__input" id="rsvp-allergies" name="allergies" type="text" maxlength="200" placeholder="${t.t("rsvp.allergiesPlaceholder")}">
          <label class="rsvp__consent" hidden>
            <input type="checkbox" name="allergiesConsent" aria-describedby="rsvp-consent-err">
            <span>${t.t("rsvp.allergiesConsent")}</span>
          </label>
          <p class="field__err" id="rsvp-consent-err" hidden>${le()}<span>${t.t("rsvp.errorConsent")}</span></p>
        </div>

        <div class="field" data-field="notes">
          <label class="field__label" for="rsvp-notes">${t.t("rsvp.notes")}</label>
          <textarea class="field__input field__input--area" id="rsvp-notes" name="notes" rows="3" maxlength="500" placeholder="${t.t("rsvp.notesPlaceholder")}"></textarea>
        </div>

        <p class="rsvp__neterr" role="alert" hidden>${le()}<span>${t.t("rsvp.errorNetwork")}</span></p>

        ${r.endpoint&&r.turnstileSiteKey?s`<div class="rsvp__captcha cf-turnstile" data-sitekey="${r.turnstileSiteKey}" data-size="flexible" data-language="auto"></div>`:""}
        <button type="submit" class="btn btn--solid btn--block rsvp__submit">
          <span class="rsvp__submit-txt">${w("send",17)}${t.t("rsvp.submit")}</span>
          <span class="rsvp__sending" aria-hidden="true"><span class="rsvp__spinner"></span>${t.t("rsvp.sending")}…</span>
        </button>
        <p class="rsvp__sending-note" aria-hidden="true">${t.t("rsvp.sendingNote")}</p>
      </form>

      <div class="rsvp__done" hidden tabindex="-1">
        ${B("porta-blu","rsvp__art")}
        <p class="lbl rsvp__received">${w("check",16,{strokeWidth:2})}${t.t("rsvp.received")}</p>
        <h2 class="title rsvp__thanks"></h2>
        <p class="body rsvp__thanks-text"></p>
        <div class="card rsvp__yours">
          <p class="lbl">${t.t("rsvp.yours")}</p>
          <dl class="rsvp__recap" role="status"></dl>
          <div class="btn-row">
            <button type="button" class="btn btn--line rsvp__edit">${w("edit",16)}${t.t("rsvp.edit")}</button>
            <button type="button" class="btn btn--solid" data-ics="${h}">${w("calendar")}${t.t("actions.calendar")}</button>
          </div>
        </div>
        <p class="rsvp__saved">${y?t.t("rsvp.editUntil",{date:y}):t.t("rsvp.saved")}</p>
      </div>
    </div>`}function Pa(e,t,a){P(e),gt(e,t,a)}var ge={};N(ge,{meta:()=>za,render:()=>Oa});var za={};function Oa(e){return s`${L(e.eyebrow,e.title)}
    ${e.photo?.src?s`<div class="free__photo">${Q(e.photo)}</div>`:""}
    ${e.text?s`<p class="body free__text">${U(e.text)}</p>`:""}
    ${B("ramo","free__ramo")}`}var Ve={};N(Ve,{meta:()=>Va,render:()=>ja});var Va={band:!1};function ja(e,t){let{couple:a,event:n}=t.content;return s`${B("arco-finale","closing__art")}
    <div class="closing__body">
      ${W("closing__lemon")}
      ${e.message?s`<p class="closing__msg">${e.message}</p>`:""}
      ${e.signoff?s`<p class="closing__signoff">${e.signoff}</p>`:""}
      <p class="closing__names">${a.partner1} <span class="names__and">&amp;</span> ${a.partner2}</p>
      <p class="lbl closing__date">${t.fmt.dateNumeric(n.start)} · ${n.city||n.place}</p>
      <a class="closing__signature" href="https://unfoldinvites.com" target="_blank" rel="noopener" aria-label="${t.t("signatureLabel")}">${t.t("signature")}</a>
    </div>`}function $t(e){let{couple:t,event:a}=e.content;return Y({title:a.calendarTitle||`${t.partner1} & ${t.partner2}`,start:a.start,durationMinutes:480,location:a.place,filename:"matrimonio.ics"})}function Ha(e){let{event:t}=e.content,a=e.content.meta?.timeZone||"Europe/Rome",n=r=>new Intl.DateTimeFormat(e.locale,{...r,timeZone:a}).format(new Date(t.start));return{weekday:n({weekday:"long"}),day:n({day:"numeric"}),month:n({month:"long"}),year:n({year:"numeric"})}}var wt={meta:{band:!1,fullscreen:!0},render(e,t){let{couple:a,event:n}=t.content,r=!!e.photo?.src,o=Ha(t);return s`${ee("band--tall")}
      <div class="branch branch--l" aria-hidden="true"></div>
      <div class="branch branch--r" aria-hidden="true"></div>
      <div class="cover cover--std">
        <p class="lbl cover__intro cover__intro--std">${e.intro}</p>
        ${ve(a)}
        ${e.outro?s`<p class="cover__outro">${e.outro}</p>`:""}
        ${W("cover__lemon")}
        <div class="arch arch--tall cover__arch${r?" arch--photo":""}"><div class="arch__in">
          ${r?Q(e.photo,"arch__img",{eager:!0}):s`<div class="arch__bay" data-bay role="img" aria-label="${t.t("cover.bayAlt")}"></div>`}
        </div></div>
        <p class="bigdate" aria-label="${t.fmt.dateLong(n.start)}">
          <span class="bigdate__side" aria-hidden="true">${o.weekday}</span>
          <span class="bigdate__day" aria-hidden="true">${o.day}</span>
          <span class="bigdate__side" aria-hidden="true">${o.month}</span>
        </p>
        <p class="bigdate__year" aria-hidden="true">${o.year}</p>
        <p class="lbl cover__place">${n.place}</p>
        <div class="btn-row"><button type="button" class="btn btn--solid" data-ics="${$t(t)}">${w("calendar")}${t.t("actions.addCalendar")}</button></div>
        <a class="cover__scroll" href="#after-cover" aria-label="${t.t("cover.scrollHint")}">${w("arrow-down",26,{strokeWidth:1.3})}</a>
      </div>
      <span id="after-cover" class="visually-hidden"></span>`},enhance(e,t,a){P(e);let n=e.querySelector("[data-bay]");n&&ue(n,a)}},Qa=[["days","countdown.days"],["hours","countdown.hours"],["minutes","countdown.minutes"]],xt={meta:{band:!1},render(e,t){let a=_e(t.content.event.start);return s`<div class="cdband tone-dark">
      ${e.eyebrow?s`<p class="lbl cdband__lbl">${e.eyebrow}</p>`:""}
      ${a.done?s`<p class="cdband__done">${e.doneMessage}</p>`:s`<div class="cdband__row" role="timer" aria-label="${t.t("countdown.label",a)}">
        ${Qa.map(([n,r])=>s`<div class="cdband__cell">
          <span class="cdband__num" data-cd-unit="${n}" aria-hidden="true">${ie(oe(n,a))}</span>
          <span class="cdband__unit" aria-hidden="true">${t.t(r)}</span>
        </div>`)}
      </div>
      ${e.after?s`<p class="cdband__after">${e.after}</p>`:""}`}
    </div>`},enhance(e,t,a){let n=e.querySelector(".cdband__row");n&&ye(n,a.content.event.start,{onMinute:r=>n.setAttribute("aria-label",a.t("countdown.label",r)),onDone:()=>{n.remove(),e.querySelector(".cdband__after")?.remove()}})}},kt={meta:{},render(e){let t=(e.photos||[]).find(a=>a?.src);return s`${L(e.eyebrow,e.title)}
      ${t?s`<div class="arch story__arch"><div class="arch__in">${Q(t,"arch__img")}</div></div>`:B("chiesa","std-where__art")}
      ${e.text?s`<p class="body story__text">${U(e.text)}</p>`:""}`}},St={meta:{band:!1,tone:"dark"},render(e,t){let{couple:a,event:n}=t.content;return s`${B("baia-tramonto","stdclose__art")}
      <div class="stdclose__body">
        ${e.message?s`<p class="stdclose__msg">${e.message}</p>`:""}
        ${e.signoff?s`<p class="lbl stdclose__lbl">${e.signoff}</p>`:""}
        <p class="stdclose__names">${a.partner1} <span class="names__and">&amp;</span> ${a.partner2}</p>
        <p class="stdclose__date">${t.fmt.dateLong(n.start)}</p>
        <div class="btn-row btn-row--light">
          <button type="button" class="btn btn--cream" data-ics="${$t(t)}">${w("calendar")}${t.t("actions.calendar")}</button>
          <button type="button" class="btn btn--line-light" data-replay hidden>${w("replay")}${t.t("actions.replay")}</button>
        </div>
        <a class="closing__signature" href="https://unfoldinvites.com" target="_blank" rel="noopener" aria-label="${t.t("signatureLabel")}">${t.t("signature")}</a>
      </div>`},enhance(e){P(e)}};var Mt={cover:Ee,scratch:Le,countdown:Ce,ceremony:Ae,schedule:Be,welcome:Te,dresscode:De,story:Ie,gallery:Fe,travel:Re,gifts:Ne,faq:Pe,rsvp:Oe,free:ge,closing:Ve},Et={cover:wt,countdown:xt,story:kt,free:ge,closing:St};function Lt(e){return function(a,n={}){let r={},o=a.content.tier||"complete",i=n.sectionTiers||{},l=Array.isArray(a.content.days)?a.content.days:[],d=null,y=null,h=[],x=(c,v)=>typeof c=="string"&&typeof v=="string"&&c.trim().toLocaleLowerCase()===v.trim().toLocaleLowerCase();for(let c of a.content.sections||[]){if(!c||c.enabled===!1||!e[c.type]||o==="essential"&&i[c.type]==="complete")continue;if(c.day&&l.length>1&&c.day!==d){let u=l.findIndex(A=>A.id===c.day),f=l[u];if(f){let A=x(f.title,c.title)?"":f.title;h.push({id:`giorno-${f.id}`,section:null,mod:null,markup:V(Wa({...f,title:A},u,l.length,a))}),d=c.day,y=f}}let v=e[c.type];r[c.type]=(r[c.type]||0)+1;let S=c.id||(r[c.type]>1?`${c.type}-${r[c.type]}`:c.type),p=v.meta||{},E;try{let u=!!(y&&c.day===y.id);E=v.render(c,a,{dayShown:u,dayDate:u?y.date:null})}catch(u){typeof console<"u"&&console.error(`[sezione ${c.type}]`,u);continue}if(!E||!V(E).trim())continue;let _=["sec",`sec--${c.type}`,p.tone==="dark"?"tone-dark":"tone-light",p.fullscreen?"sec--full":""].filter(Boolean).join(" "),C=p.band===!1?"":ee(p.tone==="dark"?"band--dark":"");h.push({id:S,section:c,mod:v,markup:V(s`<section id="${S}" class="${_}" data-section="${c.type}">${C}<div class="sec__in">${E}</div></section>`)})}return h}}function Wa(e,t,a,n){let r=n.fmt.dayMonth(`${e.date}T12:00:00`);return s`<div class="day-marker" id="giorno-${e.id}" data-day="${e.id}">
    <div class="day-marker__frame">
      <p class="lbl">${n.t("day.label",{n:t+1,total:a})}</p>
      <p class="day-marker__date">${r}</p>
      ${e.title?s`<p class="day-marker__title">${e.title}</p>`:""}
    </div>
  </div>`}var ls=Lt(Mt),Ct=Lt(Et);var Ya="cubic-bezier(.22,1.25,.36,1)",qt=[["paese",40,350],["barche",95,450],["tag",140,650],["limoni",185,550]],At=6;function Ga(e){let{couple:t,event:a,envelope:n}=e.content,r=e.fmt.dateLong(a.start);return V(s`<section class="pop" data-state="closed" aria-label="${n?.eyebrow||"Save the date"}">
    <div class="band" aria-hidden="true"></div>
    <header class="pop__head">
      <p class="lbl">${r}</p>
      <p class="pop__place">${a.city||a.place}</p>
    </header>
    <div class="pop__area">
      <div class="pop__stage" role="img" aria-label="${e.t("popup.sceneAlt",{names:`${t.partner1} & ${t.partner2}`})}">
        <div class="pop__card">
          <div class="pop__wall"></div>
          <div class="pop__floor"><div class="pop__floor-in"></div><div class="pop__floor-out"></div></div>
          ${qt.map(([o,i,l])=>s`<div class="pop__layer pop__layer--${o}" style="--z:${i}px" data-delay="${l}">
            ${o==="tag"?s`<div class="pop__tag"><p class="lbl">${n?.eyebrow||"Save the date"}</p><p class="pop__tag-names">${t.partner1} &amp; ${t.partner2}</p><p class="pop__tag-date">${e.fmt.dateNumeric(a.start)}</p></div>`:s`<div class="pop__img"></div>`}
          </div>`)}
        </div>
      </div>
      <div class="pop__env" aria-hidden="true">
        <p class="lbl pop__env-lbl">${n?.eyebrow||"Save the date"}</p>
        <p class="pop__env-names">${t.partner1} &amp; ${t.partner2}</p>
      </div>
      <button type="button" class="pop__toggle" aria-expanded="false" aria-label="${e.t("popup.open")}"></button>
      <p class="pop__hint" aria-hidden="true"><span>${n?.hint||""}</span></p>
    </div>
    <div class="btn-row pop__after" hidden>
      <button type="button" class="btn btn--solid pop__cal">${w("calendar")}${e.t("actions.calendar")}</button>
      <button type="button" class="btn btn--line pop__replay">${w("replay")}${e.t("actions.replay")}</button>
    </div>
    <a class="pop__scroll" href="#cover">${e.t("popup.scroll")}${w("arrow-down",18,{strokeWidth:1.3})}</a>
  </section>`)}function Bt(e,t,{onOpen:a}={}){let n=document.getElementById("invito")??e;n.insertAdjacentHTML("afterbegin",Ga(t));let r=n.querySelector(".pop"),o=$=>r.querySelector($),i=o(".pop__card"),l=o(".pop__floor"),d=o(".pop__stage"),y=o(".pop__env"),h=o(".pop__toggle"),x=o(".pop__after"),c=[...r.querySelectorAll(".pop__layer")],v=t.reducedMotion||typeof r.animate!="function";v&&r.classList.add("is-reduced");let S=document.querySelector("#invito [data-ics]");S?o(".pop__cal").dataset.ics=S.dataset.ics:o(".pop__cal").remove(),P(r);let p=null;!v&&ke()&&(p=Se("baia-loop",{loop:!0,cls:"pop__video"}),o(".pop__wall").append(p));let E=()=>{let $=d.clientWidth/320||1;c.forEach((D,X)=>D.style.setProperty("--zz",`${Math.round(qt[X][1]*$)}px`))};E(),addEventListener("resize",E);let _=$=>`translateZ(var(--zz)) rotateX(${$}deg)`,C=[],u="closed",f=($,D,X)=>{let K=se($,D,{fill:"both",...X});return K&&C.push(K),at(K)},A=$=>{l.style.transform=`rotateX(${$?90:180}deg)`,c.forEach(D=>{D.style.transform=_($?0:-90)})},T=()=>{C.forEach($=>$.cancel()),C=[],u="closed",r.dataset.state="closed",A(!1),y.style.visibility="",d.style.opacity="0",i.style.transform="",x.hidden=!0,h.hidden=!1,h.setAttribute("aria-expanded","false"),p?.pause(),z=null},j=()=>{A(!0),C.forEach($=>$.cancel()),C=[],y.style.visibility="hidden",d.style.opacity="1",u="open",r.dataset.state="open",h.setAttribute("aria-expanded","true"),h.hidden=!0,x.hidden=!1,p&&p.play().catch(()=>{})},H=!0,m=async()=>{if(u!=="closed")return;if(u="opening",r.dataset.state="opening",H&&(H=!1,a?.()),G(),navigator.vibrate?.(8),d.style.opacity="1",v){await Promise.all([f(y,[{opacity:1},{opacity:0}],{duration:400}),f(d,[{opacity:0},{opacity:1}],{duration:400})]),j();return}let $=f(y,[{transform:"none",opacity:1},{transform:"translateY(-35%) rotateX(70deg)",opacity:0}],{duration:650,easing:"cubic-bezier(.5,0,.7,.4)"}),D=f(l,[{transform:"rotateX(180deg)"},{transform:"rotateX(90deg)"}],{duration:900,delay:400,easing:"cubic-bezier(.3,.1,.25,1)"}),X=c.map(K=>f(K,[{transform:_(-90)},{transform:_(0)}],{duration:700,delay:400+Number(K.dataset.delay),easing:Ya}));await Promise.all([$,D,...X]),u==="opening"&&j()};h.addEventListener("click",m),o(".pop__replay").addEventListener("click",()=>{T(),requestAnimationFrame(()=>requestAnimationFrame(m)),h.focus({preventScroll:!0})}),document.addEventListener("unfold:replay",()=>{r.scrollIntoView({behavior:v?"auto":"smooth"}),T(),setTimeout(m,v?0:500)});let k=$=>Math.max(-1,Math.min(1,$)),M=0,q=0,I=0,F=0,b=-1e9,g=!1,R=!1,z=null;function ce($){$.beta==null||$.gamma==null||(z||(z={b:$.beta,g:$.gamma}),z.b+=($.beta-z.b)*.005,z.g+=($.gamma-z.g)*.005,M=k(($.gamma-z.g)/20),q=k(($.beta-z.b)/20),g=!0)}function G(){if(R||v)return;R=!0;let $=window.DeviceOrientationEvent;$&&(typeof $.requestPermission=="function"?$.requestPermission().then(D=>{D==="granted"&&addEventListener("deviceorientation",ce)}).catch(()=>{}):addEventListener("deviceorientation",ce))}let Z=o(".pop__area");Z.addEventListener("pointermove",$=>{if(g)return;let D=Z.getBoundingClientRect();M=k((($.clientX-D.left)/D.width-.5)*2),q=k((($.clientY-D.top)/D.height-.5)*2),b=performance.now()}),Z.addEventListener("pointerleave",()=>{g||(M=0,q=0,b=-1e9)});let J=!0;"IntersectionObserver"in window&&new IntersectionObserver(([$])=>{J=$.isIntersecting,p&&u==="open"&&(J?p.play().catch(()=>{}):p.pause())}).observe(r);function ae($){if(requestAnimationFrame(ae),u!=="open"||v||!J){I=0,F=0,u!=="open"&&(i.style.transform="");return}let D=M,X=q;!g&&$-b>=2500&&(D=Math.sin($/2600)/3,X=Math.sin($/3700)/4),I+=(D-I)*.08,F+=(X-F)*.08,i.style.transform=`rotateX(${(-16-F*At).toFixed(2)}deg) rotateY(${(I*At).toFixed(2)}deg)`}return v||requestAnimationFrame(ae),T(),r}st({renderSections:Ct,mountOpening:Bt,sealed:!1});
