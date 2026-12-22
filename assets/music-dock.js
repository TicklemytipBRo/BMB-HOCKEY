/* Soundtrack artwork dock. Uses public provider metadata; keeps the player mounted. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),dock=$('musicDock'),head=$('musicHeadButton'),body=$('musicDockBody'),image=$('musicCoverImage'),fallback=$('musicCoverFallback'),title=$('musicHeadTitle'),mini=$('musicMiniStatus'),badge=$('musicProviderDot'),picker=$('musicCoverPicker'),tools=$('musicCoverTools'),reset=$('musicCoverReset');
 if(!dock||!head||!body||!image||!fallback||!title||!mini)return;
 const STORE='iceDynasty26_music_covers_v1';let current=null,info=null,requestId=0,metadataController=null,metadataTimer=null;
 const cache=new Map();
 let saved={};try{const p=JSON.parse(localStorage.getItem(STORE)||'{}');if(p&&typeof p==='object'&&!Array.isArray(p))saved=p;}catch(e){}
 function saveArtwork(key,value){
  if(!key)return;
  delete saved[key];if(value)saved[key]=value;
  const keys=Object.keys(saved);while(keys.length>6)delete saved[keys.shift()];
  try{localStorage.setItem(STORE,JSON.stringify(saved));}catch(e){}
 }
 const kindName=k=>({album:'Album',playlist:'Playlist',track:'Track',song:'Song',artist:'Artist',show:'Show',episode:'Episode'}[k]||'Soundtrack');
 function describe(raw){
  try{
   const u=new URL(String(raw||'').trim());if(u.protocol!=='https:'&&u.protocol!=='http:')return null;
   const bits=u.pathname.split('/').filter(Boolean);
   if(u.hostname==='open.spotify.com'){
    while(bits[0]?.startsWith('intl-')||bits[0]==='embed')bits.shift();
    const [kind,id]=bits;if(!['playlist','album','track','artist','show','episode'].includes(kind)||!/^[A-Za-z0-9]+$/.test(id||''))return null;
    const canonical='https://open.spotify.com/'+kind+'/'+id;
    return {service:'spotify',kind,id,key:canonical,canonical,title:'Spotify '+kindName(kind),embed:'https://open.spotify.com/embed/'+kind+'/'+id+'?utm_source=generator&theme=0'};
   }
   if(['music.apple.com','embed.music.apple.com'].includes(u.hostname)){
    const i=bits.findIndex(b=>['playlist','album','song'].includes(b));if(i<0||!bits[i+2])return null;
    const kind=bits[i],id=bits[i+2],country=/^[a-z]{2}$/i.test(bits[0])?bits[0].toLowerCase():'us';
    if(!/^[A-Za-z0-9._-]+$/.test(id))return null;
    let friendly=bits[i+1]||kindName(kind);try{friendly=decodeURIComponent(friendly).replace(/-+/g,' ').trim()}catch(e){}
    const canonical='https://music.apple.com'+u.pathname,embed=new URL(canonical);const songId=u.searchParams.get('i');
    if(songId&&/^\d+$/.test(songId))embed.searchParams.set('i',songId);embed.hostname='embed.music.apple.com';embed.searchParams.set('theme','dark');
    return {service:'apple',kind,id,country,key:canonical+(songId?'?i='+songId:''),canonical,title:friendly||'Apple Music '+kindName(kind),embed:embed.toString()};
   }
  }catch(e){}
  return null;
 }
 function safeArt(value,service){
  try{const u=new URL(value);if(u.protocol!=='https:')return '';const host=u.hostname;
   if(service==='spotify'&&(host.endsWith('.scdn.co')||host.endsWith('.spotifycdn.com')||host.endsWith('.spotifycdn.net')||host==='i.scdn.co'))return u.href;
   if(service==='apple'&&(host.endsWith('.mzstatic.com')||host==='mzstatic.com'))return u.href;
  }catch(e){}
  return '';
 }
 function isCustom(s){return typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)&&s.length<450000;}
 function setCollapsed(value,focus=false){
  const collapsed=!!value;dock.classList.toggle('collapsed',collapsed);head.setAttribute('aria-expanded',String(!collapsed));body.inert=collapsed;body.setAttribute('aria-hidden',String(collapsed));if(focus)head.focus({preventScroll:true});
  head.setAttribute('aria-label',(collapsed?'Open soundtrack: ':'Minimize soundtrack: ')+(info?.title||current?.title||'Game soundtrack'));head.title=(collapsed?'Open soundtrack · ':'Minimize · ')+(info?.title||current?.title||'Game soundtrack');
 }
 toggleMusicDock=function(){setCollapsed(!dock.classList.contains('collapsed'));};
 document.addEventListener('pointerdown',event=>{if(!dock.classList.contains('collapsed')&&!dock.contains(event.target))setCollapsed(true);},true);
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!dock.classList.contains('collapsed')&&!window.packCinema?.active)setCollapsed(true,true);});
 function paint(){
  const src=current&&(isCustom(saved[current.key]?.custom)?saved[current.key].custom:info?.art)||'';
  const name=info?.title||current?.title||'Game soundtrack',service=current?.service||state.musicService||'spotify';dock.dataset.service=service;dock.classList.toggle('has-music',!!current);
  fallback.className='musicCoverFallback '+(current?.kind==='album'?'is-disc':current?.kind==='playlist'?'is-list':'is-track');
  title.textContent=name;mini.textContent=current?(service==='apple'?'APPLE MUSIC':'SPOTIFY')+' · '+kindName(current.kind).toUpperCase():service==='apple'?'APPLE MUSIC':'SPOTIFY';
  head.title=(dock.classList.contains('collapsed')?'Open soundtrack · ':'Minimize · ')+name;head.setAttribute('aria-label',(dock.classList.contains('collapsed')?'Open soundtrack: ':'Minimize soundtrack: ')+name);badge.textContent=service==='apple'?'A':'S';
  if(src){if(image.getAttribute('src')!==src){image.hidden=true;image.setAttribute('src',src);}}else{image.hidden=true;image.removeAttribute('src');}
  if(tools)tools.hidden=!current;
  if(reset)reset.hidden=!current||!isCustom(saved[current.key]?.custom);
  const coverLabel=$('musicCoverLabel');if(coverLabel)coverLabel.textContent=src?(isCustom(saved[current?.key]?.custom)?'Custom cover':'Original cover'):'Cover unavailable · add your own';
 }
 image.addEventListener('load',()=>{if(image.getAttribute('src'))image.hidden=false;});
 image.addEventListener('error',()=>{image.hidden=true;if($('musicCoverLabel'))$('musicCoverLabel').textContent='Cover unavailable · add your own';});
 async function metadata(desc,ticket){
  if(!desc)return;
  if(metadataController)metadataController.abort();if(metadataTimer)clearTimeout(metadataTimer);
  const controller=new AbortController();metadataController=controller;metadataTimer=setTimeout(()=>controller.abort(),5500);
  let output={title:desc.title,art:''};
  try{
   if(desc.service==='spotify'){
    const u='https://open.spotify.com/oembed?url='+encodeURIComponent(desc.canonical);
    const res=await fetch(u,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!res.ok)throw Error('metadata unavailable');
    const data=await res.json();output={title:typeof data.title==='string'?data.title.slice(0,200):desc.title,art:safeArt(data.thumbnail_url,'spotify')};
   }else if((desc.kind==='album'||desc.kind==='song')&&/^\d+$/.test(desc.id)){
    const res=await fetch('https://itunes.apple.com/lookup?id='+encodeURIComponent(desc.id)+'&country='+encodeURIComponent(desc.country),{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('metadata unavailable');
    const data=await res.json(),result=data.results?.find(x=>String(x.collectionId||x.trackId)===desc.id)||data.results?.find(x=>x.artworkUrl100);
    if(result){output.title=String(result.collectionName||result.trackName||desc.title).slice(0,200);output.art=safeArt(result.artworkUrl100||result.artworkUrl60,'apple');}
   }
  }catch(e){}finally{if(metadataController===controller){clearTimeout(metadataTimer);metadataController=null;metadataTimer=null;}}
  if(ticket!==requestId||current?.key!==desc.key)return;
  info=output;cache.set(desc.key,output);
  if(output.art){const existing=saved[desc.key]||{};saveArtwork(desc.key,{...existing,title:output.title,art:output.art});}
  paint();
 }
 function updateCover(desc){
  const key=desc?.key||null;if(key===current?.key&&current){current=desc;paint();return;}
  if(!desc&&!current){paint();return;}
  requestId++;if(metadataController)metadataController.abort();if(metadataTimer)clearTimeout(metadataTimer);current=desc;
  if(!desc){info=null;paint();return;}
  const stored=saved[desc.key];info=cache.get(desc.key)||{title:typeof stored?.title==='string'?stored.title:desc.title,art:safeArt(stored?.art,desc.service)};
  paint();
  if(!info.art&&!cache.has(desc.key))metadata(desc,requestId);
 }
 // Replace the last legacy renderer: only create a new iframe if the actual link changes.
 renderMusicDock=function(){
  ensureV6UI();
  const input=$('musicUrl'),player=$('musicPlayer'),status=$('musicStatus');if(!input||!player||!status)return;
  const selected=state.musicService==='apple'?'apple':'spotify';
  $('spotifyServiceBtn')?.classList.toggle('active',selected==='spotify');$('appleServiceBtn')?.classList.toggle('active',selected==='apple');
  input.placeholder=selected==='apple'?'Paste Apple Music playlist / album / song link…':'Paste Spotify playlist / album / track link…';
  const raw=state.musicUrl||'',desc=describe(raw);input.value=desc&&desc.service===selected?raw:'';
  $('musicEmbedHint')?.remove();
  if(!desc){
   if(player.querySelector('iframe'))player.replaceChildren();player.dataset.embed='';
   status.textContent=raw?'That link format is not supported. Use a normal Apple Music or Spotify share link.':'Paste a public '+(selected==='apple'?'Apple Music':'Spotify')+' share link to play music.';
   updateCover(null);return;
  }
  let f=player.querySelector('iframe');
  if(!f||f.getAttribute('src')!==desc.embed){
   f=document.createElement('iframe');f.src=desc.embed;f.loading='eager';f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write';f.setAttribute('allowfullscreen','');f.referrerPolicy='strict-origin-when-cross-origin';f.title=desc.service==='apple'?'Apple Music player':'Spotify player';if(desc.service==='apple')f.className='appleEmbed';player.replaceChildren(f);
  }
  f.loading='eager';player.dataset.embed=desc.embed;
  status.textContent=desc.service==='apple'?'Apple Music is embedded. Full playback may depend on your subscription and browser permissions.':'Spotify is embedded inside the game.';
  if(desc.service==='apple')player.insertAdjacentHTML('afterend','<div id="musicEmbedHint" class="musicHint">Private Apple Music playlists may require authorization. If artwork cannot be retrieved, choose your own cover below.</div>');
  updateCover(desc);
 };
 setMusicService=function(service){state.musicService=service==='apple'?'apple':'spotify';writeCurrentSlot(true);renderMusicDock();};
 loadMusicLink=function(){
  const raw=$('musicUrl')?.value.trim()||'',desc=describe(raw);
  if(!desc){toast('Paste a valid Spotify or Apple Music share link.');return;}
  state.musicService=desc.service;state.musicUrl=raw;writeCurrentSlot(true);renderMusicDock();toast((desc.service==='apple'?'Apple Music':'Spotify')+' loaded in-game.');
 };
 clearMusicLink=function(){state.musicUrl='';writeCurrentSlot(true);renderMusicDock();toast('Music cleared.');};
 saveAppleMusic=loadMusicLink;clearAppleMusic=clearMusicLink;
 $('musicUrl')?.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();loadMusicLink();}});
 // Optional local cover, especially useful for private or Apple Music playlists.
 $('musicCoverChoose')?.addEventListener('click',()=>picker?.click());
 picker?.addEventListener('change',()=>{
  const file=picker.files?.[0],key=current?.key;picker.value='';if(!file||!key)return;
  if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>12000000){toast('Choose a JPG, PNG, WebP or GIF under 12 MB.');return;}
  const reader=new FileReader();reader.onload=()=>{const photo=new Image();photo.onload=()=>{
   if(current?.key!==key)return;
   try{const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d'),n=Math.min(photo.naturalWidth,photo.naturalHeight);if(!n)throw Error();
    c.fillStyle='#10192a';c.fillRect(0,0,256,256);c.drawImage(photo,(photo.naturalWidth-n)/2,(photo.naturalHeight-n)/2,n,n,0,0,256,256);const custom=canvas.toDataURL('image/jpeg',.85);
    saveArtwork(key,{...saved[key],custom});paint();toast('Soundtrack cover updated.');
   }catch(e){toast('Unable to use that image.');}
  };photo.onerror=()=>toast('Unable to read that image.');photo.src=reader.result;};reader.onerror=()=>toast('Unable to read that image.');reader.readAsDataURL(file);
 });
 reset?.addEventListener('click',()=>{if(!current)return;const entry={...saved[current.key]};delete entry.custom;saveArtwork(current.key,entry);paint();});
 renderMusicDock();setCollapsed(dock.classList.contains('collapsed'));
})();
