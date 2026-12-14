"use strict";
/* ================= dice ================= */
function d(sides){ return 1 + Math.floor(Math.random()*sides);}
function rollDice(count, sides){ var out=[], i; for(i=0;i<count;i++) out.push(d(sides)); return out;}
function sum(a){ return a.reduce(function(x,y){return x+y;},0);}

var historyEl = document.getElementById('roll-history');
var historyEmpty = true;
function logHistory(label, detail, result){
if(historyEmpty){ historyEl.innerHTML=''; historyEmpty=false;}
var li=document.createElement('li');
var s=document.createElement('span'); s.textContent=label+'（'+detail+'）';
var b=document.createElement('b'); b.textContent=result;
li.appendChild(s); li.appendChild(b);
historyEl.insertBefore(li, historyEl.firstChild);
while(historyEl.children.length>14) historyEl.removeChild(historyEl.lastChild);
}

var bigDie=document.getElementById('big-die');
var bigLabel=document.getElementById('big-die-label');
var gameRoll=false, dieTimer=null;
function animateBigDie(sides, finalValue, label, done, mode){
if(gameRoll && !done) return;
var tag=document.getElementById('dice-tag'); if(tag) tag.textContent=mode||((typeof S!=='undefined'&&S&&S.enemy)?'戦闘判定':'判定');
clearInterval(dieTimer);
gameRoll=!!done;
bigDie.classList.add('rolling');
var ticks=0;
var iv=dieTimer=setInterval(function(){
ticks++;
bigDie.textContent = d(sides);
if(ticks>=9){
clearInterval(iv);
bigDie.classList.remove('rolling');
bigDie.textContent=finalValue;
bigLabel.innerHTML=label;
gameRoll=false;
if(done) done();
}
}, 55);
}

/* ================= class data ================= */
var CLASSES={
fighter:{ name:'戦士', mark:'剣', weapon:'ロングソード', weaponDie:8, armor:'チェインメイル', armorClass:13,
baseHp:34, hpPerCon:2, baseMp:4, skillName:'渾身斬り', skillDesc:'命中-2・ダメージ2倍（会心時3倍）／使用後1ターン再使用不可'},
mage:{ name:'魔法使い', mark:'杖', weapon:'オークのスタッフ', weaponDie:4, armor:'旅のローブ', armorClass:11,
baseHp:24, hpPerCon:1, baseMp:22, skillName:'ファイアボール', skillDesc:'MP5：知力依存の大ダメージ魔法'},
rogue:{ name:'盗賊', mark:'影', weapon:'ダガー', weaponDie:6, armor:'レザーアーマー', armorClass:12,
baseHp:28, hpPerCon:1, baseMp:8, skillName:'急所狙い', skillDesc:'会心率が大幅に上がる一撃'},
cleric:{ name:'僧侶', mark:'祈', weapon:'ウォーメイス', weaponDie:6, armor:'スケイルメイル', armorClass:12,
baseHp:30, hpPerCon:2, baseMp:16, skillName:'ヒール／聖撃', skillDesc:'MP4で回復、またはアンデッドに聖なる打撃'}
};
var STAT_KEYS=[['STR','筋力'],['DEX','敏捷'],['INT','知力'],['CON','体力'],['CHA','魅力']];
function mod(v){ return Math.floor((v-10)/2);}
function modStr(v){ var m=mod(v); return (m>=0?'+':'')+m;}
function fmtMod(m){ return (m>=0?'+':'')+m;}
function playerAC(){ return S.armorBase+mod(S.stats.DEX);}

/* ================= state ================= */
var S=null;
function newState(name, clsKey, stats){
var c=CLASSES[clsKey];
var maxHp=c.baseHp + mod(stats.CON)*c.hpPerCon + Math.floor(stats.CON/3);
var maxMp=c.baseMp + Math.max(0, mod(stats.INT))*3;
return {
name:name, clsKey:clsKey, cls:c, stats:stats,
level:1, exp:0, expNext:60, gold:30, potions:3,
hp:maxHp, maxHp:maxHp, mp:maxMp, maxMp:maxMp,
treasures:0, kills:0, checksOk:0, checksAll:0, rests:0, wipes:0, skillCooldown:0,
armorBase:c.armorClass-mod(stats.DEX),
enemy:null, afterBattle:null, busy:false, over:false, defending:false
};
}

