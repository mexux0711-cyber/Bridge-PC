// Superior Bridge · IMe and hirxs · GPL-3.0
// Data-only design model for ordered Bedrock forms. No evaluation of imported JS.
(() => {
'use strict';
const versions=Object.freeze({'2.0.0':'1.21.90','2.1.0':'1.26.30','2.2.0':'1.26.50','2.3.0':'1.26.60','2.4.0':'1.26.70'});
const controls=['toggle','slider','textField','dropdown'];
const forms=['CustomForm','MessageBox','ActionFormData','ModalFormData','MessageFormData'];
const actions=['message','bar','close','buy','give','sound','function','set','open','score','show','hide','enable','disable','text'];
const operators=['value','eq','ne','gte','lte','gt','lt','not','and','or','add','sub','mul','div','concat'];
const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k);
const copy=o=>JSON.parse(JSON.stringify(o));
const quote=o=>JSON.stringify(o).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const arr=x=>Array.isArray(x)?x:[];
const validName=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
const itemId=s=>typeof s==='string'&&/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(s)&&s.length<=128;
const slug=s=>{
 const raw=String(s||'').toLowerCase().replace(/[^a-z0-9_]/g,'_').replace(/^_+/,'').slice(0,50)||'form';
 return /^[a-z]/.test(raw)&&validName(raw)?raw:'ui_'+raw;
};
const es=lang=>String(lang||'').toLowerCase().startsWith('es');
const locale=lang=>(en,sp)=>es(lang)?sp:(globalThis.SBUIStrings?.(en,lang||'en')||en);
// Keep the authored language when a project moves to another device. These
// labels become initial editable pack text and do not follow later UI changes.
globalThis.SBUIStrings?.add?.(`
Section|Sección|Seção|Section|Bereich|Раздел|分区|區段|セクション|섹션|Sectie
Select|Elegir|Selecionar|Choisir|Auswählen|Выбрать|选择|選擇|選択|선택|Kiezen
Choose|Elige|Escolha|Choisir|Auswählen|Выберите|请选择|請選擇|選んでください|선택하세요|Kies
Selected|Seleccionado|Selecionado|Sélectionné|Ausgewählt|Выбрано|已选择|已選取|選択済み|선택됨|Geselecteerd
First|Primero|Primeiro|Premier|Erste|Первый|第一项|第一項|最初|첫 번째|Eerste
Second|Segundo|Segundo|Deuxième|Zweite|Второй|第二项|第二項|2 番目|두 번째|Tweede
My form|Mi formulario|Meu formulário|Mon formulaire|Mein Formular|Моя форма|我的表单|我的表單|マイフォーム|내 양식|Mijn formulier
My settings|Mis ajustes|Minhas configurações|Mes paramètres|Meine Einstellungen|Мои настройки|我的设置|我的設定|自分の設定|내 설정|Mijn instellingen
Audio|Sonido|Áudio|Audio|Audio|Звук|音频|音訊|サウンド|오디오|Geluid
Music|Música|Música|Musique|Musik|Музыка|音乐|音樂|音楽|음악|Muziek
Volume|Volumen|Volume|Volume|Lautstärke|Громкость|音量|音量|音量|음량|Volume
Difficulty|Dificultad|Dificuldade|Difficulté|Schwierigkeitsgrad|Сложность|难度|難度|難易度|난이도|Moeilijkheid
Easy|Fácil|Fácil|Facile|Einfach|Легко|简单|簡單|イージー|쉬움|Makkelijk
Normal|Normal|Normal|Normale|Normal|Нормально|普通|普通|ノーマル|보통|Normaal
Hard|Difícil|Difícil|Difficile|Schwer|Сложно|困难|困難|ハード|어려움|Moeilijk
Saved for this player|Guardado por jugador|Salvo para este jogador|Enregistré pour ce joueur|Für diesen Spieler gespeichert|Сохранено для этого игрока|已为此玩家保存|已為此玩家儲存|このプレイヤー用に保存済み|이 플레이어에게 저장됨|Voor deze speler opgeslagen
Market|Mercado|Mercado|Marché|Markt|Рынок|市场|市場|市場|시장|Markt
Supplies|Suministros|Suprimentos|Provisions|Vorräte|Припасы|补给|補給|食料|보급품|Voorraden
Coins ·|Monedas ·|Moedas ·|Pièces ·|Münzen ·|Монеты ·|金币 ·|金幣 ·|コイン ·|코인 ·|Munten ·
Apple|Manzana|Maçã|Pomme|Apfel|Яблоко|苹果|蘋果|リンゴ|사과|Appel
Bread|Pan|Pão|Pain|Brot|Хлеб|面包|麵包|パン|빵|Brood
Purchased|Compra realizada|Compra concluída|Achat effectué|Gekauft|Покупка совершена|购买成功|購買成功|購入しました|구매 완료|Gekocht
Not enough coins|No tienes suficientes monedas|Moedas insuficientes|Pas assez de pièces|Nicht genug Münzen|Недостаточно монет|金币不足|金幣不足|コインが足りません|코인이 부족합니다|Te weinig munten
Add two numbers|Suma dos números|Some dois números|Additionner deux nombres|Zwei Zahlen addieren|Сложить два числа|将两个数相加|將兩個數相加|2 つの数を足す|두 수 더하기|Twee getallen optellen
Continue?|¿Continuar?|Continuar?|Continuer ?|Fortfahren?|Продолжить?|继续吗？|要繼續嗎？|続けますか？|계속할까요?|Doorgaan?
Confirm your choice.|Confirma tu elección.|Confirme sua escolha.|Confirmez votre choix.|Bestätige deine Wahl.|Подтвердите выбор.|请确认你的选择。|請確認你的選擇。|選択を確認してください。|선택을 확인하세요.|Bevestig je keuze.
Confirm|Confirmar|Confirmar|Confirmer|Bestätigen|Подтвердить|确认|確認|確認|확인|Bevestigen
Confirmed|Confirmado|Confirmado|Confirmé|Bestätigt|Подтверждено|已确认|已確認|確認済み|확인됨|Bevestigd
Choose a player|Elige a un jugador|Escolha um jogador|Choisir un joueur|Spieler auswählen|Выберите игрока|选择玩家|選擇玩家|プレイヤーを選択|플레이어 선택|Kies een speler
Selected {player}|Elegiste a {player}|Você escolheu {player}|Vous avez choisi {player}|{player} ausgewählt|Выбран игрок {player}|已选择 {player}|已選取 {player}|{player} を選択しました|{player} 선택됨|{player} gekozen
Categories|Categorías|Categorias|Catégories|Kategorien|Категории|分类|分類|カテゴリー|카테고리|Categorieën
Category|Categoría|Categoria|Catégorie|Kategorie|Категория|类别|類別|カテゴリー|카테고리|Categorie
Tools|Herramientas|Ferramentas|Outils|Werkzeuge|Инструменты|工具|工具|道具|도구|Gereedschap
Food|Comida|Comida|Nourriture|Essen|Еда|食物|食物|食料|음식|Eten
Pickaxe · Axe|Pico · Hacha|Picareta · Machado|Pioche · Hache|Spitzhacke · Axt|Кирка · Топор|镐 · 斧|鎬 · 斧|ツルハシ · 斧|곡괭이 · 도끼|Houweel · Bijl
Bread · Apple|Pan · Manzana|Pão · Maçã|Pain · Pomme|Brot · Apfel|Хлеб · Яблоко|面包 · 苹果|麵包 · 蘋果|パン · リンゴ|빵 · 사과|Brood · Appel
Guide|Guía|Guia|Guide|Führer|Проводник|向导|嚮導|ガイド|안내자|Gids
New quest|Nueva misión|Nova missão|Nouvelle quête|Neue Aufgabe|Новое задание|新任务|新任務|新しいクエスト|새 퀘스트|Nieuwe opdracht
Explore the valley?|¿Explorar el valle?|Explorar o vale?|Explorer la vallée ?|Das Tal erkunden?|Исследовать долину?|探索山谷吗？|要探索山谷嗎？|谷を探索しますか？|계곡을 탐험할까요?|De vallei verkennen?
Yes|Sí|Sim|Oui|Ja|Да|是|是|はい|예|Ja
Head north|Ve al norte|Vá para o norte|Allez vers le nord|Geh nach Norden|Идите на север|向北走|向北走|北へ進もう|북쪽으로 가세요|Ga naar het noorden
Later|Después|Depois|Plus tard|Später|Позже|稍后|稍後|あとで|나중에|Later
Main menu|Menú principal|Menu principal|Menu principal|Hauptmenü|Главное меню|主菜单|主選單|メインメニュー|주 메뉴|Hoofdmenu
Help|Ayuda|Ajuda|Aide|Hilfe|Помощь|帮助|說明|ヘルプ|도움말|Help
Follow the path|Sigue el camino|Siga o caminho|Suivez le chemin|Folge dem Weg|Следуйте по тропе|沿小路走|沿小徑走|道に沿って進もう|길을 따라가세요|Volg het pad
Continue|Continuar|Continuar|Continuer|Fortfahren|Продолжить|继续|繼續|続ける|계속|Doorgaan
Free an inventory slot first.|Libera un espacio en el inventario.|Libere um espaço no inventário.|Libérez une case de votre inventaire.|Mache zuerst einen Inventarplatz frei.|Освободите ячейку инвентаря.|请先腾出一个物品栏格子。|請先騰出一格物品欄。|インベントリを 1 マス空けてください。|먼저 보관함 한 칸을 비우세요.|Maak eerst een vakje vrij in je inventaris.
`);
const isInput=i=>controls.includes(i.type);
const form=d=>d.form||(d.kind==='ddui'?'CustomForm':'ActionFormData');
const version=d=>d.uiVersion||(d.kind==='ddui'?'2.1.0':'2.0.0');
const minor=d=>Object.keys(versions).indexOf(version(d));
const objective=i=>i.objective||'coins';
const idPath=id=>'BP/scripts/'+id+'.js';
function types(doc) {
 const v=minor(doc);
 if(v<0)return [];
 switch(form(doc)){
  case 'CustomForm':return !v?[]:['button','label','header','divider','spacer',...controls,'closeButton',
   ...(v>=2?['image']:[]),...(v>=4?['multiButtonRow']:[])];
  case 'MessageBox':return v>0?['button']:[];
  case 'MessageFormData':return ['button'];
  case 'ActionFormData':return ['button','header','label','divider'];
  case 'ModalFormData':return [...controls,'header','label','divider'];
  default:return [];
 }
}
function control(type,id,lang='en'){
 const t=locale(lang), text={label:t('Information','Información'),header:t('Section','Sección'),button:t('Select','Elegir'),
  closeButton:t('Close','Cerrar'),toggle:t('Enabled','Activado'),slider:t('Level','Nivel'),dropdown:t('Choose','Elige'),
  textField:t('Name','Nombre')};
 const c={id,parent:null,type,text:text[type]||''};
 if(type==='button')Object.assign(c,{action:'message',message:t('Selected','Seleccionado')});
 if(type==='toggle')c.value=true;
 if(type==='textField')c.value='';
 if(type==='slider')Object.assign(c,{min:0,max:100,step:1,value:50});
 if(type==='dropdown')Object.assign(c,{value:0,options:[t('First','Primero'),t('Second','Segundo')]});
 if(type==='image')Object.assign(c,{texture:'',pack:''});
 if(type==='multiButtonRow')c.buttons=['A','B'].map(text=>({text,action:'message',message:text}));
 return c;
}
function template(key,id,lang='en',context={}){
 const t=locale(lang);
 id=slug(id||key);
 const doc={version:1,kind:'ddui',form:'CustomForm',uiVersion:'2.1.0',id,path:idPath(id),width:320,height:360,
  title:t('My form','Mi formulario'),items:[],trigger:'',locale:lang||'en'};
 function add(type,id,text,extra={}){
  const c=control(type,id,lang);
  if(text!==undefined)c.text=text;
  doc.items.push(Object.assign(c,extra));
 }
 function traditional(name){
  Object.assign(doc,{kind:'form',form:name,uiVersion:'2.0.0'});
 }
 const close=()=>add('closeButton','close');
 switch(key){
  case 'settings':
   doc.title=t('My settings','Mis ajustes');
   doc.trigger='minecraft:snowball';
   add('header','audio',t('Audio','Sonido'));
   add('toggle','music',t('Music','Música'),{persist:true});
   add('slider','volume',t('Volume','Volumen'),{persist:true,step:5,bind:{source:'music',property:'enabled',op:'value'}});
   add('label','summary','',{bind:{source:'volume',property:'text',op:'value',prefix:t('Volume ','Volumen '),suffix:'%'}});
   add('dropdown','level',t('Difficulty','Dificultad'),{persist:true,options:[t('Easy','Fácil'),t('Normal','Normal'),t('Hard','Difícil')],value:1});
   add('label','saved',t('Saved for this player','Guardado por jugador'));
   close();
   break;
  case 'shop':
   doc.title=t('Market','Mercado');
   doc.trigger='minecraft:spyglass';
   add('header','title',t('Supplies','Suministros'));
   add('label','balance','',{bind:{source:'$score',property:'text',op:'value',prefix:t('Coins · ','Monedas · ')},objective:'coins'});
   for(const [item,text,price] of [['apple',t('Apple','Manzana'),5],['bread',t('Bread','Pan'),8]]){
    add('button',item,text+' · '+price,{action:'buy',item:'minecraft:'+item,price,amount:1,objective:'coins',
     message:t('Purchased','Compra realizada'),failure:t('Not enough coins','No tienes suficientes monedas')});
   }
   close();
   break;
  case 'calculator':
   doc.title=t('Add two numbers','Suma dos números');
   add('slider','a','A',{value:2});
   add('slider','b','B',{value:3});
   add('label','result','',{bind:{source:'a',other:'b',property:'text',op:'add',prefix:'A + B = '}});
   close();
   break;
  case 'confirm':
   doc.form='MessageBox';
   doc.title=t('Continue?','¿Continuar?');
   doc.body=t('Confirm your choice.','Confirma tu elección.');
   add('button','ok',t('Confirm','Confirmar'),{message:t('Confirmed','Confirmado')});
   add('button','cancel',t('Cancel','Cancelar'),{action:'close',message:''});
   break;
  case 'players':
   traditional('ActionFormData');
   doc.title=t('Choose a player','Elige a un jugador');
   doc.players=true;
   add('button','pick','{player}',{message:t('Selected {player}','Elegiste a {player}')});
   break;
  case 'category':
   doc.title=t('Categories','Categorías');
   add('dropdown','group',t('Category','Categoría'),{options:[t('Tools','Herramientas'),t('Food','Comida')]});
   add('label','tools',t('Pickaxe · Axe','Pico · Hacha'),{bind:{source:'group',property:'visible',op:'eq',value:0}});
   add('label','food',t('Bread · Apple','Pan · Manzana'),{bind:{source:'group',property:'visible',op:'eq',value:1}});
   close();
   break;
  case 'score':
   doc.title=t('Score','Puntos');
   add('label','balance','',{bind:{source:'$score',property:'text',op:'value',prefix:t('Coins · ','Monedas · ')}});
   close();
   break;
  case 'dialogue':
  case 'notification':
   traditional('MessageFormData');
   doc.title=key==='dialogue'?t('Guide','Guía'):t('New quest','Nueva misión');
   doc.body=t('Explore the valley?','¿Explorar el valle?');
   add('button','yes',t('Yes','Sí'),{message:t('Head north','Ve al norte')});
   add('button','no',t('Later','Después'),{action:'close',message:''});
   break;
  case 'menu':
   traditional('ActionFormData');
   doc.title=t('Main menu','Menú principal');
   add('button','help',t('Help','Ayuda'),{message:t('Follow the path','Sigue el camino')});
   add('button','exit',t('Close','Cerrar'),{action:'close',message:''});
   break;
  case 'form':
   traditional('ModalFormData');
   add('textField','name',undefined,{persist:true});
   add('toggle','enabled',undefined,{persist:true});
   doc.submit=t('Save','Guardar');
   break;
  default:
   add('label','intro',t('Welcome','Bienvenido'));
   add('button','ok',t('Continue','Continuar'));
   close();
 }
 const older=context.targetVersion&&atLeast(context.targetVersion,versions['2.0.0'])&&!atLeast(context.targetVersion,versions['2.1.0']);
 if(older&&key==='settings'){
  traditional('ModalFormData');
  doc.items=doc.items.filter(isInput);
  for(const item of doc.items)delete item.bind;
  doc.submit=t('Save','Guardar');
 }else if(older&&key==='shop'){
  traditional('ActionFormData');
  doc.items=doc.items.filter(i=>i.type==='button');
 }else if(older&&key==='confirm')traditional('MessageFormData');
 try{
  const bp=JSON.parse(context.files?.['BP/manifest.json']?.replace(/^\ufeff/,''));
  const entry='BP/'+bp.modules.find(i=>i.type==='script')?.entry;
  if(entry.endsWith('.js')&&own(context.files,entry.slice(0,-2)+'ts')&&!own(context.files,entry))
   doc.path=doc.path.slice(0,-2)+'ts';
 }catch{/* Missing project dependencies are handled at review time. */}
 doc.name=doc.title;
 return doc;
}

// The existing visual flow model supplies edges, branch layout and reusable
// action validation. A purchase is a single atomic callback, never a chain
// of independently delivered client commands.
function flow(i){
 const nodes=[{id:'n1',type:'event',event:isInput(i)?'uiChange':'uiClick',title:i.text||i.type,x:0,y:0}];
 const f={v:1,nodes};
 const push=(type,props={},from=nodes.at(-1),port='next')=>{
  const n={id:'n'+(nodes.length+1),type,title:type,x:0,y:nodes.length*174,...props};
  from[port]=n.id;
  nodes.push(n);
  return n;
 };
 const gate=i.condition&&i.action?push('compare',{gate:true,key:i.condition.source==='$score'?objective(i.condition):i.condition.source,
  op:i.condition.op,amount:i.condition.value}):null;
 if(i.action==='buy'){
  const cond=push('compare',{key:objective(i),op:'gte',amount:i.price});
  push('change',{key:objective(i),op:'sub',amount:i.price});
  push('give',{value:i.item,amount:i.amount||1});
  push('message',{message:i.message||'Purchased'});
  push('message',{field:'failure',message:i.failure||'Insufficient balance'},cond,'otherwise');
 }else if(i.action){
  push(i.action,{message:i.message,value:i.action==='give'?i.item:i.actionValue,amount:i.amount||1,target:i.target});
 }
 if(gate&&i.condition.failure)push('message',{gate:true,message:i.condition.failure},gate,'otherwise');
 if(globalThis.FlowModel?.arrange&&globalThis.MobileFlowEngine)FlowModel.arrange(f);
 return f;
}


// Read a value only from an identified input, score or constant. The same
// total, side-effect-free evaluator is embedded in the generated script.
function evaluate(op,a,b) {
 switch(op){
  case 'eq':return a===b;
  case 'ne':return a!==b;
  case 'gt':return a>b;
  case 'lt':return a<b;
  case 'gte':return a>=b;
  case 'lte':return a<=b;
  case 'not':return !a;
  case 'and':return Boolean(a&&b);
  case 'or':return Boolean(a||b);
  case 'add':return Number(a)+Number(b);
  case 'sub':return Number(a)-Number(b);
  case 'mul':return Number(a)*Number(b);
  case 'div':return Number(b)===0?0:Number(a)/Number(b);
  case 'concat':return String(a)+String(b);
  default:return a;
 }
}
function bound(i,values,scores) {
 const b=i.bind;
 const get=k=>k==='$score'?(scores[i.objective||'coins']??0):values[k];
 const raw=evaluate(b.op,get(b.source),b.other?get(b.other):b.value);
 return b.property==='text'?(b.prefix||'')+String(raw)+(b.suffix||''):Boolean(raw);
}
function valueOf(i,v){
 if(i.type==='toggle')return typeof v==='boolean'?v:!!i.value;
 if(i.type==='slider')return Number.isFinite(v)&&v>=i.min&&v<=i.max?v:i.value;
 if(i.type==='dropdown')return Number.isInteger(v)&&v>=0&&v<i.options?.length?v:i.value;
 return typeof v==='string'?v.slice(0,512):String(i.value??'').slice(0,512);
}
function preview(doc,state={}){
 const values={...state.values};
 for(const i of doc.items)if(isInput(i))values[i.id]=valueOf(i,values[i.id]);
 const items=doc.items.map(i=>{
  const out={...i};
  if(i.bind&&['text','visible','enabled'].includes(i.bind.property))out[i.bind.property]=bound(i,values,state.scores||{});
  if(isInput(i))out.value=values[i.id];
  if(doc.players&&i.type==='button')out.text=String(i.text).replace('{player}',state.player||'Alex');
  return Object.assign(out,state.overrides?.[i.id]);
 });
 return {...doc,items};
}
function simulate(doc,state={},id,value){
 const s={...state,values:{...state.values},overrides:{...state.overrides},messages:[...arr(state.messages)].slice(-100),
  scores:{coins:20,...state.scores},inventory:{...state.inventory}};
 const view=preview(doc,s);
 for(const i of view.items)if(isInput(i)&&validName(i.id))s.values[i.id]=i.value;
 const lifecycle=node=>{
  if(!node||doc._import||doc.kind!=='ddui')return;
  if(node.action==='sound')s.messages.push('sound · '+node.actionValue);
  else if(['bar','message'].includes(node.action))s.messages.push(String(node.message));
 };
 const close=()=>{s.closed=true;lifecycle(doc.onClose)};
 if(!s.opened&&!s.closed){s.opened=true;lifecycle(doc.onOpen)}
 if(!id||s.closed||doc._import)return s;
 if(id==='$close'){close();return s}
 if(id==='$submit'&&form(doc)==='ModalFormData'){
  for(const i of view.items.filter(isInput))act(i);
  close();return s;
 }
 let i=view.items.find(x=>x.id===id);
 if(!i||i.visible===false||i.enabled===false)return s;
 if(i.type==='multiButtonRow')i=i.buttons?.[value];
 if(!i||i.enabled===false||i.visible===false)return s;
 if(i.type==='closeButton'){close();return s}
 if(isInput(i)&&validName(i.id))s.values[i.id]=valueOf(i,value);
 if(form(doc)!=='ModalFormData')act(i);
 if(!s.closed&&form(doc)!=='CustomForm'&&i.type==='button')close();
 return s;
 function act(i,visited=new Set()){
 if(visited.has(i))return;
 visited.add(i);
 const obj=objective(i),balance=s.scores[obj]??0;
 const msg=text=>s.messages.push(String(text||'').replace('{player}',s.player||'Alex'));
 if(!validName(obj))return s;
 const c=i.condition;
 if(c){
  const current=c.source==='$score'?s.scores[objective(c)]:s.values[c.source];
  if(current===undefined||!evaluate(c.op,current,c.value)){if(c.failure)msg(c.failure);return}
 }
 switch(i.action){
  case 'message':case 'bar':msg(i.message);break;
  case 'sound':case 'function':msg(i.action+' · '+(i.actionValue||''));break;
  case 'open':s.open=i.target;close();break;
  case 'close':if(form(doc)==='CustomForm')close();break;
  case 'buy':case 'give':
   if(!itemId(i.item)||!Number.isSafeInteger(i.amount??1)||(i.amount??1)<1)return s;
   if(i.action==='buy'){
    if(!Number.isSafeInteger(i.price)||i.price<1||balance<i.price){msg(i.failure||'Insufficient balance');break}
    s.scores[obj]=balance-i.price;
    msg(i.message||'Purchased');
   }
   s.inventory[i.item]=(s.inventory[i.item]||0)+(i.amount??1);
   break;
  case 'score':s.scores[obj]=balance+Number(i.amount);break;
  case 'set':
   if(validName(i.target)&&s.values[i.target]!==i.actionValue){
    const next=view.items.find(n=>n.id===i.target&&isInput(n));
    if(next){s.values[i.target]=i.actionValue;act(next,visited)}
   }
   break;
  case 'show':case 'hide':case 'enable':case 'disable':case 'text':
   if(validName(i.target)){
    const k=i.action==='text'?'text':['hide','show'].includes(i.action)?'visible':'enabled';
    s.overrides[i.target]={...s.overrides[i.target],[k]:k==='text'?i.actionValue:['show','enable'].includes(i.action)};
   }
 }
 }
}

const errors={
 path:['Use a relative .js or .ts file under BP/scripts.','Usa un archivo .js o .ts dentro de BP/scripts.'],
 identity:['Use a unique ID with letters, digits, underscores or dashes.','Usa un identificador único con letras, cifras, guiones o guiones bajos.'],
 structure:['Choose a supported, ordered form control.','Elige un control compatible con este formulario ordenado.'],
 limit:['This form exceeds the supported editor size.','Este formulario supera el tamaño admitido por el editor.'],
 type:['Choose a compatible form and server-ui version.','Elige un formulario y una versión de server-ui compatibles.'],
 game:['The selected Minecraft target predates this stable API.','La versión de Minecraft elegida es anterior a esta API estable.'],
 version:['Review the proposed script dependency changes before applying.','Revisa los cambios de dependencias propuestos antes de aplicarlos.'],
 beta:['Beta APIs need matching experiments. Keep this manifest unchanged and review its dependencies.','Las API beta necesitan el experimento adecuado. Conserva el manifiesto y revisa las dependencias.'],
 manifest:['Check the behavior pack manifest, module versions and script entry.','Revisa el manifiesto de comportamiento, las versiones y la entrada del script.'],
 module:['Review the new JavaScript module and entry point.','Revisa el nuevo módulo JavaScript y su entrada.'],
 entry:['The script entry is unavailable. Include its current contents before linking.','Falta el archivo de entrada del script. Incluye su contenido antes de vincularlo.'],
 duplicate:['Another project file uses the same path or identifier.','Otro archivo usa la misma ruta o el mismo identificador.'],
 conflict:['The destination already contains a different script. Import it or choose a new path.','El destino ya contiene otro script. Impórtalo o elige otra ruta.'],
 imported:['Only recognized literal values can be changed visually in this script. Use Code for other changes.','Solo se pueden editar los valores literales reconocidos en este script. Para el resto usa Código.'],
 code:['This script uses a dynamic or unsupported pattern. The original code has been preserved.','Este script usa un patrón dinámico o no compatible. Se ha conservado el código original.'],
 unlinked:['This script will be saved without linking it. Review its code and dependencies before importing it from the pack entry.','Este script se guardará sin vincularlo. Revisa su código y dependencias antes de importarlo desde la entrada del paquete.'],
 parse:['Check JavaScript or TypeScript syntax.','Revisa la sintaxis de JavaScript o TypeScript.'],
 worker:['The offline TypeScript parser was unavailable. Keep this script in Code view.','No se pudo iniciar el analizador de TypeScript. Conserva este script en Código.'],
 ts:['Check that your pack compiles TypeScript to JavaScript before export.','Comprueba que el paquete compile TypeScript a JavaScript antes de exportar.'],
 text:['Add a title or readable caption.','Añade un título o una leyenda legible.'],
 range:['Check slider limits, step and initial value.','Revisa los límites, el paso y el valor inicial del deslizador.'],
 options:['Use a nonempty option list and choose a valid initial index.','Añade opciones y elige un índice inicial válido.'],
 buttons:['Choose a supported number of buttons.','Elige una cantidad de botones compatible.'],
 target:['Select an existing, compatible control.','Selecciona un control existente y compatible.'],
 binding:['Check the observable source, target property and operand types.','Revisa el origen observable, la propiedad y los tipos de datos.'],
 loop:['Remove the circular control update.','Elimina la actualización circular entre controles.'],
 action:['Choose a supported server action and check its values.','Elige una acción del servidor compatible y revisa sus valores.'],
 purchase:['Choose a valid item, positive price, quantity and scoreboard objective.','Elige un objeto válido, precio positivo, cantidad y objetivo del marcador.'],
 trigger:['Use an item identifier or clear the trigger to open by script event only.','Usa un identificador de objeto o borra el activador para abrir solo por evento de script.'],
 texture:['Choose a texture path and the resource pack UUID.','Elige una textura y el UUID del paquete de recursos.'],
 tooltip:['This control needs a newer server-ui version for tooltips or icons.','Este control necesita una versión más reciente de server-ui para mostrar ayuda o iconos.'],
 settings:['These controls are saved for each player. A world backup should precede changes to IDs.','Estos controles se guardan por jugador. Haz una copia del mundo antes de cambiar los identificadores.'],
 objective:['Create this scoreboard objective and assign scores in the world before testing.','Crea este objetivo y asigna puntuaciones en el mundo antes de la prueba.']
};
function issue(code,doc,context,id='',severity='error',detail=''){
 const lang=context?.lang||context?.locale||doc?.locale;
 const message=locale(lang)(...errors[code])+(detail?' · '+detail:'');
 return {id,code:'ui.forms.'+code,severity,message};
}
const goodText=x=>typeof x==='string'&&x.trim().length>0&&x.length<=512;
const safeScript=p=>typeof p==='string'&&/^BP\/scripts\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:js|ts)$/.test(p)
 &&p.length<=220&&(!globalThis.ScriptFiles?.valid||ScriptFiles.valid(p));
const uuidPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const goodTexture=i=>typeof i.texture==='string'&&/^textures\/[A-Za-z0-9_/-]+(?:\.png)?$/.test(i.texture)&&uuidPattern.test(i.pack||'');
const scoreID=s=>validName(s)&&s.length<=16;
const scalar=x=>typeof x==='string'||typeof x==='boolean'||Number.isFinite(x);
function atLeast(v,target){
 const numbers=String(Array.isArray(v)?v.join('.'):v).split('.').map(Number);
 for(const [idx,n] of target.split('.').entries()){
  if(!Number.isInteger(numbers[idx]))return false;
  if(numbers[idx]!==+n)return numbers[idx]>+n;
 }
 return true;
}
function checkDesign(doc,context={}){
 const issues=[];
 const fail=(code,i,severity,detail)=>issues.push(issue(code,doc,context,i?.id,severity,detail));
 if(!doc||!Array.isArray(doc.items)||doc.items.length>1000){fail('limit');return issues}
 if(!safeScript(doc.path))fail('path');
 if(!validName(doc.id)||doc.id!==slug(doc.id))fail('identity');
 if(!goodText(doc.title))fail('text');
 if(doc.trigger&&!itemId(doc.trigger))fail('trigger');
 const name=form(doc),v=minor(doc),custom=name==='CustomForm',allowed=types(doc);
 if(!allowed.length||!['ddui','form'].includes(doc.kind)||forms.indexOf(name)<0||
    (doc.kind==='ddui')!==['CustomForm','MessageBox'].includes(name))fail('type');
 if(context.targetVersion&&v>=0&&!atLeast(context.targetVersion,versions[version(doc)]))
  fail('game',null,'error',versions[version(doc)]);
 const entries=doc.items;
 if(!entries.length||entries.some(i=>!i||typeof i!=='object')){fail('structure');return issues}
 if((name==='MessageBox'&&entries.length!==2&&!(entries.length===3&&v>=4))||
    (name==='MessageFormData'&&entries.length!==2)||
    (name==='ActionFormData'&&!entries.some(i=>i.type==='button'))||
    (doc.players&&(name!=='ActionFormData'||entries.length!==1))||
    entries.filter(i=>i.type==='closeButton').length>1)fail('buttons');
 if(name==='ModalFormData'&&!entries.some(isInput))fail('structure');
 const byId=new Map(),links=new Map(),objectives=new Set();
 for(const i of entries){
  if(!validName(i.id)||byId.has(i.id))fail('identity',i);
  byId.set(i.id,i);
 }
 if(entries.some(i=>i.persist))fail('settings',null,'info');
 const inputType=s=>s==='$score'?'number':({toggle:'boolean',textField:'string',slider:'number',dropdown:'number'})[byId.get(s)?.type];
 function checkAction(i,a){
  if(!a.action)return;
  if(!(a.type==='button'||i.type==='multiButtonRow'||i.type==='image'||isInput(i))||!actions.includes(a.action))return fail('action',i);
  if(a.condition){
   const c=a.condition,type=inputType(c.source);
   if(!type||typeof c.value!==type||!scalar(c.value)||!['eq','ne','lt','lte','gt','gte'].includes(c.op)||
      type!=='number'&&!['eq','ne'].includes(c.op)||c.failure&&!goodText(c.failure)||
      c.source==='$score'&&!scoreID(objective(c)))fail('binding',i);
   else if(c.source==='$score')objectives.add(objective(c));
  }
  const target=byId.get(a.target);
  if(['give','buy','score','function','open'].includes(a.action)&&isInput(i))return fail('action',i);
  if(['buy','score'].includes(a.action)){
   if(!scoreID(objective(a)))fail('purchase',i);
   else objectives.add(objective(a));
  }
  switch(a.action){
   case 'give':case 'buy':
    if(!itemId(a.item)||!Number.isInteger(a.amount??1)||(a.amount??1)<1||(a.amount??1)>64||
       (a.action==='buy'&&(!Number.isSafeInteger(a.price)||a.price<1||a.price>2147483647)))fail('purchase',i);
    else try{globalThis.MobileFlowEngine?.checkFields({type:'give',value:a.item,amount:a.amount??1})}catch{fail('purchase',i)}
    break;
   case 'score':if(!Number.isSafeInteger(a.amount)||Math.abs(a.amount)>1e6)fail('action',i);break;
   case 'function':if(!goodText(a.actionValue)||!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(a.actionValue))fail('action',i);break;
   case 'sound':if(!goodText(a.actionValue)||!/^[a-z0-9_.:-]+$/i.test(a.actionValue))fail('action',i);break;
   case 'message':case 'bar':
    if(!goodText(a.message))fail('action',i);
    else try{globalThis.MobileFlowEngine?.checkFields({type:a.action,message:a.message})}catch{fail('action',i)}
    break;
   case 'open':if(!validName(a.target)||a.target!==slug(a.target)||a.target===doc.id)fail('target',i);break;
   case 'set':case 'show':case 'hide':case 'enable':case 'disable':case 'text':{
    const prop=a.action==='text'?'text':a.action==='set'?'value':['show','hide'].includes(a.action)?'visible':'enabled';
    if(!custom||!target||target.type==='closeButton'||target.bind?.property===prop||
       (prop==='enabled'&&!isInput(target)&&target.type!=='button')||
       (prop==='text'&&(!goodText(a.actionValue)||!['button','header','label'].includes(target.type)))||
       (prop==='value'&&(!isInput(target)||!scalar(a.actionValue)||valueOf(target,a.actionValue)!==a.actionValue)))fail('target',i);
    if(a.action==='set')links.set(i.id,a.target);
   }
  }
 }
 for(const ev of [doc.onOpen,doc.onClose])if(ev){
  if(doc.kind!=='ddui'||ev.condition||!['message','bar','sound'].includes(ev.action))fail('action');
  else checkAction({type:'button'},{...ev,type:'button'});
 }
 for(const i of entries){
  if(!allowed.includes(i.type)||i.parent!=null)fail('structure',i);
  if(i.translate&&(!custom||!['button','label','header'].includes(i.type)||!goodText(i.translate)||!/^[A-Za-z0-9_.:-]+$/.test(i.translate)))fail('text',i);
  if((isInput(i)||['label','header','button'].includes(i.type))&&!i.bind?.property&&!goodText(i.text))fail('text',i);
  if(i.type==='slider'&&(![i.min,i.max,i.step,i.value].every(Number.isFinite)||i.min>=i.max||i.step<=0||
   i.step>i.max-i.min||i.value<i.min||i.value>i.max))fail('range',i);
  if(i.type==='dropdown'&&(!arr(i.options).length||i.options.length>256||!i.options.every(goodText)||
   !Number.isInteger(i.value)||i.value<0||i.value>=i.options.length))fail('options',i);
  if(i.type==='toggle'&&typeof i.value!=='boolean'||i.type==='textField'&&(typeof i.value!=='string'||i.value.length>512))fail('type',i);
  if(i.type==='image'&&!goodTexture(i))fail('texture',i);
  if(i.texture&&i.type==='button'&&(name==='MessageFormData'||name!=='ActionFormData'&&(v<3||!goodTexture(i))))fail('texture',i);
  if(i.tooltip&&!(i.type==='button'&&doc.kind==='ddui'||isInput(i)&&name==='ModalFormData'||
   custom&&(i.type==='image'||v>=3&&(isInput(i)||['label','header'].includes(i.type)))))fail('tooltip',i);
  if(i.enabled===false&&(!custom||!isInput(i)&&i.type!=='button')||i.visible===false&&(!custom||i.type==='closeButton'))fail('type',i);
  if(i.persist&&!isInput(i))fail('type',i);
  if(i.type==='multiButtonRow'){
   if(!arr(i.buttons).length||i.buttons.length>3)fail('buttons',i);
   else for(const a of i.buttons)if(!a||!goodText(a.text))fail('buttons',i);else checkAction(i,a);
  }
  checkAction(i,i);
  if(i.bind){
   const b=i.bind,source=inputType(b.source),op=b.op||'value',other=b.other?inputType(b.other):typeof b.value;
   const binary=!['value','not'].includes(op);
   if(b.source===i.id||b.other===i.id)fail('loop',i);
   if(b.source==='$score'||b.other==='$score'){
    if(scoreID(objective(i)))objectives.add(objective(i));else fail('binding',i);
   }
   const boolean=op==='value'?source==='boolean':['eq','ne','lt','lte','gt','gte','not','and','or'].includes(op);
   if(!custom||i.type==='closeButton'||!operators.includes(op)||!source||!['visible','enabled','text'].includes(b.property)||
      (binary&&!(b.other?other:scalar(b.value)))||(binary&&op!=='concat'&&source!==other)||
      (['not','and','or'].includes(op)&&source!=='boolean')||
      (['gt','lt','gte','lte','add','sub','mul','div'].includes(op)&&source!=='number')||
      b.property!=='text'&&!boolean||b.property==='text'&&!['button','label','header',...controls].includes(i.type)||
      b.property==='enabled'&&i.type!=='button'&&!isInput(i))fail('binding',i);
  }
 }
 for(const start of links.keys()){
  const seen=new Set();
  let id=start;
  while(links.has(id)){
   if(seen.has(id)){fail('loop',byId.get(start));break}
   seen.add(id);id=links.get(id);
  }
 }
 for(const key of objectives)fail('objective',null,'info',key);
 if(doc.path?.endsWith?.('.ts'))fail('ts',null,'warning');
 return issues;
}


