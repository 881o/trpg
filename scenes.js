"use strict";
/* ================= scenes ================= */
function proceed(label, fn){
  clearActions();
  addAction(label, null, fn, true);
}
function takeDamage(n, why){
  S.hp-=n;
  sys('<b>'+n+' ダメージ</b>を受けた（'+why+'）。HP '+Math.max(0,S.hp)+' / '+S.maxHp, 'bad');
  renderAll();
  if(S.hp<=0){ gameOver(); return true; }
  return false;
}

function sceneIntro(){
  S.checkpoint=sceneIntro;
  setScene('シーン1：酒場「月影亭」','依頼');
  gm('雨上がりの夕暮れ。辺境の村エルムの酒場「月影亭」は、冒険者たちの喧騒に満ちている。カウンターの奥から、村長の代理だという老婆ミラが君に声をかけた。');
  gm('「霧の遺跡に眠る<b>聖剣ルーメン</b>を取り戻してほしい。あの剣の光だけが、村を覆う呪いの霧を払えるのじゃ。報酬は200ゴールド。用意できるのはそれが精一杯でな……」');
  introChoices();
}
function introChoices(){
  clearActions();
  addAction('依頼を受ける','報酬200Gで聖剣の回収を引き受ける', function(){
    gm('「おお、ありがたい！　遺跡は北の霧の森の奥じゃ。どうか無事に帰ってきておくれ」');
    sys('クエスト「失われた聖剣」を受諾した。目的地：霧の森の遺跡。');
    proceed('村を出発する', sceneRoad);
  }, true);
  if(!S.negotiated){
    addAction('報酬を交渉する','CHA判定・難易度10 ― 成功で前金50G', function(){
      doCheck('CHA', 10, '交渉（CHA）', function(ok){
        S.negotiated=true;
        if(ok){ S.gold+=50; sys('交渉成功！ ミラは渋い顔をしながらも、前金 <b>50 G</b> を差し出した。','good'); }
        else { gm('「すまぬが、これ以上の色は付けられぬのじゃ……」交渉は実らなかった。'); }
        renderAll(); introChoices();
      });
    });
  }
  if(!S.askedLore){
    addAction('遺跡について聞く','INT判定・難易度9 ― 成功で守護者の弱点を知る', function(){
      doCheck('INT', 9, '知識（INT）', function(ok){
        S.askedLore=true;
        if(ok){ S.knowWeak=true; sys('酒場の古老が教えてくれた。「遺跡の守護者は<b>聖なる光</b>を恐れる。あと、石扉の謎は“声”にまつわるものだそうだ」。','good'); }
        else { gm('誰も詳しいことは知らなかった。ただ「霧の中で声がしても、決して返事をするな」という忠告だけが残った。'); }
        introChoices();
      });
    });
  }
}

function sceneRoad(){
  S.checkpoint=sceneRoad;
  setScene('シーン2：霧の森への道','探索');
  gm('翌朝。村を出て北へ進むと、やがて道は霧に沈んだ。木々の間から鳥の声は消え、自分の足音だけがやけに大きく響く。');
  gm('道端に、苔むした古い道標と、倒れた荷車の残骸がある。何か使えるものが残っているかもしれない。');
  clearActions();
  addAction('荷車の残骸を調べる','INT判定・難易度9 ― 成功でポーション発見', function(){
    doCheck('INT', 9, '探索（INT）', function(ok){
      if(ok){ S.potions+=1; sys('荷車の奥から <b>ポーション ×1</b> を見つけた！','good'); }
      else { sys('めぼしいものは見つからなかった。霧が少し濃くなった気がする。'); }
      renderAll();
      proceed('森の奥へ進む', sceneForestBattle);
    });
  });
  addAction('足を速めて進む','寄り道せず遺跡を目指す', function(){
    gm('君は霧をかき分け、足早に森の奥へと進んだ。');
    proceed('森の奥へ進む', sceneForestBattle);
  });
}

function sceneForestBattle(){
  S.checkpoint=sceneForestBattle;
  setScene('シーン3：霧の森','戦闘');
  gm('――ガサッ。霧の向こうで枝が折れる音。次の瞬間、錆びた剣を振りかざした<b>ゴブリン</b>が飛び出してきた！');
  startBattle(
    { name:'霧の森のゴブリン', mark:'ゴ', desc:'霧に紛れて旅人を襲う小鬼。油断は禁物だ。', hp:14, ac:10, atkDie:6, atkMod:0, exp:40, gold:15 },
    function(result){ sceneCamp(false, result); }
  );
}

