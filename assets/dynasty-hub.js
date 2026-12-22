/* Dynasty Hub — session-local franchise systems; all currency is fictional game coins. */
(function(){
'use strict';
const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nfmt=n=>Math.round(n||0).toLocaleString(), key=p=>p?.id?'id:'+p.id:'name:'+String(p?.name||'').toLowerCase(), ck=p=>collectibleIdentity(p), rand=a=>a[Math.floor(Math.random()*a.length)], lim=(v,a,b)=>Math.min(b,Math.max(a,v));
const originalTeams=Object.keys(TEAMS);
const COACHES={
 balanced:{label:'Balanced',desc:'Reliable systems · +1 team power',power:1,growth:0,recovery:0},
 offense:{label:'Rush Offense',desc:'Attack-minded tactics · +2.5 team power',power:2.5,growth:0,recovery:0},
 defense:{label:'Defensive Structure',desc:'Lower opponent scoring · +2 defense power',power:2,growth:0,recovery:0},
 development:{label:'Prospect Mentor',desc:'Rookies gain an extra 2 OVR at offseason',power:.5,growth:2,recovery:0},
 recovery:{label:'Recovery Specialist',desc:'Two fewer games missed per new club injury',power:.75,growth:0,recovery:2}
};
const SETS=[
 {id:'edm-duo',title:'Edmonton Dynamic Duo',names:['Connor McDavid','Leon Draisaitl'],coins:800,reward:'Connor McDavid',edition:'Duo Collection'},
 {id:'tampa-trio',title:'Bolts of Lightning',names:['Nikita Kucherov','Andrei Vasilevskiy','Brayden Point'],coins:1000,reward:'Nikita Kucherov',edition:'Lightning Collection'},
 {id:'crease',title:'Crease Guardians',names:['Connor Hellebuyck','Igor Shesterkin','Jake Oettinger','Linus Ullmark'],coins:1400,reward:'Jake Oettinger',edition:'Crease Collection'},
 {id:'canada',title:'Canadian Superstars',names:['Sidney Crosby','Connor McDavid','Nathan MacKinnon'],coins:1200,reward:'Sidney Crosby',edition:'Canada Collection'}
];
const COMBOS=[
 {title:'Edmonton Dynamic Duo',names:['Connor McDavid','Leon Draisaitl'],bonus:9},
 {title:'Tampa Bay Connection',names:['Nikita Kucherov','Andrei Vasilevskiy'],bonus:7},
 {title:'Canadian Superstars',names:['Sidney Crosby','Connor McDavid','Nathan MacKinnon'],bonus:10},
 {title:'Colorado Connection',names:['Nathan MacKinnon','Cale Makar'],bonus:7},
 {title:'Boston Finishing Touch',names:['David Pastrnak','Charlie McAvoy'],bonus:6}
];
const FANTASY=[
 {id:'budget',title:'Underdog Hockey',desc:'Win 3 regular-season games with every dressed player rated 80 or less.',goal:3,coins:700},
 {id:'defense',title:'Blue-Line Offense',desc:'Score 10 regular-season goals with defensemen.',goal:10,coins:550},
 {id:'shutout',title:'The Brick Wall',desc:'Record 2 regular-season shutouts.',goal:2,coins:600},
 {id:'rival',title:'Rivalry King',desc:'Win 3 regular-season rivalry games.',goal:3,coins:750},
 {id:'goals',title:'Goal Show',desc:'Score 25 regular-season goals.',goal:25,coins:500}
];
// Selected era stars from NHL historical team features. Ratings and roster depth are game-designed;
// these are exhibition opponents, not a claim to reproduce full historical rosters.
const HISTORIC=[
 {name:'1984–85 Edmonton Oilers',abbr:'EDM',power:96,stars:[['Wayne Gretzky','C',99],['Jari Kurri','RW',97],['Mark Messier','C',96],['Paul Coffey','D',97],['Kevin Lowe','D',90],['Glenn Anderson','RW',92],['Grant Fuhr','G',95],['Andy Moog','G',90]],source:'https://www.nhl.com/news/1985-edmonton-oilers-greatest-nhl-teams-289776318'},
 {name:'1976–77 Montréal Canadiens',abbr:'MTL',power:96,stars:[['Guy Lafleur','RW',98],['Steve Shutt','LW',95],['Jacques Lemaire','C',93],['Yvan Cournoyer','RW',91],['Bob Gainey','LW',90],['Larry Robinson','D',97],['Guy Lapointe','D',94],['Serge Savard','D',94],['Ken Dryden','G',98]],source:'https://www.nhl.com/news/1977-canadiens-greatest-nhl-teams-289745814'},
 {name:'1991–92 Pittsburgh Penguins',abbr:'PIT',power:94,stars:[['Mario Lemieux','C',99],['Jaromir Jagr','RW',96],['Kevin Stevens','LW',93],['Ron Francis','C',94],['Joe Mullen','RW',91],['Larry Murphy','D',94],['Tom Barrasso','G',94]],source:'https://www.nhl.com/news/1992-pittsburgh-penguins-greatest-nhl-teams-289745700'},
 {name:'2001–02 Detroit Red Wings',abbr:'DET',power:95,stars:[['Steve Yzerman','C',96],['Sergei Fedorov','C',96],['Brett Hull','RW',95],['Brendan Shanahan','LW',94],['Luc Robitaille','LW',93],['Igor Larionov','C',90],['Pavel Datsyuk','C',86],['Nicklas Lidstrom','D',98],['Chris Chelios','D',94],['Steve Duchesne','D',86],['Dominik Hasek','G',98]],source:'https://www.nhl.com/news/2002-detroit-red-wings-greatest-nhl-teams-289645006'}
];
let page='overview', query='',posFilter='', marketSort='ovr', tradeTarget='', tradeOutgoing='';
function fresh(){return {clock:0,coach:{type:'balanced',name:'Head Coach'},market:{listings:[],sales:[],bids:[],round:0,report:[]},moves:{},trades:[],injuries:[],retired:{},hall:[],career:{},season:{},playoff:{},records:[],banners:[],rewards:[],claimed:{},fantasy:{budget:0,defense:0,shutout:0,rival:0,goals:0},seasonUpgrades:[],expansion:null,historicWins:{},lastMvp:null,tradeOffers:[],lastTradeRefresh:-1,yearArchived:0,seasonClub:null};}
function d(){return state.dynasty||(state.dynasty=fresh());}
function init(){d();query='';posFilter='';tradeTarget='';tradeOutgoing='';page='overview';}
function beforeReset(){for(const team of Object.keys(TEAMS))if(!originalTeams.includes(team))delete TEAMS[team];delete TEAMCOLORS.EXP;delete TEAMTHEMES.EXP;delete FULL_TEAM_NAMES.EXP;page='overview';}
const currentCoach=()=>COACHES[d().coach.type]||COACHES.balanced;
function retired(p){return !!d().retired[key(p)];}
function injured(p,team=state.userTeam){return d().injuries.some(i=>i.team===team&&i.key===key(p)&&i.until>d().clock);}
function available(p,team=state.userTeam){return !!p&&!retired(p)&&!injured(p,team);}
function hist(team){return HISTORIC.find(h=>h.name===team);}
function abbr(team){return hist(team)?.abbr||TEAMS[team]||'NHL';}
function rosterOf(team,includeInjured=false){
 const h=hist(team);if(h)return h.stars.map(([name,pos,ovr])=>({name,pos,ovr,team:h.abbr,historical:true}));
 if(TEAMS[team]==='EXP')return (state.userTeam===team?state.collection:[]).filter(p=>!retired(p)&&(includeInjured||available(p,team)));
 return PLAYERS.filter(p=>(d().moves[key(p)]||p.team)===TEAMS[team]&&!retired(p)&&(includeInjured||available(p,team))).map(p=>d().moves[key(p)]?{...p,team:d().moves[key(p)]}:p);
}
function activeRoster(){return (state.roster||[]).filter(p=>available(p,state.userTeam));}
function combinations(){const names=new Set(activeRoster().map(p=>p.name));return COMBOS.map(c=>({...c,active:c.names.every(n=>names.has(n))}));}
function comboScore(){return Math.min(20,combinations().filter(c=>c.active).reduce((n,c)=>n+c.bonus,0));}
function addCard(base,extra={}){const p={...base,...extra,_cid:uid()};if(state.collection.some(x=>ck(x)===ck(p)))return null;state.collection.push(p);return p;}
function basePlayer(name){return PLAYERS.find(p=>p.name===name)||state.collection.find(p=>p.name===name);}
function ownedName(name){return state.collection.some(p=>p.name===name);}
function note(msg){d().market.report.unshift(msg);d().market.report=d().market.report.slice(0,12);}
function refresh(){save();if($('dynasty')?.classList.contains('active'))render();}
function go(tab){page=tab;render();}
const market=d0=>d0.market;
function value(p){if(p.ovr===0)return 70;const rating=lim(p.ovr,60,100);let v=Math.round(120+Math.pow(Math.max(0,rating-66),2.15)*1.3);if(p.editionId)v=Math.round(v*1.6);if(p.earnedEdition)v=Math.round(v*1.27);return Math.max(90,v);}
function genListings(){
 const m=market(d());const candidates=PLAYERS.filter(p=>!retired(p)&&!state.collection.some(x=>ck(x)===ck(p)));
 const groups=['C','LW','RW','D','G'];const chosen=new Set();let rows=[];
 for(let i=0;i<20;i++){
  let g=groups[i%groups.length],pool=candidates.filter(p=>p.pos===g&&!chosen.has(key(p))&&(i<5?p.ovr>=85:p.ovr>=68));
  if(!pool.length)pool=candidates.filter(p=>!chosen.has(key(p)));if(!pool.length)break;
  let p=rand(pool);chosen.add(key(p));const v=value(p),buy=Math.round(v*(.96+Math.random()*.15)/10)*10;
  rows.push({id:uid(),p:{...p},buy:Math.max(90,buy),bid:Math.max(60,Math.round(buy*.72/10)*10),rival:Math.round(buy*(.65+Math.random()*.24)/10)*10});
 }
 m.listings=rows;m.round++;
}
function ensureMarket(){if(!market(d()).round)genListings();}
function canPay(n){return Number.isFinite(n)&&n>=0&&state.coins>=n;}
function listing(id){return market(d()).listings.find(l=>l.id===id);}
function hasCard(p){return state.collection.some(x=>ck(x)===ck(p));}
function buy(id){
 ensureMarket();const m=market(d()),l=listing(id);if(!l||m.bids.some(b=>b.id===id)||hasCard(l.p)||retired(l.p))return toast('That listing is unavailable.');
 if(!canPay(l.buy))return toast('Not enough coins.');state.coins-=l.buy;addCard(l.p);m.listings=m.listings.filter(x=>x.id!==id);note('Purchased '+l.p.name+' for '+nfmt(l.buy)+' coins.');refresh();toast(l.p.name+' joined your club.');
}
function bid(id){
 const m=market(d()),l=listing(id);if(!l||m.bids.some(b=>b.id===id)||hasCard(l.p)||retired(l.p))return toast('That auction is unavailable.');
 const input=$('dybid-'+id),amount=Number(input?.value||l.bid);
 if(!Number.isInteger(amount)||amount<l.bid||amount>l.buy||!canPay(amount))return toast('Enter a valid bid between the opening price and buyout, within your coins.');
 state.coins-=amount;m.bids.push({id,amount,p:{...l.p},rival:l.rival});note('Bid placed for '+l.p.name+'. Resolves next market day.');refresh();
}
const group=p=>['LW','RW'].includes(p.pos)?'W':p.pos;
function removeAllowed(p,replacement=null){
 if(!p)return false;
 // Maintain a full positional starter core, counting alternate editions of the same athlete only once.
 const after=state.collection.filter(x=>x._cid!==p._cid&&available(x,state.userTeam));
 if(replacement)after.push(replacement);
 const need={C:4,W:8,D:6,G:2};
 for(const g of Object.keys(need)){const count=new Set(after.filter(x=>group(x)===g).map(key)).size;if(count<need[g]&&group(p)===g&&!retired(p))return false;}
 return true;
}
function removeCard(p){state.collection=state.collection.filter(x=>x._cid!==p._cid);Object.keys(state.lineupSlots).forEach(slot=>{if(state.lineupSlots[slot]===p._cid)delete state.lineupSlots[slot]});syncRosterFromLineup();}
function sell(cid,instant=false){
 const p=playerByCid(cid);if(!p||retired(p)||!removeAllowed(p))return toast('Keep enough healthy cards to fill your lineup before selling this player.');
 const v=value(p),entered=Number($('dysell-'+cid)?.value||Math.round(v*.95)),price=instant?Math.max(20,Math.round(v*.55)):entered;
 if(!Number.isInteger(price)||price<Math.round(v*.45)||price>Math.round(v*1.5))return toast('Choose a price within the displayed range.');
 removeCard(p);if(instant){state.coins+=price;note('Quick-sold '+p.name+' for '+nfmt(price)+' coins.');}
 else{market(d()).sales.push({id:uid(),p:{...p},price,listed:d().clock,v});note('Listed '+p.name+' for '+nfmt(price)+' coins.');}
 buildOwnedLineup();refresh();toast(instant?'Card sold.':'Auction listed. Check the market next game day.');
}
function cancelSale(id){const m=market(d()),sale=m.sales.find(s=>s.id===id);if(!sale)return;if(hasCard(sale.p)){toast('You already own this card. Its auction must settle first.');return;}m.sales=m.sales.filter(s=>s.id!==id);state.collection.push(sale.p);refresh();}
function settleMarket(){
 const m=market(d());if(!m.round&&!m.sales.length&&!m.bids.length)return;
 for(const b of m.bids){if(b.amount>=b.rival&&!hasCard(b.p)&&!retired(b.p)){addCard(b.p);note('Auction won: '+b.p.name+' ('+nfmt(b.amount)+' coins).');}
 else{state.coins+=b.amount;note('Auction unsuccessful: '+b.p.name+' — bid refunded.');}}
 m.bids=[];
 m.sales=m.sales.filter(sale=>{const age=d().clock-sale.listed;const chance=sale.price<=sale.v*.85?1:sale.price<=sale.v? .85:sale.price<=sale.v*1.15?.55:.30;if(age>=1&&Math.random()<chance){state.coins+=sale.price;note('Auction sold: '+sale.p.name+' for '+nfmt(sale.price)+' coins.');return false;}return true;});
 genListings();
}
function refreshMarket(){ensureMarket();if(market(d()).bids.length||market(d()).sales.length)return toast('Pending auctions settle on the next simulated game day.');if(!canPay(75))return toast('Market refresh costs 75 coins.');state.coins-=75;genListings();refresh();}
function tick(){d().clock++;for(const i of d().injuries.filter(x=>x.until<=d().clock))addNews('injury',i.player+' returns to action',i.team+' clears the player to return.','RECOVERY');d().injuries=d().injuries.filter(i=>i.until>d().clock);state.injuries=d().injuries;settleMarket();}
function harm(p,team,days){if(!p||p.reserve||retired(p)||injured(p,team))return false;const miss=Math.max(1,days-(team===state.userTeam?currentCoach().recovery:0));d().injuries.push({key:key(p),player:p.name,team,until:d().clock+miss+1});state.injuries=d().injuries;addNews('injury',p.name+' sidelined',team+' expects '+miss+' game'+(miss===1?'':'s')+' missed.','MEDICAL');return true;}
function deadlineOpen(){return state.phase==='regular'&&state.seasonGames<=61;}
function leagueTransactions(){
 const teams=Object.keys(TEAMS).filter(t=>TEAMS[t]!=='EXP'&&t!==state.userTeam);
 if(Math.random()<.40){const team=rand(teams),p=rand(rosterOf(team));if(p)harm(p,team,1+Math.floor(Math.random()*6));}
 if(Math.random()<.13){const p=rand(activeRoster());if(p)harm(p,state.userTeam,2+Math.floor(Math.random()*7));}
 if(deadlineOpen()&&(state.seasonDay===1||Math.random()<(state.seasonGames>=54?.32:.10))){
  const a=rand(teams),b=rand(teams.filter(t=>t!==a));const pa=rand(rosterOf(a).filter(p=>p.pos!=='G')),pb=pa&&rand(rosterOf(b).filter(p=>p.pos===pa.pos&&Math.abs(pa.ovr-p.ovr)<=9));
  if(pa&&pb){d().moves[key(pa)]=TEAMS[b];d().moves[key(pb)]=TEAMS[a];d().trades.unshift({year:state.year,day:state.seasonGames,desc:a+' receives '+pb.name+'; '+b+' receives '+pa.name+'.'});addNews('trade',a+' and '+b+' make a trade',pb.name+' moves to '+a+'; '+pa.name+' moves to '+b+'.','TRADE WIRE');}
 }
 if(state.seasonGames===62)addNews('league','Trade deadline passed','Player trade offers are closed until the next regular season.','TRADE DEADLINE');
}
function makeTradeOffers(){const q=d();if(q.lastTradeRefresh===state.seasonGames&&q.tradeOffers.length)return;const pool=PLAYERS.filter(p=>p.team!==TEAMS[state.userTeam]&&!retired(p)&&!hasCard(p)&&p.ovr>=76);
 q.tradeOffers=shuffle([...pool]).slice(0,12).map(p=>({id:uid(),p:{...p}}));q.lastTradeRefresh=state.seasonGames;
}
function trade(id,cid){
 if(!state.userTeam)return toast('Choose a franchise first.');if(!deadlineOpen())return toast('The trade deadline is closed.');
 const l=d().tradeOffers.find(x=>x.id===id),p=playerByCid(cid);if(!l||!p||retired(p)||retired(l.p)||hasCard(l.p)||!removeAllowed(p,l.p))return toast('Choose an eligible outgoing player and an available target. Keep lineup depth.');
 // Comparable card value, with a coin top-up for upgrades. Selling high value via trade returns no coins.
 const topup=Math.max(0,Math.round(value(l.p)-value(p)*.9));if(!canPay(topup))return toast('Trade needs '+nfmt(topup)+' additional coins.');
 state.coins-=topup;removeCard(p);addCard(l.p);d().tradeOffers=d().tradeOffers.filter(x=>x.id!==id);tradeTarget='';tradeOutgoing='';
 const detail=state.userTeam+' acquires '+l.p.name+' for '+p.name+(topup?' + '+nfmt(topup)+' coins':'')+'.';d().trades.unshift({year:state.year,day:state.seasonGames,desc:detail});
 addNews('trade','Franchise trade completed',detail,'TRADE WIRE');buildOwnedLineup();refresh();toast(l.p.name+' acquired.');
}
function setCoach(type){if(!COACHES[type])return;d().coach.type=type;refresh();}
function nameCoach(){const v=String($('dyCoachName')?.value||'').trim().slice(0,28);if(v){d().coach.name=v;refresh();}}
function gpRow(p){return {name:p.name,pos:p.pos,id:p.id,team:p.team,age:p.age??null,ovr:p.ovr||0,gp:0,g:0,a:0,shots:0,pim:0,saves:0,ga:0,w:0,so:0,playoffGP:0};}
const fields=['gp','g','a','shots','pim','saves','ga','w','so','playoffGP'];
function addStat(obj,k,r){const dest=obj[k]||(obj[k]=gpRow(r));fields.forEach(f=>dest[f]=(dest[f]||0)+(r[f]||0));dest.ovr=Math.max(dest.ovr||0,r.ovr||0);}
function gameStats(g,side){
 const lineup=g.gamecastRoster?.[side]||[],team=side===0?g.home:g.away,opp=side===0?g.away:g.home;const map=new Map();
 lineup.filter(p=>!p.reserve).forEach(p=>map.set(p.name,gpRow(p)));
 const find=n=>map.get(n);
 for(const e of g.events||[]){
  if(e.team===team){let p=find(e.primary);if(e.type==='goal'){if(p){p.g++;p.shots++;}for(const an of e.assists||[]){const a=find(an);if(a)a.a++;}}
   else if(e.type==='save'&&p)p.saves++;
   else if(e.type==='penalty'&&p)p.pim+=e.penaltyMinutes||2;
  }else if(e.team===opp){if(e.type==='save'){const p=find(e.secondary);if(p)p.shots++;}if(e.type==='goal'){const q=find(e.goalie);if(q)q.ga++;}}
 }
 const won=side===0?g.hg>g.ag:g.ag>g.hg,against=side===0?g.ag:g.hg;const goalies=[...map.values()].filter(p=>p.pos==='G'&&(p.saves+p.ga)>0).sort((a,b)=>b.saves+b.ga-a.saves-a.ga);
 for(const r of map.values()){r.gp=r.pos==='G'?Number(r.saves+r.ga>0):1;if(g.competition==='playoffs')r.playoffGP=r.gp;}
 if(won&&goalies.length){goalies[0].w=1;if(against===0)goalies[0].so=1;}
 return [...map.values()].filter(r=>r.gp>0);
}
function earned(base,title,id,rating,why){if(!base)return;const q=d();if(q.rewards.some(r=>r.id===id)||state.collection.some(p=>p.earnedEdition?.id===id))return;const p={...base,ovr:lim(rating,0,99),special:true,earnedEdition:{title,id,why}};delete p.editionId;delete p.cardChemistry;delete p._cid;q.rewards.unshift({id,p,why,claimed:false});}
function claimReward(id){const r=d().rewards.find(x=>x.id===id);if(!r||r.claimed)return;if(!addCard(r.p)){r.claimed=true;refresh();return;}r.claimed=true;refresh();toast(r.p.name+' '+r.p.earnedEdition.title+' added!');}
function awardMilestones(rows,won,against){
 const q=d();for(const r of rows){const k=key(r),s=q.season[k],base=state.collection.find(p=>key(p)===k&&!p.editionId&&!p.earnedEdition)||basePlayer(r.name)||r;
  if(r.g>=2||(r.pos==='G'&&r.saves>=24&&against===0)){earned(base,'Moments','moment:'+state.year+':'+k,Math.max(base.ovr+3,84),r.name+' delivered a standout simulated performance.');}
  if(s&&(s.g>=20||s.a>=30||s.w>=20||s.so>=5)){earned(base,'Milestones','milestone:'+state.year+':'+k,Math.max(base.ovr+4,88),r.name+' reached a season milestone.');}
 }
}
function recordUser(g,post=false){
 if(!g||g.userDynastyRecorded)return;const side=g.home===state.userTeam?0:g.away===state.userTeam?1:-1;if(side<0)return;g.userDynastyRecorded=true;
 const q=d(),rows=gameStats(g,side),won=side===0?g.hg>g.ag:g.ag>g.hg,against=side===0?g.ag:g.hg,goals=side===0?g.hg:g.ag;const opp=side===0?g.away:g.home;
 q.seasonClub=state.userTeam;rows.forEach(r=>{addStat(q.career,key(r),r);if(!post)addStat(q.season,key(r),r)});
 if(!post){const roster=g.gamecastRoster?.[side]||[];if(won&&roster.every(p=>p.ovr<=80))q.fantasy.budget++;q.fantasy.defense+=rows.filter(p=>p.pos==='D').reduce((a,p)=>a+p.g,0);if(won&&against===0)q.fantasy.shutout++;if(won&&opp===state.clubPulse.rival)q.fantasy.rival++;q.fantasy.goals+=goals;
 awardMilestones(rows,won,against);updateClubPulseFromGameV6(g);state.coins+=won?90:40;}
 else{state.coins+=won?125:50;awardMilestones(rows,won,against);}
}
function regularDay(g,games){recordUser(g,false);leagueTransactions();}
function recordPlayoff(g){if(!g.events||!g.gamecastRoster)g.events=buildGameEvents(g);for(const side of [0,1]){const team=side===0?g.home:g.away;for(const row of gameStats(g,side)){addStat(d().playoff,team+'|'+key(row),row);}}recordUser(g,true);
 if(g.home!==state.userTeam&&g.away!==state.userTeam){delete g.events;delete g.gamecastRoster;}
}
function championship(champ){const q=d();if(q.banners.some(x=>x.year===state.year))return;const list=Object.entries(q.playoff).filter(([k])=>k.startsWith(champ+'|')).map(([,r])=>r).sort((a,b)=>mvpScore(b)-mvpScore(a));
 const mvp=list[0];q.lastMvp=mvp?{name:mvp.name,team:champ,year:state.year,g:mvp.g,a:mvp.a,saves:mvp.saves,w:mvp.w}:null;
 q.banners.push({team:champ,year:state.year,mvp:mvp?.name||'—'});
 if(mvp){const trophy=state.awards.find(x=>x.name==='Conn Smythe Trophy');if(trophy){trophy.winner=mvp.name;trophy.note='Simulated playoff MVP • '+champ;}
 if(champ===state.userTeam){const base=state.collection.find(p=>key(p)===key(mvp))||basePlayer(mvp.name)||mvp;earned(base,'Playoff MVP','mvp:'+state.year+':'+key(mvp),Math.max(base.ovr+6,92),'Year '+state.year+' Stanley Cup playoff MVP.');}}
 if(champ===state.userTeam){state.coins+=1800;addNews('league','Championship banner earned',champ+' earn a Year '+state.year+' banner and 1,800 coins.','STANLEY CUP');}
}
function mvpScore(p){return p.pos==='G'?(p.w*2.3+p.so*3+(p.saves-p.ga*3)*.018):(p.g*1.25+p.a);}
function retirementAge(p){return p.draftedYear?(p.age||18):(p.age||24)+state.year-1;}
function retire(p,manual=false){
 if(!p||retired(p))return false;const age=retirementAge(p);if(manual&&(age<35||state.phase!=='offseason'))return false;
 const q=d(),k=key(p),r=q.career[k]||gpRow(p);q.retired[k]={name:p.name,year:state.year,age};q.hall.push({...r,age,year:state.year,ovr:p.ovr,team:state.userTeam});addNews('league',p.name+' announces retirement','Career archived in your franchise Hall of Fame.','RETIREMENT');return true;
}
function retireManual(cid){const p=playerByCid(cid);if(!p||!retire(p,true))return toast('Veterans aged 35+ may retire in the offseason.');buildOwnedLineup();refresh();}
function offseason(){
 const q=d();if(q.yearArchived===state.year)return;q.yearArchived=state.year;
 const record=state.teams[state.userTeam];if(record)q.records.push({year:state.year,team:state.userTeam,...record,cup:state.playoffs?.champion===state.userTeam});
 const seen=new Set(),coach=currentCoach();q.seasonUpgrades=[];
 for(const p of state.collection){const k=key(p);if(retired(p)||seen.has(k))continue;seen.add(k);const cards=state.collection.filter(x=>key(x)===k),age=retirementAge(p),r=q.season[k];
  if(age>=36&&(age>=42||Math.random()<Math.min(.55,.10+(age-36)*.075))){retire(p);continue;}
  for(const card of cards){if(card.editionId||card.earnedEdition)continue;let change=0,before=card.ovr;
   if(card.draftedYear){if(card.draftedYear<state.year){change=Math.min(Math.max(0,(card.potential||88)-card.ovr),1+Math.floor(Math.random()*3)+coach.growth+(r?.gp>=30?1:0));card.age=(card.age||18)+1;}}
   else if(r&&r.gp>=15){const rate=card.pos==='G'?r.w/Math.max(1,r.gp):(r.g+r.a)/Math.max(1,r.gp);change=rate>=.75?3:rate>=.40?2:rate>=.22?1:0; if(age>=36&&rate<.2)change=-1;}
   card.ovr=lim(card.ovr+change,0,99);if(card.ovr!==before)q.seasonUpgrades.push({name:card.name,before,after:card.ovr,rookie:!!card.draftedYear});
  }
 }
 // Advance simulation retirement for older CPU players without inventing career totals.
 for(const p of PLAYERS){if(!seen.has(key(p))&&!retired(p)&&retirementAge(p)>=39&&Math.random()<.20)q.retired[key(p)]={name:p.name,year:state.year,age:retirementAge(p)};}
 q.season={};q.playoff={};q.injuries=[];state.injuries=[];q.tradeOffers=[];q.lastTradeRefresh=-1;q.seasonClub=null;buildOwnedLineup();
 if(q.seasonUpgrades.length)addNews('league','Offseason player development',q.seasonUpgrades.length+' player cards changed OVR based on development or simulated season form.','DEVELOPMENT');
}
function claimSet(id){const set=SETS.find(s=>s.id===id);if(!set||d().claimed[id]||!set.names.every(ownedName))return;d().claimed[id]=true;state.coins+=set.coins;const p=basePlayer(set.reward);earned(p,set.edition,'set:'+id,Math.max(p.ovr+2,90),'Completed '+set.title+' card collection.');refresh();toast('Set completed: reward card is in the vault.');}
function claimFantasy(id){const f=FANTASY.find(x=>x.id===id);if(!f||d().claimed['fantasy:'+id]||d().fantasy[id]<f.goal)return;d().claimed['fantasy:'+id]=true;state.coins+=f.coins;refresh();toast('Fantasy challenge complete: +'+f.coins+' coins.');}
function expand(){
 if(d().expansion||state.phase!=='regular'||state.seasonGames!==0)return toast('Expansion is available once, before a regular season begins.');
 const name=String($('dyExpansionName')?.value||'').trim();if(!/^[\p{L}\p{N}][\p{L}\p{N} .-]{2,29}$/u.test(name)||Object.keys(TEAMS).some(x=>x.toLowerCase()===name.toLowerCase())||HISTORIC.some(x=>x.name===name))return toast('Enter a unique franchise name (3–30 letters or numbers).');
 const color=$('dyExpansionColor')?.value||'#54b4f0';if(!/^#[0-9a-f]{6}$/i.test(color))return;
 TEAMS[name]='EXP';TEAMCOLORS.EXP=color;TEAMTHEMES.EXP=[color,'#141a2e','#e0f1ff'];FULL_TEAM_NAMES.EXP=name;state.teams[name]=freshTeams()[name];d().expansion={name,color,year:state.year,picks:0,offers:[]};
 state.userTeam=name;state.clubPulse=freshClubPulse();state.clubPulse.rival=chooseRivalV6(name);d().expansion.offers=shuffle(STARTER_POOL.filter(p=>!hasCard(p)&&!retired(p))).slice(0,12);
 applyTeamTheme();addNews('league',name+' joins the NHL','A 33rd franchise enters the simulated league. Other clubs rotate through byes.','EXPANSION');refresh();renderTeam();toast(name+' joins the league!');
}
function expansionPick(id){const x=d().expansion;if(!x||x.picks>=4||state.seasonGames>0||state.userTeam!==x.name)return;const p=x.offers.find(p=>p.id===id);if(!p||hasCard(p)||p.ovr>80)return;x.picks++;addCard(p);x.offers=x.offers.filter(y=>y.id!==id);refresh();toast(p.name+' selected in expansion draft.');}
function historicGame(i){
 const h=HISTORIC[i];if(!h||!state.userTeam)return toast('Choose a franchise before playing a historic exhibition.');
 const g=generateScore(state.userTeam,h.name);g.competition='exhibition';g.events=buildGameEvents(g);const won=g.hg>g.ag;if(won&&!d().historicWins[h.name]){d().historicWins[h.name]=true;state.coins+=400;addNews('league','Historic exhibition won',state.userTeam+' defeat '+h.name+' in a fantasy exhibition.','HERITAGE');}
 save();showGamecast(g);
}
// The 33rd club is a real additional standings entry. NHL clubs rotate through byes;
// rank by points percentage if GP differs, rather than penalizing idle clubs.
makeLeagueSlate=function(){
 const rest=Object.keys(TEAMS).filter(t=>t!==state.userTeam);if(!state.userTeam||rest.length<1)return [];
 const rival=state.clubPulse?.rival,opp=(state.seasonDay%8===0&&rest.includes(rival))?rival:rand(rest);
 const remaining=shuffle(rest.filter(n=>n!==opp));if(remaining.length%2){const max=Math.max(...remaining.map(t=>state.teams[t]?.gp||0));const bye=remaining.findIndex(t=>(state.teams[t]?.gp||0)===max);remaining.splice(bye,1);}
 const pairs=[[state.userTeam,opp]];for(let i=0;i+1<remaining.length;i+=2)pairs.push([remaining[i],remaining[i+1]]);return pairs.map(p=>Math.random()<.5?p:[p[1],p[0]]);
};
const oldStandings=standings;standings=function(){if(!d().expansion)return oldStandings();return Object.entries(state.teams).sort((a,b)=>(b[1].pts/Math.max(1,b[1].gp)-a[1].pts/Math.max(1,a[1].gp))||b[1].pts-a[1].pts||b[1].gf-a[1].gf);};
const oldChem=getChem;getChem=function(){return Math.min(100,oldChem()+comboScore());};
const oldPower=teamPower;teamPower=function(team){
 const h=hist(team);if(h)return h.power+(Math.random()-.5)*3;
 if(team===state.userTeam){const ps=activeRoster(),avg=ps.length?ps.reduce((a,p)=>a+p.ovr,0)/ps.length:74;return (avg*ps.length+74*Math.max(0,20-ps.length))/20+(getChem()-50)/12+(state.clubPulse.morale-50)/28+currentCoach().power+comboScore()/8;}
 const ps=rosterOf(team),sorted=[...ps].sort((a,b)=>b.ovr-a.ovr).slice(0,20),avg=sorted.length?sorted.reduce((a,p)=>a+p.ovr,0)/sorted.length:75;
 return (avg*sorted.length+74*Math.max(0,20-sorted.length))/20+4+(Math.random()-.5)*5;
};
// This is a simulated game (no wagers or cash). A defensive coach lowers opposing attack.
const oldScore=generateScore;generateScore=function(home,away){const g=oldScore(home,away);if(currentCoach().label==='Defensive Structure'&&(home===state.userTeam||away===state.userTeam)&&Math.random()<.25){const k=home===state.userTeam?'ag':'hg';if(g[k]>0)g[k]--;if(g.hg===g.ag){g.ot=true;if(Math.random()<.5)g.hg++;else g.ag++;}else if(g.ot&&Math.abs(g.hg-g.ag)>1)g.ot=false;}return g;};
const tabsHub=[['overview','Overview'],['market','Auction House'],['office','Front Office'],['challenges','Challenges'],['legacy','History & Hall'],['historic','Historic Teams']];
const btn=(label,action,extra='',classes='')=>'<button type="button" class="btn '+classes+'" onclick="'+action+'" '+extra+'>'+esc(label)+'</button>';
const chip=(x)=>'<span class="dyChip">'+esc(x)+'</span>';
const blank=(x)=>'<div class="dyEmpty">'+esc(x)+'</div>';
const panel=(title,body,sub='')=>'<section class="dyPanel"><div class="dyPanelHead"><div><h3>'+esc(title)+'</h3>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div></div>'+body+'</section>';
const mini=(label,val,sub='')=>'<div class="dyKpi"><small>'+esc(label)+'</small><b>'+esc(val)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</div>';
const progressBar=(v,max)=>'<div class="dyBar"><i style="width:'+lim(v/max*100,0,100)+'%"></i></div>';
const portrait=p=>'<img class="dyPortrait" src="'+esc(portraitUrl(p))+'" alt="" data-id="'+esc(p.id||'')+'" data-team="'+esc(p.team||'DRAFT')+'" data-name="'+esc(p.name)+'" data-step="0" onerror="portraitFallback(this)" loading="lazy">';
function overview(){
 const q=d(),club=state.teams[state.userTeam],healthy=activeRoster().length,record=q.records.filter(r=>r.team===state.userTeam),cups=q.banners.filter(b=>b.team===state.userTeam).length,pending=q.rewards.filter(r=>!r.claimed).length;
 const actions=[['market','Auction House','Buy, bid, list and sell cards.','⚡'],['office','Front Office','Coach, deals, medical staff and prospects.','▤'],['challenges','Sets & Fantasy','Build collections and earn exclusive cards.','✦'],['legacy','Franchise History','Records, retirement and Cup banners.','🏆'],['historic','Heritage Games','Play legendary teams in fantasy exhibitions.','◈']];
 return '<div class="dyHero"><div class="dyHeroText"><small>YOUR FRANCHISE</small><h2>'+esc(state.userTeam||'Build your dynasty')+'</h2><p>Every season has a story. Turn your starter club into a championship team.</p><div class="dyChips">'+chip('Year '+state.year)+chip('Day '+state.seasonGames+'/82')+chip(currentCoach().label)+(q.expansion?chip('33 clubs'):'')+'</div></div><div class="dyHeroNumber"><span>STANLEY CUPS</span><strong>'+cups+'</strong></div></div>'+
 '<div class="dyKpis">'+mini('Coins',nfmt(state.coins))+mini('Available lineup',healthy+'/20')+mini('Trade deadline',deadlineOpen()?'OPEN':'CLOSED','Day 61')+mini('Unclaimed cards',pending)+ '</div>'+
 '<div class="dyActionGrid">'+actions.map(([id,title,sub,ico])=>'<button class="dyAction" onclick="franchiseDynasty.go(\''+id+'\')"><div class="dyActionIcon">'+ico+'</div><b>'+title+'</b><span>'+sub+'</span><strong>›</strong></button>').join('')+'</div>'+
 panel('Team combinations',comboList(),'Activate bonuses by dressing the listed players together in your active lineup.');
}
function comboList(){return '<div class="dyRows">'+combinations().map(c=>'<div class="dyRow"><div><b>'+esc(c.title)+'</b><small>'+esc(c.names.join(' + '))+'</small></div>'+chip(c.active?'ACTIVE  +'+c.bonus:'+'+c.bonus+' CHEM')+'</div>').join('')+'</div>';}
function auctionUI(){
 ensureMarket();const m=market(d());
 let offers=m.listings.filter(l=>(!posFilter||l.p.pos===posFilter)&&(!query||(l.p.name+' '+l.p.team).toLowerCase().includes(query.toLowerCase())));
 offers.sort((a,b)=>marketSort==='price'?a.buy-b.buy:b.p.ovr-a.p.ovr);
 return '<div class="dyInfo"><b>Simulated auction market</b><span>Buyouts are instant. Bids and player listings settle on the next simulated game day. Coins are game currency only.</span></div>'+
 panel('Player auction house','<div class="dyFilters"><input id="dyMarketQuery" placeholder="Search player or team" value="'+esc(query)+'"><select id="dyMarketPos"><option value="">All positions</option>'+['C','LW','RW','D','G'].map(p=>'<option '+(p===posFilter?'selected':'')+'>'+p+'</option>').join('')+'</select><select id="dyMarketSort"><option value="ovr" '+(marketSort==='ovr'?'selected':'')+'>Highest OVR</option><option value="price" '+(marketSort==='price'?'selected':'')+'>Lowest price</option></select>'+btn('Filter','franchiseDynasty.filterMarket()')+btn('Refresh market · 75 coins','franchiseDynasty.refreshMarket()','','secondary')+'</div>'+
 '<div class="dyMarketGrid">'+(offers.length?offers.map(l=>{const pending=m.bids.some(b=>b.id===l.id),owned=hasCard(l.p);return '<article class="dyMarketCard"><div class="dyMarketPlayer">'+portrait(l.p)+'<div><strong>'+esc(l.p.name)+'</strong><small>'+esc(l.p.team)+' · '+esc(l.p.pos)+'</small></div><b class="dyOvr">'+l.p.ovr+'</b></div><div class="dyPrice"><span>BUYOUT</span><b>'+nfmt(l.buy)+'</b></div><div class="dyMarketActions">'+btn(owned?'Owned':pending?'Bid pending':'Buy now','franchiseDynasty.buy(\''+l.id+'\')',owned||pending?'disabled':'','gold')+'<div class="dyBid"><input id="dybid-'+l.id+'" type="number" min="'+l.bid+'" max="'+l.buy+'" value="'+l.bid+'" aria-label="Bid coins" '+(owned||pending?'disabled':'')+'>'+btn('Bid','franchiseDynasty.bid(\''+l.id+'\')',owned||pending?'disabled':'','secondary')+'</div></div></article>';}).join(''):blank('No listings match your filters.'))+'</div>','Current market round '+m.round)+
 panel('Your auctions','<div class="dyRows">'+(m.bids.length||m.sales.length?[...m.bids.map(b=>'<div class="dyRow"><div><b>'+esc(b.p.name)+'</b><small>Bid reserved · resolves next game day</small></div>'+chip(nfmt(b.amount)+' coins')+'</div>'),...m.sales.map(x=>'<div class="dyRow"><div><b>'+esc(x.p.name)+'</b><small>Listed for '+nfmt(x.price)+' coins</small></div>'+btn('Cancel','franchiseDynasty.cancelSale(\''+x.id+'\')','','secondary')+'</div>')].join(''):blank('No pending bids or sale listings.'))+'</div>')+
 panel('Sell your cards','<p class="dySub">Sell surplus cards. Your positional starting core is protected. Quick sell pays less, or set your own auction price.</p><div class="dyScrollRows">'+state.collection.filter(p=>!retired(p)).sort((a,b)=>b.ovr-a.ovr).map(p=>{const v=value(p),ok=removeAllowed(p);return '<div class="dySellRow"><div><b>'+esc(p.name)+'</b><small>'+p.ovr+' OVR · '+esc(p.pos)+' · '+(ok?'Eligible to sell':'Core lineup card')+'</small></div><div><small>Ask '+nfmt(v*.45)+'–'+nfmt(v*1.5)+'</small><input id="dysell-'+p._cid+'" aria-label="Listing price" type="number" min="'+Math.round(v*.45)+'" max="'+Math.round(v*1.5)+'" value="'+Math.round(v*.95)+'" '+(ok?'':'disabled')+'></div>'+btn('List','franchiseDynasty.sell(\''+p._cid+'\',false)',ok?'':'disabled')+btn('Quick sell '+nfmt(v*.55),'franchiseDynasty.sell(\''+p._cid+'\',true)',ok?'':'disabled','secondary')+'</div>'}).join('')+'</div>')+
 panel('Market activity',(m.report.length?'<div class="dyRows">'+m.report.map(x=>'<div class="dyRow">'+esc(x)+'</div>').join('')+'</div>':blank('Auction results will appear here.')));
}
function filterMarket(){query=String($('dyMarketQuery')?.value||'').slice(0,40);posFilter=$('dyMarketPos')?.value||'';marketSort=$('dyMarketSort')?.value||'ovr';render();}
function frontUI(){
 const q=d();makeTradeOffers();const target=q.tradeOffers.find(x=>x.id===tradeTarget),outgoing=state.collection.find(p=>p._cid===tradeOutgoing),cost=target&&outgoing?Math.max(0,Math.round(value(target.p)-value(outgoing)*.9)):null;
 const rookie=state.collection.filter(p=>p.draftedYear&&!p.earnedEdition&&!p.editionId&&!retired(p)),injuries=q.injuries.filter(i=>i.team===state.userTeam),cpu=q.injuries.filter(i=>i.team!==state.userTeam);
 return panel('Coaching staff','<div class="dyName"><input id="dyCoachName" maxlength="28" placeholder="Coach name" value="'+esc(q.coach.name)+'">'+btn('Rename coach','franchiseDynasty.nameCoach()')+'</div><div class="dyCoachGrid">'+Object.entries(COACHES).map(([id,c])=>'<button class="dyCoach '+(q.coach.type===id?'selected':'')+'" onclick="franchiseDynasty.setCoach(\''+id+'\')"><b>'+esc(c.label)+'</b><span>'+esc(c.desc)+'</span><small>'+(q.coach.type===id?'ACTIVE':'CHOOSE')+'</small></button>').join('')+'</div>','Choose a strategy that affects simulation strength, rookie development or recovery.')+
 panel('Trade deadline','<div class="dyInfo '+(deadlineOpen()?'':'dyClosed')+'"><b>'+(deadlineOpen()?'OPEN · Day '+state.seasonGames+' of 61':'TRADE WINDOW CLOSED')+'</b><span>CPU trades change league rosters. Exchange owned cards for a target and top up the difference in coins.</span></div>'+
 '<div class="dyTradeSelect"><label>Acquire<select onchange="franchiseDynasty.selectTrade(this.value,\'target\')"><option value="">Choose target</option>'+q.tradeOffers.map(l=>'<option value="'+l.id+'" '+(tradeTarget===l.id?'selected':'')+'>'+esc(l.p.name)+' · '+l.p.ovr+' '+l.p.pos+' · '+l.p.team+'</option>').join('')+'</select></label><label>Offer<select onchange="franchiseDynasty.selectTrade(this.value,\'outgoing\')"><option value="">Choose owned card</option>'+state.collection.filter(p=>!retired(p)).map(p=>'<option value="'+p._cid+'" '+(p._cid===tradeOutgoing?'selected':'')+'>'+esc(p.name)+' · '+p.ovr+' '+p.pos+'</option>').join('')+'</select></label><div class="dyTradeCost"><small>COIN TOP-UP</small><b>'+(cost===null?'—':nfmt(cost))+'</b></div>'+btn('Complete trade','franchiseDynasty.executeTrade()',!state.userTeam||!deadlineOpen()||!target||!outgoing?'disabled':'','gold')+'</div>'+
 '<div class="dyRows">'+(q.trades.length?q.trades.slice(0,10).map(t=>'<div class="dyRow"><div><b>'+esc(t.desc)+'</b><small>Year '+t.year+' · Day '+t.day+'</small></div></div>').join(''):blank('No league trades yet.'))+'</div>')+
 panel('Medical center','<div class="dyKpis">'+mini('Club injuries',injuries.length)+mini('League injuries',cpu.length)+mini('Healthy lineup',activeRoster().length+'/20')+'</div><div class="dyRows">'+(injuries.length?injuries.map(i=>'<div class="dyRow"><div><b>'+esc(i.player)+'</b><small>'+esc(i.team)+'</small></div>'+chip(Math.max(0,i.until-q.clock-1)+' games left')+'</div>').join(''):blank('No active club injuries.'))+'</div><details class="dyDetails"><summary>League injury report ('+cpu.length+')</summary><div class="dyRows">'+(cpu.length?cpu.map(i=>'<div class="dyRow"><div><b>'+esc(i.player)+'</b><small>'+esc(i.team)+'</small></div>'+chip(Math.max(0,i.until-q.clock-1)+' games left')+'</div>').join(''):blank('No active injuries.'))+'</div></details>','Injured players sit out automatically and return after their recovery period.')+
 panel('Rookie development','<div class="dyRows">'+(rookie.length?rookie.map(p=>'<div class="dyRow"><div><b>'+esc(p.name)+'</b><small>'+p.pos+' · Age '+p.age+' · Drafted year '+p.draftedYear+' · '+(q.career[key(p)]?.gp||0)+' career GP</small></div><div class="dyGrowth"><b>'+p.ovr+' → '+(p.potential||88)+'</b><small>OVR / Potential</small></div></div>').join(''):blank('Draft a prospect after Awards Night to begin developing your next star.'))+'</div>'+
 '<h4>Last offseason upgrades</h4><div class="dyRows">'+(q.seasonUpgrades.length?q.seasonUpgrades.map(p=>'<div class="dyRow"><span>'+esc(p.name)+(p.rookie?' · Rookie':'')+'</span>'+chip(p.before+' → '+p.after+' OVR')+'</div>').join(''):blank('Performance-linked upgrades are calculated between seasons.'))+'</div>')+
 panel('Special chemistry combinations',comboList(),'Bonuses improve chemistry and help the team in simulations.')+
 panel('Expansion franchise',q.expansion?'<div class="dyInfo"><b>'+esc(q.expansion.name)+'</b><span>33rd club · Joined year '+q.expansion.year+' · '+q.expansion.picks+'/4 expansion selections</span></div><div class="dyRows">'+(q.expansion.picks<4&&state.seasonGames===0?q.expansion.offers.map(p=>'<div class="dyRow"><div><b>'+esc(p.name)+'</b><small>'+p.ovr+' OVR · '+p.pos+'</small></div>'+btn('Select','franchiseDynasty.expansionPick('+p.id+')',hasCard(p)?'disabled':'')+'</div>').join(''):blank('Expansion draft is complete or the season has begun.'))+'</div>':'<p class="dySub">Create a new 33rd NHL club before your season starts. Keep your collection, select up to four low-rated expansion players and compete against the entire league.</p><div class="dyName"><input maxlength="30" id="dyExpansionName" placeholder="New franchise name" value="Edmonton Aurora"><input type="color" id="dyExpansionColor" value="#54b4f0" aria-label="Team primary color">'+btn('Create expansion franchise','franchiseDynasty.expand()',state.phase!=='regular'||state.seasonGames!==0?'disabled':'','gold')+'</div>');
}
function selectTrade(value,which){if(which==='target')tradeTarget=value;else tradeOutgoing=value;render();}
function executeTrade(){trade(tradeTarget,tradeOutgoing);}
function challengesUI(){
 const q=d();
 return panel('Card set challenges','<div class="dyChallengeGrid">'+SETS.map(set=>{const count=set.names.filter(ownedName).length,claimed=q.claimed[set.id];return '<article class="dyChallenge"><h4>'+esc(set.title)+'</h4><p>'+set.names.map(n=>'<span class="'+(ownedName(n)?'dyHave':'dyMissing')+'">'+(ownedName(n)?'✓ ':'○ ')+esc(n)+'</span>').join('')+'</p>'+progressBar(count,set.names.length)+'<div class="dyChallengeFoot"><small>'+count+'/'+set.names.length+' · '+set.coins+' coins + exclusive card</small>'+btn(claimed?'Claimed':'Claim','franchiseDynasty.claimSet(\''+set.id+'\')',claimed||count<set.names.length?'disabled':'','gold')+'</div></article>'}).join('')+'</div>','Own the specified players in any edition. Set rewards do not consume your cards.')+
 panel('Fantasy challenges','<div class="dyChallengeGrid">'+FANTASY.map(f=>{const v=q.fantasy[f.id],claimed=q.claimed['fantasy:'+f.id];return '<article class="dyChallenge"><h4>'+esc(f.title)+'</h4><p>'+esc(f.desc)+'</p>'+progressBar(v,f.goal)+'<div class="dyChallengeFoot"><small>'+Math.min(v,f.goal)+'/'+f.goal+' · '+f.coins+' coins</small>'+btn(claimed?'Claimed':'Claim','franchiseDynasty.claimFantasy(\''+f.id+'\')',claimed||v<f.goal?'disabled':'','gold')+'</div></article>'}).join('')+'</div>','Complete objectives through actual regular-season simulation.')+
 panel('Collector reward vault','<div class="dyChallengeGrid">'+(q.rewards.length?q.rewards.map(r=>'<article class="dyChallenge dyReward"><div class="dyMarketPlayer">'+portrait(r.p)+'<div><b>'+esc(r.p.name)+'</b><small>'+esc(r.p.earnedEdition.title)+'</small></div><b class="dyOvr">'+r.p.ovr+'</b></div><p>'+esc(r.why)+'</p>'+btn(r.claimed?'Claimed':'Claim card','franchiseDynasty.claimReward(\''+r.id+'\')',r.claimed?'disabled':'','gold')+'</article>').join(''):blank('Earn Moments through standout games, Milestones through season achievements, exclusive cards through set completions, and Playoff MVP by winning the Cup.'))+'</div>','These special cards have original game-generated designs and boosted ratings.');
}
function statTable(rows,label='Career'){
 if(!rows.length)return blank('No '+label.toLowerCase()+' statistics yet.');
 return '<div class="dyTable"><table class="table"><thead><tr><th>Player</th><th>Pos</th><th>GP</th><th>G</th><th>A</th><th>PTS</th><th>PIM</th><th>W</th><th>SV</th><th>GA</th><th>SO</th></tr></thead><tbody>'+rows.slice(0,100).map(r=>'<tr><td><b>'+esc(r.name)+'</b></td><td>'+r.pos+'</td><td>'+r.gp+'</td><td>'+r.g+'</td><td>'+r.a+'</td><td>'+(r.g+r.a)+'</td><td>'+r.pim+'</td><td>'+r.w+'</td><td>'+r.saves+'</td><td>'+r.ga+'</td><td>'+r.so+'</td></tr>').join('')+'</tbody></table></div>';
}
function legacyUI(){
 const q=d(),r=q.records.filter(x=>x.team===state.userTeam),cur=state.teams[state.userTeam],rows=[...r,...(cur?.gp&&q.yearArchived!==state.year?[{...cur,year:state.year,team:state.userTeam}]:[])],career=Object.values(q.career).sort((a,b)=>b.g+b.a-a.g-a.a),season=Object.values(q.season).sort((a,b)=>b.g+b.a-a.g-a.a),banners=q.banners.filter(x=>x.team===state.userTeam),allCups=q.banners,vet=state.collection.filter(p=>retirementAge(p)>=35&&!retired(p)).filter((p,i,a)=>a.findIndex(x=>key(x)===key(p))===i);
 return panel('Championship banners','<div class="dyBannerWall">'+(banners.length?banners.map(b=>'<div class="dyCupBanner"><div>🏆</div><small>STANLEY CUP</small><b>YEAR '+b.year+'</b><span>'+esc(b.team)+'</span><small>MVP '+esc(b.mvp)+'</small></div>').join(''):blank('Win the Stanley Cup to raise your first championship banner.'))+'</div><details class="dyDetails"><summary>League champions</summary><div class="dyRows">'+(allCups.length?allCups.map(b=>'<div class="dyRow"><div><b>Year '+b.year+' · '+esc(b.team)+'</b><small>Playoff MVP: '+esc(b.mvp)+'</small></div></div>').join(''):blank('No champion yet.'))+'</div></details>')+
 panel('All-time franchise records','<div class="dyKpis">'+mini('Most wins',Math.max(0,...rows.map(r=>r.wins||0)))+mini('Best points',Math.max(0,...rows.map(r=>r.pts||0)))+mini('Most goals',Math.max(0,...rows.map(r=>r.gf||0)))+mini('Cup wins',banners.length)+'</div>'+
 '<div class="dyTable"><table class="table"><thead><tr><th>Year</th><th>Club</th><th>GP</th><th>W</th><th>L</th><th>OTL</th><th>PTS</th><th>GF</th><th>GA</th><th>Cup</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+x.year+'</td><td>'+esc(x.team)+'</td><td>'+x.gp+'</td><td>'+x.wins+'</td><td>'+x.losses+'</td><td>'+x.otl+'</td><td>'+x.pts+'</td><td>'+x.gf+'</td><td>'+x.ga+'</td><td>'+(x.cup?'🏆':'—')+'</td></tr>').join('')+'</tbody></table></div>')+
 panel('Season player statistics',statTable(season,'Season'),'Recorded from actual Gamecast events; regular season only.')+
 panel('Franchise career leaders',statTable(career,'Career'),'All simulated regular-season and playoff games in this run.')+
 panel('Hall of Fame','<div class="dyRows">'+(q.hall.length?q.hall.map(p=>'<div class="dyRow"><div><b>'+esc(p.name)+'</b><small>Retired year '+p.year+' · Age '+p.age+' · '+p.pos+'</small></div>'+chip(p.gp+' GP · '+(p.pos==='G'?p.w+' W · '+p.saves+' SV':p.g+' G · '+p.a+' A'))+'</div>').join(''):blank('Retired franchise players will be archived here, with their simulated career stats.'))+'</div>'+statTable(q.hall,'Retirement')+
 '<details class="dyDetails"><summary>Veterans eligible for retirement ('+vet.length+')</summary><div class="dyRows">'+(vet.length?vet.map(p=>'<div class="dyRow"><div><b>'+esc(p.name)+'</b><small>Age '+retirementAge(p)+'</small></div>'+btn('Retire','franchiseDynasty.retireManual(\''+p._cid+'\')',state.phase!=='offseason'?'disabled':'','secondary')+'</div>').join(''):blank('No veteran players eligible.'))+'</div></details>','Veterans may retire during offseason. Retired cards remain collectible but cannot be dressed.');
}
function historicUI(){return '<div class="dyHistoricIntro"><h2>Legends of the rink</h2><p>Challenge era-inspired historic NHL teams. Featured stars come from historical club lineups; simulated reserves complete the 20-player match roster. Ratings are custom. Exhibition results do not affect league standings.</p></div><div class="dyHistoricGrid">'+HISTORIC.map((h,i)=>'<article class="dyHistoric" style="--heritage:'+TEAMCOLORS[h.abbr]+'"><div class="dyHistoricTop"><img src="https://assets.nhle.com/logos/nhl/svg/'+h.abbr+'_light.svg" alt=""><div><small>HISTORIC EXHIBITION</small><h3>'+esc(h.name)+'</h3></div><strong>'+h.power+'</strong></div><div class="dyHistoricStars">'+h.stars.map(([n,p,r])=>'<div><span>'+esc(n)+'</span><small>'+p+' · '+r+'</small></div>').join('')+'</div><div class="dyHistoricFoot">'+btn(d().historicWins[h.name]?'Play again':'Play exhibition','franchiseDynasty.historicGame('+i+')',!state.userTeam?'disabled':'','gold')+'<span>'+(d().historicWins[h.name]?'Victory recorded':'First win: +400 coins')+'</span><a href="'+h.source+'" target="_blank" rel="noopener noreferrer">NHL history</a></div></article>').join('')+'</div>';}
function render(){
 const el=$('dynastyHub');if(!el)return;
 const views={overview,market:auctionUI,office:frontUI,challenges:challengesUI,legacy:legacyUI,historic:historicUI};
 const content=(views[page]||overview)();
 el.innerHTML='<div class="dyHeader"><div><div class="small">FRANCHISE MANAGEMENT</div><h1>Dynasty Hub</h1></div><div class="dyWallet"><small>CLUB COINS</small><b>● '+nfmt(state.coins)+'</b></div></div><nav class="dyNav" aria-label="Dynasty Hub sections">'+tabsHub.map(([id,label])=>'<button class="'+(page===id?'active':'')+'" onclick="franchiseDynasty.go(\''+id+'\')">'+label+'</button>').join('')+'</nav><div class="dyContent">'+content+'</div>';
}
window.franchiseDynasty={init,beforeReset,available,retired,clubRoster:rosterOf,abbr,tick,regularDay,recordPlayoff,championship,offseason,go,render,filterMarket,buy,bid,sell,cancelSale,refreshMarket,setCoach,nameCoach,selectTrade,executeTrade,claimSet,claimFantasy,claimReward,retireManual,expand,expansionPick,historicGame};
init();arcadeNavIcons.dynasty='✦';if(!tabs.some(t=>t[0]==='dynasty'))tabs.splice(5,0,['dynasty','Dynasty Hub']);rebuildTabs();
const priorShow=show;show=function(id){priorShow(id);if(id==='dynasty')render();};
})();
