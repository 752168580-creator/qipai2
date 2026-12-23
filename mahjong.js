'use strict';
/* tiles 0-8 万, 9-17 条, 18-26 筒, 27-33 东南西北中发白 */
const MJ={
  counts(t){const c=new Array(34).fill(0);for(const x of t)c[x]++;return c},
  ORPH:[0,8,9,17,18,26,27,28,29,30,31,32,33],
  isSets(c,i){while(i<34&&!c[i])i++;if(i===34)return true;
    if(c[i]>=3){c[i]-=3;const ok=MJ.isSets(c,i);c[i]+=3;if(ok)return true}
    if(i<27&&i%9<7&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;const ok=MJ.isSets(c,i);c[i]++;c[i+1]++;c[i+2]++;if(ok)return true}
    return false},
  isStd(c){for(let p=0;p<34;p++)if(c[p]>=2){c[p]-=2;const ok=MJ.isSets(c,0);c[p]+=2;if(ok)return true}return false},
  isWin(hand,melds){const c=MJ.counts(hand);if(MJ.isStd(c))return true;if(melds.length)return false;
    if(c.every(v=>v%2===0))return true;
    return MJ.ORPH.every(i=>c[i])&&MJ.ORPH.reduce((s,i)=>s+c[i],0)===14},
  /* shanten: -1 = complete */
  shanten(hand,nMelds){const c=MJ.counts(hand);let best=8;
    const dfs=(i,sets,part,pair)=>{while(i<34&&!c[i])i++;
      if(i===34){const p=Math.min(part,4-sets);const s=8-2*sets-p-pair;if(s<best)best=s;return}
      if(sets<4){if(c[i]>=3){c[i]-=3;dfs(i,sets+1,part,pair);c[i]+=3}
        if(i<27&&i%9<7&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;dfs(i,sets+1,part,pair);c[i]++;c[i+1]++;c[i+2]++}}
      if(c[i]>=2){if(!pair){c[i]-=2;dfs(i,sets,part,1);c[i]+=2}if(sets+part<4){c[i]-=2;dfs(i,sets,part+1,pair);c[i]+=2}}
      if(sets+part<4&&i<27){for(const d of[1,2])if(i%9+d<9&&c[i+d]){c[i]--;c[i+d]--;dfs(i,sets,part+1,pair);c[i]++;c[i+d]++}}
      const n=c[i];c[i]=0;dfs(i+1,sets,part,pair);c[i]=n};
    dfs(0,nMelds,0,0);
    if(!nMelds){let pairs=0,kinds=0,o=0,op=0;for(let i=0;i<34;i++){if(c[i])kinds++;if(c[i]>=2)pairs++}
      best=Math.min(best,6-pairs+Math.max(0,7-kinds));
      for(const i of MJ.ORPH){if(c[i])o++;if(c[i]>=2)op=1}best=Math.min(best,13-o-op)}
    return best},
  score(hand,melds,selfDraw){const all=hand.concat(melds.flatMap(m=>m.tiles.slice(0,3))),c=MJ.counts(hand),fan=[];
    const suits=new Set(all.filter(t=>t<27).map(t=>t/9|0)),honor=all.some(t=>t>=27);
    const tri=t=>c[t]>=3||melds.some(m=>m.type!=='chow'&&m.tiles[0]===t);
    const orph=!melds.length&&MJ.ORPH.every(i=>c[i]);
    const seven=!melds.length&&hand.length===14&&c.every(v=>v%2===0);
    let pengpeng=false;if(!melds.some(m=>m.type==='chow')){for(let p=0;p<34&&!pengpeng;p++)if(c[p]>=2){const d=c.slice();d[p]-=2;if(d.every(v=>v%3===0))pengpeng=true}}
    if(orph)fan.push(['十三幺',13]);
    else{
      if(!suits.size)fan.push(['字一色',10]);else if(suits.size===1)fan.push(honor?['混一色',3]:['清一色',6]);
      const drag=[31,32,33].filter(tri).length,dp=[31,32,33].filter(t=>c[t]===2).length;
      if(drag===3)fan.push(['大三元',8]);else if(drag===2&&dp===1)fan.push(['小三元',5]);
      const wind=[27,28,29,30].filter(tri).length;if(wind===4)fan.push(['大四喜',13]);else if(wind===3&&[27,28,29,30].some(t=>c[t]===2))fan.push(['小四喜',8]);
      if(seven)fan.push(['七对',4]);else if(pengpeng)fan.push(['碰碰胡',3]);
    }
    if(!fan.length)fan.push(['鸡胡',0]);if(selfDraw)fan.push(['自摸',1]);
    const total=fan.reduce((s,f)=>s+f[1],0);return{fan,total,points:1+Math.min(total,13)}},
  /* pick a discard */
  discard(hand,melds,visible,level){const c=MJ.counts(hand),kinds=[...new Set(hand)];
    const lonely=t=>{let v=c[t]*10;if(t<27){const r=t%9;for(const[d,w]of[[-2,2],[-1,4],[1,4],[2,2]])if(r+d>=0&&r+d<9)v+=c[t+d]*w;v+=Math.min(r,8-r)*0.5}else if(c[t]===1)v-=2;return v};
    if(level===0){const s=kinds.slice().sort((a,b)=>lonely(a)-lonely(b));return Math.random()<.35?kinds[rnd(kinds.length)]:s[0]}
    const res=kinds.map(t=>{const h=hand.slice();h.splice(h.indexOf(t),1);return{t,h,s:MJ.shanten(h,melds.length)}});
    const min=Math.min(...res.map(r=>r.s));let best=res.filter(r=>r.s===min);
    if(level===1){best.sort((a,b)=>lonely(a.t)-lonely(b.t));return best[0].t}
    for(const r of best){let u=0;for(let k=0;k<34;k++){const left=4-c[k]-visible[k];if(left<=0)continue;
        if(MJ.shanten(r.h.concat(k),melds.length)<r.s)u+=left}
      r.v=u*10-lonely(r.t)+(min>=2?visible[r.t]*3:visible[r.t]*8)}
    best.sort((a,b)=>b.v-a.v);return best[0].t},
  /* should an AI claim this meld? */
  wants(hand,melds,type,use,level){if(level===0)return Math.random()<(type==='chow'?.35:.7);
    const before=MJ.shanten(hand,melds.length),h=hand.slice();for(const t of use)h.splice(h.indexOf(t),1);
    if(type==='kong')return MJ.shanten(h,melds.length+1)<=before;
    let after=8;for(const t of new Set(h)){const k=h.slice();k.splice(k.indexOf(t),1);after=Math.min(after,MJ.shanten(k,melds.length+1))}
    if(after<before)return true;return level===1&&type==='pung'&&after===before&&before<=1},
  chows(hand,t){if(t>=27)return [];const out=[],r=t%9,has=x=>hand.includes(x);
    for(const[a,b]of[[-2,-1],[-1,1],[1,2]])if(r+a>=0&&r+b<9&&has(t+a)&&has(t+b))out.push([t+a,t+b]);return out},
  face(t){if(t>=27)return `<span style="color:${t===31?'#c0261d':t===32?'#17733f':t===33?'#2456a6':'#111'}">${'东南西北中發白'[t-27]}</span>`;
    const s=t/9|0;return `<span style="color:${['#111','#17733f','#2456a6'][s]}">${t%9+1}</span><small style="color:${['#c0261d','#17733f','#2456a6'][s]}">${'万条筒'[s]}</small>`}
};
if(typeof module!=='undefined')module.exports=MJ;
Games.mahjong={start(){
  const names=['你','下家','对家','上家'],score=App.store('mjScore')||[0,0,0,0];
  let dealer=App.store('mjDealer')||0;
  const wall=shuffle([...Array(136).keys()].map(i=>i/4|0));
  const hands=[[],[],[],[]],melds=[[],[],[],[]],rivers=[[],[],[],[]];
  for(let i=0;i<13;i++)for(let p=0;p<4;p++)hands[p].push(wall.pop());
  const sort=h=>h.sort((a,b)=>a-b);hands.forEach(sort);
  let turn=dealer,sel=-1,drawn=null,mode='wait',offers=null,lastD=null,over=false;
  App.top('广东麻将',[['重开',()=>App.open('mahjong')]]);
  const layer=App.el('');const bar=App.el('bar',null,'',{top:'322px'});const msg=App.el('msg',null,'',{top:'188px'});
  const tile=(t,x,y,cls)=>App.el('mj '+(cls||''),layer,t===null?'':MJ.face(t),{left:x+'px',top:y+'px'});
  function visibleFor(p){const v=new Array(34).fill(0);for(let q=0;q<4;q++){for(const t of rivers[q])v[t]++;for(const m of melds[q])if(!(m.hidden&&q!==p))for(const t of m.tiles)v[t]++}return v}
  function draw(){layer.innerHTML='';bar.innerHTML='';
    const info=(p,x,y)=>App.el('who'+(turn===p?' turn':''),layer,`${names[p]}${dealer===p?' 庄':''} · ${score[p]}分`,{left:x+'px',top:y+'px'});
    info(1,838,52);info(2,240,8);info(3,8,52);info(0,8,330);
    App.el('who',layer,'剩 '+wall.length+' 张',{left:'836px',top:'6px'});
    for(let i=0;i<hands[2].length;i++)tile(over?hands[2][i]:null,360+i*(over?28:18),6,'sm'+(over?'':' back'));
    const meldRow=(p,x,y,vert)=>{let off=0;for(const m of melds[p]){m.tiles.forEach((t,i)=>{tile(m.hidden&&p!==0&&!over&&i<3?null:t,vert?x+(i>2?28:0):x+off+i*27,vert?y+off+(i>2?37:i*37):y,'sm'+(m.hidden&&p!==0&&!over&&i<3?' back':''))});off+=vert?(m.tiles.length>3?150:118):m.tiles.length*27+6}};
    meldRow(2,620,6,false);
    for(const[p,x,mx]of[[1,912,850],[3,20,82]]){if(over)hands[p].forEach((t,i)=>tile(t,x,86+i*25,'sm'));else App.el('who',layer,'手牌<br>'+hands[p].length,{left:(p===1?858:20)+'px',top:'90px',minWidth:'70px'});
      meldRow(p,p===1?800:over?60:110,86,true)}
    const river=(p,x,y,cols)=>rivers[p].forEach((t,i)=>tile(t,x+(i%cols)*28,y+Math.floor(i/cols)*37,'sm'+(lastD&&lastD.p===p&&i===rivers[p].length-1?' hot':'')));
    river(2,340,62,10);river(3,170,100,5);river(1,650,100,5);river(0,340,212,10);
    let off=0;for(const m of melds[0]){m.tiles.forEach((t,i)=>tile(t,150+off+i*28,322-6,'sm'));off+=m.tiles.length*28+8}
    const h=hands[0],hasD=drawn!==null&&turn===0&&h.includes(drawn);
    const list=h.slice();if(hasD)list.splice(list.lastIndexOf(drawn),1);
    const all=hasD?list.concat(drawn):list,w=all.length*42+(hasD?12:0),x0=480-w/2;
    all.forEach((t,i)=>{const d=tile(t,x0+i*42+(hasD&&i===all.length-1?12:0),378,sel===i?'sel':'');d.onclick=()=>{if(mode!=='discard')return;if(sel===i){sel=-1;discard(0,t)}else{sel=i;draw()}}});
    if(offers){bar.style.top='270px';for(const o of offers)App.btn(o.label,o.fn,bar,o.alt?'alt':'')}else bar.style.top='322px';
  }
  function end(winner,from,tileT){over=true;offers=null;let title,text;
    if(winner<0){title='流局';text='牌墙摸完,无人胡牌'}
    else{const self=from===null;const h=hands[winner].slice();if(!self){h.push(tileT);hands[winner]=sort(h.slice())}
      const s=MJ.score(h,melds[winner],self);
      if(self){for(let p=0;p<4;p++)if(p!==winner){score[p]-=s.points;score[winner]+=s.points}}else{score[from]-=s.points*2;score[winner]+=s.points*2}
      title=winner===0?(self?'自摸!':'胡了!'):names[winner]+(self?' 自摸':' 胡牌');
      text=`${s.fan.map(f=>f[0]+(f[1]?' '+f[1]+'番':'')).join(' · ')}<br>${self?'三家各付 '+s.points:(names[from]+' 付 '+s.points*2)} 分`;
      if(winner!==dealer)dealer=(dealer+1)%4}
    App.store('mjScore',score);App.store('mjDealer',dealer);draw();
    text+=`<br>积分 ${names.map((n,i)=>n+' '+score[i]).join(' / ')}`;
    App.later(()=>{App.result(title,text,()=>App.open('mahjong'));const o=App.stage.lastChild;const b=App.btn('看牌面',()=>{o.style.display='none';offers=[{label:'下一局',fn:()=>App.open('mahjong')}];draw()},o.lastChild,'alt')},700)}
  function drawTile(p){turn=p;if(!wall.length)return end(-1);const t=wall.pop();hands[p].push(t);drawn=t;sort(hands[p]);act(p)}
  /* after drawing (or claiming) player p acts */
  function act(p,claimed){
    const h=hands[p],c=MJ.counts(h);
    const win=!claimed&&MJ.isWin(h,melds[p]);
    const hidden=claimed?[]:[...new Set(h)].filter(t=>c[t]===4);
    const added=claimed?[]:melds[p].filter(m=>m.type==='pung'&&h.includes(m.tiles[0]));
    if(p===0){mode='discard';offers=[];
      if(win)offers.push({label:'胡',fn:()=>end(0,null)});
      for(const t of hidden)if(wall.length)offers.push({label:'暗杠',fn:()=>kongHidden(0,t)});
      for(const m of added)if(wall.length)offers.push({label:'加杠',fn:()=>kongAdd(0,m)});
      if(!offers.length)offers=null;msg.textContent='轮到你:点牌选中,再点打出';draw()}
    else{mode='wait';msg.textContent='';draw();App.later(()=>{
      if(win)return end(p,null);
      if(wall.length&&hidden.length&&MJ.wants(h,melds[p],'kong',[hidden[0],hidden[0],hidden[0],hidden[0]],App.level))return kongHidden(p,hidden[0]);
      if(wall.length&&added.length&&App.level>0)return kongAdd(p,added[0]);
      discard(p,MJ.discard(h,melds[p],visibleFor(p),App.level))},600)}}
  const remove=(p,t,n)=>{for(let i=0;i<n;i++)hands[p].splice(hands[p].indexOf(t),1)};
  function kongHidden(p,t){remove(p,t,4);melds[p].push({type:'kong',tiles:[t,t,t,t],hidden:true});offers=null;drawTile(p)}
  function kongAdd(p,m){const t=m.tiles[0];remove(p,t,1);offers=null;
    for(let k=1;k<4;k++){const q=(p+k)%4;if(MJ.isWin(hands[q].concat(t),melds[q])){
      if(q===0){offers=[{label:'抢杠胡',fn:()=>end(0,p,t)},{label:'过',alt:1,fn:()=>{offers=null;m.type='kong';m.tiles.push(t);drawTile(p)}}];mode='wait';draw();return}
      return end(q,p,t)}}
    m.type='kong';m.tiles.push(t);drawTile(p)}
  function discard(p,t){remove(p,t,1);rivers[p].push(t);lastD={p,t};sel=-1;drawn=null;offers=null;mode='wait';msg.textContent='';draw();App.later(()=>claims(p,t),450)}
  function claims(from,t,skipWin){
    if(!skipWin)for(let k=1;k<4;k++){const q=(from+k)%4;if(MJ.isWin(hands[q].concat(t),melds[q])){
      if(q===0){offers=[{label:'胡',fn:()=>end(0,from,t)},{label:'过',alt:1,fn:()=>{offers=null;draw();claims(from,t,true)}}];draw();return}
      return end(q,from,t)}}
    const take=(q,type,use)=>{rivers[from].pop();for(const x of use)hands[q].splice(hands[q].indexOf(x),1);
      melds[q].push({type,tiles:sort(use.concat(t))});turn=q;offers=null;lastD=null;drawn=null;
      msg.textContent='';if(type==='kong')return drawTile(q);act(q,true)};
    const next=(from+1)%4;
    for(let k=1;k<4;k++){const q=(from+k)%4,n=hands[q].filter(x=>x===t).length;if(n<2)continue;
      if(q===0){const o=[{label:'碰',fn:()=>take(0,'pung',[t,t])}];
        if(n===3&&wall.length)o.push({label:'杠',fn:()=>take(0,'kong',[t,t,t])});
        if(next===0)MJ.chows(hands[0],t).forEach(u=>o.push({label:'吃 '+[...u,t].sort((a,b)=>a-b).map(x=>x%9+1).join(''),fn:()=>take(0,'chow',u)}));
        o.push({label:'过',alt:1,fn:()=>{offers=null;drawTile(next)}});offers=o;draw();return}
      if(n===3&&wall.length&&MJ.wants(hands[q],melds[q],'kong',[t,t,t],App.level))return take(q,'kong',[t,t,t]);
      if(MJ.wants(hands[q],melds[q],'pung',[t,t],App.level))return take(q,'pung',[t,t])}
    const ch=MJ.chows(hands[next],t);
    if(ch.length){
      if(next===0){offers=ch.map(u=>({label:'吃 '+[...u,t].sort((a,b)=>a-b).map(x=>x%9+1).join(''),fn:()=>take(0,'chow',u)}));
        offers.push({label:'过',alt:1,fn:()=>{offers=null;drawTile(0)}});draw();return}
      const u=ch.find(u=>MJ.wants(hands[next],melds[next],'chow',u,App.level));if(u)return take(next,'chow',u)}
    drawTile(next)}
  draw();App.later(()=>drawTile(dealer),400);
}};