function sceneCamp(fromRevive, battleResult){
  if(S.over) return;
  S.checkpoint=function(){ sceneCamp(true); };
  setScene('シーン4：森の空き地','休息');
  if(fromRevive) gm('焚き火の跡が残る空き地だ。遺跡の入口はこの先にある。');
  else if(battleResult==='fled') gm('ゴブリンから逃げ延び、君は小さな空き地にたどり着いた。霧はここでは薄く、焚き火の跡もある。遺跡の入口はこの先だ。少し休んでいくこともできる。');
  else gm('ゴブリンを退け、君は小さな空き地に出た。霧はここでは薄く、焚き火の跡もある。遺跡の入口はこの先だ。少し休んでいくこともできる。');
  clearActions();
  addAction('野営してしっかり休む','HP・MP全回復（休息1回）', function(){
    S.rests++; S.hp=S.maxHp; S.mp=S.maxMp;
    sys('焚き火を囲んで体を休めた。<b>HP・MPが全回復</b>した。','good');
    renderAll();
    if(d(6)===6){
      gm('――しかし、夜の静寂を破って茂みが揺れた。匂いを嗅ぎつけた<b>もう一匹のゴブリン</b>だ！');
      startBattle(
        { name:'野営を襲うゴブリン', mark:'ゴ', desc:'焚き火の匂いに釣られて現れた。', hp:12, ac:10, atkDie:4, atkMod:0, exp:35, gold:10 },
        function(){ proceed('遺跡の入口へ向かう', sceneRuinsEntrance); }
      );
    } else {
      proceed('遺跡の入口へ向かう', sceneRuinsEntrance);
    }
  });
  addAction('短く休んで先を急ぐ','HPを50%回復', function(){
    var heal=Math.min(Math.floor(S.maxHp*0.5), S.maxHp-S.hp);
    S.hp+=heal;
    sys('水を飲み、息を整えた。HPが <b>'+heal+'</b> 回復した。');
    renderAll();
    proceed('遺跡の入口へ向かう', sceneRuinsEntrance);
  });
  addAction('休まず進む','回復なしで遺跡へ', function(){
    proceed('遺跡の入口へ向かう', sceneRuinsEntrance);
  });
}

function sceneRuinsEntrance(){
  S.checkpoint=sceneRuinsEntrance;
  setScene('シーン5：遺跡の入口','探索');
  gm('霧の奥に、崩れかけた石造りの門が姿を現した。入口の床には、うっすらと幾何学模様が刻まれている――詳しい者なら、これが<b>罠の紋様</b>だと気づくだろう。');
  clearActions();
  addAction('紋様を調べて罠を解除する','DEX判定・難易度11', function(){
    doCheck('DEX', 11, '罠解除（DEX）', function(ok){
      if(ok){ sys('カチリ、と小さな音。罠は無事に解除された。','good'); proceed('遺跡の中へ入る', sceneSkeleton); }
      else {
        gm('指先が紋様に触れた瞬間、床から石の矢が飛んだ！');
        if(!takeDamage(d(6)+1, '石の矢の罠')) proceed('痛みをこらえて中へ入る', sceneSkeleton);
      }
    });
  });
  addAction('紋様を大胆に飛び越える','DEX判定・難易度9 ― 失敗時の代償は大きい', function(){
    doCheck('DEX', 9, '跳躍（DEX）', function(ok){
      if(ok){ sys('見事な跳躍！ 罠の上を軽やかに越えた。','good'); proceed('遺跡の中へ入る', sceneSkeleton); }
      else {
        gm('着地が乱れた――紋様が光り、石の矢が雨のように降り注ぐ！');
        if(!takeDamage(d(8)+1, '石の矢の罠')) proceed('痛みをこらえて中へ入る', sceneSkeleton);
      }
    });
  });
  addAction('観察して安全な道を探す','INT判定・難易度10', function(){
    doCheck('INT', 10, '観察（INT）', function(ok){
      if(ok){ sys('踏んではいけない石と、安全な石の並びが見抜けた。無傷で通過できる。','good'); proceed('遺跡の中へ入る', sceneSkeleton); }
      else {
        gm('見極めきれないまま一歩踏み出すと、足元の石が沈んだ――！');
        if(!takeDamage(d(4)+1, '石の矢の罠')) proceed('痛みをこらえて中へ入る', sceneSkeleton);
      }
    });
  });
}

function sceneSkeleton(){
  S.checkpoint=sceneSkeleton;
  setScene('シーン6：死者の間','戦闘');
  gm('松明の火が揺れる広間。床に散らばっていた白骨が、カタカタと音を立てて組み上がっていく――<b>スケルトン・ウォリアー</b>だ。空洞の眼窩が、君を捉えた。');
  startBattle(
    { name:'スケルトン・ウォリアー', mark:'骨', desc:'遺跡の守り手だった兵士の亡骸。アンデッド。', hp:20, ac:11, atkDie:6, atkMod:1, exp:70, gold:30, undead:true },
    function(){ sceneTreasure(); }
  );
}

