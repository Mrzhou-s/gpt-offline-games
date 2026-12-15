const icons=typeof __ICONS__==='undefined'?{}:__ICONS__;
export function icon(id){return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.12" stroke-linecap="round" stroke-linejoin="round" class="icon ico-${id}">${icons[id]||''}</svg>`}
export function logo(){
// Original, hand-lettered outlines. Shared shapes keep the cut angles consistent.
const glyph={C:'M21 0H100V29H43L36 36V80L42 86H100L86 116H18L0 98V21Z',O:'M21 0H89L106 17V95L85 116H17L0 99V21ZM43 29L36 36V81L42 87H63L70 80V35L64 29Z',A:'M29 0H97L112 116H75L73 96H37L32 116H-4ZM54 28L43 67H70L67 28Z',S:'M20 0H108L100 28H42L36 35V43H88L104 59V96L84 116H-2L5 87H62L68 81V72H16L0 56V20Z',T:'M0 0H107L100 30H70V116H33V30H0Z',R:'M0 0H89L108 18V58L90 76L111 116H70L51 81H37V116H0ZM37 28V54H65L72 47V34L66 28Z',U:'M0 0H37V81L42 87H63L70 80V0H106V96L86 116H18L0 98Z',H:'M0 0H37V42H70V0H107V116H70V73H37V116H0Z'};
let word=(txt,pos)=>[...txt].map((c,i)=>`<path fill-rule="evenodd" transform="translate(${pos[i]})" d="${glyph[c]}"/>`).join('');
return `<svg class="wordmark" role="img" aria-label="COAST RUSH 疾风海岸" viewBox="0 0 690 342" xmlns="http://www.w3.org/2000/svg">
 <defs><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffea41"/><stop offset=".7" stop-color="#ffcb16"/><stop offset="1" stop-color="#ff9b09"/></linearGradient>
 <linearGradient id="ice" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".72" stop-color="#fffdf4"/><stop offset="1" stop-color="#c7e7f7"/></linearGradient>
 <g id="coast">${word('COAST',[0,110,229,351,466])}</g><g id="rush">${word('RUSH',[0,119,235,351])}</g>
 <pattern id="blocks" width="55" height="52" patternUnits="userSpaceOnUse"><path fill="#fffdf2" d="M0 0h27.5v26H0zM27.5 26H55v26H27.5z"/></pattern></defs>
 <g transform="rotate(-5 350 160) translate(104 36) skewX(-20)">
 <path fill="#101833" d="M12 4H585L569 41H539L541 128H593L590 261H3L11 126H-9V20Z"/>
 <g stroke-linejoin="miter" stroke="#101832"><use href="#coast" transform="translate(0 8)" stroke-width="21"/><use href="#coast" stroke-width="15"/>
 <use href="#rush" transform="translate(117 136)" stroke-width="23"/><use href="#rush" transform="translate(117 126)" stroke-width="16"/></g>
 <use href="#coast" fill="url(#ice)"/><use href="#rush" transform="translate(117 126)" fill="url(#gold)"/>
 <path d="M-10 131H105V237H-10Z" fill="url(#blocks)"/><path d="M-30 6H-1L-10 21H-66ZM-24 36H-9V48H-64Z" fill="#fffef3"/>
 <path fill="#ffca1e" d="M-35 145H14V158H-74ZM-23 179H9v14h-71ZM-21 213H5v13h-58Z"/>
 <path fill="#101832" d="M100 248H561L541 305H122Z"/><path fill="#ffce15" d="M62 273H172V281H95ZM487 273H593L558 281H487Z"/>
 <text fill="#fffdf8" x="331" y="291" style="font:1000 40px 'Microsoft YaHei','Noto Sans SC',sans-serif;letter-spacing:17px" text-anchor="middle">疾风海岸</text>
 </g></svg>`
}


