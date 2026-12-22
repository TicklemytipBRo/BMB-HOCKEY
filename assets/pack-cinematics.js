/* BMB Hockey pack theatre — animation never changes a pack's preselected cards. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const PACKS={pro:{name:'Pro Pack',short:'PRO',accent:'#65dcff',secondary:'#bd8aff'},elite:{name:'Elite Pack',short:'ELITE',accent:'#ffda82',secondary:'#bf81ff'},daily:{name:'Free Pack',short:'DAILY',accent:'#7affbd',secondary:'#65dcff'},goalie:{name:'Goalie Pack',short:'GOALIE',accent:'#6cbaff',secondary:'#8cfaff'}};
 const THEMES={ice:['#91e5ff','#4777ff'],gold:['#ffdc83','#e79136'],green:['#8effbd','#17c78d'],burgundy:['#fba5c9','#a94169'],mono:['#c9d0e2','#64738d']};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let sequence=0,timers=[],current=null,previousFocus=null,audio=null,activeGoalVideo=null;
 const sounding=new Set();
 const reduced=()=>state.settings?.motion==='reduced'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const releaseGoalVideo=()=>{const v=activeGoalVideo;activeGoalVideo=null;if(!v)return;try{v.pause();v.removeAttribute('src');v.load()}catch(e){}};
 const clear=()=>{sequence++;releaseGoalVideo();timers.forEach(clearTimeout);timers=[];for(const o of sounding){try{o.stop()}catch(e){}}sounding.clear();};
 const later=(fn,ms)=>{const ticket=sequence;timers.push(setTimeout(()=>{if(ticket===sequence)fn()},ms));};
 function soundMode(mode){
  if(!state.settings?.uiSounds||reduced())return;
  try{
   const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
   audio=audio||new Ctx();if(audio.state==='suspended')audio.resume().catch(()=>{});
   const t=audio.currentTime;
   const tone=(freq,end,start,dur,vol,type='sine')=>{
    const o=audio.createOscillator(),g=audio.createGain();o.type=type;
    o.frequency.setValueAtTime(freq,t+start);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+start+dur);
    g.gain.setValueAtTime(.0001,t+start);g.gain.exponentialRampToValueAtTime(vol,t+start+.035);
    g.gain.exponentialRampToValueAtTime(.0001,t+start+dur);o.connect(g);g.connect(audio.destination);sounding.add(o);o.onended=()=>sounding.delete(o);o.start(t+start);o.stop(t+start+dur+.015);
   };
   if(mode==='start'){tone(56,96,0,.75,.065);tone(118,300,.25,.65,.014,'triangle')}
   if(mode==='tear'){tone(140,39,0,.31,.08);tone(560,190,.02,.22,.016,'triangle')}
   if(mode==='card'){tone(294,392,0,.23,.025,'triangle');tone(588,588,.06,.22,.013)}
   if(mode==='special'){tone(110,55,0,.4,.07);tone(440,554,.06,.45,.027,'triangle');tone(660,880,.13,.53,.016)}
   if(mode==='perfect'){tone(49,85,0,1.1,.055);tone(123,246,.1,.95,.014,'triangle');tone(147,42,1.25,.68,.11);[261.63,329.63,392,523.25].forEach((f,i)=>tone(f,f,1.25+i*.07,1.25,.022,'triangle'));tone(784,1046,1.62,.65,.015);}
  }catch(e){}
 }
 function colors(a,b){const stage=$('packStage');stage.style.setProperty('--cineA',a);stage.style.setProperty('--cineB',b);$('packModal').style.setProperty('--cineAccent',a);}
 function particles(count,perfect=false){return Array.from({length:count},(_,i)=>{
  const angle=i*137.508*Math.PI/180,rad=perfect?Math.min(340,100+(i*37)%250):60+(i*29)%160;
  const x=Math.cos(angle)*rad,y=Math.sin(angle)*rad*.78;
  return '<i class="cineParticle" style="--x:'+x.toFixed(1)+'px;--y:'+y.toFixed(1)+'px;--delay:'+((i%9)*.055).toFixed(2)+'s;--size:'+(2+i%4)+'px;--spin:'+((i*79)%360)+'deg"></i>';
 }).join('');}
 function arena(perfect=false){return '<div class="cineArena" aria-hidden="true"><div class="cineTunnel"></div><div class="cineBeam beamLeft"></div><div class="cineBeam beamRight"></div><div class="cineBeam beamRear"></div><div class="cineTrack"></div><div class="cineHalo halo1"></div><div class="cineHalo halo2"></div><div class="cineHalo halo3"></div><div class="cineRink"></div><div class="cineParticles">'+particles(perfect?42:24,perfect)+'</div><div class="cineVignette"></div></div>';}
 function paintProgress(revealed,active=-1){
  $('cineProgress').innerHTML=current.items.map((item,i)=>{
   const cls=i<revealed?' is-complete'+(item.p.ovr===100?' is-perfect':''):i===active?' is-current':'';
   return '<span class="cinePip'+cls+'" aria-label="'+(i<revealed?'Revealed '+(i+1):'Card '+(i+1))+'">'+(i<revealed?'✓':i+1)+'</span>';
  }).join('');
 }
 function packOpening(){
  const pack=current.pack,stage=$('packStage');
  colors(pack.accent,pack.secondary);stage.className='cinemaStage cineIntro';stage.dataset.pack=pack.short.toLowerCase().split(' ')[0];
  const foil='<div class="cineFoilFace"><div class="cineFoilTop">BMB HOCKEY</div><div class="cineFoilEmblem"><span></span><b>BMB</b><span></span></div><strong>'+pack.short+'</strong><small>PLAYER COLLECTION</small><div class="cineFoilBottom">'+current.items.length+' PLAYER CARDS</div></div>';
  stage.innerHTML=arena()+'<div class="cineIntroCopy"><small>THE ICE IS YOURS</small><h3>'+pack.name+'</h3></div><div class="cineFoilWrap"><div class="cineFoilHalf cineFoilLeft">'+foil+'</div><div class="cineFoilHalf cineFoilRight">'+foil+'</div><i class="cineTearLine"></i></div><div class="cineOpeningLabel">UNSEALING PACK</div>';
  $('cineCounter').textContent='Opening pack';paintProgress(0);soundMode('start');
  later(()=>{stage.classList.add('cineTearing');soundMode('tear')},950);
  later(()=>revealOne(0),1720);
 }
 // Video-enabled collector editions share the synchronized slide and ripple walkout.
 function goalHighlight(index,item,e){
  const stage=$('packStage'),p=item.p,ticket=sequence;
  stage.className='cinemaStage cineMcDavid'+(e.editionId==='bouchard-bomb'?' cineBouchard':'');
  const duplicate=item.duplicate?'<span class="cineDuplicate">DUPLICATE · +1 COIN</span>':'<span class="cineNew">ADDED TO COLLECTION</span>';
  stage.innerHTML='<div class="mcGoalVideoLayer"><video class="mcGoalVideo" playsinline preload="auto" aria-label="'+esc(p.name)+' collector highlight"></video></div><div class="mcGoalVeil" aria-hidden="true"></div><div class="mcGoalBadge"><i></i><span>'+esc((e.headline||e.title).toUpperCase())+'</span></div><div class="mcGoalReveal"><div class="mcGoalRing" aria-hidden="true"></div><div class="mcGoalCard"><div class="mcGoalArt">'+specialEditionArt(e).replace('loading="lazy"','loading="eager"')+'</div></div><div class="mcGoalCaption"><strong>'+esc(p.name)+'</strong><span>100 OVR · COLLECTOR EDITION</span>'+duplicate+'</div></div>';
  const video=stage.querySelector('.mcGoalVideo');
  if(!video){revealOne(index,true);return;}
  activeGoalVideo=video;
  let started=false,arriving=false,ended=false;
  const live=()=>current&&!current.done&&ticket===sequence&&activeGoalVideo===video;
  const fallback=()=>{if(!live()||ended)return;releaseGoalVideo();revealOne(index,true);};
  const arrive=()=>{if(!live()||arriving)return;arriving=true;stage.classList.add('goal-arriving');};
  const complete=()=>{
   if(!live()||ended)return;
   ended=true;arrive();stage.classList.add('goal-finished');soundMode('perfect');
   later(()=>{if(!live())return;releaseGoalVideo();paintProgress(index+1);revealOne(index+1);},2800);
  };
  video.addEventListener('playing',()=>{if(live())started=true;});
  video.addEventListener('timeupdate',()=>{
   if(!live())return;
   const end=Number.isFinite(video.duration)&&video.duration>0?video.duration:(e.goalDuration||8.4);
   if(video.currentTime>=Math.max(0,end-1.1))arrive();
  });
  video.addEventListener('ended',complete,{once:true});video.addEventListener('error',fallback,{once:true});
  video.muted=!state.settings?.uiSounds;
  video.src=e.goalVideo;
  try{
   const playback=video.play();
   if(playback&&typeof playback.catch==='function')playback.catch(()=>{
    if(!live())return;video.muted=true;
    try{const retry=video.play();if(retry&&typeof retry.catch==='function')retry.catch(fallback);}catch(e){fallback();}
   });
  }catch(e){fallback();}
  // Never trap the pack queue if the device cannot play or download the clip.
  later(()=>{if(live()&&!started)fallback();},5000);
  later(()=>{if(live()&&!ended)fallback();},Math.max(18000,((e.goalDuration||8.4)+10)*1000));
 }
 function revealOne(index,skipGoalVideo=false){
  if(!current)return;
  if(index>=current.items.length){finish();return}
  const item=current.items[index],p=item.p,e=editionFor(p),perfect=p.ovr===100,special=!!p.special||p.ovr>=94;
  const theme=e&&THEMES[e.theme]||[TEAMCOLORS[p.team]||current.pack.accent,current.pack.secondary];
  const stage=$('packStage');
  colors(perfect?(theme[0]||'#ffda82'):special?current.pack.accent:'#8bd9ff',perfect?theme[1]:current.pack.secondary);
  stage.className='cinemaStage '+(perfect?'cinePerfect':special?'cineSpecial':'cineRegular');
  $('cineCounter').textContent='Card '+(index+1)+' of '+current.items.length;
  paintProgress(index,index);
  if(!skipGoalVideo&&perfect&&e?.goalVideo){goalHighlight(index,item,e);return;}
  const grade=perfect?'100 OVR COLLECTOR':e?'COLLECTOR EDITION':p.ovr>=94?'ELITE PLAYER':p.ovr>=88?'RARE PLAYER':'PLAYER CARD';
  const club=FULL_TEAM_NAMES[p.team]||p.team||'No team', title=e?.title||rarity(p);
  const logo=p.team&&TEAMCOLORS[p.team]?'<img class="cineClubLogo" src="https://assets.nhle.com/logos/nhl/svg/'+esc(p.team)+'_light.svg" alt="" onerror="this.hidden=true">':'';
  const cardVisual=e?'<div class="cineArt">'+specialEditionArt(e)+'</div>':'<div class="cineNormalCard">'+card(p)+'</div>';
  const duplicate=item.duplicate?'<span class="cineDuplicate">DUPLICATE · +1 COIN</span>':'<span class="cineNew">ADDED TO COLLECTION</span>';
  stage.innerHTML=arena(perfect)+(perfect?'<div class="cinePerfectBack" aria-hidden="true">100</div><div class="cinePerfectBanner"><i></i> THE CENTURY CLUB <i></i></div>':'<div class="cineTierBanner">'+grade+'</div>')+
   '<div class="cinePresentation"><div class="cinePlayerInfo"><div class="cineTeamLine">'+logo+'<span>'+esc(club)+' · '+esc(p.pos)+'</span></div><div class="cineRating"><b>'+p.ovr+'</b><span>OVR</span></div><h3>'+esc(p.name)+'</h3><p>'+esc(title)+'</p>'+duplicate+'</div><div class="cineCardFrame">'+cardVisual+'<div class="cineCardFloor"></div></div></div>'+
   (perfect?'<div class="cinePerfectFooter"><span>100 OVERALL</span><i></i><span>COLLECTOR EDITION</span></div>':'');
  if(!perfect)soundMode(special?'special':'card');else soundMode('perfect');
  const duration=perfect?4350:special?1900:1350;
  later(()=>{paintProgress(index+1);revealOne(index+1)},duration);
 }
 function finish(){
  if(!current||current.done)return;
  clear();current.done=true;
  const {items,meta,pack}=current;
  $('packStage').classList.add('hidden');$('cineProgress').classList.add('hidden');$('packSkip').classList.add('hidden');$('cineResults').classList.remove('hidden');
  $('cineCounter').textContent=items.length+' cards revealed';
  $('cineBest').innerHTML='<span>BEST PULL</span><strong>'+Math.max(...items.map(x=>x.p.ovr))+' OVR</strong>';
  $('reveal').innerHTML=items.map(({p,duplicate},i)=>'<div class="cineResultCard'+(p.ovr===100?' perfectResult':'')+'" style="--resultDelay:'+Math.min(i*.055,.22)+'s">'+(duplicate?'<div class="duplicateWrap">'+card(p)+'<div class="duplicateStamp">DUPLICATE · +1 COIN</div></div>':card(p))+'</div>').join('');
  $('cineSummary').innerHTML='<span><b>'+meta.uniqueCount+'</b> new cards</span><span><b>'+meta.duplicateCount+'</b> duplicates discarded</span><span><b>+'+meta.duplicateCount+'</b> coins</span>';
  colors(pack.accent,pack.secondary);
  $('packContinue').focus({preventScroll:true});
 }
 function start(type,items,meta){
  if(current)return;
  clear();previousFocus=document.activeElement;current={pack:PACKS[type]||PACKS.pro,items,meta,done:false};
  const m=$('packModal');m.classList.add('show');document.body.classList.add('packTheatreOpen');
  $('cinemaPackName').textContent=current.pack.name;
  $('cineResults').classList.add('hidden');$('packStage').classList.remove('hidden');$('cineProgress').classList.remove('hidden');$('packSkip').classList.remove('hidden');
  $('reveal').innerHTML='';$('cineSummary').innerHTML='';
  // Load the authentic card artwork while the wrapper opens, avoiding late image pops.
  if(typeof Image!=='undefined')for(const {p} of items){const img=new Image(),e=editionFor(p);img.src=e?e.art:portraitUrl(p);}
  if(reduced())finish();else{packOpening();$('packSkip').focus({preventScroll:true});}
 }
 function cancel(){
  clear();current=null;$('packModal')?.classList.remove('show');document.body.classList.remove('packTheatreOpen');
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});previousFocus=null;
 }
 window.packCinema={start,skip:finish,cancel,get active(){return !!current},get done(){return !!current?.done}};
 // Keyboard users can skip the reveal or close its summary without touching a mouse.
 document.addEventListener('keydown',e=>{
  if(!current||$('specialBioDialog')?.open)return;
  if(e.key==='Escape'){e.preventDefault();if(current.done)closePack();else finish();}
  if(e.key==='Tab'){
   const controls=[...$('packModal').querySelectorAll('button:not([disabled])')].filter(b=>b.offsetParent!==null);
   if(!controls.length)return;
   if(e.shiftKey&&document.activeElement===controls[0]){e.preventDefault();controls.at(-1).focus()}
   else if(!e.shiftKey&&document.activeElement===controls.at(-1)){e.preventDefault();controls[0].focus()}
  }
 });
})();