function sceneTreasure(){
  S.checkpoint=sceneTreasure;
  setScene('シーン7：宝物庫','探索');
  gm('死者の間の奥、小さな宝物庫。埃をかぶった木箱がひとつ、重い錠前で守られている。中から微かに金属の音がした。');
  clearActions();
  addAction('錠前を開ける','DEX判定・難易度11', function(){
    doCheck('DEX', 11, '開錠（DEX）', function(ok){
      if(ok){ S.treasures++; S.gold+=80; S.potions+=1; sys('錠前が開いた！ 中身は <b>80 G</b> と <b>ポーション ×1</b>、そして古い銀の指輪（秘宝）。','good'); renderAll(); proceed('最深部へ進む', sceneRiddle); }
      else {
        gm('錠前から針が飛び出した！');
        if(!takeDamage(d(6), '針の罠')){ S.gold+=20; renderAll(); sys('箱は半分だけ開き、<b>20 G</b> だけ取り出せた。'); proceed('最深部へ進む', sceneRiddle); }
      }
    });
  });
  addAction('力ずくでこじ開ける','STR判定・難易度11', function(){
    doCheck('STR', 11, '腕力（STR）', function(ok){
      if(ok){ S.treasures++; S.gold+=50; sys('木箱は豪快に割れた！ <b>50 G</b> と古い銀の指輪（秘宝）を手に入れた。','good'); renderAll(); proceed('最深部へ進む', sceneRiddle); }
      else {
        gm('びくともしない。反動で腕を痛めた。');
        if(!takeDamage(d(4), '無理な力仕事')) proceed('諦めて最深部へ進む', sceneRiddle);
      }
    });
  });
  addAction('開けずに先へ進む','時間は有限だ', function(){
    gm('君は宝箱に背を向け、最深部への階段を下りた。');
    proceed('最深部へ進む', sceneRiddle);
  });
}

var riddleFails=0;
function sceneRiddle(){
  S.checkpoint=sceneRiddle;
  riddleFails=0;
  setScene('シーン8：石扉の謎','謎解き');
  gm('最深部への道を、文字の刻まれた石扉が塞いでいる。君が近づくと、石の口がゆっくりと動いた。');
  gm('「我は門番。問いに答えよ。<b>“口を持たずに語り、耳を持たずに聞く。体はなくとも、風の中で生きる。私は何だ？”</b>」');
  if(S.knowWeak) sys('酒場の古老の言葉を思い出した――「石扉の謎は“声”にまつわる」。');
  riddleChoices();
}
function riddleChoices(){
  clearActions();
  function wrong(answer){
    riddleFails++;
    gm('「違う」と石扉が唸り、衝撃波が君を打った。');
    if(takeDamage(d(4), '石扉の反撃')) return;
    if(riddleFails>=2){
      gm('二度の衝撃で石扉に亀裂が走り、やがて重い音を立てて崩れ落ちた。力ずくの突破だ。');
      proceed('最深部へ進む', sceneBossIntro);
    } else {
      riddleChoices();
    }
  }
  var choices=[['「こだま（山彦）」', function(){
    sys('正解！ 石扉が静かに開いていく。経験値 <b>20 EXP</b> を手に入れた。','good');
    logHistory('謎解き正解','石扉の問い','+20EXP');
    gainExp(20); renderAll();
    gm('「……見事。通るがよい、知恵ある者よ」');
    proceed('最深部へ進む', sceneBossIntro);
  }], ['「影」', function(){ wrong('影'); }], ['「風そのもの」', function(){ wrong('風'); }]];
  choices.sort(function(){ return Math.random()-0.5; });
  choices.forEach(function(c){ addAction(c[0], null, c[1]); });
}