/* ================= creation ================= */
var rolledStats=null;
var rolledDice=null;
var miniDice=document.getElementById('mini-dice');
document.getElementById('btn-roll-stats').addEventListener('click', function(){
var btn=this; btn.disabled=true;
document.getElementById('btn-start').disabled=true;
miniDice.innerHTML='';
var faces=[];
var i;
for(i=0;i<15;i++){ var s=document.createElement('span'); s.className='mini-die rolling'; s.textContent='6'; miniDice.appendChild(s); faces.push(s);}
var finalRolls=rollDice(15,6); /* 5 stats x 3d6 — all 15 dice shown, grouped STR/DEX/INT/CON/CHA */
var ticks=0;
var iv=setInterval(function(){
ticks++;
faces.forEach(function(f){ f.textContent=d(6);});
if(ticks>=10){
clearInterval(iv);
faces.forEach(function(f,j){ f.classList.remove('rolling'); f.textContent=finalRolls[j];});
rolledStats={}; rolledDice=finalRolls;
STAT_KEYS.forEach(function(pair, idx){
rolledStats[pair[0]] = finalRolls[idx*3]+finalRolls[idx*3+1]+finalRolls[idx*3+2];
});
renderStatPreview();
btn.disabled=false;
document.getElementById('btn-start').disabled=false;
}
},60);
});
function currentClassKey(){ var r=document.querySelector('input[name="cls"]:checked'); return r?r.value:'fighter';}
document.querySelectorAll('input[name="cls"]').forEach(function(r){
r.addEventListener('change', function(){ if(rolledStats) renderStatPreview();});
});
function renderStatPreview(){
var tbody=document.getElementById('stat-preview');
tbody.innerHTML='';
STAT_KEYS.forEach(function(pair){
var tr=document.createElement('tr');
var dice=rolledDice?rolledDice.slice(STAT_KEYS.indexOf(pair)*3,STAT_KEYS.indexOf(pair)*3+3):[];
tr.innerHTML='<td>'+pair[1]+'（'+pair[0]+'）</td><td>'+dice.join(' + ')+'</td><td class="num">'+rolledStats[pair[0]]+'</td><td class="mod">'+modStr(rolledStats[pair[0]])+'</td>';
tbody.appendChild(tr);
});
var tmp=newState('preview', currentClassKey(), rolledStats);
document.getElementById('prev-hp').textContent=tmp.maxHp;
document.getElementById('prev-mp').textContent=tmp.maxMp;
}

document.getElementById('btn-start').addEventListener('click', function(){
if(!rolledStats) return;
var name=(document.getElementById('hero-name').value||'').trim()||'名もなき旅人';
S=newState(name, currentClassKey(), rolledStats);
riddleFails=0;
document.getElementById('screen-create').style.display='none';
document.getElementById('screen-game').classList.add('on');
renderAll();
sceneIntro();
window.scrollTo({top:0, behavior:'smooth'});
});

