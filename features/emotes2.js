/* MORE EMOTES + TAUNTS (loaded after social.js).
   - 15 new emotes and 6 TAUNTS. A taunt is short and cheeky: finish one without moving or getting hit and you get
     +8 ultimate charge (so it's a gamble in the middle of a fight). Taunts are marked (Taunt) in the shop and the wheel.
   - SIGNATURE: free for everyone — your fighter strikes the closing pose of their fighter-select routine.
   - The B wheel now pages: B opens page 1, B again goes to the next page, and after the last page to QUICK CHAT.
   - Bots sometimes emote or taunt after they get a knockout. */
Object.assign(EMOTES,{
  sig:{n:'Signature',p:0,ic:'⭐',d:3},
  clap:{n:'Slow Clap',p:120,ic:'👏',d:3.2},facepalm:{n:'Facepalm',p:100,ic:'🤦',d:2.6},shrug:{n:'Shrug',p:100,ic:'🤷',d:2.2},
  think:{n:'Hmm…',p:120,ic:'🤔',d:3},numberone:{n:'Number One',p:150,ic:'☝️',d:2.8},airguitar:{n:'Air Guitar',p:250,ic:'🎸',d:4},
  sit:{n:'Take a Seat',p:200,ic:'🪑',d:6},pushups:{n:'Push-Ups',p:200,ic:'🏋️',d:5},shadowbox:{n:'Shadowbox',p:180,ic:'🥊',d:3.6},
  robot:{n:'The Robot',p:250,ic:'🤖',d:4},heart:{n:'Hand Heart',p:150,ic:'🫶',d:2.8},meditate:{n:'Meditate',p:250,ic:'🧘',d:6},
  kneel:{n:'Take a Knee',p:120,ic:'🧎',d:3},selfie:{n:'Selfie',p:200,ic:'📱',d:3},stretch:{n:'Stretch',p:100,ic:'🙆',d:3},
  beckon:{n:'Bring It (Taunt)',p:200,ic:'🫴',d:2,tn:1},wag:{n:'Not Even Close (Taunt)',p:150,ic:'☝️',d:1.8,tn:1},yawn:{n:'Too Easy (Taunt)',p:150,ic:'🥱',d:2.2,tn:1},
  dustoff:{n:'Dust Off (Taunt)',p:180,ic:'🧹',d:2,tn:1},chestpound:{n:'Chest Pound (Taunt)',p:200,ic:'🦍',d:2,tn:1},kiss:{n:'Kiss the Bicep (Taunt)',p:220,ic:'😘',d:2.2,tn:1}});
const _ownsE=owns;owns=function(k){if(k==='emote:sig')return true;return _ownsE(k);};

/* the signature pose: the last two posed steps of the fighter's select routine (or their win pose) */
const SIGP={};
function sigSteps(hid){if(SIGP[hid])return SIGP[hid];let L=[];
  try{if(typeof SA_ROUT!=='undefined'&&SA_ROUT[hid]){const f0=SA.face;const st=SA_ROUT[hid]();SA.face=f0;
    for(const s of st){const p=Array.isArray(s)?s[0]:s.p,d=Array.isArray(s)?s[1]:s.d;if(!p||p==='showcase')continue;const P=typeof p==='string'?POSES[p]:p;if(P)L.push({P,d:Math.max(.3,d||.5)});}}}catch(e){}
  L=L.slice(-2);if(!L.length)L=[{P:POSES.win||b_({}),d:1}];return SIGP[hid]=L;}
function sigPose(hid,t){const L=sigSteps(hid);if(L.length<2||t>L[0].d)return L[L.length-1].P;return L[0].P;}

