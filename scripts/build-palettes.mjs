import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

// Colour-only previews; the approved root HTML remains the single source.
function linear(c){c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4}

function gamma(c){return 255*(c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055)}

function toLab(rgb){const [r,g,b]=rgb.map(linear),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}

function fromLab(L,a,b){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]}

function isWine([r,g,b]){if(r<=g||r<=b||r-Math.min(g,b)<5||(r>=250&&g>=240))return false;let hue=(60*(g-b)/(r-Math.min(g,b))+360)%360;return hue>=300||hue<=15}

function recolor(rgb,p){if(!isWine(rgb))return rgb;const [L,a,b]=toLab(rgb),[,ar,br]=toLab([102,23,46]);const angle=Math.atan2(b,a)+p.hue*Math.PI/180-Math.atan2(br,ar);let C=Math.hypot(a,b)*p.chroma, out;for(let i=0;i<100;i++){out=fromLab(L,C*Math.cos(angle),C*Math.sin(angle));if(out.every(c=>c>=-1e-8&&c<=1+1e-8))break;C*=.95}return out.map(c=>Math.round(gamma(Math.max(0,Math.min(1,c)))))}

function transform(html,p){return html.replace(/#([0-9a-f]{8}|[0-9a-f]{6})(?![0-9a-f])/gi,(full,hex)=>{const src=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));if(!isWine(src))return full;return '#'+recolor(src,p).map(n=>n.toString(16).padStart(2,'0')).join('')+hex.slice(6)}).replace(/\b(rgb|rgba)\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(\s*(?:,[^)]*)?)\)/gi,(full,fn,r,g,b,tail)=>{const src=[+r,+g,+b];if(src.some(n=>n>255)||!isWine(src))return full;return fn+'('+recolor(src,p).join(',')+tail+')'})}

const palettes = {
  "blue": {
    "hue": 250,
    "chroma": 0.8,
    "label": "Пыльно-синяя"
  },
  "olive": {
    "hue": 125,
    "chroma": 0.65,
    "label": "Шалфейно-оливковая"
  }
};
const source = readFileSync('index.html','utf8');
const assets = html => html.match(/data:[^"'\x60\s)]+/g) || [];
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',source);
for (const [slug,palette] of Object.entries(palettes)) {
  const variant = transform(source,palette).replace(/(<title>[^<]*)(<\/title>)/i,'$1 · '+palette.label+'$2');
  assert.notEqual(variant,source);
  assert.deepEqual(assets(variant),assets(source),'Embedded assets must remain identical');
  mkdirSync('dist/'+slug,{recursive:true});
  writeFileSync('dist/'+slug+'/index.html',variant);
  console.log('Built /'+slug+'/ — '+palette.label);
}
assert.equal(readFileSync('dist/index.html','utf8'),source,'Original must remain unchanged');