/* ================= rendering ================= */
function $(id){ return document.getElementById(id);}
function renderAll(){
if(!S) return;
$('st-who').innerHTML='';
$('st-who').appendChild(document.createTextNode(S.name));
var sp=document.createElement('span'); sp.textContent=S.cls.name+' Lv.'+S.level; $('st-who').appendChild(sp);
$('st-hp-fill').style.width=Math.max(0, S.hp/S.maxHp*100)+'%';
$('st-hp-val').textContent=S.hp+' / '+S.maxHp;
$('st-mp-fill').style.width=Math.max(0, S.mp/S.maxMp*100)+'%';
$('st-mp-val').textContent=S.mp+' / '+S.maxMp;
$('st-exp-fill').style.width=Math.min(100, S.exp/S.expNext*100)+'%';
$('st-exp-val').textContent='Lv.'+S.level+'（'+S.exp+'/'+S.expNext+'）';
$('st-gold').textContent=S.gold;
$('st-potion').textContent=S.potions;
$('sheet-lv').textContent='Lv.'+S.level;
var ss=$('sheet-stats'); ss.innerHTML='';
STAT_KEYS.forEach(function(pair){
var div=document.createElement('div'); div.className='sheet-stat';
div.innerHTML='<span class="k">'+pair[0]+' '+pair[1]+'</span><span class="v">'+S.stats[pair[0]]+'<small>'+modStr(S.stats[pair[0]])+'</small></span>';
ss.appendChild(div);
});
var ac=document.createElement('div'); ac.className='sheet-stat';
ac.innerHTML='<span class="k">AC 防御</span><span class="v">'+playerAC()+'</span>';
ss.appendChild(ac);
$('sheet-gear').innerHTML=
'<li><span class="n">武器</span><span class="c">'+S.cls.weapon+'（1d'+S.cls.weaponDie+'）</span></li>'+
'<li><span class="n">防具</span><span class="c">'+S.cls.armor+'</span></li>'+
'<li><span class="n">技能</span><span class="c">'+S.cls.skillName+'</span></li>';
$('sheet-record').innerHTML=
'<li><span class="n">倒した敵</span><span class="c">'+S.kills+'</span></li>'+
'<li><span class="n">判定成功</span><span class="c">'+S.checksOk+' / '+S.checksAll+'</span></li>'+
'<li><span class="n">手に入れた秘宝</span><span class="c">'+S.treasures+'</span></li>'+
'<li><span class="n">休息</span><span class="c">'+S.rests+' 回</span></li>'+
'<li><span class="n">全滅</span><span class="c">'+S.wipes+' 回</span></li>';
renderEnemy();
}
function renderEnemy(){
var card=$('enemy-card');
if(S && S.enemy){
card.classList.add('on');
$('enemy-mark').textContent=S.enemy.mark;
$('enemy-name').textContent=S.enemy.name;
$('enemy-desc').textContent=S.enemy.desc;
$('enemy-hp-fill').style.width=Math.max(0, S.enemy.hp/S.enemy.maxHp*100)+'%';
$('enemy-hp-val').textContent='HP '+Math.max(0,S.enemy.hp)+' / '+S.enemy.maxHp+'　AC '+S.enemy.ac;
} else {
card.classList.remove('on');
}
}
function setScene(title, tag){ $('scene-title').textContent=title; $('scene-tag').textContent=tag;}

/* ================= story log ================= */
var logEl=$('story-log');
function addEntry(html, cls){
var p=document.createElement('div');
p.className='entry '+(cls||'gm');
if((cls||'gm')==='gm') p.innerHTML='<span class="who-tag">GM</span>'+html;
else p.innerHTML=html;
logEl.appendChild(p);
logEl.scrollTop=logEl.scrollHeight;
return p;
}
function gm(html){ return addEntry(html,'gm');}
function sys(html, kind){ return addEntry(html,'sys '+(kind||''));}
function rollEntry(html){ return addEntry(html,'roll');}

var actionsEl=$('actions');
function clearActions(){ actionsEl.innerHTML='';}
function addAction(label, sub, fn, primary){
var b=document.createElement('button');
b.type='button'; b.className='btn'+(primary?' btn-primary':'');
var main=document.createElement('span'); main.textContent=label; b.appendChild(main);
if(sub){ var s=document.createElement('span'); s.className='sub'; s.textContent=sub; main.appendChild(document.createElement('br')); main.appendChild(s);}
b.addEventListener('click', function(){ if(S && S.busy) return; clearActions(); fn();});
actionsEl.appendChild(b);
return b;
}
function wait(ms){ return new Promise(function(r){ setTimeout(r, ms);});}

/* ================= checks ================= */
/* d20 + stat mod vs DC. Returns via callback(ok, roll, total). */
function doCheck(statKey, dc, label, cb){
S.busy=true; S.checksAll++;
var roll=d(20), m=mod(S.stats[statKey]), total=roll+m;
var crit = roll===20, fumble = roll===1;
var ok = crit || (!fumble && total>=dc);
animateBigDie(20, roll, '<b>'+label+'</b>　1d20 = '+roll, function(){
logHistory(label, '1d20'+(m>=0?'+':'')+m+' vs 難易度'+dc, total+(ok?' 成功':' 失敗'));
var critTxt = crit? ' <span class="crit">クリティカル！</span>': (fumble? ' <span class="crit">ファンブル…</span>': '');
rollEntry(' <span class="die-face">'+roll+'</span> ＋ 修正 '+modStr(S.stats[statKey])+' ＝ <b>'+total+'</b> ／ 難易度 '+dc+' → <b>'+(ok?'成功':'失敗')+'</b>'+critTxt);
if(ok) S.checksOk++;
renderAll();
S.busy=false;
cb(ok, roll, total);
});
}


/* ================= PWA ================= */
if('serviceWorker' in navigator){
  window.addEventListener('load', function(){
    navigator.serviceWorker.register('sw.js').catch(function(e){ console.warn('SW登録に失敗', e); });
  });
}