const _emP=emotePose;
emotePose=function(id,t,hid){const S=Math.sin(t*8),s2=Math.sin(t*4),s6=Math.sin(t*6),ab=Math.abs;
  switch(id){
    case 'sig':return sigPose(hid||(typeof SH!=='undefined'&&HEROES[SH.hero]?HEROES[SH.hero].id:'cinder'),t);
    case 'clap':{const c=Math.max(0,Math.sin(t*5));return b_({sx:.05,hd:-.05,lSx:-1.35,lSz:-.15-c*.25,lE:-1.1,rSx:-1.35,rSz:.15+c*.25,rE:-1.1});}
    case 'facepalm':return b_({sx:.25,hd:.3,rSx:-1.5,rSz:.35,rE:-2.45,lSx:.1,lSz:.15,lE:-.2,sz:.05});
    case 'shrug':{const k=Math.min(1,t*3);return b_({hd:.08*k,sz:-.05,lSx:-.4*k,lSz:.55*k,lE:-1.6*k,rSx:-.4*k,rSz:-.55*k,rE:-1.6*k,hy:.03*k});}
    case 'think':return b_({hd:.12+Math.sin(t*1.5)*.05,sy:.15,rSx:-1.1,rSz:.3,rE:-2.4,lSx:-.7,lSz:-.35,lE:-1.7});
    case 'numberone':return b_({sx:-.1,hd:-.35,rSx:-3.05,rSz:-.15,rE:-.05,lSx:.15,lSz:.65,lE:-1.6,lHz:.12,rHz:-.12});
    case 'airguitar':return b_({sx:-.1+ab(s2)*.15,sy:-.3,hd:-.2+s2*.15,lSx:-1.2,lSz:-.4,lE:-.5,rSx:-.6,rSz:.3,rE:-1.4+Math.max(0,Math.sin(t*14))*.6,hy:-.12,lHx:-.4,lK:.5,rHx:.25,rK:.4});
    case 'sit':return b_({hy:-.72,sx:-.15,hd:-.05,lHx:-1.45,lK:.25,rHx:-1.35,rK:.5,lHz:.15,rHz:-.15,lSx:.6,lSz:.25,lE:-.3,rSx:.6,rSz:-.25,rE:-.3});
    case 'pushups':{const u=(Math.sin(t*4.5)+1)/2;return b_({hx:1.32,hy:-.58-.14*(1-u),hd:-1.1,lSx:-1.4,lSz:.35,lE:-1.3*(1-u),rSx:-1.4,rSz:-.35,rE:-1.3*(1-u),lHx:.25,rHx:.25,lK:.05,rK:.05});}
    case 'shadowbox':{const L=Math.sin(t*9)>0;return b_({hy:-.15+ab(Math.sin(t*9))*.04,sx:.15,sy:L?.35:-.35,hd:.05,lSx:L?-1.55:-1.1,lSz:-.1,lE:L?-.1:-2.0,rSx:L?-1.1:-1.55,rSz:.1,rE:L?-2.0:-.1,lHx:-.4,lK:.5,rHx:.3,rK:.35});}
    case 'robot':{const q=Math.floor(t*3)%4;const P=[{lSx:-1.57,lE:-1.57,rSx:0,rE:-1.57,sy:.3},{lSx:0,lE:-1.57,rSx:-1.57,rE:-1.57,sy:-.3},{lSx:-1.57,lE:0,rSx:-1.57,rE:0,sy:0,hd:.2},{lSx:-.8,lSz:.8,lE:-1.57,rSx:-.8,rSz:-.8,rE:-1.57,sy:0,hd:-.2}][q];return b_(Object.assign({hy:q%2?-.06:0},P));}
    case 'heart':return b_({hd:-.05,sx:-.05,lSx:-1.8,lSz:-.3,lE:-1.5,rSx:-1.8,rSz:.3,rE:-1.5,sz:Math.sin(t*2)*.05});
    case 'meditate':return b_({hy:-.55+Math.sin(t*1.6)*.06+Math.min(.4,t*.12),lHx:-1.4,lHz:.7,lK:2.2,rHx:-1.4,rHz:-.7,rK:2.2,lSx:-.7,lSz:.45,lE:-.8,rSx:-.7,rSz:-.45,rE:-.8,hd:.12});
    case 'kneel':return b_({hy:-.42,sx:.15,hd:.2,lHx:-1.3,lK:1.45,rHx:.3,rK:1.9,lSx:-.9,lSz:.1,lE:-1.0,rSx:.1,rSz:-.1,rE:-.2});
    case 'selfie':return b_({sy:-.15,hd:-.15,sz:.08,rSx:-2.3,rSz:-.5,rE:-.4,lSx:-1.2,lSz:.4,lE:-2.2,lHx:.3,lK:1.1});
    case 'stretch':{const k=(Math.sin(t*1.8)+1)/2;return b_({sx:-.15*k,hd:-.25*k,sz:Math.sin(t*1.2)*.12,lSx:-3.0,lSz:.2,lE:-.6,rSx:-3.0,rSz:-.2,rE:-.6,hy:.03*k});}
    case 'beckon':{const c=Math.max(0,Math.sin(t*7));return b_({sx:-.08,hd:-.12,hy:-.08,lSx:-1.45,lSz:.25,lE:-.2-c*1.3,rSx:-1.45,rSz:-.25,rE:-.2-c*1.3,lHx:-.35,lK:.4,rHx:.2,rK:.3});}
    case 'wag':return b_({sx:-.05,hd:-.1+Math.sin(t*10)*.05,sz:Math.sin(t*10)*.06,rSx:-1.7,rSz:-.1+Math.sin(t*12)*.25,rE:-1.5,lSx:.15,lSz:.65,lE:-1.6});
    case 'yawn':{const k=Math.min(1,t*1.4);return b_({sx:-.2*k,hd:-.45*k,lSx:-1.3*k,lSz:-.2,lE:-2.4*k,rSx:-2.7*k,rSz:-.4,rE:-.8,sz:.05});}
    case 'dustoff':{const L=(t%1)<.5,b=Math.sin(t*16)*.2;return b_({hd:L?.15:-.1,sy:L?.25:-.25,lSx:L?-1.3:-.1,lSz:L?-.5+b:.2,lE:L?-2.3:-.3,rSx:L?-.1:-1.3,rSz:L?-.2:.5+b,rE:L?-.3:-2.3});}
    case 'chestpound':{const c=Math.max(0,Math.sin(t*6));return b_({sx:-.15,hd:-.3,lSx:-.9+c*.4,lSz:-.3,lE:-2.0,rSx:-.9-(1-c)*.4+.4,rSz:.3,rE:-2.0,lHz:.2,rHz:-.2,hy:-.1,lK:.3,rK:.3});}
    case 'kiss':{const k=Math.min(1,t*2.5);return b_({hd:.2*k,sy:.4*k,lSx:-1.57,lSz:1.45,lE:-2.1,rSx:.1,rSz:-.4,rE:-.3,sz:.08*k});}
  }
  return _emP(id,t);};

