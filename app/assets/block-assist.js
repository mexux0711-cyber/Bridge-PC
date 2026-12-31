// Superior Bridge • IMe and Hirxs • GPL-3.0
// Use the active workshop locale. Keep rendering and project reads lazy.
(()=>{
'use strict'
const langs='en es pt fr de ru zh zh-TW ja ko nl'.split(' ')
const labels=new Map()
for(const row of `
reference|Unverified reference|Referencia sin verificar|Referência não verificada|Référence à vérifier|Ungeprüfter Verweis|Непроверенная ссылка|未验证的引用|未驗證的參照|未確認の参照|미확인 참조|Ongeverifieerde verwijzing
buffer|Apply to editor and undo there|Aplicar al editor y deshacer allí|Aplicar no editor e desfazer lá|Appliquer et annuler dans l’éditeur|Im Editor anwenden und rückgängig machen|Применить и отменять в редакторе|在编辑器中应用和撤销|在編輯器中套用和復原|エディターで適用と取り消し|편집기에서 적용 및 실행 취소|Toepassen en ongedaan maken in de editor
review|Review export|Revisar exportación|Revisar exportação|Vérifier l’export|Export prüfen|Проверить экспорт|检查导出|檢查匯出|書き出しを確認|내보내기 검토|Export controleren
saveFirst|Save changes and check again.|Guarda los cambios y vuelve a revisar.|Salve as alterações e verifique novamente.|Enregistrez et vérifiez à nouveau.|Änderungen speichern und erneut prüfen.|Сохраните изменения и повторите проверку.|请保存更改后重新检查。|請儲存變更後重新檢查。|保存して再確認してください。|저장 후 다시 검사하세요.|Sla wijzigingen op en controleer opnieuw.
stopped|Export stopped. Review these files and try again.|Exportación detenida. Revisa estos archivos e inténtalo de nuevo.|Exportação interrompida. Revise estes arquivos e tente de novo.|Export arrêté. Vérifiez les fichiers et réessayez.|Export gestoppt. Dateien prüfen und erneut versuchen.|Экспорт остановлен. Проверьте файлы и повторите попытку.|已停止导出。请检查文件并重试。|已停止匯出。請檢查檔案後重試。|書き出しを停止しました。ファイルを確認してください。|내보내기가 중단되었습니다. 파일을 확인하세요.|Export gestopt. Controleer de bestanden en probeer opnieuw.
incomplete|Review incomplete|Revisión incompleta|Revisão incompleta|Vérification incomplète|Prüfung unvollständig|Проверка не завершена|检查未完成|檢查未完成|未確認の項目があります|검사 미완료|Controle onvolledig
archiveFailed|Package verification failed. Check paths and manifests.|Falló la verificación del paquete. Revisa rutas y manifiestos.|Falha na verificação. Confira caminhos e manifestos.|Échec de vérification. Vérifiez les chemins et manifestes.|Paket ungültig. Pfade und Manifeste prüfen.|Проверьте пути и манифесты пакета.|验证失败，请检查路径和清单。|驗證失敗，請檢查路徑與清單。|検証失敗。パスとマニフェストを確認してください。|검증 실패. 경로와 매니페스트를 확인하세요.|Controle mislukt. Controleer paden en manifesten.
changed|Files changed. Review again.|Los archivos cambiaron. Repite la revisión.|Os arquivos mudaram. Revise novamente.|Fichiers modifiés. Vérifiez à nouveau.|Dateien geändert. Erneut prüfen.|Файлы изменены. Повторите проверку.|文件已更改，请重新检查。|檔案已變更，請重新檢查。|変更後に再確認してください。|파일이 변경되었습니다. 다시 검사하세요.|Bestanden gewijzigd. Controleer opnieuw.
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
face|A face texture is missing or changed. The block may look different.|Falta o cambió la textura de una cara. El bloque puede verse diferente.|A textura de uma face falta ou mudou. O bloco pode parecer diferente.|La texture d’une face manque ou a changé. L’aspect du bloc peut changer.|Eine Seitentextur fehlt oder ist verändert. Der Block kann anders aussehen.|Текстура грани пропала или изменилась. Блок может выглядеть иначе.|方块某一面的纹理丢失或更改，外观可能不同。|方塊某一面的材質遺失或變更，外觀可能不同。|面のテクスチャがないか変更されました。ブロックの外観が異なる場合があります。|한 면의 텍스처가 없거나 변경되어 블록 모양이 달라질 수 있습니다.|De textuur van een zijde ontbreekt of is veranderd. Het blok kan er anders uitzien.
state|Block states differ. Some variants may stop working.|Los estados del bloque cambiaron. Algunas variantes podrían dejar de funcionar.|Os estados mudaram. Algumas variantes podem não funcionar.|Les états diffèrent. Certaines variantes risquent de ne plus fonctionner.|Blockzustände weichen ab. Varianten könnten ausfallen.|Состояния изменились. Некоторые варианты могут не работать.|方块状态不同，部分变体可能失效。|方塊狀態不同，部分變體可能失效。|ブロック状態が異なり、一部の種類が動作しない可能性があります。|블록 상태가 달라 일부 변형이 작동하지 않을 수 있습니다.|Bloktoestanden verschillen. Sommige varianten werken mogelijk niet.
permutation|A block variant is missing. Its behavior may be lost.|Falta una variante del bloque. Puede perder su comportamiento.|Falta uma variante. Seu comportamento pode ser perdido.|Une variante manque. Son comportement peut être perdu.|Eine Blockvariante fehlt. Ihr Verhalten kann verloren gehen.|Отсутствует вариант блока и его поведение.|缺少方块变体，可能丢失其行为。|缺少方塊變體，可能遺失其行為。|ブロックの種類がなく、その動作が失われる可能性があります。|블록 변형이 없어 동작이 사라질 수 있습니다.|Een blokvariant ontbreekt. Het gedrag kan verloren gaan.
condition|The rule for activating a variant changed.|Cambió la condición que activa una variante.|A condição que ativa uma variante mudou.|La condition qui active une variante a changé.|Die Bedingung für eine Variante hat sich geändert.|Условие активации варианта изменилось.|激活变体的条件已更改。|啟用變體的條件已變更。|種類の有効化条件が変わりました。|변형 활성화 조건이 변경되었습니다.|De voorwaarde om een variant te activeren is veranderd.
property|A setting is missing or changed. Review the difference.|Falta o cambió un ajuste. Compara los valores.|Uma configuração falta ou mudou. Compare os valores.|Un réglage manque ou a changé. Comparez les valeurs.|Eine Einstellung fehlt oder wurde geändert. Werte vergleichen.|Настройка отсутствует или изменена. Сравните значения.|设置缺失或已更改，请比较数值。|設定遺失或已變更，請比較數值。|設定がないか変更されました。値を比較してください。|설정이 없거나 변경되었습니다. 값을 비교하세요.|Een instelling ontbreekt of is veranderd. Vergelijk de waarden.
geometry|The block shape changed during export.|La forma del bloque cambió al exportar.|A forma do bloco mudou na exportação.|La forme du bloc a changé à l’export.|Die Blockform hat sich beim Export geändert.|При экспорте изменилась форма блока.|导出时方块形状改变。|匯出時方塊形狀改變。|書き出しでブロックの形状が変わりました。|내보내기 중 블록 모양이 변경되었습니다.|De vorm van het blok is gewijzigd bij het exporteren.
model|The pack lost a local model or shape. Check how the block appears.|Falta el modelo o la forma local en el paquete. Revisa el aspecto del bloque.|Falta o modelo ou forma local no pacote. Verifique a aparência do bloco.|Le modèle ou la forme locale manque dans le pack. Vérifiez le bloc.|Ein lokales Modell oder eine Form fehlt im Paket. Prüfe das Aussehen.|В пакете нет локальной модели или формы. Проверьте вид блока.|包中缺少本地模型或形状，请检查方块外观。|套件缺少本機模型或形狀，請檢查方塊外觀。|パックにモデルや形状がありません。表示を確認してください。|팩에 로컬 모델이나 모양이 없습니다. 블록을 확인하세요.|Het pakket mist een lokaal model of een vorm. Controleer het blok.
missingFile|The pack is missing a file from your project.|Falta un archivo de tu proyecto en el paquete.|Falta um arquivo do projeto no pacote.|Un fichier du projet manque dans le pack.|Eine Projektdatei fehlt im Paket.|В пакете отсутствует файл проекта.|包中缺少项目文件。|套件中缺少專案檔案。|パックにプロジェクトのファイルがありません。|팩에 프로젝트 파일이 없습니다.|Een projectbestand ontbreekt in het pakket.
dependencyVersion|Dependency versions differ. The packs may not load together.|Las versiones de las dependencias difieren. Los paquetes podrían no cargar juntos.|As dependências têm versões diferentes. Os pacotes podem não carregar juntos.|Les versions des dépendances diffèrent. Les packs peuvent ne pas se charger ensemble.|Abhängige Versionen weichen ab. Pakete laden eventuell nicht zusammen.|Версии зависимостей различаются. Пакеты могут не загрузиться вместе.|依赖版本不同，包可能无法一起加载。|相依版本不同，套件可能無法一起載入。|依存関係のバージョンが異なり、同時に読み込めない可能性があります。|종속성 버전이 달라 팩을 함께 로드하지 못할 수 있습니다.|Afhankelijkheidsversies verschillen. Pakketten laden mogelijk niet samen.
diff|Show difference|Ver diferencia|Ver diferença|Afficher la différence|Unterschied anzeigen|Показать разницу|查看差异|檢視差異|差分を見る|차이 보기|Verschil bekijken
source|In your project|En tu proyecto|No seu projeto|Dans votre projet|Im Projekt|В проекте|项目中|專案中|プロジェクト内|프로젝트에서|In je project
absent|Missing|Ausente|Ausente|Absent|Fehlt|Отсутствует|缺失|缺少|なし|없음|Ontbreekt
open|Open file|Abrir archivo|Abrir arquivo|Ouvrir le fichier|Datei öffnen|Открыть файл|打开文件|開啟檔案|ファイルを開く|파일 열기|Bestand openen
locate|Locate resource|Localizar recurso|Localizar recurso|Localiser la ressource|Ressource suchen|Найти ресурс|定位资源|尋找資源|リソースを探す|리소스 찾기|Bron zoeken
safe|Review safe fixes|Revisar correcciones seguras|Revisar correções seguras|Examiner les corrections sûres|Sichere Korrekturen prüfen|Проверить безопасные исправления|检查安全修复|檢查安全修復|安全な修正を確認|안전한 수정 검토|Veilige correcties controleren
stateLimit|This change exceeds the state limit. Deselect the repair or simplify the block.|Este cambio supera el límite de estados. Desmarca la corrección o simplifica el bloque.|Esta alteração excede o limite de estados. Desmarque a correção ou simplifique o bloco.|Cette modification dépasse la limite d’états. Décochez la correction ou simplifiez le bloc.|Diese Änderung überschreitet das Zustandslimit. Wähle die Korrektur ab oder vereinfache den Block.|Превышен лимит состояний. Снимите отметку с исправления или упростите блок.|此更改会超出状态上限。请取消勾选此修复或简化方块。|此變更會超出狀態上限。請取消勾選此修正或簡化方塊。|状態数の上限を超えます。修正の選択を解除するか、ブロックを簡素化してください。|상태 수 한도를 초과합니다. 수정 선택을 해제하거나 블록을 단순화하세요.|Deze wijziging overschrijdt de toestandslimiet. Vink de correctie uit of vereenvoudig het blok.
conflict|These fixes conflict or leave an error. Change the selection or cancel.|Las correcciones chocan o dejan un error. Cambia la selección o cancela.|As correções entram em conflito ou deixam um erro. Altere a seleção ou cancele.|Les corrections sont incompatibles ou laissent une erreur. Modifiez la sélection ou annulez.|Die Korrekturen kollidieren oder hinterlassen einen Fehler. Auswahl ändern oder abbrechen.|Исправления конфликтуют или оставляют ошибку. Измените выбор или отмените.|修复存在冲突或仍有错误。请更改选择或取消。|修正有衝突或仍有錯誤。請變更選取項目或取消。|修正が競合しているか、エラーが残ります。選択を変更するかキャンセルしてください。|수정 사항이 충돌하거나 오류가 남습니다. 선택을 변경하거나 취소하세요.|De correcties botsen of laten een fout staan. Wijzig de selectie of annuleer.
recheck|Check again|Volver a comprobar|Verificar novamente|Revérifier|Erneut prüfen|Проверить снова|重新检查|重新檢查|再確認|다시 확인|Opnieuw controleren
more|Show more|Mostrar más|Mostrar mais|Afficher plus|Mehr anzeigen|Показать ещё|显示更多|顯示更多|さらに表示|더 보기|Meer tonen
cancel|Cancel|Cancelar|Cancelar|Annuler|Abbrechen|Отмена|取消|取消|キャンセル|취소|Annuleren
`.trim().split('\n')){
 const [key,...cells]=row.split('|')
 if(cells.length!==langs.length)throw Error(key)
 labels.set(key,cells)
}
const t=globalThis.SBBlockText=k=>labels.get(k)?.[Math.max(0,langs.indexOf(globalThis.BridgeLocale?.code))]||k
const tr=(en,es)=>globalThis.SuperiorBedrock?.translate?.(en,es)??(globalThis.BridgeLocale?.code==='es'?es:en)
const states=new WeakMap(),scans=new WeakMap(),last=new WeakMap(),marked=new WeakMap()
let monacoAPI
function markers(model,rows){
 if(!monacoAPI?.editor?.setModelMarkers||!model||model.isDisposed?.())return
 marked.get(model)?.dispose()
 marked.delete(model)
 const owner='superior.block.components'
 const values=[]
 for(const row of rows||[]){
  if(!row.code?.startsWith('custom.block.')||!Number.isInteger(row.line)||row.line<1||row.line>model.getLineCount())continue
  const startLineNumber=row.line,endLineNumber=row.line,endColumn=model.getLineMaxColumn(row.line)
  const startColumn=Math.max(1,Math.min(row.column||1,endColumn))
  values.push({startLineNumber,endLineNumber,startColumn,endColumn,code:row.code,
   severity:monacoAPI.MarkerSeverity.Warning,source:'Superior Bridge',message:row.customId+' · '+row.message})
 }
 monacoAPI.editor.setModelMarkers(model,owner,values)
 if(values.length)marked.set(model,model.onDidChangeContent(()=>markers(model,[])))
}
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
   const ctx=await q.snapshot(project,{signal})
   const result=await q.analyze(ctx,{signal,scripts:false,custom:true})
   if(!signal.aborted)remember(project,b.inventory(ctx,result))
  }).catch(()=>{if(states.get(project)===entry)states.delete(project)})
 }
 return states.get(project)?.index
}
function invalidate(pr){
 if(!pr)return
 last.delete(pr)
 scans.get(pr)?.abort()
 states.get(pr)?.ctrl?.abort()
 states.delete(pr)
}
function suggest(pr,doc,path){
 if(!doc?.['minecraft:block'])return []
 const index=state(pr)
 return index?.values?.(index,doc,path)||[]
}
function texture(pr,doc){return state(pr)?.opaque.get(doc?.['minecraft:block']?.description?.identifier)}
function summary(r){
 return [[r.count,'files'],[r.errors,'errors'],[r.warnings,'warnings'],[r.fixes,'fixes']].map(([n,k])=>t(k)+' '+n).join(' · ')+(r.complete===false?' · '+t('incomplete'):'')
}
function saveReview(pr,report){
 const {blocks,count,errors,warnings,fixes,complete,blocked}=report
 const findings=report.findings.map(({record,edit,...row})=>row)
 last.set(pr,{plan:report.plan,findings,blocks,count,errors,warnings,fixes,complete,blocked})
 if(report.custom?.used)remember(pr,report.index)
 return report
}
async function scan(pr,fn){
 const ctrl=new AbortController()
 scans.get(pr)?.abort()
 last.delete(pr)
 scans.set(pr,ctrl)
 try{
  const result=await fn(await review(),ctrl.signal)
  if(ctrl.signal.aborted)throw new DOMException('Cancelled','AbortError')
  saveReview(pr,result.report||result)
  return result
 }finally{if(scans.get(pr)===ctrl)scans.delete(pr)}
}
const prepare=(pr,selection)=>scan(pr,(m,signal)=>m.prepare(pr,signal,selection))
const check=(pr,output,selection,tx)=>scan(pr,(m,signal)=>m.check(pr,output,signal,selection,tx))
const assertCurrent=async(pr,tx)=>(await review()).assertCurrent(pr,tx)
function notices(pr){
 const r=last.get(pr)
 return r?.findings.length?' · '+summary(r):''
}
async function open(pr,path){
 if(!pr||pr!==pr.app.project||!ScriptFiles.valid(path))return
 try{
  const handle=await pr.fileSystem.getFileHandle(path)
  if(pr===pr.app.project)await pr.openFile(handle,{isTemporary:false})
 }catch{if(pr===pr.app.project)QualityUI.open(pr)}
}
const diagnose=(pr,id)=>import('./custom-block-ui.js').then(m=>m.diagnose(pr,id))
async function follow(pr,path,action,row){
 if(!pr||pr!==pr.app.project)return
 if(action==='diagnose')return diagnose(pr,row.blockId)
 if(action==='guide')return import('./custom-guide.js').then(m=>m.guide(pr,row))
 return open(pr,path)
}
function display(parent,report,go,recheck){
 const append=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 append('strong',summary(report))
 if(report.blocked)append('p',t('stopped')).className='warning'
 const priority=x=>x.blocked?3:x.severity==='error'?2:x.customId?1:0
 const order=report.findings.slice().sort((a,b)=>priority(b)-priority(a))
 const action=(node,key,fn)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=t(key);b.onclick=fn;node.append(b)
 }
 function render(row){
  const d=append('details','')
  d.dataset.code=row.code
  const h=document.createElement('summary')
  h.textContent=(row.compiled||row.code.startsWith('dist.')?t('compiled')+' · ':t('source')+' · ')+
   row.path+(row.line?':'+row.line+':'+(row.column||1):'')+' · '+(row.customId?row.customId+' · ':'')+row.message
  d.append(h,document.createTextNode([row.code,row.pointer,row.component,row.version,row.solution].filter(Boolean).join(' · ')))
  d.ontoggle=()=>{
   if(!d.open)return
   d.ontoggle=null
   if(row.detail){
    const detail=document.createElement('p')
    detail.textContent=row.detail
    detail.style.overflowWrap='anywhere'
    d.append(detail)
   }
   if(row.placementExample&&!row.edit){
    const preview=document.createElement('pre')
    preview.style.whiteSpace='pre-wrap'
    preview.textContent=tr('Example to review in code','Ejemplo para revisar en el código')+'\n'+JSON.stringify(row.placementExample,null,2)
    d.append(preview)
   }
   if(row.before!==undefined||row.after!==undefined){
    const diff=document.createElement('details'),title=document.createElement('summary'),text=document.createElement('pre')
    title.textContent=t('diff')
    text.style.whiteSpace='pre-wrap';text.style.overflowWrap='anywhere'
    text.textContent=t('source')+'\n'+(row.before??t('absent'))+'\n\n'+t('compiled')+'\n'+(row.after??t('absent'))
    diff.append(title,text);d.append(diff)
   }
   if(go&&row.openable)action(d,'open',()=>go(row.path))
   if(go&&row.resource)action(d,'locate',()=>go(row.resource))
   if(go&&row.customId&&!row.compiled){
    if(row.record?.path)action(d,tr('View registration','Ver registro'),()=>go(row.record.path))
    if(row.entry&&row.entry!==row.record?.path)action(d,tr('Open entry','Abrir entrada'),()=>go(row.entry))
    if(!row.legacy&&['missing','item_only','unreachable','no_module'].includes(row.status)){
     const button=row.status==='unreachable'?tr('Review import','Revisar importación'):tr('Link to a block','Vincular a un bloque')
     action(d,button,()=>go(row.path,'guide',row))
    }
   }
   if(go&&row.customId&&row.blockId)action(d,tr('Diagnose in Minecraft','Diagnosticar en Minecraft'),()=>go(row.path,'diagnose',row))
  }
 }
 function page(start){
  for(const row of order.slice(start,start+12))render(row)
  if(start+12<order.length)action(parent,'more',e=>{e.currentTarget.remove();page(start+12)})
 }
 page(0)
 const found=report.custom?.verified
 if(found?.length){
  const box=append('details',''),title=document.createElement('summary')
  box.dataset.customRegistrations=''
  title.textContent=tr('Packaged uses with a block registration','Usos con registro de bloque en el paquete')+' · '+found.length
  box.append(title)
  function registrations(start=0){
   for(const row of found.slice(start,start+12)){
    const line=document.createElement('p')
    line.style.overflowWrap='anywhere'
    line.textContent=[row.blockId,row.pointer,row.record?.path].filter(Boolean).join(' · ')
    box.append(line)
    if(go&&row.blockId)action(box,tr('Diagnose in Minecraft','Diagnosticar en Minecraft'),()=>go(row.path,'diagnose',row))
   }
   if(start+12<found.length)action(box,'more',e=>{e.currentTarget.remove();registrations(start+12)})
  }
  box.ontoggle=()=>{
   if(!box.open)return
   box.ontoggle=null
   box.append(document.createTextNode(tr('If it does not respond, check the content log in Minecraft.',
    'Si no responde, revisa el registro de contenido en Minecraft.')))
   registrations()
  }
 }
 if(recheck)action(parent,'recheck',recheck)
}
async function allow(pr,report){
 if(!report.blocks&&!report.findings.length)return true
 const host=document.createElement('div')
 host.toggleAttribute('data-dark',document.body.classList.contains('dark'))
 host.dataset.blockReview=''
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 const style=document.createElement('link');style.rel='stylesheet';style.href='/quality.css'
 const d=document.createElement('dialog'),header=document.createElement('header'),main=document.createElement('main'),bar=document.createElement('div')
 d.setAttribute('aria-label',t('review'));header.textContent=t('review')
  main.className='results';bar.className='tools'
 d.append(header,main,bar);root.append(style,d)
 return new Promise(resolve=>{
   const finish=ok=>{d.close();host.remove();resolve(pr===pr.app.project?ok:false)}
   display(main,report,(path,action,row)=>{
    finish(false)
    setTimeout(()=>{if(pr===pr.app.project){
     globalThis.SBEndWorkshop?.()
     follow(pr,path,action,row).catch(()=>{if(pr===pr.app.project)QualityUI.open(pr)})
    }},0)
   })
  const button=(key,action)=>{const b=document.createElement('button');b.textContent=t(key);b.onclick=action;bar.append(b);return b}
  button('cancel',()=>finish(false))
   if(report.findings.length)button(report.fixes?'safe':'run',()=>{
   finish(false)
   setTimeout(()=>{if(pr===pr.app.project){globalThis.SBEndWorkshop?.();QualityUI.open(pr)}},0)
  }).className='primary'
   button('recheck',()=>finish('recheck'))
   if(!report.blocked)button(report.errors?'skip':'continue',()=>finish(true)).dataset.deliver=''
  d.oncancel=e=>{if(e.target!==e.currentTarget)return;e.preventDefault();finish(false)}
  d.showModal()
 })
}
async function packageReview(pr,table,kind,bump=false,tx){
 let output=new Map(Object.entries(table))
 const selection={kind}
 if(bump){
  const mod=await review()
  const history=await LiveState.known(mod.packIds(output))
  selection.history=history
  output=mod.increment(output,bump,history,kind)
  LiveState.bind(bump)
 }
 const answer=await allow(pr,await check(pr,output,selection,tx))
 if(answer==='recheck')throw Error('recheck')
 if(!answer)return null
 if(!kind)return bump?Object.fromEntries(output):table
 return (await review()).selectPack(output,kind)
}
async function compile(pr,kind,bump,zip){
 const tx=await prepare(pr,{kind})
 if(tx.report.blocked){
  if(await allow(pr,tx.report)==='recheck')throw Error('recheck')
  return null
 }
 const built=await LiveCompiler.build(true,pr)
 tx.sources=built.sources
 tx.warnings=built.warnings
 const table=Object.create(null)
 for(const [path,bytes] of built){
  const folder=built.folders.get(path.slice(0,2))
  if(!folder)throw Error('integrity')
  const key=folder+path.slice(2)
  if(Object.hasOwn(table,key))throw Error('integrity')
  table[key]=bytes
 }
 const plan=await packageReview(pr,table,kind,bump,tx)
 if(!plan)return null
 const verify=()=>assertCurrent(pr,tx)
 await verify()
 const bytes=await new Promise((resolve,reject)=>zip(plan,{level:6},(err,data)=>err?reject(err):resolve(data)))
 await (await import('./pack-integrity.js')).verifyArchive(bytes,plan)
 if(bump)bump.verify=verify
 else await verify()
 return bytes
}
function failure(e){
 return t(e.message==='changed'?'changed':e.message==='integrity'?'archiveFailed':'stopped')+(e.path?' · '+e.path:'')
}
// Native placement comparisons live *inside* a Molang string. The general
// JSON provider replaces whole values, which would discard the condition.
async function placementSuggestions(monaco,model,position,token){
 if(!/\/blocks\/.*\.jsonc?$/i.test(model.uri?.path||'')||model.getValueLength()>2097152)return
 const line=model.getLineContent(position.lineNumber)
 if(!/block_state\s*\(/i.test(line))return
 const version=model.getVersionId(),q=await import('./quality-core.js')
 if(token?.isCancellationRequested||model.isDisposed()||version!==model.getVersionId())return
 const text=model.getValue(),at=model.getOffsetAt(position)
 let parsed
 try{parsed=q.parse(text)}catch{return}
 const items=parsed.doc?.['minecraft:block']?.permutations
 if(!Array.isArray(items))return
 for(let i=0;i<items.length;i++){
  const loc=parsed.spans.get(JSON.stringify(['minecraft:block','permutations',i,'condition']))
  if(!loc||at<=loc.start||at>=loc.end||text[loc.start]!=='"')continue
  const before=text.slice(loc.start+1,at),after=text.slice(at,loc.end-1)
  // Include both delimiters in the replacement, even if the caret is inside
  // an auto-closed pair or the Molang quotes were escaped for JSON.
  const partial=/(?:'[\w]*'?|\\"[\w]*(?:\\")?|\d+)$/.exec(before)?.[0]||''
  const from=at-partial.length
  const quote=partial.startsWith("'")?"'":partial.startsWith('\\"')?'\\"':''
  const tail=quote&&!(partial.length>quote.length&&partial.endsWith(quote))?
   (quote==="'"?/^\w*'?/:/^\w*(?:\\")?/).exec(after)[0]:
   (!partial?/^(?:'\w*'?|\\"\w*(?:\\")?|\d+)/:/^\d*/).exec(after)?.[0]||''
  let prefix,suffix
  try{
   prefix=JSON.parse(text.slice(loc.start,from)+'"')
   suffix=JSON.parse('"'+after.slice(tail.length)+'"')
  }catch{return}
  const values=SuperiorBedrock.placementValues(parsed.doc,prefix,active?.config?.get?.()?.targetVersion,suffix)
  if(!values.length)return
  const range=new monaco.Range(position.lineNumber,position.column-partial.length,
    position.lineNumber,position.column+tail.length)
  return {suggestions:values.map((value,j)=>({label:value,insertText:value,range,
    filterText:quote?quote+value.replaceAll("'","")+quote:value.replaceAll("'",""),
    kind:monaco.languages.CompletionItemKind.Value,sortText:'!'+String(j).padStart(2,'0')}))}
 }
}
function editor(monaco,getApp){
 // The pinned Monaco has completion providers, but no addEditorAction.
 for(const language of ['json','jsonc'])monaco.languages?.registerCompletionItemProvider?.(language,{
  triggerCharacters:["'",' ','=','('],
  provideCompletionItems:(model,position,context,token)=>placementSuggestions(monaco,model,position,token)
 })
 if(!monaco.editor?.addEditorAction)return
 monacoAPI=monaco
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
globalThis.SBBlockAssist=Object.freeze({editor,compile,prepare,assertCurrent,notices,failure,check,display,open,summary,packageReview,remember,suggest,texture,diagnose,follow,
 markers,lastReview:pr=>last.get(pr),
 use(pr){
  invalidate(active);active=pr
  if(pr)globalThis.CustomJournal?.history(pr).then(h=>h?.pending&&pr.app?.project===pr&&
    import('./custom-guide.js').then(x=>x.recover(pr))).catch(()=>{})
 },invalidate})
})()
