var gt=Object.defineProperty;var z=(e,t)=>{for(var r in t)gt(e,r,{get:t[r],enumerable:!0})};function Be(e,t,r,a){return new Intl.DateTimeFormat(t,{timeZone:a,...r}).formatToParts(e)}function Z(e,t){return e.find(r=>r.type===t)?.value??""}function Te(e,t){return e&&e.charAt(0).toLocaleUpperCase(t)+e.slice(1)}function ze(e,t){return{dateLong(r){let a=new Date(r),s=new Intl.DateTimeFormat(e,{timeZone:t,weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(a);return Te(s,e)},dayMonth(r){let a=new Date(r),s=new Intl.DateTimeFormat(e,{timeZone:t,weekday:"long",day:"numeric",month:"long"}).format(a);return Te(s,e)},weekdayDay(r){return this.dayMonth(r)},dayMonthYear(r){let a=new Date(r);return new Intl.DateTimeFormat(e,{timeZone:t,day:"numeric",month:"long",year:"numeric"}).format(a)},dateNumeric(r,a=" \xB7 "){let s=Be(new Date(r),e,{day:"2-digit",month:"2-digit",year:"numeric"},t);return[Z(s,"day"),Z(s,"month"),Z(s,"year")].join(a)},time(r){let a=Be(new Date(r),e,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"},t);return`${Z(a,"hour")}:${Z(a,"minute")}`}}}function oe(e,t=Date.now()){let r=Math.max(0,Math.floor((new Date(e).getTime()-t)/1e3)),a=Math.floor(r/86400);r-=a*86400;let s=Math.floor(r/3600);r-=s*3600;let n=Math.floor(r/60),i=r-n*60;return{days:a,hours:s,minutes:n,seconds:i,done:new Date(e).getTime()<=t}}var De=e=>String(e).padStart(2,"0");function Ie(e,t){let r=e.meta?.lang||"it",a=ze(r,e.meta?.timeZone||"Europe/Rome");function s(i,u={}){let l=t[i];if(l==null&&"count"in u){let c=new Intl.PluralRules(r).select(u.count);l=t[`${i}.${c}`]??t[`${i}.other`]}return l==null?(console.warn(`[i18n] chiave mancante: ${i}`),i):l.replace(/\{(\w+)\}/g,(c,v)=>u[v]??`{${v}}`)}let n=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;return{content:e,strings:t,locale:r,fmt:a,t:s,reducedMotion:n}}var $t=".names__one, .names__two, .env__name, .env__card-name, .scratch__title";function wt(e){let t=document.createRange(),r=0,a=e.firstChild;if(!a||a.nodeType!==Node.TEXT_NODE)return e.scrollWidth;let s=a.textContent,n=0;for(let i of s.split(/(\s+)/))i.trim()&&(t.setStart(a,n),t.setEnd(a,n+i.length),r=Math.max(r,t.getBoundingClientRect().width)),n+=i.length;return r}function xt(e=document,{min:t=30}={}){let r=[...e.querySelectorAll($t)];r.forEach(s=>{s.style.removeProperty("font-size");let n=s.parentElement.clientWidth;if(!n)return;let i=parseFloat(getComputedStyle(s).fontSize),u=0;for(;wt(s)>n&&i>t&&u<30;)i-=2,s.style.fontSize=`${i}px`,u+=1});let a=new Map;r.forEach(s=>{let n=s.parentElement;a.has(n)||a.set(n,[]),a.get(n).push(s)}),a.forEach(s=>{if(s.length<2)return;let n=Math.min(...s.map(i=>parseFloat(getComputedStyle(i).fontSize)));s.forEach(i=>{i.style.fontSize=`${n}px`})})}function Ve(e=document){let t=()=>xt(e);t(),document.fonts?.ready.then(t);let r;addEventListener("resize",()=>{clearTimeout(r),r=setTimeout(t,120)})}var Fe=Symbol("raw");function q(e){return{[Fe]:!0,value:String(e??"")}}function Re(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function ie(e){return e==null||e===!1||e===!0?"":Array.isArray(e)?e.map(ie).join(""):typeof e=="object"&&e[Fe]?e.value:Re(e)}function o(e,...t){let r=e[0];for(let a=0;a<t.length;a+=1)r+=ie(t[a])+e[a+1];return q(r)}function F(e){return ie(e)}function U(e){return q(String(e??"").split(`
`).map(Re).join("<br>"))}var Mt="M48.2,0.0 Q48.6,6.9 45.3,13.3 Q45.1,20.8 41.5,26.6 Q37.8,32.6 31.2,36.0 Q26.3,40.9 19.5,42.7 Q13.8,47.6 7.0,48.8 Q-0.3,52.6 -7.5,52.4 Q-15.2,51.9 -21.6,47.4 Q-28.9,45.0 -34.0,39.2 Q-38.7,33.9 -40.4,26.0 Q-46.1,20.9 -48.2,14.2 Q-50.3,7.4 -48.4,0.0 Q-49.0,-7.0 -45.8,-13.4 Q-44.5,-20.3 -39.7,-25.5 Q-37.0,-32.1 -31.4,-36.3 Q-27.8,-43.9 -22.0,-48.2 Q-15.3,-52.0 -7.4,-51.8 Q-0.0,-53.8 7.4,-51.6 Q15.1,-51.5 21.6,-47.4 Q27.6,-43.5 31.3,-36.2 Q37.6,-32.5 40.9,-26.3 Q46.7,-21.1 48.8,-14.3 Q50.4,-7.5 48.2,0.0 Z",Pa=`
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="g-seal" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#E3D3BA"/><stop offset="0.55" stop-color="#C2A988"/><stop offset="1" stop-color="#9C8263"/>
    </radialGradient>
    <radialGradient id="g-seal-pearl" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#FBF7F1"/><stop offset="0.5" stop-color="#EFE6DA"/><stop offset="1" stop-color="#CDBFAD"/>
    </radialGradient>
    <path id="p-seal-edge" d="${Mt}"/>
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
</svg>`;function G(e,t=16,{strokeWidth:r=1.5,cls:a=""}={}){let[s,n]=Array.isArray(t)?t:[t,t];return q(`<svg class="icon ${a}" width="${s}" height="${n}" fill="none" stroke="currentColor" stroke-width="${r}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-${e}"/></svg>`)}var He="unfold:music",kt=.6;function St(){try{return sessionStorage.getItem(He)}catch{return null}}function Ne(e){try{sessionStorage.setItem(He,e)}catch{}}function Oe(e,{buttonInner:t}={}){let r=e.content.music?.src;if(!r)return null;let a=null,s=null,n=null,i=!1,u=!1,l=null,c=()=>{if(a)return;a=new Audio,a.src=r,a.loop=!0,a.preload="auto",a.setAttribute("playsinline","");let y=window.AudioContext||window.webkitAudioContext;if(y)try{s=new y,n=s.createGain(),n.gain.value=0,s.createMediaElementSource(a).connect(n).connect(s.destination)}catch{s=null,n=null}n||(a.volume=0)},v=(y,C,g=0)=>{if(n&&s){let B=s.currentTime+g/1e3;n.gain.cancelScheduledValues(s.currentTime),n.gain.setValueAtTime(n.gain.value,s.currentTime),n.gain.setValueAtTime(n.gain.value,B),n.gain.linearRampToValueAtTime(y,B+C/1e3)}else if(a){let B=performance.now()+g,f=a.volume,_=T=>{let A=Math.min(1,Math.max(0,(T-B)/C));try{a.volume=f+(y-f)*A}catch{}A<1&&requestAnimationFrame(_)};requestAnimationFrame(_)}},$=()=>{l&&(l.dataset.playing=String(i),l.setAttribute("aria-pressed",String(i)),l.setAttribute("aria-label",e.t(i?"music.pause":"music.play")))},d=({delay:y=0,fade:C=2e3}={})=>{c(),s?.resume?.();let g=a.play();i=!0,$(),v(kt,C,y),g?.catch?.(()=>{i=!1,$()})},h=(y=300)=>{!a||!i||(i=!1,$(),v(0,y),setTimeout(()=>{i||a.pause()},y+20))},b=y=>{y.insertAdjacentHTML("beforeend",F(o`<button type="button" class="music" data-playing="false" aria-pressed="false" aria-label="${e.t("music.play")}">
      ${t?q(t):o`<span class="music__bars" aria-hidden="true"><span></span><span></span><span></span></span>
      ${G("speaker-off",18,{cls:"music__off"})}`}
    </button>`)),l=y.querySelector(".music"),l.addEventListener("click",()=>{i?(h(),Ne("off")):(d({fade:600}),Ne("on"))}),Ct(l),$()};return document.addEventListener("visibilitychange",()=>{document.hidden?(u=i,i&&(i=!1,a?.pause(),$())):u&&(u=!1,s?.resume?.(),a?.play().then(()=>{i=!0,$()}).catch(()=>{}))}),{onEnvelopeTap(){St()!=="off"&&d({delay:500,fade:2e3})},mountButton:b,get playing(){return i}}}function Ct(e){let t=[],r=0,a=()=>{t=[...document.querySelectorAll(".tone-dark")].map(u=>{let l=u.getBoundingClientRect();return[l.top+scrollY,l.bottom+scrollY]})},s=()=>{r=0;let u=e.getBoundingClientRect(),l=u.top+u.height/2+scrollY;e.classList.toggle("music--on-dark",t.some(([c,v])=>l>=c&&l<=v))},n=()=>{r||(r=requestAnimationFrame(s))};addEventListener("scroll",n,{passive:!0});let i=document.getElementById("invito");i&&"ResizeObserver"in window?new ResizeObserver(()=>{a(),n()}).observe(i):addEventListener("resize",()=>{a(),n()}),a(),n()}var J="#1F3A68",W="#2B4F9E",je="#B3245F",Pe="#4A6B3A",Et=`
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <symbol id="s-ulivo" viewBox="0 0 132 30"><g fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17 C40 13 92 13 126 17"/><path d="M22 15.5 c3 -7 10 -9 13 -8 c-2 6 -8 9 -13 8z"/><path d="M36 14.8 c4 6 11 8 14 7 c-2 -6 -9 -8 -14 -7z"/><path d="M52 14.2 c3 -7 10 -9 13 -8 c-2 6 -8 9 -13 8z"/><path d="M80 14.2 c-3 -7 -10 -9 -13 -8 c2 6 8 9 13 8z"/><path d="M96 14.8 c-4 6 -11 8 -14 7 c2 -6 9 -8 14 -7z"/><path d="M110 15.5 c-3 -7 -10 -9 -13 -8 c2 6 8 9 13 8z"/></g><circle cx="66" cy="14" r="2.2" fill="currentColor"/></symbol>
  <symbol id="s-tratto" viewBox="0 0 60 20"><path d="M6 10 C20 7 40 7 54 10" fill="none" stroke-width="1.2" stroke-linecap="round"/><circle cx="30" cy="8.5" r="2.2" fill="currentColor"/></symbol>
  <symbol id="s-chiesa" viewBox="0 0 64 44"><g fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 42 H60"/><path d="M12 42 V22 H44 V42"/><path d="M44 42 V28 H56 V42"/><path d="M18 22 C18 10 38 10 38 22"/><path d="M28 10 V3 M25 6 H31"/><path d="M24 42 V33 a4 4 0 0 1 8 0 V42"/></g><path d="M19 21 C19 11.5 37 11.5 37 21 Z" fill="${W}" fill-opacity="0.85"/></symbol>
  <symbol id="s-calici" viewBox="0 0 64 44"><g fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 h10 l-1 12 a4 4 0 0 1 -8 0 z"/><path d="M25 22 V38 M19 38 h12"/><path d="M34 6 h10 l-1 12 a4 4 0 0 1 -8 0 z"/><path d="M39 22 V38 M33 38 h12"/><path d="M21.5 13 h7 M35.5 13 h7" stroke-width="1"/></g></symbol>
  <symbol id="s-anelli" viewBox="0 0 84 52"><g fill="none" stroke-width="1.5"><ellipse cx="32" cy="30" rx="18" ry="17"/><ellipse cx="32" cy="30" rx="14" ry="13" stroke-width="1"/><ellipse cx="52" cy="30" rx="18" ry="17"/><ellipse cx="52" cy="30" rx="14" ry="13" stroke-width="1"/><path d="M48 10 l4 -6 l4 6 l-4 4 z" stroke-linejoin="round"/></g></symbol>
  <symbol id="s-anfora" viewBox="0 0 84 118"><g fill="none" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 6 h20"/><path d="M34 6 v14 c0 4 -4 6 -4 10"/><path d="M50 6 v14 c0 4 4 6 4 10"/><path d="M30 30 C10 40 6 66 18 86 C24 98 32 108 42 112 C52 108 60 98 66 86 C78 66 74 40 54 30 Z"/><path d="M30 30 c-14 -2 -20 8 -14 18"/><path d="M54 30 c14 -2 20 8 14 18"/><path d="M36 112 h12"/><path d="M42 48 V96"/><path d="M42 58 c-8 -2 -12 -8 -12 -12 c6 0 11 5 12 12z"/><path d="M42 58 c8 -2 12 -8 12 -12 c-6 0 -11 5 -12 12z"/><path d="M42 72 c-8 -2 -12 -8 -12 -12 c6 0 11 5 12 12z"/><path d="M42 72 c8 -2 12 -8 12 -12 c-6 0 -11 5 -12 12z"/><path d="M42 86 c-8 -2 -12 -8 -12 -12 c6 0 11 5 12 12z"/><path d="M42 86 c8 -2 12 -8 12 -12 c-6 0 -11 5 -12 12z"/><path d="M20 40 C30 44 54 44 64 40" stroke-width="1"/></g></symbol>
  <symbol id="s-cappello" viewBox="0 0 150 96"><g fill="none" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 62 C30 74 120 74 142 62 C130 56 112 54 104 54"/><path d="M46 54 C34 54 18 56 8 62"/><path d="M46 56 C44 30 56 18 75 18 C94 18 106 30 104 56 C92 60 58 60 46 56z"/><path d="M47 48 C64 53 88 53 103 48"/><path d="M47 44 C64 49 88 49 103 44"/><path d="M90 46 c10 -8 22 -6 26 2 c-8 6 -20 6 -26 -2z"/><path d="M116 48 l12 -6"/></g><path d="M47 44 C64 49 88 49 103 44 L103 48 C88 53 64 53 47 48 Z" fill="${W}" fill-opacity="0.85"/><g fill="${je}"><circle cx="96" cy="44" r="3.2"/><circle cx="101" cy="41" r="2.6"/><circle cx="99" cy="47.5" r="2.4"/></g></symbol>
  <symbol id="s-barca" viewBox="0 0 170 120"><g fill="none" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M84 10 V84"/><path d="M84 14 C112 34 126 58 128 80 H84"/><path d="M80 22 C62 40 52 60 50 80 H80 Z"/><path d="M38 88 H136 L124 102 H50 Z"/><path d="M84 10 l12 4 l-12 4"/><path d="M8 110 c10 -5 20 -5 30 0 s20 5 30 0 s20 -5 30 0 s20 5 30 0 s20 -5 30 0"/><path d="M26 118 c8 -4 16 -4 24 0 s16 4 24 0" stroke-width="1"/><path d="M104 118 c8 -4 16 -4 24 0 s16 4 24 0" stroke-width="1"/><path d="M134 26 q5 -5 10 0 q5 -5 10 0"/><path d="M146 40 q4 -4 8 0 q4 -4 8 0"/></g><path d="M38 88 H136 L124 102 H50 Z" fill="${W}" fill-opacity="0.85"/></symbol>
  <symbol id="s-gabbiani" viewBox="0 0 150 70"><g fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 40 q11 -13 22 0 q11 -13 22 0"/><path d="M80 18 q8 -9 16 0 q8 -9 16 0"/><path d="M100 50 q6 -7 12 0 q6 -7 12 0"/></g></symbol>
  <symbol id="s-sole" viewBox="0 0 90 50"><g fill="none" stroke-width="1.4" stroke-linecap="round"><path d="M18 40 a27 27 0 0 1 54 0"/><path d="M45 4 v6 M20 14 l4 4 M70 14 l-4 4 M6 30 h6 M78 30 h6"/><path d="M4 46 h82"/></g></symbol>
  <symbol id="s-villaggio" viewBox="0 0 230 190"><g fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 176 C60 172 170 172 220 176"/><path d="M40 174 V98 H150 V174"/><path d="M150 174 V120 H196 V174"/><path d="M60 98 C60 62 130 62 130 98"/><path d="M66 96 C66 70 124 70 124 96" stroke-width="1"/><path d="M95 62 V44 M88 50 H102"/><path d="M156 120 V86 H190 V120"/><path d="M162 86 C162 72 184 72 184 86"/><path d="M173 72 V60 M168 64 H178"/><path d="M166 108 V98 a7 7 0 0 1 14 0 V108 Z"/><path d="M82 174 V140 a13 13 0 0 1 26 0 V174"/><path d="M95 127 V174"/><path d="M52 122 V112 a5 5 0 0 1 10 0 V122 Z"/><path d="M128 122 V112 a5 5 0 0 1 10 0 V122 Z"/><path d="M164 140 h22 v12 h-22 z"/></g><path d="M62 97 C62 64 128 64 128 97 Z" fill="${W}" fill-opacity="0.85"/><path d="M163 86 C163 73 183 73 183 86 Z" fill="${W}" fill-opacity="0.85"/><circle cx="173" cy="102" r="2.4" fill="currentColor"/></symbol>
  <symbol id="s-foglia" viewBox="0 0 16 22"><path d="M15 21 c-12 -4 -16 -14 -14 -20 c8 2 14 10 14 20z" fill="none" stroke-width="1.4" stroke-linejoin="round"/></symbol>

  <!-- Icone a tratto (24\xD724) -->
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></symbol>
  <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></symbol>
  <symbol id="i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></symbol>
  <symbol id="i-cross" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-external" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></symbol>
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-hand" viewBox="0 0 24 24"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14.6a1.5 1.5 0 0 1 2.4-1.8L9 15"/></symbol>
  <symbol id="i-bed" viewBox="0 0 24 24"><path d="M3 19V7M3 13h18v6M21 19v-4a3 3 0 0 0-3-3h-7v1"/><circle cx="7" cy="10.5" r="1.8"/></symbol>
  <symbol id="i-car" viewBox="0 0 24 24"><path d="M5 16V8a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v8z"/><path d="M5 12h14M8 20l1.5-4M16 20l-1.5-4"/></symbol>
  <symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></symbol>
  <symbol id="i-arrow-down" viewBox="0 0 24 24"><path d="M12 4v16M6 14l6 6 6-6"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-prev" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
  <symbol id="i-next" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-minus" viewBox="0 0 24 24"><path d="M5 12h14"/></symbol>
  <symbol id="i-send" viewBox="0 0 24 24"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z"/></symbol>
  <symbol id="i-edit" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></symbol>
  <symbol id="i-speaker-on" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></symbol>
  <symbol id="i-speaker-off" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M16 9l5 6M21 9l-5 6"/></symbol>
</svg>`;function Ue(e=document){if(e.getElementById("unfold-sprite"))return;let t=e.createElement("div");t.id="unfold-sprite",t.innerHTML=Et,e.body.prepend(t)}function M(e,t=16,{strokeWidth:r=1.7,cls:a=""}={}){return q(`<svg class="icon ${a}" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="${r}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-${e}"/></svg>`)}function L(e,t,r,a=""){return q(`<svg class="orn orn--${e} ${a}" width="${t}" height="${r}" stroke="currentColor" aria-hidden="true" focusable="false"><use href="#s-${e}"/></svg>`)}var le=(e="")=>L("ulivo",132,30,e),K=(e="")=>L("tratto",60,20,e);function Qe(){let e=[];for(let a=0;a<24;a+=1){let s=40+a*40;e.push(a%2?`<path d="M10 ${s} c12 -4 16 -14 14 -20 c-8 2 -14 10 -14 20z"/>`:`<path d="M12 ${s} c-12 -4 -16 -14 -14 -20 c8 2 14 10 14 20z"/>`)}let t=a=>`<svg class="sched__vine ${a}" viewBox="0 0 24 1000" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false"><g fill="none" stroke="${J}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 0 C9 300 9 700 11 1000"/>${e.join("")}</g><g fill="${Pe}" fill-opacity="0.9"><circle cx="4" cy="130" r="3"/><circle cx="19" cy="290" r="3"/><circle cx="4" cy="470" r="3"/><circle cx="19" cy="650" r="3"/></g></svg>`,r=a=>`<svg class="sched__garland ${a}" width="350" height="34" viewBox="0 0 350 34" aria-hidden="true" focusable="false"><g fill="none" stroke="${J}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M40 14 C110 10 240 10 310 14"/><path d="M26 28 c-8 -2 -12 -10 -6 -16 c6 -5 14 0 12 8"/><path d="M324 28 c8 -2 12 -10 6 -16 c-6 -5 -14 0 -12 8"/><path d="M150 14 c8 -10 18 -10 25 -2 c7 -8 17 -8 25 2" stroke-width="1.2"/></g><circle cx="175" cy="20" r="2.4" fill="${J}"/></svg>`;return q(`${r("sched__garland--top")}${t("sched__vine--l")}${t("sched__vine--r")}${r("sched__garland--bottom")}`)}var Ye=q(`<svg class="welcome__lights" viewBox="0 0 390 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
<path d="M-10 18 C80 70 150 70 195 40 C240 70 310 70 400 18" fill="none" stroke="${J}" stroke-width="1.2"/>
<g fill="#FBFAF7" stroke="${J}" stroke-width="1.2"><path d="M36 42 v6 a5 7 0 1 0 0.1 0z"/><path d="M78 56 v6 a5 7 0 1 0 0.1 0z"/><path d="M120 62 v6 a5 7 0 1 0 0.1 0z"/><path d="M160 54 v6 a5 7 0 1 0 0.1 0z"/><path d="M230 54 v6 a5 7 0 1 0 0.1 0z"/><path d="M270 62 v6 a5 7 0 1 0 0.1 0z"/><path d="M312 56 v6 a5 7 0 1 0 0.1 0z"/><path d="M354 42 v6 a5 7 0 1 0 0.1 0z"/></g>
<g fill="#E9C46A" fill-opacity="0.55"><circle cx="36" cy="55" r="3"/><circle cx="78" cy="69" r="3"/><circle cx="120" cy="75" r="3"/><circle cx="160" cy="67" r="3"/><circle cx="230" cy="67" r="3"/><circle cx="270" cy="75" r="3"/><circle cx="312" cy="69" r="3"/><circle cx="354" cy="55" r="3"/></g>
</svg>`),Lt=[[40,60,.85],[330,40,.75],[360,150,.8],[22,210,.7],[60,320,.8],[320,300,.85],[190,14,.6],[120,340,.6]];function Ze(){return q(`<svg class="scr__petals" viewBox="0 0 390 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${Lt.map(([e,t,r],a)=>`<path class="scr__petal" style="--i:${a}" d="M${e} ${t} c6 -8 16 -6 16 2 c0 8 -10 10 -16 -2z" fill="${je}" fill-opacity="${r}"/>`).join("")}<g fill="${Pe}" fill-opacity="0.75"><path class="scr__petal" style="--i:3" d="M70 110 c6 -10 14 -10 16 -8 c-4 8 -10 10 -16 8z"/><path class="scr__petal" style="--i:6" d="M300 230 c6 -10 14 -10 16 -8 c-4 8 -10 10 -16 8z"/></g></svg>`)}var E={size:58,ground:"#24489A",light:"#F7F4EE",star:"M29 6 C38 18 40 20 52 29 C40 38 38 40 29 52 C20 40 18 38 6 29 C18 20 20 18 29 6 Z",corners:"M0 0 L8 0 L0 8 Z M58 0 L50 0 L58 8 Z M0 58 L8 58 L0 50 Z M58 58 L50 58 L58 50 Z",ticks:"M29 14 V22 M29 36 V44 M14 29 H22 M36 29 H44"};var de={};z(de,{longNames:()=>Ge,meta:()=>Bt,render:()=>Tt});var ce={};z(ce,{meta:()=>qt,photo:()=>j,render:()=>At});var qt={};function j(e,t="photo",{eager:r=!1}={}){return e?.src?o`<img class="${t}" src="${e.src}" alt="${e.alt||""}" loading="${r?"eager":"lazy"}" decoding="async"${e.width?o` width="${e.width}" height="${e.height}"`:""}>`:""}function At(e,t){let r=(e.photos||[]).find(s=>s?.src),{couple:a}=t.content;return o`<header class="sec-head">
      ${r?"":L("barca",170,120,"story__boat")}
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title">${e.title}</h2>
    </header>
    ${r?o`<div class="arch-frame story__arch">${j(r)}</div>`:""}
    ${e.text?o`<p class="body story__text">${e.text}</p>`:""}
    ${r?K("story__end"):o`<p class="phrase story__sign">${a.partner1} &amp; ${a.partner2}</p>`}`}var Bt={surface:"lime",fullscreen:!0};function Ge(e){return[e.partner1,e.partner2].some(t=>String(t??"").length>10)}function Tt(e,t){let{couple:r,event:a}=t.content,s=Ge(r)?" names--long":"",n=o`<a class="cover__scroll" href="#after-cover" aria-label="${t.t("cover.scrollHint")}"><span aria-hidden="true">${t.t("cover.scroll")}</span>${M("arrow-down",18,{strokeWidth:1.5})}</a>
    <span id="after-cover" class="visually-hidden"></span>`;return e.photo?.src?o`<div class="cover cover--photo">
      <div class="cover__arch">${j(e.photo,"cover__img",{eager:!0})}</div>
      <p class="lbl cover__intro">${e.intro}</p>
      <h1 class="names names--inline${s}"><span class="names__one">${r.partner1}</span> <span class="names__and">&amp;</span> <span class="names__two">${r.partner2}</span></h1>
      ${le("cover__ulivo")}
      <p class="cover__date cover__date--num">${t.fmt.dateNumeric(a.start)}</p>
      <p class="cover__place">${a.place}</p>
    </div>${n}`:o`<div class="cover__bg" aria-hidden="true"></div>
    <div class="cover">
      <p class="lbl cover__intro">${e.intro}</p>
      <h1 class="names${s}"><span class="names__one">${r.partner1}</span> <span class="names__and">&amp;</span> <span class="names__two">${r.partner2}</span></h1>
      ${le("cover__ulivo")}
      <p class="cover__date">${t.fmt.dateLong(a.start)}</p>
      <p class="cover__place">${a.place}</p>
      ${e.outro?o`<p class="cover__outro">${e.outro}</p>`:""}
    </div>${n}`}var ue={};z(ue,{enhance:()=>Rt,meta:()=>It,render:()=>Ft,revealScratch:()=>Je,weekday:()=>We});function te(e){return`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e)}`}function ee(e){return e.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"")}function pe(e){return String(e??"").replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/([,;])/g,"\\$1")}function zt(e){let t=new Date(e.start),r=new Date(t.getTime()+(e.durationMinutes??120)*6e4);return["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Unfold//Invito//IT","CALSCALE:GREGORIAN","BEGIN:VEVENT",`UID:${e.uid??`${ee(t)}@unfoldinvites.com`}`,`DTSTAMP:${ee(new Date)}`,`DTSTART:${ee(t)}`,`DTEND:${ee(r)}`,`SUMMARY:${pe(e.title)}`,e.location?`LOCATION:${pe(e.location)}`:"",e.description?`DESCRIPTION:${pe(e.description)}`:"","END:VEVENT","END:VCALENDAR"].filter(Boolean).join(`\r
`)}function Dt(e,t="evento.ics"){let r=new Blob([zt(e)],{type:"text/calendar;charset=utf-8"}),a=URL.createObjectURL(r),s=document.createElement("a");s.href=a,s.download=t,document.body.append(s),s.click(),s.remove(),setTimeout(()=>URL.revokeObjectURL(a),1e3)}function Q(e){e.querySelectorAll("[data-ics]").forEach(t=>{t.addEventListener("click",()=>{let r=JSON.parse(t.dataset.ics);Dt(r,r.filename||"evento.ics")})})}var It={};function Vt(){let e=E.size;return q(`<svg class="scr__tiles" viewBox="0 0 290 290" aria-hidden="true" focusable="false">
<defs><pattern id="scr-tile" width="${e}" height="${e}" patternUnits="userSpaceOnUse" x="-0" y="-0">
<rect width="${e}" height="${e}" fill="${E.ground}"/>
<path d="${E.star}" fill="${E.light}"/><path d="${E.corners}" fill="${E.light}"/>
<circle cx="29" cy="29" r="6" fill="${E.ground}"/><path d="${E.ticks}" stroke="${E.ground}" stroke-width="2"/>
</pattern></defs>
<circle cx="145" cy="145" r="145" fill="url(#scr-tile)"/>
<circle cx="145" cy="145" r="138" fill="none" stroke="${E.light}" stroke-width="2" stroke-opacity=".7"/>
</svg>`)}function We(e,t){return new Intl.DateTimeFormat(t.locale,{weekday:"long",timeZone:t.content.meta?.timeZone||"Europe/Rome"}).format(new Date(e))}function Ft(e,t){let{couple:r,event:a}=t.content,s=t.fmt.dayMonthYear(a.start),n=JSON.stringify({title:`${r.partner1} e ${r.partner2}`,start:a.start,durationMinutes:480,location:a.place,filename:"matrimonio.ics"});return o`<header class="sec-head">
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title scr__title">${e.title}</h2>
      ${e.lead?o`<p class="phrase scr__lead">${e.lead}</p>`:""}
    </header>
    <div class="scr" data-state="covered">
      <div class="scr__card" role="img" aria-label="${t.t("scratch.areaCovered")}"
        data-label-half="${t.t("scratch.areaHalf")}"
        data-label-done="${t.t("scratch.areaRevealed",{date:t.fmt.dateLong(a.start),place:a.place})}">
        <div class="scr__msg" aria-hidden="true">
          <p class="lbl scr__weekday">${We(a.start,t)}</p>
          <p class="scr__date">${s}</p>
          <p class="scr__place">${a.place}</p>
        </div>
        <div class="scr__cover" aria-hidden="true">${Vt()}</div>
      </div>
      ${Ze()}
    </div>
    <p class="scr__hint" aria-live="polite">${e.hint}</p>
    <div class="scr__progress" hidden><span class="scr__bar"></span></div>
    <p class="scr__auto">${t.t("scratch.auto")}</p>
    <div class="scr__actions">
      <button type="button" class="scr__reveal" data-scratch-reveal>${t.t("scratch.reveal")}</button>
      <button type="button" class="btn btn--solid scr__cta" data-ics="${n}" hidden>${e.cta}</button>
    </div>`}function Je(e,t){let r=e.querySelector(".scr");if(!r||r.dataset.state==="revealed")return null;r.dataset.state="revealed";let a=e.querySelector(".scr__card");a.setAttribute("aria-label",a.dataset.labelDone),t.message&&(e.querySelector(".scr__title").textContent=t.message);let s=e.querySelector(".scr__lead");s&&t.hintDone&&(s.textContent=t.hintDone),e.querySelector(".scr__hint").hidden=!0,e.querySelector(".scr__progress").hidden=!0,e.querySelector(".scr__auto").hidden=!0,e.querySelector("[data-scratch-reveal]").hidden=!0;let n=e.querySelector(".scr__cta");return n.hidden=!1,n}function Rt(e,t,r){Q(e);let a=()=>Je(e,t);if(r.effects?.scratch){r.effects.scratch(e,t,r,a);return}e.querySelector("[data-scratch-reveal]").addEventListener("click",()=>{a()?.focus({preventScroll:!0})})}var fe={};z(fe,{enhance:()=>Pt,meta:()=>Ht,render:()=>jt});var Nt=["days","hours","minutes","seconds"];function he(e,t){return e==="days"?String(t[e]):De(t[e])}function me(e){return q(String(e).split("").map(t=>`<span class="digit"><span class="digit__face">${t}</span></span>`).join(""))}function et(e){return oe(e)}var ae=new Set,Xe=null;function Ke(){ae.forEach(e=>e())}function tt(e,t,{onDone:r,onDigitChange:a,onMinute:s}={}){let n=Nt.map(l=>[l,e.querySelector(`[data-cd-unit="${l}"]`)]).filter(([,l])=>l),i=-1,u=()=>{let l=oe(t);if(l.done){ae.delete(u),r?.();return}n.forEach(([c,v])=>{let $=he(c,l),d=v.querySelectorAll(".digit__face");if(d.length!==$.length){v.innerHTML=me($).value;return}d.forEach((h,b)=>{if(h.textContent!==$[b]){let y=h.textContent;h.textContent=$[b],a?.(h,y,$[b])}})}),l.minutes!==i&&(i=l.minutes,s?.(l))};return u(),ae.add(u),Xe||setTimeout(()=>{Xe=setInterval(Ke,1e3),Ke()},1e3-Date.now()%1e3),()=>ae.delete(u)}var Ht={},Ot=[["days","countdown.days"],["hours","countdown.hours"],["minutes","countdown.minutes"],["seconds","countdown.seconds"]];function jt(e,t){let{event:r}=t.content,a=et(r.start);return o`<header class="sec-head">
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title cd__title">${a.done?e.doneMessage:e.title}</h2>
    </header>
    ${a.done?"":o`<div class="cd__grid" role="timer" aria-label="${t.t("countdown.label",a)}">
      ${Ot.map(([s,n])=>o`<div class="cd__cell">
        <div class="cd__box" data-cd-unit="${s}" aria-hidden="true">${me(he(s,a))}</div>
        <span class="cd__unit" aria-hidden="true">${t.t(n)}</span>
      </div>`)}
    </div>
    <p class="phrase cd__after">${e.after}</p>`}
    ${L("villaggio",230,190,"cd__village")}
    <p class="lbl cd__when">${t.t("countdown.timeLine",{date:t.fmt.dateLong(r.start),time:t.fmt.time(r.start)})}</p>`}function Pt(e,t,r){let a=e.querySelector(".cd__grid");a&&tt(a,r.content.event.start,{onMinute:s=>a.setAttribute("aria-label",r.t("countdown.label",s)),onDone:()=>{a.remove(),e.querySelector(".cd__after")?.remove(),e.querySelector(".cd__title").textContent=t.doneMessage}})}var ve={};z(ve,{enhance:()=>Yt,meta:()=>Ut,placeActions:()=>re,render:()=>Qt});var Ut={};function re(e,t,r){let a=JSON.stringify({title:r,start:e.start,durationMinutes:e.durationMinutes??120,location:[e.venue,e.address].filter(Boolean).join(", "),filename:"evento.ics"});return o`<div class="btn-row">
    ${e.mapsQuery?o`<a class="btn btn--line" href="${te(e.mapsQuery)}" target="_blank" rel="noopener">${M("pin")}${t.t("actions.maps")}<span class="visually-hidden"> ${t.t("actions.newTab")}</span></a>`:""}
    ${e.start?o`<button type="button" class="btn btn--solid" data-ics="${a}">${M("calendar")}${t.t("actions.calendar")}</button>`:""}
  </div>`}function Qt(e,t){let r=t.content.couple;return o`<header class="sec-head">
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title">${e.title}</h2>
    </header>
    <div class="cards">
      ${(e.events||[]).map((a,s)=>o`<article class="card place">
        ${L(s===0?"chiesa":"calici",64,44,"place__icon")}
        <h3 class="lbl place__when">${t.t("ceremony.timeLine",{label:a.label,time:t.fmt.time(a.start)})}</h3>
        <p class="place__venue">${a.venue}</p>
        ${a.address?o`<p class="place__address">${U(a.address)}</p>`:""}
        ${re(a,t,`${a.label} \xB7 ${r.partner1} e ${r.partner2}`)}
      </article>`)}
    </div>`}function Yt(e){Q(e)}var _e={};z(_e,{meta:()=>Zt,render:()=>Gt});var Zt={};function Gt(e){return o`<header class="sec-head">
      ${e.subtitle?o`<p class="lbl">${e.subtitle}</p>`:""}
      <h2 class="title">${e.title}</h2>
    </header>
    <div class="sched">
      ${Qe()}
      <ol class="sched__list">
        ${(e.items||[]).map(t=>o`<li class="sched__item">
          <span class="lbl sched__time">${t.time}</span>
          <span class="sched__title">${t.title}</span>
          ${t.place?o`<span class="sched__place">${t.place}</span>`:""}
        </li>`)}
      </ol>
    </div>`}var ye={};z(ye,{enhance:()=>Xt,meta:()=>Wt,render:()=>Jt});var Wt={};function Jt(e,t){let r=t.content.couple;return o`${Ye}
    <header class="sec-head">
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title">${e.title}</h2>
      ${e.lead?o`<p class="body welcome__lead">${e.lead}</p>`:""}
    </header>
    <div class="cards">
      <article class="card place">
        ${e.start?o`<p class="lbl place__when">${t.t("welcome.timeLine",{day:t.fmt.dayMonth(e.start),time:t.fmt.time(e.start)})}</p>`:""}
        <p class="place__venue">${e.venue}</p>
        ${e.address?o`<p class="place__address">${U(e.address)}</p>`:""}
        ${re(e,t,`${e.title} \xB7 ${r.partner1} e ${r.partner2}`)}
      </article>
    </div>`}function Xt(e){Q(e)}var be={};z(be,{meta:()=>Kt,render:()=>ta});var Kt={};function ea(e){return/^#[0-9a-f]{3,8}$/i.test(e)?e:"#D9C7A7"}function ta(e,t){return o`<header class="sec-head">
      ${L("cappello",150,96,"dress__hat")}
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title">${e.title}</h2>
      ${e.style?o`<p class="phrase dress__style">${e.style}</p>`:""}
    </header>
    ${e.text?o`<p class="body dress__text">${e.text}</p>`:""}
    ${e.palette?.length?o`<p class="lbl dress__pal">${t.t("dresscode.palette")}</p>
      <ul class="swatches">
        ${e.palette.map(r=>o`<li class="swatch"><span class="swatch__chip" style="background:${ea(r.color)}"></span><span class="swatch__name">${r.name}</span></li>`)}
      </ul>`:""}
    ${e.avoid?o`<p class="dress__avoid">${e.avoid}</p>`:""}`}var ge={};z(ge,{enhance:()=>na,meta:()=>ra,render:()=>sa});function at(e,t,r){let a=t.photos||[],s=e.querySelector(".lightbox");if(!s||typeof s.showModal!="function"||!a.length)return;let n=s.querySelector(".lightbox__viewport"),i=s.querySelector(".lightbox__track"),u=[...s.querySelectorAll(".lightbox__slide")],l=s.querySelector(".lightbox__caption"),c=s.querySelector(".lightbox__count"),v=()=>document.dir==="rtl",$=()=>v()?1:-1,d=0,h=null,b=f=>{let _=u[f]?.querySelector("img");_&&!_.src&&(_.src=_.dataset.src)},y=(f=0,_=!1)=>{let T=$()*d*100;i.style.transition=_&&!r.reducedMotion?"transform 320ms cubic-bezier(.22,1,.36,1)":"none",i.style.transform=`translate3d(calc(${T}% + ${f}px), 0, 0)`},C=(f,_=!0)=>{let T=a.length;d=Math.max(0,Math.min(T-1,f)),[d-1,d,d+1].forEach(b),y(0,_),u.forEach((A,R)=>A.setAttribute("aria-hidden",String(R!==d))),l.textContent=a[d].alt||"",c.textContent=r.t("gallery.counter",{n:d+1,total:T}),s.querySelector('[data-lb="prev"]').disabled=d===0,s.querySelector('[data-lb="next"]').disabled=d===T-1};e.querySelectorAll(".gal__btn").forEach(f=>{f.addEventListener("click",()=>{h=f,C(Number(f.dataset.index),!1),s.showModal(),s.querySelector(".lightbox__close").focus()})}),s.addEventListener("click",f=>{let _=f.target.closest("[data-lb]")?.dataset.lb;_==="prev"?C(d-1):_==="next"?C(d+1):_==="close"&&s.close()}),s.addEventListener("keydown",f=>{f.key==="ArrowLeft"&&C(d+(v()?1:-1)),f.key==="ArrowRight"&&C(d+(v()?-1:1))}),s.addEventListener("close",()=>h?.focus());let g=null;n.addEventListener("pointerdown",f=>{f.button&&f.button!==0||(g={x:f.clientX,y:f.clientY,t:performance.now(),id:f.pointerId,dragging:!1})}),n.addEventListener("pointermove",f=>{if(!g||f.pointerId!==g.id)return;let _=f.clientX-g.x,T=f.clientY-g.y;if(!g.dragging){if(Math.abs(_)<6||Math.abs(_)<Math.abs(T))return;g.dragging=!0,n.setPointerCapture?.(f.pointerId)}let A=_>0&&d===0&&!v()||_<0&&d===a.length-1&&!v();y(A?_*.35:_)});let B=f=>{if(!g||f.pointerId!==g.id)return;let _=f.clientX-g.x,T=Math.abs(_)/Math.max(1,performance.now()-g.t)>.5,A=Math.abs(_)>n.clientWidth*.18;if(g.dragging&&(A||T&&Math.abs(_)>20)){let R=_<0?!v():v();C(d+(R?1:-1))}else y(0,!0);g=null};n.addEventListener("pointerup",B),n.addEventListener("pointercancel",B)}var ra={},rt=6;function sa(e,t){let r=e.photos||[],a=r.length;if(!a)return"";let s=r.slice(0,rt).map((n,i)=>o`<li class="gal__tile${i<2?" gal__tile--arch":""}">
      <button type="button" class="gal__btn" data-index="${i}" aria-label="${t.t("gallery.open",{n:i+1,total:a})}">${j({...n,alt:""})}</button>
    </li>`);return o`<header class="sec-head">
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title">${e.title}</h2>
      <p class="phrase gal__hint">${t.t("gallery.hint")}</p>
    </header>
    <ul class="gal">${s}</ul>
    ${a>rt?o`<button type="button" class="btn btn--line gal__all gal__btn" data-index="0">${t.t("gallery.moreLabel",{total:a})}</button>`:""}
    <dialog class="lightbox" aria-label="${e.title}" aria-roledescription="carosello">
      <button type="button" class="lightbox__btn lightbox__close" data-lb="close" aria-label="${t.t("gallery.close")}">${M("close",22)}</button>
      <span class="lightbox__count"></span>
      <div class="lightbox__viewport">
        <div class="lightbox__track">
          ${r.map((n,i)=>o`<figure class="lightbox__slide" aria-roledescription="foto" aria-label="${t.t("gallery.counter",{n:i+1,total:a})}">
            <img class="lightbox__img" data-src="${n.src}" alt="${n.alt||""}"${n.width?o` width="${n.width}" height="${n.height}"`:""} decoding="async" draggable="false">
          </figure>`)}
        </div>
      </div>
      <p class="lightbox__caption" aria-live="polite"></p>
      <div class="lightbox__bar">
        <button type="button" class="lightbox__btn" data-lb="prev" aria-label="${t.t("gallery.prev")}">${M("prev",22)}</button>
        <span class="lightbox__swipe" aria-hidden="true">${t.t("gallery.swipe")}</span>
        <button type="button" class="lightbox__btn" data-lb="next" aria-label="${t.t("gallery.next")}">${M("next",22)}</button>
      </div>
    </dialog>`}var na=at;var $e={};z($e,{meta:()=>oa,render:()=>la});var oa={},ia=new Set(["bed","car","star","pin","calendar"]);function la(e,t){return o`<header class="sec-head">
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title">${e.title}</h2>
    </header>
    <div class="cards">
      ${(e.items||[]).map(r=>{let a=ia.has(r.icon)?r.icon:"star";return o`<article class="card travel">
          <p class="lbl travel__lbl">${M(a,16)}${t.t(`travel.${a}`)}</p>
          <h3 class="travel__title">${r.title}</h3>
          <p class="body travel__text">${r.text}</p>
          ${r.mapsQuery?o`<a class="link-arrow" href="${te(r.mapsQuery)}" target="_blank" rel="noopener">${t.t("actions.maps")}${M("arrow",16)}<span class="visually-hidden"> ${t.t("actions.newTab")}</span></a>`:""}
        </article>`})}
    </div>`}var we={};z(we,{enhance:()=>pa,meta:()=>ca,render:()=>da});function st(e,t,r){let a=e.querySelector("[data-copy]");if(!a)return;let s=a.querySelector(".iban__copy-txt"),n=e.querySelector("[data-copy-status]"),i;a.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(a.dataset.copy)}catch{let u=document.createElement("textarea");u.value=a.dataset.copy,u.setAttribute("readonly",""),u.style.position="fixed",u.style.opacity="0",document.body.append(u),u.select(),document.execCommand("copy"),u.remove()}s.textContent=r.t("actions.copied"),a.classList.add("is-copied"),n.textContent=r.t("actions.ibanCopied"),clearTimeout(i),i=setTimeout(()=>{s.textContent=r.t("actions.copy"),a.classList.remove("is-copied"),n.textContent=""},2e3)})}var ca={};function da(e,t){return o`<header class="sec-head">
      ${L("anfora",64,90,"gifts__amphora")}
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title">${e.title}</h2>
      ${e.lead?o`<p class="phrase gifts__lead">${e.lead}</p>`:""}
    </header>
    ${e.text?o`<p class="body gifts__text">${e.text}</p>`:""}
    ${e.iban?o`<div class="card card--white iban">
        ${e.ibanHolder?o`<p class="lbl iban__k">${t.t("gifts.holder")}</p><p class="iban__holder">${e.ibanHolder}</p>`:""}
        <p class="lbl iban__k" id="iban-label">${t.t("gifts.iban")}</p>
        <p class="iban__value" aria-labelledby="iban-label">${e.iban}</p>
        <button type="button" class="btn btn--solid btn--block iban__copy" data-copy="${e.iban.replace(/\s+/g,"")}">${M("copy",16,{cls:"iban__ic-copy"})}${M("check",16,{strokeWidth:2,cls:"iban__ic-done"})}<span class="iban__copy-txt">${t.t("actions.copy")}</span></button>
        <span class="visually-hidden" aria-live="polite" data-copy-status></span>
      </div>`:""}
    ${e.iban&&e.listUrl?o`<p class="gifts__or"><span></span>${t.t("gifts.or")}<span></span></p>`:""}
    ${e.listUrl?o`<a class="btn btn--line gifts__list" href="${e.listUrl}" target="_blank" rel="noopener">${e.listLabel}${M("external")}<span class="visually-hidden"> ${t.t("actions.newTab")}</span></a>`:""}
    <p class="phrase gifts__thanks">${t.t("gifts.thanks")}</p>`}var pa=st;var xe={};z(xe,{enhance:()=>fa,meta:()=>ua,render:()=>ma});function nt(e){e.querySelectorAll(".faq__q").forEach(t=>{t.addEventListener("click",()=>{let r=t.closest(".faq__item"),a=r.querySelector(".faq__a"),s=t.getAttribute("aria-expanded")!=="true";t.setAttribute("aria-expanded",String(s)),a.hidden=!s,r.classList.toggle("is-open",s)})})}var ua={},ha=0;function ma(e){let t=`faq-${ha+=1}`;return o`<header class="sec-head">
      <p class="lbl">${e.eyebrow}</p>
      <h2 class="title">${e.title}</h2>
    </header>
    <div class="faq">
      ${(e.items||[]).map((r,a)=>o`<div class="faq__item">
        <h3 class="faq__h">
          <button type="button" class="faq__q" aria-expanded="false" aria-controls="${t}-${a}" id="${t}-${a}-q">
            <span>${r.q}</span><span class="faq__pm" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="faq__a" id="${t}-${a}" role="region" aria-labelledby="${t}-${a}-q" hidden><p>${r.a}</p></div>
      </div>`)}
    </div>`}var fa=nt;var ke={};z(ke,{enhance:()=>wa,meta:()=>ba,render:()=>$a});var va=[],Y=class extends Error{constructor(t){super(t),this.code=t}};async function ot(e,{endpoint:t=null,edit:r=null}={}){if(!t)return await new Promise(n=>setTimeout(n,650)),va.push({...e,at:new Date().toISOString()}),{ok:!0,simulated:!0,id:r?.id??null,token:r?.token??null};let a;try{a=await fetch(t,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(r?{...e,editId:r.id,editToken:r.token}:e)})}catch{throw new Y("network")}let s=await a.json().catch(()=>({}));if(!a.ok)throw new Y(s.error||"network");return{ok:!0,id:s.id,token:s.token??r?.token??null}}function it(e,t){let r={};return(!e.name||e.name.trim().length<2)&&(r.name="rsvp.errorName"),t.some(a=>typeof e.days[a]!="boolean")&&(r.attending="rsvp.errorAttending"),e.allergies&&!e.allergiesConsent&&(r.consent="rsvp.errorConsent"),r}var lt=e=>`unfold-rsvp:${e}`;function ct(e){if(!e)return null;try{return JSON.parse(localStorage.getItem(lt(e))||"null")}catch{return null}}function dt(e,t){if(e)try{localStorage.setItem(lt(e),JSON.stringify(t))}catch{}}function Me(e){let t=Array.isArray(e.content.days)&&e.content.days.length?e.content.days:[{id:"d1"}],r=a=>new Intl.DateTimeFormat(e.locale,{weekday:"short",day:"numeric",timeZone:"UTC"}).format(new Date(`${a}T12:00:00Z`));return t.map(a=>({id:a.id,label:[a.date?e.fmt.dayMonth(`${a.date}T12:00:00`):null,a.title||null].filter(Boolean).join(" \xB7 "),short:a.date?r(a.date):""}))}function _a(e){return e.trim().split(/\s+/)[0]||e.trim()}var ya={rate:"rsvp.errorRate",pin:"rsvp.errorPin",captcha:"rsvp.errorCaptcha",name:"rsvp.errorName",days:"rsvp.errorAttendingDays",consent:"rsvp.errorConsent"};function pt(e,t,r){let a=e.querySelector(".rsvp"),s=a.querySelector(".rsvp__form"),n=a.querySelector(".rsvp__summary"),i=a.querySelector(".rsvp__done"),u=s.querySelector(".stepper__val"),l=s.querySelector(".rsvp__consent"),c=r.content.rsvp?.maxCompanions??4,v=r.content.rsvp?.endpoint??null,$=Me(r),d=$.map(p=>p.id),h={companions:0,edit:null},b=p=>{h.companions=Math.max(0,Math.min(c,p)),u.value=String(h.companions),u.textContent=String(h.companions),s.querySelector('[data-step="-1"]').disabled=h.companions===0,s.querySelector('[data-step="1"]').disabled=h.companions===c};b(0),s.querySelectorAll("[data-step]").forEach(p=>p.addEventListener("click",()=>b(h.companions+Number(p.dataset.step))));let y=p=>{let x=s.elements[`day-${p}`].value;return x==="yes"?!0:x==="no"?!1:null},C=()=>d.some(p=>y(p)===!0),g=()=>d.every(p=>y(p)===!1),B=()=>{a.dataset.attending=C()?"yes":g()?"no":"",s.querySelectorAll(".rsvp__if-yes").forEach(p=>{p.hidden=g()})},f=()=>{l.hidden=!s.elements.allergies.value.trim()};s.addEventListener("change",p=>{p.target.name?.startsWith("day-")&&(B(),d.every(x=>y(x)!==null)&&_("attending",null)),p.target.name==="allergiesConsent"&&p.target.checked&&_("allergies",null)}),s.elements.allergies.addEventListener("input",f),s.elements.name.addEventListener("input",()=>{s.elements.name.value.trim().length>=2&&_("name",null)});function _(p,x){let S=s.querySelector(`[data-field="${p}"]`),I=S.querySelector(":scope > .field__err");S.classList.toggle("has-error",!!x),I&&(I.hidden=!x),p==="name"&&s.elements.name.setAttribute("aria-invalid",x?"true":"false"),s.querySelector(".has-error")||(n.hidden=!0)}let T=()=>{let p=C(),x=p?s.elements.allergies.value.trim():"";return{name:s.elements.name.value.trim(),days:Object.fromEntries(d.map(S=>[S,y(S)])),companions:p?h.companions:0,allergies:x,allergiesConsent:!!x&&s.elements.allergiesConsent.checked,notes:s.elements.notes.value.trim(),lang:r.locale}},A=p=>{s.elements.name.value=p.name??"";for(let x of d){let S=p.days?.[x];for(let I of s.querySelectorAll(`input[name="day-${x}"]`))I.checked=S===!0&&I.value==="yes"||S===!1&&I.value==="no"}b(p.companions??0),s.elements.allergies.value=p.allergies??"",s.elements.allergiesConsent.checked=!!p.allergiesConsent,s.elements.notes.value=p.notes??"",B(),f()};if(s.querySelector(".cf-turnstile")&&!document.querySelector("script[data-turnstile]")){let p=document.createElement("script");p.src="https://challenges.cloudflare.com/turnstile/v0/api.js",p.async=!0,p.dataset.turnstile="1",document.head.append(p)}s.addEventListener("submit",async p=>{p.preventDefault();let x=T(),S=it(x,d);_("name",S.name),_("attending",S.attending),_("allergies",S.consent);let I=Object.keys(S).length;if(I){n.querySelector("span").textContent=r.t("rsvp.errorSummary",{count:I}),n.hidden=!1,(S.name?s.elements.name:S.attending?s.querySelector('input[name^="day-"]'):s.elements.allergiesConsent).focus();return}n.hidden=!0;let O=s.querySelector(".rsvp__neterr");O.hidden=!0,a.classList.add("is-sending");let m=s.querySelector(".rsvp__submit");m.disabled=!0,m.setAttribute("aria-label",r.t("rsvp.sending"));try{let w=s.querySelector('[name="cf-turnstile-response"]')?.value||null,k=await ot(w?{...x,turnstile:w}:x,{endpoint:v,edit:h.edit});k.id&&k.token&&(h.edit={id:k.id,token:k.token}),dt(v,{edit:h.edit,data:x}),R(x,!0)}catch(w){let k=w instanceof Y?w.code:"network";O.querySelector("span").textContent=r.t(ya[k]??"rsvp.errorNetwork"),O.hidden=!1;try{window.turnstile?.reset()}catch{}}finally{a.classList.remove("is-sending"),m.disabled=!1,m.removeAttribute("aria-label")}});function R(p,x){let S=Object.values(p.days).some(Boolean),I=_a(p.name);i.querySelector(".rsvp__thanks").textContent=r.t(S?"rsvp.thanksYes":"rsvp.thanksNo",{name:I}),i.querySelector(".rsvp__thanks-text").textContent=r.t(S?"rsvp.thanksYesText":"rsvp.thanksNoText");let O=$.filter(k=>p.days[k.id]).map(k=>k.short||k.label),m=$.length>1?[[r.t("rsvp.summaryDays"),O.length?O.join(", "):r.t("rsvp.none")]]:[[r.t("rsvp.summaryAttending"),r.t(S?"rsvp.yes":"rsvp.no")]];S&&m.push([r.t("rsvp.summaryCompanions"),String(p.companions)]),i.querySelector(".rsvp__recap").innerHTML=m.map(([k,V])=>F(o`<div class="rsvp__recap-row"><dt>${k}</dt><dd>${V}</dd></div>`)).join(""),i.querySelector(".rsvp__saved").hidden=!v;let w=()=>{a.dataset.view="done",a.querySelector(".sec-head").hidden=!0,s.hidden=!0,i.hidden=!1,x&&(i.focus({preventScroll:!0}),i.scrollIntoView({block:"center",behavior:r.reducedMotion?"auto":"smooth"}))};x&&r.effects?.rsvpConfirm?r.effects.rsvpConfirm(a,{form:s,done:i},w,p):w()}i.querySelector(".rsvp__edit").addEventListener("click",()=>{a.dataset.view="form",i.hidden=!0,s.hidden=!1,s.style.opacity="",s.style.transform="",a.querySelector(".sec-head").hidden=!1,s.elements.name.focus()});let N=ct(v);N?.data&&N.data.days&&d.every(p=>typeof N.data.days[p]=="boolean")&&(h.edit=N.edit??null,A(N.data),R(N.data,!1))}var ba={},X=()=>M("alert",16,{strokeWidth:1.7});function ga(e,t,r){return o`<fieldset class="field" data-field="${t}" aria-describedby="rsvp-att-err">
    ${r}
    <div class="opts">
      <label class="opt"><input type="radio" name="${t}" value="yes"><span class="opt__face">${e.t("rsvp.yes")}</span></label>
      <label class="opt"><input type="radio" name="${t}" value="no"><span class="opt__face">${e.t("rsvp.no")}</span></label>
    </div>
  </fieldset>`}function $a(e,t){let r=t.content.rsvp||{},a=r.maxCompanions??4,s=Me(t),n=s.length>1,i=r.deadline?t.fmt.dayMonthYear(`${r.deadline}T12:00:00`):null,u=r.deadline?t.fmt.dayMonth(`${r.deadline}T12:00:00`):null;return o`<div class="rsvp" data-view="form">
      <header class="sec-head">
        ${L("anelli",84,52,"rsvp__rings")}
        <p class="lbl">${e.eyebrow}</p>
        <h2 class="title rsvp__title">${e.title}</h2>
        ${i?o`<p class="phrase rsvp__deadline">${t.t("rsvp.deadline",{date:i})}</p>`:""}
      </header>

      <div class="rsvp__summary" role="alert" hidden>${X()}<span></span></div>

      <form class="card card--white rsvp__form" novalidate>
        <div class="field" data-field="name">
          <label class="field__label" for="rsvp-name">${t.t("rsvp.name")}</label>
          <input class="field__input" id="rsvp-name" name="name" type="text" autocomplete="name" maxlength="80" aria-describedby="rsvp-name-err">
          <p class="field__err" id="rsvp-name-err" hidden>${X()}<span>${t.t("rsvp.errorName")}</span></p>
        </div>

        <div class="rsvp__days" data-field="attending">
          ${n?o`<p class="field__label rsvp__days-legend">${t.t("rsvp.daysLegend")}</p>`:""}
          ${s.map(l=>ga(t,`day-${l.id}`,o`<legend class="field__label${n?" rsvp__day-label":""}">${n?l.label:t.t("rsvp.attending")}</legend>`))}
          <p class="field__err" id="rsvp-att-err" hidden>${X()}<span>${t.t(n?"rsvp.errorAttendingDays":"rsvp.errorAttending")}</span></p>
        </div>

        <div class="field rsvp__if-yes" data-field="companions">
          <span class="field__label" id="rsvp-comp-label">${t.t("rsvp.companions")}</span>
          <div class="stepper-row">
            <div class="stepper" role="group" aria-labelledby="rsvp-comp-label">
              <button type="button" class="stepper__btn" data-step="-1" aria-label="${t.t("rsvp.companionsLess")}">${M("minus",18)}</button>
              <output class="stepper__val" name="companions" aria-live="polite" aria-labelledby="rsvp-comp-label">0</output>
              <button type="button" class="stepper__btn" data-step="1" aria-label="${t.t("rsvp.companionsMore")}" data-max="${a}">${M("plus",18)}</button>
            </div>
            <span class="stepper__max">${t.t("rsvp.companionsMax",{max:a})}</span>
          </div>
        </div>

        <div class="field rsvp__if-yes" data-field="allergies">
          <label class="field__label" for="rsvp-allergies">${t.t("rsvp.allergies")}</label>
          <input class="field__input" id="rsvp-allergies" name="allergies" type="text" maxlength="200" placeholder="${t.t("rsvp.allergiesPlaceholder")}">
          <label class="rsvp__consent" hidden>
            <input type="checkbox" name="allergiesConsent" aria-describedby="rsvp-consent-err">
            <span>${t.t("rsvp.allergiesConsent")}</span>
          </label>
          <p class="field__err" id="rsvp-consent-err" hidden>${X()}<span>${t.t("rsvp.errorConsent")}</span></p>
        </div>

        <div class="field" data-field="notes">
          <label class="field__label" for="rsvp-notes">${t.t("rsvp.notes")}</label>
          <textarea class="field__input field__input--area" id="rsvp-notes" name="notes" rows="3" maxlength="500" placeholder="${t.t("rsvp.notesPlaceholder")}"></textarea>
        </div>

        <p class="rsvp__neterr" role="alert" hidden>${X()}<span>${t.t("rsvp.errorNetwork")}</span></p>

        ${r.endpoint&&r.turnstileSiteKey?o`<div class="rsvp__captcha cf-turnstile" data-sitekey="${r.turnstileSiteKey}" data-size="flexible" data-language="auto"></div>`:""}
        <button type="submit" class="btn btn--solid btn--block rsvp__submit">
          <span class="rsvp__submit-txt">${M("send",17)}${t.t("rsvp.submit")}</span>
          <span class="rsvp__sending" aria-hidden="true"><span class="rsvp__spinner"></span>${t.t("rsvp.sending")}…</span>
        </button>
        <p class="rsvp__sending-note" aria-hidden="true">${t.t("rsvp.sendingNote")}</p>
      </form>

      <div class="rsvp__done" hidden tabindex="-1">
        ${L("gabbiani",150,70,"rsvp__gulls")}
        <h2 class="title rsvp__thanks"></h2>
        <p class="body rsvp__thanks-text"></p>
        <div class="card card--white rsvp__yours">
          <p class="lbl">${t.t("rsvp.yours")}</p>
          <dl class="rsvp__recap" role="status"></dl>
          <button type="button" class="btn btn--line btn--block rsvp__edit">${M("edit",16)}${t.t("rsvp.edit")}</button>
        </div>
        <p class="rsvp__saved">${u?t.t("rsvp.editUntil",{date:u}):t.t("rsvp.saved")}</p>
      </div>
    </div>`}var wa=pt;var Se={};z(Se,{meta:()=>xa,render:()=>Ma});var xa={};function Ma(e){return o`<header class="sec-head">
      ${e.eyebrow?o`<p class="lbl">${e.eyebrow}</p>`:""}
      <h2 class="title">${e.title}</h2>
    </header>
    ${e.photo?.src?o`<div class="free__photo">${j(e.photo)}</div>`:""}
    <p class="body free__text">${U(e.text)}</p>
    ${K("free__end")}`}var Ce={};z(Ce,{meta:()=>ka,render:()=>Sa});var ka={surface:"lime"};function Sa(e,t){let{couple:r}=t.content;return o`<div class="closing__sea" aria-hidden="true"></div>
    <div class="closing__body">
      ${L("anelli",84,52,"closing__rings")}
      <p class="closing__msg">${e.message}</p>
      ${e.signoff?o`<p class="lbl closing__signoff">${e.signoff}</p>`:""}
      <p class="closing__names">${r.partner1} <span class="names__and">&amp;</span> ${r.partner2}</p>
      <a class="closing__signature" href="https://unfoldinvites.com" target="_blank" rel="noopener" aria-label="${t.t("signatureLabel")}">${t.t("closing.signature")}</a>
    </div>`}var Ee={cover:de,scratch:ue,countdown:fe,ceremony:ve,schedule:_e,welcome:ye,dresscode:be,story:ce,gallery:ge,travel:$e,gifts:we,faq:xe,rsvp:ke,free:Se,closing:Ce};function ut(e,t={}){let r={},a=e.content.tier||"complete",s=t.sectionTiers||{},n=Array.isArray(e.content.days)?e.content.days:[],i=null,u=1,l=[];for(let c of e.content.sections||[]){if(!c||c.enabled===!1||!Ee[c.type]||a==="essential"&&s[c.type]==="complete")continue;if(c.day&&n.length>1&&c.day!==i){let g=n.findIndex(f=>f.id===c.day),B=n[g];B&&(l.push({id:`giorno-${B.id}`,section:null,mod:null,markup:F(Ca(B,g,n.length,e))}),i=c.day)}let v=Ee[c.type];r[c.type]=(r[c.type]||0)+1;let $=c.id||(r[c.type]>1?`${c.type}-${r[c.type]}`:c.type),d=v.meta||{},h;try{h=v.render(c,e)}catch(g){typeof console<"u"&&console.error(`[sezione ${c.type}]`,g);continue}if(!h||!F(h).trim())continue;let b=d.surface,y=b??(u%2?"sand":"lime");b||(u+=1);let C=["sec",`sec--${c.type}`,`surface-${y}`,d.fullscreen?"sec--full":""].filter(Boolean).join(" ");l.push({id:$,section:c,mod:v,markup:F(o`<section id="${$}" class="${C}" data-section="${c.type}">${h}</section>`)})}return l}function Ca(e,t,r,a){let s=a.fmt.dayMonth(`${e.date}T12:00:00`);return o`<div class="day-marker tone-dark" id="giorno-${e.id}" data-day="${e.id}">
    ${L("sole",90,50,"day-marker__sun")}
    <p class="lbl day-marker__n">${a.t("day.label",{n:t+1,total:r})}</p>
    <p class="day-marker__date">${s}</p>
    ${e.title?o`<p class="day-marker__title">${e.title}</p>`:""}
  </div>`}function ht(e,{reduced:t}){if(t||!("IntersectionObserver"in window))return;document.documentElement.classList.add("js-reveal");let r=new IntersectionObserver(a=>{a.forEach(s=>{s.isIntersecting&&(r.unobserve(s.target),s.target.classList.add("is-in"))})},{threshold:.25});e.querySelectorAll(".sec:not(.sec--cover), .day-marker").forEach(a=>{a.getBoundingClientRect().height>innerHeight*3?a.classList.add("is-in"):r.observe(a)})}function H(e,t,r){if(!e)return null;if(typeof e.animate!="function"){let a=t[t.length-1];return Object.assign(e.style,a),null}return e.animate(t,{fill:"both",...r})}function se(e){return e?.finished?.catch(()=>{})??Promise.resolve()}var D=290,mt=30,ft=.6;function Ea(e){let t=E.size,r=document.createElement("canvas"),a=e.getTransform().a||1;r.width=Math.round(t*a),r.height=Math.round(t*a);let s=r.getContext("2d");s.scale(a,a),s.fillStyle=E.ground,s.fillRect(0,0,t,t),s.fillStyle=E.light,s.fill(new Path2D(E.star)),s.fill(new Path2D(E.corners)),s.fillStyle=E.ground,s.beginPath(),s.arc(29,29,6,0,Math.PI*2),s.fill(),s.strokeStyle=E.ground,s.lineWidth=2,s.stroke(new Path2D(E.ticks)),e.save(),e.beginPath(),e.arc(D/2,D/2,D/2,0,Math.PI*2),e.clip();let n=e.createPattern(r,"repeat");n.setTransform?.(new DOMMatrix().scale(1/a)),e.fillStyle=n,e.fillRect(0,0,D,D),e.strokeStyle="rgba(247,244,238,.7)",e.lineWidth=2,e.beginPath(),e.arc(D/2,D/2,D/2-7,0,Math.PI*2),e.stroke(),e.restore()}function vt(e,t,r,a){let s=e.querySelector(".scr"),n=e.querySelector(".scr__card"),i=e.querySelector(".scr__cover"),u=e.querySelector(".scr__hint"),l=e.querySelector(".scr__progress"),c=e.querySelector(".scr__bar"),v=e.querySelector("[data-scratch-reveal]"),$=(m=!1)=>{if(s.dataset.state!=="covered")return;s.dataset.state="revealing";let w=e.querySelector(".scr__canvas")||i,k=H(w,[{opacity:1},{opacity:0}],{duration:400,easing:"ease-out"}),V=()=>{let ne=a();m&&ne?.focus({preventScroll:!0}),e.querySelector(".scr__canvas")?.remove(),i.hidden=!0,k?.cancel()};k?k.onfinish=V:V(),r.reducedMotion||s.classList.add("is-celebrating")};if(v.addEventListener("click",()=>$(!0)),r.reducedMotion)return;let d=document.createElement("canvas");d.className="scr__canvas",d.setAttribute("aria-hidden","true");let h=Math.min(window.devicePixelRatio||1,3);d.width=Math.round(D*h),d.height=Math.round(D*h);let b=d.getContext("2d");if(!b)return;b.scale(h,h),Ea(b),n.append(d),i.hidden=!0;let y=8,C=D/2,g=[];for(let m=y/2;m<D;m+=y)for(let w=y/2;w<D;w+=y)(w-C)**2+(m-C)**2<=C*C&&g.push({x:w,y:m,done:!1});let B=g.length,f=0,_=(mt/2+2)**2,T=(m,w)=>{let k=w.x-m.x,V=w.y-m.y,ne=k*k+V*V||1;for(let P of g){if(P.done)continue;let Le=Math.max(0,Math.min(1,((P.x-m.x)*k+(P.y-m.y)*V)/ne)),qe=m.x+Le*k-P.x,Ae=m.y+Le*V-P.y;qe*qe+Ae*Ae<=_&&(P.done=!0,f+=1)}},A=null,R=!1,N=null,p=!1,x=m=>{let w=d.getBoundingClientRect();return{x:(m.clientX-w.left)/w.width*D,y:(m.clientY-w.top)/w.height*D}},S=(m,w)=>{T(m,w),b.save(),b.globalCompositeOperation="destination-out",b.lineCap="round",b.lineJoin="round",b.lineWidth=mt,b.beginPath(),b.moveTo(m.x,m.y),b.lineTo(w.x,w.y),b.stroke(),b.restore()},I=()=>{if(N=null,s.dataset.state!=="covered")return;let m=f/B;l.hidden=!1,c.style.setProperty("--p",Math.min(1,m/ft).toFixed(3)),l.setAttribute("aria-label",r.t("scratch.progress",{percent:Math.round(m*100)})),!p&&m>.15&&(p=!0,t.hintHalf&&(u.textContent=t.hintHalf),n.setAttribute("aria-label",n.dataset.labelHalf)),m>=ft&&$()};d.addEventListener("pointerdown",m=>{s.dataset.state==="covered"&&(R=!0,d.setPointerCapture?.(m.pointerId),A=x(m),S(A,{x:A.x+.1,y:A.y+.1}),m.preventDefault())}),d.addEventListener("pointermove",m=>{if(!R||s.dataset.state!=="covered")return;(m.getCoalescedEvents?.()??[m]).forEach(k=>{let V=x(k);S(A,V),A=V}),N||(N=setTimeout(I,120))});let O=()=>{R&&(R=!1,clearTimeout(N),I())};d.addEventListener("pointerup",O),d.addEventListener("pointercancel",O),d.addEventListener("lostpointercapture",O)}var _t="cubic-bezier(.45,.05,.2,1)",La="cubic-bezier(.55,0,.25,1)",qa=[[0,18,1,.8,0],[34,0,.8,.9,-.3],[62,26,.65,1.1,-.6]];function Aa(){return`<svg class="door__gulls" viewBox="0 0 100 50" aria-hidden="true" focusable="false">${qa.map(([e,t,r,a,s],n)=>`<g class="door__gull-drift${n%2?" is-alt":""}"><g transform="translate(${e} ${t}) scale(${r})"><path class="door__gull" style="animation-duration:${a}s;animation-delay:${s}s" d="M2 10 q8 -9 16 0 q8 -9 16 0" fill="none" stroke="#1F3A68" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g></g>`).join("")}</svg>`}function Ba(e){let{couple:t,envelope:r}=e.content,a=`${t.partner1} & ${t.partner2}`;return F(o`<div class="door" data-state="loading">
    <div class="door__stage">
      <div class="door__zoom">
        <div class="door__layer door__sea" aria-hidden="true"></div>
        ${q(Aa())}
        <div class="door__layer door__wall" aria-hidden="true"></div>
        <div class="door__layer door__leaf door__leaf--l" aria-hidden="true"></div>
        <div class="door__layer door__leaf door__leaf--r" aria-hidden="true"></div>
        <button type="button" class="door__open" aria-label="${e.t("envelope.open",{names:a})}"></button>
      </div>
    </div>
    <div class="door__hint" aria-hidden="true">
      <p class="door__names">${t.partner1} <span class="door__and">&amp;</span> ${t.partner2}</p>
      <p class="door__tap">${r?.hint||""}</p>
    </div>
    <p class="door__loading" aria-hidden="true">${e.t("door.loading")}</p>
  </div>`)}function Ta(e){return[...e.querySelectorAll(".door__layer")].map(t=>/url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(t).backgroundImage)?.[1]).filter(Boolean)}function za(e,t=5e3){let r=Promise.all(e.map(a=>new Promise(s=>{let n=new Image;n.onload=()=>n.decode?n.decode().catch(()=>{}).then(s):s(),n.onerror=s,n.src=a})));return Promise.race([r,new Promise(a=>setTimeout(a,t))])}function yt(e,t,{onOpen:r}={}){e.insertAdjacentHTML("afterbegin",Ba(t));let a=e.querySelector(".door"),s=h=>a.querySelector(h);document.documentElement.classList.add("is-sealed");let n=document.getElementById("invito");n?.setAttribute("inert",""),n?.setAttribute("aria-hidden","true");let i=t.reducedMotion,u=[],l=h=>(h&&u.push(h),h),c="closed";za(Ta(a)).then(()=>{a.dataset.state==="loading"&&(a.dataset.state="closed")});let v=()=>{if(c==="done")return;c="done",u.forEach(b=>b?.cancel()),a.remove(),document.documentElement.classList.remove("is-sealed"),n?.removeAttribute("inert"),n?.removeAttribute("aria-hidden");let h=n?.querySelector("h1");h&&(h.setAttribute("tabindex","-1"),h.focus({preventScroll:!0}))},$=()=>{c==="opening"&&(c="skipping",u.forEach(h=>h?.pause()),se(H(a,[{opacity:1},{opacity:0}],{duration:250,easing:"ease-out"})).then(()=>{c="opening",v()}))},d=()=>{if(c="opening",a.dataset.state="opening",r?.(),navigator.vibrate?.(10),i||typeof a.animate!="function"){se(H(a,[{opacity:1},{opacity:0}],{duration:600,easing:"ease-out"})).then(v);return}l(H(s(".door__hint"),[{opacity:1},{opacity:0}],{duration:400,fill:"forwards"})),l(H(s(".door__leaf--l"),[{transform:"rotateY(0deg)",filter:"brightness(1)"},{transform:"rotateY(76deg)",filter:"brightness(.72)"}],{duration:1500,easing:_t,fill:"forwards"})),l(H(s(".door__leaf--r"),[{transform:"rotateY(0deg)",filter:"brightness(1)"},{transform:"rotateY(-76deg)",filter:"brightness(.72)"}],{duration:1500,easing:_t,fill:"forwards"})),l(H(s(".door__gulls"),[{opacity:0},{opacity:1}],{duration:800,delay:500,fill:"both"})),l(H(s(".door__zoom"),[{transform:"scale(1)"},{transform:"scale(2.3)"}],{duration:1400,delay:1600,easing:La,fill:"forwards"}));let h=l(H(a,[{opacity:1},{opacity:0}],{duration:900,delay:2700,easing:"ease-in-out",fill:"forwards"}));se(h).then(()=>{c==="opening"&&v()})};return s(".door__open").addEventListener("click",()=>{c==="closed"?d():$()}),a.addEventListener("pointerdown",h=>{c==="opening"&&!h.target.closest(".door__open")&&$()}),a}function Da(){return JSON.parse(document.getElementById("unfold-data").textContent)}function bt(){try{Ia()}catch(e){console.error(e)}}function Ia(){let{content:e,strings:t,options:r}=Da(),a=Ie(e,t);a.effects={scratch:vt},Ue();let s=document.getElementById("app");ut(a,{sectionTiers:r.sectionTiers}).forEach(({id:u,section:l,mod:c})=>{if(!c?.enhance)return;let v=document.getElementById(u);if(v)try{c.enhance(v,l,a)}catch($){console.error(`[sezione ${l.type}]`,$)}}),ht(s,{reduced:a.reducedMotion});let i=Oe(a,{buttonInner:F(o`${M("speaker-on",22,{strokeWidth:1.6,cls:"music__on"})}${M("speaker-off",22,{strokeWidth:1.6,cls:"music__off"})}`)});i?.mountButton(document.body),r.open||yt(document.body,a,{onOpen:()=>i?.onEnvelopeTap()}),Ve(document),document.documentElement.classList.add("is-ready")}bt();