/* fighters: per-emote length, the signature uses the fighter's own pose, taunt reward */
const _tpE=Fighter.prototype.targetPose;
Fighter.prototype.targetPose=function(dt){const E=this.emote;
  if(E&&EMOTES[E.id]){const D=EMOTES[E.id];
    if(D.tn&&!E.paid&&game.time>=E.until&&['idle','run'].indexOf(this.state)>=0){E.paid=1;if(NET.role!=='client'){this.meter=Math.min(100,(this.meter||0)+8);}
      if(nearCam(this.pos,60)){burst(ADD,this.chest(new V3()),18,{colors:[0xffd23f,0xffffff],speed:3,life:.5,size:.25,size1:0,bright:2});AU.scale=.5;AU.tone('sine',660,990,.12,.08);AU.scale=1;}
      if(this===ME)announceSmall('😏 TAUNT LANDED · +8 ULT');}
    if(E.id==='sig'&&game.time<=E.until){const mv=this.intent&&Math.hypot(this.intent.wx,this.intent.wz)>.2;if(!mv&&['idle','run'].indexOf(this.state)>=0)return sigPose(this.hero.id,game.time-E.t0);}}
  return _tpE.call(this,dt);};
onEv('x:emote',o=>{const f=byFid(o.f);if(!f||!f.emote||!EMOTES[o.e])return;const D=EMOTES[o.e];if(D.d)f.emote.until=f.emote.t0+D.d;
  if(!nearCam(f.pos,40))return;const c=f.chest(new V3());AU.scale=.4;
  switch(o.e){
    case 'heart':burst(ADD,c.clone().add(new V3(0,.4,0)),14,{colors:[0xff3a7a,0xff8ab8],speed:1.4,life:1,size:.22,size1:0,bright:2});break;
    case 'airguitar':for(let i=0;i<4;i++)setTimeout(()=>{if(f.emote)burst(ADD,f.chest(new V3()).add(new V3(0,.5,0)),6,{colors:[0x6affe0,0xff6ad8,0xffd23f],speed:1.6,life:.9,size:.2,size1:0,bright:2});AU.tone('square',[330,392,440,494][i],[330,392,440,494][i]*.98,.18,.04);},i*700);break;
    case 'clap':for(let i=0;i<6;i++)setTimeout(()=>{if(f.emote){AU.scale=.4;AU.noise(.05,.5,'bandpass',1800,1200,1);AU.scale=1;}},300+i*500);break;
    case 'meditate':for(let i=0;i<8;i++)setTimeout(()=>{if(f.emote)burst(ADD,f.pos.clone().add(new V3(0,.2,0)),8,{colors:[0x9ad8ff,0xffffff],speed:1,life:1.2,size:.18,size1:0,bright:1.6});},i*600);break;
    case 'selfie':setTimeout(()=>{if(f.emote){flashLight(f.chest(new V3()).add(new V3(0,.8,0)),0xffffff,6);AU.scale=.4;AU.noise(.04,.6,'highpass',3000,5000,1);AU.scale=1;}},1400);break;
    case 'chestpound':for(let i=0;i<3;i++)setTimeout(()=>{if(f.emote){ring(f.chest(new V3()),0xffd23f,1.2,.3,false,1.6);AU.scale=.5;AU.tone('sine',110,60,.12,.25);AU.scale=1;}},250+i*520);break;
    case 'numberone':burst(ADD,c.clone().add(new V3(0,1.1,0)),12,{colors:[0xffd23f,0xffffff],speed:2,life:.6,size:.2,size1:0,bright:2});break;
    case 'pushups':for(let i=0;i<4;i++)setTimeout(()=>{if(f.emote)burst(ADD,f.chest(new V3()),4,{colors:[0x9ad8ff],speed:1,life:.5,size:.12,size1:0,bright:1.4});},800+i*900);break;
    case 'sig':burst(ADD,c,20,{colors:[f.hero.accent||0xffd23f,0xffffff],speed:2.6,life:.7,size:.25,size1:0,bright:2});break;}
  AU.scale=1;});