function sceneBossIntro(){
  S.checkpoint=sceneBossIntro;
  setScene('最終シーン：聖剣の祭壇','決戦');
  gm('扉の先は円形の祭壇。中央の台座に、淡く光る<b>聖剣ルーメン</b>が突き立てられている。だが、剣に手を伸ばした瞬間、祭壇の影が膨れ上がった。');
  gm('「その剣は渡さん」と、甲冑の騎士が姿を現す。かつて剣を守る誓いを立て、今も死して守り続ける<b>闇の騎士レヴナント</b>だ。');
  if(S.knowWeak) sys('古老の言い伝えどおり、レヴナントは聖なる光を恐れるはずだ。僧侶の「聖撃」が活きるかもしれない。');
  bossActions();
}
function bossActions(){
  clearActions();
  addAction('剣を掲げて決戦に臨む','ボス戦 ― 闇の騎士レヴナント', function(){
    startBattle(
      { name:'闇の騎士レヴナント', mark:'騎', desc:'聖剣を守り続ける亡霊騎士。アンデッド。', hp:36, ac:12, atkDie:8, atkMod:2, exp:150, gold:100, undead:true },
      function(result){
        if(result==='fled') sceneBossFled(); else sceneEnding(false);
      }
    );
  }, true);
  var potBtn=addAction('まずポーションで立て直す','ポーションを使ってから戦う（残り '+S.potions+'）', function(){
    if(S.potions>0 && S.hp<S.maxHp){ usePotion(); }
    else sys('ポーションは不要か、もう残っていない。');
    bossActions();
  });
  if(S.potions<=0) potBtn.disabled=true;
}
function sceneBossFled(){
  S.checkpoint=sceneBossFled;
  setScene('最終シーン：祭壇の入口','決戦');
  gm('君は祭壇から逃げ出した。だが背後では、レヴナントが静かに剣の前へ戻っていく。このまま村へ帰れば、霧は晴れない。');
  clearActions();
  addAction('覚悟を決めて祭壇へ戻る','ボスに再挑戦する', function(){
    startBattle(
      { name:'闇の騎士レヴナント', mark:'騎', desc:'聖剣を守り続ける亡霊騎士。アンデッド。', hp:36, ac:12, atkDie:8, atkMod:2, exp:150, gold:100, undead:true },
      function(result){ if(result==='fled') sceneBossFled(); else sceneEnding(false); }
    );
  }, true);
  addAction('村へ帰る','クエストを諦める', function(){ sceneEnding(true); });
}

function sceneEnding(escaped){
  setScene('エンディング','結末');
  S.enemy=null; renderAll();
  var rank, score=0;
  if(escaped){
    rank='C';
    gm('君は聖剣を持ち帰ることができなかった。霧は今も村を覆っている。だが、生きて帰れたこと自体が、次の挑戦への切符だ。村長は静かに言った。「また、頼めるじゃろうか」――物語は、まだ続く。');
  } else {
    S.gold+=200; renderAll();
    score += Math.round(S.hp/S.maxHp*40);
    score += S.treasures*20 + S.level*8 + (S.checksAll? Math.round(S.checksOk/S.checksAll*20):0);
    rank = score>=95 ? 'S' : (score>=75 ? 'A' : (score>=55 ? 'B' : 'C'));
    gm('レヴナントの甲冑が光の粒子となって崩れ落ちる。「……ありがとう。ようやく、眠れる」と、かすかな声が聞こえた気がした。君は<b>聖剣ルーメン</b>を手に取り、霧の晴れていく森を村へと帰った。');
    gm('村に剣の光が戻ると、人々の歓声が上がった。報酬の <b>200 G</b> と、ミラの手作りの干し肉が君の手に渡された。こうして、'+S.name+'の最初の冒険は語り継がれる伝説の第一章となった。');
  }
  var rankEl=addEntry('<div class="ending-rank">'+rank+'</div><div style="text-align:center; font-weight:700;">冒険ランク</div>', 'sys good');
  renderAll();
  sys('<b>最終記録</b> ― Lv.'+S.level+'／倒した敵 '+S.kills+'／判定成功 '+S.checksOk+'/'+S.checksAll+'／秘宝 '+S.treasures+'／全滅 '+S.wipes+' 回／休息 '+S.rests+' 回／所持金 '+S.gold+' G／残りHP '+Math.max(0,S.hp)+'/'+S.maxHp);
  logHistory('セッション終了','ランク '+rank, 'Lv.'+S.level);
  clearActions();
  addAction('新しいキャラクターで遊ぶ','キャラクター作成からやり直す', function(){ restartGame(); }, true);
}
function restartGame(){
  S=null; rolledStats=null; rolledDice=null; riddleFails=0;
  logEl.innerHTML=''; clearActions();
  historyEl.innerHTML='<li><span>まだロールはない</span><b>―</b></li>'; historyEmpty=true;
  bigDie.textContent='―'; bigLabel.textContent='まだ振っていない。好きなダイスを振れる';
  var tag=document.getElementById('dice-tag'); if(tag) tag.textContent='FREE ROLL';
  miniDice.innerHTML='';
  document.getElementById('stat-preview').innerHTML='<tr><td colspan="4" style="color:var(--muted); font-size:13px;">まだ振っていない。ダイスを振ると STR（筋力）／DEX（敏捷）／INT（知力）／CON（体力）／CHA（魅力）が決まる。</td></tr>';
  document.getElementById('prev-hp').textContent='―';
  document.getElementById('prev-mp').textContent='―';
  document.getElementById('btn-start').disabled=true;
  document.getElementById('screen-game').classList.remove('on');
  document.getElementById('screen-create').style.display='';
  window.scrollTo({top:0, behavior:'smooth'});
}
