'use strict';
const GMK={
  N:15,
  win(b,i,p){const r=i/15|0,c=i%15;for(const[dr,dc]of[[0,1],[1,0],[1,1],[1,-1]]){let n=1;for(const s of[1,-1]){let y=r+dr*s,x=c+dc*s;while(x>=0&&x<15&&y>=0&&y<15&&b[y*15+x]===p){n++;y+=dr*s;x+=dc*s}}if(n>=5)return true}return false},
  /* value of playing p at empty i: scan the 5-windows through i */
  point(b,i,p){const r=i/15|0,c=i%15,W=[1,12,130,1500,100000];let total=0,threats=0;
    for(const[dr,dc]of[[0,1],[1,0],[1,1],[1,-1]]){let best=0,sum=0;
      for(let s=-4;s<=0;s++){let n=0,ok=true;for(let k=s;k<s+5;k++){const y=r+dr*k,x=c+dc*k;if(x<0||x>14||y<0||y>14){ok=false;break}const q=b[y*15+x];if(q===p)n++;else if(q){ok=false;break}}
        if(ok){sum+=W[n];if(n>best)best=n}}
      total+=sum;if(best>=2&&sum>=W[best]*2)threats+=best>=3?2:1;else if(best===3)threats++}
    if(threats>=4)total+=4000;else if(threats>=3)total+=2000;return total},
  cands(b,p,n){const out=[];for(let i=0;i<225;i++){if(b[i])continue;const r=i/15|0,c=i%15;let near=false;
      for(let y=Math.max(0,r-2);y<=Math.min(14,r+2)&&!near;y++)for(let x=Math.max(0,c-2);x<=Math.min(14,c+2);x++)if(b[y*15+x]){near=true;break}
      if(near){const a=GMK.point(b,i,p),d=GMK.point(b,i,-p);out.push({i,a,d,v:a*1.1+d})}}
    out.sort((x,y)=>y.v-x.v);return out.slice(0,n)},
  best(b,p,level){
    if(!b.some(x=>x))return 112;
    const list=GMK.cands(b,p,level===2?12:8);
    const w=list.find(x=>GMK.make5(b,x.i,p));if(w)return w.i;
    const bl=list.find(x=>GMK.make5(b,x.i,-p));if(bl&&(level>0||Math.random()<.85))return bl.i;
    if(level===0){const k=list.slice(0,6);return (Math.random()<.45?k[rnd(k.length)]:k[0]).i}
    if(level===1)return list[0].i;
    const deadline=Date.now()+2500;
    const nega=(q,d,al,be)=>{const l=GMK.cands(b,q,d>=3?8:6);
      for(const x of l)if(GMK.make5(b,x.i,q))return 1e7+d;
      if(!l.length)return 0;
      if(d===0){const mine=Math.max(...l.map(x=>x.a)),theirs=Math.max(...l.map(x=>x.d));return mine-theirs*0.6}
      const forced=l.filter(x=>GMK.make5(b,x.i,-q));
      for(const x of forced.length?forced.slice(0,1):l){b[x.i]=q;const v=-nega(-q,d-1,-be,-al);b[x.i]=0;if(v>al){al=v;if(al>=be)break}}
      return al};
    let best=list[0].i,bv=-1e18;
    for(const x of list){b[x.i]=p;const v=-nega(-p,4,-1e9,1e9)+x.v*0.3;b[x.i]=0;if(v>bv){bv=v;best=x.i}if(Date.now()>deadline)break}
    return best},
  make5(b,i,p){b[i]=p;const w=GMK.win(b,i,p);b[i]=0;return w}
};
if(typeof module!=='undefined')module.exports=GMK;
Games.gomoku={start(){
  const G=28,X0=284,Y0=24;let b=new Array(225).fill(0),moves=[],side=1,over=false,pend=-1;
  App.top('五子棋',[['悔棋',()=>{if(over||side!==1||moves.length<2)return;b[moves.pop()]=0;b[moves.pop()]=0;pend=-1;draw()}],['重开',()=>App.open('gomoku')]]);
  const cv=document.createElement('canvas');cv.width=1920;cv.height=880;cv.style.width='960px';cv.style.height='440px';App.stage.insertBefore(cv,App.stage.firstChild);
  const g=cv.getContext('2d');g.scale(2,2);
  const msg=App.el('msg',null,'你执黑先行<br><small>点一下预选,再点一下落子</small>',{left:'720px',width:'230px',top:'190px'});
  function draw(){g.clearRect(0,0,960,440);g.fillStyle='#e2b86b';g.fillRect(X0-18,Y0-18,14*G+36,14*G+36);g.strokeStyle='#5a3a17';g.lineWidth=1;
    for(let k=0;k<15;k++){g.beginPath();g.moveTo(X0,Y0+k*G);g.lineTo(X0+14*G,Y0+k*G);g.moveTo(X0+k*G,Y0);g.lineTo(X0+k*G,Y0+14*G);g.stroke()}
    for(const[r,c]of[[3,3],[3,11],[11,3],[11,11],[7,7]]){g.fillStyle='#5a3a17';g.beginPath();g.arc(X0+c*G,Y0+r*G,3,0,7);g.fill()}
    for(let i=0;i<225;i++)if(b[i]){g.beginPath();g.arc(X0+i%15*G,Y0+(i/15|0)*G,12.5,0,7);g.fillStyle=b[i]>0?'#111':'#fafafa';g.fill()}
    const l=moves[moves.length-1];if(l!==undefined){g.fillStyle='#e5392f';g.beginPath();g.arc(X0+l%15*G,Y0+(l/15|0)*G,4,0,7);g.fill()}
    if(pend>=0){g.strokeStyle='#d32f2f';g.lineWidth=2;g.strokeRect(X0+pend%15*G-13,Y0+(pend/15|0)*G-13,26,26)}}
  function put(i){b[i]=side;moves.push(i);pend=-1;draw();
    if(GMK.win(b,i,side)){over=true;const s=side;App.later(()=>App.result(s===1?'你赢了':'你输了','五子连珠',()=>App.open('gomoku')),700);return}
    if(moves.length===225){over=true;App.result('和棋','棋盘已满',()=>App.open('gomoku'));return}
    side=-side;msg.textContent=side===1?'轮到你':'电脑思考中…';if(side===-1)App.later(()=>put(GMK.best(b,-1,App.level)),300)}
  cv.onclick=e=>{if(over||side!==1)return;const rc=cv.getBoundingClientRect(),c=Math.round(((e.clientX-rc.left)/App.scale-X0)/G),r=Math.round(((e.clientY-rc.top)/App.scale-Y0)/G);
    if(c<0||c>14||r<0||r>14||b[r*15+c])return;const i=r*15+c;if(pend===i)put(i);else{pend=i;draw()}};
  draw();
}};
