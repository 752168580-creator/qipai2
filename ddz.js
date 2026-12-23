'use strict';
const DDZ={
  counts(cards){const c=new Array(18).fill(0);for(const x of cards)c[Card.rank(x)]++;return c},
  run(ranks){for(let i=1;i<ranks.length;i++)if(ranks[i]!==ranks[i-1]+1)return false;return ranks.length>0&&ranks[ranks.length-1]<=14},
  analyze(cards){const n=cards.length;if(!n)return null;const c=DDZ.counts(cards),rs=[];for(let r=3;r<=17;r++)if(c[r])rs.push(r);
    const of=k=>rs.filter(r=>c[r]===k);const mk=(type,key,len)=>({type,key,len:len||n});
    if(n===2&&c[16]&&c[17])return mk('rocket',17);
    if(rs.length===1)return n===1?mk('single',rs[0]):n===2?mk('pair',rs[0]):n===3?mk('triple',rs[0]):n===4?mk('bomb',rs[0]):null;
    const t=of(3),q=of(4),p=of(2),s=of(1);
    if(n===4&&t.length===1)return mk('t1',t[0]);
    if(n===5&&t.length===1&&p.length===1)return mk('t2',t[0]);
    if(n>=5&&s.length===n&&DDZ.run(rs))return mk('straight',rs[0]);
    if(n>=6&&p.length*2===n&&DDZ.run(rs))return mk('pairs',rs[0]);
    /* airplane: find a run of triples of the needed length, highest first */
    for(const[type,unit]of[['plane',3],['plane1',4],['plane2',5]]){if(n%unit)continue;const k=n/unit;if(k<2)continue;
      for(let s0=15-k;s0>=3;s0--){let ok=true;for(let r=s0;r<s0+k;r++)if(c[r]<3){ok=false;break}if(!ok)continue;
        if(type==='plane2'){const rest=c.slice();for(let r=s0;r<s0+k;r++)rest[r]-=3;if(!rest.every(v=>v%2===0))continue}
        return mk(type,s0)}}
    if(q.length===1&&n===6)return mk('four1',q[0]);
    if(n===8&&q.length>=1){const top=q[q.length-1];if(rs.every(r=>r===top||c[r]%2===0))return mk('four2',top)}
    return null},
  beats(a,b){if(!a)return false;if(!b)return true;if(a.type==='rocket')return true;if(b.type==='rocket')return false;
    if(a.type==='bomb'&&b.type!=='bomb')return true;return a.type===b.type&&a.len===b.len&&a.key>b.key},
  /* every distinct-rank move in a hand */
  moves(hand){const by={};for(const x of hand)(by[Card.rank(x)]=by[Card.rank(x)]||[]).push(x);const rs=Object.keys(by).map(Number).sort((a,b)=>a-b),out=[];
    const take=(r,k)=>by[r].slice(0,k);const push=m=>out.push(m);
    for(const r of rs){const n=by[r].length;push(take(r,1));if(n>=2)push(take(r,2));if(n>=3){push(take(r,3));
        for(const o of rs)if(o!==r){push(take(r,3).concat(take(o,1)));if(by[o].length>=2)push(take(r,3).concat(take(o,2)))}}
      if(n===4){push(take(r,4));const others=rs.filter(o=>o!==r);
        const s=others.flatMap(o=>by[o].slice(0,by[o].length<4?by[o].length:0));if(s.length>=2)push(take(r,4).concat(s.slice(0,2)));
        const ps=others.filter(o=>by[o].length===2||by[o].length===3);if(ps.length>=2)push(take(r,4).concat(take(ps[0],2),take(ps[1],2)))}}
    if(by[16]&&by[17])push([by[16][0],by[17][0]]);
    for(const[k,min]of[[1,5],[2,3],[3,2]])for(let s=3;s<=14;s++){let m=[];for(let e=s;e<=14&&by[e]&&by[e].length>=k;e++){m=m.concat(take(e,k));const len=e-s+1;
        if(len<min)continue;push(m.slice());
        if(k===3){const inRun=r=>r>=s&&r<=e;
          const singles=rs.filter(r=>!inRun(r)&&by[r].length<4).sort((a,b)=>by[a].length-by[b].length||a-b).flatMap(r=>by[r]);
          if(singles.length>=len)push(m.concat(singles.slice(0,len)));
          const prs=rs.filter(r=>!inRun(r)&&by[r].length>=2&&by[r].length<4);if(prs.length>=len)push(m.concat(prs.slice(0,len).flatMap(r=>take(r,2))))}}}
    return out},
  /* estimated number of turns needed to empty a hand */
  turns(hand){const c=DDZ.counts(hand),memo=new Map();
    const loose=()=>{let t=0,s=0,p=0,tr=0;for(let r=3;r<=17;r++){if(c[r]===1)s++;else if(c[r]===2)p++;else if(c[r]===3)tr++;else if(c[r]===4)t+=1}
      if(c[16]&&c[17])s-=1;const use=Math.min(tr,s+p);let k=use,us=Math.min(k,s);s-=us;k-=us;p-=k;return t+tr+s+p+(c[16]&&c[17]?0:0)};
    const dfs=()=>{const key=c.join('');let v=memo.get(key);if(v!==undefined)return v;v=loose();
      for(const[k,min]of[[1,5],[2,3],[3,2]])for(let s=3;s<=14;s++){let e=s;while(e<=14&&c[e]>=k){const len=e-s+1;if(len>=min){for(let r=s;r<=e;r++)c[r]-=k;v=Math.min(v,1+dfs());for(let r=s;r<=e;r++)c[r]+=k}e++}}
      memo.set(key,v);return v};
    return dfs()},
  strength(hand){const c=DDZ.counts(hand);let s=c[17]*4+c[16]*3+c[15]*2+c[14];for(let r=3;r<=15;r++)if(c[r]===4)s+=5;return s},
  bid(hand,level,cur){const s=DDZ.strength(hand)+(level===2?Math.max(0,7-DDZ.turns(hand)):0)+(level===0?rnd(5)-2:0);const want=s>=13?3:s>=10?2:s>=8?1:0;return want>cur?want:0},
  /* g: {hands, turn, landlord, last:{cards,info,by}|null} -> cards to play, or [] to pass */
  choose(g,p,level){const hand=g.hands[p],last=g.last&&g.last.by!==p?g.last:null;
    let ms=DDZ.moves(hand).map(cards=>({cards,info:DDZ.analyze(cards)})).filter(m=>m.info&&DDZ.beats(m.info,last&&last.info));
    if(!ms.length)return [];
    const win=ms.find(m=>m.cards.length===hand.length);if(win)return win.cards;
    const bomb=m=>m.info.type==='bomb'||m.info.type==='rocket';
    const mate=(a,b)=>a!==g.landlord&&b!==g.landlord;
    if(level===0){if(last&&(mate(p,last.by)||Math.random()<.25))return [];
      ms=ms.filter(m=>!bomb(m)||!last);if(!ms.length)return [];
      ms.sort((a,b)=>a.info.key-b.info.key);return (last?ms[0]:ms[rnd(Math.min(4,ms.length))]).cards}
    const base=DDZ.turns(hand);
    const enemies=[0,1,2].filter(q=>q!==p&&!mate(p,q));const danger=Math.min(...enemies.map(q=>g.hands[q].length));
    const scored=ms.map(m=>{const rest=hand.filter(x=>!m.cards.includes(x)),t=DDZ.turns(rest);
      const high=m.cards.filter(x=>Card.rank(x)>=15).length;
      let v=t*10+m.info.key*0.35+high*(level===2?3:1.5)-(last?0:m.cards.length*0.6);
      if(bomb(m))v+=(t<=2||danger<=4)?3:25;
      if(level===2){ if(danger===1&&m.info.type==='single'&&!last)v+=30-m.info.key*2; if(danger===2&&m.info.type==='pair'&&!last)v+=20-m.info.key;
        const nxt=(p+1)%3;if(mate(p,nxt)&&nxt!==p&&g.hands[nxt].length===1&&m.info.type==='single'&&!last)v-=20-m.info.key}
      return{m,v,t}}).sort((a,b)=>a.v-b.v);
    const best=scored[0];
    if(last){
      if(mate(p,last.by)){ if(best.t<=1)return best.m.cards; if(level===2&&!bomb(best.m)&&best.t<base&&best.m.info.key<=11&&last.info.key<=9)return best.m.cards; return [] }
      if(danger>(level===2?5:3)){ if(bomb(best.m)&&best.t>2)return [];
        if(best.t>base+(level===2?0:1)&&last.info.key<13)return [] }
    }
    return best.m.cards},
  deal(){const d=shuffle([...Array(54).keys()]);return{hands:[d.slice(0,17),d.slice(17,34),d.slice(34,51)],bottom:d.slice(51)}},
  sort(h){return h.sort((a,b)=>Card.rank(b)-Card.rank(a)||Card.suit(a)-Card.suit(b))}
};
if(typeof module!=='undefined')module.exports=DDZ;
Games.ddz={start(){
  const names=['你','电脑乙','电脑丙'];let score=App.store('ddzScore')||[0,0,0];
  let g,sel=new Set(),phase='bid',turn,bidN=0,high={v:0,p:-1},passes=0,mult=1,shown=[null,null,null];
  App.top('斗地主',[['重开',()=>App.open('ddz')]]);
  const layer=App.el('');const bar=App.el('bar',null,'',{top:'304px'});
  const msg=App.el('msg',null,'',{top:'190px'});
  function deal(){const d=DDZ.deal();g={hands:d.hands,bottom:d.bottom,landlord:-1,last:null};d.hands.forEach(DDZ.sort);turn=rnd(3);bidN=0;high={v:0,p:-1};phase='bid';shown=[null,null,null];step()}
  function draw(){layer.innerHTML='';bar.innerHTML='';
    g.bottom.forEach((x,i)=>Card.draw(phase==='bid'?null:x,layer,405+i*52,8));
    [[1,806,70],[2,50,70]].forEach(([p,x,y])=>{App.el('who'+(turn===p?' turn':''),layer,`${names[p]}${g.landlord===p?' 👑地主':''}<br>剩 ${g.hands[p].length} 张<br>积分 ${score[p]}`,{left:x+'px',top:y+'px'})});
    App.el('who'+(turn===0?' turn':''),layer,`你${g.landlord===0?' 👑地主':''} · 积分 ${score[0]} · ×${mult}`,{left:'8px',top:'310px'});
    [[0,480,222],[1,720,160],[2,240,160]].forEach(([p,cx,y])=>{const s=shown[p];if(!s)return;if(typeof s==='string')App.el('who',layer,s,{left:(cx-60)+'px',top:(y+15)+'px'});else Card.row(s,layer,cx,y,Math.min(20,240/s.length))});
    const h=g.hands[0],step=Math.min(40,820/h.length),x0=480-(48+(h.length-1)*step)/2;
    h.forEach((id,i)=>{const d=Card.draw(id,layer,x0+i*step,358,sel.has(id)?'sel':'');d.onclick=()=>{sel.has(id)?sel.delete(id):sel.add(id);draw()}});
    if(turn===0&&phase==='bid'){App.btn('不叫',()=>bid(0),bar,'alt');for(let v=high.v+1;v<=3;v++)App.btn(v+' 分',()=>bid(v),bar)}
    if(turn===0&&phase==='play'){const must=!g.last||g.last.by===0;
      if(!must)App.btn('不出',()=>play(0,[]),bar,'alt');
      App.btn('提示',()=>{const c=DDZ.choose(g,0,2);if(!c.length){msg.textContent='建议不出';return}sel=new Set(c);draw()},bar,'alt');
      App.btn('出牌',()=>{const c=[...sel],info=DDZ.analyze(c);if(!info){msg.textContent='这不是合法牌型';return}if(!must&&!DDZ.beats(info,g.last.info)){msg.textContent='压不过上家';return}play(0,DDZ.sort(c))},bar)}}
  function step(){msg.textContent='';if(turn===0&&phase==='play')shown[0]=null;draw();
    if(turn!==0)App.later(()=>{phase==='bid'?bid(DDZ.bid(g.hands[turn],App.level,high.v)):play(turn,DDZ.sort(DDZ.choose(g,turn,App.level)))},700)}
  function bid(v){shown[turn]=v?v+' 分':'不叫';if(v>high.v)high={v,p:turn};bidN++;
    if(high.v===3||bidN===3){if(high.p<0){msg.textContent='无人叫地主,重新发牌';draw();App.later(deal,1200);return}
      g.landlord=turn=high.p;g.hands[turn]=DDZ.sort(g.hands[turn].concat(g.bottom));mult=high.v;phase='play';shown=[null,null,null];passes=0;return step()}
    turn=(turn+1)%3;step()}
  let plays=[0,0,0];
  function play(p,cards){
    if(cards.length){const info=DDZ.analyze(cards);g.hands[p]=g.hands[p].filter(x=>!cards.includes(x));g.last={cards,info,by:p};passes=0;plays[p]++;shown[p]=cards;if(info.type==='bomb'||info.type==='rocket')mult*=2}
    else{shown[p]='不出';passes++}
    if(p===0)sel.clear();
    if(!g.hands[p].length)return finish(p);
    turn=(p+1)%3;if(passes===2){g.last=null;passes=0;shown=[null,null,null]}else shown[turn]=null;step()}
  function finish(w){const L=g.landlord,lw=w===L;const spring=lw?plays.every((n,i)=>i===L||!n):plays[L]<=1;if(spring)mult*=2;
    for(let p=0;p<3;p++)score[p]+=(p===L?2:-1)*(lw?1:-1)*mult;App.store('ddzScore',score);phase='over';draw();
    const won=(w===L)===(L===0);
    App.later(()=>App.result(won?'你赢了':'你输了',`${lw?'地主':'农民'}胜${spring?' · 春天':''} · 倍数 ×${mult}<br>积分 你 ${score[0]} / 乙 ${score[1]} / 丙 ${score[2]}`,()=>App.open('ddz')),900)}
  mult=1;deal();
}};
