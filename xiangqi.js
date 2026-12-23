'use strict';
const XQ={
  init(){const b=new Array(90).fill(0),back=[5,4,3,2,1,2,3,4,5];
    for(let c=0;c<9;c++){b[c]=-back[c];b[81+c]=back[c]}
    for(const c of[1,7]){b[18+c]=-6;b[63+c]=6}for(let c=0;c<9;c+=2){b[27+c]=-7;b[54+c]=7}return b},
  gen(b,side,capsOnly){const out=[];
    const add=(f,r,c)=>{const t=r*9+c,p=b[t];if(p*side>0)return;if(capsOnly&&!p)return;out.push([f,t])};
    for(let f=0;f<90;f++){const p=b[f];if(p*side<=0)continue;const r=f/9|0,c=f%9,k=Math.abs(p);
      if(k===1){for(const[dr,dc]of[[1,0],[-1,0],[0,1],[0,-1]]){const y=r+dr,x=c+dc;if(x>=3&&x<=5&&(side>0?y>=7&&y<=9:y>=0&&y<=2))add(f,y,x)}}
      else if(k===2){for(const[dr,dc]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const y=r+dr,x=c+dc;if(x>=3&&x<=5&&(side>0?y>=7&&y<=9:y>=0&&y<=2))add(f,y,x)}}
      else if(k===3){for(const[dr,dc]of[[2,2],[2,-2],[-2,2],[-2,-2]]){const y=r+dr,x=c+dc;if(x>=0&&x<9&&(side>0?y>=5&&y<=9:y>=0&&y<=4)&&!b[(r+dr/2)*9+c+dc/2])add(f,y,x)}}
      else if(k===4){for(const[dr,dc,lr,lc]of[[2,1,1,0],[2,-1,1,0],[-2,1,-1,0],[-2,-1,-1,0],[1,2,0,1],[-1,2,0,1],[1,-2,0,-1],[-1,-2,0,-1]]){const y=r+dr,x=c+dc;if(x>=0&&x<9&&y>=0&&y<10&&!b[(r+lr)*9+c+lc])add(f,y,x)}}
      else if(k===5||k===6){for(const[dr,dc]of[[1,0],[-1,0],[0,1],[0,-1]]){let y=r+dr,x=c+dc,screen=false;
          while(x>=0&&x<9&&y>=0&&y<10){const q=b[y*9+x];
            if(k===5){add(f,y,x);if(q)break}
            else if(!screen){if(q)screen=true;else add(f,y,x)}
            else if(q){add(f,y,x);break}
            y+=dr;x+=dc}}}
      else{add2(r-side,c);if(side>0?r<=4:r>=5){add2(r,c-1);add2(r,c+1)}}
      function add2(y,x){if(x>=0&&x<9&&y>=0&&y<10)add(f,y,x)}
    }return out},
  inCheck(b,side){const k=b.indexOf(side);if(k<0)return true;const r=k/9|0,c=k%9,e=-side;
    for(const[dr,dc]of[[1,0],[-1,0],[0,1],[0,-1]]){let y=r+dr,x=c+dc,n=0;
      while(x>=0&&x<9&&y>=0&&y<10){const q=b[y*9+x];if(q){if(n===0){if(q===e*5||(q===e&&dc===0))return true}else{if(q===e*6)return true;break}n++}y+=dr;x+=dc}}
    for(const[dr,dc]of[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[-1,2],[1,-2],[-1,-2]]){const y=r+dr,x=c+dc;if(x<0||x>8||y<0||y>9||b[y*9+x]!==e*4)continue;
      const lr=Math.abs(dr)===2?y-dr/2:y, lc=Math.abs(dc)===2?x-dc/2:x;if(!b[lr*9+lc])return true}
    for(const[y,x]of[[r+e*-1,c],[r,c-1],[r,c+1]])if(x>=0&&x<9&&y>=0&&y<10&&b[y*9+x]===e*7)return true;
    return false},
  make(b,m){const cap=b[m[1]];b[m[1]]=b[m[0]];b[m[0]]=0;return cap},
  unmake(b,m,cap){b[m[0]]=b[m[1]];b[m[1]]=cap},
  legal(b,side){return XQ.gen(b,side).filter(m=>{const c=XQ.make(b,m),ok=!XQ.inCheck(b,side);XQ.unmake(b,m,c);return ok})},
  VAL:[0,10000,120,120,270,600,285,30],
  eval(b){let s=0;for(let i=0;i<90;i++){const p=b[i];if(!p)continue;const k=Math.abs(p),sd=p>0?1:-1;let r=i/9|0,c=i%9;if(sd<0)r=9-r;
      let v=XQ.VAL[k];const adv=9-r,mid=4-Math.abs(c-4);
      if(k===7){if(adv>=5)v+=40+mid*8+(adv<9?(adv-5)*6:-20)}
      else if(k===4)v+=mid*6+Math.min(adv,7)*5-(r===9?12:0);
      else if(k===5)v+=adv*3+mid*2-(r===9&&(c===0||c===8)?14:0);
      else if(k===6)v+=mid*4+(c===4?14:0);
      s+=sd*v}return s},
  key(b,side){return b.join()+side},
  search(b,side,level,seen){
    const limit=[1,3,20][level],deadline=Date.now()+[500,1500,2200][level];let nodes=0,stop=false;const hist=new Int32Array(8100);
    const order=(ms)=>ms.sort((a,c)=>sc(c)-sc(a));const sc=m=>b[m[1]]?100000+XQ.VAL[Math.abs(b[m[1]])]*10-XQ.VAL[Math.abs(b[m[0]])]/10:hist[m[0]*90+m[1]];
    const quies=(s,al,be,d)=>{let st=XQ.eval(b)*s;if(st>=be)return st;if(st>al)al=st;if(d>6)return al;
      for(const m of order(XQ.gen(b,s,true))){const c=XQ.make(b,m);if(XQ.inCheck(b,s)){XQ.unmake(b,m,c);continue}
        const v=-quies(-s,-be,-al,d+1);XQ.unmake(b,m,c);if(v>=be)return v;if(v>al)al=v}return al};
    const ab=(s,d,al,be,ply)=>{if((++nodes&1023)===0&&Date.now()>deadline&&level===2)stop=true;if(stop)return 0;
      const chk=XQ.inCheck(b,s);if(chk&&ply<8)d++;if(d<=0)return level===0?XQ.eval(b)*s:quies(s,al,be,0);
      let any=false;
      for(const m of order(XQ.gen(b,s))){const c=XQ.make(b,m);if(XQ.inCheck(b,s)){XQ.unmake(b,m,c);continue}any=true;
        const v=-ab(-s,d-1,-be,-al,ply+1);XQ.unmake(b,m,c);if(stop)return 0;
        if(v>al){al=v;if(!c)hist[m[0]*90+m[1]]+=d*d;if(al>=be)break}}
      return any?al:-20000+ply};
    let root=order(XQ.legal(b,side)).map(m=>({m,v:0}));if(!root.length)return null;
    for(let d=1;d<=limit;d++){let al=-30000;const done=[];
      for(const x of root){const c=XQ.make(b,x.m);let v=-ab(-side,d-1,-30000,level===0?30000:-al+1,1);
        if(seen&&!c&&seen[XQ.key(b,-side)])v-=60*seen[XQ.key(b,-side)];
        XQ.unmake(b,x.m,c);if(stop)break;done.push({m:x.m,v});if(v>al)al=v}
      if(stop)break;root=done.sort((a,c)=>c.v-a.v);if(root[0].v>19000||(level===2&&Date.now()>deadline-1200&&d>=4))break}
    if(level===0){root.forEach(x=>x.v+=Math.random()*160);root.sort((a,c)=>c.v-a.v)}
    return root[0].m}
};
if(typeof module!=='undefined')module.exports=XQ;
Games.xiangqi={start(){
  let b=XQ.init(),sel=-1,last=null,side=1,over=false,hist=[],seen={},quiet=0,checks=[];
  const names={1:['帥','將'],2:['仕','士'],3:['相','象'],4:['傌','馬'],5:['俥','車'],6:['炮','砲'],7:['兵','卒']};
  const G=42,X0=312,Y0=31;
  App.top('中国象棋',[['悔棋',()=>{if(over||side!==1||!hist.length)return;const h=hist.pop();b=h.b;seen=h.seen;quiet=h.quiet;checks=h.checks;last=null;sel=-1;draw()}],['重开',()=>App.open('xiangqi')]]);
  const cv=document.createElement('canvas');cv.width=960*2;cv.height=440*2;cv.style.width='960px';cv.style.height='440px';App.stage.insertBefore(cv,App.stage.firstChild);
  const g=cv.getContext('2d');g.scale(2,2);
  const msg=App.el('msg',null,'',{left:'730px',width:'210px',top:'200px'});
  const line=(a,c,d,e)=>{g.beginPath();g.moveTo(X0+a*G,Y0+c*G);g.lineTo(X0+d*G,Y0+e*G);g.stroke()};
  function draw(){g.clearRect(0,0,960,440);g.fillStyle='#e9c98a';g.fillRect(X0-28,Y0-28,8*G+56,9*G+56);g.strokeStyle='#5a3a17';g.lineWidth=1.2;
    for(let r=0;r<10;r++)line(0,r,8,r);for(let c=0;c<9;c++){if(c===0||c===8)line(c,0,c,9);else{line(c,0,c,4);line(c,5,c,9)}}
    for(const r of[0,7]){line(3,r,5,r+2);line(5,r,3,r+2)}
    g.fillStyle='#5a3a17';g.font='20px serif';g.textAlign='center';g.textBaseline='middle';g.fillText('楚 河',X0+2*G,Y0+4.5*G);g.fillText('漢 界',X0+6*G,Y0+4.5*G);
    for(let i=0;i<90;i++){const p=b[i];if(!p)continue;const x=X0+i%9*G,y=Y0+(i/9|0)*G;
      g.beginPath();g.arc(x,y,19,0,7);g.fillStyle=i===sel?'#ffe27a':'#fbeccb';g.fill();g.strokeStyle=p>0?'#b3231b':'#222';g.lineWidth=2;g.stroke();
      g.fillStyle=p>0?'#b3231b':'#222';g.font='bold 22px serif';g.fillText(names[Math.abs(p)][p>0?0:1],x,y+1)}
    if(last)for(const i of last){g.strokeStyle='#1565c0';g.lineWidth=2.5;g.strokeRect(X0+i%9*G-20,Y0+(i/9|0)*G-20,40,40)}
    if(sel>=0)for(const m of XQ.legal(b,1))if(m[0]===sel){g.beginPath();g.arc(X0+m[1]%9*G,Y0+(m[1]/9|0)*G,6,0,7);g.fillStyle='#1b8a4bcc';g.fill()}
  }
  function end(t,why){over=true;App.later(()=>App.result(t,why,()=>App.open('xiangqi')),500)}
  function move(m){
    if(side===1)hist.push({b:b.slice(),seen:{...seen},quiet,checks:checks.slice()});
    const cap=XQ.make(b,m);last=m;sel=-1;side=-side;quiet=cap?0:quiet+1;if(cap){seen={};checks=[]}
    const chk=XQ.inCheck(b,side);checks.push(chk);const k=XQ.key(b,side);seen[k]=(seen[k]||0)+1;draw();
    msg.textContent=chk?'将军!':side===1?'轮到你(红方)':'电脑思考中…';
    if(!XQ.legal(b,side).length)return end(side===1?'你输了':'你赢了',chk?'将死':'困毙');
    if(seen[k]>=3){const l=checks.length;if(l>=5&&checks[l-1]&&checks[l-3]&&checks[l-5])return end(side===1?'你赢了':'你输了','长将判负');return end('和棋','三次重复局面')}
    if(quiet>=120)return end('和棋','六十回合无吃子');
    if(side===-1)App.later(()=>move(XQ.search(b,-1,App.level,seen)),350)}
  cv.onclick=e=>{if(over||side!==1)return;const rc=cv.getBoundingClientRect(),px=(e.clientX-rc.left)/App.scale,py=(e.clientY-rc.top)/App.scale;
    const c=Math.round((px-X0)/G),r=Math.round((py-Y0)/G);if(c<0||c>8||r<0||r>9)return;const i=r*9+c;
    if(b[i]>0){sel=i;draw();return}
    if(sel>=0){const m=XQ.legal(b,1).find(m=>m[0]===sel&&m[1]===i);if(m)move(m)}};
  msg.textContent='你执红先行';draw();
}};
