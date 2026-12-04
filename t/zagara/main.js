var Lt=Object.defineProperty;var I=(e,t)=>{for(var n in t)Lt(e,n,{get:t[n],enumerable:!0})};function Pe(e,t,n,a){return new Intl.DateTimeFormat(t,{timeZone:a,...n}).formatToParts(e)}function J(e,t){return e.find(n=>n.type===t)?.value??""}function ze(e,t){return e&&e.charAt(0).toLocaleUpperCase(t)+e.slice(1)}function Oe(e,t){return{dateLong(n){let a=new Date(n),r=new Intl.DateTimeFormat(e,{timeZone:t,weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(a);return ze(r,e)},dayMonth(n){let a=new Date(n),r=new Intl.DateTimeFormat(e,{timeZone:t,weekday:"long",day:"numeric",month:"long"}).format(a);return ze(r,e)},weekdayDay(n){return this.dayMonth(n)},dayMonthYear(n){let a=new Date(n);return new Intl.DateTimeFormat(e,{timeZone:t,day:"numeric",month:"long",year:"numeric"}).format(a)},dateNumeric(n,a=" \xB7 "){let r=Pe(new Date(n),e,{day:"2-digit",month:"2-digit",year:"numeric"},t);return[J(r,"day"),J(r,"month"),J(r,"year")].join(a)},time(n){let a=Pe(new Date(n),e,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"},t);return`${J(a,"hour")}:${J(a,"minute")}`}}}function fe(e,t=Date.now()){let n=Math.max(0,Math.floor((new Date(e).getTime()-t)/1e3)),a=Math.floor(n/86400);n-=a*86400;let r=Math.floor(n/3600);n-=r*3600;let i=Math.floor(n/60),o=n-i*60;return{days:a,hours:r,minutes:i,seconds:o,done:new Date(e).getTime()<=t}}var Ve=e=>String(e).padStart(2,"0");function je(e,t){let n=e.meta?.lang||"it",a=Oe(n,e.meta?.timeZone||"Europe/Rome");function r(o,l={}){let d=t[o];if(d==null&&"count"in l){let b=new Intl.PluralRules(n).select(l.count);d=t[`${o}.${b}`]??t[`${o}.other`]}return d==null?(console.warn(`[i18n] chiave mancante: ${o}`),o):d.replace(/\{(\w+)\}/g,(b,_)=>l[_]??`{${_}}`)}let i=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;return{content:e,strings:t,locale:n,fmt:a,t:r,reducedMotion:i}}var He=Symbol("raw");function P(e){return{[He]:!0,value:String(e??"")}}function Qe(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function he(e){return e==null||e===!1||e===!0?"":Array.isArray(e)?e.map(he).join(""):typeof e=="object"&&e[He]?e.value:Qe(e)}function s(e,...t){let n=e[0];for(let a=0;a<t.length;a+=1)n+=he(t[a])+e[a+1];return P(n)}function z(e){return he(e)}function H(e){return P(String(e??"").split(`
`).map(Qe).join("<br>"))}var Ct="M48.2,0.0 Q48.6,6.9 45.3,13.3 Q45.1,20.8 41.5,26.6 Q37.8,32.6 31.2,36.0 Q26.3,40.9 19.5,42.7 Q13.8,47.6 7.0,48.8 Q-0.3,52.6 -7.5,52.4 Q-15.2,51.9 -21.6,47.4 Q-28.9,45.0 -34.0,39.2 Q-38.7,33.9 -40.4,26.0 Q-46.1,20.9 -48.2,14.2 Q-50.3,7.4 -48.4,0.0 Q-49.0,-7.0 -45.8,-13.4 Q-44.5,-20.3 -39.7,-25.5 Q-37.0,-32.1 -31.4,-36.3 Q-27.8,-43.9 -22.0,-48.2 Q-15.3,-52.0 -7.4,-51.8 Q-0.0,-53.8 7.4,-51.6 Q15.1,-51.5 21.6,-47.4 Q27.6,-43.5 31.3,-36.2 Q37.6,-32.5 40.9,-26.3 Q46.7,-21.1 48.8,-14.3 Q50.4,-7.5 48.2,0.0 Z",Ka=`
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="g-seal" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#E3D3BA"/><stop offset="0.55" stop-color="#C2A988"/><stop offset="1" stop-color="#9C8263"/>
    </radialGradient>
    <radialGradient id="g-seal-pearl" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#FBF7F1"/><stop offset="0.5" stop-color="#EFE6DA"/><stop offset="1" stop-color="#CDBFAD"/>
    </radialGradient>
    <path id="p-seal-edge" d="${Ct}"/>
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
</svg>`;function Z(e,t=16,{strokeWidth:n=1.5,cls:a=""}={}){let[r,i]=Array.isArray(t)?t:[t,t];return P(`<svg class="icon ${a}" width="${r}" height="${i}" fill="none" stroke="currentColor" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-${e}"/></svg>`)}var We="unfold:music",At=.6;function qt(){try{return sessionStorage.getItem(We)}catch{return null}}function Ue(e){try{sessionStorage.setItem(We,e)}catch{}}function Ye(e,{buttonInner:t}={}){let n=e.content.music?.src;if(!n)return null;let a=null,r=null,i=null,o=!1,l=!1,d=null,b=()=>{if(a)return;a=new Audio,a.src=n,a.loop=!0,a.preload="auto",a.setAttribute("playsinline","");let m=window.AudioContext||window.webkitAudioContext;if(m)try{r=new m,i=r.createGain(),i.gain.value=0,r.createMediaElementSource(a).connect(i).connect(r.destination)}catch{r=null,i=null}i||(a.volume=0)},_=(m,E,y=0)=>{if(i&&r){let B=r.currentTime+y/1e3;i.gain.cancelScheduledValues(r.currentTime),i.gain.setValueAtTime(i.gain.value,r.currentTime),i.gain.setValueAtTime(i.gain.value,B),i.gain.linearRampToValueAtTime(m,B+E/1e3)}else if(a){let B=performance.now()+y,f=a.volume,v=q=>{let h=Math.min(1,Math.max(0,(q-B)/E));try{a.volume=f+(m-f)*h}catch{}h<1&&requestAnimationFrame(v)};requestAnimationFrame(v)}},g=()=>{d&&(d.dataset.playing=String(o),d.setAttribute("aria-pressed",String(o)),d.setAttribute("aria-label",e.t(o?"music.pause":"music.play")))},c=({delay:m=0,fade:E=2e3}={})=>{b(),r?.resume?.();let y=a.play();o=!0,g(),_(At,E,m),y?.catch?.(()=>{o=!1,g()})},u=(m=300)=>{!a||!o||(o=!1,g(),_(0,m),setTimeout(()=>{o||a.pause()},m+20))},x=m=>{m.insertAdjacentHTML("beforeend",z(s`<button type="button" class="music" data-playing="false" aria-pressed="false" aria-label="${e.t("music.play")}">
      ${t?P(t):s`<span class="music__bars" aria-hidden="true"><span></span><span></span><span></span></span>
      ${Z("speaker-off",18,{cls:"music__off"})}`}
    </button>`)),d=m.querySelector(".music"),d.addEventListener("click",()=>{o?(u(),Ue("off")):(c({fade:600}),Ue("on"))}),Bt(d),g()};return document.addEventListener("visibilitychange",()=>{document.hidden?(l=o,o&&(o=!1,a?.pause(),g())):l&&(l=!1,r?.resume?.(),a?.play().then(()=>{o=!0,g()}).catch(()=>{}))}),{onEnvelopeTap(){qt()!=="off"&&c({delay:500,fade:2e3})},mountButton:x,get playing(){return o}}}function Bt(e){let t=[],n=0,a=()=>{t=[...document.querySelectorAll(".tone-dark")].map(l=>{let d=l.getBoundingClientRect();return[d.top+scrollY,d.bottom+scrollY]})},r=()=>{n=0;let l=e.getBoundingClientRect(),d=l.top+l.height/2+scrollY;e.classList.toggle("music--on-dark",t.some(([b,_])=>d>=b&&d<=_))},i=()=>{n||(n=requestAnimationFrame(r))};addEventListener("scroll",i,{passive:!0});let o=document.getElementById("invito");o&&"ResizeObserver"in window?new ResizeObserver(()=>{a(),i()}).observe(o):addEventListener("resize",()=>{a(),i()}),a(),i()}var Tt=`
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
</svg>`;function Ge(e=document){if(e.getElementById("unfold-sprite"))return;let t=e.createElement("div");t.id="unfold-sprite",t.innerHTML=Tt,e.body.prepend(t)}function w(e,t=16,{strokeWidth:n=1.5,cls:a=""}={}){return P(`<svg class="icon ${a}" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-${e}"/></svg>`)}var Q=(e="")=>P(`<svg class="limone ${e}" width="120" height="16" aria-hidden="true" focusable="false"><use href="#s-limone"/></svg>`),Y=(e="")=>P(`<div class="band ${e}" aria-hidden="true"></div>`),Je='<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 1c3 3 4 7 0 18C6 8 7 4 10 1z" fill="#FFFDF6" stroke="#E6D9BF" stroke-width=".6"/><path d="M10 4v12" stroke="#EADFC6" stroke-width=".5"/></svg>';function ae(e,t=10){if(!e||typeof e.animate!="function")return;let n=e.clientWidth||320,a=Math.max(e.clientHeight,260);for(let r=0;r<t;r+=1){let i=document.createElement("span");i.className="petal",i.innerHTML=Je;let o=Math.random()*n,l=12+Math.random()*10;i.style.left=`${o}px`,i.style.width=`${l}px`,i.style.height=`${l}px`,e.append(i);let d=(Math.random()-.5)*120,b=(Math.random()-.5)*540,_=i.animate([{transform:"translate(0,-30px) rotate(0deg)",opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.75},{transform:`translate(${d}px, ${a}px) rotate(${b}deg)`,opacity:0}],{duration:2600+Math.random()*1800,delay:Math.random()*600,easing:"cubic-bezier(.3,.2,.6,1)",fill:"both"});_.onfinish=()=>i.remove(),_.oncancel=()=>i.remove()}}function Ze(e,{reduced:t}){if(t||!("IntersectionObserver"in window))return;document.documentElement.classList.add("js-reveal");let n=new IntersectionObserver(a=>{a.forEach(r=>{r.isIntersecting&&(n.unobserve(r.target),r.target.classList.add("is-in"))})},{threshold:.15});e.querySelectorAll(".sec:not(.sec--cover), .day-marker").forEach(a=>{a.getBoundingClientRect().height>innerHeight*5?a.classList.add("is-in"):n.observe(a)})}function V(e,t,n){if(!e)return null;if(typeof e.animate!="function"){let a=t[t.length-1];return Object.assign(e.style,a),null}return e.animate(t,{fill:"both",...n})}function ne(e){return e?.finished?.catch(()=>{})??Promise.resolve()}var ve=null;function re(e){if(!ve){let t=document.querySelector('link[rel="stylesheet"][href*="styles/tokens.css"]');ve=t?new URL("../",t.href).href:new URL("./",location.href).href}return ve+e}function _e(){let e=document.createElement("video");return!!(e.canPlayType?.('video/webm; codecs="vp9"')||e.canPlayType?.('video/mp4; codecs="avc1.42E01E"')||e.canPlayType?.("video/mp4"))}function be(e,{loop:t=!1,poster:n=null,cls:a=""}={}){let r=document.createElement("video");r.className=a,r.muted=!0,r.defaultMuted=!0,r.playsInline=!0,r.setAttribute("playsinline",""),r.setAttribute("muted",""),r.setAttribute("aria-hidden","true"),r.setAttribute("tabindex","-1"),r.disablePictureInPicture=!0,r.preload="auto",r.loop=t,n&&(r.poster=re(n));for(let[i,o]of[["webm","video/webm"],["mp4","video/mp4"]]){let l=document.createElement("source");l.src=re(`assets/video/${e}.${i}`),l.type=o,r.append(l)}return r}function se(e,t){if(t.reducedMotion||!_e())return;let n=()=>{let a=be("baia-loop",{loop:!0,cls:"arch__video"});a.addEventListener("playing",()=>e.classList.add("is-playing"),{once:!0}),e.append(a),"IntersectionObserver"in window?new IntersectionObserver(([r])=>{r.isIntersecting?a.play().catch(()=>{}):a.pause()}).observe(e):a.play().catch(()=>{})};document.documentElement.classList.contains("is-sealed")?document.addEventListener("unfold:opened",n,{once:!0}):n()}var Ke=26,Dt=.55;function It(){return new Promise(e=>{let t=new Image;t.onload=()=>e(t),t.onerror=()=>e(null),t.src=re("assets/art/gratta.webp")})}function Rt(e,t,n){e.save(),e.beginPath(),e.arc(t/2,t/2,t/2,0,Math.PI*2),e.clip(),n?e.drawImage(n,0,0,t,t):(e.fillStyle="#E9C65A",e.fillRect(0,0,t,t)),e.restore()}function Xe(e,t,n,a){let r=e.querySelector(".scr"),i=e.querySelector(".scr__hint"),o=e.querySelector("[data-scratch-reveal]"),l=[...e.querySelectorAll("[data-disc]")],d=(b=!1)=>{if(r.dataset.state!=="covered")return;r.dataset.state="revealing";let g=[...e.querySelectorAll(".disc canvas, .disc__cover")].map(u=>V(u,[{opacity:1},{opacity:0}],{duration:400,easing:"ease-out"})),c=()=>{let u=a();b&&u?.focus({preventScroll:!0}),n.reducedMotion||ae(e.querySelector(".petals"),16)};g[0]?g[0].onfinish=c:c()};o.addEventListener("click",()=>d(!0)),!n.reducedMotion&&It().then(b=>{let _=l.length,g=!1;l.forEach(c=>{let u=c.querySelector(".disc__cover"),x=c.querySelector(".disc__face").clientWidth||100,m=document.createElement("canvas");m.setAttribute("aria-hidden","true"),m.className="disc__canvas";let E=Math.min(window.devicePixelRatio||1,3);m.width=Math.round(x*E),m.height=Math.round(x*E);let y=m.getContext("2d");if(!y)return;y.scale(E,E),Rt(y,x,b),u.after(m),u.hidden=!0;let B=6,f=x/2,v=[];for(let $=B/2;$<x;$+=B)for(let k=B/2;k<x;k+=B)(k-f)**2+($-f)**2<=f*f&&v.push({x:k,y:$,done:!1});let q=0,h=!1,M=(Ke/2+1)**2,L=($,k)=>{let F=k.x-$.x,te=k.y-$.y,Et=F*F+te*te||1;for(let W of v){if(W.done)continue;let Re=Math.max(0,Math.min(1,((W.x-$.x)*F+(W.y-$.y)*te)/Et)),Ne=$.x+Re*F-W.x,Fe=$.y+Re*te-W.y;Ne*Ne+Fe*Fe<=M&&(W.done=!0,q+=1)}},p=$=>{let k=m.getBoundingClientRect();return{x:($.clientX-k.left)/k.width*x,y:($.clientY-k.top)/k.height*x}},S=($,k)=>{L($,k),y.save(),y.globalCompositeOperation="destination-out",y.lineCap="round",y.lineJoin="round",y.lineWidth=Ke,y.beginPath(),y.moveTo($.x,$.y),y.lineTo(k.x,k.y),y.stroke(),y.restore()},C=()=>{if(h||r.dataset.state!=="covered")return;let $=q/v.length;if(!g&&$>.15&&t.hintHalf&&(g=!0,i.textContent=t.hintHalf),$<Dt)return;h=!0,c.classList.add("is-open");let k=V(m,[{opacity:1},{opacity:0}],{duration:400,easing:"ease-out"}),F=()=>{m.remove()};k?k.onfinish=F:F(),_-=1,_===0&&setTimeout(()=>d(!1),420)},T=null,R=!1;m.addEventListener("pointerdown",$=>{h||r.dataset.state!=="covered"||(R=!0,m.setPointerCapture?.($.pointerId),T=p($),S(T,{x:T.x+.1,y:T.y+.1}),$.preventDefault())}),m.addEventListener("pointermove",$=>{R&&(($.getCoalescedEvents?.()??[$]).forEach(k=>{let F=p(k);S(T,F),T=F}),C())});let O=()=>{R&&(R=!1,C())};m.addEventListener("pointerup",O),m.addEventListener("pointercancel",O),m.addEventListener("lostpointercapture",O)})})}function Nt(){return JSON.parse(document.getElementById("unfold-data").textContent)}function et(e){try{Ft(e)}catch(t){console.error(t)}}function Ft({renderSections:e,mountOpening:t,sealed:n=!0}){let{content:a,strings:r,options:i}=Nt(),o=je(a,r);o.effects={scratch:Xe};let l=document.documentElement;Ge(),!i.open&&n&&l.classList.add("is-sealed");let d=document.getElementById("invito");e(o,{sectionTiers:i.sectionTiers}).forEach(({id:g,section:c,mod:u})=>{if(!u?.enhance)return;let x=document.getElementById(g);if(x)try{u.enhance(x,c,o)}catch(m){console.error(`[sezione ${c.type}]`,m)}}),Ze(d,{reduced:o.reducedMotion}),Pt(d,o);let _=Ye(o,{buttonInner:z(s`${w("speaker-on",22,{strokeWidth:1.6,cls:"music__on"})}${w("speaker-off",22,{strokeWidth:1.6,cls:"music__off"})}`)});_?.mountButton(document.body),i.open?l.classList.remove("is-sealed"):t(document.body,o,{onOpen:()=>_?.onEnvelopeTap()}),document.querySelectorAll("[data-replay]").forEach(g=>{i.open||(g.hidden=!1,g.addEventListener("click",()=>{if(document.querySelector(".pop")){document.dispatchEvent(new CustomEvent("unfold:replay"));return}t(document.body,o,{onOpen:()=>{}})}))}),l.classList.add("is-ready")}function Pt(e,t){let n=e.querySelector(".sec--closing");if(!n||t.reducedMotion||!("IntersectionObserver"in window))return;let a=document.createElement("div");a.className="petals",a.setAttribute("aria-hidden","true"),n.append(a);let r=new IntersectionObserver(([i])=>{i.isIntersecting&&(r.disconnect(),ae(a,12))},{threshold:.6});r.observe(n)}var ge={};I(ge,{enhance:()=>Qt,meta:()=>jt,render:()=>Ht});function ie(e){return`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e)}`}function oe(e){return e.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"")}function ye(e){return String(e??"").replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/([,;])/g,"\\$1")}function zt(e){let t=new Date(e.start),n=new Date(t.getTime()+(e.durationMinutes??120)*6e4);return["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Unfold//Invito//IT","CALSCALE:GREGORIAN","BEGIN:VEVENT",`UID:${e.uid??`${oe(t)}@unfoldinvites.com`}`,`DTSTAMP:${oe(new Date)}`,`DTSTART:${oe(t)}`,`DTEND:${oe(n)}`,`SUMMARY:${ye(e.title)}`,e.location?`LOCATION:${ye(e.location)}`:"",e.description?`DESCRIPTION:${ye(e.description)}`:"","END:VEVENT","END:VCALENDAR"].filter(Boolean).join(`\r
`)}function Ot(e,t="evento.ics"){let n=new Blob([zt(e)],{type:"text/calendar;charset=utf-8"}),a=URL.createObjectURL(n),r=document.createElement("a");r.href=a,r.download=t,document.body.append(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(a),1e3)}function N(e){e.querySelectorAll("[data-ics]").forEach(t=>{t.addEventListener("click",()=>{let n=JSON.parse(t.dataset.ics);Ot(n,n.filename||"evento.ics")})})}function A(e,t,n="",{cls:a=""}={}){return s`<header class="sec-head ${a}">
      ${e?s`<p class="lbl">${e}</p>`:""}
      <h2 class="title">${t}</h2>
      ${Q("sec-head__lemon")}
      ${n}
    </header>`}function j(e,t="photo",{eager:n=!1}={}){return e?.src?s`<img class="${t}" src="${e.src}" alt="${e.alt||""}" loading="${n?"eager":"lazy"}" decoding="async"${e.width?s` width="${e.width}" height="${e.height}"`:""}>`:""}function D(e,t=""){return s`<div class="art art--${e} ${t}" aria-hidden="true"></div>`}function U({title:e,start:t,durationMinutes:n=120,location:a="",filename:r="evento.ics"}){return JSON.stringify({title:e,start:t,durationMinutes:n,location:a,filename:r})}function le(e,t,n,{light:a=!1}={}){let r=U({title:n,start:e.start,durationMinutes:e.durationMinutes??120,location:[e.venue,e.address].filter(Boolean).join(", ")});return!e.mapsQuery&&!e.start?"":s`<div class="btn-row${a?" btn-row--light":""}">
    ${e.mapsQuery?s`<a class="btn btn--solid" href="${ie(e.mapsQuery)}" target="_blank" rel="noopener">${w("pin")}${t.t("actions.maps")}<span class="visually-hidden"> ${t.t("actions.newTab")}</span></a>`:""}
    ${e.start?s`<button type="button" class="btn btn--line" data-ics="${r}">${w("calendar")}${t.t("actions.calendar")}</button>`:""}
  </div>`}function Vt(e){return[e.partner1,e.partner2].some(t=>String(t??"").length>10)}function ce(e,{tag:t="h1",cls:n=""}={}){let a=Vt(e)?" names--long":"",r=s`<span class="names__one">${e.partner1}</span> <span class="names__and">&amp;</span> <span class="names__two">${e.partner2}</span>`;return t==="h1"?s`<h1 class="names${a} ${n}">${r}</h1>`:s`<p class="names${a} ${n}">${r}</p>`}var jt={band:!1,fullscreen:!0};function Ht(e,t){let{couple:n,event:a}=t.content,r=!!e.photo?.src;return s`${Y("band--tall")}
    <div class="branch branch--l" aria-hidden="true"></div>
    <div class="branch branch--r" aria-hidden="true"></div>
    <div class="cover">
      <p class="lbl cover__intro">${e.intro}</p>
      ${ce(n)}
      ${e.outro?s`<p class="cover__outro">${e.outro}</p>`:""}
      ${Q("cover__lemon")}
      <p class="cover__date">${t.fmt.dateLong(a.start)}</p>
      <p class="lbl cover__place">${a.place}</p>
      <div class="arch cover__arch${r?" arch--photo":""}"><div class="arch__in">
        ${r?j(e.photo,"arch__img",{eager:!0}):s`<div class="arch__bay" data-bay role="img" aria-label="${t.t("cover.bayAlt")}"></div>`}
      </div></div>
      <a class="cover__scroll" href="#after-cover" aria-label="${t.t("cover.scrollHint")}">${w("arrow-down",26,{strokeWidth:1.3})}</a>
    </div>
    <span id="after-cover" class="visually-hidden"></span>`}function Qt(e,t,n){let a=e.querySelector("[data-bay]");a&&se(a,n)}var $e={};I($e,{dateParts:()=>tt,enhance:()=>Yt,meta:()=>Ut,render:()=>Wt,revealScratch:()=>at});var Ut={};function tt(e,t){let n=t.content.meta?.timeZone||"Europe/Rome",a=new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"2-digit",year:"numeric",timeZone:n}).formatToParts(new Date(e)),r=i=>a.find(o=>o.type===i)?.value??"";return[r("day"),r("month"),r("year")]}function Wt(e,t){let{couple:n,event:a}=t.content,[r,i,o]=tt(a.start,t),l=[[r,"scratch.day"],[i,"scratch.month"],[o,"scratch.year"]],d=U({title:a.calendarTitle||`${n.partner1} & ${n.partner2}`,start:a.start,durationMinutes:480,location:a.place,filename:"matrimonio.ics"});return s`${A(e.eyebrow,e.title)}
    ${e.lead?s`<p class="phrase scr__lead">${e.lead}</p>`:""}
    <div class="scr" data-state="covered">
      <div class="scr__discs" role="img" aria-label="${t.t("scratch.areaCovered")}"
        data-label-done="${t.t("scratch.areaRevealed",{date:t.fmt.dateLong(a.start),place:a.place})}">
        ${l.map(([b,_])=>s`<div class="disc" data-disc>
          <div class="disc__face" aria-hidden="true"><span class="disc__num${b.length>2?" disc__num--year":""}">${b}</span></div>
          <div class="disc__cover" aria-hidden="true"></div>
          <span class="disc__unit" aria-hidden="true">${t.t(_)}</span>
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
    </div>`}function at(e){let t=e.querySelector(".scr");if(!t||t.dataset.state==="revealed")return null;t.dataset.state="revealed";let n=e.querySelector(".scr__discs");return n.setAttribute("aria-label",n.dataset.labelDone),e.querySelectorAll(".disc__cover, .disc canvas").forEach(a=>a.remove()),e.querySelector(".scr__hint").hidden=!0,e.querySelector("[data-scratch-reveal]").hidden=!0,e.querySelector(".scr__after").hidden=!1,e.querySelector(".scr__cta")}function Yt(e,t,n){N(e);let a=()=>at(e);if(n.effects?.scratch){n.effects.scratch(e,t,n,a);return}e.querySelector("[data-scratch-reveal]").addEventListener("click",()=>{a()?.focus({preventScroll:!0})})}var we={};I(we,{enhance:()=>Xt,meta:()=>Jt,render:()=>Kt});var Gt=["days","hours","minutes","seconds"];function K(e,t){return e==="days"?String(t[e]):Ve(t[e])}function X(e){return P(String(e).split("").map(t=>`<span class="digit"><span class="digit__face">${t}</span></span>`).join(""))}function pe(e){return fe(e)}var de=new Set,nt=null;function rt(){de.forEach(e=>e())}function ue(e,t,{onDone:n,onDigitChange:a,onMinute:r}={}){let i=Gt.map(d=>[d,e.querySelector(`[data-cd-unit="${d}"]`)]).filter(([,d])=>d),o=-1,l=()=>{let d=fe(t);if(d.done){de.delete(l),n?.();return}i.forEach(([b,_])=>{let g=K(b,d),c=_.querySelectorAll(".digit__face");if(c.length!==g.length){_.innerHTML=X(g).value;return}c.forEach((u,x)=>{if(u.textContent!==g[x]){let m=u.textContent;u.textContent=g[x],a?.(u,m,g[x])}})}),d.minutes!==o&&(o=d.minutes,r?.(d))};return l(),de.add(l),nt||setTimeout(()=>{nt=setInterval(rt,1e3),rt()},1e3-Date.now()%1e3),()=>de.delete(l)}var Jt={band:!1},Zt=[["days","countdown.days"],["hours","countdown.hours"],["minutes","countdown.minutes"],["seconds","countdown.seconds"]];function Kt(e,t){let{event:n,couple:a}=t.content,r=pe(n.start),i=U({title:n.calendarTitle||`${a.partner1} & ${a.partner2}`,start:n.start,durationMinutes:480,location:n.place,filename:"matrimonio.ics"});return s`<div class="cd tone-dark">
      ${e.eyebrow?s`<p class="lbl cd__lbl">${e.eyebrow}</p>`:""}
      <h2 class="title cd__title">${r.done?e.doneMessage:e.title}</h2>
      ${r.done?"":s`<div class="cd__grid" role="timer" aria-label="${t.t("countdown.label",r)}">
        ${Zt.map(([o,l])=>s`<div class="cd__cell">
          <div class="cd__ring"><span class="cd__num" data-cd-unit="${o}" aria-hidden="true">${X(K(o,r))}</span></div>
          <span class="cd__unit" aria-hidden="true">${t.t(l)}</span>
        </div>`)}
      </div>
      ${e.after?s`<p class="cd__after">${e.after}</p>`:""}`}
      <p class="cd__when">${t.t("countdown.timeLine",{date:t.fmt.dateLong(n.start),time:t.fmt.time(n.start)})}</p>
      ${r.done?"":s`<button type="button" class="btn btn--cream cd__cal" data-ics="${i}">${w("calendar")}${t.t("actions.addCalendar")}</button>`}
    </div>`}function Xt(e,t,n){N(e);let a=e.querySelector(".cd__grid");a&&ue(a,n.content.event.start,{onMinute:r=>a.setAttribute("aria-label",n.t("countdown.label",r)),onDone:()=>{a.remove(),e.querySelector(".cd__after")?.remove(),e.querySelector(".cd__cal")?.remove(),e.querySelector(".cd__title").textContent=t.doneMessage}})}var xe={};I(xe,{enhance:()=>na,meta:()=>ea,render:()=>aa});var ea={},ta=0;function aa(e,t){let{couple:n}=t.content,a=(e.events||[]).filter(Boolean);if(!a.length)return"";let r=`cer-${ta+=1}`,i=a.length>1;return s`${A(e.eyebrow,e.title)}
    ${i?s`<div class="seg" role="group" aria-label="${t.t("ceremony.choose")}" hidden>
      ${a.map((o,l)=>s`<button type="button" class="seg__btn" aria-pressed="${l===0?"true":"false"}" aria-controls="${r}-${l}">${o.label}</button>`)}
    </div>`:""}
    <div class="places">
      ${a.map((o,l)=>s`<article class="place" id="${r}-${l}" data-place="${l}">
        ${D(l===0?"chiesa":"terrazza","place__art")}
        <div class="card place__card">
          <h3 class="lbl place__label">${o.label}</h3>
          <p class="place__time">${t.fmt.time(o.start)}</p>
          <p class="place__venue">${o.venue}</p>
          ${o.address?s`<p class="place__address">${H(o.address)}</p>`:""}
          ${le(o,t,`${o.label} \xB7 ${n.partner1} & ${n.partner2}`)}
        </div>
      </article>`)}
    </div>`}function na(e){N(e);let t=e.querySelector(".seg");if(!t)return;let n=[...t.querySelectorAll(".seg__btn")],a=[...e.querySelectorAll(".place")],r=l=>{n.forEach((d,b)=>d.setAttribute("aria-pressed",String(l===b))),a.forEach((d,b)=>{d.hidden=l!==b})};t.hidden=!1,e.classList.add("has-tabs"),n.forEach((l,d)=>l.addEventListener("click",()=>r(d)));let i=matchMedia("(min-width: 900px)"),o=()=>{i.matches?(a.forEach(l=>{l.hidden=!1}),t.hidden=!0):(t.hidden=!1,r(Math.max(0,n.findIndex(l=>l.getAttribute("aria-pressed")==="true"))))};i.addEventListener?.("change",o),o()}var Se={};I(Se,{meta:()=>ra,render:()=>sa,vignette:()=>st});var ra={},ke=[["anelli",/cerimon|ceremon|rito|chiesa|church|sì|vows|matrimon|wedding|زفاف|مراسم/i],["calici",/aperitiv|cocktail|drink|brindisi|toast|welcome|benvenut|مشروب/i],["torta",/torta|cake|dolc|dessert|كعك/i],["ballo",/ball|danc|festa|party|music|dj|رقص/i],["fuochi",/fuoch|firework|saluti|goodbye|fine|end|notte|night|ألعاب/i],["tavola",/cena|pranzo|dinner|lunch|banchett|ricevim|reception|menù|menu|عشاء|غداء/i]];function st(e,t){let n=String(e??""),a=ke.find(([,r])=>r.test(n));return a?a[0]:ke[t%ke.length][0]}function sa(e){let t=(e.items||[]).filter(Boolean);return t.length?s`${A(e.subtitle,e.title)}
    <ol class="sched">
      ${t.map((n,a)=>s`<li class="sched__item">
        <span class="sched__vig vig vig--${st(n.title,a)}" aria-hidden="true"></span>
        <span class="sched__line" aria-hidden="true"><i></i></span>
        <span class="sched__text">
          <span class="sched__time">${n.time}</span>
          <span class="sched__title">${n.title}</span>
          ${n.place?s`<span class="sched__place">${n.place}</span>`:""}
        </span>
      </li>`)}
    </ol>`:""}var Me={};I(Me,{enhance:()=>la,meta:()=>oa,render:()=>ia});var oa={tone:"dark"};function ia(e,t){let{couple:n}=t.content;return s`${A(e.eyebrow,e.title)}
    ${D("terrazza-sera","welcome__art")}
    ${e.start?s`<p class="welcome__date">${t.t("welcome.timeLine",{day:t.fmt.dayMonth(e.start),time:t.fmt.time(e.start)})}</p>`:""}
    ${e.venue?s`<p class="welcome__venue">${e.venue}</p>`:""}
    ${e.address?s`<p class="welcome__address">${H(e.address)}</p>`:""}
    ${e.lead?s`<p class="body welcome__lead">${e.lead}</p>`:""}
    ${le(e,t,`${e.title} \xB7 ${n.partner1} & ${n.partner2}`,{light:!0})}`}function la(e){N(e)}var Ee={};I(Ee,{meta:()=>ca,render:()=>pa});var ca={};function da(e){return/^#[0-9a-f]{3,8}$/i.test(e)?e:"#DCCBAE"}function pa(e,t){return s`${A(e.eyebrow,e.title,e.style?s`<p class="dress__style">${e.style}</p>`:"")}
    ${D("dresscode","dress__art")}
    ${e.text?s`<p class="body dress__text">${e.text}</p>`:""}
    ${e.palette?.length?s`<p class="lbl dress__pal">${t.t("dresscode.palette")}</p>
      <ul class="swatches">
        ${e.palette.map(n=>s`<li class="swatch"><span class="swatch__chip" style="background:${da(n.color)}"></span><span class="swatch__name">${n.name}</span></li>`)}
      </ul>`:""}
    ${e.avoid?s`<p class="dress__avoid">${e.avoid}</p>`:""}`}var Le={};I(Le,{meta:()=>ua,render:()=>ma});var ua={};function ma(e,t){let n=(e.photos||[]).find(r=>r?.src),{couple:a}=t.content;return s`${A(e.eyebrow,e.title)}
    ${n?s`<div class="arch story__arch"><div class="arch__in">${j(n,"arch__img")}</div></div>`:D("ramo","story__ramo")}
    ${e.text?s`<p class="body story__text">${H(e.text)}</p>`:""}
    <p class="story__sign">${a.partner1} &amp; ${a.partner2}</p>`}var Ce={};I(Ce,{enhance:()=>_a,meta:()=>ha,render:()=>va});function ot(e,t,n){let a=t.photos||[],r=e.querySelector(".lightbox");if(!r||typeof r.showModal!="function"||!a.length)return;let i=r.querySelector(".lightbox__viewport"),o=r.querySelector(".lightbox__track"),l=[...r.querySelectorAll(".lightbox__slide")],d=r.querySelector(".lightbox__caption"),b=r.querySelector(".lightbox__count"),_=()=>document.dir==="rtl",g=()=>_()?1:-1,c=0,u=null,x=f=>{let v=l[f]?.querySelector("img");v&&!v.src&&(v.src=v.dataset.src)},m=(f=0,v=!1)=>{let q=g()*c*100;o.style.transition=v&&!n.reducedMotion?"transform 320ms cubic-bezier(.22,1,.36,1)":"none",o.style.transform=`translate3d(calc(${q}% + ${f}px), 0, 0)`},E=(f,v=!0)=>{let q=a.length;c=Math.max(0,Math.min(q-1,f)),[c-1,c,c+1].forEach(x),m(0,v),l.forEach((h,M)=>h.setAttribute("aria-hidden",String(M!==c))),d.textContent=a[c].alt||"",b.textContent=n.t("gallery.counter",{n:c+1,total:q}),r.querySelector('[data-lb="prev"]').disabled=c===0,r.querySelector('[data-lb="next"]').disabled=c===q-1};e.querySelectorAll(".gal__btn").forEach(f=>{f.addEventListener("click",()=>{u=f,E(Number(f.dataset.index),!1),r.showModal(),r.querySelector(".lightbox__close").focus()})}),r.addEventListener("click",f=>{let v=f.target.closest("[data-lb]")?.dataset.lb;v==="prev"?E(c-1):v==="next"?E(c+1):v==="close"&&r.close()}),r.addEventListener("keydown",f=>{f.key==="ArrowLeft"&&E(c+(_()?1:-1)),f.key==="ArrowRight"&&E(c+(_()?-1:1))}),r.addEventListener("close",()=>u?.focus());let y=null;i.addEventListener("pointerdown",f=>{f.button&&f.button!==0||(y={x:f.clientX,y:f.clientY,t:performance.now(),id:f.pointerId,dragging:!1})}),i.addEventListener("pointermove",f=>{if(!y||f.pointerId!==y.id)return;let v=f.clientX-y.x,q=f.clientY-y.y;if(!y.dragging){if(Math.abs(v)<6||Math.abs(v)<Math.abs(q))return;y.dragging=!0,i.setPointerCapture?.(f.pointerId)}let h=v>0&&c===0&&!_()||v<0&&c===a.length-1&&!_();m(h?v*.35:v)});let B=f=>{if(!y||f.pointerId!==y.id)return;let v=f.clientX-y.x,q=Math.abs(v)/Math.max(1,performance.now()-y.t)>.5,h=Math.abs(v)>i.clientWidth*.18;if(y.dragging&&(h||q&&Math.abs(v)>20)){let M=v<0?!_():_();E(c+(M?1:-1))}else m(0,!0);y=null};i.addEventListener("pointerup",B),i.addEventListener("pointercancel",B)}var ha={},it=6;function va(e,t){let n=(e.photos||[]).filter(i=>i?.src),a=n.length;if(!a)return"";let r=n.slice(0,it).map((i,o)=>s`<li class="gal__tile">
      <button type="button" class="gal__btn" data-index="${o}" aria-label="${t.t("gallery.open",{n:o+1,total:a})}">${j({...i,alt:""})}</button>
    </li>`);return s`${A(e.eyebrow,e.title,s`<p class="phrase gal__hint">${t.t("gallery.hint")}</p>`)}
    <ul class="gal">${r}</ul>
    ${a>it?s`<button type="button" class="btn btn--line gal__all gal__btn" data-index="0">${t.t("gallery.moreLabel",{total:a})}</button>`:""}
    <dialog class="lightbox" aria-label="${e.title}" aria-roledescription="carosello">
      <button type="button" class="lightbox__btn lightbox__close" data-lb="close" aria-label="${t.t("gallery.close")}">${w("close",22)}</button>
      <span class="lightbox__count"></span>
      <div class="lightbox__viewport">
        <div class="lightbox__track">
          ${n.map((i,o)=>s`<figure class="lightbox__slide" aria-roledescription="foto" aria-label="${t.t("gallery.counter",{n:o+1,total:a})}">
            <img class="lightbox__img" data-src="${i.src}" alt="${i.alt||""}"${i.width?s` width="${i.width}" height="${i.height}"`:""} decoding="async" draggable="false">
          </figure>`)}
        </div>
      </div>
      <p class="lightbox__caption" aria-live="polite"></p>
      <div class="lightbox__bar">
        <button type="button" class="lightbox__btn lightbox__nav" data-lb="prev" aria-label="${t.t("gallery.prev")}">${w("prev",22)}</button>
        <span class="lightbox__swipe" aria-hidden="true">${t.t("gallery.swipe")}</span>
        <button type="button" class="lightbox__btn lightbox__nav" data-lb="next" aria-label="${t.t("gallery.next")}">${w("next",22)}</button>
      </div>
    </dialog>`}var _a=ot;var Ae={};I(Ae,{meta:()=>ba,render:()=>ga});var ba={},ya=new Set(["bed","car","star","pin","calendar"]);function ga(e,t){let n=(e.items||[]).filter(Boolean);return n.length?s`${A(e.eyebrow,e.title)}
    ${D("traghetto","travel__art")}
    <ul class="travel">
      ${n.map(a=>{let r=ya.has(a.icon)?a.icon:"star";return s`<li class="travel__item">
          <span class="travel__ic" aria-hidden="true">${w(r,20)}</span>
          <div class="travel__body">
            <p class="lbl travel__lbl">${t.t(`travel.${r}`)}</p>
            <h3 class="travel__title">${a.title}</h3>
            ${a.text?s`<p class="travel__text">${a.text}</p>`:""}
            ${a.mapsQuery?s`<a class="link-arrow" href="${ie(a.mapsQuery)}" target="_blank" rel="noopener">${t.t("actions.maps")}${w("arrow",16)}<span class="visually-hidden"> ${t.t("actions.newTab")}</span></a>`:""}
          </div>
        </li>`})}
    </ul>`:""}var qe={};I(qe,{enhance:()=>xa,meta:()=>$a,render:()=>wa});function lt(e,t,n){let a=e.querySelector("[data-copy]");if(!a)return;let r=a.querySelector(".iban__copy-txt"),i=e.querySelector("[data-copy-status]"),o;a.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(a.dataset.copy)}catch{let l=document.createElement("textarea");l.value=a.dataset.copy,l.setAttribute("readonly",""),l.style.position="fixed",l.style.opacity="0",document.body.append(l),l.select(),document.execCommand("copy"),l.remove()}r.textContent=n.t("actions.copied"),a.classList.add("is-copied"),i.textContent=n.t("actions.ibanCopied"),clearTimeout(o),o=setTimeout(()=>{r.textContent=n.t("actions.copy"),a.classList.remove("is-copied"),i.textContent=""},2e3)})}var $a={};function wa(e,t){return s`${A(e.eyebrow,e.title,e.lead?s`<p class="phrase gifts__lead">${e.lead}</p>`:"")}
    ${D("vespa","gifts__art")}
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
    <p class="phrase gifts__thanks">${t.t("gifts.thanks")}</p>`}var xa=lt;var Be={};I(Be,{enhance:()=>Ea,meta:()=>ka,render:()=>Ma});function ct(e){e.querySelectorAll(".faq__q").forEach(t=>{t.addEventListener("click",()=>{let n=t.closest(".faq__item"),a=n.querySelector(".faq__a"),r=t.getAttribute("aria-expanded")!=="true";t.setAttribute("aria-expanded",String(r)),a.hidden=!r,n.classList.toggle("is-open",r)})})}var ka={},Sa=0;function Ma(e){let t=(e.items||[]).filter(Boolean);if(!t.length)return"";let n=`faq-${Sa+=1}`;return s`${A(e.eyebrow,e.title)}
    <div class="faq">
      ${t.map((a,r)=>s`<div class="faq__item">
        <h3 class="faq__h">
          <button type="button" class="faq__q" aria-expanded="false" aria-controls="${n}-${r}" id="${n}-${r}-q">
            <span>${a.q}</span><span class="faq__pm" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="faq__a" id="${n}-${r}" role="region" aria-labelledby="${n}-${r}-q" hidden><p>${a.a}</p></div>
      </div>`)}
    </div>`}var Ea=ct;var De={};I(De,{enhance:()=>Da,meta:()=>qa,render:()=>Ta});var La=[],G=class extends Error{constructor(t){super(t),this.code=t}};async function dt(e,{endpoint:t=null,edit:n=null}={}){if(!t)return await new Promise(i=>setTimeout(i,650)),La.push({...e,at:new Date().toISOString()}),{ok:!0,simulated:!0,id:n?.id??null,token:n?.token??null};let a;try{a=await fetch(t,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(n?{...e,editId:n.id,editToken:n.token}:e)})}catch{throw new G("network")}let r=await a.json().catch(()=>({}));if(!a.ok)throw new G(r.error||"network");return{ok:!0,id:r.id,token:r.token??n?.token??null}}function pt(e,t){let n={};return(!e.name||e.name.trim().length<2)&&(n.name="rsvp.errorName"),t.some(a=>typeof e.days[a]!="boolean")&&(n.attending="rsvp.errorAttending"),e.allergies&&!e.allergiesConsent&&(n.consent="rsvp.errorConsent"),n}var ut=e=>`unfold-rsvp:${e}`;function mt(e){if(!e)return null;try{return JSON.parse(localStorage.getItem(ut(e))||"null")}catch{return null}}function ft(e,t){if(e)try{localStorage.setItem(ut(e),JSON.stringify(t))}catch{}}function Te(e){let t=Array.isArray(e.content.days)&&e.content.days.length?e.content.days:[{id:"d1"}],n=a=>new Intl.DateTimeFormat(e.locale,{weekday:"short",day:"numeric",timeZone:"UTC"}).format(new Date(`${a}T12:00:00Z`));return t.map(a=>({id:a.id,label:[a.date?e.fmt.dayMonth(`${a.date}T12:00:00`):null,a.title||null].filter(Boolean).join(" \xB7 "),short:a.date?n(a.date):""}))}function Ca(e){return e.trim().split(/\s+/)[0]||e.trim()}var Aa={rate:"rsvp.errorRate",pin:"rsvp.errorPin",captcha:"rsvp.errorCaptcha",name:"rsvp.errorName",days:"rsvp.errorAttendingDays",consent:"rsvp.errorConsent"};function ht(e,t,n){let a=e.querySelector(".rsvp"),r=a.querySelector(".rsvp__form"),i=a.querySelector(".rsvp__summary"),o=a.querySelector(".rsvp__done"),l=r.querySelector(".stepper__val"),d=r.querySelector(".rsvp__consent"),b=n.content.rsvp?.maxCompanions??4,_=n.content.rsvp?.endpoint??null,g=Te(n),c=g.map(p=>p.id),u={companions:0,edit:null},x=p=>{u.companions=Math.max(0,Math.min(b,p)),l.value=String(u.companions),l.textContent=String(u.companions),r.querySelector('[data-step="-1"]').disabled=u.companions===0,r.querySelector('[data-step="1"]').disabled=u.companions===b};x(0),r.querySelectorAll("[data-step]").forEach(p=>p.addEventListener("click",()=>x(u.companions+Number(p.dataset.step))));let m=p=>{let S=r.elements[`day-${p}`].value;return S==="yes"?!0:S==="no"?!1:null},E=()=>c.some(p=>m(p)===!0),y=()=>c.every(p=>m(p)===!1),B=()=>{a.dataset.attending=E()?"yes":y()?"no":"",r.querySelectorAll(".rsvp__if-yes").forEach(p=>{p.hidden=y()})},f=()=>{d.hidden=!r.elements.allergies.value.trim()};r.addEventListener("change",p=>{p.target.name?.startsWith("day-")&&(B(),c.every(S=>m(S)!==null)&&v("attending",null)),p.target.name==="allergiesConsent"&&p.target.checked&&v("allergies",null)}),r.elements.allergies.addEventListener("input",f),r.elements.name.addEventListener("input",()=>{r.elements.name.value.trim().length>=2&&v("name",null)});function v(p,S){let C=r.querySelector(`[data-field="${p}"]`),T=C.querySelector(":scope > .field__err");C.classList.toggle("has-error",!!S),T&&(T.hidden=!S),p==="name"&&r.elements.name.setAttribute("aria-invalid",S?"true":"false"),r.querySelector(".has-error")||(i.hidden=!0)}let q=()=>{let p=E(),S=p?r.elements.allergies.value.trim():"";return{name:r.elements.name.value.trim(),days:Object.fromEntries(c.map(C=>[C,m(C)])),companions:p?u.companions:0,allergies:S,allergiesConsent:!!S&&r.elements.allergiesConsent.checked,notes:r.elements.notes.value.trim(),lang:n.locale}},h=p=>{r.elements.name.value=p.name??"";for(let S of c){let C=p.days?.[S];for(let T of r.querySelectorAll(`input[name="day-${S}"]`))T.checked=C===!0&&T.value==="yes"||C===!1&&T.value==="no"}x(p.companions??0),r.elements.allergies.value=p.allergies??"",r.elements.allergiesConsent.checked=!!p.allergiesConsent,r.elements.notes.value=p.notes??"",B(),f()};if(r.querySelector(".cf-turnstile")&&!document.querySelector("script[data-turnstile]")){let p=document.createElement("script");p.src="https://challenges.cloudflare.com/turnstile/v0/api.js",p.async=!0,p.dataset.turnstile="1",document.head.append(p)}r.addEventListener("submit",async p=>{p.preventDefault();let S=q(),C=pt(S,c);v("name",C.name),v("attending",C.attending),v("allergies",C.consent);let T=Object.keys(C).length;if(T){i.querySelector("span").textContent=n.t("rsvp.errorSummary",{count:T}),i.hidden=!1,(C.name?r.elements.name:C.attending?r.querySelector('input[name^="day-"]'):r.elements.allergiesConsent).focus();return}i.hidden=!0;let R=r.querySelector(".rsvp__neterr");R.hidden=!0,a.classList.add("is-sending");let O=r.querySelector(".rsvp__submit");O.disabled=!0,O.setAttribute("aria-label",n.t("rsvp.sending"));try{let $=r.querySelector('[name="cf-turnstile-response"]')?.value||null,k=await dt($?{...S,turnstile:$}:S,{endpoint:_,edit:u.edit});k.id&&k.token&&(u.edit={id:k.id,token:k.token}),ft(_,{edit:u.edit,data:S}),M(S,!0)}catch($){let k=$ instanceof G?$.code:"network";R.querySelector("span").textContent=n.t(Aa[k]??"rsvp.errorNetwork"),R.hidden=!1;try{window.turnstile?.reset()}catch{}}finally{a.classList.remove("is-sending"),O.disabled=!1,O.removeAttribute("aria-label")}});function M(p,S){let C=Object.values(p.days).some(Boolean),T=Ca(p.name);o.querySelector(".rsvp__thanks").textContent=n.t(C?"rsvp.thanksYes":"rsvp.thanksNo",{name:T}),o.querySelector(".rsvp__thanks-text").textContent=n.t(C?"rsvp.thanksYesText":"rsvp.thanksNoText");let R=g.filter(k=>p.days[k.id]).map(k=>k.short||k.label),O=g.length>1?[[n.t("rsvp.summaryDays"),R.length?R.join(", "):n.t("rsvp.none")]]:[[n.t("rsvp.summaryAttending"),n.t(C?"rsvp.yes":"rsvp.no")]];C&&O.push([n.t("rsvp.summaryCompanions"),String(p.companions)]),o.querySelector(".rsvp__recap").innerHTML=O.map(([k,F])=>z(s`<div class="rsvp__recap-row"><dt>${k}</dt><dd>${F}</dd></div>`)).join(""),o.querySelector(".rsvp__saved").hidden=!_;let $=()=>{a.dataset.view="done",a.querySelector(".sec-head").hidden=!0,r.hidden=!0,o.hidden=!1,S&&(o.focus({preventScroll:!0}),o.scrollIntoView({block:"center",behavior:n.reducedMotion?"auto":"smooth"}))};S&&n.effects?.rsvpConfirm?n.effects.rsvpConfirm(a,{form:r,done:o},$,p):$()}o.querySelector(".rsvp__edit").addEventListener("click",()=>{a.dataset.view="form",o.hidden=!0,r.hidden=!1,r.style.opacity="",r.style.transform="",a.querySelector(".sec-head").hidden=!1,r.elements.name.focus()});let L=mt(_);L?.data&&L.data.days&&c.every(p=>typeof L.data.days[p]=="boolean")&&(u.edit=L.edit??null,h(L.data),M(L.data,!1))}var qa={},ee=()=>w("alert",16,{strokeWidth:1.7});function Ba(e,t,n){return s`<fieldset class="field" data-field="${t}" aria-describedby="rsvp-att-err">
    ${n}
    <div class="opts">
      <label class="opt"><input type="radio" name="${t}" value="yes"><span class="opt__face">${e.t("rsvp.yes")}</span></label>
      <label class="opt"><input type="radio" name="${t}" value="no"><span class="opt__face">${e.t("rsvp.no")}</span></label>
    </div>
  </fieldset>`}function Ta(e,t){let{couple:n,event:a}=t.content,r=t.content.rsvp||{},i=r.maxCompanions??4,o=Te(t),l=o.length>1,d=r.deadline?t.fmt.dayMonth(`${r.deadline}T12:00:00`):null,b=r.deadline?t.fmt.dayMonth(`${r.deadline}T12:00:00`):null,_=U({title:a.calendarTitle||`${n.partner1} & ${n.partner2}`,start:a.start,durationMinutes:480,location:a.place,filename:"matrimonio.ics"});return s`<div class="rsvp" data-view="form">
      <header class="sec-head">
        <p class="lbl">${d?t.t("rsvp.deadline",{date:d}):e.eyebrow}</p>
        <h2 class="title rsvp__title">${e.title}</h2>
        ${Q("sec-head__lemon")}
        ${d&&e.eyebrow?s`<p class="phrase rsvp__eyebrow">${e.eyebrow}</p>`:""}
      </header>

      <div class="rsvp__summary" role="alert" hidden>${ee()}<span></span></div>

      <form class="card rsvp__form" novalidate>
        <div class="field" data-field="name">
          <label class="field__label" for="rsvp-name">${t.t("rsvp.name")}</label>
          <input class="field__input" id="rsvp-name" name="name" type="text" autocomplete="name" maxlength="80" aria-describedby="rsvp-name-err">
          <p class="field__err" id="rsvp-name-err" hidden>${ee()}<span>${t.t("rsvp.errorName")}</span></p>
        </div>

        <div class="rsvp__days" data-field="attending">
          ${l?s`<p class="field__label rsvp__days-legend">${t.t("rsvp.daysLegend")}</p>`:""}
          ${o.map(g=>Ba(t,`day-${g.id}`,s`<legend class="field__label${l?" rsvp__day-label":""}">${l?g.label:t.t("rsvp.attending")}</legend>`))}
          <p class="field__err" id="rsvp-att-err" hidden>${ee()}<span>${t.t(l?"rsvp.errorAttendingDays":"rsvp.errorAttending")}</span></p>
        </div>

        <div class="field rsvp__if-yes" data-field="companions">
          <span class="field__label" id="rsvp-comp-label">${t.t("rsvp.companions")}</span>
          <div class="stepper-row">
            <div class="stepper" role="group" aria-labelledby="rsvp-comp-label">
              <button type="button" class="stepper__btn" data-step="-1" aria-label="${t.t("rsvp.companionsLess")}">${w("minus",18)}</button>
              <output class="stepper__val" name="companions" aria-live="polite" aria-labelledby="rsvp-comp-label">0</output>
              <button type="button" class="stepper__btn" data-step="1" aria-label="${t.t("rsvp.companionsMore")}" data-max="${i}">${w("plus",18)}</button>
            </div>
            <span class="stepper__max">${t.t("rsvp.companionsMax",{max:i})}</span>
          </div>
        </div>

        <div class="field rsvp__if-yes" data-field="allergies">
          <label class="field__label" for="rsvp-allergies">${t.t("rsvp.allergies")}</label>
          <input class="field__input" id="rsvp-allergies" name="allergies" type="text" maxlength="200" placeholder="${t.t("rsvp.allergiesPlaceholder")}">
          <label class="rsvp__consent" hidden>
            <input type="checkbox" name="allergiesConsent" aria-describedby="rsvp-consent-err">
            <span>${t.t("rsvp.allergiesConsent")}</span>
          </label>
          <p class="field__err" id="rsvp-consent-err" hidden>${ee()}<span>${t.t("rsvp.errorConsent")}</span></p>
        </div>

        <div class="field" data-field="notes">
          <label class="field__label" for="rsvp-notes">${t.t("rsvp.notes")}</label>
          <textarea class="field__input field__input--area" id="rsvp-notes" name="notes" rows="3" maxlength="500" placeholder="${t.t("rsvp.notesPlaceholder")}"></textarea>
        </div>

        <p class="rsvp__neterr" role="alert" hidden>${ee()}<span>${t.t("rsvp.errorNetwork")}</span></p>

        ${r.endpoint&&r.turnstileSiteKey?s`<div class="rsvp__captcha cf-turnstile" data-sitekey="${r.turnstileSiteKey}" data-size="flexible" data-language="auto"></div>`:""}
        <button type="submit" class="btn btn--solid btn--block rsvp__submit">
          <span class="rsvp__submit-txt">${w("send",17)}${t.t("rsvp.submit")}</span>
          <span class="rsvp__sending" aria-hidden="true"><span class="rsvp__spinner"></span>${t.t("rsvp.sending")}…</span>
        </button>
        <p class="rsvp__sending-note" aria-hidden="true">${t.t("rsvp.sendingNote")}</p>
      </form>

      <div class="rsvp__done" hidden tabindex="-1">
        ${D("porta-blu","rsvp__art")}
        <p class="lbl rsvp__received">${w("check",16,{strokeWidth:2})}${t.t("rsvp.received")}</p>
        <h2 class="title rsvp__thanks"></h2>
        <p class="body rsvp__thanks-text"></p>
        <div class="card rsvp__yours">
          <p class="lbl">${t.t("rsvp.yours")}</p>
          <dl class="rsvp__recap" role="status"></dl>
          <div class="btn-row">
            <button type="button" class="btn btn--line rsvp__edit">${w("edit",16)}${t.t("rsvp.edit")}</button>
            <button type="button" class="btn btn--solid" data-ics="${_}">${w("calendar")}${t.t("actions.calendar")}</button>
          </div>
        </div>
        <p class="rsvp__saved">${b?t.t("rsvp.editUntil",{date:b}):t.t("rsvp.saved")}</p>
      </div>
    </div>`}function Da(e,t,n){N(e),ht(e,t,n)}var me={};I(me,{meta:()=>Ia,render:()=>Ra});var Ia={};function Ra(e){return s`${A(e.eyebrow,e.title)}
    ${e.photo?.src?s`<div class="free__photo">${j(e.photo)}</div>`:""}
    ${e.text?s`<p class="body free__text">${H(e.text)}</p>`:""}
    ${D("ramo","free__ramo")}`}var Ie={};I(Ie,{meta:()=>Na,render:()=>Fa});var Na={band:!1};function Fa(e,t){let{couple:n,event:a}=t.content;return s`${D("arco-finale","closing__art")}
    <div class="closing__body">
      ${Q("closing__lemon")}
      ${e.message?s`<p class="closing__msg">${e.message}</p>`:""}
      ${e.signoff?s`<p class="closing__signoff">${e.signoff}</p>`:""}
      <p class="closing__names">${n.partner1} <span class="names__and">&amp;</span> ${n.partner2}</p>
      <p class="lbl closing__date">${t.fmt.dateNumeric(a.start)} · ${a.city||a.place}</p>
      <a class="closing__signature" href="https://unfoldinvites.com" target="_blank" rel="noopener" aria-label="${t.t("signatureLabel")}">${t.t("signature")}</a>
    </div>`}function vt(e){let{couple:t,event:n}=e.content;return U({title:n.calendarTitle||`${t.partner1} & ${t.partner2}`,start:n.start,durationMinutes:480,location:n.place,filename:"matrimonio.ics"})}function Pa(e){let{event:t}=e.content,n=e.content.meta?.timeZone||"Europe/Rome",a=r=>new Intl.DateTimeFormat(e.locale,{...r,timeZone:n}).format(new Date(t.start));return{weekday:a({weekday:"long"}),day:a({day:"numeric"}),month:a({month:"long"}),year:a({year:"numeric"})}}var _t={meta:{band:!1,fullscreen:!0},render(e,t){let{couple:n,event:a}=t.content,r=!!e.photo?.src,i=Pa(t);return s`${Y("band--tall")}
      <div class="branch branch--l" aria-hidden="true"></div>
      <div class="branch branch--r" aria-hidden="true"></div>
      <div class="cover cover--std">
        <p class="lbl cover__intro cover__intro--std">${e.intro}</p>
        ${ce(n)}
        ${e.outro?s`<p class="cover__outro">${e.outro}</p>`:""}
        ${Q("cover__lemon")}
        <div class="arch arch--tall cover__arch${r?" arch--photo":""}"><div class="arch__in">
          ${r?j(e.photo,"arch__img",{eager:!0}):s`<div class="arch__bay" data-bay role="img" aria-label="${t.t("cover.bayAlt")}"></div>`}
        </div></div>
        <p class="bigdate" aria-label="${t.fmt.dateLong(a.start)}">
          <span class="bigdate__side" aria-hidden="true">${i.weekday}</span>
          <span class="bigdate__day" aria-hidden="true">${i.day}</span>
          <span class="bigdate__side" aria-hidden="true">${i.month}</span>
        </p>
        <p class="bigdate__year" aria-hidden="true">${i.year}</p>
        <p class="lbl cover__place">${a.place}</p>
        <div class="btn-row"><button type="button" class="btn btn--solid" data-ics="${vt(t)}">${w("calendar")}${t.t("actions.addCalendar")}</button></div>
        <a class="cover__scroll" href="#after-cover" aria-label="${t.t("cover.scrollHint")}">${w("arrow-down",26,{strokeWidth:1.3})}</a>
      </div>
      <span id="after-cover" class="visually-hidden"></span>`},enhance(e,t,n){N(e);let a=e.querySelector("[data-bay]");a&&se(a,n)}},za=[["days","countdown.days"],["hours","countdown.hours"],["minutes","countdown.minutes"]],bt={meta:{band:!1},render(e,t){let n=pe(t.content.event.start);return s`<div class="cdband tone-dark">
      ${e.eyebrow?s`<p class="lbl cdband__lbl">${e.eyebrow}</p>`:""}
      ${n.done?s`<p class="cdband__done">${e.doneMessage}</p>`:s`<div class="cdband__row" role="timer" aria-label="${t.t("countdown.label",n)}">
        ${za.map(([a,r])=>s`<div class="cdband__cell">
          <span class="cdband__num" data-cd-unit="${a}" aria-hidden="true">${X(K(a,n))}</span>
          <span class="cdband__unit" aria-hidden="true">${t.t(r)}</span>
        </div>`)}
      </div>
      ${e.after?s`<p class="cdband__after">${e.after}</p>`:""}`}
    </div>`},enhance(e,t,n){let a=e.querySelector(".cdband__row");a&&ue(a,n.content.event.start,{onMinute:r=>a.setAttribute("aria-label",n.t("countdown.label",r)),onDone:()=>{a.remove(),e.querySelector(".cdband__after")?.remove()}})}},yt={meta:{},render(e){let t=(e.photos||[]).find(n=>n?.src);return s`${A(e.eyebrow,e.title)}
      ${t?s`<div class="arch story__arch"><div class="arch__in">${j(t,"arch__img")}</div></div>`:D("chiesa","std-where__art")}
      ${e.text?s`<p class="body story__text">${H(e.text)}</p>`:""}`}},gt={meta:{band:!1,tone:"dark"},render(e,t){let{couple:n,event:a}=t.content;return s`${D("baia-tramonto","stdclose__art")}
      <div class="stdclose__body">
        ${e.message?s`<p class="stdclose__msg">${e.message}</p>`:""}
        ${e.signoff?s`<p class="lbl stdclose__lbl">${e.signoff}</p>`:""}
        <p class="stdclose__names">${n.partner1} <span class="names__and">&amp;</span> ${n.partner2}</p>
        <p class="stdclose__date">${t.fmt.dateLong(a.start)}</p>
        <div class="btn-row btn-row--light">
          <button type="button" class="btn btn--cream" data-ics="${vt(t)}">${w("calendar")}${t.t("actions.calendar")}</button>
          <button type="button" class="btn btn--line-light" data-replay hidden>${w("replay")}${t.t("actions.replay")}</button>
        </div>
        <a class="closing__signature" href="https://unfoldinvites.com" target="_blank" rel="noopener" aria-label="${t.t("signatureLabel")}">${t.t("signature")}</a>
      </div>`},enhance(e){N(e)}};var $t={cover:ge,scratch:$e,countdown:we,ceremony:xe,schedule:Se,welcome:Me,dresscode:Ee,story:Le,gallery:Ce,travel:Ae,gifts:qe,faq:Be,rsvp:De,free:me,closing:Ie},wt={cover:_t,countdown:bt,story:yt,free:me,closing:gt};function xt(e){return function(n,a={}){let r={},i=n.content.tier||"complete",o=a.sectionTiers||{},l=Array.isArray(n.content.days)?n.content.days:[],d=null,b=null,_=[],g=(c,u)=>typeof c=="string"&&typeof u=="string"&&c.trim().toLocaleLowerCase()===u.trim().toLocaleLowerCase();for(let c of n.content.sections||[]){if(!c||c.enabled===!1||!e[c.type]||i==="essential"&&o[c.type]==="complete")continue;if(c.day&&l.length>1&&c.day!==d){let f=l.findIndex(q=>q.id===c.day),v=l[f];if(v){let q=g(v.title,c.title)?"":v.title;_.push({id:`giorno-${v.id}`,section:null,mod:null,markup:z(Va({...v,title:q},f,l.length,n))}),d=c.day,b=v}}let u=e[c.type];r[c.type]=(r[c.type]||0)+1;let x=c.id||(r[c.type]>1?`${c.type}-${r[c.type]}`:c.type),m=u.meta||{},E;try{let f=!!(b&&c.day===b.id);E=u.render(c,n,{dayShown:f,dayDate:f?b.date:null})}catch(f){typeof console<"u"&&console.error(`[sezione ${c.type}]`,f);continue}if(!E||!z(E).trim())continue;let y=["sec",`sec--${c.type}`,m.tone==="dark"?"tone-dark":"tone-light",m.fullscreen?"sec--full":""].filter(Boolean).join(" "),B=m.band===!1?"":Y(m.tone==="dark"?"band--dark":"");_.push({id:x,section:c,mod:u,markup:z(s`<section id="${x}" class="${y}" data-section="${c.type}">${B}<div class="sec__in">${E}</div></section>`)})}return _}}function Va(e,t,n,a){let r=a.fmt.dayMonth(`${e.date}T12:00:00`);return s`<div class="day-marker" id="giorno-${e.id}" data-day="${e.id}">
    <div class="day-marker__frame">
      <p class="lbl">${a.t("day.label",{n:t+1,total:n})}</p>
      <p class="day-marker__date">${r}</p>
      ${e.title?s`<p class="day-marker__title">${e.title}</p>`:""}
    </div>
  </div>`}var kt=xt($t),rs=xt(wt);var ja="cubic-bezier(.22,.8,.3,1)",Ha="cubic-bezier(.4,0,.2,1)",St="cubic-bezier(.5,0,.75,0)";function Qa(e){let{couple:t,event:n,envelope:a}=e.content,r=(e.content.sections||[]).find(o=>o?.type==="cover")||{},i=`${t.partner1} & ${t.partner2}`;return z(s`<div class="env" data-state="closed">
    <div class="env__stage">
      <div class="env__still" aria-hidden="true"></div>
      <div class="env__sheet" aria-hidden="true">
        <div class="env__sheet-in">
          ${r.intro?s`<p class="env__kicker">${r.intro}</p>`:""}
          <p class="env__names">${t.partner1}<span class="env__amp">&amp;</span>${t.partner2}</p>
          ${r.outro?s`<p class="env__line">${r.outro}</p>`:""}
          <p class="env__date">${e.fmt.dateNumeric(n.start)}</p>
          <p class="env__line">${n.place}</p>
          <div class="env__arch"></div>
        </div>
      </div>
      <div class="env__pocket" aria-hidden="true"></div>
    </div>
    <div class="env__front">
      <div class="env__title">
        ${a?.eyebrow?s`<p class="lbl env__eyebrow">${a.eyebrow}</p>`:""}
        <p class="env__couple">${t.partner1} <span class="env__and">&amp;</span> ${t.partner2}</p>
        <p class="env__when">${e.fmt.dateNumeric(n.start)}</p>
      </div>
      <button type="button" class="env__open" aria-label="${e.t("envelope.open",{names:i})}">${w("hand",28,{strokeWidth:1.4})}</button>
      <div class="env__foot">
        ${a?.hint?s`<p class="env__hint" aria-hidden="true">${a.hint}</p>`:""}
        <button type="button" class="env__skip">${e.t("envelope.skip")}</button>
      </div>
    </div>
  </div>`)}function Mt(e,t,{onOpen:n}={}){e.insertAdjacentHTML("afterbegin",Qa(t));let a=e.querySelector(".env"),r=h=>a.querySelector(h),i=r(".env__stage"),o=r(".env__sheet"),l=r(".env__pocket"),d=document.documentElement;d.classList.add("is-sealed");let b=document.getElementById("invito");b?.setAttribute("inert",""),b?.setAttribute("aria-hidden","true");let _=t.reducedMotion||typeof a.animate!="function",g=[],c=h=>(h&&g.push(h),h),u="closed",x=null,m=()=>{let h=innerWidth,M=innerHeight,L=h/M>.8?Math.min(h,M*2/3):Math.max(h,M*2/3);i.style.width=`${L}px`,i.style.height=`${L*1.5}px`};m(),addEventListener("resize",m),!_&&_e()&&(x=be("apertura",{poster:"assets/video/apertura-poster.jpg",cls:"env__video"}),r(".env__still").append(x));let E=()=>{if(u==="done")return;u="done",g.forEach(M=>M?.cancel()),removeEventListener("resize",m),x?.pause(),a.remove(),d.classList.remove("is-sealed"),b?.removeAttribute("inert"),b?.removeAttribute("aria-hidden"),scrollTo(0,0),document.dispatchEvent(new CustomEvent("unfold:opened"));let h=b?.querySelector("h1");h&&(h.setAttribute("tabindex","-1"),h.focus({preventScroll:!0}))},y=h=>ne(c(V(a,[{opacity:1},{opacity:0}],{duration:h,easing:"ease-out",fill:"forwards"}))).then(E),B=()=>{u==="done"||u==="skipping"||(u==="closed"&&n?.(),u="skipping",g.forEach(h=>h?.pause()),x?.pause(),y(300))},f=()=>new Promise(h=>{if(!x){setTimeout(h,300);return}let M=!1,L=()=>{M||(M=!0,h())};x.addEventListener("ended",L,{once:!0}),x.addEventListener("error",L,{once:!0});let p=setTimeout(()=>{x.readyState<2&&L()},2500);x.play().then(()=>clearTimeout(p)).catch(()=>{clearTimeout(p),L()}),setTimeout(L,6e3)}),v=()=>{let h=innerWidth,M=innerHeight,L=Math.min(h*.92,560),p=L*1.5;return p>M*.88&&(p=M*.88,L=p/1.5),{left:(h-L)/2,top:(M-p)/2,width:L}},q=async()=>{if(u="opening",a.dataset.state="opening",n?.(),navigator.vibrate?.(10),c(V(r(".env__front"),[{opacity:1},{opacity:0}],{duration:350,fill:"forwards"})),r(".env__open").setAttribute("aria-hidden","true"),_){y(400);return}if(await f(),u!=="opening"||(a.classList.add("is-sliding"),c(V(o.firstElementChild,[{opacity:0},{opacity:1}],{duration:700,delay:150,fill:"backwards"})),await ne(c(V(o,[{transform:"translateY(0)"},{transform:"translateY(-40%)"}],{duration:1300,easing:ja,fill:"forwards"}))),u!=="opening"))return;let h=o.getBoundingClientRect();o.getAnimations().forEach(R=>R.cancel());let M=v();a.append(o),Object.assign(o.style,{left:`${M.left}px`,top:`${M.top}px`,width:`${M.width}px`,transformOrigin:"0 0",zIndex:3});let L=o.getBoundingClientRect(),p=h.left-L.left,S=h.top-L.top,C=h.width/L.width,T=[{transform:"none",opacity:1},{transform:"translateY(55%)",opacity:0}];c(V(r(".env__still"),T,{duration:1100,easing:St,fill:"forwards"})),c(V(l,T,{duration:1100,easing:St,fill:"forwards"})),await ne(c(V(o,[{transform:`translate(${p}px, ${S}px) scale(${C})`},{transform:"none"}],{duration:1100,easing:Ha,fill:"forwards"}))),u==="opening"&&y(500)};return r(".env__open").addEventListener("click",()=>{u==="closed"?q():B()}),r(".env__skip").addEventListener("click",B),r(".env__front").addEventListener("click",h=>{u==="closed"&&!h.target.closest(".env__open, .env__skip")&&q()}),a.addEventListener("pointerdown",h=>{u==="opening"&&!h.target.closest(".env__open, .env__skip")&&B()}),addEventListener("keydown",function h(M){if(u==="done"){removeEventListener("keydown",h);return}M.key==="Escape"&&u==="opening"&&B()}),a}et({renderSections:kt,mountOpening:Mt});
