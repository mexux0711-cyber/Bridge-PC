// Superior Bridge • IMe and Hirxs • GPL-3.0
// Use the active workshop locale. Keep rendering and project reads lazy.
(()=>{
'use strict'
const langs='en es pt fr de ru zh zh-TW ja ko nl'.split(' ')
const labels=new Map()
for(const row of `
reference|Unverified reference|Referencia sin verificar|Referência não verificada|Référence à vérifier|Ungeprüfter Verweis|Непроверенная ссылка|未验证的引用|未驗證的參照|未確認の参照|미확인 참조|Ongeverifieerde verwijzing
buffer|Apply to editor and undo there|Aplicar al editor y deshacer allí|Aplicar no editor e desfazer lá|Appliquer et annuler dans l’éditeur|Im Editor anwenden und rückgängig machen|Применить и отменять в редакторе|在编辑器中应用和撤销|在編輯器中套用和復原|エディターで適用と取り消し|편집기에서 적용 및 실행 취소|Toepassen en ongedaan maken in de editor
review|Check blocks|Revisar bloques|Revisar blocos|Vérifier les blocs|Blöcke prüfen|Проверить блоки|检查方块|檢查方塊|ブロックを確認|블록 검사|Blokken controleren
run|Review issues|Revisar problemas|Revisar problemas|Examiner les problèmes|Probleme prüfen|Проверить проблемы|查看问题|檢視問題|問題を確認|문제 검토|Problemen bekijken
files|Files|Archivos|Arquivos|Fichiers|Dateien|Файлы|文件|檔案|ファイル|파일|Bestanden
errors|Errors|Errores|Erros|Erreurs|Fehler|Ошибки|错误|錯誤|エラー|오류|Fouten
warnings|Notices|Avisos|Avisos|Remarques|Hinweise|Примечания|提示|提示|注意|알림|Meldingen
fixes|Fixes available|Correcciones disponibles|Correções disponíveis|Corrections possibles|Mögliche Korrekturen|Доступные исправления|可修复|可修正|修正可能|수정 가능|Beschikbare oplossingen
skip|Export anyway|Exportar de todos modos|Exportar mesmo assim|Exporter quand même|Trotzdem exportieren|Всё равно экспортировать|仍然导出|仍要匯出|そのまま出力|그래도 내보내기|Toch exporteren
continue|Continue|Continuar|Continuar|Continuer|Weiter|Продолжить|继续|繼續|続ける|계속|Doorgaan
risk|Minecraft may skip broken blocks. Check the files first.|Minecraft puede omitir los bloques dañados. Revisa los archivos antes de continuar.|O Minecraft pode ignorar blocos com erros. Confira os arquivos.|Minecraft peut ignorer des blocs incorrects. Vérifiez les fichiers.|Minecraft kann fehlerhafte Blöcke überspringen. Prüfe die Dateien.|Minecraft может пропустить блоки с ошибками. Проверьте файлы.|Minecraft 可能跳过有错误的方块。请先检查文件。|Minecraft 可能略過有錯誤的方塊。請先檢查檔案。|問題のあるブロックは無視される場合があります。ファイルを確認してください。|오류가 있는 블록은 무시될 수 있습니다. 파일을 확인하세요.|Minecraft kan ongeldige blokken overslaan. Controleer de bestanden.
compiled|Compiled output|Resultado compilado|Saída compilada|Sortie compilée|Kompilierte Ausgabe|Результат сборки|编译结果|編譯結果|ビルド結果|빌드 결과|Gecompileerde uitvoer
identifier|Missing or renamed block|Bloque ausente o renombrado|Bloco ausente ou renomeado|Bloc absent ou renommé|Block fehlt oder umbenannt|Блок отсутствует или переименован|方块缺失或重命名|方塊遺失或重新命名|ブロックがないか名前が変更されています|블록 누락 또는 이름 변경|Blok ontbreekt of is hernoemd
component|Missing component|Falta un componente|Componente ausente|Composant manquant|Komponente fehlt|Нет компонента|缺少组件|缺少元件|コンポーネントなし|구성 요소 누락|Onderdeel ontbreekt
image|Texture file missing|Falta el archivo de textura|Falta a textura|Texture absente|Textur fehlt|Нет файла текстуры|缺少纹理|缺少材質|テクスチャなし|텍스처 누락|Textuur ontbreekt
alias|Missing texture registration|Falta registrar la textura|Textura não registrada|Texture non enregistrée|Textur nicht registriert|Текстура не зарегистрирована|纹理未注册|材質未註冊|未登録のテクスチャ|미등록 텍스처|Textuur niet geregistreerd
pack|Pack missing|Falta el paquete|Pacote ausente|Pack absent|Paket fehlt|Пакет отсутствует|缺少包|缺少套件|パックなし|팩 누락|Pakket ontbreekt
uuid|Pack UUID changed|Cambió el UUID del paquete|UUID do pacote alterado|UUID du pack modifié|Paket-UUID geändert|UUID пакета изменён|包 UUID 已更改|套件 UUID 已變更|パック UUID 変更|팩 UUID 변경|UUID van pakket gewijzigd
dependency|Dependency missing|Falta una dependencia|Dependência ausente|Dépendance absente|Abhängigkeit fehlt|Нет зависимости|缺少依赖|缺少相依項|依存関係なし|종속성 누락|Afhankelijkheid ontbreekt
partial|File too large to check|Archivo demasiado grande para analizar|Arquivo grande demais|Fichier trop volumineux|Datei zu groß|Слишком большой файл|文件过大|檔案過大|大きすぎるファイル|파일이 너무 큼|Bestand te groot
encoding|Invalid UTF-8|UTF-8 no válido|UTF-8 inválido|UTF-8 invalide|Ungültiges UTF-8|Ошибка UTF-8|无效 UTF-8|無效 UTF-8|無効な UTF-8|잘못된 UTF-8|Ongeldige UTF-8
redo|Redo last repair|Rehacer la última corrección|Refazer a última correção|Rétablir la correction|Korrektur wiederholen|Повторить исправление|重做上次修复|重做上次修正|修正をやり直す|수정 다시 실행|Herstel opnieuw toepassen
adapt|Adapt a copy|Adaptar una copia|Adaptar uma cópia|Adapter une copie|Kopie anpassen|Адаптировать копию|调整副本|調整副本|コピーを調整|복사본 조정|Kopie aanpassen
choose|Choose texture|Elegir textura|Escolher textura|Choisir la texture|Textur wählen|Выбрать текстуру|选择纹理|選擇材質|テクスチャを選択|텍스처 선택|Textuur kiezen
register|Register texture|Registrar textura|Registrar textura|Enregistrer la texture|Textur registrieren|Зарегистрировать текстуру|注册纹理|註冊材質|テクスチャ登録|텍스처 등록|Textuur registreren
manual|Review manually|Revisar manualmente|Revisar manualmente|Vérifier manuellement|Manuell prüfen|Проверить вручную|手动检查|手動檢查|手動で確認|수동 검사|Handmatig controleren
pair|Geometry and materials belong together from 1.21.80.|Desde 1.21.80, la geometría y los materiales deben ir juntos.|Geometria e materiais devem estar juntos desde 1.21.80.|Dès 1.21.80, associez géométrie et matériaux.|Ab 1.21.80 Geometrie und Materialien gemeinsam angeben.|С 1.21.80 геометрия и материалы нужны вместе.|自 1.21.80 起几何与材质须配对。|從 1.21.80 起幾何與材質須配對。|1.21.80 以降はジオメトリとマテリアルが対で必要です。|1.21.80부터 지오메트리와 재질이 함께 필요합니다.|Gebruik vanaf 1.21.80 geometrie en materialen samen.
ao|Shadow intensity from 1.26.20|Intensidad de las sombras desde 1.26.20|Intensidade das sombras desde 1.26.20|Intensité des ombres dès 1.26.20|Schattenstärke ab 1.26.20|Интенсивность теней с 1.26.20|阴影强度自 1.26.20|陰影強度自 1.26.20|影の強さ 1.26.20 以降|그림자 강도 1.26.20 이후|Schaduwsterkte vanaf 1.26.20
cancel|Cancel|Cancelar|Cancelar|Annuler|Abbrechen|Отмена|取消|取消|キャンセル|취소|Annuleren
`.trim().split('\n')){
 const [key,...cells]=row.split('|')
 if(cells.length!==langs.length)throw Error(key)
 labels.set(key,cells)
}
const t=globalThis.SBBlockText=k=>labels.get(k)?.[Math.max(0,langs.indexOf(globalThis.BridgeLocale?.code))]||k
const states=new WeakMap()
const review=()=>import('./block-review.js')
let active
function remember(pr,index){
 if(!pr)return
 states.get(pr)?.ctrl?.abort()
 states.set(pr,{index})
}
function state(pr){
 const project=pr?.fileSystem?pr:active
 if(!project)return
 if(!states.has(project)){
  const entry={ctrl:new AbortController()}
  states.set(project,entry)
  Promise.all([review(),import('./quality-core.js')]).then(async([b,q])=>{
   const signal=entry.ctrl.signal
   suggestValues=b.values
   const ctx=await q.snapshot(project,{signal})
   const result=await q.analyze(ctx,{signal,scripts:false})
   if(!signal.aborted)remember(project,b.inventory(ctx,result))
  }).catch(()=>{if(states.get(project)===entry)states.delete(project)})
 }
 return states.get(project)?.index
}
function invalidate(pr){
 if(!pr)return
 states.get(pr)?.ctrl?.abort()
 states.delete(pr)
}
let suggestValues
function suggest(pr,doc,path){
 if(!doc?.['minecraft:block'])return []
 const index=state(pr)

 return suggestValues?.(index,doc,path)||[]
}
function texture(pr,doc){return state(pr)?.opaque.get(doc?.['minecraft:block']?.description?.identifier)}
function summary(r){
 return [[r.count,'files'],[r.errors,'errors'],[r.warnings,'warnings'],[r.fixes,'fixes']].map(([n,k])=>t(k)+' '+n).join(' · ')
}
async function check(pr,output){
 const report=await (await review()).check(pr,output)
 remember(pr,report.index)
 return report
}
function display(parent,report){
 const append=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 append('strong',summary(report))
 if(report.errors)append('p',t('risk')).className='warning'
 const order=report.findings.slice().sort((a,b)=>Number(b.severity==='error')-Number(a.severity==='error'))
 for(const row of order.slice(0,12)){
  const d=append('details','')
  const h=document.createElement('summary')
  h.textContent=(row.compiled||row.code.startsWith('dist.')?t('compiled')+' · ':'')+row.path+ (row.line?':'+row.line:'')+' · '+row.message
  d.append(h,document.createTextNode([row.component,row.solution].filter(Boolean).join(' · ')))
 }
}
async function allow(pr,output){
 const report=await check(pr,output)
 if(!report.blocks&&!report.findings.length)return true
 const host=document.createElement('div')
 host.toggleAttribute('data-dark',document.body.classList.contains('dark'))
 host.dataset.blockReview=''
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 const style=document.createElement('link');style.rel='stylesheet';style.href='/quality.css'
 const d=document.createElement('dialog'),header=document.createElement('header'),main=document.createElement('main'),bar=document.createElement('div')
 d.setAttribute('aria-label',t('review'));header.textContent=t('review')
 main.className='results';bar.className='tools';display(main,report)
 d.append(header,main,bar);root.append(style,d)
 return new Promise(resolve=>{
  const finish=ok=>{d.close();host.remove();resolve(ok&&pr===pr.app.project)}
  const button=(key,action)=>{const b=document.createElement('button');b.textContent=t(key);b.onclick=action;bar.append(b);return b}
  button('cancel',()=>finish(false))
  if(report.findings.length)button('run',()=>{
   finish(false)
   setTimeout(()=>{if(pr===pr.app.project){globalThis.SBEndWorkshop?.();QualityUI.open(pr)}},0)
  }).className='primary'
  button(report.errors?'skip':'continue',()=>finish(true))
  d.oncancel=e=>{e.preventDefault();finish(false)}
  d.showModal()
 })
}
async function packageReview(pr,table,kind,bump=false){
 let output=new Map(Object.entries(table))
 if(bump)output=(await review()).increment(output)
 if(!await allow(pr,output))return null
 if(!kind)return bump?Object.fromEntries(output):table
 return (await review()).selectPack(output,kind)
}
function editor(monaco,getApp){
 if(!monaco.editor?.addEditorAction)return
 // Only prefetch on opening a block. Completion providers stay synchronous.
 monaco.editor.onDidCreateModel?.(model=>{
  if(!/\/blocks\/.*\.jsonc?$/i.test(model.uri?.path||''))return
  getApp().then(app=>{if(!app.isNoProjectSelected&&app.project)state(app.project)}).catch(()=>{})
 })
 monaco.editor.addEditorAction({id:'superior.block.review',label:t('review'),contextMenuGroupId:'1_modification',
  contextMenuOrder:2,precondition:'editorLangId == json || editorLangId == jsonc',
  keybindings:[monaco.KeyMod.CtrlCmd|monaco.KeyMod.Alt|monaco.KeyCode.KeyB],
  async run(ed){
   const app=await getApp(),pr=app.project,tab=pr?.tabSystem?.selectedTab,model=ed.getModel()
   if(!pr||app.isNoProjectSelected||!model)return
   const path=tab?.getPath?.(),base=CreationFiles.root(pr,'BP')
   const prefix=base&&pr.absolutePath(base+'/blocks')+'/'
   if(!prefix||!path?.startsWith(prefix)||tab.isReadOnly||!(await pr.getFileTabWithPath(path)===tab))return QualityUI.open(pr)
   const relative=base+'/blocks/'+path.slice(prefix.length)
   return QualityUI.open(pr,0,{model,path:relative,tab})
  }})
}
globalThis.SBBlockAssist=Object.freeze({editor,check,display,summary,packageReview,remember,suggest,texture,
 use(pr){invalidate(active);active=pr},invalidate})
})()
