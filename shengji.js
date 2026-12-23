'use strict';
/* two decks, seats 0&2 vs 1&3. ctx = {level: rank 3..15, trump: 0-3 or 4 (no trump)} */
const SJ={
  isTrump(id,x){return Card.suit(id)===4||Card.rank(id)===x.level||Card.suit(id)===x.trump},
  suitOf(id,x){return SJ.isTrump(id,x)?4:Card.suit(id)},
  ord(id,x){const r=Card.rank(id),s=Card.suit(id);if(r===17)return 15;if(r===16)return 14;
    if(r===x.level)return (x.trump===4||s===x.trump)?13:12;
    let o=r-3;if(r>x.level)o--;return o},
  face:id=>id%54,
  points(cards){return cards.reduce((s,c)=>{const r=Card.rank(c);return s+(r===5?5:(r===10||r===13)?10:0)},0)},
  sort(h,x){return h.sort((a,b)=>{const sa=SJ.suitOf(a,x),sb=SJ.suitOf(b,x);if(sa!==sb)return (sb===4)-(sa===4)||sa-sb;return SJ.ord(b,x)-SJ.ord(a,x)||SJ.face(a)-SJ.face(b)})},
  pairs(cards,x){const m={};for(const c of cards)(m[c%54]=m[c%54]||[]).push(c);
    return Object.values(m).filter(v=>v.length===2).sort((a,b)=>SJ.ord(a[0],x)-SJ.ord(b[0],x))},
  /* all tractors of exactly n pairs */
  tractors(cards,n,x){const by={};for(const p of SJ.pairs(cards,x)){const k=SJ.suitOf(p[0],x)*100+SJ.ord(p[0],x);if(!by[k])by[k]=p}
    const out=[];for(const k in by){const run=[];for(let i=0;i<n&&by[+k+i];i++)run.push(...by[+k+i]);if(run.length===2*n)out.push(run)}return out},
  /* lead shape: single / pair / tractor; null if not allowed */
  shape(cards,x){const n=cards.length;if(!n)return null;const s=SJ.suitOf(cards[0],x);if(cards.some(c=>SJ.suitOf(c,x)!==s))return null;
    const top=Math.max(...cards.map(c=>SJ.ord(c,x)));
    if(n===1)return{type:'single',n,suit:s,top};
    if(n%2===0&&SJ.pairs(cards,x).length===n/2){if(n===2)return{type:'pair',n,suit:s,top};if(SJ.tractors(cards,n/2,x).length)return{type:'tractor',n,suit:s,top}}
    return null},
  legalFollow(hand,play,lead,x){if(play.length!==lead.n||!play.every(c=>hand.includes(c)))return false;
    const suit=hand.filter(c=>SJ.suitOf(c,x)===lead.suit),mine=play.filter(c=>SJ.suitOf(c,x)===lead.suit);
    if(mine.length!==Math.min(lead.n,suit.length))return false;
    if(lead.type!=='single'){if(SJ.pairs(mine,x).length<Math.min(lead.n/2,SJ.pairs(suit,x).length))return false;
      if(lead.type==='tractor'&&SJ.tractors(suit,lead.n/2,x).length&&!SJ.tractors(mine,lead.n/2,x).length)return false}
    return true},
  /* does play beat the current best (also a shape)? returns its shape or null */
  beats(play,best,lead,x){const s=SJ.shape(play,x);if(!s||s.type!==lead.type||s.n!==lead.n)return null;
    if(s.suit===best.suit)return s.top>best.top?s:null;return s.suit===4?s:null},
  winner(trick,x){const lead=SJ.shape(trick[0].cards,x);let best=lead,w=trick[0].p;for(let i=1;i<trick.length;i++){const s=SJ.beats(trick[i].cards,best,lead,x);if(s){best=s;w=trick[i].p}}return{p:w,shape:best}},
  /* build a legal follow, preferring cards with the lowest cost */
  build(hand,lead,cost,x){const by=(a,b)=>cost(a)-cost(b);const suit=hand.filter(c=>SJ.suitOf(c,x)===lead.suit).sort(by),rest=hand.filter(c=>SJ.suitOf(c,x)!==lead.suit).sort(by);
    if(suit.length<=lead.n)return suit.concat(rest.slice(0,lead.n-suit.length));
    let pick=[];
    if(lead.type!=='single'){const sum=a=>a.reduce((s,c)=>s+cost(c),0);
      const tr=lead.type==='tractor'?SJ.tractors(suit,lead.n/2,x).sort((a,b)=>sum(a)-sum(b)):[];
      if(tr.length)return tr[0];
      pick=SJ.pairs(suit,x).sort((a,b)=>sum(a)-sum(b)).slice(0,lead.n/2).flat()}
    const left=suit.filter(c=>!pick.includes(c));
    /* avoid breaking pairs when filling singles */
    const paired=new Set(SJ.pairs(left,x).flat());left.sort((a,b)=>(paired.has(a)-paired.has(b))||by(a,b));
    return pick.concat(left.slice(0,lead.n-pick.length))},
  leadOptions(hand,x){const out=[];for(let s=0;s<=4;s++){const cs=hand.filter(c=>SJ.suitOf(c,x)===s);if(!cs.length)continue;
      for(let n=6;n>=2;n--)out.push(...SJ.tractors(cs,n,x));out.push(...SJ.pairs(cs,x));for(const c of cs)out.push([c])}return out},
  /* st: {trick:[{p,cards}], x, dealer, played:[ids], hand} */
  choose(st,p,hand,level){const x=st.x,trick=st.trick;
    const keep=c=>SJ.ord(c,x)+(SJ.isTrump(c,x)?30:0), pts=c=>SJ.points([c]);
    if(!trick.length){const opts=SJ.leadOptions(hand,x);
      if(level===0)return Math.random()<.5?opts[rnd(opts.length)]:opts.sort((a,b)=>b.length-a.length)[0];
      const seen=new Array(54).fill(0);for(const c of st.played)seen[c%54]++;for(const c of hand)seen[c%54]++;
      /* "boss": nothing higher left outside this hand in that suit */
      const boss=cards=>{const s=SJ.suitOf(cards[0],x),o=Math.max(...cards.map(c=>SJ.ord(c,x))),need=cards.length>1?2:1;
        for(let f=0;f<54;f++)if(SJ.suitOf(f,x)===s&&SJ.ord(f,x)>o&&2-seen[f]>=need)return false;return true};
      const score=o=>{const tr=SJ.isTrump(o[0],x),o1=Math.max(...o.map(c=>SJ.ord(c,x)));
        const isBoss=level===2?boss(o):o1===11;let v;
        if(o.length>=4)v=200+o.length*10+o1;
        else if(o.length===2)v=(isBoss?150:o1>=8?70:20)+o1-(tr?30:0);
        else v=isBoss&&!tr?120+o1:40-o1-pts(o[0])*4-(tr?35:0);
        if(level===2&&tr&&p%2===st.dealer%2&&o.length===1&&o1<8&&hand.filter(c=>SJ.isTrump(c,x)).length>=10)v=60-o1-pts(o[0])*4;
        return v};
      return opts.sort((a,b)=>score(b)-score(a))[0]}
    const lead=SJ.shape(trick[0].cards,x),cur=SJ.winner(trick,x),mate=cur.p%2===p%2;
    if(level===0)return SJ.build(hand,lead,()=>Math.random(),x);
    const low=SJ.build(hand,lead,c=>keep(c)+pts(c)*3,x);
    const last=trick.length===3, onTable=SJ.points(trick.flatMap(t=>t.cards));
    /* candidate winning plays */
    const wins=[];
    const suitCount=hand.filter(c=>SJ.suitOf(c,x)===lead.suit).length;
    const pool=suitCount?(suitCount>=lead.n?hand.filter(c=>SJ.suitOf(c,x)===lead.suit):[]):hand.filter(c=>SJ.isTrump(c,x));
    const cands=lead.type==='single'?pool.map(c=>[c]):lead.type==='pair'?SJ.pairs(pool,x):SJ.tractors(pool,lead.n/2,x);
    for(const c of cands)if(SJ.legalFollow(hand,c,lead,x)&&SJ.beats(c,cur.shape,lead,x))wins.push(c);
    wins.sort((a,b)=>keep(a[0])-keep(b[0]));
    const strongMate=mate&&(last||(level===2&&(cur.shape.suit===4&&lead.suit!==4||cur.shape.top>=11)));
    if(strongMate)return SJ.build(hand,lead,c=>keep(c)-pts(c)*8,x);
    if(!mate&&wins.length){const worth=onTable+SJ.points(wins[0]);
      const ruff=!suitCount&&lead.suit!==4;
      if(!ruff||worth>0||level===1||hand.length<=4){
        if(last)return wins.slice().sort((a,b)=>(keep(a[0])-SJ.points(a))-(keep(b[0])-SJ.points(b)))[0];
        if(level===2)return worth>=10?wins[wins.length-1]:wins[0];
        return wins[0]}}
    return low},
  bury(hand,x){const len=s=>hand.filter(c=>SJ.suitOf(c,x)===s).length;const paired=new Set(SJ.pairs(hand,x).flat());
    const cost=c=>(SJ.isTrump(c,x)?200:0)+(paired.has(c)?40:0)+(Card.rank(c)===14?60:0)+SJ.points([c])*4+len(SJ.suitOf(c,x))*3+SJ.ord(c,x);
    return hand.slice().sort((a,b)=>cost(a)-cost(b)).slice(0,8)},
  /* declaration options: {suit, strength} */
  calls(hand,level){const out=[];for(let s=0;s<4;s++){const n=hand.filter(c=>Card.rank(c)===level&&Card.suit(c)===s).length;if(n)out.push({suit:s,strength:n})}
    for(const[r,st]of[[16,3],[17,4]])if(hand.filter(c=>Card.rank(c)===r).length===2)out.push({suit:4,strength:st});return out},
  aiCall(hand,level,diff){let best=null,bv=0;for(const c of SJ.calls(hand,level)){const n=hand.filter(k=>Card.suit(k)===c.suit||Card.suit(k)===4||Card.rank(k)===level).length;
      const v=c.suit===4?(hand.filter(k=>Card.suit(k)===4||Card.rank(k)===level).length>=7?100:0):n+c.strength*3;
      const need=diff===0?14:diff===1?13:14;if(v>=need&&v>bv){bv=v;best=c}}return best},
  /* levels gained and who deals next */
  settle(points,dealer){const d=dealer%2;
    if(points<80){const up=points===0?3:points<40?2:1;return{team:d,up,next:(dealer+2)%4}}
    const up=Math.min(3,Math.floor((points-80)/40));return{team:1-d,up,next:(dealer+1)%4}},
  bottomBonus(bottom,shape){const mult=shape.type==='single'?2:shape.type==='pair'?4:Math.pow(2,shape.n/2+1);return SJ.points(bottom)*mult}
};
if(typeof module!=='undefined')module.exports=SJ;
Games.shengji={start(){
  const names=['你','下家','对家','上家'];
  const save=App.store('sj')||{lv:[15,15],dealer:-1};  /* 15 means playing 2 */
  const order=[15,3,4,5,6,7,8,9,10,11,12,13,14];
  const lvName=r=>Card.name(r);
  const deck=shuffle([...Array(108).keys()]);
  const hands=[0,1,2,3].map(i=>deck.slice(i*25,i*25+25));let bottom=deck.slice(100);
  let dealer=save.dealer;
  const x={level:save.lv[dealer<0?0:dealer%2],trump:4};
  let phase='call',sel=new Set(),trick=[],turn=-1,points=0,played=[],lastTrick=null,wait=false;
  App.top('升级',[['重开本局',()=>App.open('shengji')],['从2开始',()=>{App.store('sj',{lv:[15,15],dealer:-1});App.open('shengji')}]]);
  const layer=App.el('');const bar=App.el('bar',null,'',{top:'292px'});const msg=App.el('msg',null,'',{top:'178px'});
  const resort=()=>hands.forEach(h=>SJ.sort(h,x));
  function draw(){layer.innerHTML='';bar.innerHTML='';
    App.el('who',layer,`我方打 ${lvName(save.lv[0])} · 对方打 ${lvName(save.lv[1])}<br>主:${phase==='call'?'待定':x.trump===4?'无主':'<b style="font-size:18px">'+Card.SUITS[x.trump]+'</b>'} ${lvName(x.level)}<br>闲家得分 <b style="font-size:18px;color:#ffd36b">${points}</b> / 80`,{left:'734px',top:'8px',minWidth:'216px'});
    [[1,838,110],[2,430,6],[3,14,110]].forEach(([p,l,t])=>App.el('who'+(turn===p?' turn':''),layer,`${names[p]}${dealer===p?' 庄':''}<br>${hands[p].length} 张`,{left:l+'px',top:t+'px'}));
    App.el('who'+(turn===0?' turn':''),layer,`你${dealer===0?' 庄':''}`,{left:'8px',top:'296px',minWidth:'60px'});
    const pos=[[480,212],[690,130],[480,62],[270,130]];
    for(const t of trick)Card.row(t.cards,layer,pos[t.p][0],pos[t.p][1],Math.min(22,200/t.cards.length),c=>SJ.isTrump(c,x)?'trump':'');
    const h=hands[0],step=Math.min(34,890/h.length),x0=480-(48+(h.length-1)*step)/2;
    h.forEach((id,i)=>{const d=Card.draw(id,layer,x0+i*step,358,(sel.has(id)?'sel ':'')+(phase!=='call'&&SJ.isTrump(id,x)?'trump':'')||null);
      d.onclick=()=>{if(phase==='call')return;sel.has(id)?sel.delete(id):sel.add(id);draw()}});
    if(phase==='call'){const opts=SJ.calls(h,x.level);
      for(const o of opts)App.btn('亮 '+(o.suit===4?'无主':Card.SUITS[o.suit]+(o.strength===2?' 对':'')),()=>declare({...o,p:0}),bar);
      App.btn(opts.length?'不亮':'继续',()=>declare(null),bar,'alt')}
    if(phase==='bury'){const b=App.btn(`扣底牌 (${sel.size}/8)`,()=>{bottom=[...sel];hands[0]=hands[0].filter(c=>!sel.has(c));sel.clear();begin()},bar);b.disabled=sel.size!==8;
      App.btn('推荐',()=>{sel=new Set(SJ.bury(hands[0],x));draw()},bar,'alt')}
    if(phase==='play'){
      if(lastTrick)App.btn('上一轮',()=>{const o=App.el('over',null,'<h2>上一轮</h2><div>'+lastTrick.map(t=>names[t.p]+': '+t.cards.map(c=>(Card.suit(c)<4?Card.SUITS[Card.suit(c)]:'')+Card.name(Card.rank(c))).join(' ')).join('<br>')+'</div>');App.btn('关闭',()=>o.remove(),o)},bar,'alt');
      if(turn===0&&!wait){App.btn('提示',()=>{sel=new Set(SJ.choose({trick,x,dealer,played},0,hands[0],2));draw()},bar,'alt');
        App.btn('出牌',()=>{const c=[...sel];if(!trick.length){if(!SJ.shape(c,x)){msg.textContent='只能出单张、对子或拖拉机';return}}else if(!SJ.legalFollow(hands[0],c,SJ.shape(trick[0].cards,x),x)){msg.textContent='须跟同花色,有对子/拖拉机要跟';return}play(0,c)},bar)}}}
  function declare(mine){const all=mine?[mine]:[];for(let p=1;p<4;p++){const c=SJ.aiCall(hands[p],x.level,App.level);if(c)all.push({...c,p})}
    all.sort((a,b)=>b.strength-a.strength||(b.p===0)-(a.p===0));
    let d=all[0],how;
    if(d){x.trump=d.suit;how=names[d.p]+' 亮主';if(dealer<0)dealer=d.p}
    else{const c=bottom.find(c=>Card.rank(c)===x.level);x.trump=c===undefined?4:Card.suit(c);how='无人亮主,按底牌定主';if(dealer<0)dealer=rnd(4)}
    hands[dealer]=hands[dealer].concat(bottom);resort();
    msg.textContent=`${how} · ${names[dealer]}坐庄`;
    if(dealer===0){phase='bury';msg.textContent+=' · 请选 8 张扣底';draw()}
    else{phase='wait';draw();App.later(()=>{bottom=SJ.bury(hands[dealer],x);hands[dealer]=hands[dealer].filter(c=>!bottom.includes(c));begin()},1600)}}
  function begin(){phase='play';turn=dealer;msg.textContent='';step()}
  function step(){draw();if(turn!==0)App.later(()=>play(turn,SJ.choose({trick,x,dealer,played},turn,hands[turn],App.level)),650)}
  function play(p,cards){hands[p]=hands[p].filter(c=>!cards.includes(c));SJ.sort(cards,x);trick.push({p,cards});played.push(...cards);if(p===0){sel.clear();msg.textContent=''}
    if(trick.length<4){turn=(p+1)%4;return step()}
    const w=SJ.winner(trick,x),got=SJ.points(trick.flatMap(t=>t.cards));if(w.p%2!==dealer%2)points+=got;
    turn=w.p;wait=true;msg.textContent=`${names[w.p]}赢得本轮${got?' · '+got+' 分':''}`;draw();
    App.later(()=>{lastTrick=trick;trick=[];wait=false;msg.textContent='';if(!hands[0].length)return finish(w);step()},1500)}
  function finish(w){let extra='';if(w.p%2!==dealer%2){const b=SJ.bottomBonus(bottom,SJ.shape(lastTrick[0].cards,x));points+=b;extra=`<br>抠底 +${b} 分`}
    const r=SJ.settle(points,dealer);const i=order.indexOf(save.lv[r.team]);const champ=i===order.length-1&&r.team===dealer%2&&points<80;
    let title=r.team===0?'我方胜':'对方胜';let body=`闲家得分 ${points}${extra}<br>`;
    if(champ){title=r.team===0?'我方打过 A,通关!':'对方打过 A';App.store('sj',{lv:[15,15],dealer:-1});body+='下一局从 2 重新开始'}
    else{save.lv[r.team]=order[Math.min(order.length-1,i+r.up)];save.dealer=r.next;App.store('sj',save);
      body+=`${r.up?(r.team===0?'我方':'对方')+'升 '+r.up+' 级':'换庄,不升级'}<br>下一局 ${names[r.next]}坐庄,打 ${lvName(save.lv[r.next%2])}`}
    draw();App.result(title,body,()=>App.open('shengji'))}
  resort();msg.textContent=`本局打 ${lvName(x.level)}${dealer<0?',先亮主者坐庄':', '+names[dealer]+'坐庄'}`;draw();
}};
