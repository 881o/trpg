"use strict";
/* ================= combat ================= */
function startBattle(enemy, after){
S.enemy={ name:enemy.name, mark:enemy.mark, desc:enemy.desc, hp:enemy.hp, maxHp:enemy.hp,
ac:enemy.ac, atkDie:enemy.atkDie, atkMod:enemy.atkMod, exp:enemy.exp, gold:enemy.gold, undead:!!enemy.undead};
S.afterBattle=after;
S.skillCooldown=0; S.defending=false;
setScene($('scene-title').textContent, '戦闘');
renderAll();
sys('<b>'+enemy.name+'</b> が現れた！ HP '+enemy.hp+'／AC '+enemy.ac+'。ターン制バトル開始。');
battleMenu();
}
function battleMenu(){
if(!S.enemy || S.over) return;
clearActions();
var wrap=document.createElement('div'); wrap.className='battle-actions';
actionsEl.appendChild(wrap);
function mk(label, sub, fn){
var b=document.createElement('button'); b.type='button'; b.className='btn';
b.innerHTML=''; var m=document.createElement('span'); m.textContent=label;
if(sub){ var s=document.createElement('span'); s.className='sub'; s.textContent=sub; m.appendChild(document.createElement('br')); m.appendChild(s);}
b.appendChild(m);
b.addEventListener('click', function(){ if(S.busy) return; clearActions(); fn();});
wrap.appendChild(b); return b;
}
mk('攻撃', S.cls.weapon+'（1d'+S.cls.weaponDie+'）', function(){ playerAttack({});});
var skillBtn=mk(S.cls.skillName, (S.clsKey==='fighter'&&S.skillCooldown>0)?'再使用まであと1ターン（クールダウン中）':S.cls.skillDesc, function(){ playerSkill();});
if(S.clsKey==='fighter'&&S.skillCooldown>0) skillBtn.disabled=true;
var pot=mk('ポーションを使う', 'HPを 2d8+4 回復（残り '+S.potions+'）', function(){ usePotion();});
if(S.potions<=0||S.hp>=S.maxHp) pot.disabled=true;
mk('防御する', '次の敵の攻撃を軽減', function(){
S.defending=true;
sys('<b>'+S.name+'</b> は身を固めた。次の攻撃のダメージが半減する。');
enemyTurn();
});
var flee=document.createElement('button'); flee.type='button'; flee.className='btn';
flee.textContent='逃げる（DEX判定・難易度10）';
flee.addEventListener('click', function(){ if(S.busy) return; clearActions();
doCheck('DEX', 10, '逃走判定', function(ok){
if(ok){ sys('<b>逃走成功。</b>煙に紛れて戦場を離れた。'); var cb=S.afterBattle; S.enemy=null; S.afterBattle=null; renderAll(); if(cb) cb('fled');}
else { sys('逃げきれない！ 敵に回り込まれた。','bad'); enemyTurn();}
});
});
actionsEl.appendChild(flee);
}
function hitRoll(bonusToHit, ac){
var roll=d(20);
return { roll:roll, total:roll+bonusToHit, crit:roll===20, fumble:roll===1,
hit: roll===20 || (roll!==1 && roll+bonusToHit>=ac)};
}
function playerAttack(opts){
opts=opts||{};
var atkStat = (S.clsKey==='rogue')? 'DEX': (S.clsKey==='mage'? 'INT': 'STR');
var bonus = mod(S.stats[atkStat]) + (opts.toHit||0);
var h=hitRoll(bonus, S.enemy.ac);
animateBigDie(20, h.roll, '<b>攻撃判定</b>　1d20 = '+h.roll, function(){
logHistory('攻撃判定','1d20'+fmtMod(bonus)+' vs AC'+S.enemy.ac, h.roll+fmtMod(bonus)+'='+h.total+' '+(h.hit?'命中':'外れ'));
if(!h.hit){
rollEntry(' <span class="die-face">'+h.roll+'</span> ＋ 修正 '+fmtMod(bonus)+' ＝ <b>'+h.total+'</b> ／ AC '+S.enemy.ac+' → <b>ミス</b>'+(h.fumble?' <span class="crit">ファンブル…</span>':''));
enemyTurn(); return;
}
var dmgRolls=rollDice(opts.dmgDice||1, S.cls.weaponDie);
var statBonus=Math.max(0, mod(S.stats[atkStat]));
var baseDmg=sum(dmgRolls)+statBonus+(opts.dmgBonus||0);
var mult=1;
if(opts.skillDouble) mult=(h.crit||opts.forceCrit)?3:2;
else if(h.crit||opts.forceCrit) mult=2;
var dmg=baseDmg*mult;
var holyDmg=(opts.holy && S.enemy.undead)?d(8):0;
dmg+=holyDmg;
dmg=Math.max(1,dmg);
S.enemy.hp-=dmg;
var dmgDetail=(opts.dmgDice||1)+'d'+S.cls.weaponDie+' = '+dmgRolls.join('+')+' ＋ '+atkStat+'修正 '+fmtMod(statBonus)+(opts.dmgBonus?' ＋ 技能修正 '+fmtMod(opts.dmgBonus):'')+' ＝ '+baseDmg+(mult>1?' × '+mult+(opts.skillDouble?'（渾身斬り'+(mult===3?'・会心':'')+'）':'（クリティカル）'):'')+(holyDmg?' ＋ 聖なる光 '+holyDmg:'');
rollEntry(' <span class="die-face">'+h.roll+'</span> ＋ 修正 '+fmtMod(bonus)+' ＝ <b>'+h.total+'</b> ／ AC '+S.enemy.ac+' → <b>命中！</b> ダメージ <b>'+dmg+'</b>（'+dmgDetail+'）'+(h.crit?' <span class="crit">クリティカル！</span>':'')+(holyDmg?' 聖なる光がアンデッドを焼く！':''));
renderAll();
if(S.enemy.hp<=0) winBattle(); else enemyTurn();
});
}
function playerSkill(){
if(S.clsKey==='fighter'){
if(S.skillCooldown>0){ sys('渾身斬りはクールダウン中だ（あと1ターン）。','bad'); battleMenu(); return;}
S.skillCooldown=2; /* enemyTurnで1減るため、次の自分のターンは使用不可 */
sys('<b>渾身斬り！</b> 全身の力を込めた一撃（命中 −2／ダメージ2倍、会心時は3倍）。使用後は1ターン再使用できない。');
playerAttack({toHit:-2, dmgDice:1, forceCrit:false, skillDouble:true});
return;
}
if(S.clsKey==='mage'){
if(S.mp<5){ sys('MPが足りない！（必要 5／現在 '+S.mp+'）','bad'); battleMenu(); return;}
S.mp-=5;
var dmgRolls=rollDice(3,6);
var dmg=sum(dmgRolls)+mod(S.stats.INT);
S.enemy.hp-=Math.max(1,dmg);
sys('<b>ファイアボール！</b> 炎の塊が炸裂し、<b>'+Math.max(1,dmg)+'</b> ダメージ（3d6 = '+dmgRolls.join('+')+' ＋ INT修正 '+fmtMod(mod(S.stats.INT))+'）。');
logHistory('ファイアボール','3d6+INT', Math.max(1,dmg));
renderAll();
if(S.enemy.hp<=0) winBattle(); else enemyTurn();
return;
}
if(S.clsKey==='rogue'){
sys('<b>急所狙い！</b> 影から刃が閃く（会心率アップ）。');
var atkBonus=mod(S.stats.DEX)+3;
var h=hitRoll(atkBonus, S.enemy.ac);
animateBigDie(20, h.roll, '<b>急所狙い</b>　1d20 = '+h.roll, function(){
logHistory('急所狙い','1d20'+fmtMod(atkBonus)+' vs AC'+S.enemy.ac, h.roll+fmtMod(atkBonus)+'='+h.total+' '+(h.hit?'命中':'外れ'));
if(!h.hit){ rollEntry(' <span class="die-face">'+h.roll+'</span> ＋ 修正 '+fmtMod(atkBonus)+'（DEX修正 '+fmtMod(mod(S.stats.DEX))+' ＋ 技能 +3）＝ <b>'+h.total+'</b> ／ AC '+S.enemy.ac+' → <b>ミス</b>'); enemyTurn(); return;}
var crit = h.roll>=15;
var dmgRolls=rollDice(crit?2:1, S.cls.weaponDie);
var dexBonus=Math.max(0,mod(S.stats.DEX));
var critBonus=crit?d(6):0;
var dmg=sum(dmgRolls)+dexBonus+critBonus;
S.enemy.hp-=dmg;
rollEntry(' <span class="die-face">'+h.roll+'</span> ＋ 修正 '+fmtMod(atkBonus)+'（DEX修正 '+fmtMod(mod(S.stats.DEX))+' ＋ 技能 +3）＝ <b>'+h.total+'</b> ／ AC '+S.enemy.ac+' → <b>命中！</b> ダメージ <b>'+dmg+'</b>（'+(crit?2:1)+'d'+S.cls.weaponDie+' = '+dmgRolls.join('+')+' ＋ DEX修正 '+fmtMod(dexBonus)+(critBonus?' ＋ 急所 +'+critBonus:'')+'）'+(crit?' <span class="crit">急所を貫いた！</span>':''));
renderAll();
if(S.enemy.hp<=0) winBattle(); else enemyTurn();
});
return;
}
/* cleric */
clearActions();
addAction('ヒール（MP4）','自分のHPを 2d6+4 回復する', function(){
if(S.mp<4){ sys('MPが足りない！（必要 4）','bad'); battleMenu(); return;}
S.mp-=4;
var rolls=rollDice(2,6), healRoll=sum(rolls)+4;
var heal=Math.min(healRoll, S.maxHp-S.hp);
S.hp+=heal;
sys('<b>ヒール！</b> 温かな光が傷を塞ぎ、HPが <b>'+heal+'</b> 回復した（2d6 = '+rolls.join('+')+' ＋ 修正 +4 ＝ '+healRoll+(heal<healRoll?'、上限のため実際は '+heal:'')+'）。');
logHistory('ヒール','2d6+4', heal);
renderAll(); enemyTurn();
});
addAction('聖撃（MP3）','アンデッドに特に効く聖なる打撃', function(){
if(S.mp<3){ sys('MPが足りない！（必要 3）','bad'); battleMenu(); return;}
S.mp-=3; renderAll();
playerAttack({holy:true});
});
addAction('やめる','戦闘メニューに戻る', function(){ battleMenu();});
}
function usePotion(){
if(S.potions<=0){ battleMenu(); return;}
S.potions--;
var rolls=rollDice(2,8), healRoll=sum(rolls)+4;
var heal=Math.min(healRoll, S.maxHp-S.hp);
S.hp+=heal;
sys('ポーションを飲んだ。HPが <b>'+heal+'</b> 回復（2d8 = '+rolls.join('+')+' ＋ 修正 +4 ＝ '+healRoll+(heal<healRoll?'、上限のため実際は '+heal:'')+'）。残り '+S.potions+' 個。');
logHistory('ポーション','2d8+4', heal);
renderAll();
if(S.enemy) enemyTurn();
}
function enemyTurn(){
if(!S.enemy || S.over) return;
S.busy=true;
wait(650).then(function(){
if(!S.enemy || S.over){ S.busy=false; return;}
var e=S.enemy;
var h=hitRoll(e.atkMod, playerAC());
animateBigDie(20, h.roll, '<b>'+e.name+' の攻撃</b>　1d20 = '+h.roll, function(){
logHistory(e.name+'の攻撃','1d20'+fmtMod(e.atkMod)+' vs AC'+playerAC(), h.roll+fmtMod(e.atkMod)+'='+h.total+' '+(h.hit?'命中':'外れ'));
if(S.skillCooldown>0) S.skillCooldown--;
if(!h.hit){
rollEntry(' <span class="die-face">'+h.roll+'</span> ＋ 修正 '+fmtMod(e.atkMod)+' ＝ <b>'+h.total+'</b> ／ AC '+playerAC()+' → <b>回避！</b> 攻撃は空を切った。');
S.busy=false; S.defending=false; renderAll(); battleMenu(); return;
}
var dmgRolls=rollDice(1, e.atkDie);
var baseDmg=sum(dmgRolls)+e.atkMod;
var dmg=baseDmg*(h.crit?2:1);
if(S.defending) dmg=Math.max(1, Math.floor(dmg/2));
dmg=Math.max(1,dmg);
S.hp-=dmg;
rollEntry(' <span class="die-face">'+h.roll+'</span> ＋ 修正 '+fmtMod(e.atkMod)+' ＝ <b>'+h.total+'</b> ／ AC '+playerAC()+' → <b>命中</b>、<b>'+dmg+'</b> ダメージを受けた（1d'+e.atkDie+' = '+dmgRolls.join('+')+' ＋ 修正 '+fmtMod(e.atkMod)+' ＝ '+baseDmg+(h.crit?' × 2（クリティカル）':'')+(S.defending?'、防御で半減':'')+'）'+(h.crit?' <span class="crit">クリティカル…</span>':''));
S.defending=false;
S.busy=false;
renderAll();
if(S.hp<=0) gameOver(); else battleMenu();
});
});
}
function winBattle(){
var e=S.enemy;
S.kills++;
var gold=e.gold + d(10);
S.gold+=gold;
sys('<b>'+e.name+' を倒した！</b> 経験値 <b>'+e.exp+'</b> EXP／ <b>'+gold+'</b> G を手に入れた。','good');
logHistory('戦闘勝利', e.name, '+'+e.exp+'EXP');
S.enemy=null;
if(S.skillCooldown>0) S.skillCooldown--;
var cb=S.afterBattle; S.afterBattle=null;
gainExp(e.exp);
renderAll();
wait(500).then(function(){ if(cb) cb('win');});
}
function gainExp(n){
S.exp+=n;
while(S.exp>=S.expNext){
S.exp-=S.expNext; S.level++; S.expNext=Math.floor(S.expNext*1.6);
S.maxHp+=d(8)+2; S.maxMp+=4;
S.hp=S.maxHp; S.mp=S.maxMp;
var keys=['STR','DEX','INT','CON','CHA'];
var up=keys[d(5)-1];
S.stats[up]+=1;
sys('<b>レベルアップ！ Lv.'+S.level+'</b> になった。HP・MPが全回復し、'+up+' が 1 上がった！'+(up==='DEX'?' ACは '+playerAC()+' になった。':''),'good');
logHistory('レベルアップ','Lv.'+S.level, up+'+1');
}
}
function gameOver(){
S.over=true; S.hp=0; S.wipes++; clearActions();
var donation=Math.floor(S.gold*0.1);
S.gold-=donation;
renderAll();
gm('目の前が暗くなる。……だが、物語はここで終わらない。村の神殿で目覚めた君は、経験と装備をそのままに、HP全回復で冒険へ戻ることができる。');
sys('<b>全滅…しかし神殿の加護で復活した。</b> 所持金の10%（'+donation+' G）を寄付した。残り所持金 '+S.gold+' G。（全滅 '+S.wipes+' 回目）','bad');
addAction('神殿から冒険に戻る','HP・MP全回復で、倒れたシーンの最初からやり直す', function(){
S.over=false; S.hp=S.maxHp; S.mp=S.maxMp; S.enemy=null; S.afterBattle=null;
renderAll();
gm('神殿のベッドから身を起こし、君は倒れた場所へと戻ってきた。');
S.checkpoint();
}, true);
}

/* free roller */
document.querySelectorAll('[data-free]').forEach(function(b){
b.addEventListener('click', function(){
var sides=parseInt(b.getAttribute('data-free'),10);
if(gameRoll) return;
var v=d(sides);
animateBigDie(sides, v, '<b>1d'+sides+'</b> = '+v, null, 'FREE ROLL');
logHistory('フリーロール','1d'+sides, v);
});
});

