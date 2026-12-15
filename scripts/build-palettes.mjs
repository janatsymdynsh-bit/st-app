import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import assert from 'node:assert/strict';

// Reference palette only. Original 3.4 is copied byte for byte.
function mapReference(html){const exact={"f2ede6":"e2dfce","fff7f2":"fff7f2","1b090e":"1b0905","3b0f1a":"4c050d","66172e":"4c050d","210d15":"1b0905","67414d":"634b49","633747":"634b49","a94d65":"87515a","f1dce0":"e2dfce","dfc8cc":"c5d1d5","ead4d7":"c5d1d5","eadde0":"d4d5cf","ddc6cd":"95b1c7","c88d9e":"95b1c7","e4c6ce":"c5d1d5","bc7f92":"95b1c7"};function convert(rgb){const hex=rgb.map(n=>n.toString(16).padStart(2,"0")).join("");if(exact[hex])return [0,2,4].map(i=>parseInt(exact[hex].slice(i,i+2),16));const [r,g,b]=rgb;if(r<=g||r<=b||r-Math.min(g,b)<5||(r>=250&&g>=240))return rgb;const hue=(60*(g-b)/(r-Math.min(g,b))+360)%360;if(hue<300&&hue>15)return rgb;const L=.2126*r+.7152*g+.0722*b;if(L>=165){const t=Math.min(1,Math.max(0,(L-165)/80));return [149,177,199].map((n,i)=>Math.round(n+([226,223,206][i]-n)*t))}return [Math.min(255,Math.round(r*.92)),Math.round(g*.75),Math.round(b*.67)]}return html.replace(/#([0-9a-f]{8}|[0-9a-f]{6})(?![0-9a-f])/gi,(full,hex)=>"#"+convert([0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))).map(n=>n.toString(16).padStart(2,"0")).join("")+hex.slice(6)).replace(/\b(rgb|rgba)\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(\s*(?:,[^)]*)?)\)/gi,(full,fn,r,g,b,tail)=>[r,g,b].some(n=>+n>255)?full:fn+"("+convert([+r,+g,+b]).join(",")+tail+")")}

function flattenCSS(css){return css.replace(/((?:--[\w-]+|background(?:-image)?)\s*:\s*)([^;{}]*gradient\([^;{}]*)(?=[;}])/gi,(full,prop,val)=>{const imp=val.includes("!important")?"!important":"";if(/background-image/i.test(prop))return prop+"none"+imp;let depth=0,parts=[],start=0;for(let i=0;i<val.length;i++){if(val[i]==="(")depth++;else if(val[i]===")")depth--;else if(val[i]===","&&depth===0){parts.push(val.slice(start,i));start=i+1}}parts.push(val.slice(start));let base=parts[parts.length-1].replace(/!important/g,"").trim();if(!base.includes("gradient(")&&base)return prop+base+imp;const linear=parts.find(x=>/linear-gradient/i.test(x))||parts[0];const colors=linear.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi)||[];let c=colors[0]||"transparent";return prop+c+imp})}

function flatCSS(dark){const bg=dark?"#1B0905":"#E2DFCE",ink=dark?"#E2DFCE":"#4C050D",muted=dark?"#D6C9C0":"#634B49",card=dark?"#4C050D":"#95B1C7",cardInk=dark?"#FFF7F2":"#4C050D";return `
:root{--ds-app-gradient:none;--ds-light-button:#95B1C7;--ds-wine-button:#4C050D;--ds-dark-surface:#4C050D;--ds-mid-wine:#4C050D;--ds-mixed-glass:#4C050D;--ds-wellness-wine:#4C050D;--ds-recipe-wine:#4C050D;--ds-recipe-light:#95B1C7;--ds-tile-top:#4C050D;--ds-tile-middle:#4C050D;--ds-tile-transition:#4C050D;--ds-tile-light:#95B1C7;--ds-tile-milk:#E2DFCE;--ds-plus-gradient:#4C050D}
html[data-palette] .shell,html[data-palette] .shell:has(#view[data-screen]){background:${bg}!important;color:${ink}!important;--glass-ink:${ink};--glass-muted:${muted};--glass-line:color-mix(in srgb,${ink} 25%,transparent)}
html[data-palette] .shell header,html[data-palette] .shell header button{color:${ink}!important;border-color:color-mix(in srgb,${ink} 35%,transparent)!important}
html[data-palette] .brand img{filter:${dark?"none":"brightness(0)"}!important}
html[data-palette] #view[data-screen] > :is(h1,h2,.row,.back-btn,.tag,.muted,.demo-caption,.meal-heading,.calc-current-goal,.home-heading,.recipe-heading,.calc-note,.variant-label),html[data-palette] #view[data-screen] > :is(h1,h2,.row,.back-btn,.tag,.muted,.demo-caption,.meal-heading,.calc-current-goal,.home-heading,.recipe-heading,.calc-note,.variant-label)[data-light-text]{color:${ink}!important}
html[data-palette] #view[data-screen] > .back-btn{border-color:color-mix(in srgb,${ink} 40%,transparent)!important}
html[data-palette] #view[data-screen] :is(.card,.summary-tile,.module-tile,.sectionlink,.builder-entry){background:${card}!important;--glass-ink:${cardInk}!important;--glass-muted:${dark?"#E2DFCE":"#634B49"}!important;--glass-line:color-mix(in srgb,${cardInk} 25%,transparent)!important;color:var(--glass-ink)!important;border-color:var(--glass-line)!important;backdrop-filter:none!important}
html[data-palette] #view[data-screen] :is(.card,.summary-tile,.module-tile,.sectionlink,.builder-entry).glass-light{background:#E2DFCE!important;--glass-ink:#4C050D!important;--glass-muted:#634B49!important;--glass-line:#4C050D30!important}
html[data-palette] #view[data-screen=home] .home-dashboard :is(.summary-reminder,.summary-experiment,.summary-diary),html[data-palette] #view[data-screen=experiments] .card:has(>.progress),html[data-palette] #view:is([data-screen=diary],[data-screen=assessmentForm]) form.card{background:#4C050D!important;--glass-ink:#FFF7F2!important;--glass-muted:#E2DFCE!important;--glass-line:#E2DFCE55!important;color:var(--glass-ink)!important}
html[data-palette] #view[data-screen=home] .home-dashboard :is(.summary-nutrition,.home-progress),html[data-palette] #view[data-screen=food] .meal-card,html[data-palette] #view[data-screen=experiments] .card:has(>.experiment-day-label),html[data-palette] #view[data-screen=calculator] .calc-estimate{background:#95B1C7!important;--glass-ink:#4C050D!important;--glass-muted:#634B49!important;--glass-line:#4C050D33!important;color:var(--glass-ink)!important}
html[data-palette] #view[data-screen=home] .home-dashboard .home-recipe{background:${dark?"#E2DFCE":"#95B1C7"}!important;--glass-ink:#4C050D!important;--glass-muted:#634B49!important;--glass-line:#4C050D33!important;color:var(--glass-ink)!important}
html[data-palette] #view:is([data-screen=sections],[data-screen=materials]) .module-grid>.module-tile:nth-child(n),html[data-palette] #view[data-screen=community] .module-list>.sectionlink:nth-child(n){background:#4C050D!important;--glass-ink:#FFF7F2!important;--glass-muted:#E2DFCE!important;--glass-line:#E2DFCE44!important}
html[data-palette] #view:is([data-screen=sections],[data-screen=materials]) .module-grid>.module-tile:nth-child(4n+3),html[data-palette] #view:is([data-screen=sections],[data-screen=materials]) .module-grid>.module-tile:nth-child(4n+4),html[data-palette] #view[data-screen=community] .module-list>.sectionlink:nth-child(2){background:#95B1C7!important;--glass-ink:#4C050D!important;--glass-muted:#634B49!important;--glass-line:#4C050D30!important}
html[data-palette] #view :is(.module-tile,.sectionlink) :is(.tile-top,.tile-label,svg){color:var(--glass-ink)!important}
html[data-palette] #view[data-screen=recipes] .recipe-tile:nth-child(n){background:#E2DFCE!important;color:#4C050D!important;border-color:#4C050D33!important}
html[data-palette] #view[data-screen=recipes] .recipe-tile:nth-child(4n+1),html[data-palette] #view[data-screen=recipes] .recipe-tile:nth-child(4n+2){background:#95B1C7!important}
html[data-palette] #view[data-screen=detail] .detail-hero.glass-mixed,html[data-palette] #view[data-screen=detail] .detail-hero .detail-copy{background:#4C050D!important;color:#FFF7F2!important;--glass-ink:#FFF7F2!important;--glass-muted:#E2DFCE!important}
html[data-palette] #view[data-screen] :is(.recipe-categories,.chips,.home-demo-toggle,.layout-controls) button:not(.active):not([aria-pressed=true]),html[data-palette] #view[data-screen=recipes] .sort-btn{background:transparent!important;color:${ink}!important;border-color:color-mix(in srgb,${ink} 45%,transparent)!important}
html[data-palette] #view[data-screen] :is(.recipe-categories,.chips,.home-demo-toggle,.layout-controls) button:is(.active,[aria-pressed=true]){background:#4C050D!important;color:#FFF7F2!important;border-color:#4C050D!important}
html[data-palette] #view[data-screen] :is(.nutrition-display,#nutrition-main-label,.nutrition-arrow,.nutrition-goal,.nutrition-macros){color:${ink}!important}
html[data-palette] #view[data-screen] .nutrition-macros>div{background:transparent!important;border-color:color-mix(in srgb,${ink} 35%,transparent)!important}
html[data-palette] #view .nutrition-dots button:after{background:color-mix(in srgb,${ink} 40%,transparent)!important}
html[data-palette] #view .nutrition-dots button[aria-pressed=true]:after{background:${ink}!important}
html[data-palette] #view[data-screen=food]>.grid .day:not(.active){color:${ink}!important;border-color:color-mix(in srgb,${ink} 40%,transparent)!important}
html[data-palette] .nav-fade{background:${bg}!important}
html[data-palette] .nav .plus{background:#4C050D!important}
html[data-palette] .nav{border-color:#95B1C7!important}
html[data-palette] .shell :is(*, *::before, *::after){background-image:none!important}
`; }

function makeVariant(html,slug,label,sharedCSS,gradientCSS){let out=mapReference(html);if(slug!=="gradient")out=out.replace(/<style>([\s\S]*?)<\/style>/i,(_,css)=>"<style>"+flattenCSS(css)+"</style>");return out.replace('<html lang="ru">','<html lang="ru" data-palette="'+slug+'">').replace(/(<title>[^<]*)(<\/title>)/i,"$1 · "+label+"$2").replace("</style>",sharedCSS+(slug==="gradient"?gradientCSS:flatCSS(slug==="flat-dark"))+"</style>")}

const sharedCSS = "\n:root{\n --ref-milk:#E2DFCE;--ref-blue:#95B1C7;--ref-black:#1B0905;--ref-wine:#4C050D;\n --ref-blue-milk:#C5D1D5;--ref-muted:#634B49;\n --ds-wine:var(--ref-wine);--ds-bordeaux:var(--ref-wine);--ds-milk:var(--ref-milk);--ds-on-wine:#FFF7F2;\n --ds-light-button:linear-gradient(145deg,#D8DED9,#C5D1D5 65%,#95B1C7);\n --ds-wine-button:linear-gradient(145deg,#70252E,#4C050D 55%,#35070B);\n --ds-tile-top:linear-gradient(180deg,#4C050D,#70252E);\n --ds-tile-middle:linear-gradient(180deg,#70252E,#87515A);\n --ds-tile-transition:linear-gradient(180deg,#87515A,#A07B80);\n --ds-tile-light:linear-gradient(180deg,#C5D1D5,#E2DFCE);\n --ds-tile-milk:linear-gradient(180deg,#D9DED8,#E2DFCE);\n --ds-dark-surface:var(--ds-wine-button);\n --ds-mid-wine:linear-gradient(145deg,#70252E,#87515A);\n --ds-wellness-wine:linear-gradient(145deg,#4C050D,#87515A);\n --ds-recipe-wine:linear-gradient(145deg,#4C050D,#87515A);\n --ds-recipe-light:linear-gradient(180deg,#C5D1D5,#E2DFCE);\n --ds-plus-gradient:var(--ds-wine-button);\n}\nhtml[data-palette] #view[data-screen=home] .home-dashboard :is(.summary-nutrition,.home-progress){background:var(--ds-light-button)!important}\nhtml[data-palette] #view[data-screen=detail] .detail-hero .detail-copy{background:var(--ds-mid-wine)}\nhtml[data-palette] #view[data-screen=food] .meal-card,html[data-palette] #view[data-screen=experiments] .card:has(>.experiment-day-label){background:var(--ds-recipe-light)!important}\nhtml[data-palette] #view:is([data-screen=diary],[data-screen=assessmentForm]) form.card{background:var(--ds-mid-wine)!important}\nhtml[data-palette] .nav{background:#E2DFCE!important;border-color:#FFF7F2!important}\nhtml[data-palette] .nav-fade{background:linear-gradient(180deg,transparent,#E2DFCE 90%)!important}\nhtml[data-palette] .nav button.selected:not(.plus){background:#95B1C7;color:#4C050D}\n";
const gradientCSS = "\n:root{--ds-app-gradient:linear-gradient(180deg,#1B0905 0%,#4C050D 19%,#70252E 37%,#A07B80 51%,#C9BBBA 63%,#D4D5CF 72%,#C5D1D5 82%,#D9DED8 91%,#E2DFCE 100%)}\n";
const palettes = {
  "gradient": "Бургунди · молочно-голубой градиент",
  "flat-light": "Светлая · без градиента",
  "flat-dark": "Тёмная · без градиента"
};
const source = readFileSync('index.html','utf8');
const assets = html => html.match(/data:[^"'\x60\s)]+/g)||[];
rmSync('dist',{recursive:true,force:true});
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',source);
for (const [slug,label] of Object.entries(palettes)) {
 const variant = makeVariant(source,slug,label,sharedCSS,gradientCSS);
 assert.notEqual(variant,source);
 assert.deepEqual(assets(variant),assets(source),'Embedded assets must remain identical');
 mkdirSync('dist/'+slug,{recursive:true});
 writeFileSync('dist/'+slug+'/index.html',variant);
 console.log('Built /'+slug+'/ — '+label);
}
assert.equal(readFileSync('dist/index.html','utf8'),source);
