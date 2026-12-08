(function(global){
'use strict';
const C=global.ChordCore, E=global.HarmonyEngine;
const clone=x=>JSON.parse(JSON.stringify(x));
const defs={
 'ii–V–I':3,'iiø–V–i':3,'ii–V–i?':3,'IV–V–I':3,
 'I–IV–V–I':4,'I–vi–ii–V–I':5,'ii–V候補':2,'V–I候補':2,'セカンダリーV候補':2
};
function leaf(chords,i){const v=C.parseChord(chords[i]);return {type:'Chord',label:v.canonical||chords[i],start:i,end:i+1};}
function group(start,end,type,chords){return {type,label:type,start,end,children:Array.from({length:end-start},(_,p)=>leaf(chords,start+p)),explanation:'編集者が意図した部分木（独立に指定した構造）'};}
function validateTree(tree,chords){if(!tree||tree.type!=='Sequence')return {ok:false,reason:'根ノードがSequenceではありません'};
 let pos=0;for(const node of tree.children||[]){if(node.start!==pos||node.end<=node.start||node.end>chords.length)return {ok:false,reason:`葉の欠落または範囲の重複（${pos}番付近）`};
  if(node.type!=='Chord'&&defs[node.type]!==node.end-node.start)return {ok:false,reason:`${node.type} の長さは${defs[node.type]||'不明'}コードが必要`};
  if(node.type==='Chord'&&node.end-node.start!==1)return {ok:false,reason:'Chord葉の範囲が不正'};
  if(node.type!=='Chord'){if((node.children||[]).length!==node.end-node.start)return {ok:false,reason:'部分木の子ノード数が異なります'};
   for(let i=0;i<node.children.length;i++){let child=node.children[i];if(child.type!=='Chord'||child.start!==node.start+i||child.end!==node.start+i+1)return {ok:false,reason:'部分木の葉が不連続です'};}}
  pos=node.end;
 }
 return pos===chords.length?{ok:true,reason:'指定範囲は連続・非重複'}:{ok:false,reason:'後端に未所属のコードがあります'};
}
function syncLeaves(tree,chords){const t=clone(tree);for(const n of t.children||[]){if(n.type==='Chord')n.label=leaf(chords,n.start).label;else for(let j=0;j<(n.children||[]).length;j++)n.children[j].label=leaf(chords,n.start+j).label;}t.end=chords.length;return t;}
function editGroup(tree,chords,start,type){const len=defs[type];if(!len)return {ok:false,message:'対応していないグループ型です'};
 const end=start+len;if(!Number.isInteger(start)||start<0||end>chords.length)return {ok:false,message:'対象範囲が入力コード数を超えます'};
 const t=syncLeaves(tree,chords);const overlap=t.children.filter(n=>n.start<end&&n.end>start);
 if(overlap.some(n=>n.type!=='Chord'&&!(n.start===start&&n.end===end)))return {ok:false,message:'別のグループと範囲が重なります。先に該当グループを解除してください'};
 t.children=t.children.filter(n=>!(n.start<end&&n.end>start));t.children.push(group(start,end,type,chords));t.children.sort((a,b)=>a.start-b.start);
 const val=validateTree(t,chords);return val.ok?{ok:true,tree:t,message:`${start+1}〜${end}番を「${type}」の意図木に設定`}:{ok:false,message:val.reason};
}
function ungroup(tree,chords,start){const t=syncLeaves(tree,chords),node=t.children.find(n=>n.start===start&&n.type!=='Chord');if(!node)return {ok:false,message:'指定位置に解除可能なグループがありません'};
 t.children=t.children.filter(n=>n!==node);for(let i=node.start;i<node.end;i++)t.children.push(leaf(chords,i));t.children.sort((a,b)=>a.start-b.start);return {ok:true,tree:t,message:`${node.start+1}〜${node.end}番を単独コードに戻しました`};
}
function signatures(t){return E.spanList(t,true)}
function evaluateTree(intent,reparsed,original,editIndices){const cmp=E.compareTrees(intent,reparsed);const targetVal=validateTree(intent,collectLeaves(intent));const origSig=signatures(original),postSig=new Set(signatures(reparsed));const changed=new Set(editIndices||[]);
 const outside=origSig.filter(sig=>{let pair=sig.split(':')[0].split('-').map(Number);for(let i=pair[0];i<pair[1];i++)if(changed.has(i))return false;return true;});
 const matchedOutside=outside.filter(sig=>postSig.has(sig)).length;
 const roundtripNontrivial=cmp.expected.length>0||cmp.reparsed.length>0;
 return {...cmp,outsideRetention:outside.length?matchedOutside/outside.length:null,outsideTotal:outside.length,outsideMatched:matchedOutside,informative:roundtripNontrivial,validStructure:targetVal.ok,validationNote:targetVal.reason};
}
function collectLeaves(t){let out=[];for(const n of t.children||[]){if(n.type==='Chord')out.push(n.label);else for(const c of n.children||[])out.push(c.label);}return out;}
function contextSlot(tree,chords,index,key='C',mode='major'){
 const node=(tree.children||[]).find(n=>n.type!=='Chord'&&n.start<=index&&index<n.end);if(!node)return null;
 const j=index-node.start,type=node.type;
 let predictedRoot=null,need=null,tag=null;
 let get=(i)=>{let x=C.parseChord(chords[i]);return x.recognized?x.rootPc:null};
 if(['ii–V–I','iiø–V–i','ii–V–i?'].includes(type)){
  const minor=type!=='ii–V–I';need=j===0?(minor?'hdim':'min'):j===1?'dom':(minor?'min':'maj');tag=['準備和音','ドミナント','到達和音'][j];
  if(j>0&&get(index-1)!=null)predictedRoot=C.mod(get(index-1)+5);
  else if(j===0&&get(node.end-1)!=null)predictedRoot=C.mod(get(node.end-1)+2);
  else if(j===0&&C.notePC(key)!=null)predictedRoot=C.mod(C.notePC(key)+2);
 }else if(type==='V–I候補'||type==='ii–V候補'){
  need=j===0?(type==='V–I候補'?'dom':'min'):(type==='V–I候補'?'maj':'dom');tag=j===0?'準備・属':'解決・属';if(j===1&&get(index-1)!=null)predictedRoot=C.mod(get(index-1)+5);
 }else if(type==='IV–V–I'&&j===2){need='maj';tag='主和音';if(get(index-1)!=null)predictedRoot=C.mod(get(index-1)+5);}
 if(need===null&&predictedRoot===null)return null;
 return {group:type,slot:j+1,need,predictedRoot,tag,source:'編集者が指定した意図木＋直前コードの局所情報（OguraのChart Parserそのものではない）'};
}
function slotCompatibility(slot,candidate){if(!slot||!candidate?.recognized)return null;let checks=[];if(slot.predictedRoot!=null)checks.push(slot.predictedRoot===candidate.rootPc?1:0);if(slot.need){let q=E.qualityClass(candidate);checks.push(slot.need==='dom'?(['dom','sus','aug'].includes(q)?1:0):(q===slot.need?1:0))}return checks.length?checks.reduce((x,y)=>x+y,0)/checks.length:null;}
function chordPitchJaccard(original,edited){
 const changed=progressionDiff(original,edited);if(!changed.length)return {changed:0,distance:0,details:[]};
 const details=changed.map(i=>{let a=C.parseChord(original[i]),b=C.parseChord(edited[i]);if(!a.recognized||!b.recognized||a.ambiguous||b.ambiguous)return {index:i,value:null,note:'未認識またはaltの音集合未確定'};
 const A=new Set(a.pitchClasses||[]),B=new Set(b.pitchClasses||[]),inter=[...A].filter(x=>B.has(x)).length,uni=new Set([...A,...B]).size;
 return {index:i,value:uni?1-inter/uni:null,note:'音高クラス集合のJaccard距離（響きの優劣ではない）'};});
 const valid=details.map(x=>x.value).filter(x=>x!==null);
 return {changed:changed.length,distance:valid.length?valid.reduce((a,b)=>a+b,0)/valid.length:null,details};
}
function progressionDiff(original,edited){let a=original.map(x=>C.parseChord(x).canonical),b=edited.map(x=>C.parseChord(x).canonical);return a.map((v,i)=>v===b[i]?null:i).filter(x=>x!==null);}
function compareCandidateMethods(chords,index,key,mode,intentTree,model,limit=24){const active=chords.map(x=>typeof x==='string'?x:x.raw);let old=C.parseChord(active[index]);if(!old.recognized||old.isNoChord)return {baseline:[],proposed:[],slot:null,candidatePoolSize:0};
 const pool=E.candidatesFor(active,index,key,mode).filter(s=>C.parseChord(s).canonical!==old.canonical).slice(0,limit);
 const slot=contextSlot(intentTree,active,index,key,mode);
 const scored=pool.map(symbol=>{let edited=[...active];edited[index]=symbol;const parsed=edited.map(C.parseChord),actual=E.makeTree(parsed,key,mode),target=syncLeaves(intentTree,edited),cmp=evaluateTree(target,actual,intentTree,[index]);
  const measure=E.evaluate(parsed,model).events[index];const voice=(index>0?E.voiceDistance(parsed[index-1],parsed[index]):0)+(index<active.length-1?E.voiceDistance(parsed[index],parsed[index+1]):0);
  const local=slotCompatibility(slot,parsed[index]);const transition=(measure.p!=null)?Math.max(0,Math.min(1,(Math.log(measure.p)+8)/8)):null;
  const syntax=(cmp.f1===null?0:cmp.f1)*3;const baselineScore=syntax-.09*voice;
  const proposedScore=baselineScore+(local===null?0:1.25*local)+(transition===null?0:.45*transition);
  return {symbol,baselineScore,proposedScore,grammarF1:cmp.f1,voice,slotScore:local,transitionP:measure.p,actualTree:actual,comparison:cmp};
 });
 const sort=(field)=>[...scored].sort((a,b)=>b[field]-a[field]||a.symbol.localeCompare(b.symbol));
 return {baseline:sort('baselineScore'),proposed:sort('proposedScore'),slot,candidatePoolSize:pool.length,algorithm:'同一候補集合から文法近似F1＋声部移動で順位付け。提案側のみ意図木の目標スロット＋コード遷移確率（学習前は人工例）を加算する予備比較。'};
}
function batchDemo(model){const tests=(E.sampleProgressions||[]).filter(s=>{const n=C.splitProgression(s.chords).length;return n>=3&&n<=12}).slice(0,12);const rows=[];
 for(const rec of tests){let orig=C.splitProgression(rec.chords),tree=E.makeTree(orig,rec.key,rec.mode);let grp=tree.children.find(x=>x.type!=='Chord'&&x.end-x.start>=3)||tree.children.find(x=>x.type!=='Chord');if(!grp)continue;
  let pos=Math.min(grp.start+1,grp.end-1),res=compareCandidateMethods(orig,pos,rec.key,rec.mode,tree,model);if(!res.candidatePoolSize)continue;
  for(const method of ['baseline','proposed']){let top=res[method][0];rows.push({case:rec.chords,key:rec.key,mode:rec.mode,index:pos+1,method,candidate:top.symbol,spanF1:top.comparison.f1,exact:top.comparison.exact,slotScore:top.slotScore,outsideRetention:top.comparison.outsideRetention,source:'人工例・試験用・実証ではない'});}
 }
 return rows;
}
global.MoritaResearch={defs,group,validateTree,syncLeaves,editGroup,ungroup,signatures,evaluateTree,contextSlot,slotCompatibility,progressionDiff,chordPitchJaccard,compareCandidateMethods,batchDemo};
})(window);