/* paged wheel */
const WH_PER=8;
wheelOpen=function(page){if(!ME||ME.dead||!inMatch())return;
  const all=Object.keys(EMOTES).filter(k=>owns('emote:'+k)).sort((a,b)=>(b==='sig')-(a==='sig'));const pages=Math.max(1,Math.ceil(all.length/WH_PER));
  if(page==='chat'&&WH.open&&WH.page==='emote'&&(WH.pg||0)+1<pages){WH.pg=(WH.pg||0)+1;page='emote';}else if(page==='emote')WH.pg=0;
  WH.open=true;WH.page=page;WH.mx=WH.my=0;WH.sel=-1;
  WH.items=page==='emote'?all.slice(WH.pg*WH_PER,WH.pg*WH_PER+WH_PER).map(k=>({id:k,t:EMOTES[k].ic+' '+EMOTES[k].n})):QCHAT.map((q,i)=>({id:i,t:esc(q)}));
  const W=$('wheel');W.innerHTML=`<div class="whc">${page==='emote'?`EMOTES ${WH.pg+1}/${pages}`:'QUICK CHAT'}<small>${page==='emote'?(WH.pg+1<pages?'B: next page':'B: quick chat'):''}</small></div>`+
    WH.items.map((it,i)=>{const a=i/WH.items.length*6.283-1.571;return `<div class="whi" style="left:calc(50% + ${Math.cos(a)*165}px);top:calc(50% + ${Math.sin(a)*165}px)"><b>${i+1}</b>${it.t}</div>`;}).join('');W.classList.add('on');};

/* bots celebrate (sometimes) */
onEv('kill',(def,att)=>{if(NET.role==='client'||!att||!att.isBot||att.dead||!inMatch()||Math.random()>.3)return;
  const pool=['beckon','wag','yawn','dustoff','chestpound','kiss','sig','shrug','clap','numberone'];const e=pool[Math.floor(Math.random()*pool.length)];
  setTimeout(()=>{if(inMatch()&&!att.dead&&['idle','run'].indexOf(att.state)>=0)netSay({k:'emote',f:att.id,e});},700);});
/* a bot that's emoting stands still for it unless an enemy is close */
const _thE=AI.prototype.think;AI.prototype.think=function(){const f=this.f;
  if(f&&f.emote&&game.time<f.emote.until&&!FS.some(q=>q!==f&&!q.dead&&!q.dormant&&!ally(q,f)&&q.pos.distanceTo(f.pos)<10)){if(f.intent)Object.assign(f.intent,blankIntent());return;}
  return _thE.apply(this,arguments);};