// Only runtime parameters enter the behavior pack. Design selection, canvas,
// comments, scene state, backups and imported code stay out of generated data.
function runtime(doc){
 const keys=['id','type','text','translate','value','options','min','max','step','visible','enabled','texture','pack','tooltip','description','persist',
  'action','item','objective','price','amount','message','failure','target','actionValue'];
 function pick(i){
  const result={};
  for(const k of keys)if(own(i,k)&&(scalar(i[k])||k==='options'&&Array.isArray(i.options)))result[k]=i[k];
  if(i.bind)result.bind=Object.fromEntries(['property','source','other','value','op','prefix','suffix'].filter(k=>scalar(i.bind[k])).map(k=>[k,i.bind[k]]));
  if(i.action&&i.condition)result.condition=Object.fromEntries(['source','objective','op','value','failure'].filter(k=>scalar(i.condition[k])).map(k=>[k,i.condition[k]]));
  if(i.type==='multiButtonRow')result.buttons=i.buttons.map(b=>pick({...b,type:'button'}));
  return result;
 }
 const def={id:doc.id,form:form(doc),uiVersion:version(doc),title:doc.title};
 for(const key of ['onOpen','onClose'])if(doc[key])def[key]=pick(doc[key]);
 for(const k of ['body','submit','trigger','locale','players'])if(doc[k])def[k]=doc[k];
 def.items=doc.items.map(pick);
 return def;
}
function build(doc){
 const data=runtime(doc),items=data.items,all=items.flatMap(i=>i.buttons||[i]).concat([data.onOpen,data.onClose].filter(Boolean));
 const ts=doc.path.endsWith('.ts'),T=type=>ts?': '+type:'';
 const custom=data.form==='CustomForm',box=data.form==='MessageBox',modal=data.form==='ModalFormData',menu=data.form==='ActionFormData';
 const dynamic=items.filter(i=>i.bind),inputs=items.filter(isInput),t=locale(doc.locale);
 const gate=all.some(i=>i.condition);
 const score=dynamic.some(i=>[i.bind.source,i.bind.other].includes('$score'));
 const action=x=>all.some(i=>i.action===x);
 const purchase=action('buy'),delivery=purchase||action('give'),server=['Player','world','system'],ui=[data.form];
 const using=(name)=>{if(!ui.includes(name))ui.push(name);return name};
 if(delivery)server.push('ItemStack');
 const out=[],emit=(...lines)=>out.push(...lines);
 const code=i=>quote(i.id);
 const member=(k,i)=>k+'['+code(i)+']';
 const property=(i,field)=>i[field]!==undefined?quote(i[field]):'undefined';
 const options=obj=>'{ '+Object.entries(obj).filter(([,v])=>v!==undefined).map(([k,v])=>k+': '+v).join(', ')+' }';
 const dynamicField=(i,prop)=>i.bind?.property===prop||all.some(a=>a.target===i.id&&(
  prop==='enabled'&&['enable','disable'].includes(a.action)||prop==='visible'&&['show','hide'].includes(a.action)||prop==='text'&&a.action==='text'));
 const prop=(i,k,def)=>dynamicField(i,k)?member(k,i):i[k]!==undefined?quote(k==='enabled'?!i.enabled:i[k]):def;
 const localized=items.filter(i=>i.translate);
 const label=i=>i.translate?member('translated',i):prop(i,'text',quote(''));
 const translation=(i,value)=>'{ translate: '+quote(i.translate)+', with: ['+value+'] }';
 function opts(i){
  const obj={visible:prop(i,'visible')};
  if(i.type==='button'||isInput(i))obj.disabled=prop(i,'enabled');
  if(i.tooltip)obj.tooltip=quote(i.tooltip);
  if(i.description&&isInput(i))obj.description=quote(i.description);
  if(i.type==='slider')obj.step=String(i.step);
  if(i.type==='button'&&i.texture)obj.imageDetails=options({imagePackId:quote(i.pack),imageSrc:quote(i.texture)});
  return options(obj);
 }
 emit('// Open as a player with /scriptevent sb:'+doc.id+' open',
      'const layout'+T('any')+' = '+JSON.stringify(data,null,2).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+';',
      'const active = new Set'+(ts?'<string>':'')+'();','');
 if(dynamic.length||gate){
  let fn=evaluate.toString();
  if(ts)fn=fn.replace('(op,a,b)','(op: string, a: any, b: any)');
  emit(fn,'');
 }
 if(inputs.length){
  let fn=valueOf.toString().replace('function valueOf(', 'function inputValue(');
  if(ts)fn=fn.replace('(i,v)','(i: any, v: any)');
  emit(fn,'');
 }
 emit('export async function open(player'+T('Player')+') {',
  '  const playerId = player.id;','  if (active.has(playerId)) return;','  active.add(playerId);',
  '  const cleanup'+T('Array<() => void>')+' = [];','  let live = true;','  try {',
  '    const items = layout.items;',
  '    const form = new '+data.form+'('+(custom||box?'player, layout.title':'')+');');
 if(!custom&&!box)emit('    form.title(layout.title);');
 if(data.body&&!custom&&!modal)emit('    form.body(layout.body);');
 if(data.players)emit('    const players = world.getAllPlayers().map(p => p.name);');
 if(localized.length){
  const type=using('ObservableUIRawMessage');
  emit('    const translated'+T('Record<string, '+type+'>')+' = Object.create(null);');
  for(const i of localized)emit('    '+member('translated',i)+' = new '+type+'('+translation(i,quote(i.text||''))+');');
 }
 const fields=['text','enabled','visible'].filter(k=>items.some(i=>dynamicField(i,k)));
 for(const key of fields){
  const type=using(key==='text'?'ObservableString':'ObservableBoolean');
  emit('    const '+key+T('Record<string, '+type+'>')+' = Object.create(null);');
  for(const i of items.filter(i=>dynamicField(i,key)&&!(key==='text'&&i.translate))){
   const initial=key==='text'?i.text||'':key==='enabled'?i.enabled===false:i.visible!==false;
   emit('    '+member(key,i)+' = new '+type+'('+quote(initial)+');');
  }
 }
 if(inputs.length)emit('    const values'+T('Record<string, any>')+' = Object.create(null);');
 const fieldType=i=>i.type==='textField'?'ObservableString':i.type==='toggle'?'ObservableBoolean':'ObservableNumber';
 const storage=i=>quote('sb:'+doc.id+'.'+i.id);
 for(const i of inputs){
  const base=i.persist?'inputValue(items['+items.indexOf(i)+'], player.getDynamicProperty('+storage(i)+'))':quote(i.value);
  const val=custom?'new '+using(fieldType(i))+'('+base+', { clientWritable: true })':base;
  emit('    '+member('values',i)+' = '+val+';');
 }
 if(score)emit('    const score = (name'+T('string')+') => world.scoreboard.getObjective(name)?.getScore(player) ?? 0;');
 if(dynamic.length){
  emit('    function refresh() {','      if (!live) return;');
  for(const i of dynamic){
   const b=i.bind;
   const get=k=>k==='$score'?'score('+quote(objective(i))+')':'values['+quote(k)+'].getData()';
   const value='evaluate('+quote(b.op||'value')+', '+get(b.source)+', '+(b.other?get(b.other):property(b,'value'))+')';
   const raw=b.property==='text'?quote(b.prefix||'')+' + String('+value+') + '+quote(b.suffix||''):
    (b.property==='enabled'?'!':'')+'Boolean('+value+')';
   if(i.translate&&b.property==='text')emit('      '+member('translated',i)+'.setData('+translation(i,raw)+');');
   else emit('      '+member(b.property,i)+'.setData('+raw+');');
  }
  emit('    }','    refresh();');
  if(score)emit('    const interval = system.runInterval(() => {',
   '      try { refresh(); } catch { system.clearRun(interval); }','    }, 20);','    cleanup.push(() => system.clearRun(interval));');
 }
 if(delivery){
  emit('    let lastDelivery = -100;',
       '    function deliver(node'+T('any')+') {',
       '      if (system.currentTick - lastDelivery < 6) return;',
       '      lastDelivery = system.currentTick;',
       '      const bag = player.getComponent("minecraft:inventory")?.container;',
       '      if (!bag) return;',
       '      const stack = new ItemStack(node.item, 1);',
       '      const count = node.amount ?? 1;',
       '      if (count < 1 || count > stack.maxAmount || !Number.isInteger(count)) return;',
       '      stack.amount = count;',
       '      let slot = 0;',
       '      while (slot < bag.size && bag.getItem(slot) !== undefined) slot++;',
       '      if (slot >= bag.size) { player.sendMessage('+quote(t('Free an inventory slot first.','Libera un espacio en el inventario.'))+'); return; }');
  if(purchase)emit(
       '      if (node.action === "buy") {',
       '        const board = world.scoreboard.getObjective(node.objective || "coins");',
       '        const balance = board?.getScore(player) ?? 0;',
       '        if (!board || !Number.isInteger(node.price) || node.price <= 0 || balance < node.price) {',
       '          player.sendMessage(node.failure || '+quote(t('Not enough coins','No tienes suficientes monedas'))+');',
       '          return;',
       '        }',
       '        // Synchronous checkout. An inventory failure refunds only an unchanged debit and empty slot.',
       '        board.setScore(player, balance - node.price);',
       '        try { bag.setItem(slot, stack); }',
       '        catch (error) {',
       '          if (bag.getItem(slot) === undefined && board.getScore(player) === balance - node.price) board.setScore(player, balance);',
       '          throw error;',
       '        }',
       '        player.sendMessage(node.message || '+quote(t('Purchased','Compra realizada'))+');',
       '        return;',
       '      }');
  emit('      bag.setItem(slot, stack);','    }');
 }
 emit('    function act(node'+T('any')+', selected = "") {','      if (!live || !node) return;','      try {');
 if(gate)emit(
  '        const gate = node.condition;',
  '        if (gate) {',
  '          const actual = gate.source === "$score" ? world.scoreboard.getObjective(gate.objective || "coins")?.getScore(player) : '+
   (inputs.length?'values[gate.source]'+(custom?'.getData()':''):'undefined')+';',
  '          if (actual === undefined || !evaluate(gate.op, actual, gate.value)) {',
  '            if (gate.failure) player.sendMessage(gate.failure);',
  '            return;',
  '          }',
  '        }');
 emit('        switch (node.action) {');
 if(action('message'))emit('          case "message": player.sendMessage(node.message.replace("{player}", selected)); break;');
 if(action('bar'))emit('          case "bar": player.onScreenDisplay.setActionBar(node.message); break;');
 if(action('function'))emit('          case "function": player.runCommand("function " + node.actionValue); break;');
 if(action('sound'))emit('          case "sound": player.playSound(node.actionValue); break;');
 if(action('score'))emit('          case "score": world.scoreboard.getObjective(node.objective || "coins")?.addScore(player, node.amount); break;');
 if(delivery)emit('          case "buy": case "give": deliver(node); break;');
 if(action('open')){
  emit('          case "open":');
  if(custom)emit('            if (form.isShowing()) form.close();');
  emit('            system.run(() => { try { player.runCommand("scriptevent sb:" + node.target + " open"); } catch (error) { console.warn("[UI] " + String(error)); } });','            break;');
 }
 if(custom){
  if(action('close'))emit('          case "close": if (form.isShowing()) form.close(); break;');
  if(action('show')||action('hide'))emit('          case "show": case "hide": visible[node.target].setData(node.action === "show"); break;');
  if(action('enable')||action('disable'))emit('          case "enable": case "disable": enabled[node.target].setData(node.action === "disable"); break;');
  if(action('set'))emit('          case "set": values[node.target].setData(node.actionValue); break;');
  if(action('text')){
   emit('          case "text":');
   for(const i of localized)emit('            if (node.target === '+code(i)+') { '+member('translated',i)+'.setData('+translation(i,'node.actionValue')+'); break; }');
   emit('            text[node.target].setData(node.actionValue); break;');
  }
 }
 emit('        }');
 if(dynamic.length)emit('        refresh();');
 emit('      } catch (error) { console.warn("[UI] " + String(error)); }','    }');
 const save=(i,j)=>'player.setDynamicProperty('+storage(i)+', inputValue(items['+j+'], '+member('values',i)+(custom?'.getData()':'')+'));';
 if(custom){
  for(const [j,i] of items.entries()){
   const ref='items['+j+']',a=member('values',i),o=opts(i);
   const parameters=[];
   if(isInput(i)&&(i.persist||i.action||dynamic.length)){
    emit('    const onChange'+j+' = '+a+'.subscribe(() => {','      if (!live) return;');
    if(i.persist)emit('      '+save(i,j));
    if(i.action)emit('      act('+ref+');');else if(dynamic.length)emit('      refresh();');
    emit('    });','    cleanup.push(() => { '+a+'.unsubscribe(onChange'+j+'); });');
   }
   switch(i.type){
    case 'button':parameters.push(label(i),'() => act('+ref+')',o);break;
    case 'label':case 'header':parameters.push(label(i),o);break;
    case 'divider':case 'spacer':parameters.push(o);break;
    case 'image':parameters.push(quote(i.texture),quote(i.pack),i.action?'{ ...'+o+', onClick: () => act('+ref+') }':o);break;
    case 'multiButtonRow':parameters.push('['+i.buttons.map((b,k)=>'{ label: '+quote(b.text)+', onClick: () => act('+ref+'.buttons?.['+k+']), options: '+opts({...b,type:'button'})+' }').join(', ')+']',o);break;
    case 'toggle':case 'textField':parameters.push(label(i),a,o);break;
    case 'dropdown':parameters.push(label(i),a,quote(i.options.map((label,value)=>({label,value}))),o);break;
    case 'slider':parameters.push(label(i),a,String(i.min),String(i.max),o);break;
   }
   emit('    form.'+i.type+'('+parameters.join(', ')+');');
  }
  if(data.onOpen||data.onClose){
   emit('    const closing = form.show();');
   if(data.onOpen)emit('    if (form.isShowing()) act(layout.onOpen);');
   emit('    const reason = await closing;');
   if(data.onClose)emit('    if (reason !== '+using('DataDrivenScreenClosedReason')+'.UserBusy) act(layout.onClose);');
  }else emit('    await form.show();');
 }else if(modal){
  for(const [j,i] of items.entries()){
   const args=i.type==='divider'?[]:['items['+j+'].text'];
   if(i.type==='dropdown')args.push(quote(i.options));
   if(i.type==='textField')args.push(quote(i.description||''));
   if(i.type==='slider')args.push(String(i.min),String(i.max));
   if(isInput(i))args.push(options({[i.type==='dropdown'?'defaultValueIndex':'defaultValue']:member('values',i),
    tooltip:i.tooltip?quote(i.tooltip):undefined,valueStep:i.type==='slider'?String(i.step):undefined}));
   emit('    form.'+i.type+'('+args.join(', ')+');');
  }
  if(data.submit)emit('    form.submitButton(layout.submit);');
  emit('    const response = await form.show(player);','    if (!response.canceled && response.formValues) {');
  for(const [j,i] of items.entries())if(isInput(i)){
   emit('      '+member('values',i)+' = inputValue(items['+j+'], response.formValues['+j+']);');
   if(i.persist)emit('      '+save(i,j));
  }
  for(const [j,i] of items.entries())if(isInput(i)&&i.action)emit('      act(items['+j+']);');
  emit('    }');
 }else if(menu){
  if(data.players)emit('    for (const name of players) form.button(items[0].text.replace("{player}", name));');
  else for(const [j,i] of items.entries())emit('    form.'+i.type+'('+(i.type==='divider'?'':'items['+j+'].text'+(i.type==='button'&&i.texture?', '+quote(i.texture):''))+');');
  emit('    const response = await form.show(player);','    if (!response.canceled && response.selection !== undefined) {');
  if(data.players)emit('      const name = players[response.selection];','      if (name !== undefined) act(items[0], name);');
  else emit('      act(items.filter((item'+T('any')+') => item.type === "button")[response.selection]);');
  emit('    }');
 }else{
  for(const [j,i] of items.entries()){
   const rich=box&&(j===2||i.texture);
   const extra=rich?', '+options({tooltip:i.tooltip?quote(i.tooltip):undefined,
    imageDetails:i.texture?options({imagePackId:quote(i.pack),imageSrc:quote(i.texture)}):undefined}):box&&i.tooltip?', '+quote(i.tooltip):'';
   emit('    form.button'+(j+1)+(rich?'WithOptions':'')+'(items['+j+'].text'+extra+');');
  }
  if(box&&(data.onOpen||data.onClose)){
   emit('    const closing = form.show();');
   if(data.onOpen)emit('    if (form.isShowing()) act(layout.onOpen);');
   emit('    const result = await closing;');
   if(data.onClose)emit('    if (result.closeReason !== '+using('DataDrivenScreenClosedReason')+'.UserBusy) act(layout.onClose);');
  }else emit('    const result = await form.show('+(box?'':'player')+');');
  emit('    if (result.selection !== undefined) act(items[result.selection]);');
 }
 emit('  } finally {','    live = false;','    active.delete(playerId);',
  '    for (const dispose of cleanup) { try { dispose(); } catch (error) { console.warn(String(error)); } }',
  '  }','}','',
  'function launch(player'+T('Player')+') {',
  '  system.run(() => open(player).catch(error => console.warn("[UI] " + String(error))));',
  '}',
  'system.afterEvents.scriptEventReceive.subscribe(event => {',
  '  if (event.id === "sb:" + layout.id && event.sourceEntity instanceof Player) launch(event.sourceEntity);',
  '});');
 if(data.trigger)emit('world.afterEvents.itemUse.subscribe(event => {',
  '  if (event.itemStack.typeId === layout.trigger) launch(event.source);','});');
 return ['import { '+server.join(', ')+' } from "@minecraft/server";',
  'import { '+ui.join(', ')+' } from "@minecraft/server-ui";','',...out,''].join('\n');
}


