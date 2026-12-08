/* Chord symbol parser / pitch-class engine, no external dependencies. */
(function(global){
'use strict';
const D=global.HARMONY_DICTIONARY;
const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const NOTES_SHARP=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const NOTES_FLAT=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const LETTERS=['C','D','E','F','G','A','B'];
const mod=x=>(x%12+12)%12;
function notePC(note){const m=String(note||'').replace(/♯/g,'#').replace(/♭/g,'b').match(/^([A-Ga-g])([#b]{0,2})$/);if(!m)return null;let n=PC[m[1].toUpperCase()];for(const x of m[2])n+=x==='#'?1:-1;return mod(n)}
function namePC(pc,flats=false){return (flats?NOTES_FLAT:NOTES_SHARP)[mod(pc)]}
function spellChordTones(root,rootPc,ivlist,quality){
 const offset=LETTERS.indexOf(root[0]);let seen=new Set(),result=[];
 for(const iv of [...ivlist].sort((a,b)=>mod(a)-mod(b))){
   const pc=mod(rootPc+iv);if(seen.has(pc))continue;seen.add(pc);
   let degree;
   if(iv>=12){degree=iv>=19?13:iv>=16?11:9}
   else degree=({0:1,1:2,2:2,3:3,4:3,5:4,6:5,7:5,8:5,9:quality==='dim7'?7:6,10:7,11:7})[iv];
   const targetLetter=LETTERS[(offset+(degree-1)%7)%7];let diff=mod(pc-PC[targetLetter]);
   const suffix=({0:'',1:'#',2:'##',10:'bb',11:'b'})[diff];
   result.push(suffix===undefined?namePC(pc,root.includes('b')):targetLetter+suffix);
 }
 return result;
}
function normalize(s){return String(s??'').trim().replace(/[♯＃]/g,'#').replace(/[♭ｂ]/g,'b').replace(/[−–―]/g,'-').replace(/△/g,'Δ').replace(/[Φφ]/g,'ø').replace(/[º]/g,'°').replace(/\s+/g,'');}
function splitProgression(s){const result=[];let b='',depth=0;const t=String(s||'').replace(/[→⇒⇢]/g,' ');for(const c of t){if(c==='(')depth++;if(c===')')depth=Math.max(0,depth-1);if(!depth&&/[,;|\n\t ]/.test(c)){if(b.trim())result.push(b.trim());b='';}else b+=c;}if(b.trim())result.push(b.trim());return result;}
function applyDictionaryAliases(suffix){
 // The alias mapping comes from the versioned JSON dictionary.
 const groups=[['halfDiminished','m7b5'],['diminishedSeventh','dim7'],['minorMajorSeventh','mmaj7'],['majorSeventh','maj7'],['minorSeventh','m7'],['augmented','aug']];
 const pairs=groups.flatMap(([key,canonical])=>(D.aliases[key]||[]).map(a=>({a,canonical}))).sort((x,y)=>y.a.length-x.a.length);
 for(const {a,canonical} of pairs)if(suffix.startsWith(a))return canonical+suffix.slice(a.length);
 return suffix;
}
function parseChord(input){
const raw=String(input||'').trim();let s=normalize(raw);if(!s)return {raw,recognized:false,reason:'空欄'};
if(/^(N\.?C\.?|NOCHORD|REST)$/i.test(s))return {raw,recognized:true,isNoChord:true,canonical:'N.C.',pitchClasses:[],notes:[],quality:'none',family:'none'};
const rootMatch=s.match(/^([A-Ga-g])([#b]{0,2})/);if(!rootMatch)return {raw,recognized:false,reason:'ルートが A〜G ではありません'};
const root=rootMatch[1].toUpperCase()+rootMatch[2],rootPc=notePC(root);
let suffix=s.slice(rootMatch[0].length),bass=null,bassPc=null;
// Slash is a bass separator only if followed by a note name. "6/9" must not be parsed as inversion.
const bassMatch=suffix.match(/\/([A-Ga-g][#b]{0,2})$/);
if(bassMatch){bass=bassMatch[1][0].toUpperCase()+bassMatch[1].slice(1);bassPc=notePC(bass);suffix=suffix.slice(0,-bassMatch[0].length)}
suffix=suffix.replace(/\^7/g,'maj7').replace(/^%7?$/,'m7b5');suffix=applyDictionaryAliases(suffix);suffix=suffix.replace(/6\/9/g,'69').replace(/7\/9/g,'9');
let compact=suffix.replace(/[(),]/g,'').replace(/\s/g,'');let rem=compact;
let quality='maj',family='maj', intervals=[...D.qualityProfiles.maj.intervals], explicit7=null,normal='';
const consume=(re)=>{const m=rem.match(re);if(m){rem=rem.slice(m[0].length);return m[0]}return null};
// Ordered longest/specific before generic. Hyphen is minor shorthand, not a flat sign inside chord suffix.
let prefix;
if((prefix=consume(/^(?:m7-5|m7b5|min7b5|-7b5|ø7?|φ7?)/i))){quality='hdim';family='hdim';intervals=[0,3,6,10];explicit7=10;normal='m7b5'}
else if((prefix=consume(/^(?:dim7|°7|o7)/i))){quality='dim7';family='dim';intervals=[0,3,6,9];explicit7=9;normal='dim7'}
else if((prefix=consume(/^(?:mmaj7|mm7|minmaj7|mΔ7|mΔ|mmaj|mM7)/i))){quality='min';family='min';intervals=[0,3,7];explicit7=11;normal='m(maj7)'}
else if((prefix=consume(/^(?:maj(?:13|11|9|7|6)?|Δ(?:13|11|9|7)?|M(?:13|11|9|7)?|ma7)/))){quality='maj';family='maj';intervals=[0,4,7]; const x=prefix.match(/(13|11|9|7|6)$/);if(x){if(x[1]!=='6')explicit7=11;normal='maj'+x[1];if(x[1]==='6')intervals.push(9);if(+x[1]>=9)intervals.push(14);if(+x[1]>=11)intervals.push(17);if(+x[1]>=13)intervals.push(21)}else normal='maj'}
else if((prefix=consume(/^(?:min|m|-)(?=(?:\d|sus|add|alt|dim|aug|no|omit|#|b|$))/i))){quality='min';family='min';intervals=[0,3,7];normal='m'}
else if((prefix=consume(/^(?:dim|°|o)(?!mit)/i))){quality='dim';family='dim';intervals=[0,3,6];normal='dim'}
else if((prefix=consume(/^(?:aug|\+)/i))){quality='aug';family='aug';intervals=[0,4,8];normal='aug';if(rem.startsWith('maj7')){explicit7=11;rem=rem.slice(4);normal+='maj7'}}
else if((prefix=consume(/^sus2|^sus4|^sus/i))){quality=prefix.toLowerCase()==='sus2'?'sus2':'sus4';family='sus';intervals=quality==='sus2'?[0,2,7]:[0,5,7];normal=quality}
else if((prefix=consume(/^5(?=$|\/?)/))){quality='power';family='power';intervals=[0,7];normal='5'}
let additions=[],omissions=[],alterations=[], ambiguous=false;
if(!normal)normal='';
let maxSteps=0;
while(rem.length && maxSteps++<40){
let m;
if((m=rem.match(/^(?:add)([#b]?)(2|4|6|9|11|13)/i))){let step=+m[2],iv={2:2,4:5,6:9,9:14,11:17,13:21}[step]+(m[1]==='#'?1:m[1]==='b'?-1:0);intervals.push(iv);additions.push(m[0]);rem=rem.slice(m[0].length);continue;}
if((m=rem.match(/^(?:omit|no)(3|5|7|9|11|13)/i))){let step=+m[1];omissions.push(step);rem=rem.slice(m[0].length);continue;}
if((m=rem.match(/^sus(2|4)?/i))){let step=m[1]==='2'?2:5;intervals=intervals.filter(x=>mod(x)!==3&&mod(x)!==4);intervals.push(step);quality=step===2?'sus2':'sus4';family='sus';normal+='sus'+(step===2?'2':'4');rem=rem.slice(m[0].length);continue;}
if((m=rem.match(/^alt/i))){ambiguous=true;alterations.push('alt');rem=rem.slice(3);continue;}
if((m=rem.match(/^([#b])(5|9|11|13)/i))){let deg=+m[2],base={5:7,9:14,11:17,13:21}[deg],offset=m[1]==='#'?1:-1;intervals=intervals.filter(x=>mod(x)!==mod(base));intervals.push(base+offset);alterations.push(m[0]);rem=rem.slice(m[0].length);continue;}
if((m=rem.match(/^(69|13|11|9|7|6)/))){const deg=+m[0];if(deg===69){intervals.push(9,14)}else if(deg===6){intervals.push(9)}else if(deg>=7){if(explicit7===null)explicit7=quality==='min'||quality==='hdim'?10:quality==='dim7'?9:10;if(deg>=9)intervals.push(14);if(deg>=11)intervals.push(17);if(deg>=13)intervals.push(21)}normal+=deg===69?'6/9':m[0];rem=rem.slice(m[0].length);continue;}
return {raw,root,recognized:false,reason:'未対応のサフィックス: '+rem,partial:true};
}
if(rem)return {raw,root,recognized:false,reason:'サフィックスが長すぎます'};
if(explicit7!==null){intervals=intervals.filter(x=>![9,10,11].includes(x));intervals.push(explicit7)}
if(omissions.length)intervals=intervals.filter(x=>!omissions.some(step=>({3:[3,4],5:[6,7,8],7:[9,10,11],9:[2],11:[5],13:[9]})[step]?.includes(mod(x))));
let pcs=[...new Set(intervals.map(x=>mod(rootPc+x)))].sort((a,b)=>mod(a-rootPc)-mod(b-rootPc));
const displayFlats=/b/.test(root);
const notes=spellChordTones(root,rootPc,intervals,quality);
const canonical=root+(normal||'')+(alterations.length?'('+alterations.join(',')+')':'')+(additions.length?'('+additions.join(',')+')':'')+(omissions.length?'(omit'+omissions.join(',')+')':'')+(bass?'/'+bass:'');
return {raw,recognized:true,root,rootPc,bass,bassPc,quality,family,canonical,pitchClasses:pcs,notes,intervals:[...new Set(intervals.map(mod))].sort((a,b)=>a-b),alterations,ambiguous,reason:ambiguous?'alt の具体的なテンションは一意に定まりません':null};
}
function qualityOf(c){return c?.family||'other'}
function pcMove(a,b){return a?.rootPc==null||b?.rootPc==null?null:mod(b.rootPc-a.rootPc)}
function noteName(pc,flats){return namePC(pc,flats)}
function intervals12(chord){return chord?.pitchClasses||[]}
function examples(){let bases=['','m','7','maj7','m7','m7b5','dim','dim7','aug','sus2','sus4','5','6','m6','9','m9','maj9','11','m11','13','m13','maj13','7b9','7#9','7b5','7#5','7#11','7b13','7alt','7(b9,#5)','m(maj7)','add9','add11','6/9','7sus4','7sus2','7(no3)','7(omit5)','maj7#11','m7(11)'];return ['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'].flatMap(r=>bases.map(s=>r+s));}
global.ChordCore={parseChord,splitProgression,notePC,namePC,noteName,mod,normalize,qualityOf,pcMove,intervals12,examples,NOTES_SHARP,NOTES_FLAT,DICTIONARY:D};
})(window);
