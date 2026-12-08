/* Research prototype for role pattern parsing, probabilistic transitions and tree comparison.
   Distinct from Ogura's chart parser: DO NOT report simple group parsing as paper replication.
   Probabilities are a transposition-invariant conditional transition DEMO model unless trained on user data. */
(function(global){
'use strict';const C=global.ChordCore;const mod=C.mod;
const sampleProgressions=[
{key:'C',mode:'major',chords:'Dm7 G7 Cmaj7'},
{key:'C',mode:'major',chords:'Cmaj7 Am7 Dm7 G7 Cmaj7'},
{key:'C',mode:'major',chords:'Cmaj7 Fmaj7 G7 Cmaj7'},
{key:'C',mode:'major',chords:'Cmaj7 E7 Am7 Dm7 G7 Cmaj7'},
{key:'C',mode:'major',chords:'Cmaj7 A7 Dm7 G7 Cmaj7'},
{key:'C',mode:'major',chords:'Dm7 Db7 Cmaj7'},
{key:'A',mode:'minor',chords:'Bm7b5 E7 Am7'},
{key:'A',mode:'minor',chords:'Am7 Dm7 E7 Am7'},
{key:'A',mode:'minor',chords:'Am F E7 Am'},
{key:'C',mode:'major',chords:'Cmaj7 G7/B Am7 Fmaj7'},
{key:'D',mode:'major',chords:'Em7 A7 Dmaj7'},
{key:'E',mode:'minor',chords:'F#m7b5 B7 Em7'},
{key:'F',mode:'major',chords:'Gm7 C7 Fmaj7'},
{key:'G',mode:'major',chords:'Am7 D7 Gmaj7'},
{key:'Bb',mode:'major',chords:'Cm7 F7 Bbmaj7'},
{key:'C',mode:'major',chords:'Cmaj7 C7 Fmaj7 Fm7 Cmaj7'},
{key:'C',mode:'major',chords:'Cmaj7 D7 G7 Cmaj7'},
{key:'C',mode:'major',chords:'Dm7 F/G Cmaj7'},
{key:'A',mode:'minor',chords:'Bm7b5 E7(b9) Am'},
{key:'D',mode:'minor',chords:'Em7b5 A7(b9) Dm'},
];
const qualityClass=c=>{if(!c?.recognized)return 'unk';if(c.family==='hdim')return 'hdim';if(c.quality==='dim7'||c.family==='dim')return 'dim';if(c.family==='min')return 'min';if(c.family==='sus')return 'sus';if(c.family==='aug')return 'aug';if(c.family==='power')return 'power';return /(?:^|[^a-z])(?:7|9|11|13)/i.test(c.canonical.slice(c.root?.length||0))&&!/maj/i.test(c.canonical)?'dom':'maj'};
const classes=['maj','min','dom','hdim','dim','sus','aug','power','none','unk'];
function functionalRoot(chord){if(!chord?.recognized)return null;
  if(chord.bassPc!==null && chord.bassPc!==undefined && chord.rootPc!==chord.bassPc && (chord.family==='maj'||chord.family==='min') && !chord.canonical.match(/(?:maj|m)?7\//i)){
    // F/G and Dm7/G can function as suspended dominants in context: do not rewrite the nominal chord root.
    if([2,5,7,10].includes(mod(chord.rootPc-chord.bassPc)))return chord.bassPc;
  }return chord.rootPc;
}
function roleOf(chord,key='C',mode='major'){
  if(!chord?.recognized)return {short:'?',long:'未認識',degree:null};if(chord.isNoChord)return {short:'N.C.',long:'無和音',degree:null};
  let tonic=C.notePC(key),root=functionalRoot(chord),d=mod(root-tonic),q=qualityClass(chord),r;
  if(mode==='major'){r={0:['I','トニック'],2:['ii','サブドミナント準備'],4:['iii','トニック代理候補'],5:['IV','サブドミナント'],7:['V','ドミナント'],9:['vi','平行短調の主和音'],11:['vii°','導音和音']}[d]}
  else{r={0:['i','短調主和音'],2:['iiø','短調の準備和音'],3:['III','関係長調の主和音'],5:['iv','短調の下属和音'],7:['V','ドミナント'],8:['VI','短調のVI'],10:['VII','短調のVII'],11:['vii°','導音和音']}[d]}
  if(!r)return {short:'♭/♯'+d,long:'非ダイアトニックなルート',degree:d};
  // Avoid declaring a diatonic FUNCTION when quality contradicts it.
  if(d===7&&q==='min')return {short:mode==='major'?'v':'v',long:'マイナードミナント（文脈要確認）',degree:d};
  if(d===2&&q==='hdim'&&mode==='major')return {short:'iiø',long:'半減七のII（借用和音候補）',degree:d};
  return {short:r[0],long:r[1],degree:d};
}
function kQuality(ch){return qualityClass(ch)}
function isDominant(ch,rootPc){let q=kQuality(ch);return rootPc===null||rootPc===undefined ? false : ['dom','maj','sus','aug'].includes(q)}
function detectGroup(chords,i,key='C',mode='major'){
 const n=chords.length,a=chords[i],b=chords[i+1],c=chords[i+2];if(!a?.recognized||a.isNoChord)return null;
 const root=x=>functionalRoot(x);
 const eq=(x,y)=>x!==null&&y!==null&&x!==undefined&&y!==undefined&&mod(x-y)===0;
 const fourth=(x,y)=>x&&y&&eq(root(y),root(x)+5);
 const cMinor=x=>['min','hdim'].includes(kQuality(x));
 const iKey=C.notePC(key),minorTonicPc=mode==='major'?mod(iKey+9):iKey;
 if(i+4<n){let d=chords[i+3],e=chords[i+4];if(eq(root(a),iKey)&&eq(root(b),iKey+9)&&eq(root(c),iKey+2)&&eq(root(d),iKey+7)&&eq(root(e),iKey)&&cMinor(b)&&cMinor(c)&&isDominant(d,root(d)))return {type:'I–vi–ii–V–I',length:5,explanation:'循環進行'};}
 if(i+3<n){let d=chords[i+3];if(eq(root(a),iKey)&&eq(root(b),iKey+5)&&eq(root(c),iKey+7)&&eq(root(d),iKey))return {type:'I–IV–V–I',length:4,explanation:'基本カデンツ'};}
 if(i+2<n && fourth(a,b) && fourth(b,c) && cMinor(a) && isDominant(b,root(b))){
   if(eq(root(c),minorTonicPc)&&kQuality(a)==='hdim'&&kQuality(c)==='min')return {type:'iiø–V–i',length:3,explanation:'短調Ⅱ–Ⅴ–Ⅰ（平行短調を含む）',tonic:root(c)};
   if(kQuality(c)==='maj' && ['min','hdim'].includes(kQuality(a)))return {type:'ii–V–I',length:3,explanation:'完全4度連結で解決する長調Ⅱ–Ⅴ–Ⅰ',tonic:root(c)};
   if(kQuality(c)==='min')return {type:'ii–V–i?',length:3,explanation:'短調解決候補（品質・調性を再確認）',tonic:root(c)};
 }
 if(i+2<n && eq(root(a),iKey+5)&&eq(root(b),iKey+7)&&eq(root(c),iKey))return {type:'IV–V–I',length:3,explanation:'下属から属・主へ'};
 if(i+1<n && eq(root(b),root(a)+5) && isDominant(a,root(a))){return {type:'V–I候補',length:2,explanation:'完全4度上行で解決するドミナント候補'};}
 if(i+1<n && fourth(a,b) && cMinor(a)&&isDominant(b,root(b)))return {type:'ii–V候補',length:2,explanation:'完全4度進行（到達先は未入力）'};
 if(i+1<n && eq(root(a),root(b)+7) && isDominant(a,root(a)))return {type:'セカンダリーV候補',length:2,explanation:'次和音に対するドミナント候補'};
 return null;
}
function makeTree(chords,key='C',mode='major'){
 const cs=chords.map(x=>typeof x==='string'?C.parseChord(x):x);let nodes=[],i=0;
 while(i<cs.length){let match=detectGroup(cs,i,key,mode);if(match){let children=[];for(let k=i;k<i+match.length;k++)children.push({type:'Chord',label:cs[k].canonical||cs[k].raw,start:k,end:k+1});nodes.push({type:match.type,label:match.type,start:i,end:i+match.length,children,explanation:match.explanation});i+=match.length;}else {nodes.push({type:'Chord',label:cs[i].canonical||cs[i].raw,start:i,end:i+1});i++;}}
 return {type:'Sequence',label:'和声進行',start:0,end:cs.length,children:nodes,metadata:{key,mode,parser:'heuristic-functional-1.0',note:'小椋らの逐次Chart Parserの再現ではない'}};
}
function spanList(tree,labeled=false){let out=[];function walk(n){if(n.type!=='Sequence'&&n.type!=='Chord'&&n.end-n.start>1)out.push(labeled?`${n.start}-${n.end}:${n.type}`:`${n.start}-${n.end}`);for(const child of n.children||[])walk(child)}walk(tree);return [...new Set(out)];}
function compareTrees(expected,actual){let a=new Set(spanList(expected,true)),b=new Set(spanList(actual,true));let intersection=[...a].filter(x=>b.has(x)).length;let prec=b.size?intersection/b.size:(a.size?0:1),rec=a.size?intersection/a.size:(b.size?0:1),f1=prec+rec?2*prec*rec/(prec+rec):0;
 return {exact:a.size+b.size?JSON.stringify([...a].sort())===JSON.stringify([...b].sort()):null,precision:a.size+b.size?prec:null,recall:a.size+b.size?rec:null,f1:a.size+b.size?f1:null,matched:intersection,expected:[...a],reparsed:[...b],missing:[...a].filter(x=>!b.has(x)),extra:[...b].filter(x=>!a.has(x)),warning:'機能パターンに基づく暫定的な構造指標。JHTの注釈木F1とは直接比較できません。'};
}
function synthTraining(){return sampleProgressions.map(x=>({...x,source:'DEMO（人工例）'}));}
function createModel(records=synthTraining(),label='DEMO: 人工的な進行例'){
 let counts={},totals={},typeCounts={},processed=0;
 for(const record of records){let chordStrings=Array.isArray(record)?record:(Array.isArray(record.chords)?record.chords:C.splitProgression(record.chords));let cs=chordStrings.map(C.parseChord);if(cs.some(c=>!c.recognized))continue;processed++;for(let i=1;i<cs.length;i++){let a=cs[i-1],b=cs[i];if(a.isNoChord||b.isNoChord)continue;let f=kQuality(a),to=kQuality(b),delta=mod(functionalRoot(b)-functionalRoot(a)),key=`${f}|${delta}|${to}`;counts[key]=(counts[key]||0)+1;totals[f]=(totals[f]||0)+1;}
 let rawKey=record.key||'C';let normKey=String(rawKey).replace(/-$/,'b');normKey=normKey[0].toUpperCase()+normKey.slice(1);let normMode=record.mode||(/^[a-g]/.test(String(rawKey))?'minor':'major');let tree=makeTree(cs,normKey,normMode);for(const child of tree.children||[])if(child.type!=='Chord')typeCounts[child.type]=(typeCounts[child.type]||0)+1;
 }
 return {label,records:processed,counts,totals,typeCounts,alpha:0.3,createdAt:new Date().toISOString(),source:'custom-or-demo'};
}
function transitionProbability(a,b,model){if(!a?.recognized||!b?.recognized||a.isNoChord||b.isNoChord)return null;let f=kQuality(a),g=kQuality(b),delta=mod(functionalRoot(b)-functionalRoot(a)),n=model?.counts?.[`${f}|${delta}|${g}`]||0,tot=model?.totals?.[f]||0,alpha=model?.alpha??0.3;return (n+alpha)/(tot+alpha*12*classes.length);}
function evaluate(chords,model){const cs=chords.map(x=>typeof x==='string'?C.parseChord(x):x);let out=[],totalSurprise=0;for(let i=0;i<cs.length;i++){let p=i?transitionProbability(cs[i-1],cs[i],model):null, surprise=p===null?null:-Math.log2(p);if(surprise!==null)totalSurprise+=surprise;out.push({index:i,chord:cs[i],p,surprise,delta:i?C.pcMove(cs[i-1],cs[i]):null});}return {events:out,averageSurprise:cs.length>1?totalSurprise/(cs.length-1):null,model:model?.label};}
function grammarProbabilities(model){let cats=['ii–V–I','iiø–V–i','ii–V候補','V–I候補','I–vi–ii–V–I','I–IV–V–I','IV–V–I','セカンダリーV候補','ii–V–i?'];let counts=cats.map(t=>model?.typeCounts?.[t]||0),sum=counts.reduce((a,b)=>a+b,0);return cats.map((t,i)=>({rule:`Seq → ${t}`,count:counts[i],prob:(counts[i]+0.5)/(sum+cats.length*.5)}));}
function scoreTree(tree,model){let rules=grammarProbabilities(model), lookup=Object.fromEntries(rules.map(r=>[r.rule.slice(6),r.prob]));let groups=tree.children.filter(n=>n.type!=='Chord');return {logProb:groups.reduce((s,g)=>s+Math.log(lookup[g.type]||.0001),0),groups:groups.length,explanation:'学習例のパターン使用頻度による簡易確率。厳密なPCFG木確率ではありません'};}
function candidatesFor(chords,index,key='C',mode='major'){
 const cs=chords.map(x=>typeof x==='string'?C.parseChord(x):x),old=cs[index];if(!old?.recognized||old.isNoChord)return [];
 let root=old.rootPc,prefix=old.root,options=[old.canonical||old.raw],original=old.canonical||old.raw;
 const add=(pc,suf)=>options.push(C.namePC(pc,/[b♭]/.test(key))+suf);
 const q=kQuality(old);let qs=q==='dom'?['7','7(b9)','7(#9)','7sus4','9','13','7alt']:q==='maj'?['maj7','6','maj9','add9','m7']:q==='min'?['m7','m9','m6','m(maj7)','maj7']:q==='hdim'?['m7b5','dim7','m7']:['7','m7','maj7'];
 for(const t of qs)add(root,t);
 if(q==='dom'){add(root+6,'7');add(root+6,'9');}
 if(q==='maj'||q==='min'){add(root+9,'m7');add(root+4,'m7');add(root+7,'7');}
 if(index>0&&cs[index-1].recognized){add(cs[index-1].rootPc+5,'7');add(cs[index-1].rootPc+5,'m7')}
 if(index<cs.length-1&&cs[index+1].recognized){add(cs[index+1].rootPc+7,'7');add(cs[index+1].rootPc+2,'m7')}
 let set=new Set();return options.filter(s=>{if(set.has(s))return false;set.add(s);return C.parseChord(s).recognized}).slice(0,28);
}
function voiceDistance(a,b){if(!a?.recognized||!b?.recognized||a.isNoChord||b.isNoChord)return 0;let p=a.pitchClasses,q=b.pitchClasses;const cyclic=(x,y)=>Math.min(mod(x-y),mod(y-x));return p.reduce((sum,x)=>sum+Math.min(...q.map(y=>cyclic(x,y))),0)/(p.length||1)}
function rankCandidates(chords,index,model,key='C',mode='major',target=4.5){let oldTree=makeTree(chords,key,mode);const old=chords.map(x=>typeof x==='string'?C.parseChord(x):x);return candidatesFor(old,index,key,mode).map(symbol=>{
 let edited=[...old];edited[index]=C.parseChord(symbol);const newTree=makeTree(edited,key,mode);const cmp=compareTrees(oldTree,newTree);
 let e=evaluate(edited,model),surprise=e.events[index].surprise;
 const ctx=(index>0?voiceDistance(edited[index-1],edited[index]):0)+(index<old.length-1?voiceDistance(edited[index],edited[index+1]):0);
 const structure=cmp.f1,fitness=surprise===null?-99:2*structure-0.16*Math.abs(surprise-target)-.08*ctx;
 return {symbol,score:fitness,structure,voiceDistance:ctx,surprise,prob:e.events[index].p,changed:symbol!==old[index].canonical,tree:newTree};
 }).sort((a,b)=>b.score-a.score);
}
const functionGroupTree=makeTree;
global.HarmonyEngine={sampleProgressions,roleOf,detectGroup,makeTree,functionGroupTree,spanList,compareTrees,createModel,synthTraining,transitionProbability,evaluate,grammarProbabilities,scoreTree,candidatesFor,rankCandidates,voiceDistance,qualityClass,functionalRoot};
})(window);