// Plan edits against the snapshot used for review. Never activate an experiment,
// change a format version or replace existing non-designer script contents.
const proposedIds=new WeakMap();
function manifestPlan(doc,context,files,issues){
 const raw=context.files?.['BP/manifest.json'];
 const add=(code,severity='error',detail='')=>issues.push(issue(code,doc,context,'',severity,detail));
 if(raw===undefined&&!context.files)return;
 if(typeof raw!=='string'){add('manifest');return}
 const bom=raw.startsWith('\ufeff')?'\ufeff':'',eol=raw.includes('\r\n')?'\r\n':'\n';
 let bp;
 try{
  bp=(globalThis.PackSettings?.parse||JSON.parse)(raw.slice(bom.length));
  if(![2,3].includes(bp.format_version)||!Array.isArray(bp.modules)||bp.modules.some(m=>!m?.type)||
   !bp.header?.uuid||bp.dependencies!==undefined&&(!Array.isArray(bp.dependencies)||bp.dependencies.some(d=>!d||typeof d!=='object')))throw Error();
 }catch{add('manifest');return}
 const modules=bp.modules.filter(m=>m.type==='script');
 if(modules.length>1||modules.some(m=>m.language&&m.language!=='javascript')){add('manifest');return}
 let changed=false;
 const entry='BP/'+(modules[0]?.entry||'scripts/main.js');
 if(!safeScript(entry)||!entry.endsWith('.js')||!/^scripts\//.test(modules[0]?.entry||'scripts/main.js')){
  add('entry');return;
 }
 const clean=p=>p.replace(/\.[jt]s$/i,'').toLowerCase();
 const matches=Object.keys(context.files).filter(p=>clean(p)===clean(entry));
 if(!modules.length){
  if(!bp.modules.some(m=>m.type==='data')||matches.length){add('entry');return}
  if(!proposedIds.has(context)){
   if(!globalThis.crypto?.randomUUID){add('manifest');return}
   proposedIds.set(context,globalThis.crypto.randomUUID());
  }
  bp.modules.push({type:'script',language:'javascript',uuid:proposedIds.get(context),
   entry:'scripts/main.js',version:bp.format_version===3?'1.0.0':[1,0,0]});
  changed=true;
  add('module','warning');
 }
 const tsEntry=entry.slice(0,-2)+'ts';
 const dest=own(context.files,tsEntry)&&!own(context.files,entry)?tsEntry:entry;
 const existing=context.files[dest];
 if(modules.length&&(typeof existing!=='string'||matches.length!==1)){add('entry');return}
 if(clean(dest)===clean(doc.path)){add('conflict');return}
 bp.dependencies??=[];
 for(const [name,legacy,required] of [
  ['@minecraft/server','b26a4d4c-afdf-4690-88f8-931846312678',context.targetVersion&&atLeast(context.targetVersion,'1.26.70')?'2.12.0':'2.0.0'],
  ['@minecraft/server-ui','2bd50a27-ab5f-4f40-a596-3641627c635e',version(doc)]
 ]){
  const found=bp.dependencies.filter(d=>d.module_name===name||d.uuid===legacy);
  if(found.length>1||found.some(d=>d.uuid||typeof d.version!=='string')){add('manifest');return}
  const selected=found[0]?.version;
  if(selected&&/(?:beta|preview|rc)/i.test(selected)){add('beta','error',name+' '+selected);return}
  if(selected&&!/^2\.\d+\.\d+$/.test(selected)){add('manifest','error',name+' '+selected);return}
  if(name.endsWith('-ui')&&selected&&own(versions,selected)&&context.targetVersion&&!atLeast(context.targetVersion,versions[selected])){
   add('game','error',versions[selected]);return;
  }
  if(!selected||name.endsWith('-ui')&&!atLeast(selected,required)){
   if(!selected)bp.dependencies.push({module_name:name,version:required});
   else found[0].version=required;
   changed=true;
   add('version','warning',name+' '+(selected?selected+' → ':'')+required);
  }
 }
 if(changed){
  const indent=raw.match(/\n([ \t]+)"/)?.[1]||'  ';
  files['BP/manifest.json']=bom+JSON.stringify(bp,null,indent).replace(/\n/g,eol)+(raw.endsWith('\n')?eol:'');
 }
 const source=existing||'',from=dest.split('/').slice(0,-1),to=doc.path.replace(/\.ts$/,'.js').split('/');
 while(from.length&&from[0]===to[0]){from.shift();to.shift()}
 const spec=(from.length?'../'.repeat(from.length):'./')+to.join('/');
 const imp='import '+quote(spec)+';';
 const newline=source.includes('\r\n')?'\r\n':'\n';
 if(!source.split(/\r?\n/).some(s=>{
  const match=s.trim().match(/^import\s+["']([^"']+)["'];?$/);
  return match&&match[1].replace(/\.js$/,'')===spec.replace(/\.js$/,'');
 }))files[dest]=source+(source&&!source.endsWith('\n')?newline:'')+imp+newline;
}
function propose(doc,context={},sourceNeeded=true){
 const files={};
 if(doc?._import)return patchImported(doc,context);
 let issues;
 try{issues=checkDesign(doc,context)}catch{issues=[issue('structure',doc,context)]}
 let source=typeof doc?.source==='string'?doc.source:'';
 if(!issues.some(i=>i.severity==='error')){
  const before=context.files?.[doc.path];
  const paths=Object.keys(context.files||{});
  if(paths.some(p=>p!==doc.path&&p.toLowerCase().replace(/\.[jt]s$/,'.js')===doc.path.toLowerCase().replace(/\.[jt]s$/,'.js'))||
     context.library?.some?.(e=>e.doc?.id===doc.id&&e.doc.path!==doc.path))
   issues.push(issue('duplicate',doc,context));
  const linked=context.library?.some?.(entry=>entry.doc?.path===doc.path&&entry.doc?.id===doc.id);
  if(sourceNeeded||before!==undefined)source=build(doc);
  if(doc.source&&source.replace(/\r\n/g,'\n')===doc.source.replace(/\r\n/g,'\n').replace(/^\ufeff/,''))source=doc.source;
  if(before!==undefined&&before!==source&&before!==doc.source&&!linked)issues.push(issue('conflict',doc,context));
  if(typeof before==='string'&&before===source&&doc.source===source)return {source,files,issues};
  manifestPlan(doc,context,files,issues);
  if(sourceNeeded)files[doc.path]=source;
 }
 return {source,files:issues.some(i=>i.severity==='error')?{}:files,issues};
}
const generate=(doc,context={})=>propose(doc,context,true);
const validate=(doc,context={})=>propose(doc,context,false).issues;


function signature(doc){
 const result={form:form(doc),title:doc.title,body:doc.body,submit:doc.submit,trigger:doc.trigger,items:doc.items.map(i=>{
  const item={...i};
  for(const k of ['hidden','locked','collapsed','name'])delete item[k];
  return item;
 })};
 return result;
}
// Only opt a new, editor-authored module into the normal dependency review.
// Read the layout from the compiler AST, then compare every executable line
// against a fresh build. Split all four JS terminators before accepting //
// comments. Inline edits, extra statements and untrusted imports stay detached.
function executableLines(text){
 return text.split(/\r\n|[\r\n\u2028\u2029]/).map(s=>s.trim())
  .filter(s=>s&&!s.startsWith('//')).join('\n');
}
function manualPlan(doc,ctx,source,issues,files){
 if(own(ctx.files,doc.path))return;
 const def=doc._import.generated;
 if(ctx.linkGenerated===doc.path&&doc.manual===true&&def?.id===doc.id){
  const generated={...def,path:doc.path,kind:doc.kind};
  const checks=checkDesign(generated,ctx);
  if(!checks.some(i=>i.severity==='error')&&executableLines(build(generated))===executableLines(source)){
   const key=p=>p.toLowerCase().replace(/\.[jt]s$/,'.js');
   if(Object.keys(ctx.files||{}).some(p=>key(p)===key(doc.path))||
      ctx.library?.some?.(entry=>entry.doc?.id===doc.id&&entry.doc.path!==doc.path)){
    issues.push(issue('duplicate',doc,ctx));return;
   }
   issues.push(...checks);
   manifestPlan(generated,ctx,files,issues);
   return;
  }
 }
 if(ctx.files)issues.push(issue('unlinked',doc,ctx,'','warning'));
}
function patchImported(doc,ctx){
 const src=doc.source,meta=doc._import;
 const fail=code=>({source:typeof src==='string'?src:'',issues:[issue(code,doc,ctx)],files:{}});
 if(typeof src!=='string'||!safeScript(doc.path)||doc.path!==meta.path)return fail('path');
 if(own(ctx.files,doc.path)&&ctx.files[doc.path]!==src&&ctx.files[doc.path]!==meta.before&&!ctx.library?.some?.(x=>x.doc?.id===doc.id&&x.doc?.path===doc.path))
  return fail('conflict');
 const sig=signature(doc),original=copy(meta.baseline);
 const patches=[];
 for(const f of meta.fields){
  const target=f.id?sig.items.find(i=>i.id===f.id):sig;
  const before=f.id?original.items.find(i=>i.id===f.id):original;
  if(!target||!before||!own(target,f.key)||!own(before,f.key))return fail('imported');
  const next=target[f.key];
  if(next===before[f.key])continue;
  if(!scalar(next)||typeof next!==typeof f.value||f.value!==before[f.key]||
     !Number.isInteger(f.start)||!Number.isInteger(f.end)||f.start<0||f.end<=f.start||f.end>src.length||
     meta.fields.some(g=>g!==f&&g.start===f.start))return fail('imported');
  patches.push({...f,text:quote(next)});
  before[f.key]=next;
 }
 if(JSON.stringify(sig)!==JSON.stringify(original))return fail('imported');
 let source=src,limit=source.length;
 for(const f of patches.sort((a,b)=>b.start-a.start)){
  if(f.end>limit)return fail('imported');
  source=source.slice(0,f.start)+f.text+source.slice(f.end);
  limit=f.start;
 }
 const issues=[issue(meta.worker?'worker':meta.partial?'code':'imported',doc,ctx,'','warning')];
 for(const i of doc.items){
  if(!patches.some(p=>p.id===i.id))continue;
  if(i.type==='slider'&&(!(i.min<i.max)||!(i.step>0)||i.value<i.min||i.value>i.max))issues.push(issue('range',doc,ctx,i.id));
  if(i.type==='dropdown'&&(!Number.isInteger(i.value)||i.value<0||i.value>=i.options.length))issues.push(issue('options',doc,ctx,i.id));
 }
 const files={[doc.path]:source};
 if(!issues.some(i=>i.severity==='error'))manualPlan(doc,ctx,source,issues,files);
 return {source,files:issues.some(i=>i.severity==='error')?{}:files,issues};
}
function readSource(source,path,context){
 if(typeof context.inspectSource==='function')return context.inspectSource(source,path);
 return new Promise(resolve=>{
  let w,timer;
  const done=r=>{clearTimeout(timer);w?.terminate();resolve(r)};
  try{
   w=new Worker('/ui-forms-worker.js',{type:'module',name:'Superior Bridge · UI Designer'});
   timer=setTimeout(()=>done({error:'worker'}),30000);
   w.onmessage=e=>done(e.data);
   w.onerror=e=>{e.preventDefault();done({error:'worker'})};
   w.postMessage({source,path});
  }catch{done({error:'worker'})}
 });
}
async function parse(source,path,context={}){
 if(typeof source!=='string'||source.length>2*1024*1024||!safeScript(path))throw Error(issue('path',null,context).message);
 const ast=await readSource(source,path,context);
 if(ast.error==='parse')throw Object.assign(Error(issue('parse',null,context,'','error',ast.detail).message),{offset:ast.offset});
 const basename=path.split('/').pop().replace(/\.[jt]s$/,'');
 const rawId=slug(basename).replace(/-/g,'_').slice(0,50);
 const id=/^[a-z]/.test(rawId)&&validName(rawId)?rawId:'ui_'+rawId;
 const kind=['CustomForm','MessageBox'].includes(ast.form)?'ddui':'form';
 let uiVersion=kind==='form'?'2.0.0':'2.1.0';
 try{
  const manifest=JSON.parse(context.files?.['BP/manifest.json']);
  const dep=manifest.dependencies?.find(d=>d.module_name==='@minecraft/server-ui');
  if(dep?.version)uiVersion=dep.version;
 }catch{/* An external script may have no parent pack. */}
 const doc={version:1,kind,id,name:ast.title||basename,title:ast.title||basename,path,form:ast.form||(kind==='form'?'ActionFormData':'CustomForm'),
  uiVersion,width:320,height:360,items:ast.items||[],source};
 if(ast.body!==undefined)doc.body=ast.body;
 if(ast.submit!==undefined)doc.submit=ast.submit;
 let candidate;
 if(ast.definition){
  const generated={...doc,...ast.definition,name:ast.definition.title,source,path,kind};
  try{
   if(!checkDesign(generated).some(x=>x.severity==='error')){
    const expected=build(generated);
    if(expected===source.replace(/\r\n/g,'\n').replace(/^\ufeff/,''))return generated;
    if(context.linkGenerated===path&&!own(context.files,path)&&executableLines(expected)===executableLines(source))
     candidate=runtime(generated);
   }
  }catch{/* Unrecognized output is always preserved as hand-written source. */}
 }
 const fields=ast.fields||[];
 doc.readOnly=!fields.length;
 doc._import={path,fields,partial:!!(ast.partial||ast.error),worker:ast.error==='worker',baseline:signature(doc)};
 if(candidate)doc._import.generated=candidate;
 if(own(context.files,path)&&source!==context.files[path])doc._import.before=context.files[path];
 return doc;
}
globalThis.SBForms=Object.freeze({form,types,control,template,flow,simulate,preview,parse,generate,validate,versions,actions,operators});
})();
