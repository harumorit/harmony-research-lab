(function(global){
'use strict';
const C=global.ChordCore, esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dor=['ド','ド♯','レ','レ♯','ミ','ファ','ファ♯','ソ','ソ♯','ラ','ラ♯','シ'];
const doFlat=['ド','レ♭','レ','ミ♭','ミ','ファ','ソ♭','ソ','ラ♭','ラ','シ♭','シ'];
const qName={maj:'major',min:'minor',dom:'dominant',hdim:'half-diminished',dim:'diminished',dim7:'diminished 7th',aug:'augmented',sus2:'sus2',sus4:'sus4',power:'power chord'};
function render(chord,options={}){
 const notation=options.notation||'letter', connect=options.connect!==false, x=168,y=166,r=112,pc=chord?.recognized&&!chord.isNoChord?chord.pitchClasses||[]:[],flats=String(chord?.root||'').includes('b');
 const xy=i=>{let a=i*Math.PI/6-Math.PI/2;return {x:x+Math.cos(a)*r,y:y+Math.sin(a)*r}};
 let lines='';if(pc.length>=2&&connect){const sorted=pc.slice().sort((a,b)=>a-b);let pts=sorted.map(i=>{let v=xy(i);return `${v.x.toFixed(1)},${v.y.toFixed(1)}`}).join(' ');lines=`<polyline points="${pts}" stroke="#347bb9" stroke-width="2.7" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".66"/>`;
 if(sorted.length>2){let first=xy(sorted[0]),last=xy(sorted[sorted.length-1]);lines+=`<line x1="${first.x}" y1="${first.y}" x2="${last.x}" y2="${last.y}" stroke="#347bb9" stroke-width="2.7" opacity=".45"/>`;}}
 let spots='';for(let i=0;i<12;i++){let p=xy(i),active=pc.includes(i),root=chord?.rootPc===i,bass=chord?.bassPc===i&&chord?.bassPc!==null;
 let label=notation==='solfege'?(flats?doFlat[i]:dor[i]):C.namePC(i,flats);
 spots+=`<g><title>${esc(C.namePC(i,flats))}${active?' / chord tone':''}${root?' / root':''}${bass?' / bass':''}</title><circle cx="${p.x}" cy="${p.y}" r="${notation==='solfege'?21:20}" fill="${active?'#258362':'#eef2f6'}" stroke="${bass?'#D18D27':root?'#3b78c7':active?'#258362':'#dbe3eb'}" stroke-width="${bass?5:root?3:1}"/><text x="${p.x}" y="${p.y+4.3}" text-anchor="middle" font-size="${notation==='solfege'?11.2:12.8}" fill="${active?'#fff':'#5c7187'}" font-weight="${root?800:active?700:500}">${esc(label)}</text></g>`;
 }
 const name=chord?.recognized?(chord.isNoChord?'N.C.':chord.canonical):'未認識';let shortName=name.length>21?name.slice(0,19)+'…':name;
 return `<svg class="harmony-wheel" viewBox="0 0 336 337" role="img" aria-label="${esc(name)}の12音円環"><circle cx="${x}" cy="${y}" r="83" fill="#fbfcfe" stroke="#e2eaf2" stroke-width="1.6"/>${lines}${spots}<text x="${x}" y="${y-15}" text-anchor="middle" font-size="${shortName.length>12?12:16}" font-weight="800" fill="#1d3d52">${esc(shortName)}</text><text x="${x}" y="${y+11}" text-anchor="middle" font-size="12" fill="#547185">${esc(qName[chord?.quality]||chord?.family||'—')}</text><text x="${x}" y="${y+30}" text-anchor="middle" font-size="10.5" fill="#7891a3">${pc.length} pitch classes</text><text x="168" y="326" font-size="10" fill="#638092" text-anchor="middle">● 構成音 / 青枠 Root / 金枠 Bass</text></svg>`;
}
function noteNames(chord){if(!chord?.recognized||chord.isNoChord)return '—';return (chord.notes||[]).join('・');}
global.ChordWheel={render,noteNames};
})(window);
