'use strict';
var Games = {};
const LEVELS=['简单','中等','困难'];
const App={
  level:1, gen:0, stage:null,
  store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}},
  fit(){const s=document.getElementById('stage'),r=document.getElementById('safe').getBoundingClientRect(),k=Math.min(r.width/960,r.height/440);s.style.left=(r.left+r.width/2)+'px';s.style.top=(r.top+r.height/2)+'px';s.style.transform=`translate(-50%,-50%) scale(${k})`;App.scale=k},
  clear(){App.gen++;App.stage=document.getElementById('stage');App.stage.innerHTML='';App.stage.className='';App.fit()},
  later(fn,ms){const g=App.gen;setTimeout(()=>{if(g===App.gen)fn()},ms)},
  el(cls,parent,html,style){const d=document.createElement('div');if(cls)d.className=cls;if(html!==undefined)d.innerHTML=html;if(style)Object.assign(d.style,style);(parent||App.stage).appendChild(d);return d},
  btn(text,fn,parent,cls){const b=document.createElement('button');b.textContent=text;if(cls)b.className=cls;b.onclick=fn;(parent||App.stage).appendChild(b);return b},
  menu(){
    App.clear();App.inGame=false;App.level=App.store('level')??1;App.stage.className='menu';
    const h=document.createElement('h1');h.textContent='棋牌合集';App.stage.appendChild(h);
    const t=App.el('tiles');
    [['xiangqi','帥','中国象棋','人机对弈'],['gomoku','●','五子棋','先连五子胜'],['ddz','王','斗地主','三人对战'],['mahjong','中','广东麻将','四人对战'],['shengji','主','升级','两副牌 · 对家']].forEach(([id,ic,name,sub])=>{
      const d=App.el('tile',t,`<b>${ic}</b><span>${name}</span><small>${sub}</small>`);d.onclick=()=>App.open(id)});
    const l=App.el('levels',null,'<span>电脑难度</span>');
    LEVELS.forEach((n,i)=>{const b=App.btn(n,()=>{App.level=i;App.store('level',i);[...l.querySelectorAll('button')].forEach((x,j)=>x.classList.toggle('on',i===j))},l);if(i===App.level)b.className='on'});
  },
  open(id){App.clear();App.inGame=true;App.current=id;Games[id].start()},
  top(title,extra){const t=App.el('top');App.btn('‹ 菜单',()=>App.menu(),t,'alt');(extra||[]).forEach(([n,f])=>App.btn(n,f,t,'alt'));App.el('',t,`${title} · ${LEVELS[App.level]}`);return t},
  result(title,lines,again){const o=App.el('over',null,`<h2>${title}</h2><div>${lines}</div>`);const r=App.el('row',o);App.btn('再来一局',again,r);App.btn('返回菜单',()=>App.menu(),r,'alt')},
  back(){if(App.inGame){App.menu();return true}return false}
};
if(typeof window!=='undefined')window.addEventListener('resize',()=>App.fit());
const rnd=n=>Math.floor(Math.random()*n);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
/* cards: id 0..51 normal, 52 small joker, 53 big joker; second deck adds 54 */
const Card={
  rank(id){const c=id%54;return c===52?16:c===53?17:3+(c%13)},
  suit(id){const c=id%54;return c>=52?4:Math.floor(c/13)},
  name(r){return r<=10?''+r:{11:'J',12:'Q',13:'K',14:'A',15:'2',16:'小王',17:'大王'}[r]},
  SUITS:['♠','♥','♣','♦'],
  draw(id,parent,x,y,cls){
    const d=App.el('card',parent,'',{left:x+'px',top:y+'px'});
    if(id===null){d.classList.add('back');return d}
    const r=Card.rank(id),s=Card.suit(id);
    if(s===4){d.classList.add('joker');d.innerHTML=r===17?'大<br>王<br>★':'小<br>王<br>☆';if(r===17)d.classList.add('red')}
    else{d.innerHTML=`${Card.name(r)}<i>${Card.SUITS[s]}</i>`;if(s%2)d.classList.add('red')}
    if(cls)d.classList.add(...cls.split(' ').filter(Boolean));return d},
  row(ids,parent,cx,y,step,cls){const w=48+(ids.length-1)*step,x0=cx-w/2;return ids.map((id,i)=>Card.draw(id,parent,x0+i*step,y,cls&&cls(id)))}
};
